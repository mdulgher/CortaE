# CortaÊ — contrato curto para a IA

> **A dona do app é a Karla** (decisão do Marcos, 2026-12-13). Ela decide o que muda no app e aprova cada publicação.
> Quem está atendendo a Karla (o Claude Code dela, o agente "Assistente CORTAÊ da Karla" no OpenBot ou outra IA):
> 1. Abra `LEIA-ME — Decisões da versão 0.5 para a Karla.md`, se ele estiver na pasta. Se o campo "Apresentado à Karla em"
>    estiver vazio, apresente o arquivo antes do primeiro pedido dela. Se houver um "Aviso do Marcos" com o campo
>    "Avisado à Karla em" vazio, conte o aviso a ela antes do pedido e preencha a data.
> 2. Para cada pedido, confirme com ela o que entendeu, faça a mudança, teste no modo local, mostre o resultado e só faça o
>    commit e o push com o ok dela. Registre o pedido na seção "Respostas e pedidos da Karla" do LEIA-ME.
> 3. Fale com ela em linguagem simples, sobre o funcionamento do app; termo técnico, só com uma frase de explicação.
> 4. Valem todas as regras abaixo. Se uma verificação de segurança bloquear algo, ou se ela pedir para ligar ou desligar o
>    site e o banco (contas do Marcos), pare e diga a ela para falar com o Marcos.

- **O que é:** demo do TCC da Karla, apresentada em 17/12/2026 e descartada depois. Página web responsiva aberta no
  Safari do celular, mais o painel do açougue e o monitor da TV. Não é app de loja nem produto.
- **Decisões e histórico:** o LEIA-ME e os scripts da Karla na pasta. A sessão do Marcos também tem a nota central no
  cofre dele, `05 - Projetos Pessoais (Aplicações)/05.09 - CortaE/CortaE.md` (vault "IA Memory Vault").
- **Sem cuidados de produção** por decisão do Marcos: sem login, sem DEV/PRD, tabelas abertas para a chave pública.
  Mesmo assim: nunca a chave `service_role` em arquivo, nenhum dado real de pessoa.
- **Stack:** HTML, CSS e JS puros, sem build e sem dependência instalada. Bibliotecas só por CDN com versão fixa.
- **Regra de dados:** as telas só falam com `js/db.js`. Toda função nova entra nas duas implementações
  (`db-local.js` e `db-supabase.js`) com a mesma assinatura.
- **Testar:** `node ferramentas/servidor.mjs` e as três telas em abas do mesmo navegador (modo local); no celular, pelo Supabase.
- **A pasta fica no iCloud** (`C:\Users\User\iCloudDrive\CortaE_`) porque é compartilhada. Não mover.
- **Repositório:** GitHub **público** `mdulgher/CortaE`, branch `main`, publicado pelo GitHub Pages em https://mdulgher.github.io/CortaE/ a cada push. Commits com o e-mail `noreply` do GitHub (nunca o pessoal). Commit com o porquê. Push só com o ok da Karla (ou do Marcos). Depois de cada push, conferir no site que nenhum
  arquivo saiu vazio (já aconteceu em 13/12: o GitHub Pages serviu arquivos de tamanho zero); se sair, subir a versão e reenviar.
- **Fora de uso, site e banco ficam desligados** (Pages despublicado, Supabase pausado), por decisão do Marcos em 2026-11-21. Religar e desligar só pelo Marcos, que tem as contas; passos no README, seção "Desligado fora de uso".
- Responder em português do Brasil.
- **LEIA-ME da Karla:** `LEIA-ME — Decisões da versão 0.5 para a Karla.md` fica fora do git (`.git/info/exclude`), só na
  pasta do iCloud. Ele guarda as decisões e os pedidos dela.
