// "Seja entregador": cadastro do motoboy em 7 etapas (script 0.5 da Karla, item 5).
// Tudo encenado: nenhum documento é enviado de verdade e o "Preencher com exemplo" usa dados fictícios
// (nunca CPF, CNH ou placa reais). A aprovação é feita pela equipe no painel gerencial (gestao.html).
import { db } from './db.js?v=0.5.1';
import { EMPRESA, MOTOBOY_RECEBE, FRETE } from './catalogo.js?v=0.5.1';
import { esc, dinheiro, iniciarTema, toast, vigiarErros } from './ui.js?v=0.5.1';
import { ic, pintarIcones } from './icones.js?v=0.5.1';

vigiarErros();
iniciarTema();
pintarIcones();

const $etapas = document.getElementById('etapas');
const $corpo = document.getElementById('corpo');
const CHAVE = 'cortae.motoboy.id';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

const ETAPAS = [
  { n: 1, nome: 'Inscrição', desc: 'Nome, CPF, nascimento, contato e bairro' },
  { n: 2, nome: 'Documentos', desc: 'CNH A com EAR, CRLV, curso e foto' },
  { n: 3, nome: 'Moto', desc: 'Placa, modelo e ano' },
  { n: 4, nome: 'Repasse', desc: 'Pix ou conta no CPF ou CNPJ (MEI)' },
  { n: 5, nome: 'Disponibilidade', desc: 'Dias, turnos e bairros' },
  { n: 6, nome: 'Treinamento e termo', desc: 'Sacola lacrada, entrega em mãos e LGPD' },
  { n: 7, nome: 'Validação', desc: 'A equipe CORTAÊ aprova ou recusa' },
];
const DOCS = [
  { id: 'cnh', nome: 'CNH categoria A com EAR', desc: 'Observação "exerce atividade remunerada"' },
  { id: 'crlv', nome: 'Documento da moto (CRLV)', desc: 'Licenciamento em dia' },
  { id: 'curso', nome: 'Certificado do curso de motofretista', desc: 'Curso especializado (Lei 12.009/2009)' },
  { id: 'foto', nome: 'Foto do rosto', desc: 'Para o cliente reconhecer quem entrega' },
];
const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const TURNOS = ['Manhã', 'Tarde', 'Noite'];
const BAIRROS = ['Gonzaga', 'Boqueirão', 'Embaré', 'Aparecida', 'Ponta da Praia', 'Pompeia', 'José Menino', 'Campo Grande', 'Vila Mathias', 'Vila Belmiro', 'Macuco', 'Centro'];
const TREINOS = [
  { id: 'sacola', nome: 'Sacola térmica lacrada', desc: 'Retirar no açougue a sacola térmica já lacrada e levar fechada no baú' },
  { id: 'lacre', nome: 'Conferir o lacre', desc: 'Conferir o lacre na retirada e mostrar ao cliente na entrega' },
  { id: 'maos', nome: 'Entregar em mãos', desc: 'Entregar em mãos ao cliente, sem deixar na portaria sem combinar' },
];
const STATUS = {
  cadastro: { nome: 'Cadastro em andamento', cls: '' },
  analise: { nome: 'Em análise', cls: '' },
  aprovado: { nome: 'Aprovado', cls: 'ok' },
  pendente: { nome: 'Pendente', cls: 'pend' },
  recusado: { nome: 'Recusado', cls: 'pend' },
};

// Dados de exemplo: fictícios. O CPF e a placa usam formatos de exemplo, não números de pessoas ou motos reais.
const EXEMPLO = {
  nome: 'Lucas Ferreira (exemplo)', cpf: '000.000.000-00', nascimento: '1998-04-12', celular: '(13) 90000-0000',
  email: 'lucas.exemplo@cortae.demo', bairro: 'Embaré', habilitacao: '2019-08-20',
  placa: 'EXE-0D04', modelo: 'Honda CG 160 Start', ano: '2022',
  repasse: 'pix', chave: 'lucas.exemplo@cortae.demo', documento: 'cpf',
};

let api;
let cad = null;

function lerId() { try { return localStorage.getItem(CHAVE); } catch { return null; } }
function gravarId(id) { try { if (id) localStorage.setItem(CHAVE, id); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento */ } }
async function salvar(campos, dados = {}) {
  cad = await api.atualizarMotoboy(cad.id, { ...campos, dados: { ...cad.dados, ...dados } });
  render();
}
const anos = (iso) => {
  if (!iso) return 0;
  const d = new Date(`${iso}T12:00:00`);
  const h = new Date();
  return h.getFullYear() - d.getFullYear() - (h < new Date(h.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
};

function stepper() {
  const atual = cad?.etapa || 1;
  const fim = cad && cad.status !== 'cadastro';
  $etapas.innerHTML = ETAPAS.map((e) => {
    const feita = e.n < atual || (fim && e.n < 7) || cad?.status === 'aprovado';
    return `<div class="etapa ${feita ? 'feita' : ''} ${e.n === atual && !feita ? 'atual' : ''}">
      <b>${feita ? '✓' : e.n}</b><span>${esc(e.nome)}<small>${esc(e.desc)}</small></span></div>`;
  }).join('');
}

const campo = (nome, rotulo, extra = '', largo = false) => `<label class="campo ${largo ? 'largo' : ''}">${rotulo}<input name="${nome}" required ${extra} value="${esc(cad?.dados?.[nome] || '')}"></label>`;
const formulario = (n, titulo, corpo, botao = 'Continuar') => `
  <form class="cartao cad-form" data-etapa="${n}">
    <h2 class="subtitulo">${n}. ${titulo}</h2>
    ${corpo}
    <div class="acoes-cad">
      ${n === 1 ? '<button type="button" class="btn btn-sec" data-acao="exemplo">Preencher com exemplo</button>' : `<button type="button" class="btn btn-sec" data-acao="voltar">Voltar</button>`}
      <button type="submit" class="btn btn-pri">${botao} ${ic('seta')}</button>
    </div>
  </form>`;

function etapa1() {
  return `
    <section class="cad-intro">
      <h2>Entregue para os açougues de Santos</h2>
      <p>Os entregadores do CORTAÊ são parceiros cadastrados na plataforma. Você retira a sacola térmica lacrada no açougue e entrega em mãos ao cliente.</p>
      <div class="vantagens">
        <span>💰 ${dinheiro(MOTOBOY_RECEBE)} por entrega</span><span>📍 Escolha os bairros que atende</span>
        <span>🕒 Você define dias e turnos</span><span>⚡ Repasse por Pix</span>
      </div>
    </section>
    ${formulario(1, 'Inscrição', `
      <div class="grade2">
        ${campo('nome', 'Nome completo', 'maxlength="60"', true)}
        ${campo('cpf', 'CPF', 'maxlength="14" inputmode="numeric" placeholder="000.000.000-00"')}
        ${campo('nascimento', 'Data de nascimento', 'type="date"')}
        ${campo('celular', 'Celular', 'maxlength="16" inputmode="tel"')}
        ${campo('email', 'E-mail', 'type="email" maxlength="60"')}
        ${campo('bairro', 'Bairro onde mora', 'maxlength="40"')}
      </div>
      <p class="dica-painel">Lei 12.009/2009 (motofretista): idade mínima de 21 anos, CNH categoria A há pelo menos 2 anos e curso especializado.</p>
      <p class="aviso-demo">Demonstração: use o botão "Preencher com exemplo". Não digite dados reais.</p>`, 'Enviar inscrição')}`;
}

function etapa2() {
  const docs = cad.dados.docs || {};
  const faltam = DOCS.filter((d) => !docs[d.id]);
  return formulario(2, 'Documentos', `
    <div class="docs-lista">${DOCS.map((d) => `
      <div class="doc ${docs[d.id] ? 'ok' : ''}">
        <span class="doc-ico">${docs[d.id] ? '✓' : '📄'}</span>
        <span><b>${esc(d.nome)}</b><small>${esc(d.desc)}</small>${docs[d.id] ? `<small class="arquivo">${esc(docs[d.id])}</small>` : ''}</span>
        ${docs[d.id] ? '' : `<button type="button" class="btn btn-sec" data-acao="enviar-doc" data-id="${d.id}">Enviar</button>`}
      </div>`).join('')}</div>
    <div class="grade2">${campo('habilitacao', 'Data da 1ª habilitação na categoria A', 'type="date"')}</div>
    <p class="dica-painel">${faltam.length ? `<b>Falta enviar: ${faltam.length}.</b> ` : '<b>Documentos enviados.</b> '}A CNH precisa ter a categoria A há pelo menos 2 anos.</p>
    <p class="aviso-demo">Demonstração: nenhum arquivo é enviado de verdade.</p>`);
}

function etapa3() {
  return formulario(3, 'Moto', `
    <div class="grade2">
      ${campo('placa', 'Placa', 'maxlength="8" placeholder="ABC1D23" autocapitalize="characters"')}
      ${campo('modelo', 'Modelo', 'maxlength="40"')}
      ${campo('ano', 'Ano', 'inputmode="numeric" maxlength="4"')}
    </div>`);
}

function etapa4() {
  const d = cad.dados;
  const r = d.repasse || 'pix';
  return formulario(4, 'Repasse', `
    <p class="dica-painel">Você recebe <b>${dinheiro(MOTOBOY_RECEBE)} por entrega</b> (do frete de ${dinheiro(FRETE)} que o cliente paga). O repasse cai na conta no seu CPF ou no CNPJ do seu MEI.</p>
    <div class="chips">
      <label class="chip ${r === 'pix' ? 'ativo' : ''}"><input type="radio" name="repasse" value="pix" ${r === 'pix' ? 'checked' : ''} hidden> ⚡ Chave Pix</label>
      <label class="chip ${r === 'conta' ? 'ativo' : ''}"><input type="radio" name="repasse" value="conta" ${r === 'conta' ? 'checked' : ''} hidden> 🏦 Conta bancária</label>
    </div>
    <div class="grade2">
      <label class="campo">${r === 'pix' ? 'Chave Pix' : 'Banco, agência e conta'}<input name="chave" required maxlength="60" value="${esc(d.chave || '')}"></label>
      <label class="campo">Titular<select name="documento">
        <option value="cpf" ${d.documento !== 'cnpj' ? 'selected' : ''}>CPF (pessoa física)</option>
        <option value="cnpj" ${d.documento === 'cnpj' ? 'selected' : ''}>CNPJ (MEI)</option></select></label>
    </div>`);
}

function etapa5() {
  const d = cad.dados;
  const marcado = (lista, v) => (lista || []).includes(v);
  const grupo = (nome, itens, sel) => `<div class="vitrine-cats disp">${itens.map((v) => `
    <label class="opc"><input type="checkbox" name="${nome}" value="${v}" ${marcado(sel, v) ? 'checked' : ''}> ${v}</label>`).join('')}</div>`;
  return formulario(5, 'Disponibilidade', `
    <h3>Dias</h3>${grupo('dias', DIAS, d.dias || ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'])}
    <h3>Turnos</h3>${grupo('turnos', TURNOS, d.turnos || ['Tarde', 'Noite'])}
    <h3>Bairros de Santos que atende</h3>${grupo('bairros', BAIRROS, d.bairros || ['Gonzaga', 'Boqueirão', 'Embaré', 'Aparecida', 'Ponta da Praia'])}`);
}

function etapa6() {
  const t = cad.dados.treino || {};
  const feitos = TREINOS.filter((x) => t[x.id]).length;
  return formulario(6, 'Treinamento e termo', `
    <div class="docs-lista">${TREINOS.map((x) => `
      <div class="doc ${t[x.id] ? 'ok' : ''}">
        <span class="doc-ico">${t[x.id] ? '✓' : '🎓'}</span>
        <span><b>${esc(x.nome)}</b><small>${esc(x.desc)}</small></span>
        ${t[x.id] ? '' : `<button type="button" class="btn btn-sec" data-acao="treino" data-id="${x.id}">Concluir</button>`}
      </div>`).join('')}</div>
    <div class="termos">
      <h3>Termo de uso e privacidade</h3>
      <ul class="checklist">
        <li>✔︎ Levar a sacola térmica lacrada, sem abrir, do açougue até o cliente</li>
        <li>✔︎ Conferir o lacre na retirada e entregar em mãos</li>
        <li>✔︎ Seus dados são usados só para o cadastro, as entregas e o repasse (LGPD, Lei 13.709/2018)</li>
      </ul>
      <label class="aceite"><input type="checkbox" name="aceite" ${cad.dados.aceite_em ? 'checked' : ''}> Li e aceito o termo de uso e a política de privacidade (demonstração)</label>
    </div>
    <p class="dica-painel">${feitos} de ${TREINOS.length} treinamentos concluídos.</p>`, 'Enviar para a validação');
}

function etapa7() {
  const st = STATUS[cad.status] || STATUS.analise;
  const d = cad.dados;
  const msg = {
    analise: '🔎 Cadastro em análise. A equipe CORTAÊ confere os documentos e responde por aqui.',
    aprovado: '🎉 Aprovado! Você já pode receber entregas. O nome e a moto aparecem para o cliente no acompanhamento do pedido.',
    pendente: `⚠ Pendente: ${d.motivo || 'a equipe pediu um ajuste'}. Corrija e reenvie.`,
    recusado: `Recusado${d.motivo ? `: ${d.motivo}` : ''}. Fale com a equipe CORTAÊ para saber mais.`,
  }[cad.status] || '';
  return `
    <section class="cartao">
      <h2 class="subtitulo">7. Validação</h2>
      <div class="resultado ${st.cls}">${msg}</div>
      <div class="linha-status"><span>Status</span><span class="selo ${cad.status === 'aprovado' ? 'selo-entregue' : cad.status === 'analise' ? 'selo-preparando' : 'selo-recusado'}">${esc(st.nome)}</span></div>
      <table class="tabela"><tbody>
        <tr><td>Nome</td><td>${esc(d.nome)}</td></tr>
        <tr><td>Moto</td><td>${esc(d.modelo)} ${esc(d.ano)} · placa ${esc(d.placa)}</td></tr>
        <tr><td>Bairros</td><td>${esc((d.bairros || []).join(', '))}</td></tr>
        <tr><td>Disponibilidade</td><td>${esc((d.dias || []).join(', '))} · ${esc((d.turnos || []).join(', '))}</td></tr>
        <tr><td>Repasse</td><td>${d.repasse === 'conta' ? 'Conta bancária' : 'Pix'} no ${d.documento === 'cnpj' ? 'CNPJ (MEI)' : 'CPF'} · ${dinheiro(MOTOBOY_RECEBE)} por entrega</td></tr>
      </tbody></table>
      <div class="acoes-cad">
        ${cad.status === 'pendente' ? '<button class="btn btn-ama" data-acao="reenviar">Corrigir e reenviar</button>' : ''}
        <button class="btn btn-sec" data-acao="novo">Fazer outro cadastro</button>
      </div>
      <p class="aviso-demo">Demonstração do TCC · dados fictícios · ${esc(EMPRESA.razao)}</p>
    </section>`;
}

function render() {
  stepper();
  const n = cad ? (cad.status === 'cadastro' ? cad.etapa : 7) : 1;
  $corpo.innerHTML = [etapa1, etapa1, etapa2, etapa3, etapa4, etapa5, etapa6, etapa7][n]();
}

// Valida e grava cada etapa.
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-etapa]');
  if (!form) return;
  e.preventDefault();
  const n = Number(form.dataset.etapa);
  const fd = new FormData(form);
  const dados = {};
  for (const [k, v] of fd.entries()) {
    if (['dias', 'turnos', 'bairros'].includes(k)) (dados[k] ||= []).push(v);
    else dados[k] = String(v).trim();
  }
  if (n === 1) {
    if (dados.cpf.replace(/\D/g, '').length !== 11) { toast('O CPF precisa ter 11 números.', 'erro'); return; }
    if (anos(dados.nascimento) < 21) { toast('A lei do motofretista exige idade mínima de 21 anos.', 'erro'); return; }
  }
  if (n === 2) {
    const docs = cad.dados.docs || {};
    if (DOCS.some((d) => !docs[d.id])) { toast('Envie os 4 documentos.', 'erro'); return; }
    if (anos(dados.habilitacao) < 2) { toast('É preciso ter CNH categoria A há pelo menos 2 anos.', 'erro'); return; }
  }
  if (n === 5 && (!dados.dias?.length || !dados.turnos?.length || !dados.bairros?.length)) {
    toast('Escolha pelo menos um dia, um turno e um bairro.', 'erro'); return;
  }
  if (n === 6) {
    if (TREINOS.some((x) => !cad.dados.treino?.[x.id])) { toast('Conclua os 3 treinamentos.', 'erro'); return; }
    if (!dados.aceite) { toast('Marque o aceite do termo de uso e da política de privacidade.', 'erro'); return; }
    delete dados.aceite;
    dados.aceite_em = new Date().toISOString();
  }
  // Com o exemplo na etapa 1, as etapas seguintes já vêm preenchidas, para a demo andar rápido.
  if (n === 1 && dados.nome === EXEMPLO.nome) {
    Object.assign(dados, { habilitacao: EXEMPLO.habilitacao, placa: EXEMPLO.placa, modelo: EXEMPLO.modelo, ano: EXEMPLO.ano, chave: EXEMPLO.chave });
  }
  const botao = form.querySelector('[type=submit]');
  botao.disabled = true;
  try {
    if (n === 1 && !cad) {
      cad = await api.criarMotoboy({ etapa: 2, status: 'cadastro', dados });
      gravarId(cad.id);
      toast('Inscrição recebida!', 'ok');
      render();
    } else if (n === 6) {
      await salvar({ etapa: 7, status: 'analise' }, { ...dados, enviado_em: new Date().toISOString() });
      toast('Cadastro enviado para a análise da equipe CORTAÊ.', 'ok');
    } else {
      await salvar({ etapa: n + 1 }, dados);
    }
  } catch (err) { botao.disabled = false; throw err; }
});

document.addEventListener('change', (e) => {
  if (e.target.name === 'repasse') { cad.dados.repasse = e.target.value; render(); }
});

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  const { acao, id } = el.dataset;
  if (acao === 'exemplo') {
    const f = el.closest('form');
    ['nome', 'cpf', 'nascimento', 'celular', 'email', 'bairro'].forEach((k) => { f.elements[k].value = EXEMPLO[k]; });
    return;
  }
  el.disabled = true;
  try {
    if (acao === 'voltar') await salvar({ etapa: Math.max(1, cad.etapa - 1) });
    if (acao === 'enviar-doc') {
      await esperar(400);
      await salvar({}, { docs: { ...(cad.dados.docs || {}), [id]: `${id}-exemplo.pdf · enviado` } });
    }
    if (acao === 'treino') await salvar({}, { treino: { ...(cad.dados.treino || {}), [id]: true } });
    if (acao === 'reenviar') { await salvar({ status: 'analise' }, { motivo: '', reenviado_em: new Date().toISOString() }); toast('Reenviado para a análise.', 'ok'); }
    if (acao === 'novo') { gravarId(null); cad = null; render(); }
  } catch (err) { el.disabled = false; throw err; }
});

async function iniciar() {
  api = await db();
  const idSalvo = lerId();
  if (idSalvo) cad = (await api.listarMotoboys()).find((m) => m.id === idSalvo) || null;
  if (!cad) gravarId(null);
  render();
  // A equipe aprova, pede ajuste ou recusa no painel gerencial: o status muda aqui na hora.
  api.ouvir(async (msg) => {
    if (!cad) return;
    const atual = (await api.listarMotoboys()).find((m) => m.id === cad.id);
    if (!atual) {
      if (msg?.tipo === 'reset') { cad = null; gravarId(null); render(); toast('Demonstração zerada', 'ok'); }
      return;
    }
    if (atual.status !== cad.status) {
      cad = atual;
      render();
      if (cad.status === 'aprovado') toast('🎉 Cadastro aprovado!', 'ok');
      if (cad.status === 'pendente') toast('A equipe pediu um ajuste no cadastro.', 'erro');
    }
  });
}

iniciar();
