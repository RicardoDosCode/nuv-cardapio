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
- `ITENS`: sabores, descrição, preço, `foto` (ex.: `fotos/pudim.jpg`, arquivo em `public/fotos/`) e `recorte` (o dindin de foto recortado, usado no clube).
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
- Mexeu no `nuv.js`? Aumente o `?v=` na linha `<script src="nuv.js?v=2">`, porque ele fica em cache por 7 dias.
- Se o `nuv.js` não carregar, o cardápio funciona igual, só que sem ela.
- `og.png` (a imagem que aparece quando alguém manda o link no WhatsApp) e `icon-192.png` (o ícone da aba) têm a Nuv desenhada. Se ela mudar, troque os dois e aumente o `?v=` deles no `<head>`.
- Quem pede menos movimento no celular vê a Nuv parada e o pedido funciona do mesmo jeito.

## As cenas (`cenas.js`)
- Chegada voando, mergulho nas nuvens ("Ver os sabores"), cupom do dia que rasga, calda que escorre do sabor escolhido e das faixas coloridas, surpresa congelada ("Me surpreende") e a caixa térmica em "Ver pedido".
- Rasgar o cupom não muda o desconto: ele entra sozinho no pedido, como sempre. O canhoto só leva a pessoa até o sabor do dia.
- Mexeu no `cenas.js`? Aumente o `?v=` na linha `<script src="cenas.js?v=1">`.
- Quem pede menos movimento, ou não conseguiu baixar o arquivo, vê o cardápio parado, com tudo funcionando.

## O Clube da Nuv (`clube.js`)
Conta do cliente, página dele (nuvens, prêmios, extrato e regras) e o prêmio dentro do pedido.
- **É opcional.** Quem só quer pedir pede sem conta, pelo mesmo caminho e com a mesma mensagem no WhatsApp. A nuvenzinha do topo, a faixa e o pedido só convidam.
- **Liga e desliga no painel**, na aba Clube. Desligado, ou se o arquivo não carregar, o cardápio fica igual, só que sem o clube.
- **A conta é do próprio cliente**: nome, WhatsApp, e-mail e senha. O WhatsApp e o e-mail não se repetem, e quem confere isso é o banco.
- **O site não dá nuvem.** Com o clube ligado, todo pedido mandado também cai na tela Pedidos do painel (`club_order`, com o que a função `ficha` monta). A nuvem só entra quando a Nuv aprova a venda lá. Sem sinal, o pedido espera no aparelho e vai depois.
- Nada é retroativo: conta a partir do dia em que a pessoa cria a conta. Só o pedido que acabou de sair do mesmo aparelho (até 24 horas) entra junto.
- O site não vê venda nem cadastro de ninguém. Ele pergunta ao banco pela conta de quem entrou (funções `club_*`, na migration `0013_club.sql` do painel).
- As regras (`PREMIOS`, `REGRAS`, `ALBUM`) são as mesmas do painel, em `src/lib/club-rules.ts`. Mudou num lugar? Mude no outro e em `testes/clube.test.mjs`. Os textos que o cliente lê ficam logo abaixo delas (`PASSOS`, `DA`, `NAO_DA`, `RESUMO`, `REGULAMENTO`, `PERGUNTAS`).
- O prêmio vai por fora: não conta pra promoção do dia, e precisa dos dindins pagos que cada um pede (2, 2, 3 e 4).
- **Dindin de verdade, não desenho.** Os prêmios (`ARTE`), a faixa, a escolha do sabor, o álbum e a mão da Nuv usam a foto recortada do campo `recorte`, em `public/dindins/<id>.webp`: 240 x 480, fundo transparente, contorno creme e linha marinho, até 25 KB. Sabor sem `recorte` aparece desenhado. As `mao-*.webp` são as mãos que brindam na abertura e no convite de vizinho.
- Trocou uma dessas fotos? Dê outro nome ao arquivo, porque a antiga fica em cache por 7 dias.
- Os dindins entram pulando uma vez, quando aparecem na tela (`entrada`). Redesenhar não repete, e quem pede menos movimento no celular vê tudo parado.
- Mexeu no `clube.js`? Aumente o `?v=` na linha `<script src="clube.js?v=4">`.
- Endereços: `?clube` abre a página, `?senha=CÓDIGO` é o link que o painel manda pra criar outra senha, `?amigo=CÓDIGO` é o convite de um vizinho.
- O recado "Mandar no grupo do prédio", da tela final, leva o convite de quem é do clube (`clube.convite`). Quem não é continua mandando só o cardápio.
- Testes das regras, sem instalar nada: `node --test testes/*.mjs`.

## O que fica guardado no aparelho do cliente
- `nuv.pedido`: pedido em andamento, por 3 dias.
- `nuv.ultimo`: último pedido enviado, pro "Quero o de sempre" e pra reabrir o código Pix.
- `nuv.cliente`: nome, endereço e forma de pagamento.
- Do clube: `nuv.clube` (a chave da conta e o último resumo dela), `nuv.premio` (o prêmio escolhido, por 3 dias), `nuv.fila` (pedidos que ainda não chegaram no painel, por 2 dias), `nuv.meuPedido` (o último pedido mandado, pra ele entrar na conta criada logo depois), `nuv.nuvens` (quantas nuvens a pessoa já viu), `nuv.amigo` (convite de vizinho, por 60 dias), `nuv.chamou` (quando o balão lembrou do convite de vizinho, que descansa 14 dias), `nuv.semOi` (fechou o convite do topo, que descansa 30 dias) e `nuv.clubeOn` (se o clube estava ligado na última visita). A senha não fica guardada.
- Só até fechar a aba: `nuv.chegou` (a Nuv já fez a entrada), `nuv.cupom` (o cupom de hoje foi rasgado) e `nuv.oi` (o último recado do clube nesta visita).

Num aparelho usado por várias pessoas (totem, balcão), isso precisa ser desligado.

## Eventos anônimos pro painel (`track`)
visita, adicionou, abriu_pedido, entrega, pagamento, enviou, reacao, choveu, trio, repetiu, retomou, convidou, veio_convite, cupom, degelou. Do clube: clube_abriu, clube_cadastro, clube_entrou, clube_premio, clube_convidou.

## Cloudflare
- Comando de build: vazio. Comando de deploy: `npx wrangler deploy`. Caminho: `/`.
- `_headers` faz o `index.html` sempre buscar a versão nova e guarda as fotos (`fotos/` e `dindins/`), o `nuv.js`, o `cenas.js` e o `clube.js` em cache por 7 dias.
- Endereço: https://nuv-cardapio.nuvdindins.workers.dev. Se mudar (domínio próprio), troque o `og:image` e o `SITE` no `public/index.html`.
