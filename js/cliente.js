// App do cliente (celular): catálogo, carrinho, pedido, acompanhamento e assinatura.
import { db, novoId } from './db.js?v=0.5.8';
import { CONFIG } from './config.js?v=0.5.8';
import {
  ACOUGUES, CATEGORIAS, PRODUTOS, FREQUENCIAS, DIAS_SEMANA, STATUS, ETAPAS, CLIENTE_PADRAO,
  EMPRESA, acougue, produto, plano, frequencia, notaAcougue, temperaturaEntrega, substituto,
  precoAssinatura, contaAssinatura, calcularChurrasco, calcularFamilia, FAMILIA, KITS, kit, avulsoDoKit,
  FRETE, embalagem, kgCarnes, planoParceiro, CUPOM, CUPOM_NA_DEMO, BRINDE_MESES, brindeDe, ARTE_BRINDE, PAGAMENTOS, MOTOBOYS_EXEMPLO,
} from './catalogo.js?v=0.5.8';
import {
  segundosParaAceite, aceiteAtrasado, mmss, estornoDe, minutosDeEntrega, MOTIVOS, estrelas, htmlAvaliacao,
  abrirTicket,
} from './regras.js?v=0.5.8';
import {
  esc, dinheiro, hora, iniciarTema, atualizarBotoesTema, toast, confirmar, vigiarErros, manterTelaAcesa,
} from './ui.js?v=0.5.8';
import { htmlTimeline } from './timeline.js?v=0.5.8';
import { MapaEntrega, segundosRestantes, progressoEntrega, concluirEntregasVencidas, kmDoPedido, textoKm } from './entrega.js?v=0.5.8';
import { prepararEntrega, chaveEndereco } from './rotas.js?v=0.5.8';
import { htmlEndereco, pontoDoEndereco } from './endereco.js?v=0.5.8';
import { ic, pintarIcones } from './icones.js?v=0.5.8';
import { agora } from './relogio.js?v=0.5.8';

vigiarErros();
iniciarTema();
pintarIcones();
manterTelaAcesa();
document.addEventListener('touchstart', () => {}, { passive: true }); // o Safari do iPhone só mostra o :active com isto

const $topo = document.getElementById('topo');
const $tela = document.getElementById('tela');
const $abas = document.getElementById('abas');

// ---------- Estado do aparelho (perfil e carrinho ficam só neste celular) ----------
const LS = {
  get(k, padrao) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch { return padrao; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } },
};
let cliente = LS.get('cortae.cliente', null);
let carrinho = LS.get('cortae.carrinho', { acougue_id: null, itens: {} });
// Carrinho de antes da 0.5 pode ter produtos que saíram do catálogo (asinha, lombo, bandejas antigas): tira.
Object.keys(carrinho.itens || {}).forEach((id) => { if (!produto(id)) delete carrinho.itens[id]; });
if (!Object.keys(carrinho.itens || {}).length) carrinho = { acougue_id: null, itens: {} };
let pedidos = [];
let assinaturas = [];
let esgotados = new Set();
let parceiros = [];
let api;
const avaliando = {}; // estrelas escolhidas antes de enviar, por pedido
const extrasVistos = new Map(); // estorno/resposta já avisados, por pedido
let mapa = null;
let slideTimer = null;
const statusVistos = new Map();
let pronto = false;          // dados carregados: antes disso, os botões que gravam esperam
let enderecoDigitado = null; // o que a pessoa digitou no carrinho e ainda não enviou
const escolha = { pagamento: 'pix', kit: 'kit-casal', freq: 'mensal', dia: 6, acougue: 'boi', pagAssin: 'pix', cupom: '', cupomOk: false };
const festa = { adultos: 10, criancas: 0, acougue: 'prime' }; // calculadora de churrasco
const casa = { pessoas: 2, mais: false, adultos: 2, criancas: 0, periodo: 'semana', refeicoes: 1, acougue: 'casa' }; // calculadora da família
const sel = {}; // escolha em cada cartão de produto: { g: bandeja, qtd }, por grupo

const round2 = (v) => Math.round(v * 100) / 100;
const totalItens = () => Object.values(carrinho.itens).reduce((s, q) => s + q, 0);
const meusPedidos = () => pedidos.filter((p) => p.cliente_id === cliente?.id);
const minhaAssinatura = () => assinaturas.find((a) => a.cliente_id === cliente?.id && a.status !== 'cancelada');
const pedidoAtivo = () => meusPedidos().find((p) => ['recebido', 'preparando', 'saiu'].includes(p.status));
const normal = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function salvarCarrinho() { LS.set('cortae.carrinho', carrinho); atualizarBadge(); }

// ---------- Rotas ----------
function rota() {
  const h = location.hash.replace(/^#\/?/, '');
  const [caminho, query] = h.split('?');
  const partes = caminho.split('/').filter(Boolean);
  return { nome: partes[0] || 'inicio', param: partes[1] ? decodeURIComponent(partes[1]) : null, query: new URLSearchParams(query || '') };
}

const ABA_DE = {
  inicio: 'inicio', acougues: 'inicio', acougue: 'inicio', busca: 'inicio', carrinho: 'inicio',
  categorias: 'categorias', categoria: 'categorias', pedido: 'pedidos', pedidos: 'pedidos', ajuda: 'pedidos',
  assinatura: 'assinatura', conta: 'conta', sobre: 'conta', churrasco: 'inicio', familia: 'inicio',
};

function render() {
  const r = rota();
  const view = VIEWS[r.nome] || VIEWS.inicio;
  const campoEndereco = document.getElementById('endereco');
  if (campoEndereco) enderecoDigitado = campoEndereco.value; // o +/- do carrinho redesenha a tela
  if (mapa) { mapa.mapa.remove(); mapa = null; }
  clearInterval(slideTimer);
  const out = view(r);
  $topo.className = 'topo';
  $topo.innerHTML = out.topo;
  $tela.innerHTML = out.html;
  $abas.querySelectorAll('.aba').forEach((a) => {
    const ativa = a.dataset.aba === ABA_DE[r.nome];
    a.classList.toggle('ativa', ativa);
    if (ativa) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  atualizarBotoesTema();
  atualizarBadge();
  out.depois?.();
}

// ---------- Topo ----------
// Desenho próprio do produto (carvão, sal grosso...) ou, sem ele, o emoji da categoria.
const icoProduto = (p) => (p.img ? `<img src="${p.img}" alt="" loading="lazy">` : p.icone);
// Artes dos brindes (pasta "Brindes" do Drive): miniaturas que abrem a arte inteira.
const htmlArtesBrinde = (artes, legendas = []) => `<div class="brinde-artes">${artes.map((a, n) => `
  <a href="${a.src}" target="_blank" rel="noopener"><img src="${a.src}" alt="${esc(a.alt)}" loading="lazy">${legendas[n] ? `<small>${esc(legendas[n])}</small>` : ''}</a>`).join('')}</div>`;
const botaoCarrinho = `<a class="icone-btn" href="#/carrinho" aria-label="Carrinho">${ic('carrinho')}<span class="badge oculto" data-badge></span></a>`;

function topoGrande() {
  return `
    <div class="topo-linha">
      <div class="topo-acoes">
        <a class="icone-btn" href="#/conta" aria-label="Minha conta">${ic('menu')}</a>
        <button class="icone-btn" data-tema-btn></button>
      </div>
      <img class="logo-img" src="img/logo.jpg" alt="CORTAÊ — Escolha. Peça. Receba!">
      <div class="topo-acoes">
        <a class="icone-btn" href="#/pedidos" aria-label="Meus pedidos">${ic('sino')}</a>
        ${botaoCarrinho}
      </div>
    </div>
    <div class="local">${ic('pino')} Entregar em <b>Santos - SP</b></div>
    <button class="busca" data-acao="ir-busca">${ic('busca')} <span>O que você procura?</span></button>`;
}

function topoMini(titulo) {
  return `
    <div class="topo-mini">
      <button class="icone-btn" data-acao="voltar" aria-label="Voltar">${ic('voltar')}</button>
      <a class="icone-btn" href="#/" aria-label="Início" title="Tela inicial">${ic('casa')}</a>
      <h1>${esc(titulo)}</h1>
      <button class="icone-btn" data-tema-btn></button>
      ${botaoCarrinho}
    </div>`;
}

function atualizarBadge() {
  const n = totalItens();
  document.querySelectorAll('[data-badge]').forEach((b) => {
    b.textContent = n;
    b.classList.toggle('oculto', n === 0);
  });
}

// ---------- Pedaços reutilizados ----------
// "− +" de cada item do carrinho (continua como antes da 0.5).
function controle(id) {
  const q = carrinho.itens[id] || 0;
  if (!q) return esgotados.has(id) ? '<span class="tag-esgotado">Esgotado</span>' : '';
  return `<div class="qtd">
    <button data-acao="menos" data-id="${id}" aria-label="Diminuir">${ic('menos')}</button><span>${q}</span>
    <button data-acao="add" data-id="${id}" aria-label="Aumentar">${ic('mais')}</button></div>`;
}

// ---------- Cartão do produto: escolher a quantidade e só então "Adicionar compra" (script 0.5, item 2) ----------
const doGrupo = (grupo) => PRODUTOS.filter((p) => p.grupo === grupo);
// Um cartão por grupo: o corte aparece uma vez só, com a escolha de bandeja de 500 g ou 1 kg.
const porGrupo = (lista) => lista.filter((p, i) => lista.findIndex((x) => x.grupo === p.grupo) === i);
function escolhaDe(grupo) {
  if (!sel[grupo]) sel[grupo] = { g: doGrupo(grupo).length > 1 ? 1000 : null, qtd: 1 };
  return sel[grupo];
}
function produtoEscolhido(grupo) {
  const e = escolhaDe(grupo);
  const lista = doGrupo(grupo);
  return lista.find((p) => p.g === e.g) || lista[0];
}
const botaoComprar = (grupo) => `
  <button class="btn-compra" data-acao="comprar" data-grupo="${grupo}">
    <span class="bc-ico">${ic('carrinhomais')}</span><span class="bc-linha" aria-hidden="true"></span><span class="bc-txt">Adicionar compra</span>
  </button>`;
function htmlCompra(grupo) {
  const lista = doGrupo(grupo);
  const p = produtoEscolhido(grupo);
  const e = escolhaDe(grupo);
  const noCarrinho = lista.filter((x) => carrinho.itens[x.id])
    .map((x) => (lista.length > 1 ? `${carrinho.itens[x.id]} × ${x.g === 1000 ? '1 kg' : '500 g'}` : `${carrinho.itens[x.id]}`));
  const bandejas = lista.length > 1 ? `<div class="bandejas" role="group" aria-label="Tamanho da bandeja">${lista.map((x) => `
    <button class="${x.id === p.id ? 'ativo' : ''}" data-acao="bandeja" data-grupo="${grupo}" data-g="${x.g}" aria-pressed="${x.id === p.id}">${x.g === 1000 ? '1 kg' : '500 g'}</button>`).join('')}</div>` : '';
  const comprar = esgotados.has(p.id)
    ? `<span class="tag-esgotado">Esgotado</span>${htmlSugestao(p.id)}`
    : `<div class="compra-acoes">
        <div class="qtd" aria-label="Quantidade">
          <button data-acao="sel-menos" data-grupo="${grupo}" aria-label="Diminuir quantidade">${ic('menos')}</button><span>${e.qtd}</span>
          <button data-acao="sel-mais" data-grupo="${grupo}" aria-label="Aumentar quantidade">${ic('mais')}</button>
        </div>
        ${botaoComprar(grupo)}
      </div>`;
  return `
    ${bandejas}
    <div class="compra-preco"><span class="preco">${dinheiro(p.preco)}</span>${p.precoKg ? `<small>${dinheiro(p.precoKg)}/kg</small>` : ''}
      ${noCarrinho.length ? `<span class="no-carrinho">${ic('carrinho', 'ic-mini')} No carrinho: ${noCarrinho.join(', ')}</span>` : ''}</div>
    ${comprar}`;
}

// Corte esgotado: o app sugere um substituto (ponto crítico da etapa 2 do blueprint).
function htmlSugestao(id) {
  if (!esgotados.has(id)) return '';
  const s = substituto(id, esgotados);
  if (!s) return '<small class="sugestao">Sem substituto no momento</small>';
  const outraLoja = s.acougue !== produto(id).acougue ? ` · ${esc(acougue(s.acougue).nome)}` : '';
  return `<button class="sugestao" data-acao="add" data-id="${s.id}">Sugestão: <b>${esc(s.nome)}</b>${outraLoja} · ${dinheiro(s.preco)} ${ic('mais', 'ic-mini')}</button>`;
}

const patrocinado = (p) => planoParceiro(acougue(p.acougue).plano).id === 'destaque';
function cartaoProduto(p, mostrarLoja = false, marcarPatrocinado = false) {
  const descricao = p.kit ? `<small>${esc(p.peso)}</small><small class="kit-contem">${esc(p.contem)}</small>`
    : p.precoKg ? '<small>Bandeja de 500 g ou 1 kg</small>' : `<small>${esc(p.peso)}</small>`;
  return `
    <div class="prod prod-v5">
      <div class="prod-ico cat-${p.cat}">${icoProduto(p)}</div>
      <div class="prod-info">
        <strong>${esc(p.nome)}</strong>
        ${descricao}
        ${mostrarLoja ? `<small class="loja-nome">${esc(acougue(p.acougue).nome)}${marcarPatrocinado && patrocinado(p) ? ' <span class="patrocinado">Patrocinado</span>' : ''}</small>` : ''}
      </div>
      <div class="compra" data-compra="${p.grupo}">${htmlCompra(p.grupo)}</div>
    </div>`;
}

function cartaoLoja(a) {
  return `
    <a class="loja" href="#/acougue/${a.id}">
      <div class="ico">${a.icone}</div>
      <div>
        <strong>${esc(a.nome)} <span class="verificado" title="Parceiro verificado">✔︎</span>${a.plano === 'destaque' ? ' <span class="selo-destaque">★ Destaque</span>' : ''}</strong>
        <small>${esc(a.desc)}</small>
        ${meta(a)}
      </div>
    </a>`;
}

function meta(a, prefixoTaxa = '') {
  const { nota } = notaAcougue(a, pedidos);
  return `<div class="meta"><span class="estrela">★ ${nota.toFixed(1).replace('.', ',')}</span><span>${ic('relogio', 'ic-mini')} ${a.tempo}</span><span>${ic('moto', 'ic-mini')} ${prefixoTaxa}${dinheiro(a.taxa)}</span></div>`;
}

function cartaoPedidoAtivo(p) {
  const s = STATUS[p.status];
  return `
    <a class="pedido-ativo" href="#/pedido/${p.id}">
      <span class="ico">${s.icone}</span>
      <span>Pedido #${p.numero} · ${esc(s.nome)}<small>${esc(acougue(p.acougue_id)?.nome || '')} · toque para acompanhar</small></span>
      ${ic('seta')}
    </a>`;
}

// ---------- Telas ----------
// Lembrete de recompra (etapa 6 do blueprint): o último pedido entregue, a um toque.
function cartaoRecompra() {
  const ultimo = meusPedidos().find((p) => p.status === 'entregue');
  if (!ultimo || pedidoAtivo()) return '';
  const a = acougue(ultimo.acougue_id);
  const n = ultimo.itens.reduce((s, i) => s + i.qtd, 0);
  return `
    <div class="recompra">
      <span class="ico">${ic('ciclo')}</span>
      <span>Hora de repor?<small>Pedido #${ultimo.numero} · ${esc(a.nome)} · ${n} ${n === 1 ? 'item' : 'itens'}</small></span>
      <button class="btn btn-ama" data-acao="repetir" data-id="${ultimo.id}">Pedir de novo</button>
    </div>`;
}
const slotAtivo = () => { const ativo = pedidoAtivo(); return ativo ? cartaoPedidoAtivo(ativo) : cartaoRecompra(); };

function inicio() {
  // "Mais pedidos": cada destaque uma vez só (os 3 açougues vendem o mesmo pelo mesmo preço); vale a 1ª ocorrência, a do Açougue Prime.
  const destaques = PRODUTOS.filter((p) => p.destaque).filter((p, i, l) => l.findIndex((x) => x.nome === p.nome) === i);
  return {
    topo: topoGrande(),
    html: `
      <div id="slot-ativo">${slotAtivo()}</div>
      <div class="atalhos">
        <a class="atalho atalho-1" href="#/acougues"><span class="ico">${ic('carne')}</span>Açougues</a>
        <a class="atalho atalho-2" href="#/categoria/kits"><span class="ico">${ic('caixa')}</span>Kits</a>
        <a class="atalho atalho-3" href="#/assinatura"><span class="ico">${ic('ciclo')}</span>Assinatura</a>
        <a class="atalho atalho-4" href="#/categoria/outros"><span class="ico">${ic('cesta')}</span>Outros Produtos</a>
      </div>
      <div class="carrossel">
        <div class="slides" id="slides">
          <div class="slide">
            <h3>Kits <b>Especiais</b></h3>
            <p>Praticidade e qualidade na sua mesa!</p>
            <a class="btn btn-ama" href="#/categoria/kits">Ver kits</a>
            <img src="img/banner-carne.jpg" alt="">
          </div>
          <div class="slide slide-2">
            <h3>12 meses de <b>assinatura</b></h3>
            <p>Assine qualquer kit e ganhe o pegador de carne CORTAÊ.</p>
            <a class="btn btn-pri" href="#/assinatura">Ver assinatura</a>
            <span class="arte">${ic('ciclo')}</span>
          </div>
          <div class="slide slide-3">
            <h3>Churrasco <b>de sábado</b></h3>
            <p>Diga quantas pessoas vão e a gente calcula o pedido.</p>
            <a class="btn btn-pri" href="#/churrasco">Calcular</a>
            <span class="arte">🔥</span>
          </div>
        </div>
        <div class="pontos" id="pontos"><i class="ativo"></i><i></i><i></i></div>
      </div>
      <div class="calc-atalhos">
        <a class="conheca calc-atalho" href="#/churrasco"><span><b>🔥 Churrasco</b><small>Carne, carvão e acompanhamentos</small></span>${ic('seta')}</a>
        <a class="conheca calc-atalho" href="#/familia"><span><b>🏠 Carne da semana</b><small>Quanto a sua casa precisa</small></span>${ic('seta')}</a>
      </div>
      <section>
        <div class="secao-titulo"><h2>Açougues Parceiros</h2><a href="#/acougues">Ver todos →</a></div>
        <div class="lojas-h">
          ${ACOUGUES.map((a) => `<a class="loja-mini" href="#/acougue/${a.id}"><span class="ico">${a.icone}</span>${esc(a.nome)} <span class="verificado">✔︎</span></a>`).join('')}
        </div>
      </section>
      <section>
        <div class="secao-titulo"><h2>Mais pedidos</h2></div>
        <div class="destaques">
          ${destaques.map((p) => `
            <div class="dest">
              <div class="prod-ico cat-${p.cat}">${icoProduto(p)}</div>
              <strong>${esc(p.nome)}</strong>
              <small>${esc(acougue(p.acougue).nome)}</small>
              <div class="compra" data-compra="${p.grupo}">${htmlCompra(p.grupo)}</div>
            </div>`).join('')}
        </div>
      </section>
      <a class="conheca" href="#/sobre">
        <span><b>Conheça o CORTAÊ</b><small>Açougues verificados, embalagem térmica lacrada e atendimento no app</small></span>${ic('seta')}
      </a>`,
    depois: iniciarCarrossel,
  };
}

function iniciarCarrossel() {
  const slides = document.getElementById('slides');
  const pontos = [...document.querySelectorAll('#pontos i')];
  if (!slides) return;
  const atual = () => Math.round(slides.scrollLeft / slides.clientWidth);
  slides.addEventListener('scroll', () => pontos.forEach((p, i) => p.classList.toggle('ativo', i === atual())), { passive: true });
  // Não anda sozinho para quem pediu menos movimento, e para de vez quando a pessoa desliza com o dedo.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  slides.addEventListener('pointerdown', () => clearInterval(slideTimer), { once: true });
  slideTimer = setInterval(() => {
    const prox = (atual() + 1) % pontos.length;
    slides.scrollTo({ left: prox * slides.clientWidth, behavior: 'smooth' });
  }, 4500);
}

function listaAcougues() {
  // Só os 3 açougues de exemplo (script 0.5, item 1): o cadastro de parceiro é só demonstração e não cria um 4º.
  return { topo: topoMini('Açougues'), html: `<div class="lista">${ACOUGUES.map(cartaoLoja).join('')}</div>
    <a class="conheca" href="parceiro.html"><span><b>Tem um açougue em Santos?</b><small>Seja parceiro do CORTAÊ</small></span>${ic('seta')}</a>` };
}

function htmlAvaliacoesLoja(a) {
  const { nota, qtd } = notaAcougue(a, pedidos);
  const recentes = pedidos.filter((p) => p.acougue_id === a.id && p.extras?.avaliacao).slice(0, 5);
  return `
    <section>
      <div class="secao-titulo"><h2>Avaliações</h2><span class="nota-grande">${estrelas(nota)} ${nota.toFixed(1).replace('.', ',')} · ${qtd}</span></div>
      ${recentes.length ? recentes.map((p) => `
        <div class="cartao aval-item">
          <div class="secao-titulo"><b>${esc(p.cliente_nome)}</b><small>${new Date(p.extras.avaliacao.em).toLocaleDateString('pt-BR')}</small></div>
          ${htmlAvaliacao(p.extras.avaliacao)}
        </div>`).join('') : '<p class="aviso-demo" style="text-align:left">As avaliações feitas depois da entrega aparecem aqui.</p>'}
    </section>`;
}

function telaAcougue(r) {
  const a = acougue(r.param);
  if (!a) return { topo: topoMini('Açougue'), html: '<div class="vazio">Açougue não encontrado.</div>' };
  const cat = r.query.get('cat') || 'todos';
  const prods = PRODUTOS.filter((p) => p.acougue === a.id && (cat === 'todos' || p.cat === cat));
  const chip = (id, nome) => `<a class="chip ${cat === id ? 'ativo' : ''}" href="#/acougue/${a.id}?cat=${id}" style="text-decoration:none">${nome}</a>`;
  return {
    topo: topoMini(a.nome),
    html: `
      <div class="loja-capa">
        <span class="ico">${a.icone}</span>
        <h2>${esc(a.nome)} <span class="verificado">✔︎</span>${a.plano === 'destaque' ? ' <span class="selo-destaque">★ Destaque</span>' : ''}</h2>
        <small>${esc(a.endereco)} · Santos - SP</small>
        ${meta(a, 'Entrega ')}
        <div class="selos-loja">
          <span>${ic('check', 'ic-mini')} Parceiro verificado</span>
          <span>🏛️ Alvará e licença sanitária</span>
          <span>🔎 Carne com selo ${esc(a.inspecao.split(' ')[0])}</span>
          <span>🧊 Embalagem térmica lacrada</span>
        </div>
      </div>
      <div class="chips chips-rolar">${chip('todos', 'Todos')}${CATEGORIAS.map((c) => chip(c.id, `${c.icone} ${c.nome}`)).join('')}</div>
      <div class="lista">${porGrupo(prods).map((p) => cartaoProduto(p)).join('')}</div>
      ${htmlAvaliacoesLoja(a)}
      <div class="cartao vendedor">
        <h2 class="subtitulo">Quem vende</h2>
        <div class="linha"><span>Razão social</span><span>${esc(a.razao)}</span></div>
        <div class="linha"><span>CNPJ</span><span>${esc(a.cnpj)}</span></div>
        <div class="linha"><span>Licença sanitária</span><span>${esc(a.licenca)}</span></div>
        <div class="linha"><span>Origem da carne</span><span>${esc(a.inspecao)}</span></div>
        <div class="linha"><span>Intermediado por</span><span>${esc(EMPRESA.razao)} · CNPJ ${esc(EMPRESA.cnpj)}</span></div>
        <p class="aviso-demo">Dados fictícios da demonstração. Identificação exigida pelo Decreto 7.962/2013 (comércio eletrônico).</p>
      </div>`,
  };
}

function categorias() {
  return {
    topo: topoMini('Categorias'),
    html: `<div class="categorias">${CATEGORIAS.map((c) => `
      <a class="cat cat-${c.id}" href="#/categoria/${c.id}"><span class="ico">${c.icone}</span>${esc(c.nome)}</a>`).join('')}</div>`,
  };
}

function categoria(r) {
  const c = CATEGORIAS.find((x) => x.id === r.param) || CATEGORIAS[0];
  // Kits: cada kit aparece uma vez só (pedido da Karla, 16/12). Os botões trocam o açougue; começa pelo Açougue Prime.
  if (c.id === 'kits') {
    const loja = ACOUGUES.find((x) => x.id === r.query.get('loja')) || ACOUGUES[0];
    const chip = (a) => `<a class="chip ${loja.id === a.id ? 'ativo' : ''}" href="#/categoria/kits?loja=${a.id}" style="text-decoration:none">${a.icone} ${esc(a.nome)}</a>`;
    return {
      topo: topoMini(c.nome),
      html: `<div class="chips chips-rolar">${ACOUGUES.map(chip).join('')}</div>
        <div class="lista">${porGrupo(PRODUTOS.filter((p) => p.cat === 'kits' && p.acougue === loja.id)).map((p) => cartaoProduto(p, true)).join('')}</div>`,
    };
  }
  const prods = PRODUTOS.filter((p) => p.cat === c.id);
  return {
    topo: topoMini(c.nome),
    html: `<div class="lista">${porGrupo(prods).map((p) => cartaoProduto(p, true)).join('')}</div>`,
  };
}

function resultadosBusca(q) {
  const termo = normal(q.trim());
  if (!termo) return '<div class="vazio"><span class="grande">🔍</span>Digite um corte, kit ou açougue.</div>';
  // Plano Destaque: o açougue vem no topo da busca, marcado como patrocinado.
  // Kit aparece uma vez só na busca (o do açougue que vem primeiro nos resultados); os cortes seguem um por açougue.
  const achados = porGrupo(PRODUTOS.filter((p) => normal(`${p.nome} ${p.peso} ${p.contem || ''} ${acougue(p.acougue).nome} ${p.cat}`).includes(termo)))
    .filter((p, i, l) => !p.kit || l.findIndex((x) => x.kit === p.kit) === i)
    .sort((a, b) => Number(patrocinado(b)) - Number(patrocinado(a)));
  if (!achados.length) return '<div class="vazio"><span class="grande">🤷</span>Nada encontrado.</div>';
  return `<div class="lista">${achados.map((p) => cartaoProduto(p, true, true)).join('')}</div>`;
}

function busca(r) {
  const q = r.query.get('q') || '';
  return {
    topo: topoMini('Buscar'),
    html: `
      <label class="busca">${ic('busca')} <input id="q" placeholder="O que você procura?" value="${esc(q)}" autocomplete="off"></label>
      <div id="resultados">${resultadosBusca(q)}</div>`,
    depois() {
      const input = document.getElementById('q');
      input.focus();
      input.addEventListener('input', () => { document.getElementById('resultados').innerHTML = resultadosBusca(input.value); });
    },
  };
}

function telaCarrinho() {
  if (!totalItens()) {
    return {
      topo: topoMini('Carrinho'),
      html: '<div class="vazio"><span class="grande">🛒</span><b>Seu carrinho está vazio</b><a class="btn btn-pri" href="#/acougues">Escolher um açougue</a></div>',
    };
  }
  const a = acougue(carrinho.acougue_id);
  const itens = Object.entries(carrinho.itens).map(([id, qtd]) => ({ p: produto(id), qtd }));
  const subtotal = round2(itens.reduce((s, i) => s + i.p.preco * i.qtd, 0));
  const emb = embalagem(kgCarnes(itens));
  const total = round2(subtotal + FRETE + emb.cliente);
  const pag = (id, ico, nome, sub) => `
    <button class="pagamento ${escolha.pagamento === id ? 'ativo' : ''}" data-acao="pagamento" data-id="${id}">
      <span class="ico">${ico}</span><span>${nome}<small>${sub}</small></span></button>`;
  return {
    topo: topoMini('Carrinho'),
    html: `
      <div class="cartao">
        <div class="secao-titulo" style="margin-bottom:6px"><h2>${a.icone} ${esc(a.nome)}</h2><a href="#/acougue/${a.id}">+ itens</a></div>
        ${itens.map(({ p, qtd }) => {
    if (esgotados.has(p.id)) {
      const s = substituto(p.id, esgotados);
      const mesmaLoja = s && s.acougue === p.acougue;
      return `
          <div class="item-car item-esgotado">
            <div><strong>${esc(p.nome)}</strong><small class="alerta-txt">Esgotou agora no açougue</small>
              ${mesmaLoja ? `<button class="sugestao" data-acao="trocar" data-id="${p.id}" data-sub="${s.id}">Trocar por <b>${esc(s.nome)}</b> · ${dinheiro(s.preco)}</button>` : ''}</div>
            <button class="btn btn-sec" data-acao="tirar" data-id="${p.id}">Remover</button>
          </div>`;
    }
    return `
          <div class="item-car">
            <div><strong>${esc(p.nome)}</strong><small>${esc(p.kit ? `${p.kg.toLocaleString('pt-BR')} kg · sacola ${p.sacola}` : p.peso)} · ${dinheiro(p.preco)}</small><small><b>${dinheiro(p.preco * qtd)}</b></small></div>
            <div data-ctl="${p.id}">${controle(p.id)}</div>
          </div>`;
  }).join('')}
      </div>
      <div class="cartao"><div class="campo">Entregar em
        ${htmlEndereco('endereco', enderecoDigitado ?? (cliente?.endereco || CLIENTE_PADRAO.endereco))}</div></div>
      <div class="cartao" style="display:grid;gap:10px">
        <h2 class="subtitulo">Pagamento</h2>
        <div class="pagamentos">
          ${pag('pix', '⚡', 'Pix', 'Aprovação na hora')}
          ${pag('cartao', '💳', 'Cartão de crédito', 'Final 4242')}
          ${pag('vale', '🍽️', 'Vale-alimentação', 'Cartão de benefício · final 8080')}
        </div>
        <p class="aviso-demo">🔒 Pagamento com checagem antifraude. Demonstração: nenhum valor é cobrado de verdade.</p>
      </div>
      <div class="cartao garantias">
        <span>🧊 Sacola térmica lacrada</span>
        <span>${ic('moto', 'ic-mini')} Motoboys cadastrados</span>
        <span>${ic('relogio', 'ic-mini')} Entrega em até ${CONFIG.ENTREGA_MAX_MIN} min</span>
        <span>💬 Atendimento no app</span>
      </div>
      <div class="cartao resumo">
        <div><span>Subtotal</span><span>${dinheiro(subtotal)}</span></div>
        <div><span>Frete</span><span>${dinheiro(FRETE)}</span></div>
        ${emb.sacolas.length ? `<div><span>Embalagem<small class="resumo-nota">Sacola térmica ${emb.sacolas.join(' + ')} · sua parte (o custo é dividido entre você, o açougue e o CORTAÊ)</small></span><span>${dinheiro(emb.cliente)}</span></div>` : ''}
        <div class="total"><span>Total</span><span>${dinheiro(total)}</span></div>
      </div>
      <div class="rodape-fixo"><button class="btn btn-pri btn-bloco" data-acao="finalizar">Fazer pedido · ${dinheiro(total)}</button></div>`,
  };
}

function htmlStatus(p) {
  const s = STATUS[p.status];
  const a = acougue(p.acougue_id);
  const est = estornoDe(p);
  const seg = segundosParaAceite(p);
  const sub = {
    recebido: aceiteAtrasado(p)
      ? `O ${a.nome} está demorando para aceitar. A equipe CORTAÊ já foi avisada e está cuidando disso.`
      : `Aguardando o ${a.nome} confirmar · prazo de aceite ${mmss(seg)}`,
    preparando: `O ${a.nome} está separando seus cortes e lacrando a embalagem térmica`,
    saiu: `Embalagem térmica lacrada · motoboy a caminho${kmDoPedido(p) ? ` (${textoKm(kmDoPedido(p))})` : ''} · chega em ${segundosRestantes(p)}s`,
    entregue: `Entregue às ${hora(p.entregue_em)}, em ${minutosDeEntrega(p)} min (prazo máximo de ${CONFIG.ENTREGA_MAX_MIN} min). Bom apetite! 🍖`,
    recusado: est
      ? `O açougue não pôde atender. Estorno de ${dinheiro(est.valor)} feito no ${p.pagamento === 'pix' ? 'Pix' : 'cartão'}.`
      : 'O açougue não pôde atender. Nada foi cobrado.',
  }[p.status];
  return `
    <div class="status-topo ${p.status === 'recebido' && aceiteAtrasado(p) ? 'status-alerta' : ''}">
      <span class="ico">${s.icone}</span>
      <div><h2>${esc(s.nome)}</h2><p>${esc(sub)}</p></div>
    </div>
    ${p.status === 'saiu' ? `<div class="barra" style="margin-top:14px"><i style="width:${Math.round(progressoEntrega(p) * 100)}%"></i></div>` : ''}
    ${htmlEntregador(p)}
    ${p.status === 'entregue' ? `<div class="selo-termico">🧊 Embalagem térmica lacrada · ${temperaturaEntrega(p)} °C na entrega (regra: até 4 °C)</div>` : ''}
    ${p.extras?.estorno ? `<div class="selo-estorno">↩︎ Estorno de ${dinheiro(p.extras.estorno.valor)} aprovado · ${esc(p.extras.estorno.motivo)}</div>` : ''}`;
}

// Entregador do pedido (script 0.5, item 5): aparece quando o pedido sai para entrega.
function htmlEntregador(p) {
  const m = p.extras?.motoboy;
  if (!m || !['saiu', 'entregue'].includes(p.status)) return '';
  return `<div class="entregador"><span class="ico">${ic('moto')}</span><span><b>${esc(m.nome)}</b><small>${esc(m.moto)} · placa ${esc(m.placa)} · entregador cadastrado</small></span></div>`;
}

// Depois da entrega: conferir, avaliar e pedir de novo (etapas 5 e 6 do blueprint).
function chavePos(p) {
  const e = p.extras || {};
  return [p.status, !!e.conferido_em, !!e.avaliacao, !!e.reclamacao, !!e.estorno].join('|');
}
function htmlPosEntrega(p) {
  const e = p.extras || {};
  const ajuda = `<a class="btn btn-sec btn-bloco" href="#/ajuda/${p.id}">💬 Ajuda com o pedido</a>`;
  if (p.status === 'recusado') {
    return `<button class="btn btn-pri btn-bloco" data-acao="repetir" data-id="${p.id}">Pedir em outro açougue</button>${ajuda}`;
  }
  if (p.status !== 'entregue') return ajuda;
  if (!e.conferido_em) {
    return `
      <div class="cartao receber">
        <h2 class="subtitulo">Confira o seu pedido</h2>
        <ul class="checklist">
          <li>🧊 Embalagem térmica com o lacre intacto</li>
          <li>🌡️ Carne gelada (${temperaturaEntrega(p)} °C medidos na entrega)</li>
          <li>📦 ${p.itens.reduce((s, i) => s + i.qtd, 0)} itens, conforme o pedido</li>
        </ul>
        <button class="btn btn-ok btn-bloco" data-acao="conferir" data-id="${p.id}">${ic('check')} Recebi e conferi</button>
      </div>${ajuda}`;
  }
  if (!e.avaliacao) {
    const sel = avaliando[p.id] || {};
    const linha = (campo, rotulo) => `
      <div class="linha-estrelas"><span>${rotulo}</span><span class="estrelas-escolha">${[1, 2, 3, 4, 5].map((n) => `
        <button class="${(sel[campo] || 0) >= n ? 'on' : ''}" data-acao="estrela" data-id="${p.id}" data-campo="${campo}" data-n="${n}" aria-label="${n} estrela${n > 1 ? 's' : ''}">★</button>`).join('')}</span></div>`;
    return `
      <div class="cartao avaliar">
        <h2 class="subtitulo">Como foi?</h2>
        ${linha('acougue', `${esc(acougue(p.acougue_id).nome)}`)}
        ${linha('entrega', 'Entrega')}
        <textarea id="aval-coment" maxlength="200" rows="2" placeholder="Conte o que achou (opcional)"></textarea>
        <button class="btn btn-pri btn-bloco" data-acao="avaliar" data-id="${p.id}">Enviar avaliação</button>
      </div>${ajuda}`;
  }
  return `
    <div class="cartao avaliado">
      <h2 class="subtitulo">Obrigado pela avaliação! 🙌</h2>
      ${htmlAvaliacao(e.avaliacao)}
      <button class="btn btn-ama btn-bloco" data-acao="repetir" data-id="${p.id}">${ic('ciclo')} Pedir de novo</button>
    </div>${ajuda}`;
}

function telaPedido(r) {
  const p = pedidos.find((x) => x.id === r.param);
  if (!p) return { topo: topoMini('Pedido'), html: '<div class="vazio"><span class="grande">🔎</span>Pedido não encontrado.</div>' };
  const a = acougue(p.acougue_id);
  const pagNome = PAGAMENTOS[p.pagamento] || p.pagamento;
  const emb = p.extras?.embalagem;
  return {
    topo: topoMini(`Pedido #${p.numero}`),
    html: `
      <div class="cartao" id="ped-status">${htmlStatus(p)}</div>
      <div id="ped-pos" class="pos-entrega" data-chave="${chavePos(p)}">${htmlPosEntrega(p)}</div>
      <div class="mapa-cliente" id="mapa"></div>
      <div class="cartao"><ul class="timeline" id="ped-timeline">${htmlTimeline(p)}</ul></div>
      <div class="cartao">
        <div class="secao-titulo" style="margin-bottom:6px"><h2>${a.icone} ${esc(a.nome)}</h2></div>
        ${p.itens.map((i) => `<div class="item-car"><div><strong>${i.qtd}× ${esc(i.nome)}</strong><small>${esc(i.peso || '')}</small></div><b>${dinheiro(i.preco * i.qtd)}</b></div>`).join('')}
        <div class="resumo" style="margin-top:10px">
          <div><span>Frete</span><span>${dinheiro(p.taxa)}</span></div>
          ${emb?.sacolas?.length ? `<div><span>Embalagem · sacola ${esc(emb.sacolas.join(' + '))}</span><span>${dinheiro(emb.cliente)}</span></div>` : ''}
          <div class="total"><span>Total · ${esc(pagNome)}</span><span>${dinheiro(p.total)}</span></div>
        </div>
        <p class="aviso-demo" style="margin-top:10px">📍 ${esc(p.endereco)}${p.extras?.entrega?.local ? `<br>No mapa: ${esc(p.extras.entrega.local)}` : ''}${p.extras?.entrega?.aproximado ? '<br>Não achamos este endereço no mapa: o trajeto mostrado é aproximado.' : ''}</p>
      </div>`,
    depois() {
      mapa = new MapaEntrega(document.getElementById('mapa'), { zoomControl: false });
      mapa.mostrar(p);
    },
  };
}

function atualizarAcompanhamento(p) {
  const st = document.getElementById('ped-status');
  const tl = document.getElementById('ped-timeline');
  if (st) st.innerHTML = htmlStatus(p);
  if (tl) tl.innerHTML = htmlTimeline(p);
  // Só redesenha o bloco de baixo quando a etapa muda, para não apagar as estrelas ou o comentário em andamento.
  const pos = document.getElementById('ped-pos');
  if (pos && pos.dataset.chave !== chavePos(p)) { pos.dataset.chave = chavePos(p); pos.innerHTML = htmlPosEntrega(p); }
  mapa?.mostrar(p);
}

// A assinatura ativa também aparece em "Pedidos", para quem assinou não achar que nada foi pedido (avaliação da Karla, 13/12).
function cartaoAssinaturaPedidos() {
  const as = minhaAssinatura();
  if (!as) return '';
  const k = kitDe(as) || KITS[0];
  const f = frequencia(as.frequencia);
  const pausada = as.status === 'pausada';
  return `<a class="loja" href="#/assinatura">
    <div class="ico">${k.icone}</div>
    <div><strong>Assinatura · ${esc(k.nome)}</strong>
      <small>${esc(f.nome)} · ${esc(acougue(as.acougue_id)?.nome || '')} · ${pausada ? 'pausada' : `próxima entrega ${dataBR(as.proxima_entrega)}`}</small>
      <div class="meta"><span class="selo ${pausada ? 'selo-recebido' : 'selo-entregue'}">${pausada ? 'Pausada' : '🔁 Assinatura ativa'}</span></div></div></a>`;
}

function telaPedidos() {
  const meus = meusPedidos();
  const assin = cartaoAssinaturaPedidos();
  if (!meus.length && !assin) {
    return { topo: topoMini('Meus pedidos'), html: '<div class="vazio"><span class="grande">🧾</span><b>Você ainda não fez pedidos</b><a class="btn btn-pri" href="#/acougues">Fazer o primeiro</a></div>' };
  }
  return {
    topo: topoMini('Meus pedidos'),
    html: `<div class="lista">${assin}${meus.map((p) => {
      const a = acougue(p.acougue_id);
      const n = p.itens.reduce((s, i) => s + i.qtd, 0);
      return `<a class="loja" href="#/pedido/${p.id}">
        <div class="ico">${a?.icone || '🥩'}</div>
        <div><strong>Pedido #${p.numero} · ${esc(a?.nome || '')}</strong>
          <small>${new Date(p.criado_em).toLocaleDateString('pt-BR')} ${hora(p.criado_em)} · ${n} ${n === 1 ? 'item' : 'itens'} · ${dinheiro(p.total)}</small>
          <div class="meta"><span class="selo selo-${p.status}">${STATUS[p.status].icone} ${STATUS[p.status].curto}</span>
            ${p.extras?.avaliacao ? `<span>${estrelas(p.extras.avaliacao.acougue)}</span>` : ''}
            ${estornoDe(p) ? '<span class="selo selo-recusado">↩︎ Estornado</span>' : ''}</div></div></a>`;
    }).join('')}</div>`,
  };
}

function proximaEntrega(dia) {
  const d = new Date(agora());
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== dia) d.setDate(d.getDate() + 1);
  const p2 = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
const dataBR = (ymd) => (ymd ? ymd.split('-').reverse().join('/') : '');

// ---------- Calculadora de churrasco ----------
// Quanto pedir para N pessoas; o que estiver esgotado no açougue vira o substituto sugerido.
function contaChurrasco() {
  const c = calcularChurrasco(festa.adultos, festa.criancas, festa.acougue);
  c.linhas.forEach((l) => {
    if (esgotados.has(l.produto.id)) {
      const sub = substituto(l.produto.id, esgotados);
      l.trocadoDe = l.produto.nome;
      l.produto = sub && sub.acougue === festa.acougue ? sub : null;
      l.subtotal = l.produto ? round2(l.emb * l.produto.preco) : 0;
    }
  });
  c.total = round2(c.linhas.reduce((s, l) => s + l.subtotal, 0));
  return c;
}

function telaChurrasco() {
  const c = contaChurrasco();
  const passo = (campo, rotulo, sub) => `
    <div class="contador"><span><b>${rotulo}</b><small>${sub}</small></span>
      <div class="qtd">
        <button data-acao="festa" data-campo="${campo}" data-d="-1" aria-label="Menos ${rotulo.toLowerCase()}">${ic('menos')}</button>
        <span>${festa[campo]}</span>
        <button data-acao="festa" data-campo="${campo}" data-d="1" aria-label="Mais ${rotulo.toLowerCase()}">${ic('mais')}</button>
      </div></div>`;
  return {
    topo: topoMini('Calculadora de churrasco'),
    html: `
      <div class="intro-assin">
        <h2>🔥 Quanto pedir?</h2>
        <p>Diga quantas pessoas vão. A gente calcula a carne e o resto: carvão, sal, pão de alho e farofa.</p>
      </div>
      <div class="cartao calc-pessoas">
        ${passo('adultos', 'Adultos', '~400 g de carne cada')}
        ${passo('criancas', 'Crianças', '~200 g de carne cada')}
      </div>
      <section><h2 class="passo"><i>🔪</i>Açougue</h2>
        <div class="chips">${ACOUGUES.map((a) => `<button class="chip ${festa.acougue === a.id ? 'ativo' : ''}" data-acao="festa-acougue" data-id="${a.id}">${a.icone} ${esc(a.nome)}</button>`).join('')}</div></section>
      ${c.pessoas ? `
      <div class="cartao calc-result">
        <div class="calc-topo"><span>${c.pessoas} ${c.pessoas === 1 ? 'pessoa' : 'pessoas'}</span><b>${c.kgCarne.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg de carne</b></div>
        ${c.linhas.map((l) => `
          <div class="calc-linha ${l.carne ? '' : 'calc-outro'}">
            <span class="prod-ico cat-${l.produto?.cat || 'outros'}">${l.produto ? icoProduto(l.produto) : '✖️'}</span>
            <span><strong>${l.produto ? esc(l.produto.nome) : esc(l.trocadoDe)}</strong>
              <small>${l.carne ? '' : `precisa de ${l.precisa} · `}${l.emb}× ${esc((l.produto?.peso || '').toLowerCase())}</small>
              ${l.trocadoDe ? `<small class="calc-troca">${l.produto ? `No lugar de ${esc(l.trocadoDe)}, sem estoque hoje` : 'Sem estoque e sem substituto'}</small>` : ''}</span>
            <span class="preco">${l.produto ? dinheiro(l.subtotal) : '—'}</span>
          </div>`).join('')}
        <div class="calc-total"><span>Total dos itens</span><span>${dinheiro(c.total)}</span></div>
      </div>
      <p class="dica-calc">💡 Bebidas não vendemos, mas contem uns 1,5 L por pessoa entre água, refrigerante e cerveja.</p>
      <button class="btn btn-pri btn-bloco" data-acao="churrasco-carrinho">Pôr tudo no carrinho · ${dinheiro(c.total)}</button>`
      : '<div class="vazio"><span class="grande">🍖</span>Coloque pelo menos uma pessoa.</div>'}`,
  };
}

async function churrascoNoCarrinho() {
  const c = contaChurrasco();
  const itens = c.linhas.filter((l) => l.produto && l.emb);
  if (!itens.length) return;
  if (totalItens() > 0) {
    const ok = await confirmar({
      titulo: 'Substituir o carrinho?',
      texto: `O carrinho atual será trocado pelos ${itens.length} itens do churrasco no ${acougue(festa.acougue).nome}.`,
      ok: 'Substituir',
    });
    if (!ok) return;
  }
  carrinho = { acougue_id: festa.acougue, itens: {} };
  itens.forEach((l) => { carrinho.itens[l.produto.id] = (carrinho.itens[l.produto.id] || 0) + l.emb; });
  salvarCarrinho();
  toast('Churrasco no carrinho 🔥', 'ok');
  location.hash = '#/carrinho';
}

// ---------- Calculadora da família (script 0.5, item 4) ----------
function contaFamilia() {
  const adultos = casa.mais ? casa.adultos : casa.pessoas;
  const criancas = casa.mais ? casa.criancas : 0;
  const dias = FAMILIA.periodos.find((x) => x.id === casa.periodo).dias;
  return { adultos, criancas, dias, ...calcularFamilia({ adultos, criancas, dias, refeicoes: casa.refeicoes }, casa.acougue) };
}

function telaFamilia() {
  const c = contaFamilia();
  const kgTxt = (kg) => `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;
  const passo = (campo, rotulo, sub) => `
    <div class="contador"><span><b>${rotulo}</b><small>${sub}</small></span>
      <div class="qtd">
        <button data-acao="casa" data-campo="${campo}" data-d="-1" aria-label="Menos ${rotulo.toLowerCase()}">${ic('menos')}</button>
        <span>${casa[campo]}</span>
        <button data-acao="casa" data-campo="${campo}" data-d="1" aria-label="Mais ${rotulo.toLowerCase()}">${ic('mais')}</button>
      </div></div>`;
  const pessoas = c.adultos + c.criancas;
  const kits = c.kits;
  const convite = casa.periodo !== 'semana' && kits
    ? `<a class="conheca convite-assin" href="#/assinatura?kit=${kits.lista[0].kit.b}"><span><b>🔄 Receber todo mês com a assinatura</b><small>${esc(kits.lista[0].kit.nome)} mensal ou quinzenal, sem precisar lembrar</small></span>${ic('seta')}</a>` : '';
  return {
    topo: topoMini('Carne da semana'),
    html: `
      <div class="intro-assin">
        <h2>🏠 Quanto a sua casa precisa?</h2>
        <p>A gente calcula a carne do dia a dia e mostra o kit pronto ou os cortes para montar do seu jeito.</p>
      </div>
      <section><h2 class="passo"><i>1</i>Quantas pessoas comem em casa?</h2>
        <div class="chips">${[1, 2, 3, 4, 5].map((n) => `<button class="chip ${!casa.mais && casa.pessoas === n ? 'ativo' : ''}" data-acao="casa-pessoas" data-n="${n}">${n}</button>`).join('')}
          <button class="chip ${casa.mais ? 'ativo' : ''}" data-acao="casa-mais">Mais</button></div>
        ${casa.mais ? `<div class="cartao calc-pessoas" style="margin-top:10px">
          ${passo('adultos', 'Adultos', '200 g por refeição')}
          ${passo('criancas', 'Crianças', '100 g por refeição')}</div>` : ''}
      </section>
      <section><h2 class="passo"><i>2</i>Por quanto tempo?</h2>
        <div class="chips">${FAMILIA.periodos.map((x) => `<button class="chip ${casa.periodo === x.id ? 'ativo' : ''}" data-acao="casa-periodo" data-id="${x.id}">${x.nome} · ${x.dias} dias</button>`).join('')}</div></section>
      <section><h2 class="passo"><i>3</i>Refeições com carne por dia</h2>
        <div class="chips">${[1, 2].map((n) => `<button class="chip ${casa.refeicoes === n ? 'ativo' : ''}" data-acao="casa-refeicoes" data-n="${n}">${n}${n === 1 ? ' (padrão)' : ''}</button>`).join('')}</div></section>
      <section><h2 class="passo"><i>4</i>Açougue</h2>
        <div class="chips">${ACOUGUES.map((a) => `<button class="chip ${casa.acougue === a.id ? 'ativo' : ''}" data-acao="casa-acougue" data-id="${a.id}">${a.icone} ${esc(a.nome)}</button>`).join('')}</div></section>
      ${pessoas && c.kgTotal > 0 ? `
      <div class="calc-topo calc-topo-solto"><span>${pessoas} ${pessoas === 1 ? 'pessoa' : 'pessoas'} · ${c.dias} dias</span><b>${kgTxt(c.kgTotal)} de carne</b></div>
      <div class="opcoes-familia">
        <div class="cartao opcao-familia">
          <h3>📦 Kit pronto</h3>
          ${kits ? `${kits.lista.map((x) => `<div class="calc-linha"><span class="prod-ico cat-kits">${x.kit.icone}</span>
              <span><strong>${x.qtd}× ${esc(x.kit.nome)}</strong><small>${kgTxt(x.kit.kg)} cada · ${esc(x.kit.paraQuem)}</small></span>
              <span class="preco">${dinheiro(x.kit.preco * x.qtd)}</span></div>`).join('')}
            <div class="calc-total"><span>${kgTxt(kits.kg)}</span><span>${dinheiro(kits.preco)}</span></div>
            <p class="economia">Economia de ${dinheiro(kits.economia)} (5%) em relação aos cortes avulsos</p>
            <button class="btn btn-pri btn-bloco" data-acao="familia-carrinho" data-tipo="kits">Pôr no carrinho · ${dinheiro(kits.preco)}</button>` : '<p class="aviso-demo">Nenhum kit chega perto deste total.</p>'}
        </div>
        <div class="cartao opcao-familia">
          <h3>🔪 Montar do meu jeito</h3>
          ${c.avulso.grupos.map((g) => `<div class="grupo-familia"><small>${esc(g.nome)} · ${kgTxt(g.kg)}</small>
            ${g.linhas.map((l) => `<div class="calc-linha"><span class="prod-ico cat-${l.produto.cat}">${icoProduto(l.produto)}</span>
              <span><strong>${l.emb}× ${esc(l.produto.nome)}</strong><small>${esc(l.produto.peso.toLowerCase())}${esgotados.has(l.produto.id) ? ' · esgotado hoje' : ''}</small></span>
              <span class="preco">${dinheiro(l.subtotal)}</span></div>`).join('')}</div>`).join('')}
          <div class="calc-total"><span>${kgTxt(c.avulso.kg)}</span><span>${dinheiro(c.avulso.total)}</span></div>
          <button class="btn btn-sec btn-bloco" data-acao="familia-carrinho" data-tipo="avulso">Pôr no carrinho · ${dinheiro(c.avulso.total)}</button>
        </div>
      </div>
      ${convite}
      <p class="aviso-demo">Regra: 200 g por adulto e 100 g por criança em cada refeição com carne; divisão como no Kit Família (43% bovina, 29% frango, 21% suína e 7% linguiça).</p>`
      : '<div class="vazio"><span class="grande">🍖</span>Coloque pelo menos uma pessoa.</div>'}`,
  };
}

async function familiaNoCarrinho(tipo) {
  const c = contaFamilia();
  const novos = {};
  if (tipo === 'kits') {
    if (!c.kits) return;
    c.kits.lista.forEach((x) => { const p = PRODUTOS.find((y) => y.acougue === casa.acougue && y.kit === x.kit.b); novos[p.id] = x.qtd; });
  } else {
    c.avulso.linhas.forEach((l) => {
      const s2 = esgotados.has(l.produto.id) ? substituto(l.produto.id, esgotados) : l.produto;
      if (s2 && s2.acougue === casa.acougue) novos[s2.id] = (novos[s2.id] || 0) + l.emb;
    });
  }
  if (!Object.keys(novos).length) return;
  if (totalItens() > 0) {
    const ok = await confirmar({ titulo: 'Substituir o carrinho?', texto: `O carrinho atual será trocado pela carne da semana no ${acougue(casa.acougue).nome}.`, ok: 'Substituir' });
    if (!ok) return;
  }
  carrinho = { acougue_id: casa.acougue, itens: novos };
  salvarCarrinho();
  toast('Carne da casa no carrinho 🛒', 'ok');
  location.hash = '#/carrinho';
}

// ---------- Assinatura (script 0.5, item 3): qualquer kit, mensal ou quinzenal ----------
const cupomJaUsado = () => assinaturas.some((a) => a.cliente_id === cliente?.id && a.extras?.cupom);
const kitDe = (a) => kit(plano(a.plano_id).id);

function htmlContaAssin(kitB, freqId, cupom) {
  const c = contaAssinatura(kitB, freqId);
  const f = frequencia(freqId);
  const noMes = Math.round(c.total * f.entregas * 100) / 100;
  return `
    <div><span>Carnes${f.fracao < 1 ? ' (meio kit)' : ''}</span><span>${dinheiro(c.carnes)}</span></div>
    <div><span>Frete</span><span>${dinheiro(c.frete)}</span></div>
    <div><span>Taxa de serviço</span><span>${dinheiro(c.servico)}</span></div>
    <div><span>Sacola térmica ${c.sacolas.join(' + ')} (sua parte)</span><span>${dinheiro(c.sacola)}</span></div>
    <div class="total"><span>Por entrega</span><span>${dinheiro(c.total)}</span></div>
    ${f.entregas > 1 ? `<div><span>No mês (${f.entregas} entregas)</span><span>${dinheiro(noMes)}</span></div>` : ''}
    ${cupom ? `<div class="cupom-linha"><span>1ª cobrança com ${CUPOM.codigo}</span><span>${dinheiro(c.total - CUPOM.valor)}</span></div>` : ''}`;
}

function htmlPagamentosAssin() {
  return `<div class="chips">${['pix', 'cartao', 'vale'].map((id) => `<button class="chip ${escolha.pagAssin === id ? 'ativo' : ''}" data-acao="pag-assin" data-id="${id}">${{ pix: '⚡', cartao: '💳', vale: '🍽️' }[id]} ${PAGAMENTOS[id]}</button>`).join('')}</div>`;
}

function telaAssinatura(r) {
  const ativa = minhaAssinatura();
  if (ativa) {
    const k = kitDe(ativa) || KITS[0];
    const f = frequencia(ativa.frequencia);
    const a = acougue(ativa.acougue_id);
    const pausada = ativa.status === 'pausada';
    const meses = Math.min(BRINDE_MESES, ativa.extras?.meses || 0);
    const b = ativa.extras?.brinde;
    const brinde = brindeDe(k.b);
    return {
      topo: topoMini('Assinatura'),
      html: `
        <div class="assin-ativa">
          <span class="ico">${k.icone}</span>
          <h2>${esc(k.nome)} · ${esc(f.nome.toLowerCase())}</h2>
          <span class="selo ${pausada ? 'selo-recebido' : 'selo-entregue'}" style="justify-self:start">${pausada ? 'Pausada' : `${ic('check', 'ic-mini')} Ativa`}</span>
          <div class="linha"><span>O que vem</span><span>${esc(k.contem)}${f.fracao < 1 ? ' (meio kit em cada entrega)' : ''}</span></div>
          <div class="linha"><span>Frequência</span><span>${esc(f.desc)} · ${DIAS_SEMANA[ativa.dia_semana]}</span></div>
          <div class="linha"><span>Açougue</span><span>${esc(a.nome)}</span></div>
          <div class="linha"><span>Pagamento</span><span>${esc(PAGAMENTOS[ativa.extras?.pagamento] || 'Pix')}</span></div>
          <div class="linha"><span>Próxima entrega</span><span>${pausada ? '—' : dataBR(ativa.proxima_entrega)}</span></div>
        </div>
        <div class="cartao resumo">${htmlContaAssin(k.b, f.id, CUPOM_NA_DEMO && ativa.extras?.cupom && !ativa.extras?.cupom_usado_em)}</div>
        <div class="presente com-arte ${b?.status === 'pendente' ? 'presente-pendente' : ''}">
          <span>${b?.status === 'pendente'
            ? `<b>Parabéns, você completou 12 meses seguidos de assinatura! 🎉 Seu presente: ${esc(b.nome)}</b><small>Mês ${BRINDE_MESES} de ${BRINDE_MESES} ✓ · O presente vai junto com a primeira entrega depois dos 12 meses${pausada ? ' (quando retomar)' : ''}.</small>
               <span class="barra barra-meses"><i style="width:100%"></i></span>`
            : b?.status === 'entregue'
              ? `<b>${esc(b.nome)} entregue ✓</b><small>Obrigado por estes 12 meses com o CORTAÊ.</small>`
              : `<b>12 meses de assinatura: ganhe ${esc(brinde.nome)}</b><small>Mês ${meses} de ${BRINDE_MESES} · o presente é liberado só quando completar os 12 meses seguidos</small>
                 <span class="barra barra-meses"><i style="width:${Math.round((meses / BRINDE_MESES) * 100)}%"></i></span>`}</span>
          ${htmlArtesBrinde(brinde.artes)}
        </div>
        ${b ? '' : '<button class="btn btn-ama btn-bloco" data-acao="simular-meses">Simular 12 meses seguidos</button>'}
        <button class="btn btn-sec btn-bloco" data-acao="pausar">${pausada ? 'Retomar assinatura' : 'Pausar assinatura'}</button>
        <button class="btn btn-sec btn-bloco" data-acao="cancelar-assin">Cancelar assinatura</button>
        <p class="aviso-demo">Demonstração: a assinatura não gera cobrança.</p>`,
    };
  }
  const pedido = r?.query?.get('kit');
  if (pedido && kit(pedido) && escolha.kitVeio !== pedido) { escolha.kit = pedido; escolha.kitVeio = pedido; }
  const k = kit(escolha.kit);
  const f = frequencia(escolha.freq);
  const usado = cupomJaUsado();
  return {
    topo: topoMini('Assinatura'),
    html: `
      <div class="intro-assin">
        <h2>Carne fresca sem precisar lembrar</h2>
        <p>Escolha o kit, a frequência e o dia. O açougue separa e o motoboy entrega.</p>
      </div>
      <div class="promo-assin com-arte">
        <span><b>🎁 12 meses de assinatura</b>
          <small>Depois de 12 meses seguidos, você ganha o pegador de carne CORTAÊ. Quem assina o Kit Churrasco ganha também a faca.</small></span>
        ${htmlArtesBrinde([ARTE_BRINDE.pegador, ARTE_BRINDE.faca], ['Todos os assinantes', 'Kit Churrasco'])}
      </div>
      <section><h2 class="passo"><i>1</i>Kit</h2>
        <div class="planos">${KITS.map((x) => `
          <button class="plano ${escolha.kit === x.b ? 'ativo' : ''}" data-acao="kit-assin" data-id="${x.b}">
            ${x.destaque ? '<span class="fita">MAIS ESCOLHIDO</span>' : ''}
            <span class="ico">${x.icone}</span><span><strong>${esc(x.nome)}</strong><small>${esc(x.paraQuem)} · ${x.kg.toLocaleString('pt-BR')} kg</small>
              <small class="kit-contem">${esc(x.contem)}</small></span>
            <span class="preco">${dinheiro(precoAssinatura(x.b, escolha.freq))}<small><br>por entrega</small></span></button>`).join('')}
        </div></section>
      <section><h2 class="passo"><i>2</i>Frequência</h2>
        <div class="chips">${FREQUENCIAS.map((x) => `<button class="chip ${escolha.freq === x.id ? 'ativo' : ''}" data-acao="freq" data-id="${x.id}">${x.nome} · ${x.desc}</button>`).join('')}</div>
        ${f.fracao < 1 ? '<small class="kit-contem">No quinzenal, cada entrega leva metade das quantidades do kit.</small>' : ''}</section>
      <section><h2 class="passo"><i>3</i>Dia da entrega</h2>
        <div class="chips">${[1, 2, 3, 4, 5, 6].map((d) => `<button class="chip ${escolha.dia === d ? 'ativo' : ''}" data-acao="dia" data-id="${d}">${DIAS_SEMANA[d].slice(0, 3)}</button>`).join('')}</div></section>
      <section><h2 class="passo"><i>4</i>Açougue</h2>
        <div class="chips">${ACOUGUES.map((a) => `<button class="chip ${escolha.acougue === a.id ? 'ativo' : ''}" data-acao="assin-acougue" data-id="${a.id}">${a.icone} ${esc(a.nome)}</button>`).join('')}</div></section>
      <section><h2 class="passo"><i>5</i>Pagamento</h2>${htmlPagamentosAssin()}</section>
      ${CUPOM_NA_DEMO ? `
      <section class="cupom"><h2 class="passo"><i>6</i>Cupom</h2>
        <form class="cupom-form" data-acao-form="cupom">
          <input id="cupom" maxlength="20" placeholder="Ex.: ${CUPOM.codigo}" value="${esc(escolha.cupom)}" autocomplete="off" autocapitalize="characters">
          <button class="btn btn-sec" type="submit">Aplicar</button>
        </form>
        <small class="cupom-ajuda">${escolha.cupomOk ? `✓ ${CUPOM.codigo}: ${dinheiro(CUPOM.valor)} de desconto na 1ª cobrança` : usado ? 'Você já usou o cupom de boas-vindas.' : `${CUPOM.codigo}: ${dinheiro(CUPOM.valor)} na 1ª cobrança da assinatura · uso único por CPF · não vale para compra avulsa`}</small>
      </section>` : ''}
      <div class="cartao resumo">
        <div><span><b>${esc(k.nome)}</b> · ${esc(f.nome.toLowerCase())}</span><span>${esc(DIAS_SEMANA[escolha.dia])}</span></div>
        ${htmlContaAssin(k.b, f.id, CUPOM_NA_DEMO && escolha.cupomOk)}
        <div><span>Primeira entrega</span><span>${dataBR(proximaEntrega(escolha.dia))}</span></div>
      </div>
      <button class="btn btn-pri btn-bloco" data-acao="assinar">Assinar ${esc(k.nome)} · ${dinheiro(precoAssinatura(k.b, f.id))} por entrega</button>
      <p class="aviso-demo">Demonstração: a assinatura não gera cobrança.</p>`,
  };
}

// ---------- Atendimento (chat no app e reclamação, etapa 6 do blueprint) ----------
function htmlChat(p) {
  const nome = (cliente?.nome || '').split(' ')[0];
  const msgs = [{ de: 'cortae', texto: `Olá${nome ? `, ${nome}` : ''}! Sou o atendimento CORTAÊ. Como posso ajudar com o pedido #${p.numero}?` },
    ...(p.extras?.chat || [])];
  return msgs.map((m) => `<div class="msg msg-${m.de === 'cliente' ? 'eu' : 'cortae'}">${m.de === 'acougue' ? `<b>${esc(acougue(p.acougue_id).nome)}</b>` : ''}${esc(m.texto)}${m.em ? `<small>${hora(m.em)}</small>` : ''}</div>`).join('');
}
function opcoesChat(p) {
  const op = [['onde', 'Onde está meu pedido?']];
  if (p.status === 'entregue' && !p.extras?.reclamacao) op.push(...Object.entries(MOTIVOS));
  op.push(['pessoa', 'Falar com uma pessoa']);
  return op.map(([id, t]) => `<button class="chip" data-acao="chat-op" data-id="${p.id}" data-op="${id}">${esc(t)}</button>`).join('');
}
function telaAjuda(r) {
  const p = pedidos.find((x) => x.id === r.param);
  if (!p) return { topo: topoMini('Ajuda'), html: '<div class="vazio">Pedido não encontrado.</div>' };
  return {
    topo: topoMini(`Ajuda · Pedido #${p.numero}`),
    html: `
      <div class="chat" id="chat">${htmlChat(p)}</div>
      <div class="chips" id="chat-op">${opcoesChat(p)}</div>
      <form class="chat-envio" data-id="${p.id}">
        <input id="chat-txt" maxlength="200" placeholder="Escreva sua mensagem" autocomplete="off">
        <button class="btn btn-pri" type="submit">Enviar</button>
      </form>
      <p class="aviso-demo">Demonstração: as respostas do atendimento são automáticas.</p>`,
    depois() {
      const chat = document.getElementById('chat');
      chat.lastElementChild?.scrollIntoView({ block: 'end' });
    },
  };
}
function atualizarChat(p) {
  const chat = document.getElementById('chat');
  const op = document.getElementById('chat-op');
  if (!chat) return;
  const antes = chat.childElementCount;
  chat.innerHTML = htmlChat(p);
  op.innerHTML = opcoesChat(p);
  if (chat.childElementCount !== antes) chat.lastElementChild?.scrollIntoView({ block: 'end', behavior: 'smooth' });
}

function respostaOnde(p) {
  const a = acougue(p.acougue_id);
  return {
    recebido: `O ${a.nome} ainda vai aceitar o pedido. Se passar do prazo, nossa equipe cobra o açougue.`,
    preparando: `O ${a.nome} está separando os cortes e lacrando a embalagem térmica.`,
    saiu: `O motoboy está a caminho e chega em cerca de ${segundosRestantes(p)} segundos. Acompanhe no mapa.`,
    entregue: `O pedido foi entregue às ${hora(p.entregue_em)}.`,
    recusado: 'O açougue recusou o pedido. Se você pagou pelo app, o estorno já foi feito.',
  }[p.status];
}

// Grava mensagens em sequência: cada escrita parte do pedido mais novo, para não perder a anterior.
async function falar(p, ...msgs) {
  let atual = p;
  for (const m of msgs) {
    if (m.espera) await esperar(m.espera);
    const fresco = pedidos.find((x) => x.id === atual.id) || atual;
    const extras = { chat: [...(fresco.extras?.chat || []), { de: m.de, texto: m.texto, em: new Date(agora()).toISOString() }], ...(m.extras || {}) };
    atual = await api.atualizarExtras(atual.id, extras);
    const i = pedidos.findIndex((x) => x.id === atual.id);
    if (i >= 0) pedidos[i] = atual;
    if (rota().nome === 'ajuda') atualizarChat(atual);
  }
}

async function opcaoChat(p, op) {
  const a = acougue(p.acougue_id);
  if (op === 'onde') return falar(p, { de: 'cliente', texto: 'Onde está meu pedido?' }, { de: 'cortae', texto: respostaOnde(p), espera: 900 });
  const em = () => new Date(agora()).toISOString();
  const fresco = () => pedidos.find((x) => x.id === p.id) || p;
  if (op === 'pessoa') {
    // "Falar com uma pessoa" abre um ticket para a equipe (painel gerencial).
    return falar(p, { de: 'cliente', texto: 'Quero falar com uma pessoa.', extras: { tickets: abrirTicket(fresco(), 'chat', 'Pediu para falar com uma pessoa', em()) } },
      { de: 'cortae', texto: 'Certo! Abrimos um atendimento: uma pessoa da equipe CORTAÊ já está com o seu histórico e responde por aqui.', espera: 900 });
  }
  const motivo = MOTIVOS[op];
  return falar(p, { de: 'cliente', texto: motivo },
    { de: 'cortae', texto: `Sinto muito! Abrimos a reclamação e avisamos o ${a.nome}. Se for aprovado, o estorno de ${dinheiro(p.total)} volta pelo mesmo meio de pagamento.`, espera: 900,
      extras: { reclamacao: { motivo, em: em() }, tickets: abrirTicket(fresco(), 'reclamacao', motivo, em()) } });
}

// ---------- Sobre o CORTAÊ (plano de negócio) ----------
function telaSobre() {
  return {
    topo: topoMini('Sobre o CORTAÊ'),
    html: `
      <img class="sobre-marca" src="img/marca.jpg" alt="CORTAÊ — Escolha. Peça. Receba!">
      <div class="cartao sobre">
        <h2 class="subtitulo">O que é</h2>
        <p>Uma plataforma de delivery de carnes, no modelo dos aplicativos de delivery de comida: você escolhe um açougue parceiro de Santos, monta o pedido ou escolhe um kit pronto e recebe em casa. O CORTAÊ não tem açougue próprio: reúne os açougues do bairro em um só app e cuida da vitrine, do pagamento, das assinaturas e do atendimento.</p>
      </div>
      <div class="passos-sobre">
        <div><b>1</b><span>Escolha</span><small>açougue, cortes ou kit</small></div>
        <div><b>2</b><span>Peça</span><small>pague com segurança</small></div>
        <div><b>3</b><span>Receba!</span><small>embalagem lacrada e gelada</small></div>
      </div>
      <div class="cartao sobre">
        <h2 class="subtitulo">Quatro frentes</h2>
        <div class="linha"><span>🥩 Açougues</span><span>Vitrine dos parceiros da cidade, com selo de verificação</span></div>
        <div class="linha"><span>📦 Kits</span><span>Solteiro, Casal, Premium, Família e Churrasco</span></div>
        <div class="linha"><span>🔄 Assinatura</span><span>Qualquer kit, mensal ou quinzenal</span></div>
        <div class="linha"><span>🧺 Outros produtos</span><span>Itens que completam o pedido</span></div>
      </div>
      <div class="cartao sobre">
        <h2 class="subtitulo">Por que dá para confiar</h2>
        <ul class="checklist">
          <li>✔︎ Só entra açougue com CNPJ ativo, alvará, licença sanitária e carne de origem inspecionada (SIF, SISP ou SIM) conferidos</li>
          <li>🧊 Sacola térmica lacrada e entrega em até ${CONFIG.ENTREGA_MAX_MIN} minutos</li>
          <li>🛵 Entregas feitas por motoboys cadastrados e aprovados pela equipe</li>
          <li>🔒 Pagamento com checagem antifraude</li>
          <li>⭐ Nota de cada açougue visível, dada por quem comprou</li>
          <li>💬 Atendimento no app, com estorno quando algo dá errado</li>
        </ul>
      </div>
      <div class="cartao sobre">
        <h2 class="subtitulo">Missão, visão e valores</h2>
        <p><b>Missão.</b> ${esc(EMPRESA.missao)}</p>
        <p><b>Visão.</b> ${esc(EMPRESA.visao)}</p>
        <div class="chips">${EMPRESA.valores.map((v) => `<span class="chip ativo">${esc(v)}</span>`).join('')}</div>
      </div>
      <div class="cartao sobre">
        <h2 class="subtitulo">Por que "CORTAÊ"</h2>
        <p>"Corta", dos cortes de carne, com "ê", expressão descontraída que passa proximidade, modernidade e brasilidade. O pin de localização no Ê representa a entrega; o vermelho e o amarelo lembram carne, churrasco e apetite.</p>
      </div>
      <a class="conheca" href="parceiro.html"><span><b>Tem um açougue?</b><small>Seja parceiro do CORTAÊ</small></span>${ic('seta')}</a>
      <a class="conheca" href="motoboy.html"><span><b>🛵 Seja entregador</b><small>Cadastre-se para fazer as entregas do CORTAÊ</small></span>${ic('seta')}</a>
      <p class="aviso-demo">${esc(EMPRESA.razao)} · CNPJ ${esc(EMPRESA.cnpj)} · ${esc(EMPRESA.sede)}<br>Demonstração do TCC: dados fictícios.</p>`,
  };
}

function conta() {
  const fonte = api?.fonte === 'supabase'
    ? 'Supabase · tempo real entre aparelhos'
    : 'Local · só entre abas deste navegador';
  return {
    topo: topoMini('Minha Conta'),
    html: `
      <div class="cartao" style="display:grid;gap:12px">
        <label class="campo">Nome<input id="c-nome" maxlength="40" value="${esc(cliente?.nome || '')}"></label>
        <div class="campo">Endereço de entrega${htmlEndereco('c-end', cliente?.endereco || '')}</div>
        <button class="btn btn-pri" data-acao="salvar-conta">Salvar</button>
      </div>
      <div class="cartao">
        <div class="opcao"><span>Tema<small>Claro ou escuro</small></span><button class="btn btn-sec" data-tema-btn></button></div>
        <a class="opcao" href="#/pedidos"><span>Meus pedidos<small>${meusPedidos().length} pedido(s)</small></span>${ic('seta')}</a>
        <a class="opcao" href="#/assinatura"><span>Minha assinatura<small>${minhaAssinatura() ? 'Ativa' : 'Nenhuma'}</small></span>${ic('seta')}</a>
        <a class="opcao" href="#/sobre"><span>Sobre o CORTAÊ<small>Como funciona, missão e valores</small></span>${ic('seta')}</a>
        <a class="opcao" href="motoboy.html"><span>Seja entregador<small>Cadastro de motoboy parceiro</small></span>${ic('seta')}</a>
      </div>
      <div class="cartao">
        <div class="opcao"><span>Telas da demonstração<small>Abra em outro aparelho ou aba</small></span></div>
        <a class="opcao" href="acougue.html" target="_blank" rel="noopener"><span>🔪 Painel do açougue</span><span>↗</span></a>
        <a class="opcao" href="monitor.html" target="_blank" rel="noopener"><span>📺 Monitor da TV</span><span>↗</span></a>
        <a class="opcao" href="parceiro.html" target="_blank" rel="noopener"><span>🤝 Seja parceiro (cadastro do açougue)</span><span>↗</span></a>
        <a class="opcao" href="motoboy.html" target="_blank" rel="noopener"><span>🛵 Seja entregador (cadastro do motoboy)</span><span>↗</span></a>
        <a class="opcao" href="gestao.html" target="_blank" rel="noopener"><span>📊 Painel gerencial (gestão)</span><span>↗</span></a>
        <div class="opcao"><span>Dados<small>${esc(fonte)}</small></span></div>
        <button class="opcao opcao-perigo" data-acao="zerar"><span>Zerar demonstração<small>Apaga pedidos, assinaturas, estoque, cadastros e o histórico de exemplo de todos</small></span>${ic('reiniciar')}</button>
      </div>
      <p class="aviso-demo">CORTAÊ · demonstração do TCC · versão ${CONFIG.RELEASE}</p>`,
  };
}

const VIEWS = {
  inicio, acougues: listaAcougues, acougue: telaAcougue, categorias, categoria, busca,
  carrinho: telaCarrinho, pedido: telaPedido, pedidos: telaPedidos, assinatura: telaAssinatura, conta,
  ajuda: telaAjuda, sobre: telaSobre, churrasco: telaChurrasco, familia: telaFamilia,
};

// ---------- Ações ----------
function atualizarControle(id) {
  document.querySelectorAll(`[data-ctl="${id}"]`).forEach((el) => { el.innerHTML = controle(id); });
  const grupo = produto(id)?.grupo;
  if (grupo) atualizarCompra(grupo);
}
function atualizarCompra(grupo) {
  document.querySelectorAll(`[data-compra="${grupo}"]`).forEach((el) => { el.innerHTML = htmlCompra(grupo); });
}

async function adicionar(id, n = 1) {
  const p = produto(id);
  if (carrinho.acougue_id && carrinho.acougue_id !== p.acougue && totalItens() > 0) {
    const ok = await confirmar({
      titulo: 'Trocar de açougue?',
      texto: `Seu carrinho tem itens do ${acougue(carrinho.acougue_id).nome}. Cada pedido é de um açougue só; para pedir no ${acougue(p.acougue).nome}, o carrinho será esvaziado.`,
      ok: 'Esvaziar e adicionar',
    });
    if (!ok) return;
    const antigos = Object.keys(carrinho.itens);
    carrinho = { acougue_id: null, itens: {} };
    antigos.forEach(atualizarControle);
  }
  carrinho.acougue_id = p.acougue;
  carrinho.itens[id] = (carrinho.itens[id] || 0) + n;
  salvarCarrinho();
  atualizarControle(id);
  if (rota().nome === 'carrinho') render();
  return true;
}

// "Adicionar compra": põe no carrinho a quantidade escolhida no cartão e volta o seletor para 1.
async function comprar(grupo) {
  const p = produtoEscolhido(grupo);
  const e = escolhaDe(grupo);
  if (!p || esgotados.has(p.id)) return;
  const n = e.qtd;
  if (!(await adicionar(p.id, n))) return;
  e.qtd = 1;
  atualizarCompra(grupo);
  toast(`${n}× ${p.nome}${p.g ? ` (${p.g === 1000 ? '1 kg' : '500 g'})` : ''} no carrinho 🛒`, 'ok');
  document.querySelectorAll('[data-badge]').forEach((b) => { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); });
}

function remover(id) {
  if (!carrinho.itens[id]) return;
  carrinho.itens[id] -= 1;
  if (carrinho.itens[id] <= 0) delete carrinho.itens[id];
  if (!totalItens()) carrinho.acougue_id = null;
  salvarCarrinho();
  atualizarControle(id);
  if (rota().nome === 'carrinho') render();
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Repete um pedido: só os itens que ainda têm estoque; se o açougue recusou, troca para o mesmo corte em outro.
async function repetir(id) {
  const p = pedidos.find((x) => x.id === id);
  if (!p) return;
  const outro = p.status === 'recusado';
  const itens = {};
  let lojaNova = null;
  for (const i of p.itens) {
    let pid = i.produto_id;
    if (outro) {
      const alt = PRODUTOS.find((x) => x.nome === i.nome && x.acougue !== p.acougue_id && !esgotados.has(x.id) && (!lojaNova || x.acougue === lojaNova));
      if (!alt) continue;
      lojaNova = alt.acougue;
      pid = alt.id;
    }
    if (!esgotados.has(pid) && produto(pid)) itens[pid] = i.qtd;
  }
  if (!Object.keys(itens).length) { toast('Esses itens estão esgotados agora. Veja as sugestões no açougue.', 'erro'); return; }
  if (totalItens() > 0) {
    const ok = await confirmar({ titulo: 'Substituir o carrinho?', texto: 'O carrinho atual será trocado pelos itens deste pedido.', ok: 'Substituir' });
    if (!ok) return;
  }
  carrinho = { acougue_id: lojaNova || p.acougue_id, itens };
  salvarCarrinho();
  const faltou = p.itens.length - Object.keys(itens).length;
  toast(faltou ? `Itens no carrinho · ${faltou} esgotado(s) ficou(aram) de fora` : 'Itens no carrinho 🛒', 'ok');
  location.hash = '#/carrinho';
}

// Notificação no estilo push do celular (avisos de status, estorno e lembrete de recompra).
function notificar(titulo, texto, link) {
  const el = document.createElement(link ? 'a' : 'div');
  el.className = 'push';
  if (link) el.href = link;
  el.innerHTML = `<img src="img/icone-180.png" alt=""><div><small>CORTAÊ · agora</small><b>${esc(titulo)}</b><span>${esc(texto)}</span></div>`;
  el.setAttribute('role', 'status');
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('entra'));
  el.addEventListener('click', () => el.remove());
  setTimeout(() => el.classList.remove('entra'), 4600);
  setTimeout(() => el.remove(), 5200);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(180);
}

async function finalizar(botao) {
  const semEstoque = Object.keys(carrinho.itens).filter((id) => esgotados.has(id));
  if (semEstoque.length) { toast('Troque ou remova os itens esgotados antes de pedir.', 'erro'); return; }
  botao.disabled = true;
  const endereco = document.getElementById('endereco').value.trim() || cliente.endereco;
  cliente.endereco = endereco;
  LS.set('cortae.cliente', cliente);
  const a = acougue(carrinho.acougue_id);
  const itens = Object.entries(carrinho.itens).map(([id, qtd]) => {
    const p = produto(id);
    return { produto_id: id, nome: p.nome, peso: p.kit ? `${p.kg.toLocaleString('pt-BR')} kg · sacola ${p.sacola}` : p.peso, icone: p.icone, qtd, preco: p.preco, kg: p.kg, cat: p.cat };
  });
  const subtotal = round2(itens.reduce((s, i) => s + i.preco * i.qtd, 0));
  const emb = embalagem(kgCarnes(itens.map((i) => ({ p: produto(i.produto_id), qtd: i.qtd }))));
  const dados = {
    cliente_id: cliente.id, cliente_nome: cliente.nome, endereco, acougue_id: a.id, itens,
    subtotal, taxa: FRETE, total: round2(subtotal + FRETE + emb.cliente), pagamento: escolha.pagamento,
    extras: { embalagem: emb },
  };
  const online = escolha.pagamento !== 'dinheiro';
  // Etapa 3 do blueprint: cobrança com checagem de fraude e confirmação por e-mail (tudo encenado).
  const passos = online
    ? ['Checagem antifraude', 'Pagamento aprovado', 'Pedido enviado ao açougue', 'Confirmação enviada por e-mail']
    : ['Pedido enviado ao açougue', 'Confirmação enviada por e-mail'];
  const tela = document.createElement('div');
  tela.className = 'processando';
  tela.innerHTML = `<div class="roda"></div><h2>${online ? 'Processando pagamento…' : 'Enviando pedido…'}</h2>
    <ul class="passos-pag">${passos.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  document.body.appendChild(tela);
  const itensPag = [...tela.querySelectorAll('.passos-pag li')];
  const marcar = (i) => itensPag[i]?.classList.add('ok');
  let pedido;
  try {
    const animacao = (async () => { for (let i = 0; i < passos.length - 1; i++) { await esperar(650); marcar(i); } })();
    // Endereço diferente do padrão: acha o ponto no mapa e a rota pelas ruas (até 7 s) e grava no pedido,
    // para as três telas mostrarem o mesmo caminho. Se não achar, o pedido segue com a rota fixa do açougue.
    const padrao = chaveEndereco(endereco) === chaveEndereco(CLIENTE_PADRAO.endereco);
    const entrega = padrao ? null : await prepararEntrega(endereco, a.pos, 7000, pontoDoEndereco(endereco));
    if (entrega) dados.extras.entrega = entrega;
    else if (!padrao) dados.extras.entrega = { aproximado: true };
    [pedido] = await Promise.all([api.criarPedido(dados), animacao]);
  } catch (e) {
    tela.remove();
    botao.disabled = false;
    console.error(e);
    toast('O pedido não foi enviado. Confira a internet e toque em "Fazer pedido" de novo.', 'erro');
    return;
  }
  marcar(passos.length - 1);
  tela.querySelector('.roda').outerHTML = `<div class="certo">${ic('check')}</div>`;
  tela.querySelector('h2').textContent = online ? 'Pagamento aprovado!' : 'Pedido enviado!';
  tela.querySelector('h2').insertAdjacentHTML('afterend', `<p>Pedido #${pedido.numero} · ${esc(a.nome)}</p>`);
  // Se o açougue já aceitou durante a animação, o tempo real já registrou o status novo: não volta atrás.
  if (!statusVistos.has(pedido.id)) statusVistos.set(pedido.id, pedido.status);
  enderecoDigitado = null;
  carrinho = { acougue_id: null, itens: {} };
  salvarCarrinho();
  await recarregar();
  if (!pedidos.some((p) => p.id === pedido.id)) pedidos.unshift(pedido);
  await esperar(1100);
  location.replace(`#/pedido/${pedido.id}`); // o "voltar" do pedido não cai no carrinho vazio
  tela.remove();
}

async function assinar() {
  const cupom = CUPOM_NA_DEMO && escolha.cupomOk && !cupomJaUsado();
  const a = await api.criarAssinatura({
    cliente_id: cliente.id, cliente_nome: cliente.nome, endereco: cliente.endereco,
    plano_id: escolha.kit, prazo: 'mensal', frequencia: escolha.freq, dia_semana: escolha.dia,
    acougue_id: escolha.acougue, proxima_entrega: proximaEntrega(escolha.dia),
    extras: { meses: 0, pagamento: escolha.pagAssin, valor_entrega: precoAssinatura(escolha.kit, escolha.freq), ...(cupom ? { cupom: CUPOM.codigo } : {}) },
  });
  escolha.cupom = '';
  escolha.cupomOk = false;
  await recarregar();
  if (!assinaturas.some((x) => x.id === a.id)) assinaturas.unshift(a);
  toast('Assinatura ativada! 🎉', 'ok');
  render();
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const { acao, id } = el.dataset;
  if (!pronto && ['finalizar', 'assinar', 'simular-meses', 'churrasco-carrinho', 'familia-carrinho', 'pausar','cancelar-assin', 'zerar', 'conferir', 'avaliar', 'chat-op', 'repetir'].includes(acao)) {
    toast('Carregando… toque de novo em um instante.');
    return;
  }
  switch (acao) {
    case 'repetir': return repetir(id);
    case 'tirar':
      delete carrinho.itens[id];
      if (!totalItens()) carrinho.acougue_id = null;
      salvarCarrinho();
      return render();
    case 'trocar': {
      const q = carrinho.itens[id];
      delete carrinho.itens[id];
      carrinho.itens[el.dataset.sub] = (carrinho.itens[el.dataset.sub] || 0) + q;
      salvarCarrinho();
      toast(`Trocado por ${produto(el.dataset.sub).nome}`, 'ok');
      return render();
    }
    case 'conferir':
      el.disabled = true;
      await api.atualizarExtras(id, { conferido_em: new Date(agora()).toISOString() });
      await recarregar();
      return atualizarAcompanhamento(pedidos.find((x) => x.id === id));
    case 'estrela': {
      avaliando[id] = { ...(avaliando[id] || {}), [el.dataset.campo]: Number(el.dataset.n) };
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.n) <= Number(el.dataset.n)));
      return;
    }
    case 'avaliar': {
      const sel = avaliando[id] || {};
      if (!sel.acougue || !sel.entrega) { toast('Toque nas estrelas do açougue e da entrega.', 'erro'); return; }
      el.disabled = true;
      const comentario = document.getElementById('aval-coment')?.value.trim() || '';
      const p = await api.atualizarExtras(id, { avaliacao: { ...sel, comentario, em: new Date(agora()).toISOString() } });
      delete avaliando[id];
      await recarregar();
      atualizarAcompanhamento(pedidos.find((x) => x.id === id) || p);
      toast('Avaliação enviada. Obrigado! ⭐', 'ok');
      // Lembrete de recompra: na vida real viria dias depois; na demo, alguns segundos.
      setTimeout(() => notificar('Hora de repor? 🥩', `Peça de novo o pedido #${p.numero} em um toque.`, '#/'), 7000);
      return;
    }
    case 'chat-op': {
      const p = pedidos.find((x) => x.id === id);
      if (!p) return;
      document.querySelectorAll('#chat-op button').forEach((b) => { b.disabled = true; });
      try { await opcaoChat(p, el.dataset.op); } finally { document.querySelectorAll('#chat-op button').forEach((b) => { b.disabled = false; }); }
      return;
    }
    case 'add': {
      const ok = await adicionar(id);
      if (ok && rota().nome !== 'carrinho') toast(`${produto(id).nome} no carrinho 🛒`, 'ok'); // sugestão de substituto
      return;
    }
    case 'comprar': return comprar(el.dataset.grupo);
    case 'bandeja': escolhaDe(el.dataset.grupo).g = Number(el.dataset.g); return atualizarCompra(el.dataset.grupo);
    case 'sel-mais': case 'sel-menos': {
      const e2 = escolhaDe(el.dataset.grupo);
      e2.qtd = Math.max(1, Math.min(20, e2.qtd + (acao === 'sel-mais' ? 1 : -1)));
      return atualizarCompra(el.dataset.grupo);
    }
    case 'menos': return remover(id);
    case 'voltar': if (history.length > 1) history.back(); else location.hash = '#/'; return;
    // pushState não dispara hashchange: a tela de busca é montada dentro do toque e o iPhone abre o teclado no foco.
    case 'ir-busca': history.pushState(null, '', '#/busca'); render(); return;
    case 'pagamento':
      escolha.pagamento = id;
      document.querySelectorAll('.pagamento').forEach((b) => b.classList.toggle('ativo', b.dataset.id === id));
      return;
    case 'finalizar': return finalizar(el);
    case 'kit-assin': escolha.kit = id; return render();
    case 'pag-assin': escolha.pagAssin = id; return render();
    case 'casa-pessoas': casa.pessoas = Number(el.dataset.n); casa.mais = false; return render();
    case 'casa-mais': casa.mais = true; return render();
    case 'casa': {
      const campo = el.dataset.campo;
      casa[campo] = Math.max(0, Math.min(30, casa[campo] + Number(el.dataset.d)));
      return render();
    }
    case 'casa-periodo': casa.periodo = id; return render();
    case 'casa-refeicoes': casa.refeicoes = Number(el.dataset.n); return render();
    case 'casa-acougue': casa.acougue = id; return render();
    case 'familia-carrinho': return familiaNoCarrinho(el.dataset.tipo);
    case 'festa': {
      const campo = el.dataset.campo;
      festa[campo] = Math.max(0, Math.min(200, festa[campo] + Number(el.dataset.d)));
      return render();
    }
    case 'festa-acougue': festa.acougue = id; return render();
    case 'churrasco-carrinho': return churrascoNoCarrinho();
    case 'simular-meses': {
      // "12 meses de assinatura": na demo, os 12 meses passam na hora e o presente fica pendente para a próxima entrega.
      const a = minhaAssinatura();
      if (!a) { await recarregar(); return render(); }
      const k = kitDe(a);
      const br = brindeDe(k?.b);
      el.disabled = true;
      try {
        await api.atualizarAssinatura(a.id, {
          extras: { ...(a.extras || {}), meses: BRINDE_MESES, brinde: { nome: br.nome, icone: br.icone, status: 'pendente', em: new Date(agora()).toISOString() } },
        });
      } finally { el.disabled = false; }
      await recarregar();
      notificar(`12 meses de assinatura! ${br.icone}`, `Você completou 12 meses seguidos e ganhou ${br.nome}. Ele vai junto com a primeira entrega depois dos 12 meses.`, '#/assinatura');
      return render();
    }
    case 'freq': escolha.freq = id; return render();
    case 'dia': escolha.dia = Number(id); return render();
    case 'assin-acougue': escolha.acougue = id; return render();
    case 'assinar': el.disabled = true; return assinar().catch((err) => { el.disabled = false; throw err; });
    case 'pausar': {
      // A assinatura pode ter sumido (demo zerada em outro aparelho): só redesenha.
      const a = minhaAssinatura();
      if (!a) { await recarregar(); return render(); }
      el.disabled = true;
      const pausar = a.status === 'ativa';
      try {
        await api.atualizarAssinatura(a.id, pausar
          ? { status: 'pausada' }
          : { status: 'ativa', proxima_entrega: proximaEntrega(a.dia_semana) });
      } finally { el.disabled = false; }
      await recarregar();
      toast(pausar ? 'Assinatura pausada' : 'Assinatura retomada', 'ok');
      return render();
    }
    case 'cancelar-assin': {
      const ok = await confirmar({ titulo: 'Cancelar a assinatura?', texto: 'Você pode assinar de novo quando quiser.', ok: 'Cancelar assinatura', cancelar: 'Manter', perigo: true });
      if (!ok) return;
      const a = minhaAssinatura();
      if (a) await api.atualizarAssinatura(a.id, { status: 'cancelada' });
      await recarregar();
      return render();
    }
    case 'salvar-conta': {
      cliente.nome = document.getElementById('c-nome').value.trim() || cliente.nome;
      cliente.endereco = document.getElementById('c-end').value.trim() || cliente.endereco;
      LS.set('cortae.cliente', cliente);
      return toast('Dados salvos', 'ok');
    }
    case 'zerar': {
      const ok = await confirmar({ titulo: 'Zerar a demonstração?', texto: 'Apaga todos os pedidos e assinaturas, em todos os aparelhos. A numeração volta para 1.', ok: 'Zerar tudo', perigo: true });
      if (!ok) return;
      await api.zerar();
      carrinho = { acougue_id: null, itens: {} };
      salvarCarrinho();
      statusVistos.clear();
      await recarregar();
      toast('Demonstração zerada', 'ok');
      return render();
    }
    default:
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('.cupom-form');
  if (!form) return;
  e.preventDefault();
  const codigo = document.getElementById('cupom').value.trim().toUpperCase();
  escolha.cupom = codigo;
  if (codigo !== CUPOM.codigo) { escolha.cupomOk = false; toast('Cupom não encontrado.', 'erro'); }
  else if (cupomJaUsado()) { escolha.cupomOk = false; toast('O cupom de boas-vindas é de uso único por CPF, e você já usou.', 'erro'); }
  else { escolha.cupomOk = true; toast(`Cupom aplicado: ${dinheiro(CUPOM.valor)} na 1ª cobrança`, 'ok'); }
  render();
});

document.addEventListener('submit', async (e) => {
  const form = e.target.closest('.chat-envio');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input');
  const texto = input.value.trim();
  const p = pedidos.find((x) => x.id === form.dataset.id);
  if (!texto || !p || !pronto) return;
  input.value = '';
  await falar(p, { de: 'cliente', texto },
    { de: 'cortae', texto: 'Recebemos sua mensagem. Um atendente da equipe CORTAÊ responde por aqui em instantes.', espera: 900 });
});

// ---------- Dados ao vivo ----------
// Recargas podem se cruzar (evento do tempo real + recarga de segurança): só vale a resposta da mais nova.
// Sem isso, uma resposta velha que chega depois volta o pedido para o status anterior e repete o aviso.
let ultimaCarga = 0;
async function recarregar() {
  const minha = ++ultimaCarga;
  const dados = await Promise.all([api.listarPedidos(), api.listarAssinaturas(), api.listarEsgotados(), api.listarParceiros()]);
  if (minha !== ultimaCarga) return false;
  let lista;
  [pedidos, assinaturas, lista, parceiros] = dados;
  esgotados = new Set(lista.map((x) => x.produto_id));
  return true;
}

const TEXTO_PUSH = {
  preparando: 'O açougue aceitou e está separando seus cortes.',
  saiu: 'Embalagem térmica lacrada. O motoboy está a caminho!',
  entregue: 'Chegou! Confira o lacre e conte como foi.',
  recusado: 'O açougue não pôde atender. Toque para ver o estorno.',
};
function avisarMudancas() {
  for (const p of meusPedidos()) {
    const antes = statusVistos.get(p.id);
    if (antes && antes !== p.status) {
      const s = STATUS[p.status];
      notificar(`${s.icone} Pedido #${p.numero}: ${s.nome}`, TEXTO_PUSH[p.status] || '', `#/pedido/${p.id}`);
    }
    statusVistos.set(p.id, p.status);
    // Estorno aprovado pelo açougue depois de uma reclamação.
    const estorno = !!p.extras?.estorno;
    if (extrasVistos.has(p.id) && estorno && !extrasVistos.get(p.id)) {
      notificar('↩︎ Estorno aprovado', `${dinheiro(p.extras.estorno.valor)} do pedido #${p.numero} voltam pelo mesmo meio de pagamento.`, `#/ajuda/${p.id}`);
    }
    extrasVistos.set(p.id, estorno);
  }
}

let assinaturaDados = '';
async function aoMudar(msg) {
  if (!(await recarregar())) return; // uma recarga mais nova vai cuidar da tela
  if (msg?.tipo === 'reset') statusVistos.clear();
  // A recarga de segurança (tela que volta a aparecer, a cada 5 s) só redesenha se algo mudou de fato,
  // para não mexer na tela enquanto a pessoa escolhe um plano ou preenche um campo.
  const antesEsgotados = assinaturaDados ? JSON.parse(assinaturaDados)[2] : [];
  const agoraDados = JSON.stringify([pedidos, assinaturas, [...esgotados].sort(), parceiros]);
  const mudouEstoque = JSON.stringify(antesEsgotados) !== JSON.stringify([...esgotados].sort());
  const igual = agoraDados === assinaturaDados;
  assinaturaDados = agoraDados;
  if (msg?.tipo === 'sync' && igual) return;
  avisarMudancas();
  const r = rota();
  if (r.nome === 'pedido') {
    const p = pedidos.find((x) => x.id === r.param);
    if (p && mapa) atualizarAcompanhamento(p);
    else if (!p && msg?.tipo === 'reset') location.hash = '#/'; // demo zerada: volta para o início
    else render();
  } else if (r.nome === 'ajuda') {
    const p = pedidos.find((x) => x.id === r.param);
    if (p) atualizarChat(p);
    else if (msg?.tipo === 'reset') location.hash = '#/';
  } else if (['acougues', 'acougue', 'categoria', 'carrinho', 'churrasco', 'familia'].includes(r.nome)) {
    render(); // estoque, notas e novos parceiros
  } else if (r.nome === 'busca') {
    if (mudouEstoque) document.getElementById('q')?.dispatchEvent(new Event('input'));
  } else if (r.nome === 'inicio' && mudouEstoque) {
    render();
  } else if (r.nome === 'inicio') {
    const slot = document.getElementById('slot-ativo');
    if (slot) slot.innerHTML = slotAtivo();
  } else if (r.nome === 'pedidos' || r.nome === 'assinatura') {
    render();
  } else if (r.nome === 'conta' && !document.activeElement?.matches('input')) {
    render(); // contagem de pedidos e assinatura; não redesenha no meio da digitação
  }
}

function boasVindas() {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'boas-vindas';
    el.innerHTML = `
      <form class="caixa">
        <img src="img/marca.jpg" alt="CORTAÊ — Escolha. Peça. Receba!">
        <div class="cartao">
          <h2>Bem-vindo(a)! 👋</h2>
          <label class="campo">Como você se chama?<input id="bv-nome" required maxlength="40" placeholder="Seu nome" autocomplete="given-name"></label>
          <div class="campo">Endereço de entrega${htmlEndereco('bv-end', CLIENTE_PADRAO.endereco)}</div>
          <button class="btn btn-pri btn-bloco" type="submit">Começar</button>
        </div>
      </form>`;
    el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      cliente = {
        id: novoId(),
        nome: el.querySelector('#bv-nome').value.trim() || 'Cliente',
        endereco: el.querySelector('#bv-end').value.trim() || CLIENTE_PADRAO.endereco,
      };
      LS.set('cortae.cliente', cliente);
      el.remove();
      resolve();
    });
    document.body.appendChild(el);
    el.querySelector('#bv-nome').focus();
  });
}

async function iniciar() {
  render();
  api = await db();
  await recarregar();
  pronto = true;
  meusPedidos().forEach((p) => statusVistos.set(p.id, p.status));
  if (!cliente) await boasVindas();
  render();
  assinaturaDados = JSON.stringify([pedidos, assinaturas, [...esgotados].sort(), parceiros]);
  meusPedidos().forEach((p) => extrasVistos.set(p.id, !!p.extras?.estorno));
  api.ouvir((msg) => aoMudar(msg).catch((e) => {
    if (msg?.tipo === 'sync') console.warn(e); // sem rede: a próxima recarga tenta de novo, sem toast
    else toast('Sem conexão com o servidor. Confira a internet.', 'erro');
  }));
  window.addEventListener('hashchange', render);
  setInterval(() => {
    const r = rota();
    if (r.nome !== 'pedido') return;
    const p = pedidos.find((x) => x.id === r.param);
    if (p?.status === 'saiu' || p?.status === 'recebido') atualizarAcompanhamento(p); // motoboy e prazo de aceite
  }, 500);
  setInterval(() => concluirEntregasVencidas(api, pedidos).catch(() => {}), 1000);
}

iniciar();
