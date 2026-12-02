// Endereço digitado -> ponto no mapa, e rota do açougue até lá seguindo as ruas.
// Serviços públicos e gratuitos do OpenStreetMap, sem chave: Nominatim (endereço) e OSRM (rota).
// Tudo aqui pode falhar ou demorar (são serviços de terceiros): quem chama recebe null e usa a rota
// fixa do catálogo. O resultado vai gravado no pedido (extras.entrega), para as três telas desenharem
// exatamente o mesmo caminho sem consultar nada durante a entrega.

// Área atendida: Santos (ilha) e um pouco do entorno. Fora disso o endereço é tratado como não encontrado.
const AREA = { oeste: -46.42, leste: -46.27, norte: -23.90, sul: -24.02 };
const naArea = ([lat, lng]) => lat <= AREA.norte && lat >= AREA.sul && lng >= AREA.oeste && lng <= AREA.leste;

const arred = (n) => Math.round(n * 1e5) / 1e5; // 5 casas: cerca de 1 metro

async function buscarJson(url, sinal) {
  const r = await fetch(url, { signal: sinal, headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// Compara endereços sem ligar para acento, maiúscula, pontuação ou o "- SP" do fim.
export function chaveEndereco(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/\bsp\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const posValida = (pos) => pos.every(Number.isFinite) && naArea(pos);

// Nominatim: exato. Acha bem o que está escrito certo, mas não perdoa erro de digitação.
async function buscarNominatim(q, sinal) {
  const u = new URL('https://nominatim.openstreetmap.org/search');
  const p = { q, format: 'jsonv2', limit: 1, countrycodes: 'br', bounded: 1,
    viewbox: `${AREA.oeste},${AREA.norte},${AREA.leste},${AREA.sul}` };
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  const x = (await buscarJson(u, sinal))[0];
  const pos = x && [Number(x.lat), Number(x.lon)];
  if (!pos || !posValida(pos)) return null;
  return { pos: pos.map(arred), local: String(x.display_name || '').split(',').slice(0, 2).join(',').trim() };
}

// Photon: aproximado. Entende "Conelehiro nebiss" como Conselheiro Nébias (o cliente digita no celular).
async function buscarPhoton(q, sinal) {
  const u = new URL('https://photon.komoot.io/api/');
  const p = { q, limit: 1, lat: -23.96, lon: -46.33,
    bbox: `${AREA.oeste},${AREA.sul},${AREA.leste},${AREA.norte}` };
  Object.entries(p).forEach(([k, v]) => u.searchParams.set(k, v));
  const f = (await buscarJson(u, sinal)).features?.[0];
  const c = f?.geometry?.coordinates;
  const pos = c && [Number(c[1]), Number(c[0])];
  if (!pos || !posValida(pos)) return null;
  const pr = f.properties || {};
  // Às vezes o achado é um ponto na rua pedida (loja, parada do VLT): mostra a rua e, entre parênteses, o ponto.
  const ponto = pr.street && pr.name && pr.name !== pr.street ? ` (${String(pr.name).slice(0, 40)})` : '';
  return { pos: pos.map(arred), local: [`${pr.street || pr.name || ''}${ponto}`, pr.district].filter(Boolean).join(', ') };
}

// Devolve { pos: [lat, lng], local: 'nome achado' } ou null. Ordem: endereço como foi digitado, só a rua
// e, por fim, a busca aproximada. Um serviço fora do ar não impede a tentativa seguinte.
export async function localizarEndereco(endereco, sinal) {
  const texto = String(endereco || '').trim();
  if (texto.length < 4) return null;
  const comCidade = (t) => (/santos/i.test(t) ? t : `${t}, Santos, SP`);
  // Só a rua: sem bairro, sem número e sem complemento ("Rua X, 123, apto 4 — Bairro" vira "Rua X").
  const soRua = texto.split(/[—–]| - /)[0].split(',')[0].replace(/\s+\d+\s*$/, '').trim();
  const tentativas = [() => buscarNominatim(comCidade(texto), sinal)];
  if (soRua && soRua !== texto) tentativas.push(() => buscarNominatim(`${soRua}, Santos, SP`, sinal));
  tentativas.push(() => buscarPhoton(`${texto.replace(/\bsantos\b|\bsp\b/gi, ' ')} Santos`, sinal));
  if (soRua && soRua !== texto) tentativas.push(() => buscarPhoton(`${soRua} Santos`, sinal));
  for (const tentar of tentativas) {
    try {
      const achado = await tentar();
      if (achado) return achado;
    } catch (e) {
      if (sinal?.aborted) throw e; // acabou o prazo: não adianta tentar o próximo
      console.warn('Busca de endereço falhou, tentando a próxima:', e?.message || e);
    }
  }
  return null;
}

// Tira pontos que não mudam o desenho (Douglas-Peucker), para a rota caber folgada no pedido.
export function simplificar(pontos, tolerancia = 0.00003) { // ~3 metros
  if (pontos.length < 3) return pontos.slice();
  const manter = new Uint8Array(pontos.length);
  manter[0] = 1; manter[pontos.length - 1] = 1;
  const pilha = [[0, pontos.length - 1]];
  while (pilha.length) {
    const [a, b] = pilha.pop();
    const [ax, ay] = pontos[a]; const [bx, by] = pontos[b];
    const dx = bx - ax; const dy = by - ay; const comp2 = dx * dx + dy * dy;
    let maior = 0; let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pontos[i];
      let t = comp2 ? ((px - ax) * dx + (py - ay) * dy) / comp2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > maior) { maior = d; idx = i; }
    }
    if (maior > tolerancia) { manter[idx] = 1; pilha.push([a, idx], [idx, b]); }
  }
  return pontos.filter((_, i) => manter[i]);
}

// Rota de carro/moto pelas ruas. Devolve { rota: [[lat, lng], ...], km } ou null.
export async function tracarRota(de, para, sinal) {
  const u = `https://router.project-osrm.org/route/v1/driving/${de[1]},${de[0]};${para[1]},${para[0]}?overview=full&geometries=geojson`;
  const d = await buscarJson(u, sinal);
  const r = d.code === 'Ok' && d.routes?.[0];
  const coords = r?.geometry?.coordinates;
  if (!coords || coords.length < 2 || !(r.distance > 0) || r.distance > 30000) return null; // mais de 30 km não é Santos
  const rota = simplificar(coords.map(([lng, lat]) => [arred(lat), arred(lng)]));
  if (!rota.every(naArea)) return null;
  return { rota, km: Math.round(r.distance / 100) / 10 };
}

// Junta os dois passos com um prazo total: a pessoa não fica esperando o mapa para concluir o pedido.
// Devolve { destino, rota, km } pronto para gravar em extras.entrega, ou null (aí vale a rota do catálogo).
// Achou o endereço mas não a rota: devolve uma reta do açougue ao destino certo (melhor que o destino errado).
// "local" é o nome do lugar que o mapa achou, para o cliente conferir (ele pode ter digitado com erro).
// "posConhecida": ponto já achado quando a pessoa escolheu a rua na lista (js/endereco.js); pula a busca.
export async function prepararEntrega(endereco, origem, prazoMs = 7000, posConhecida = null) {
  const ctl = new AbortController();
  const relogio = setTimeout(() => ctl.abort(), prazoMs);
  try {
    const achado = posConhecida
      ? { pos: posConhecida, local: String(endereco).split(/\s*[—–]\s*/)[0].split(',')[0].trim() }
      : await localizarEndereco(endereco, ctl.signal);
    if (!achado) return null;
    const { pos: destino, local } = achado;
    let caminho = null;
    try { caminho = await tracarRota(origem, destino, ctl.signal); } catch (e) { console.warn('Rota pelas ruas indisponível:', e?.message || e); }
    if (caminho) return { destino: caminho.rota[caminho.rota.length - 1], rota: caminho.rota, km: caminho.km, local };
    return { destino, rota: [origem, destino], km: null, local };
  } catch (e) {
    console.warn('Endereço não localizado no mapa:', e?.message || e);
    return null;
  } finally {
    clearTimeout(relogio);
  }
}
