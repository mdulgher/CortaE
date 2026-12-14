// Metas do painel gerencial (script 0.5, item 6). As faixas ficam só aqui, para o grupo ajustar sem mexer no resto.
// "bom": até onde é verde; "atencao": até onde é amarelo; passou disso, vermelho.
// maior: true quando mais é melhor (ex.: entregas no prazo); aí "bom" e "atencao" são os pisos.
// "meta" e "alerta": as mesmas faixas em frase do dia a dia, para quem não é da área (pedido da Karla, 0.5.7).
// O prazo de 45 min é o CONFIG.ENTREGA_MAX_MIN; se ele mudar, mude a frase de "prazo" também.
export const METAS = [
  { id: 'reclamacoes', nome: 'Reclamações', formula: 'pedidos com reclamação ÷ pedidos entregues', tipo: '%', bom: 2, atencao: 5,
    meta: 'Meta: no máximo 2 reclamações em cada 100 entregas', alerta: 'até 5 em 100: amarelo · mais que isso: vermelho' },
  { id: 'devolucoes', nome: 'Devoluções (estorno)', formula: 'pedidos estornados ÷ pedidos entregues', tipo: '%', bom: 1, atencao: 3,
    meta: 'Meta: no máximo 1 devolução do dinheiro em cada 100 entregas', alerta: 'até 3 em 100: amarelo · mais que isso: vermelho' },
  { id: 'tickets', nome: 'Tickets resolvidos em até 24 h', formula: 'tickets fechados em até 24 h ÷ tickets abertos', tipo: '%', bom: 90, atencao: 75, maior: true,
    meta: 'Meta: pelo menos 90 de cada 100 tickets (chamados de clientes) resolvidos em até 1 dia', alerta: 'de 75 a 89: amarelo · menos de 75: vermelho' },
  { id: 'prazo', nome: 'Entregas no prazo', formula: 'entregues dentro do tempo prometido ÷ pedidos entregues', tipo: '%', bom: 95, atencao: 90, maior: true,
    meta: 'Meta: pelo menos 95 de cada 100 entregas chegam em até 45 min', alerta: 'de 90 a 94: amarelo · menos de 90: vermelho' },
  { id: 'nota', nome: 'Nota média', formula: 'média das notas do açougue e da entrega (1 a 5)', tipo: 'nota', bom: 4.5, atencao: 4.0, maior: true,
    meta: 'Meta: nota 4,5 ou mais (os clientes dão de 1 a 5 estrelas)', alerta: 'de 4,0 a 4,4: amarelo · abaixo de 4,0: vermelho' },
];

// Cor do semáforo para um valor (null = sem dados).
export function corMeta(meta, valor) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return 'cinza';
  if (meta.maior) return valor >= meta.bom ? 'verde' : valor >= meta.atencao ? 'amarelo' : 'vermelho';
  return valor <= meta.bom ? 'verde' : valor <= meta.atencao ? 'amarelo' : 'vermelho';
}

export const PIN_GESTAO = '2026'; // entrada da demo; no produto real, login com perfil de gestor
// Versão 0.5.2: arquivo reenviado ao GitHub Pages (a publicação de 13/12, 18h31, saiu vazia).
