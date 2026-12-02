// Simulação da entrega: o motoboy percorre a rota do açougue até o cliente em CONFIG.ENTREGA_SEGUNDOS.
// Qualquer tela aberta (cliente, açougue ou TV) marca "entregue" quando o tempo acaba.
import { CONFIG } from './config.js?v=0.4.2';
import { ACOUGUES, CLIENTE_PADRAO, acougue } from './catalogo.js?v=0.4.2';
import { agora } from './relogio.js?v=0.4.2';

export function progressoEntrega(p) {
  if (p.status === 'entregue') return 1;
  if (p.status !== 'saiu' || !p.saiu_em) return 0;
  const s = (agora() - new Date(p.saiu_em).getTime()) / 1000;
  return Math.min(1, Math.max(0, s / CONFIG.ENTREGA_SEGUNDOS));
}

export function segundosRestantes(p) {
  return Math.max(0, Math.ceil(CONFIG.ENTREGA_SEGUNDOS * (1 - progressoEntrega(p))));
}

// Comprimento de cada trecho da rota. A longitude é encolhida pelo cosseno da latitude (em Santos, 0,91),
// senão a moto andaria mais devagar nas ruas leste-oeste do que nas norte-sul.
const COS_LAT = Math.cos((-23.96 * Math.PI) / 180);
function comprimentos(rota) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < rota.length; i++) {
    const d = Math.hypot(rota[i][0] - rota[i - 1][0], (rota[i][1] - rota[i - 1][1]) * COS_LAT);
    seg.push(d);
    total += d;
  }
  return { seg, total };
}

// Ponto na rota (lista de [lat, lng]) para t entre 0 e 1, proporcional à distância.
export function pontoNaRota(rota, t) {
  const { seg, total } = comprimentos(rota);
  let alvo = total * Math.min(1, Math.max(0, t));
  for (let i = 0; i < seg.length; i++) {
    if (alvo <= seg[i] || i === seg.length - 1) {
      const f = seg[i] ? Math.min(1, alvo / seg[i]) : 1;
      return [rota[i][0] + (rota[i + 1][0] - rota[i][0]) * f, rota[i][1] + (rota[i + 1][1] - rota[i][1]) * f];
    }
    alvo -= seg[i];
  }
  return rota[rota.length - 1];
}

// Parte já percorrida da rota (t entre 0 e 1): os pontos passados mais a posição atual.
export function trechoPercorrido(rota, t) {
  if (t <= 0) return [rota[0]];
  if (t >= 1) return rota;
  const { seg, total } = comprimentos(rota);
  let alvo = total * t;
  const feito = [rota[0]];
  for (let i = 0; i < seg.length; i++) {
    if (alvo <= seg[i]) { feito.push(pontoNaRota(rota, t)); return feito; }
    alvo -= seg[i];
    feito.push(rota[i + 1]);
  }
  return feito;
}

// ---------- Caminho de cada pedido ----------
// O app do cliente grava em extras.entrega o destino (endereço digitado) e a rota pelas ruas (js/rotas.js).
// Sem isso (endereço padrão, pedido antigo ou serviço fora do ar), vale a rota fixa do açougue no catálogo.
const rotaValida = (r) => Array.isArray(r) && r.length >= 2
  && r.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));

export function rotaDoPedido(p) {
  const r = p?.extras?.entrega?.rota;
  return rotaValida(r) ? r : (acougue(p?.acougue_id)?.rota || []);
}

export function destinoDoPedido(p) {
  const r = rotaDoPedido(p);
  return r.length ? r[r.length - 1] : CLIENTE_PADRAO.pos;
}

// Distância pelas ruas, em km, ou null quando não se sabe (rota em linha reta).
export function kmDoPedido(p) {
  const e = p?.extras?.entrega;
  if (rotaValida(e?.rota)) return Number.isFinite(e.km) ? e.km : null;
  return acougue(p?.acougue_id)?.km ?? null;
}

export function textoKm(km) {
  return km == null ? '' : `${km.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}

const tentados = new Set();
export async function concluirEntregasVencidas(api, pedidos) {
  for (const p of pedidos) {
    if (p.status === 'saiu' && progressoEntrega(p) >= 1 && !tentados.has(p.id)) {
      tentados.add(p.id);
      try { await api.mudarStatus(p.id, 'entregue', 'saiu'); } catch (e) { tentados.delete(p.id); throw e; }
    }
  }
}

// ---------- Mapa (Leaflet global, carregado por <script> na página) ----------
const icone = (emoji, classe = '') => L.divIcon({
  className: `pino ${classe}`, html: `<span>${emoji}</span>`, iconSize: [40, 40], iconAnchor: [20, 20],
});

// Mapa-base: OpenStreetMap comum, o único gratuito e sem chave que aguenta a demo (a CARTO passou a exigir
// chave). Em tela de alta resolução (celular, TV 4K) o Leaflet pede as imagens do zoom seguinte e as encolhe
// (detectRetina), e as ruas ficam nítidas. No tema escuro as imagens são invertidas por CSS (.mapa-escuro).
const BASE = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
function temaDoMapa() {
  const t = document.documentElement.dataset.theme
    || (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  return t === 'dark' ? 'dark' : 'light';
}
const COR_ROTA = { light: '#8a1414', dark: '#ff8a7a' };

// A moto do emoji olha para a esquerda: espelha quando o próximo trecho vai para a direita (leste).
function indoParaLeste(rota, t) {
  const a = pontoNaRota(rota, t);
  const b = pontoNaRota(rota, Math.min(1, t + 0.02));
  return b[1] > a[1] + 1e-7;
}

export class MapaEntrega {
  constructor(el, { todosAcougues = false, zoomControl = true } = {}) {
    // No celular o mapa não arrasta com um dedo: assim o dedo rola a página até a linha do tempo (a pinça ainda dá zoom).
    // A roda do mouse em cima do mapa dá zoom só no mapa (pedido do Marcos, para ver as ruas na TV e no notebook).
    this.mapa = L.map(el, {
      zoomControl, attributionControl: true, scrollWheelZoom: true, dragging: !L.Browser.mobile, zoomSnap: 0.25,
      wheelPxPerZoomLevel: 90,
    });
    // Botão para voltar ao enquadramento da rota depois de mexer no zoom.
    const Enquadrar = L.Control.extend({
      options: { position: 'topright' },
      onAdd: () => {
        const b = L.DomUtil.create('button', 'mapa-enquadrar');
        b.type = 'button';
        b.title = 'Enquadrar a rota';
        b.setAttribute('aria-label', 'Enquadrar a rota');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="2.2"/></svg>';
        L.DomEvent.disableClickPropagation(b);
        L.DomEvent.on(b, 'click', () => this.ajustar());
        return b;
      },
    });
    this.mapa.addControl(new Enquadrar());
    this.el = el;
    this.base = null;
    this.temaBase = null;
    this.linha = null;
    this.feito = null;
    this.moto = null;
    this.pedidoId = null;
    this.pedido = null;
    this.rota = null;
    this.quadro = 0;
    this.porBase();
    this.aoMudarTema = () => {
      if (!el.isConnected) { document.removeEventListener('tema', this.aoMudarTema); return; }
      this.porBase();
      const cor = COR_ROTA[this.temaBase];
      this.linha?.setStyle({ color: cor });
      this.feito?.setStyle({ color: cor });
    };
    document.addEventListener('tema', this.aoMudarTema);
    this.casa = L.marker(CLIENTE_PADRAO.pos, { icon: icone('🏠', 'pino-casa') }).addTo(this.mapa);
    this.lojas = {};
    if (todosAcougues) {
      ACOUGUES.forEach((a) => {
        this.lojas[a.id] = L.marker(a.pos, { icon: icone(a.icone, 'pino-loja') }).addTo(this.mapa)
          .bindTooltip(a.nome, { permanent: true, direction: 'top', offset: [0, -30] }); // na TV ninguém passa o mouse
      });
    }
    this.pontosIniciais = ACOUGUES.map((a) => a.pos).concat([CLIENTE_PADRAO.pos]);
    this.enquadrar(this.pontosIniciais);
    // O quadro do mapa muda de tamanho depois de criado (as fontes chegam e o topo cresce; tela cheia;
    // janela). Sem isto o Leaflet continua com a medida antiga e corta pinos na borda de baixo.
    let espera = 0;
    const observador = new ResizeObserver(() => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (!el.isConnected) { observador.disconnect(); return; } // mapa removido ao trocar de tela
        this.ajustar();
      }, 60);
    });
    observador.observe(el);
  }

  porBase() {
    const tema = temaDoMapa();
    if (!this.base) {
      this.base = L.tileLayer(BASE, { maxZoom: 19, detectRetina: true, attribution: '&copy; OpenStreetMap' }).addTo(this.mapa);
    }
    this.temaBase = tema;
    this.el.classList.toggle('mapa-escuro', tema === 'dark');
  }

  enquadrar(pontos) {
    // Folga maior em cima: os pinos têm 40 px e, na TV, o nome do açougue fica acima do pino.
    // Sem animação de zoom: com a aba em segundo plano ela congela no meio e a rota fica fora do lugar.
    this.mapa.fitBounds(L.latLngBounds(pontos), { paddingTopLeft: [56, 76], paddingBottomRight: [56, 56], maxZoom: 17, animate: false });
  }

  mostrar(p) {
    const a = p && acougue(p.acougue_id);
    if (!a) {
      if (this.pedidoId) { // demo zerada ou TV em espera: volta a mostrar os açougues
        this.casa.setLatLng(CLIENTE_PADRAO.pos);
        this.enquadrar(this.pontosIniciais);
      }
      this.limparRota();
      this.pedidoId = null;
      this.pedido = null;
      return;
    }
    this.pedido = p;
    if (this.pedidoId !== p.id) {
      this.limparRota();
      this.pedidoId = p.id;
      this.rota = rotaDoPedido(p);
      this.casa.setLatLng(destinoDoPedido(p));
      if (!this.lojas[a.id]) this.lojas[a.id] = L.marker(a.pos, { icon: icone(a.icone, 'pino-loja') }).addTo(this.mapa);
      // Caminho inteiro em pontilhado claro; por cima, em traço cheio, o que o motoboy já andou.
      const cor = COR_ROTA[this.temaBase];
      this.linha = L.polyline(this.rota, { color: cor, weight: 5, opacity: 0.5, dashArray: '1 10', lineCap: 'round', lineJoin: 'round' }).addTo(this.mapa);
      this.feito = L.polyline([this.rota[0]], { color: cor, weight: 6, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(this.mapa);
      this.enquadrar(this.rota);
    }
    this.desenharMoto();
    // Enquanto a entrega anda, redesenha a cada quadro da tela: a moto desliza em vez de pular.
    if (p.status === 'saiu' && !this.quadro) {
      const passo = () => {
        this.quadro = 0;
        if (!this.el.isConnected || this.pedido?.status !== 'saiu') return;
        this.desenharMoto();
        if (progressoEntrega(this.pedido) < 1) this.quadro = requestAnimationFrame(passo);
      };
      this.quadro = requestAnimationFrame(passo);
    }
  }

  desenharMoto() {
    const p = this.pedido;
    if (!p || !this.rota) return;
    if (p.status === 'saiu' || p.status === 'entregue') {
      const t = progressoEntrega(p);
      const pos = pontoNaRota(this.rota, t);
      if (!this.moto) this.moto = L.marker(pos, { icon: icone('🛵', 'pino-moto'), zIndexOffset: 1000 }).addTo(this.mapa);
      else this.moto.setLatLng(pos);
      const el = this.moto.getElement();
      el?.classList.toggle('pino-leste', t < 1 && indoParaLeste(this.rota, t));
      el?.classList.toggle('pino-chegou', t >= 1);
      this.feito?.setLatLngs(trechoPercorrido(this.rota, t));
    } else {
      if (this.moto) { this.moto.remove(); this.moto = null; }
      this.feito?.setLatLngs([this.rota[0]]);
    }
  }

  limparRota() {
    if (this.quadro) cancelAnimationFrame(this.quadro);
    this.quadro = 0;
    this.linha?.remove();
    this.feito?.remove();
    this.moto?.remove();
    this.linha = null;
    this.feito = null;
    this.moto = null;
    this.rota = null;
  }

  // Depois de mudar o tamanho (tela cheia na TV), reenquadra a rota em vez de só redesenhar.
  ajustar() {
    this.mapa.invalidateSize();
    this.enquadrar(this.rota || this.pontosIniciais);
  }
}
