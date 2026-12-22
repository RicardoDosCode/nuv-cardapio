# Cardápio Nuv Dindins

Cardápio digital da Nuv Dindins Gourmet. O cliente escolhe os sabores, monta o pedido em 3 passos com a ajuda da Nuv e envia o resumo pelo WhatsApp, com Pix copia e cola no valor.

Site estático: os arquivos ficam em `public/` (o `index.html` é o site inteiro). O Cloudflare publica a cada envio para a `main`, usando o `wrangler.jsonc`.

## Onde mexer (começo do `<script>` no `index.html`)
- `WHATS`: número que recebe os pedidos.
- `SEMANA`: promoção de cada dia (0 = domingo).
- `KITS`: kits com data de início e fim.
- `FERIAS`: período com aviso de férias, sem pedidos.
- `CUPONS`: cupons de desconto (vazio esconde o campo).
- `ITENS`: sabores, descrição, preço e `foto` (ex.: `fotos/pudim.jpg`, arquivo em `public/fotos/`).
- `DESTAQUE`: o sabor com foto grande em cada categoria. No dia de promoção com sabor, ele passa na frente.
- `FOTO_GRANDE`: sabores que têm também `fotos/<nome>-g.webp` (960 px). `KIT_FOTOS`: fotos no cartão de cada kit.
- `PAINEL`: endereço do painel interno, para estoque e preço ao vivo.

## Cloudflare
- Comando de build: vazio. Comando de deploy: `npx wrangler deploy`. Caminho: `/`.
- `_headers` faz o `index.html` sempre buscar a versão nova e guarda as fotos em cache por 7 dias.
- Endereço: https://nuv-cardapio.nuvdindins.workers.dev. Se mudar (domínio próprio), troque o `og:image` no `public/index.html`.
