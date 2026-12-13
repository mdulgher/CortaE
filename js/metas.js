// Metas do painel gerencial (script 0.5, item 6). As faixas ficam só aqui, para o grupo ajustar sem mexer no resto.
// "bom": até onde é verde; "atencao": até onde é amarelo; passou disso, vermelho.
// maior: true quando mais é melhor (ex.: entregas no prazo); aí "bom" e "atencao" são os pisos.
export const METAS = [
  { id: 'reclamacoes', nome: 'Reclamações', formula: 'pedidos com reclamação ÷ pedidos entregues', tipo: '%', bom: 2, atencao: 5 },
  { id: 'devolucoes', nome: 'Devoluções (estorno)', formula: 'pedidos estornados ÷ pedidos entregues', tipo: '%', bom: 1, atencao: 3 },
  { id: 'tickets', nome: 'Tickets resolvidos em até 24 h', formula: 'tickets fechados em até 24 h ÷ tickets abertos', tipo: '%', bom: 90, atencao: 75, maior: true },
  { id: 'prazo', nome: 'Entregas no prazo', formula: 'entregues dentro do tempo prometido ÷ pedidos entregues', tipo: '%', bom: 95, atencao: 90, maior: true },
  { id: 'nota', nome: 'Nota média', formula: 'média das notas do açougue e da entrega (1 a 5)', tipo: 'nota', bom: 4.5, atencao: 4.0, maior: true },
];

// Cor do semáforo para um valor (null = sem dados).
export function corMeta(meta, valor) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 'cinza';
  if (meta.maior) return valor >= meta.bom ? 'verde' : valor >= meta.atencao ? 'amarelo' : 'vermelho';
  return valor <= meta.bom ? 'verde' : valor <= meta.atencao ? 'amarelo' : 'vermelho';
}

export const PIN_GESTAO = '2026'; // entrada da demo; no produto real, login com perfil de gestor
// Versão 0.5.2: arquivo reenviado ao GitHub Pages (a publicação de 13/12, 18h31, saiu vazia).
