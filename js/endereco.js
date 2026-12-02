// Campo de endereço em etapas: CEP ou nome da rua -> escolhe a rua numa lista -> número e complemento.
// Substitui o texto corrido (pedido do Marcos, 2026-12-02): digitado à mão, um erro de letra mandava a
// entrega para o ponto padrão. Serviços públicos e sem chave: ViaCEP (CEP -> rua) e Photon (sugestões de rua).
// Se eles falharem, "Usar como digitei" aceita o texto livre, como antes.
//
// O endereço pronto fica num <input type="hidden" id="..."> dentro do componente: quem já lia o valor do campo
// antigo (#endereco, #c-end, #bv-end) continua lendo do mesmo jeito. O componente se liga sozinho, por eventos
// no documento, então sobrevive quando a tela é redesenhada.
import { localizarEndereco, chaveEndereco } from './rotas.js?v=0.4.3';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AREA = { oeste: -46.42, leste: -46.27, norte: -23.90, sul: -24.02 };

// Ponto no mapa de cada rua já escolhida nesta visita (rua + bairro -> [lat, lng]), para o pedido não
// precisar procurar o endereço de novo na hora de pagar.
const pontos = new Map();
const chaveRua = (rua, bairro) => chaveEndereco(`${rua} ${bairro || ''}`);

// "Rua X, 123, apto 4 — Bairro, Santos - SP" <-> { rua, numero, compl, bairro }
export function separarEndereco(texto) {
  const [esq, dir = ''] = String(texto || '').split(/\s*[—–]\s*/);
  const partes = esq.split(',').map((p) => p.trim()).filter(Boolean);
  const bairro = dir.split(',')[0].replace(/\s*-\s*SP\s*$/i, '').trim();
  return {
    rua: partes[0] || '',
    numero: partes[1] || '',
    compl: partes.slice(2).join(', '),
    bairro: /^santos$/i.test(bairro) ? '' : bairro,
  };
}
export function juntarEndereco({ rua, numero, compl, bairro }) {
  if (!rua) return '';
  const esq = [rua, numero, compl].map((p) => String(p || '').trim()).filter(Boolean).join(', ');
  return `${esq} — ${bairro ? `${bairro}, ` : ''}Santos - SP`;
}

// Ponto conhecido para um endereço montado por este componente, ou null.
export function pontoDoEndereco(texto) {
  const e = separarEndereco(texto);
  return pontos.get(chaveRua(e.rua, e.bairro)) || null;
}

export function htmlEndereco(id, valor) {
  const e = separarEndereco(valor);
  const tem = !!e.rua;
  return `
    <div class="end" data-end data-rua="${esc(e.rua)}" data-bairro="${esc(e.bairro)}">
      <input type="hidden" id="${esc(id)}" value="${esc(valor || '')}">
      <div class="end-escolhido" ${tem ? '' : 'hidden'}>
        <div class="end-rua"><span aria-hidden="true">📍</span><span><b class="end-nome">${esc(e.rua)}</b><small class="end-bairro">${esc(e.bairro ? `${e.bairro} · Santos - SP` : 'Santos - SP')}</small></span>
          <button type="button" class="end-trocar">Trocar</button></div>
        <div class="end-linha">
          <input class="end-num" inputmode="numeric" maxlength="8" placeholder="Número" aria-label="Número" value="${esc(e.numero)}">
          <input class="end-compl" maxlength="40" placeholder="Complemento (opcional)" aria-label="Complemento" value="${esc(e.compl)}">
        </div>
      </div>
      <div class="end-busca" ${tem ? 'hidden' : ''}>
        <input class="end-q" maxlength="80" placeholder="CEP ou nome da rua" aria-label="CEP ou nome da rua" autocomplete="off" autocapitalize="words" enterkeyhint="search">
        <small class="end-msg">Digite o CEP (8 números) ou o começo do nome da rua.</small>
        <ul class="end-sug" role="listbox" hidden></ul>
      </div>
    </div>`;
}

// ---------- Funcionamento ----------
const partesDe = (raiz) => ({
  oculto: raiz.querySelector('input[type=hidden]'),
  escolhido: raiz.querySelector('.end-escolhido'),
  busca: raiz.querySelector('.end-busca'),
  q: raiz.querySelector('.end-q'),
  sug: raiz.querySelector('.end-sug'),
  msg: raiz.querySelector('.end-msg'),
  num: raiz.querySelector('.end-num'),
  compl: raiz.querySelector('.end-compl'),
});

function gravar(raiz) {
  const p = partesDe(raiz);
  p.oculto.value = juntarEndereco({ rua: raiz.dataset.rua, bairro: raiz.dataset.bairro, numero: p.num.value, compl: p.compl.value });
}

function escolher(raiz, { rua, bairro = '', pos = null }) {
  const p = partesDe(raiz);
  raiz.dataset.rua = rua;
  raiz.dataset.bairro = bairro;
  if (pos) pontos.set(chaveRua(rua, bairro), pos);
  raiz.querySelector('.end-nome').textContent = rua;
  raiz.querySelector('.end-bairro').textContent = bairro ? `${bairro} · Santos - SP` : 'Santos - SP';
  p.num.value = '';
  p.compl.value = '';
  p.busca.hidden = true;
  p.escolhido.hidden = false;
  p.sug.hidden = true;
  gravar(raiz);
  p.num.focus();
  // Rua vinda do CEP ou do texto livre não traz o ponto: procura em segundo plano, sem travar a pessoa.
  if (!pos) {
    localizarEndereco(`${rua}${bairro ? `, ${bairro}` : ''}, Santos, SP`)
      .then((a) => { if (a) pontos.set(chaveRua(rua, bairro), a.pos); })
      .catch(() => {});
  }
}

function mostrarSugestoes(raiz, itens, textoLivre) {
  const { sug } = partesDe(raiz);
  const linhas = itens.map((s, i) => `<li role="option"><button type="button" class="end-op" data-i="${i}"><b>${esc(s.rua)}</b><small>${esc(s.bairro || 'Santos')}</small></button></li>`);
  if (textoLivre) linhas.push(`<li role="option"><button type="button" class="end-op end-livre" data-livre="1"><b>Usar como digitei</b><small>${esc(textoLivre)}</small></button></li>`);
  sug.innerHTML = linhas.join('');
  sug.hidden = !linhas.length;
  raiz._sugestoes = itens;
}

async function buscarCep(raiz, cep, sinal) {
  const { msg } = partesDe(raiz);
  msg.textContent = 'Procurando o CEP…';
  const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: sinal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  if (d.erro) { msg.textContent = 'Não achamos este CEP. Confira os números ou digite o nome da rua.'; return; }
  if (!/^santos$/i.test(d.localidade || '') || d.uf !== 'SP') {
    msg.textContent = `Este CEP é de ${d.localidade || 'outra cidade'} - ${d.uf || ''}. Por enquanto o CortaÊ entrega só em Santos (SP).`;
    return;
  }
  if (!d.logradouro) { msg.textContent = 'Este CEP não tem rua cadastrada. Digite o nome da rua.'; return; }
  msg.textContent = '';
  escolher(raiz, { rua: d.logradouro, bairro: d.bairro || '' });
}

async function buscarRuas(raiz, texto, sinal) {
  const { msg } = partesDe(raiz);
  const u = new URL('https://photon.komoot.io/api/');
  // osm_tag=highway: só ruas e avenidas (sem lojas e paradas com o mesmo nome).
  const p = { q: `${texto} Santos`, limit: 10, lat: -23.96, lon: -46.33, osm_tag: 'highway', bbox: `${AREA.oeste},${AREA.sul},${AREA.leste},${AREA.norte}` };
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { signal: sinal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const vistos = new Set();
  const itens = [];
  for (const f of (await r.json()).features || []) {
    const pr = f.properties || {};
    const c = f.geometry?.coordinates;
    const rua = pr.type === 'street' ? pr.name : (pr.street || pr.name);
    if (!rua || !c || (pr.city && !/^santos$/i.test(pr.city))) continue;
    const bairro = pr.district || pr.locality || '';
    const chave = chaveRua(rua, bairro);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    itens.push({ rua, bairro, pos: [Math.round(c[1] * 1e5) / 1e5, Math.round(c[0] * 1e5) / 1e5] });
    if (itens.length === 5) break;
  }
  msg.textContent = itens.length ? 'Toque na sua rua.' : 'Não achamos esta rua em Santos. Confira o nome ou use como digitou.';
  mostrarSugestoes(raiz, itens, texto);
}

function aoDigitar(raiz) {
  const p = partesDe(raiz);
  const texto = p.q.value.trim();
  clearTimeout(raiz._espera);
  raiz._pedido?.abort();
  const numeros = texto.replace(/\D/g, '');
  const pareceCep = /^[\d.\s-]+$/.test(texto);
  if (pareceCep && numeros.length < 8) { mostrarSugestoes(raiz, [], ''); p.msg.textContent = texto ? `CEP: faltam ${8 - numeros.length} números.` : 'Digite o CEP (8 números) ou o começo do nome da rua.'; return; }
  if (!pareceCep && texto.length < 3) { mostrarSugestoes(raiz, [], ''); p.msg.textContent = 'Digite o CEP (8 números) ou o começo do nome da rua.'; return; }
  raiz._espera = setTimeout(async () => {
    const ctl = new AbortController();
    raiz._pedido = ctl;
    const prazo = setTimeout(() => ctl.abort(), 6000);
    try {
      if (pareceCep) await buscarCep(raiz, numeros.slice(0, 8), ctl.signal);
      else await buscarRuas(raiz, texto, ctl.signal);
    } catch (e) {
      if (raiz._pedido !== ctl) return; // a pessoa continuou digitando: vale a busca mais nova
      console.warn('Busca de endereço indisponível:', e?.message || e);
      p.msg.textContent = 'A busca não respondeu. Você pode usar o endereço como digitou.';
      mostrarSugestoes(raiz, [], pareceCep ? '' : texto);
    } finally {
      clearTimeout(prazo);
    }
  }, pareceCep ? 0 : 350);
}

if (typeof document !== 'undefined') {
  document.addEventListener('input', (e) => {
    const raiz = e.target.closest?.('[data-end]');
    if (!raiz) return;
    if (e.target.classList.contains('end-q')) aoDigitar(raiz);
    else if (e.target.classList.contains('end-num')) { e.target.value = e.target.value.replace(/[^\dA-Za-z/ -]/g, ''); gravar(raiz); }
    else if (e.target.classList.contains('end-compl')) gravar(raiz);
  });

  document.addEventListener('click', (e) => {
    const raiz = e.target.closest?.('[data-end]');
    if (!raiz) return;
    const p = partesDe(raiz);
    if (e.target.closest('.end-trocar')) {
      p.escolhido.hidden = true;
      p.busca.hidden = false;
      p.q.value = '';
      p.msg.textContent = 'Digite o CEP (8 números) ou o começo do nome da rua.';
      mostrarSugestoes(raiz, [], '');
      p.q.focus();
      return; // o endereço anterior continua valendo até escolher outro
    }
    const op = e.target.closest('.end-op');
    if (!op) return;
    if (op.dataset.livre) escolher(raiz, { rua: p.q.value.trim().replace(/\s+/g, ' ') });
    else { const s = raiz._sugestoes?.[Number(op.dataset.i)]; if (s) escolher(raiz, s); }
  });

  // Enter na busca escolhe a primeira opção, em vez de enviar o formulário em volta (tela de boas-vindas).
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !e.target.classList?.contains('end-q')) return;
    e.preventDefault();
    e.target.closest('[data-end]')?.querySelector('.end-op')?.click();
  });
}
