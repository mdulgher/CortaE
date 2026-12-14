// Configuração do CORTAÊ (demo do TCC).
// Para usar o Supabase (celular, açougue e TV vendo o mesmo pedido em aparelhos diferentes),
// preencha SUPABASE_URL e SUPABASE_KEY (a chave "publishable"/"anon", que é pública por natureza).
// Nunca coloque aqui a chave "service_role".
export const CONFIG = {
  SUPABASE_URL: 'https://ddxjcmyezcnrvsptyfhn.supabase.co',
  // Chave "publishable" (pública por natureza; as regras do banco é que decidem o que ela pode).
  SUPABASE_KEY: 'sb_publishable_4gvlaQkelWIfOcGdQL6MNg_YusrrfIx',
  ENTREGA_SEGUNDOS: 30,   // quanto tempo o motoboy leva no mapa
  ACEITE_SEGUNDOS: 60,    // prazo máximo para o açougue aceitar; depois disso a equipe CORTAÊ é alertada
  ENTREGA_MAX_MIN: 45,    // tempo máximo de entrega prometido ao cliente (padrão próprio do CORTAÊ)
  RELEASE: '0.5.7',
};

// ?fonte=local força o modo local (só funciona entre abas do mesmo navegador).
const forcada = new URLSearchParams(location.search).get('fonte');
export const DATA_SOURCE = forcada === 'local' ? 'local'
  : (CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY ? 'supabase' : 'local');
