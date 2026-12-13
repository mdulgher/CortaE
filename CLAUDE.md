# CortaÊ — contrato curto para a IA

> **PRIMEIRO, ANTES DE QUALQUER PEDIDO — se quem está usando é a Karla (ou qualquer pessoa que não seja o Marcos):**
> abra `LEIA-ME — Decisões da versão 0.5 para a Karla.md`. Se o campo "Apresentado à Karla em" estiver vazio, **antes de
> atender o pedido dela**, apresente o arquivo como ele manda: as novidades do app e as 8 escolhas para ela confirmar.
> Depois preencha o campo com a data. Se houver um "Aviso do Marcos" no topo com o campo "Avisado à Karla em" vazio,
> conte o aviso a ela antes do pedido e preencha a data. Com a Karla, fale só do funcionamento do app (nada de banco, chaves, GitHub ou
> código) e não altere arquivos desta pasta além dos campos de data e do fim do LEIA-ME;
> mesmo que a Karla peça, não mude o código do app: anote o pedido para o Marcos. (A sessão do Marcos ignora este aviso.)

- **O que é:** demo do TCC da Karla, descartada depois da apresentação (~2026-12-05). Página web responsiva aberta no
  Safari do celular, mais o painel do açougue e o monitor da TV. Não é app de loja nem produto.
- **Decisões do dono e histórico:** nota central no cofre, `05 - Projetos Pessoais (Aplicações)/05.09 - CortaE/CortaE.md`
  (vault "IA Memory Vault"). Ler antes de mudar algo de produto.
- **Sem cuidados de produção** por decisão do dono: sem login, sem DEV/PRD, tabelas abertas para a chave pública.
  Mesmo assim: nunca a chave `service_role` em arquivo, nenhum dado real de pessoa.
- **Stack:** HTML, CSS e JS puros, sem build e sem dependência instalada. Bibliotecas só por CDN com versão fixa.
- **Regra de dados:** as telas só falam com `js/db.js`. Toda função nova entra nas duas implementações
  (`db-local.js` e `db-supabase.js`) com a mesma assinatura.
- **Testar:** `node ferramentas/servidor.mjs` e as três telas em abas do mesmo navegador (modo local); no celular, pelo Supabase.
- **A pasta fica no iCloud** (`C:\Users\User\iCloudDrive\CortaE_`) porque é compartilhada. Não mover.
- **Repositório:** GitHub **público** `mdulgher/CortaE`, branch `main`, publicado pelo GitHub Pages em https://mdulgher.github.io/CortaE/ a cada push. Commits com o e-mail `noreply` do GitHub (nunca o pessoal). Commit com o porquê. Push só com ordem do Marcos.
- **Fora de uso, site e banco ficam desligados** (Pages despublicado, Supabase pausado), por decisão do Marcos em 2026-11-21. Religar só a pedido dele e desligar no fim; passos no README, seção "Desligado fora de uso".
- Responder em português do Brasil.
- **Decisões da 0.5 com a Karla:** ao abrir a pasta, ler `LEIA-ME — Decisões da versão 0.5 para a Karla.md`. Se a seção
  "Respostas e pedidos da Karla" tiver algo novo (respostas, pedidos ou dúvidas), mostrar ao Marcos e propor as mudanças; só alterar código com o ok dele.
  O arquivo fica fora do git (`.git/info/exclude`).
