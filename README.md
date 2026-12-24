# Cardápio Nuv Dindins

Cardápio digital da Nuv Dindins Gourmet. O cliente escolhe os sabores, monta o pedido em 3 passos com a ajuda da Nuv e envia o resumo pelo WhatsApp, com Pix copia e cola no valor.

Site estático: os arquivos ficam em `public/`. O `index.html` é o cardápio inteiro e o `nuv.js` é a mascote (desenho e movimentos, sem biblioteca). O `cenas.js` são as animações grandes da página. O `clube.js` é o Clube da Nuv. O Cloudflare publica a cada envio para a `main`, usando o `wrangler.jsonc`.

## Onde mexer (começo do `<script>` no `index.html`)
- `WHATS`: número que recebe os pedidos.
- `SEMANA`: promoção de cada dia (0 = domingo).
- `BRINDE`: presente com data (ex.: leva 4, ganha 1 Chocotone). De `de` até `ate`, ele toma o lugar da promoção do dia e entra sozinho no pedido, no resumo e na mensagem do WhatsApp. Dindin de pacote conta, Vale-Dindin não. Se o sabor acabar antes, troque o `ate` pela data de ontem. `null` desliga.
- `KITS`: kits com data de início e fim.
- `FERIAS`: período com aviso de férias, sem pedidos.
- `CUPONS`: cupons de desconto (vazio esconde o campo).
- `ITENS`: sabores, descrição, preço e `foto` (ex.: `fotos/pudim.jpg`, arquivo em `public/fotos/`).
- `KIT_FOTOS`: fotos no cartão de cada kit.
- `VONTADES`: o "Escolhe pra mim". Cada vontade tem o nome, a fala da Nuv e os sabores na ordem em que ela sugere. O sabor da promoção do dia entra sozinho.
- `SITE`: endereço que vai no convite pros vizinhos.
- `PAINEL`: endereço do painel interno, para estoque e preço ao vivo.

Em cada sabor de `ITENS`, a Nuv usa:
- `calda`: cor da calda que cai nela quando o sabor entra no pedido.
- `fala`: o que ela diz quando prova.
- `faz`: a reação dela (nomes em `FAZ`).
- `curto`: nome menor, pra caber no balão.

## A Nuv
- Mexeu no `nuv.js`? Aumente o `?v=` na linha `<script src="nuv.js?v=1">`, porque ele fica em cache por 7 dias.
- Se o `nuv.js` não carregar, o cardápio funciona igual, só que sem ela.
- `og.png` (a imagem que aparece quando alguém manda o link no WhatsApp) e `icon-192.png` (o ícone da aba) têm a Nuv desenhada. Se ela mudar, troque os dois e aumente o `?v=` deles no `<head>`.
- Quem pede menos movimento no celular vê a Nuv parada e o pedido funciona do mesmo jeito.

## As cenas (`cenas.js`)
- Chegada voando, mergulho nas nuvens ("Ver os sabores"), cupom do dia que rasga, calda que escorre do sabor escolhido e das faixas coloridas, surpresa congelada ("Me surpreende") e a caixa térmica em "Ver pedido".
- Rasgar o cupom não muda o desconto: ele entra sozinho no pedido, como sempre. O canhoto só leva a pessoa até o sabor do dia.
- Mexeu no `cenas.js`? Aumente o `?v=` na linha `<script src="cenas.js?v=1">`.
- Quem pede menos movimento, ou não conseguiu baixar o arquivo, vê o cardápio parado, com tudo funcionando.

## O Clube da Nuv (`clube.js`)
Login, página do cliente (nuvens, prêmios, extrato, ajuda) e o prêmio dentro do pedido.
- **Liga e desliga no painel**, na aba Clube. Desligado, ou se o arquivo não carregar, o cardápio fica igual, só que sem o clube.
- O site não vê venda nem cadastro de ninguém. Ele pergunta ao banco pela conta de quem entrou (funções `club_*`, na migration `0013_club.sql` do painel), e quem conta as nuvens é o painel.
- As regras (`PREMIOS`, `REGRAS`, `ALBUM`) são as mesmas do painel, em `src/lib/club-rules.ts`. Mudou num lugar? Mude no outro e em `testes/clube.test.mjs`.
- O prêmio vai por fora: não conta pra promoção do dia, e precisa de 2 dindins pagos no mesmo pedido.
- Mexeu no `clube.js`? Aumente o `?v=` na linha `<script src="clube.js?v=1">`.
- Endereços: `?clube` abre a página, `?clube=CÓDIGO` é o link que o painel manda pra criar a senha, `?amigo=CÓDIGO` é o convite de um vizinho.
- Testes das regras, sem instalar nada: `node --test testes/*.mjs`.

## O que fica guardado no aparelho do cliente
- `nuv.pedido`: pedido em andamento, por 3 dias.
- `nuv.ultimo`: último pedido enviado, pro "Quero o de sempre" e pra reabrir o código Pix.
- `nuv.cliente`: nome, endereço e forma de pagamento.
- Do clube: `nuv.clube` (a chave da conta e o último resumo dela), `nuv.premio` (o prêmio escolhido, por 3 dias), `nuv.usou` (o prêmio que já foi num pedido e o painel ainda não registrou), `nuv.nuvens` (quantas nuvens a pessoa já viu), `nuv.amigo` (convite de vizinho, por 60 dias) e `nuv.clubeOn` (se o clube estava ligado na última visita). A senha não fica guardada.
- Só até fechar a aba: `nuv.chegou` (a Nuv já fez a entrada) e `nuv.cupom` (o cupom de hoje foi rasgado).

Num aparelho usado por várias pessoas (totem, balcão), isso precisa ser desligado.

## Eventos anônimos pro painel (`track`)
visita, adicionou, abriu_pedido, entrega, pagamento, enviou, reacao, choveu, trio, repetiu, retomou, convidou, veio_convite, cupom, degelou. Do clube: clube_abriu, clube_cadastro, clube_entrou, clube_premio, clube_convidou.

## Cloudflare
- Comando de build: vazio. Comando de deploy: `npx wrangler deploy`. Caminho: `/`.
- `_headers` faz o `index.html` sempre buscar a versão nova e guarda as fotos, o `nuv.js`, o `cenas.js` e o `clube.js` em cache por 7 dias.
- Endereço: https://nuv-cardapio.nuvdindins.workers.dev. Se mudar (domínio próprio), troque o `og:image` e o `SITE` no `public/index.html`.
