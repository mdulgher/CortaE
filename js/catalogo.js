// Catálogo fictício da demo. Fica no código (não no banco): só pedidos, assinaturas e cadastros são compartilhados.
// As rotas fixas (açougue -> endereço padrão) seguem as ruas de verdade: foram traçadas uma vez no OSRM
// (2026-12-02) e ficam aqui para a entrega no endereço padrão não depender de serviço nenhum na hora.
// A posição de cada açougue é o começo da própria rota, para o pino ficar em cima da rua.
//
// Versão 0.5.0 (script da Karla de 2026-12-12): só 3 açougues fixos, preço igual nos três, cortes em bandejas
// de 500 g ou 1 kg, os 5 kits do plano financeiro, frete de R$ 9, sacola térmica dividida em três partes e
// assinatura mensal ou quinzenal de qualquer kit. Valores do plano financeiro integrado do grupo (13/12).

export const CLIENTE_PADRAO = {
  endereco: 'Av. Conselheiro Nébias, 500 — Boqueirão, Santos - SP',
  pos: [-23.97047, -46.32449],
};

// Frete por entrega (financeiro integrado, 13/12): o cliente paga R$ 9; o motoboy recebe R$ 7,20 e o CORTAÊ fica com R$ 1,80.
export const FRETE = 9;
export const MOTOBOY_RECEBE = 7.2;

export const ACOUGUES = [
  {
    id: 'prime', nome: 'Açougue Prime', icone: '🔪', bairro: 'Gonzaga',
    endereco: 'Rua Marechal Deodoro, 80 — Gonzaga', pos: [-23.96682, -46.33288],
    nota: 4.9, tempo: '25–35 min', taxa: FRETE,
    razao: 'Prime Carnes Nobres Ltda.', cnpj: '41.902.356/0001-70', plano: 'destaque', avaliacoes: 128,
    licenca: 'CEVS 354850-001/2026', inspecao: 'SIF 1234 · frigorífico de origem',
    docs: { alvara: 210, licenca: 95, origem: 300, boaspraticas: 160 },
    desc: 'Cortes premium e dry aged, direto do produtor.',
    rota: [[-23.96682, -46.33288], [-23.96717, -46.33311], [-23.96733, -46.33315], [-23.96755, -46.33313], [-23.96775, -46.33293], [-23.96771, -46.3327], [-23.96756, -46.3326], [-23.96746, -46.33246], [-23.96746, -46.33237], [-23.96787, -46.32901], [-23.96805, -46.32883], [-23.96908, -46.32704], [-23.97025, -46.32498], [-23.97047, -46.32449]],
    km: 1.1,
  },
  {
    id: 'casa', nome: 'Casa da Carne', icone: '🐂', bairro: 'Vila Mathias',
    endereco: 'Av. Conselheiro Nébias, 120 — Vila Mathias', pos: [-23.94549, -46.32677],
    nota: 4.8, tempo: '30–40 min', taxa: FRETE,
    razao: 'Casa da Carne Vila Mathias Comércio de Carnes Ltda.', cnpj: '23.456.789/0001-01', plano: 'basico', avaliacoes: 342,
    licenca: 'CEVS 354850-002/2026', inspecao: 'SISP 0456 · frigorífico de origem',
    docs: { alvara: 140, licenca: 180, origem: 250, boaspraticas: 75 },
    desc: 'Tradição de bairro, preço justo todo dia.',
    rota: [[-23.94549, -46.32677], [-23.94552, -46.32654], [-23.95458, -46.32773], [-23.95528, -46.32768], [-23.95577, -46.32756], [-23.9562, -46.32752], [-23.95783, -46.32783], [-23.95914, -46.328], [-23.96787, -46.32901], [-23.96805, -46.32883], [-23.96908, -46.32704], [-23.97025, -46.32498], [-23.97047, -46.32449]],
    km: 3.1,
  },
  {
    id: 'boi', nome: 'Boi Nobre', icone: '🐄', bairro: 'Ponta da Praia',
    endereco: 'Av. Almirante Saldanha da Gama, 30 — Ponta da Praia', pos: [-23.9846, -46.30061],
    nota: 4.7, tempo: '35–45 min', taxa: FRETE,
    razao: 'Boi Nobre Açougue e Churrascaria Ltda.', cnpj: '34.567.890/0001-12', plano: 'basico', avaliacoes: 96,
    licenca: 'CEVS 354850-003/2026', inspecao: 'SIM 078 Santos · frigorífico de origem',
    docs: { alvara: 320, licenca: 12, origem: 190, boaspraticas: 230 },
    desc: 'Especialista em churrasco e kits para a família.',
    rota: [[-23.9846, -46.30061], [-23.98466, -46.30187], [-23.98383, -46.30342], [-23.98326, -46.30426], [-23.98243, -46.30506], [-23.98127, -46.30608], [-23.98368, -46.30931], [-23.98305, -46.30987], [-23.9805, -46.3124], [-23.97949, -46.31348], [-23.97684, -46.31686], [-23.97599, -46.31806], [-23.97482, -46.31993], [-23.97438, -46.32068], [-23.97419, -46.32112], [-23.97322, -46.32267], [-23.97282, -46.3234], [-23.97101, -46.32814], [-23.96908, -46.32704], [-23.97025, -46.32498], [-23.97047, -46.32449]],
    km: 4.1,
  },
];

export const CATEGORIAS = [
  { id: 'bovinos', nome: 'Bovinos', icone: '🥩' },
  { id: 'suinos', nome: 'Suínos', icone: '🍖' },
  { id: 'aves', nome: 'Aves', icone: '🍗' },
  { id: 'linguicas', nome: 'Linguiças', icone: '🌭' },
  { id: 'kits', nome: 'Kits', icone: '📦' },
  { id: 'outros', nome: 'Outros Produtos', icone: '🧺' },
];

// Os 16 cortes do plano financeiro (aba Premissas), em R$/kg. Vendidos em bandeja de 500 g ou de 1 kg:
// a de 1 kg custa o preço do kg e a de 500 g, metade (decisão do grupo, 12/12).
export const CORTES = [
  { b: 'filemignon', nome: 'Filé mignon', cat: 'bovinos', kg: 79.9 },
  { b: 'ancho', nome: 'Ancho', cat: 'bovinos', kg: 74.9 },
  { b: 'picanha', nome: 'Picanha', cat: 'bovinos', kg: 69.9, destaque: true },
  { b: 'contrafile', nome: 'Contrafilé', cat: 'bovinos', kg: 54.9 },
  { b: 'maminha', nome: 'Maminha', cat: 'bovinos', kg: 54.9 },
  { b: 'alcatra', nome: 'Alcatra', cat: 'bovinos', kg: 49.9 },
  { b: 'fraldinha', nome: 'Fraldinha', cat: 'bovinos', kg: 44.9 },
  { b: 'acem', nome: 'Acém', cat: 'bovinos', kg: 39.9 },
  { b: 'patinho', nome: 'Patinho moído', cat: 'bovinos', kg: 36.9 },
  { b: 'costela', nome: 'Costela bovina', cat: 'bovinos', kg: 34.9 },
  { b: 'costelinha', nome: 'Costelinha suína', cat: 'suinos', kg: 32.9 },
  { b: 'bisteca', nome: 'Bisteca suína', cat: 'suinos', kg: 24.9 },
  { b: 'pernil', nome: 'Pernil suíno', cat: 'suinos', kg: 22.9 },
  { b: 'toscana', nome: 'Linguiça toscana', cat: 'linguicas', kg: 30.9 },
  { b: 'peito', nome: 'Peito de frango', cat: 'aves', kg: 19.9 },
  { b: 'sobrecoxa', nome: 'Sobrecoxa de frango', cat: 'aves', kg: 16.9 },
];
export const corte = (b) => CORTES.find((c) => c.b === b);
export const BANDEJAS = [{ g: 500, nome: '500 g' }, { g: 1000, nome: '1 kg' }];

// Os 5 kits do plano financeiro (nomes decididos pelo grupo em 12/12). Preço = soma dos cortes com 5% de
// desconto, terminando em ,90 (valores fechados do financeiro). "itens" são [corte, kg] e servem para mostrar
// a economia e para a calculadora da família.
export const KITS = [
  {
    b: 'kit-solteiro', nome: 'Kit Solteiro', paraQuem: '1 a 2 pessoas, uma semana', kg: 2.0, sacola: 'P', preco: 63.9, icone: '🧍',
    contem: '400 g de patinho moído, contrafilé, peito de frango, bisteca suína e linguiça toscana',
    itens: [['patinho', 0.4], ['contrafile', 0.4], ['peito', 0.4], ['bisteca', 0.4], ['toscana', 0.4]],
  },
  {
    b: 'kit-casal', nome: 'Kit Casal', paraQuem: '2 pessoas, semana e fim de semana', kg: 3.0, sacola: 'M', preco: 109.9, icone: '👫',
    contem: '500 g de filé mignon, fraldinha, patinho moído, sobrecoxa, pernil suíno e linguiça toscana',
    itens: [['filemignon', 0.5], ['fraldinha', 0.5], ['patinho', 0.5], ['sobrecoxa', 0.5], ['pernil', 0.5], ['toscana', 0.5]],
  },
  {
    b: 'kit-premium', nome: 'Kit Premium', paraQuem: 'Ocasião especial', kg: 2.4, sacola: 'P', preco: 155.9, icone: '✨',
    contem: '800 g de filé mignon, 600 g de picanha, 600 g de ancho e 400 g de costelinha suína',
    itens: [['filemignon', 0.8], ['picanha', 0.6], ['ancho', 0.6], ['costelinha', 0.4]],
  },
  {
    b: 'kit-familia', nome: 'Kit Família', paraQuem: '4 a 5 pessoas, uma semana', kg: 7.0, sacola: 'G', preco: 208.9, icone: '👨‍👩‍👧',
    contem: '1 kg de alcatra, acém, patinho moído, sobrecoxa, peito de frango e bisteca suína; 500 g de linguiça toscana e de costelinha suína',
    itens: [['alcatra', 1], ['acem', 1], ['patinho', 1], ['sobrecoxa', 1], ['peito', 1], ['bisteca', 1], ['toscana', 0.5], ['costelinha', 0.5]],
  },
  {
    b: 'kit-churrasco', nome: 'Kit Churrasco', paraQuem: 'até 15 pessoas', kg: 6.1, sacola: 'G', preco: 231.9, icone: '🔥', destaque: true,
    contem: '800 g de picanha e de maminha; 1 kg de fraldinha, costela bovina, linguiça toscana e sobrecoxa; 500 g de costelinha suína',
    itens: [['picanha', 0.8], ['maminha', 0.8], ['fraldinha', 1], ['costela', 1], ['toscana', 1], ['sobrecoxa', 1], ['costelinha', 0.5]],
  },
];
export const kit = (b) => KITS.find((k) => k.b === b);
// Quanto os cortes do kit custariam avulsos (para mostrar a economia de ~5%).
export const avulsoDoKit = (k) => Math.round(k.itens.reduce((s, [b, kgs]) => s + corte(b).kg * kgs, 0) * 100) / 100;

// Outros produtos: preços atuais do app, iguais nos 3 açougues; vendidos pelos açougues, sem comissão
// para o CORTAÊ (decisão do financeiro, 13/12). Não entram no peso da sacola térmica.
export const OUTROS = [
  { b: 'carvao', nome: 'Carvão vegetal', peso: 'Saco de 5 kg', preco: 29.9, icone: '🔥', img: 'img/prod-carvao.svg' },
  { b: 'sal', nome: 'Sal grosso', peso: 'Pacote de 1 kg', preco: 6.9, icone: '🧂', img: 'img/prod-sal.svg' },
  { b: 'paodealho', nome: 'Pão de alho', peso: 'Pacote com 5', preco: 16.9, icone: '🥖', img: 'img/prod-paodealho.svg' },
  { b: 'farofa', nome: 'Farofa pronta', peso: 'Pacote de 500 g', preco: 12.9, icone: '🥣', img: 'img/prod-farofa.svg' },
];

const icoCat = (cat) => CATEGORIAS.find((c) => c.id === cat).icone;
const kgBR = (kg) => `${kg.toLocaleString('pt-BR', { minimumFractionDigits: kg % 1 ? 1 : 0, maximumFractionDigits: 1 })} kg`;

// Produtos vendáveis de cada açougue. Cada corte vira duas bandejas (ids "<açougue>-<corte>-500" e "-1000"),
// ligadas pelo "grupo" (o mesmo cartão no app, com a escolha 500 g / 1 kg). Preço igual nos três açougues.
export const PRODUTOS = ACOUGUES.flatMap((a) => [
  ...CORTES.flatMap((c) => BANDEJAS.map((bd) => ({
    id: `${a.id}-${c.b}-${bd.g}`, grupo: `${a.id}-${c.b}`, acougue: a.id, corte: c.b,
    nome: c.nome, cat: c.cat, peso: `Bandeja de ${bd.nome}`, g: bd.g, kg: bd.g / 1000,
    preco: Math.round(c.kg * (bd.g / 1000) * 100) / 100, precoKg: c.kg,
    destaque: !!c.destaque && bd.g === 1000, icone: icoCat(c.cat), img: null,
  }))),
  ...KITS.map((k) => ({
    id: `${a.id}-${k.b}`, grupo: `${a.id}-${k.b}`, acougue: a.id, kit: k.b,
    nome: k.nome, cat: 'kits', peso: `${k.paraQuem} · ${kgBR(k.kg)} · sacola ${k.sacola}`,
    contem: k.contem, kg: k.kg, sacola: k.sacola, preco: k.preco, destaque: !!k.destaque, icone: icoCat('kits'), img: null,
  })),
  ...OUTROS.map((o) => ({
    id: `${a.id}-${o.b}`, grupo: `${a.id}-${o.b}`, acougue: a.id,
    nome: o.nome, cat: 'outros', peso: o.peso, kg: 0, preco: o.preco, destaque: false, icone: o.icone, img: o.img,
  })),
]);
export const produtoDe = (acougueId, sufixo) => PRODUTOS.find((p) => p.id === `${acougueId}-${sufixo}`);

// ---------- Sacola térmica (decisão do grupo, 12/12) ----------
// O custo da sacola é dividido em três partes iguais: cliente, açougue e CORTAÊ. A sacola segue o peso das carnes
// do pedido. O script diz "até 3 kg P, até 4 kg M, até 8 kg G", mas a tabela de kits põe o Kit Casal (3,0 kg) na M
// e os preços da assinatura também usam a M para ele. Para os números baterem, vale: P abaixo de 3 kg, M de 3 a 4 kg,
// G acima de 4 até 8 kg; acima de 8 kg, uma G a cada 8 kg e o resto pela mesma regra (pendência anotada para a Karla).
export const SACOLAS = {
  P: { id: 'P', custo: 3.72, cliente: 1.24, acougue: 1.24 },
  M: { id: 'M', custo: 4.02, cliente: 1.34, acougue: 1.34 },
  G: { id: 'G', custo: 4.72, cliente: 1.57, acougue: 1.57 },
};
export function sacolasPara(kg) {
  let resto = Math.round(kg * 1000) / 1000;
  if (resto <= 0) return [];
  const lista = [];
  while (resto > 8) { lista.push('G'); resto = Math.round((resto - 8) * 1000) / 1000; }
  lista.push(resto < 3 ? 'P' : resto <= 4 ? 'M' : 'G');
  return lista;
}
// Peso das carnes de uma lista [{produto, qtd}] (outros produtos não contam).
export const kgCarnes = (itens) => Math.round(itens.reduce((s, { p, qtd }) => s + (p?.kg || 0) * qtd, 0) * 1000) / 1000;
export function embalagem(kg) {
  const sacolas = sacolasPara(kg);
  const soma = (campo) => Math.round(sacolas.reduce((s, id) => s + SACOLAS[id][campo], 0) * 100) / 100;
  return { sacolas, cliente: soma('cliente'), acougue: soma('acougue'), custo: soma('custo') };
}

// ---------- Assinatura (financeiro integrado, 13/12) ----------
// Qualquer kit pode ser assinado. Mensal = carnes + frete + R$ 15 de taxa de serviço + parte do cliente na sacola.
// Quinzenal, em cada entrega = metade das carnes + frete + R$ 7,50 + parte do cliente na sacola (do meio kit).
export const FREQUENCIAS = [
  { id: 'mensal', nome: 'Mensal', entregas: 1, dias: 30, servico: 15, fracao: 1, desc: '1 entrega por mês' },
  { id: 'quinzenal', nome: 'Quinzenal', entregas: 2, dias: 14, servico: 7.5, fracao: 0.5, desc: '2 entregas por mês, meio kit em cada' },
];
export const frequencia = (id) => FREQUENCIAS.find((f) => f.id === id) || FREQUENCIAS[0];
export function precoAssinatura(kitB, freqId) {
  const k = kit(kitB);
  if (!k) return 0;
  const f = frequencia(freqId);
  return Math.round((k.preco * f.fracao + FRETE + f.servico + embalagem(k.kg * f.fracao).cliente) * 100) / 100;
}
// Detalhe do preço por entrega, para a tela mostrar de onde vem o valor.
export function contaAssinatura(kitB, freqId) {
  const k = kit(kitB);
  const f = frequencia(freqId);
  const emb = embalagem(k.kg * f.fracao);
  return { carnes: Math.round(k.preco * f.fracao * 100) / 100, frete: FRETE, servico: f.servico, sacola: emb.cliente, sacolas: emb.sacolas, total: precoAssinatura(kitB, freqId) };
}
// Cupom de boas-vindas: R$ 10 na 1ª cobrança da assinatura, uso único por CPF, não vale para compra avulsa.
export const CUPOM = { codigo: 'BEMVINDO10', valor: 10 };
// "12 meses de assinatura": depois de 12 meses seguidos, o pegador de carne; quem assina o Kit Churrasco ganha também a faca.
export const BRINDE_MESES = 12;
// Artes dos brindes: as da pasta "Brindes" do Drive do grupo (Karla, 13/12), reduzidas para o celular.
export const ARTE_BRINDE = {
  pegador: { src: 'img/brinde-pegador.jpg', alt: 'Pegador de carnes CORTAÊ, brinde de 1 ano de assinatura' },
  faca: { src: 'img/brinde-faca.jpg', alt: 'Faca de churrasco CORTAÊ, brinde de 12 meses do Kit Churrasco' },
};
export const brindeDe = (kitB) => (kitB === 'kit-churrasco'
  ? { nome: 'Pegador de carne CORTAÊ + faca', icone: '🎁', artes: [ARTE_BRINDE.pegador, ARTE_BRINDE.faca] }
  : { nome: 'Pegador de carne CORTAÊ', icone: '🎁', artes: [ARTE_BRINDE.pegador] });
// Assinaturas antigas (antes da 0.5) guardavam planos que saíram: caem no kit mais parecido.
const PLANO_ANTIGO = { essencial: 'kit-solteiro', churrasco: 'kit-churrasco', familia: 'kit-familia' };
export const plano = (id) => {
  const k = kit(id) || kit(PLANO_ANTIGO[id]);
  return k ? { id: k.b, nome: k.nome, icone: k.icone, desc: k.contem, preco: k.preco } : { id, nome: String(id), icone: '📦', desc: '', preco: 0 };
};

// ---------- Calculadora de churrasco ----------
// 400 g por adulto e 200 g por criança (decisão da Karla, 2026-12-13: a calculadora fica assim e o Kit Churrasco,
// com 6,1 kg, passa a servir "até 15 pessoas" no lugar de 8). 60% bovina, 20% linguiça, 20% frango (a sobrecoxa entrou no
// lugar da asinha, que saiu do catálogo); 1 kg de carvão por kg de carne. Carnes em bandejas de 500 g e 1 kg.
export const CHURRASCO = {
  gAdulto: 400, gCrianca: 200,
  carnes: [
    { b: 'picanha', parte: 0.30 },
    { b: 'fraldinha', parte: 0.30 },
    { b: 'toscana', parte: 0.20 },
    { b: 'sobrecoxa', parte: 0.20 },
  ],
  outros: [
    { b: 'carvao', kgCarvao: 1, kgEmb: 5, uso: 'carvao' },               // saco de 5 kg
    { b: 'sal', kgPorKgCarne: 0.05, kgEmb: 1, uso: 'sal' },               // ~50 g por kg de carne
    { b: 'paodealho', unPessoa: 1, unEmb: 5, uso: 'pessoa' },             // pacote com 5
    { b: 'farofa', gPessoa: 50, gEmb: 500, uso: 'farofa' },               // pacote de 500 g
  ],
};

// Divide um peso em bandejas: N de 1 kg e, se sobrar meio quilo, uma de 500 g.
export function emBandejas(acougueId, b, kg) {
  const meios = Math.round(kg * 2);
  const linhas = [];
  if (meios >= 2) linhas.push({ produto: produtoDe(acougueId, `${b}-1000`), emb: Math.floor(meios / 2) });
  if (meios % 2) linhas.push({ produto: produtoDe(acougueId, `${b}-500`), emb: 1 });
  return linhas;
}

// Arredonda cada parte para meio quilo e, se o total ficar abaixo de 95% do pedido, completa a parte mais em falta.
function repartir(total, partes) {
  const kg = partes.map((pt) => { const alvo = total * pt.parte; return { ...pt, alvo, kg: alvo >= 0.25 ? Math.round(alvo * 2) / 2 : 0 }; });
  const soma = () => kg.reduce((s, x) => s + x.kg, 0);
  while (total > 0 && soma() < total * 0.95) {
    kg.reduce((a, b) => (b.alvo - b.kg > a.alvo - a.kg ? b : a)).kg += 0.5;
  }
  return kg;
}

export function calcularChurrasco(adultos, criancas, acougueId) {
  const pessoas = adultos + criancas;
  const kgCarne = (adultos * CHURRASCO.gAdulto + criancas * CHURRASCO.gCrianca) / 1000;
  const carnes = repartir(kgCarne, CHURRASCO.carnes).flatMap((c) => emBandejas(acougueId, c.b, c.kg)
    .map((l) => ({ ...l, carne: true, precisa: kgBR(c.alvo) })));
  const outros = CHURRASCO.outros.map((it) => {
    const p = produtoDe(acougueId, it.b);
    let precisa; let emb; let texto;
    if (it.uso === 'carvao') { precisa = kgCarne * it.kgCarvao; emb = Math.ceil(precisa / it.kgEmb); texto = kgBR(precisa); }
    else if (it.uso === 'sal') { precisa = kgCarne * it.kgPorKgCarne; emb = Math.ceil(precisa / it.kgEmb); texto = `${Math.round(precisa * 1000)} g`; }
    else if (it.uso === 'pessoa') { precisa = pessoas * it.unPessoa; emb = Math.ceil(precisa / it.unEmb); texto = `${precisa} un.`; }
    else { precisa = pessoas * it.gPessoa; emb = Math.ceil(precisa / it.gEmb); texto = `${precisa} g`; }
    return { produto: p, precisa: texto, emb: pessoas ? Math.max(1, emb) : 0, carne: false };
  });
  const visiveis = [...carnes, ...outros].filter((l) => l.emb > 0 && l.produto);
  visiveis.forEach((l) => { l.subtotal = Math.round(l.emb * l.produto.preco * 100) / 100; });
  return { pessoas, kgCarne, linhas: visiveis, total: Math.round(visiveis.reduce((s, l) => s + l.subtotal, 0) * 100) / 100 };
}

// ---------- Calculadora da família (carne da semana) ----------
// Calibrada pelos kits do plano financeiro: 200 g por adulto e 100 g por criança, por refeição com carne.
// Divisão na proporção do Kit Família: 43% bovina, 29% frango, 21% suína e 7% linguiça.
export const FAMILIA = {
  gAdulto: 200, gCrianca: 100,
  periodos: [{ id: 'semana', nome: 'Semana', dias: 7 }, { id: 'quinzena', nome: 'Quinzena', dias: 14 }, { id: 'mes', nome: 'Mês', dias: 30 }],
  grupos: [
    { nome: 'Bovina', parte: 0.43, cortes: ['patinho', 'alcatra', 'acem'] },
    { nome: 'Frango', parte: 0.29, cortes: ['sobrecoxa', 'peito'] },
    { nome: 'Suína', parte: 0.21, cortes: ['bisteca', 'costelinha'] },
    { nome: 'Linguiça', parte: 0.07, cortes: ['toscana'] },
  ],
  kits: ['kit-solteiro', 'kit-casal', 'kit-familia'], // os kits do dia a dia (Premium e Churrasco são de ocasião)
};

// O kit, ou a combinação de kits, mais perto do total sem ficar abaixo de 95% dele. No empate: um tipo de kit só,
// depois menos kits, depois o mais barato (ex.: casal no mês = 4 Kits Casal, e não Família + Casal + Solteiro).
export function melhoresKits(kgTotal) {
  const ks = FAMILIA.kits.map(kit);
  let melhor = null;
  const max = Math.max(1, Math.ceil(kgTotal / ks[0].kg) + 1);
  for (let a = 0; a <= max; a++) {
    for (let b = 0; b <= max; b++) {
      for (let c = 0; c <= max; c++) {
        const qtd = [a, b, c];
        const n = a + b + c;
        if (!n) continue;
        const kg = qtd.reduce((s, q, i) => s + q * ks[i].kg, 0);
        if (kg < kgTotal * 0.95 - 1e-9) continue;
        const cand = { qtd, n, kg, dif: Math.abs(kg - kgTotal), tipos: qtd.filter(Boolean).length, preco: qtd.reduce((s, q, i) => s + q * ks[i].preco, 0) };
        const melhorQue = (x, y) => x.dif < y.dif - 1e-9 || (Math.abs(x.dif - y.dif) < 1e-9
          && (x.tipos < y.tipos || (x.tipos === y.tipos && (x.n < y.n || (x.n === y.n && x.preco < y.preco)))));
        if (!melhor || melhorQue(cand, melhor)) melhor = cand;
      }
    }
  }
  if (!melhor) return null;
  const lista = melhor.qtd.map((q, i) => ({ kit: ks[i], qtd: q })).filter((x) => x.qtd);
  const preco = Math.round(melhor.preco * 100) / 100;
  const avulso = Math.round(lista.reduce((s, x) => s + avulsoDoKit(x.kit) * x.qtd, 0) * 100) / 100;
  return { lista, kg: Math.round(melhor.kg * 10) / 10, preco, economia: Math.round((avulso - preco) * 100) / 100 };
}

export function calcularFamilia({ adultos, criancas, dias, refeicoes }, acougueId) {
  const kgTotal = Math.round(((adultos * FAMILIA.gAdulto + criancas * FAMILIA.gCrianca) * refeicoes * dias) / 100) / 10;
  const kits = kgTotal > 0 ? melhoresKits(kgTotal) : null;
  // "Montar do meu jeito": cada grupo arredondado a meio quilo e repartido entre os cortes do grupo.
  const grupos = repartir(kgTotal, FAMILIA.grupos).map((g) => {
    const porCorte = g.cortes.map(() => 0);
    for (let i = 0; i < Math.round(g.kg * 2); i++) porCorte[i % g.cortes.length] += 0.5;
    const linhas = g.cortes.flatMap((b, i) => emBandejas(acougueId, b, porCorte[i]));
    return { nome: g.nome, kg: g.kg, linhas };
  }).filter((g) => g.linhas.length);
  const linhas = grupos.flatMap((g) => g.linhas);
  linhas.forEach((l) => { l.subtotal = Math.round(l.emb * l.produto.preco * 100) / 100; });
  const avulso = {
    grupos, linhas,
    kg: Math.round(grupos.reduce((s, g) => s + g.kg, 0) * 10) / 10,
    total: Math.round(linhas.reduce((s, l) => s + l.subtotal, 0) * 100) / 100,
  };
  return { kgTotal, kits, avulso };
}

export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export const STATUS = {
  recebido: { nome: 'Pedido recebido', curto: 'Novo', icone: '🧾' },
  preparando: { nome: 'Em preparo', curto: 'Em preparo', icone: '🔪' },
  saiu: { nome: 'Saiu para entrega', curto: 'Em entrega', icone: '🛵' },
  entregue: { nome: 'Entregue', curto: 'Entregue', icone: '✅' },
  recusado: { nome: 'Recusado pelo açougue', curto: 'Recusado', icone: '✖️' },
};
export const ETAPAS = ['recebido', 'preparando', 'saiu', 'entregue'];

export const acougue = (id) => ACOUGUES.find((a) => a.id === id);
export const produto = (id) => PRODUTOS.find((p) => p.id === id);

export const PAGAMENTOS = {
  pix: 'Pix', cartao: 'Cartão de crédito', vale: 'Vale-alimentação', dinheiro: 'Dinheiro na entrega', // dinheiro: só pedidos antigos
};

// ---------- Plano de negócio e script da Karla ----------
// Dados da empresa para a demonstração (o Decreto 7.962/2013 pede a identificação de quem vende).
export const EMPRESA = {
  nome: 'CORTAÊ', razao: 'Cortaê Intermediação de Negócios e Tecnologia Ltda.', cnpj: '12.345.678/0001-95',
  sede: 'Santos (SP)', slogan: 'Escolha. Peça. Receba!',
  missao: 'Levar carne de qualidade dos açougues da cidade até a mesa das pessoas, com praticidade e confiança.',
  visao: 'Ser a principal plataforma de carnes da Baixada Santista e expandir para outras cidades.',
  valores: ['Qualidade', 'Confiança', 'Praticidade', 'Parceria com o comércio local'],
};

// Planos do açougue (decisão do grupo, 12 e 13/12). A entrega é sempre feita pelos motoboys cadastrados.
// Comissão de 10% sobre as carnes (outros produtos não pagam comissão) e 20% do frete (R$ 1,80 por entrega).
// O Destaque não tem comissão própria no script: usa a mesma do Básico (pendência anotada).
export const PLANOS_PARCEIRO = [
  {
    id: 'basico', nome: 'Básico', comissao: 0.10, freteCortae: 0.20, mensalidade: 100,
    beneficios: ['Vitrine no app com selo de verificado', 'Entrega pelos motoboys cadastrados', 'Repasse e conciliação no painel'],
  },
  {
    id: 'destaque', nome: 'Destaque', comissao: 0.10, freteCortae: 0.20, mensalidade: 150,
    beneficios: ['Tudo do Básico', 'Topo das buscas, marcado como patrocinado', 'Selo de parceiro Destaque', 'Relatório de vendas'],
  },
];
export const planoParceiro = (id) => PLANOS_PARCEIRO.find((p) => p.id === id) || PLANOS_PARCEIRO[0];

// Motoboys de exemplo, já aprovados (script, item 5). Dados fictícios: nada de CPF, CNH ou placa reais.
export const MOTOBOYS_EXEMPLO = [
  { id: 'mb-rafael', nome: 'Rafael Souza', moto: 'Honda CG 160 Fan', placa: 'EXE-0A01', bairro: 'Gonzaga', nota: 4.9, desde: '2026-10-05', exemplo: true },
  { id: 'mb-diego', nome: 'Diego Martins', moto: 'Yamaha Factor 150', placa: 'EXE-0B02', bairro: 'Boqueirão', nota: 4.7, desde: '2026-10-19', exemplo: true },
  { id: 'mb-thiago', nome: 'Thiago Lima', moto: 'Honda Pop 110i', placa: 'EXE-0C03', bairro: 'Ponta da Praia', nota: 4.8, desde: '2026-11-02', exemplo: true },
];

// O que o açougue precisa para ser parceiro (item 4.2 do PDF).
export const REQUISITOS = [
  { id: 'cnpj', nome: 'CNPJ ativo', desc: 'Comércio varejista de carnes (CNAE 4722-9/01, açougues)', quem: 'Receita Federal' },
  { id: 'alvara', nome: 'Alvará de funcionamento', desc: 'Autoriza o estabelecimento a funcionar no endereço', quem: 'Prefeitura de Santos' },
  { id: 'licenca', nome: 'Licença sanitária (SIVISA / CEVS)', desc: 'Licença de funcionamento da vigilância sanitária', quem: 'Vigilância Sanitária de Santos (SEVISA)' },
  { id: 'origem', nome: 'Carne de origem inspecionada', desc: 'Toda carne comprada de frigorífico com selo SIF, SISP ou SIM', quem: 'MAPA, estado ou município' },
  { id: 'boaspraticas', nome: 'Boas práticas', desc: 'Manual de boas práticas e controle de temperatura (RDC ANVISA 216/2004 e Portaria CVS 3/2026)', quem: 'Vigilância sanitária' },
  { id: 'banco', nome: 'Conta bancária no CNPJ', desc: 'Necessária para o repasse das vendas', quem: 'Banco do açougue' },
];

// Temperaturas exigidas dos parceiros (Portaria CVS 3/2026, que substituiu a CVS 5/2013 em outubro de 2026).
export const TEMPERATURAS = [
  ['Recebimento de carnes', 'entre 4 e 7 °C · congelados a -12 °C ou menos'],
  ['Armazenamento (bovina, suína e aves)', 'no máximo 4 °C, por até 3 dias'],
  ['Carne temperada e moída', 'no máximo 4 °C, por até 2 dias'],
  ['Congelados', 'abaixo de -18 °C, por até 90 dias'],
  ['Transporte', 'compartimento fechado, pré-resfriado e com termômetro calibrado'],
  ['Entrega CORTAÊ (padrão próprio)', 'embalagem térmica lacrada e tempo máximo de entrega'],
];

// Etapas do cadastro do parceiro (blueprint 4.1).
export const ETAPAS_PARCEIRO = [
  { n: 1, nome: 'Conhecer e se inscrever', desc: 'Cadastro online com CNPJ e endereço' },
  { n: 2, nome: 'Enviar documentos', desc: 'Alvará, licença sanitária, origem da carne e conta bancária' },
  { n: 3, nome: 'Validação', desc: 'O CORTAÊ confere CNPJ, licença e origem SIF/SISP/SIM' },
  { n: 4, nome: 'Contrato e treinamento', desc: 'Escolhe o plano; treino de painel, embalagem e lacre' },
  { n: 5, nome: 'Montar a vitrine', desc: 'Cortes, kits, preços e horários' },
  { n: 6, nome: 'Vender e renovar', desc: 'Aceita pedidos e mantém as licenças em dia' },
];

// Nota do açougue: a base fictícia mais as avaliações feitas na demonstração.
export function notaAcougue(a, pedidos = []) {
  const novas = pedidos.filter((p) => p.acougue_id === a.id && p.extras?.avaliacao).map((p) => p.extras.avaliacao.acougue);
  const total = a.nota * a.avaliacoes + novas.reduce((s, n) => s + n, 0);
  const qtd = a.avaliacoes + novas.length;
  return { nota: total / qtd, qtd };
}

// Temperatura medida na entrega (simulada, estável por pedido): sempre dentro da regra (até 4 °C).
export function temperaturaEntrega(p) {
  const h = [...String(p.id)].reduce((s, ch) => (s * 31 + ch.charCodeAt(0)) % 1000, 7);
  return (2.4 + (h % 15) / 10).toFixed(1).replace('.', ',');
}

// Substituto de um produto esgotado: mesma categoria e mesmo açougue (de preferência a mesma bandeja);
// senão o mesmo produto em outro açougue.
export function substituto(id, esgotados) {
  const p = produto(id);
  if (!p) return null;
  const livre = (x) => x.id !== id && x.grupo !== p.grupo && !esgotados.has(x.id);
  return PRODUTOS.find((x) => livre(x) && x.acougue === p.acougue && x.cat === p.cat && (x.g || 0) === (p.g || 0))
    || PRODUTOS.find((x) => livre(x) && x.acougue === p.acougue && x.cat === p.cat)
    || PRODUTOS.find((x) => !esgotados.has(x.id) && x.acougue !== p.acougue && x.nome === p.nome && x.g === p.g)
    || null;
}
