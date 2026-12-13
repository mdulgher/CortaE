// Histórico de exemplo do painel gerencial (script 0.5, item 6): 30 dias de pedidos fictícios, para o semáforo
// ter o que mostrar no pitch. Feito de propósito com a maioria dos indicadores no verde e um no amarelo
// (entregas no prazo, ~92%). Sempre igual: não usa sorteio, usa padrões fixos pelo número do pedido.
// Fica guardado à parte (db.gravarHistorico), sem aparecer no app do cliente, no painel do açougue nem na TV.
import { ACOUGUES, MOTOBOYS_EXEMPLO, KITS, CORTES, FRETE, embalagem } from './catalogo.js?v=0.5.2';
import { MOTIVOS } from './regras.js?v=0.5.2';
import { agora } from './relogio.js?v=0.5.2';

const NOMES = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Elisa', 'Fábio', 'Gabi', 'Heitor', 'Iara', 'João', 'Larissa', 'Marcelo', 'Nina', 'Otávio', 'Paula', 'Renato', 'Sofia', 'Tiago', 'Vera', 'Yuri'];
const MOTIVOS_LISTA = Object.values(MOTIVOS);

export function gerarHistorico() {
  const lista = [];
  const hoje = new Date(agora());
  hoje.setHours(0, 0, 0, 0);
  let i = 0;
  for (let d = 30; d >= 1; d--) {
    const porDia = 6 + ((d * 7) % 5); // 6 a 10 pedidos por dia
    for (let k = 0; k < porDia; k++, i++) {
      const a = ACOUGUES[(i * 5 + d) % ACOUGUES.length];
      const m = MOTOBOYS_EXEMPLO[(i + d) % MOTOBOYS_EXEMPLO.length];
      const criado = new Date(hoje.getTime() - d * 86400000 + (10 + ((i * 37) % 11)) * 3600000 + ((i * 13) % 60) * 60000);
      const atrasado = i % 13 === 5;                       // ~7,7% fora do prazo -> amarelo
      const minutos = atrasado ? 48 + (i % 9) : 22 + ((i * 7) % 21);
      const entregue = new Date(criado.getTime() + minutos * 60000);
      // Itens: um kit em metade dos pedidos; nos outros, dois cortes avulsos de 1 kg.
      const itens = i % 2
        ? [(() => { const kt = KITS[i % KITS.length]; return { produto_id: `${a.id}-${kt.b}`, nome: kt.nome, qtd: 1, preco: kt.preco, kg: kt.kg, cat: 'kits' }; })()]
        : [CORTES[i % CORTES.length], CORTES[(i * 3 + 1) % CORTES.length]].map((c) => ({ produto_id: `${a.id}-${c.b}-1000`, nome: c.nome, qtd: 1, preco: c.kg, kg: 1, cat: c.cat }));
      const subtotal = Math.round(itens.reduce((s, x) => s + x.preco * x.qtd, 0) * 100) / 100;
      const emb = embalagem(itens.reduce((s, x) => s + x.kg * x.qtd, 0));
      const extras = { motoboy: { id: m.id, nome: m.nome, moto: m.moto, placa: m.placa }, embalagem: emb, exemplo: true };
      const em = (h) => new Date(entregue.getTime() + h * 3600000).toISOString();
      // Avaliações em 4 de cada 5 pedidos, quase todas 4 e 5 estrelas.
      if (i % 5) extras.avaliacao = { acougue: [5, 5, 4, 5, 5, 4, 5, 5, 5, 4][i % 10], entrega: [5, 4, 5, 5, 4, 5, 5, 5, 4, 5][(i + 3) % 10], comentario: '', em: em(1) };
      const tickets = [];
      // Reclamações: 4 no mês (~1,7%, verde); duas viram estorno (~0,8%, verde).
      if ([17, 71, 133, 199].includes(i)) {
        const motivo = MOTIVOS_LISTA[[2, 0, 2, 3][[17, 71, 133, 199].indexOf(i)]];
        extras.reclamacao = { motivo, em: em(0.5) };
        tickets.push({ id: `H${i}-1`, origem: 'reclamacao', motivo, aberto_em: em(0.5), fechado_em: em(3), como: [71, 199].includes(i) ? 'estorno aprovado' : 'resposta da equipe' });
        if ([71, 199].includes(i)) extras.estorno = { valor: Math.round((subtotal + FRETE + emb.cliente) * 100) / 100, motivo, em: em(3) };
      }
      // "Falar com uma pessoa": ~9 no mês; um deles só foi respondido depois de 24 h (tickets em ~92%, verde).
      if (i % 27 === 3) tickets.push({ id: `H${i}-2`, origem: 'chat', motivo: 'Pediu para falar com uma pessoa', aberto_em: em(0.2), fechado_em: em(i === 84 ? 30 : 1.5), como: 'resposta da equipe' });
      if (tickets.length) extras.tickets = tickets;
      lista.push({
        id: `hist-${i}`, numero: i + 1, criado_em: criado.toISOString(), cliente_id: `hist-cli-${i % 40}`,
        cliente_nome: `${NOMES[i % NOMES.length]} (exemplo)`, endereco: 'Santos - SP', acougue_id: a.id, itens,
        subtotal, taxa: FRETE, total: Math.round((subtotal + FRETE + emb.cliente) * 100) / 100,
        pagamento: ['pix', 'cartao', 'vale'][i % 3], status: 'entregue',
        historico: [{ status: 'recebido', em: criado.toISOString() }, { status: 'entregue', em: entregue.toISOString() }],
        saiu_em: new Date(entregue.getTime() - 12 * 60000).toISOString(), entregue_em: entregue.toISOString(), extras,
      });
    }
  }
  return lista;
}
