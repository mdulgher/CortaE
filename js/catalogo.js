// Catálogo fictício da demo. Fica no código (não no banco): só pedidos e assinaturas são compartilhados.
// As rotas fixas (açougue -> endereço padrão) seguem as ruas de verdade: foram traçadas uma vez no OSRM
// (2026-12-02) e ficam aqui para a entrega no endereço padrão não depender de serviço nenhum na hora.
// A posição de cada açougue é o começo da própria rota, para o pino ficar em cima da rua.

export const CLIENTE_PADRAO = {
  endereco: 'Av. Conselheiro Nébias, 500 — Boqueirão, Santos - SP',
  pos: [-23.97047, -46.32449],
};

export const ACOUGUES = [
  {
    id: 'prime', nome: 'Açougue Prime', icone: '🔪', bairro: 'Gonzaga',
    endereco: 'Rua Marechal Deodoro, 80 — Gonzaga', pos: [-23.96682, -46.33288],
    nota: 4.9, tempo: '25–35 min', taxa: 6.9, fator: 1.15,
    razao: 'Prime Carnes Nobres Ltda.', cnpj: '12.345.678/0001-90', plano: 'entrega', avaliacoes: 128,
    licenca: 'CEVS 354850-001/2026', inspecao: 'SIF 1234 · frigorífico de origem',
    docs: { alvara: 210, licenca: 95, origem: 300, boaspraticas: 160 },
    desc: 'Cortes premium e dry aged, direto do produtor.',
    rota: [[-23.96682, -46.33288], [-23.96717, -46.33311], [-23.96733, -46.33315], [-23.96755, -46.33313], [-23.96775, -46.33293], [-23.96771, -46.3327], [-23.96756, -46.3326], [-23.96746, -46.33246], [-23.96746, -46.33237], [-23.96787, -46.32901], [-23.96805, -46.32883], [-23.96908, -46.32704], [-23.97025, -46.32498], [-23.97047, -46.32449]],
    km: 1.1,
  },
  {
    id: 'casa', nome: 'Casa da Carne', icone: '🐂', bairro: 'Vila Mathias',
    endereco: 'Av. Conselheiro Nébias, 120 — Vila Mathias', pos: [-23.94549, -46.32677],
    nota: 4.8, tempo: '30–40 min', taxa: 4.9, fator: 1.0,
    razao: 'Casa da Carne Vila Mathias Comércio de Carnes Ltda.', cnpj: '23.456.789/0001-01', plano: 'entrega', avaliacoes: 342,
    licenca: 'CEVS 354850-002/2026', inspecao: 'SISP 0456 · frigorífico de origem',
    docs: { alvara: 140, licenca: 180, origem: 250, boaspraticas: 75 },
    desc: 'Tradição de bairro, preço justo todo dia.',
    rota: [[-23.94549, -46.32677], [-23.94552, -46.32654], [-23.95458, -46.32773], [-23.95528, -46.32768], [-23.95577, -46.32756], [-23.9562, -46.32752], [-23.95783, -46.32783], [-23.95914, -46.328], [-23.96787, -46.32901], [-23.96805, -46.32883], [-23.96908, -46.32704], [-23.97025, -46.32498], [-23.97047, -46.32449]],
    km: 3.1,
  },
  {
    id: 'boi', nome: 'Boi Nobre', icone: '🐄', bairro: 'Ponta da Praia',
    endereco: 'Av. Almirante Saldanha da Gama, 30 — Ponta da Praia', pos: [-23.9846, -46.30061],
    nota: 4.7, tempo: '35–45 min', taxa: 7.9, fator: 1.08,
    razao: 'Boi Nobre Açougue e Churrascaria Ltda.', cnpj: '34.567.890/0001-12', plano: 'entrega', avaliacoes: 96,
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

export const BASE = [
  { b: 'picanha', nome: 'Picanha', cat: 'bovinos', peso: 'Peça de 1,2 kg', preco: 109.9, destaque: true },
  { b: 'alcatra', nome: 'Alcatra', cat: 'bovinos', peso: 'Bandeja de 1 kg', preco: 54.9 },
  { b: 'fraldinha', nome: 'Fraldinha', cat: 'bovinos', peso: 'Peça de 1 kg', preco: 49.9 },
  { b: 'contrafile', nome: 'Contrafilé', cat: 'bovinos', peso: 'Bandeja de 1 kg', preco: 59.9 },
  { b: 'costela', nome: 'Costela bovina', cat: 'bovinos', peso: 'Peça de 1,5 kg', preco: 44.9 },
  { b: 'patinho', nome: 'Patinho moído', cat: 'bovinos', peso: 'Bandeja de 500 g', preco: 22.9 },
  { b: 'costelinha', nome: 'Costelinha suína', cat: 'suinos', peso: 'Bandeja de 1 kg', preco: 32.9 },
  { b: 'lombo', nome: 'Lombo suíno', cat: 'suinos', peso: 'Peça de 1 kg', preco: 29.9 },
  { b: 'coxa', nome: 'Coxa e sobrecoxa', cat: 'aves', peso: 'Bandeja de 1 kg', preco: 18.9 },
  { b: 'asa', nome: 'Asinha de frango', cat: 'aves', peso: 'Bandeja de 1 kg', preco: 21.9 },
  { b: 'toscana', nome: 'Linguiça toscana', cat: 'linguicas', peso: 'Pacote de 1 kg', preco: 26.9 },
  { b: 'cuiabana', nome: 'Linguiça cuiabana', cat: 'linguicas', peso: 'Pacote de 500 g', preco: 24.9 },
  { b: 'kit-churrasco', nome: 'Kit Churrasco', cat: 'kits', peso: '4 pessoas · picanha, fraldinha, linguiça e pão de alho', preco: 189.9, destaque: true },
  { b: 'kit-semana', nome: 'Kit Semana', cat: 'kits', peso: 'Família · 4 kg de cortes do dia a dia', preco: 159.9 },
  { b: 'kit-fit', nome: 'Kit Fit', cat: 'kits', peso: 'Patinho, frango e lombo · 3 kg', preco: 119.9 },
  { b: 'carvao', nome: 'Carvão vegetal', cat: 'outros', peso: 'Saco de 5 kg', preco: 29.9, icone: '🔥', img: 'img/prod-carvao.svg' },
  { b: 'sal', nome: 'Sal grosso', cat: 'outros', peso: 'Pacote de 1 kg', preco: 6.9, icone: '🧂', img: 'img/prod-sal.svg' },
  { b: 'paodealho', nome: 'Pão de alho', cat: 'outros', peso: 'Pacote com 5', preco: 16.9, icone: '🥖', img: 'img/prod-paodealho.svg' },
  { b: 'farofa', nome: 'Farofa pronta', cat: 'outros', peso: 'Pacote de 500 g', preco: 12.9, icone: '🥣', img: 'img/prod-farofa.svg' },
];

const arred = (v) => Math.floor(v) + 0.9; // preço sempre terminando em ,90

export const PRODUTOS = ACOUGUES.flatMap((a) => BASE.map((p) => ({
  id: `${a.id}-${p.b}`,
  acougue: a.id,
  nome: p.nome,
  cat: p.cat,
  peso: p.peso,
  destaque: !!p.destaque,
  preco: Number(arred(p.preco * a.fator).toFixed(2)),
  // Ícone: o do próprio produto, se tiver (Outros Produtos), senão o da categoria. "img" é o desenho usado no app do cliente.
  icone: p.icone || CATEGORIAS.find((c) => c.id === p.cat).icone,
  img: p.img || null,
})));

export const PLANOS = [
  { id: 'essencial', nome: 'Essencial', preco: 149.9, desc: '2 kg de cortes do dia a dia', icone: '🥩' },
  { id: 'churrasco', nome: 'Churrasco', preco: 219.9, desc: 'Kit churrasco de 3 kg + carvão', icone: '🔥', destaque: true },
  { id: 'familia', nome: 'Família', preco: 299.9, desc: '5 kg variados: bovinos, aves e suínos', icone: '👨‍👩‍👧' },
];

export const FREQUENCIAS = [
  { id: 'semanal', nome: 'Semanal', dias: 7 },
  { id: 'quinzenal', nome: 'Quinzenal', dias: 14 },
  { id: 'mensal', nome: 'Mensal', dias: 30 },
];

// Prazo da assinatura (pedido da Karla, 2026-11-26): quanto mais longo, mais barato (5% a cada degrau)
// e, ao renovar, um kit de presente que cresce com o prazo, entregue junto com a 1ª entrega do novo período.
export const PRAZOS = [
  { id: 'mensal', nome: 'Mensal', meses: 1, desconto: 0, brinde: { nome: 'Pão de alho + sal grosso', icone: '🧄' } },
  { id: 'semestral', nome: 'Semestral', meses: 6, desconto: 0.05, brinde: { nome: 'Kit Fit', icone: '📦' } },
  { id: 'anual', nome: 'Anual', meses: 12, desconto: 0.10, brinde: { nome: 'Kit Churrasco', icone: '🔥' }, destaque: true },
];
export const prazo = (id) => PRAZOS.find((p) => p.id === id) || PRAZOS[0]; // assinaturas antigas não têm prazo
export const precoAssinatura = (planoId, prazoId) =>
  Math.round(plano(planoId).preco * (1 - prazo(prazoId).desconto) * 100) / 100;

// Calculadora de churrasco. Referência de mercado: ~400 g de carne por adulto e metade por criança;
// 60% bovina, 20% linguiça, 20% frango; 1 kg de carvão por kg de carne.
export const CHURRASCO = {
  gAdulto: 400, gCrianca: 200,
  itens: [
    { b: 'picanha', parte: 0.30, kgEmb: 1.2, uso: 'carne' },
    { b: 'fraldinha', parte: 0.30, kgEmb: 1.0, uso: 'carne' },
    { b: 'toscana', parte: 0.20, kgEmb: 1.0, uso: 'carne' },
    { b: 'asa', parte: 0.20, kgEmb: 1.0, uso: 'carne' },
    { b: 'carvao', kgCarvao: 1, kgEmb: 5, uso: 'carvao' },               // saco de 5 kg
    { b: 'sal', kgPorKgCarne: 0.05, kgEmb: 1, uso: 'sal' },               // ~50 g por kg de carne
    { b: 'paodealho', unPessoa: 1, unEmb: 5, uso: 'pessoa' },             // pacote com 5
    { b: 'farofa', gPessoa: 50, gEmb: 500, uso: 'farofa' },               // pacote de 500 g
  ],
};

export function calcularChurrasco(adultos, criancas, acougueId) {
  const pessoas = adultos + criancas;
  const kgCarne = (adultos * CHURRASCO.gAdulto + criancas * CHURRASCO.gCrianca) / 1000;
  const linhas = CHURRASCO.itens.map((it) => {
    const p = PRODUTOS.find((x) => x.acougue === acougueId && x.id === `${acougueId}-${it.b}`);
    let precisa; let emb; let texto;
    if (it.uso === 'carne') { precisa = kgCarne * it.parte; emb = Math.round(precisa / it.kgEmb); texto = `${kgBR(precisa)}`; }
    else if (it.uso === 'carvao') { precisa = kgCarne * it.kgCarvao; emb = Math.ceil(precisa / it.kgEmb); texto = `${kgBR(precisa)}`; }
    else if (it.uso === 'sal') { precisa = kgCarne * it.kgPorKgCarne; emb = Math.ceil(precisa / it.kgEmb); texto = `${Math.round(precisa * 1000)} g`; }
    else if (it.uso === 'pessoa') { precisa = pessoas * it.unPessoa; emb = Math.ceil(precisa / it.unEmb); texto = `${precisa} un.`; }
    else { precisa = pessoas * it.gPessoa; emb = Math.ceil(precisa / it.gEmb); texto = `${precisa} g`; }
    if (it.uso !== 'carne') emb = pessoas ? Math.max(1, emb) : 0;
    return { produto: p, precisa: texto, emb, kgEmb: it.kgEmb, carne: it.uso === 'carne' };
  });
  // As carnes vêm em peças: arredonda cada corte e, se faltar, completa a peça do corte mais em falta.
  const carnes = linhas.filter((l) => l.carne);
  const kgComprado = () => carnes.reduce((s, l) => s + l.emb * l.kgEmb, 0);
  while (pessoas && kgComprado() < kgCarne * 0.95) {
    const falta = (l) => kgCarne * CHURRASCO.itens.find((i) => l.produto.id.endsWith(`-${i.b}`)).parte - l.emb * l.kgEmb;
    carnes.reduce((a, b) => (falta(b) > falta(a) ? b : a)).emb += 1;
  }
  const visiveis = linhas.filter((l) => l.emb > 0);
  visiveis.forEach((l) => { l.subtotal = Math.round(l.emb * l.produto.preco * 100) / 100; });
  return { pessoas, kgCarne, linhas: visiveis, total: Math.round(visiveis.reduce((s, l) => s + l.subtotal, 0) * 100) / 100 };
}
const kgBR = (kg) => `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg`;

export const DIAS_SEMANA =['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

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
export const plano = (id) => PLANOS.find((p) => p.id === id);
export const frequencia = (id) => FREQUENCIAS.find((f) => f.id === id);

// ---------- Plano de negócio da Karla (PDF "CORTAE_plano_de_negocio_blueprint v1") ----------
// Dados da empresa: fictícios, só para a demonstração (o Decreto 7.962/2013 pede a identificação de quem vende).
export const EMPRESA = {
  nome: 'CortaÊ', razao: 'CortaÊ Tecnologia Ltda. (fictícia)', cnpj: '45.678.901/0001-23',
  sede: 'Santos (SP)', slogan: 'Escolha. Peça. Receba!',
  missao: 'Levar carne de qualidade dos açougues da cidade até a mesa das pessoas, com praticidade e confiança.',
  visao: 'Ser a principal plataforma de carnes da Baixada Santista e expandir para outras cidades.',
  valores: ['Qualidade', 'Confiança', 'Praticidade', 'Parceria com o comércio local'],
};

// Planos para o açougue. Referência: os dois planos do iFood citados no PDF; valores finais a definir pelo grupo.
export const PLANOS_PARCEIRO = [
  { id: 'basico', nome: 'Básico', comissao: 0.12, pagOnline: 0.032, mensalidade: 110, entrega: 'O próprio açougue entrega' },
  { id: 'entrega', nome: 'Entrega', comissao: 0.23, pagOnline: 0.032, mensalidade: 150, entrega: 'Entregadores CortaÊ' },
];
export const planoParceiro = (id) => PLANOS_PARCEIRO.find((p) => p.id === id) || PLANOS_PARCEIRO[1];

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
  ['Entrega CortaÊ (padrão próprio)', 'embalagem térmica lacrada e tempo máximo de entrega'],
];

// Etapas do cadastro do parceiro (blueprint 4.1).
export const ETAPAS_PARCEIRO = [
  { n: 1, nome: 'Conhecer e se inscrever', desc: 'Cadastro online com CNPJ e endereço' },
  { n: 2, nome: 'Enviar documentos', desc: 'Alvará, licença sanitária, origem da carne e conta bancária' },
  { n: 3, nome: 'Validação', desc: 'O CortaÊ confere CNPJ, licença e origem SIF/SISP/SIM' },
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

// Substituto de um corte esgotado: mesma categoria e mesmo açougue; senão o mesmo corte em outro açougue.
export function substituto(id, esgotados) {
  const p = produto(id);
  if (!p) return null;
  const livre = (x) => x.id !== id && !esgotados.has(x.id);
  return PRODUTOS.find((x) => livre(x) && x.acougue === p.acougue && x.cat === p.cat)
    || PRODUTOS.find((x) => livre(x) && x.nome === p.nome)
    || null;
}
