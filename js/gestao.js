// Painel gerencial de qualidade (script 0.5 da Karla, item 6). Só para a gestão do CORTAÊ: não aparece no app do
// cliente, no painel do açougue nem na TV. Na demo, entrada por PIN; no produto real, login com perfil de gestor.
// 5 indicadores com semáforo; as faixas ficam em js/metas.js.
import { db } from './db.js?v=0.5.7';
import { CONFIG } from './config.js?v=0.5.7';
import { ACOUGUES, MOTOBOYS_EXEMPLO, MOTOBOY_RECEBE, acougue } from './catalogo.js?v=0.5.7';
import { METAS, corMeta, PIN_GESTAO } from './metas.js?v=0.5.7';
import { ticketAberto, fecharTickets } from './regras.js?v=0.5.7';
import { gerarHistorico } from './historico.js?v=0.5.7';
import { esc, dinheiro, hora, tempoDesde, iniciarTema, toast, confirmar, vigiarErros } from './ui.js?v=0.5.7';
import { ic, pintarIcones } from './icones.js?v=0.5.7';
import { agora } from './relogio.js?v=0.5.7';

vigiarErros();
iniciarTema();
pintarIcones();

const $corpo = document.getElementById('corpo');
const $periodo = document.getElementById('f-periodo');
const $acougue = document.getElementById('f-acougue');
const CHAVE_PIN = 'cortae.gestao.ok';

let api;
let pedidos = [];
let historico = [];
let motoboys = [];

$acougue.innerHTML += ACOUGUES.map((a) => `<option value="${a.id}">${a.icone} ${esc(a.nome)}</option>`).join('');
$periodo.addEventListener('change', render);
$acougue.addEventListener('change', render);

const H24 = 24 * 3600000;
const pct = (n, d) => (d ? (n / d) * 100 : null);
const fmt = (meta, v) => (v === null ? '—' : meta.tipo === 'nota' ? v.toFixed(2).replace('.', ',') : `${v.toFixed(1).replace('.', ',')}%`);

function noPeriodo(lista) {
  const dias = Number($periodo.value);
  const inicio = new Date(agora());
  inicio.setHours(0, 0, 0, 0);
  if (dias > 1) inicio.setDate(inicio.getDate() - (dias - 1));
  return lista.filter((p) => new Date(p.criado_em) >= inicio);
}
const todos = () => [...pedidos, ...historico];
const doAcougue = (lista) => ($acougue.value === 'todos' ? lista : lista.filter((p) => p.acougue_id === $acougue.value));

// Os 5 indicadores de uma lista de pedidos. campoNota: 'media' (açougue e entrega) ou 'entrega' (tabela dos entregadores).
function indicadores(lista, campoNota = 'media') {
  const entregues = lista.filter((p) => p.status === 'entregue');
  const tickets = lista.flatMap((p) => p.extras?.tickets || []);
  const agoraMs = agora();
  // Ticket ainda aberto e com menos de 24 h está no prazo: só entra na conta quando fecha ou quando passa de 24 h.
  const contam = tickets.filter((t) => t.fechado_em || agoraMs - new Date(t.aberto_em).getTime() > H24);
  const em24 = contam.filter((t) => t.fechado_em && new Date(t.fechado_em) - new Date(t.aberto_em) <= H24);
  const noPrazo = entregues.filter((p) => p.entregue_em && new Date(p.entregue_em) - new Date(p.criado_em) <= CONFIG.ENTREGA_MAX_MIN * 60000);
  const notas = lista.filter((p) => p.extras?.avaliacao).map((p) => (campoNota === 'entrega'
    ? p.extras.avaliacao.entrega : (p.extras.avaliacao.acougue + p.extras.avaliacao.entrega) / 2));
  return {
    reclamacoes: pct(entregues.filter((p) => p.extras?.reclamacao).length, entregues.length),
    devolucoes: pct(entregues.filter((p) => p.extras?.estorno).length, entregues.length),
    tickets: pct(em24.length, contam.length),
    prazo: pct(noPrazo.length, entregues.length),
    nota: notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : null,
    _n: { entregues: entregues.length, tickets: tickets.length, contam: contam.length, notas: notas.length },
  };
}

function cartoesKpi(v) {
  const detalhe = {
    reclamacoes: `${Math.round((v.reclamacoes ?? 0) * v._n.entregues / 100)} de ${v._n.entregues} entregues`,
    devolucoes: `${Math.round((v.devolucoes ?? 0) * v._n.entregues / 100)} de ${v._n.entregues} entregues`,
    tickets: `${v._n.tickets} tickets no período${v._n.tickets > v._n.contam ? ` · ${v._n.tickets - v._n.contam} ainda dentro das 24 h` : ''}`,
    prazo: `prazo prometido: ${CONFIG.ENTREGA_MAX_MIN} min`,
    nota: `${v._n.notas} avaliações`,
  };
  return METAS.map((m) => {
    const cor = corMeta(m, v[m.id]);
    return `<div class="kpi-g sem-${cor}">
      <span class="farol" aria-hidden="true"><i></i><i></i><i></i></span>
      <small>${esc(m.nome)}</small>
      <strong>${fmt(m, v[m.id])}</strong>
      <span class="det">${esc(detalhe[m.id])}</span>
      <span class="faixa"><b>${esc(m.meta)}</b><br>${esc(m.alerta)}</span>
      <span class="leitura">${{ verde: 'Na meta', amarelo: 'Pede atenção', vermelho: 'Pede plano de ação', cinza: 'Sem dados no período' }[cor]}</span>
    </div>`;
  }).join('');
}

function celula(m, v) {
  return `<td class="cel sem-${corMeta(m, v)}"><i></i>${fmt(m, v)}</td>`;
}
function tabela(titulo, linhas) {
  return `
    <section class="bloco-g">
      <h2>${titulo}</h2>
      <div class="rolar"><table class="tabela">
        <thead><tr><th></th><th>Entregues</th>${METAS.map((m) => `<th>${esc(m.nome)}</th>`).join('')}</tr></thead>
        <tbody>${linhas.map((l) => `<tr><td>${l.nome}</td><td>${l.v._n.entregues}</td>${METAS.map((m) => celula(m, l.v[m.id])).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </section>`;
}

// Entregadores: os 3 de exemplo (já aprovados) e os que se cadastraram em motoboy.html.
function entregadores() {
  return [
    ...MOTOBOYS_EXEMPLO.map((m) => ({ id: m.id, nome: m.nome, moto: `${m.moto} · ${m.placa}`, bairro: m.bairro, status: 'aprovado', exemplo: true, base: m.nota })),
    ...motoboys.filter((m) => m.status !== 'cadastro').map((m) => ({
      id: m.id, nome: m.dados?.nome || 'Motoboy', moto: `${m.dados?.modelo || ''} ${m.dados?.ano || ''} · ${m.dados?.placa || ''}`,
      bairro: m.dados?.bairro, status: m.status, motivo: m.dados?.motivo, enviado: m.dados?.enviado_em || m.criado_em, registro: m,
    })),
  ];
}
const NOME_STATUS = { analise: 'Em análise', aprovado: 'Aprovado', pendente: 'Pendente', recusado: 'Recusado' };
const SELO_STATUS = { analise: 'selo-preparando', aprovado: 'selo-entregue', pendente: 'selo-recebido', recusado: 'selo-recusado' };

function htmlEntregadores(lista) {
  const periodo = noPeriodo(todos());
  return `
    <section class="bloco-g">
      <h2>Entregadores <small>${lista.filter((m) => m.status === 'aprovado').length} aprovados · ${lista.filter((m) => m.status === 'analise').length} em análise · ${dinheiro(MOTOBOY_RECEBE)} por entrega</small></h2>
      <div class="rolar"><table class="tabela">
        <thead><tr><th>Entregador</th><th>Moto</th><th>Status</th><th>Nota</th><th>Entregas</th><th>A receber</th><th></th></tr></thead>
        <tbody>${lista.map((m) => {
    const deles = periodo.filter((p) => p.extras?.motoboy?.id === m.id && p.status === 'entregue');
    const notas = deles.filter((p) => p.extras?.avaliacao).map((p) => p.extras.avaliacao.entrega);
    const nota = notas.length ? notas.reduce((s, n) => s + n, 0) / notas.length : m.base ?? null;
    const acoes = m.registro && ['analise', 'pendente'].includes(m.status)
      ? `<button class="btn btn-ok" data-acao="aprovar" data-id="${m.id}">Aprovar</button>
         ${m.status === 'analise' ? `<button class="btn btn-sec" data-acao="pendencia" data-id="${m.id}">Pedir ajuste</button>` : ''}
         <button class="btn btn-sec" data-acao="recusar" data-id="${m.id}">Recusar</button>` : '';
    return `<tr class="${m.status === 'analise' ? 'linha-nova' : ''}">
      <td><b>${esc(m.nome)}</b><br><small>${esc(m.bairro || '')}${m.exemplo ? ' · exemplo' : ` · cadastro de ${new Date(m.enviado).toLocaleDateString('pt-BR')} ${hora(m.enviado)}`}</small></td>
      <td>${esc(m.moto)}</td>
      <td><span class="selo ${SELO_STATUS[m.status] || ''}">${NOME_STATUS[m.status] || m.status}</span>${m.motivo && m.status !== 'aprovado' ? `<br><small>${esc(m.motivo)}</small>` : ''}</td>
      <td>${nota === null ? '—' : `★ ${nota.toFixed(1).replace('.', ',')}`}</td>
      <td>${deles.length}</td>
      <td>${dinheiro(deles.length * MOTOBOY_RECEBE)}</td>
      <td class="acoes-g">${acoes}</td>
    </tr>`;
  }).join('')}</tbody>
      </table></div>
    </section>`;
}

function htmlMotivos(lista) {
  const cont = {};
  lista.filter((p) => p.extras?.reclamacao).forEach((p) => { cont[p.extras.reclamacao.motivo] = (cont[p.extras.reclamacao.motivo] || 0) + 1; });
  const ord = Object.entries(cont).sort((a, b) => b[1] - a[1]);
  const max = ord[0]?.[1] || 1;
  return `
    <section class="bloco-g">
      <h2>Motivo mais comum das reclamações</h2>
      ${ord.length ? `<p class="motivo-top">${esc(ord[0][0])} <small>${ord[0][1]} de ${ord.reduce((s, x) => s + x[1], 0)}</small></p>
        <div class="barras">${ord.map(([m, n]) => `<div class="barra-m"><span>${esc(m)}</span><span class="trilho"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></div>`).join('')}</div>`
    : '<p class="dica-painel">Nenhuma reclamação no período.</p>'}
    </section>`;
}

function htmlTickets(lista) {
  const abertos = lista.filter((p) => ticketAberto(p)).map((p) => ({ p, t: ticketAberto(p) }))
    .sort((a, b) => (a.t.aberto_em < b.t.aberto_em ? -1 : 1)); // do mais antigo para o mais novo
  return `
    <section class="bloco-g">
      <h2>Tickets abertos <small>${abertos.length}</small></h2>
      ${abertos.length ? `<div class="tickets">${abertos.map(({ p, t }) => `
        <div class="ticket ${agora() - new Date(t.aberto_em).getTime() > H24 ? 'atrasado' : ''}">
          <span class="ico">${t.origem === 'reclamacao' ? '⚠' : '💬'}</span>
          <span><b>Pedido #${p.numero} · ${esc(p.cliente_nome)}</b><small>${esc(t.motivo)} · ${esc(acougue(p.acougue_id)?.nome || '')} · aberto ${tempoDesde(t.aberto_em)}</small></span>
          ${p.id.startsWith('hist-') ? '' : `<button class="btn btn-pri" data-acao="responder" data-id="${p.id}">Responder e fechar</button>`}
        </div>`).join('')}</div>
        <p class="dica-painel">Um ticket fecha com o estorno aprovado pelo açougue ou com a resposta da equipe.</p>`
    : '<p class="dica-painel">Nenhum ticket aberto. Eles abrem quando o cliente reclama ou toca em "Falar com uma pessoa" no chat.</p>'}
    </section>`;
}

// Quadro "Como ler este painel" (pedido da Karla, 0.5.7): explica a tela para quem não é da área.
function htmlGuia(aberto) {
  return `
    <details class="guia-g" id="guia-g"${aberto ? ' open' : ''}>
      <summary>❓ Como ler este painel</summary>
      <ul>
        <li>Cada cartão é um <b>indicador de qualidade</b> do serviço, calculado com os pedidos do <b>período</b> e do <b>açougue</b> escolhidos no topo.</li>
        <li><b>Semáforo:</b> 🟢 verde = na meta · 🟡 amarelo = pede atenção · 🔴 vermelho = pede um plano de ação · ⚪ cinza = ainda sem pedidos no período.</li>
        <li><b>Reclamações</b> e <b>Devoluções</b>: quanto <b>menor</b>, melhor. <b>Tickets resolvidos em até 24 h</b>, <b>Entregas no prazo</b> e <b>Nota média</b>: quanto <b>maior</b>, melhor.</li>
        <li><b>Ticket</b> é um chamado do cliente: abre quando o cliente reclama de um pedido ou toca em "Falar com uma pessoa" no chat.</li>
        <li><b>"Carregar 30 dias de exemplo"</b> cria pedidos fictícios só para este painel ter o que mostrar na apresentação. Eles não aparecem no app do cliente, no açougue nem na TV, e o botão de recomeçar apaga tudo.</li>
        <li>Mais abaixo: o motivo mais comum das reclamações, os tickets abertos, os mesmos indicadores por açougue e por entregador e o cadastro dos entregadores.</li>
        <li>As metas são propostas do CORTAÊ.</li>
      </ul>
    </details>`;
}

function render() {
  if (!api) return;
  const lista = doAcougue(noPeriodo(todos()));
  const v = indicadores(lista);
  const nomePeriodo = $periodo.selectedOptions[0].textContent.toLowerCase();
  const ents = entregadores();
  const doPeriodo = noPeriodo(todos());
  const guiaAberto = document.getElementById('guia-g')?.open; // a tela se redesenha sozinha; o quadro fica como estava
  $corpo.innerHTML = `
    ${htmlGuia(guiaAberto)}
    <div class="kpis-g">${cartoesKpi(v)}</div>
    <p class="dica-painel">Período: ${esc(nomePeriodo)} · ${$acougue.value === 'todos' ? 'todos os açougues' : esc(acougue($acougue.value).nome)} · ${lista.length} pedidos${historico.length ? ' (inclui os 30 dias de exemplo)' : ''}. Verde é a meta, amarelo pede atenção e vermelho pede um plano de ação; as metas são propostas do CORTAÊ.</p>
    <div class="duas-g">${htmlMotivos(lista)}${htmlTickets(doAcougue(todos()))}</div>
    ${tabela('Indicadores por açougue', ACOUGUES.map((a) => ({ nome: `${a.icone} ${esc(a.nome)}`, v: indicadores(doPeriodo.filter((p) => p.acougue_id === a.id)) })))}
    ${tabela('Indicadores por entregador', ents.filter((m) => m.status === 'aprovado').map((m) => ({ nome: esc(m.nome), v: indicadores(doAcougue(doPeriodo).filter((p) => p.extras?.motoboy?.id === m.id), 'entrega') })))}
    ${htmlEntregadores(ents)}`;
  document.getElementById('cont-analise').textContent = ents.filter((m) => m.status === 'analise').length || '';
}

let ultimaCarga = 0;
async function recarregar() {
  const minha = ++ultimaCarga;
  const dados = await Promise.all([api.listarPedidos(), api.listarHistorico(), api.listarMotoboys()]);
  if (minha !== ultimaCarga) return false;
  [pedidos, historico, motoboys] = dados;
  return true;
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const { acao, id } = el.dataset;
  el.disabled = true;
  try {
    if (acao === 'historico') {
      await api.gravarHistorico(gerarHistorico());
      toast('30 dias de exemplo carregados', 'ok');
    }
    if (acao === 'zerar') {
      const ok = await confirmar({ titulo: 'Zerar a demonstração?', texto: 'Apaga pedidos, assinaturas, estoque, cadastros de parceiros e de motoboys e o histórico de exemplo, em todos os aparelhos.', ok: 'Zerar tudo', perigo: true });
      if (!ok) { el.disabled = false; return; }
      await api.zerar();
      toast('Demonstração zerada', 'ok');
    }
    if (acao === 'responder') {
      const p = pedidos.find((x) => x.id === id);
      const em = new Date(agora()).toISOString();
      await api.atualizarExtras(id, {
        tickets: fecharTickets(p, 'resposta da equipe', em),
        chat: [...(p.extras?.chat || []), { de: 'cortae', texto: 'Aqui é da equipe CORTAÊ: vimos o seu pedido e já tratamos com o açougue. Qualquer coisa, é só chamar por aqui.', em }],
      });
      toast(`Ticket do pedido #${p.numero} fechado`, 'ok');
    }
    if (['aprovar', 'pendencia', 'recusar'].includes(acao)) {
      const m = motoboys.find((x) => x.id === id);
      let motivo = '';
      if (acao !== 'aprovar') {
        motivo = prompt(acao === 'pendencia' ? 'Qual ajuste o motoboy precisa fazer?' : 'Motivo da recusa (opcional)',
          acao === 'pendencia' ? 'Foto do certificado do curso ilegível' : '') ?? null;
        if (motivo === null) { el.disabled = false; return; }
      }
      const status = { aprovar: 'aprovado', pendencia: 'pendente', recusar: 'recusado' }[acao];
      await api.atualizarMotoboy(id, { status, dados: { ...m.dados, motivo, [`${status}_em`]: new Date(agora()).toISOString() } });
      toast(`${m.dados?.nome || 'Motoboy'}: ${NOME_STATUS[status].toLowerCase()}`, 'ok');
    }
    await recarregar();
    render();
  } catch (err) {
    el.disabled = false;
    throw err;
  }
});

function pedirPin() {
  return new Promise((resolve) => {
    try { if (sessionStorage.getItem(CHAVE_PIN) === '1') { resolve(); return; } } catch { /* sem armazenamento */ }
    const el = document.createElement('div');
    el.className = 'boas-vindas';
    el.innerHTML = `
      <form class="caixa">
        <div class="cartao pin">
          <h2>📊 Painel gerencial</h2>
          <p>Área da gestão do CORTAÊ. Na demonstração, a entrada é por um PIN simples; no produto real, será login com perfil de gestor.</p>
          <label class="campo">PIN<input id="pin" inputmode="numeric" maxlength="8" autocomplete="off" required></label>
          <small class="dica-painel">PIN da demonstração: ${PIN_GESTAO}</small>
          <button class="btn btn-pri btn-bloco" type="submit">Entrar</button>
          <a class="btn btn-sec btn-bloco" href="index.html">🏠 Voltar ao início</a>
        </div>
      </form>`;
    el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (el.querySelector('#pin').value.trim() !== PIN_GESTAO) { toast('PIN incorreto', 'erro'); return; }
      try { sessionStorage.setItem(CHAVE_PIN, '1'); } catch { /* sem armazenamento */ }
      el.remove();
      resolve();
    });
    document.body.appendChild(el);
    el.querySelector('#pin').focus();
  });
}

async function iniciar() {
  await pedirPin();
  api = await db();
  await recarregar();
  render();
  api.ouvir(async (msg) => {
    const antes = JSON.stringify([pedidos, historico, motoboys]);
    try {
      if (!(await recarregar())) return;
    } catch (e) {
      if (msg?.tipo === 'sync') { console.warn(e); return; }
      throw e;
    }
    if (msg?.tipo === 'sync' && antes === JSON.stringify([pedidos, historico, motoboys])) return;
    render();
  });
  if (api.fonte === 'local') toast('Modo local: só mostra o que foi feito neste navegador.', '');
}

iniciar();
