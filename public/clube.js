/* Clube da Nuv: as regras, o cadastro e a página do clube, sem biblioteca.
   O index.html chama criaClube(...) e usa os ganchos que ela devolve. Se este arquivo não carregar, ou se o clube
   estiver desligado no painel, o cardápio funciona igual, só que sem o clube. Com ele ligado, a conta é opcional:
   quem só quer pedir pede sem conta, pelo mesmo caminho.
   O site não vê venda nem cadastro de ninguém: ele só pergunta ao banco pela conta de quem entrou (funções club_*).
   Ele também não dá nuvem: anota o pedido, e a nuvem só entra quando a Nuv aprova a venda no painel.
   As regras são as mesmas do painel (src/lib/club-rules.ts). Mudou lá? Mude aqui e em testes/clube.test.mjs.
   Mudou este arquivo? Aumente o número do v= em clube.js?v=2, no index.html (o navegador guarda a cópia por 7 dias). */
(raiz=>{
'use strict';
/* ---------- regras ---------- */
const PREMIOS=[   // junto: dindins pagos que o pedido precisa ter. No preço médio, eles cobrem os ingredientes do prêmio
  {id:'por3',nuvens:5,dindins:1,paga:3,junto:2,nome:'1 dindin por R$ 3'},
  {id:'um',nuvens:9,dindins:1,paga:0,junto:2,nome:'1 dindin grátis'},
  {id:'dois',nuvens:16,dindins:2,paga:0,junto:3,nome:'2 dindins grátis'},
  {id:'tres',nuvens:24,dindins:3,paga:0,junto:4,nome:'3 dindins grátis'}
];
const REGRAS={
  presente:3,      // nuvens na primeira compra depois de criar a conta
  grande:4,        // pedido com este tanto de dindins pagos ganha a extra
  extra:1,
  convite:3,       // pra cada um, quando o vizinho faz a primeira compra
  aniversario:5,   // com a primeira compra do mês
  album:5,         // por provar todos os sabores do álbum
  teto:7,          // o prêmio cobre o sabor até este preço
  dias:90,         // validade, contada da última compra
  horas:24         // tempo pra criar a conta e o pedido que acabou de sair já contar
};
/** Os 8 sabores da casa, pelos ids de ITENS. */
const ALBUM=['pudim','ninho-nutella','ninho-geleia','morango-nutella','ninho-oreo','ovomaltine','maracuja','morango'];
const PRIMEIRO='pudim';   // o sabor que aparece na frente na hora de escolher o prêmio
const soma=l=>l.reduce((a,x)=>a+(x.n??x),0);

/** Nuvens que um pedido dá, com os presentes que entram junto dele. */
const valeDoPedido=(pagos,presentes=0)=>pagos>0?pagos+(pagos>=REGRAS.grande?REGRAS.extra:0)+presentes:0;
/** Quanto a pessoa paga por um dindin deste preço dentro do prêmio. */
const pagaNoPremio=(p,preco)=>preco-Math.max(0,Math.min(preco,REGRAS.teto)-p.paga);
/** O maior prêmio que já dá, o próximo e quantas nuvens faltam pra ele. */
function situacao(nuvens){const proximo=PREMIOS.find(p=>p.nuvens>nuvens);
  return{premio:PREMIOS.findLast(p=>p.nuvens<=nuvens),proximo,faltam:proximo?proximo.nuvens-nuvens:0}}
/** A cartela da página: um lugar pra cada nuvem do próximo prêmio. Primeiro as que já entraram, depois as que esperam a Nuv e as de presente. */
function cartela(nuvens,vem=0,presente=0){const lugares=(situacao(nuvens).proximo||PREMIOS.at(-1)).nuvens,cheias=Math.min(nuvens,lugares);
  vem=Math.min(vem,lugares-cheias);presente=Math.min(presente,lugares-cheias-vem);return{lugares,cheias,vem,presente,sobra:nuvens-cheias}}
/** Sabores que dá pra levar no prêmio hoje: Pudim na frente, e quem passa do teto no fim. */
const saboresDoPremio=menu=>{const ordem=f=>(f.preco<=REGRAS.teto?0:2)+(f.id===PRIMEIRO?0:1);return menu.filter(f=>f.disp).sort((a,b)=>ordem(a)-ordem(b))};
/** Levando n dindins de cada vez, em qual pedido a pessoa chega nesse tanto de nuvens. */
function pedidosAte(n,nuvens){let t=0,k=0;while(t<nuvens)t+=valeDoPedido(n,k++?0:REGRAS.presente);return k}

/** Presentes que entram com a próxima compra: [{t,n}]. O painel manda os de quem já comprou; conta nova tem o da primeira compra. */
const presentesDe=conta=>conta.card?conta.card.bonus||[]:[{t:'Presente da primeira compra',n:REGRAS.presente},...(conta.convidado?[{t:'Convite de vizinho',n:REGRAS.convite}]:[])];
/** A conta de quem está vendo. fila: pedidos deste aparelho que ainda não chegaram no banco.
    nuvens: as que já entraram. livre: as que dá pra usar agora, sem as do prêmio que já foi num pedido.
    esperando: pedidos que a Nuv ainda vai confirmar, ou que confirmou e o saldo não contou, e quanto vale cada um. */
function andamento(conta,fila=[]){
  const lista=[...conta.pedidos,...fila.filter(x=>!conta.pedidos.some(p=>p.codigo===x.codigo))].sort((a,b)=>Date.parse(a.em)-Date.parse(b.em));
  let presentes=presentesDe(conta);   // vão todos com o primeiro pedido que tiver dindin pago
  const esperando=lista.filter(p=>p.status!=='nao').map(p=>{const vale=valeDoPedido(p.pagos,soma(presentes));if(vale)presentes=[];return{...p,vale}});
  const nuvens=conta.card?.nuvens||0,reservado=soma(esperando.map(p=>p.premio||0));
  return{nuvens,reservado,livre:Math.max(0,nuvens-reservado),esperando,vem:soma(esperando.map(p=>p.vale)),presentes,recusados:lista.filter(p=>p.status==='nao')}}
/** Com 1 ou 2 dindins a mais neste pedido, a pessoa chega num prêmio maior? {mais, premio, chega} ou null. */
function empurra(pagos,saldo,presentes=0){if(!pagos)return null;const chega=n=>saldo+valeDoPedido(n,presentes),agora=situacao(chega(pagos)).premio?.nuvens||0;
  for(const mais of[1,2]){const n=chega(pagos+mais),premio=situacao(n).premio;if((premio?.nuvens||0)>agora)return{mais,premio,chega:n}}return null}
/** Quantos dindins levar no próximo pedido pra chegar no próximo prêmio. 0: já está no maior. */
function levando(saldo,presentes=0){const{proximo}=situacao(saldo);let n=proximo?1:0;while(n&&saldo+valeDoPedido(n,presentes)<proximo.nuvens)n++;return n}
/** O mesmo pedido mandado de novo em até 2 horas é um pedido só: usa a mesma chave. Vazio: é outro pedido. */
const mesmaChave=(antes,o,agora=Date.now())=>antes&&antes.sig===o.sig&&agora-antes.t<2*3600e3&&(!antes.dono||antes.dono===o.dono)?antes.key:'';

/** Só os 11 números de um celular, ou vazio se não for um. Celular escrito do jeito antigo ganha o 9 da frente.
    Se já começa com 9 e tem só 8 números, faltou um: melhor perguntar do que adivinhar. */
function fone(texto){let n=String(texto).replace(/\D/g,'');if(n.length>11&&n.startsWith('55'))n=n.slice(2);
  if(/^\d\d[6-8]\d{7}$/.test(n))n=n.slice(0,2)+'9'+n.slice(2);return/^[1-9]\d9\d{8}$/.test(n)?n:''}
function mascara(texto){let n=String(texto).replace(/\D/g,'');if(n.length>11&&n.startsWith('55'))n=n.slice(2);n=n.slice(0,11);
  return n.length<3?n&&'('+n:`(${n.slice(0,2)}) ${n.slice(2,7)}${n.length>7?'-'+n.slice(7):''}`}
const email=texto=>{const m=String(texto).trim().toLowerCase();return/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(m)&&m.length<=120?m:''};
/** Quem está entrando: o WhatsApp ou o e-mail, ou vazio. */
const usuario=texto=>fone(texto)||email(texto);
const FRACAS=['senha123','mudar123','abc123','abcdef','qwerty','123123','112233','102030','dindin','dindins','nuvdindins'];
/** Vazio se a senha serve; senão, o mesmo código de erro do banco. */
function erroSenha(senha,tel='',mail=''){if(senha.length<6||new TextEncoder().encode(senha).length>72)return'senha';const m=email(mail);
  return/^(.)\1+$/.test(senha)||['01234567890','09876543210',fone(tel)].some(x=>x.includes(senha))||[m,m.split('@')[0],...FRACAS].includes(senha.toLowerCase())?'senha_fraca':''}
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
/** Dia e mês viram MM-DD, ou vazio se esse dia não existe. */
function aniversario(dia,mes){const d=+dia,m=+mes;if(!(d>0&&m>0&&m<=12)||d>new Date(2024,m,0).getDate())return'';return`${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
const dataCurta=ymd=>{const[m,d]=ymd.slice(-5).split('-');return`${+d}/${+m}`};
const dataLonga=ymd=>{const[m,d]=ymd.slice(-5).split('-');return`${+d} de ${MESES[m-1]}`};

const ERROS={
  desligado:'O clube está fechado agora. Chame a gente no WhatsApp.',
  nome:'Escreva seu nome.',
  whatsapp:'Confira o número: o DDD e mais 9 números.',
  email:'Confira o e-mail. Ex.: ana@gmail.com.',
  aniversario:'Esse dia não existe. Confira o dia e o mês.',
  idade:'Pra entrar no clube, precisa ter 18 anos e aceitar as regras.',
  senha:'A senha precisa de 6 letras ou números, no mínimo.',
  senha_fraca:'Essa é fácil de adivinhar. Fuja de números em sequência e de pedaço do seu WhatsApp ou e-mail.',
  muitos:'Muita gente entrando ao mesmo tempo. Tente de novo daqui a pouco.',
  convite:'Esse código de convite não existe. Confira ou deixe em branco.',
  ja_tem:'Esse WhatsApp já tem conta, e é uma por pessoa.',
  email_tem:'Esse e-mail já tem conta, e é uma por pessoa.',
  usuario:'Escreva o WhatsApp com o DDD ou o e-mail da conta.',
  nao_confere:'O WhatsApp, o e-mail ou a senha não confere.',
  link:'Esse link já foi usado ou venceu.',
  sessao:'Entre de novo pra ver suas nuvens.',
  enquete:'Essa votação já fechou.'
};
/** O que dizer quando o banco recusa (r.erro) ou não responde (null). */
function fraseDoErro(r){if(!r)return'Sem internet agora. Confira o sinal e tente de novo.';
  if(r.erro==='travado'){const m=Math.max(1,Math.ceil(r.minutos||15)),h=Math.round(m/60);return`Muitas tentativas. Espere ${m<90?`${m} minuto${m>1?'s':''}`:`${h} horas`} ou peça um link novo no WhatsApp.`}
  return ERROS[r.erro]||'Não deu certo. Tente de novo ou chame a gente no WhatsApp.'}

/** Convite pro vizinho. Só leva o código: nada de nome, telefone ou endereço. */
const linkDoConvite=(codigo,site,quem='vizinho')=>`${site}?amigo=${encodeURIComponent(codigo)}&de=${quem}`;
const textoDoConvite=(codigo,site)=>`Entra comigo no Clube da Nuv? É de graça: cada dindin vale 1 nuvem, e nuvem vira dindin por R$ 3 ou grátis. Pelo meu convite, a sua primeira compra vem com ${REGRAS.presente+REGRAS.convite} nuvens de presente, e eu ganho ${REGRAS.convite}: ${linkDoConvite(codigo,site)}`;

const reais=v=>'R$ '+v.toFixed(2).replace('.',',');
const juntos=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
/** "1 Pudim e 2 Morango" */
const quais=sabores=>juntos([...new Set(sabores.map(f=>f.nome))].map(n=>`${sabores.filter(f=>f.nome===n).length} ${n}`));
const contaDoPremio=(p,sabores)=>Math.round(sabores.reduce((a,f)=>a+pagaNoPremio(p,f.preco),0)*100)/100;
/** A linha do prêmio na mensagem do WhatsApp. */
function linhasDoPremio(p,sabores){const paga=contaDoPremio(p,sabores);return`☁️ Prêmio do Clube da Nuv (${p.nuvens} nuvens): ${quais(sabores)}, ${paga?'por '+reais(paga):'grátis'}`}

/* ---------- textos ---------- */
const PASSOS=[
  ['Crie sua conta','Nome, WhatsApp, e-mail e uma senha. É de graça.'],
  ['Peça como sempre','Pelo cardápio, e o pedido vai pro WhatsApp da Nuv.'],
  ['A Nuv confirma a compra','É aí que as nuvens entram na sua conta, em até 1 dia.'],
  ['Troque por dindin','No próximo pedido, escolha o prêmio e ele vai junto.']
];
const DA=[
  [1,'Cada dindin que você paga',''],
  [REGRAS.presente,'Na primeira compra','Presente de boas-vindas, depois de criar a conta.'],
  [REGRAS.extra,`No pedido com ${REGRAS.grande} ou mais`,'Uma nuvem extra, toda vez.'],
  [REGRAS.convite,'Quando você chama um vizinho',`${REGRAS.convite} pra você e ${REGRAS.convite} pra ele, na primeira compra dele.`],
  [REGRAS.aniversario,'No mês do seu aniversário','Entram com a primeira compra do mês.'],
  [REGRAS.album,`Provando os ${ALBUM.length} sabores`,'Completou o Álbum da Nuv, ganhou.']
];
const NAO_DA=['Pedido que não virou compra','Compra de antes de você criar a conta','Dindin de presente ou de prêmio','Fiado, até ser pago'];
const REGULAMENTO=[
  ['Quem participa','Qualquer pessoa com 18 anos ou mais. É de graça, e ninguém precisa de conta pra comprar. Cada pessoa tem uma conta só, com o próprio WhatsApp e o próprio e-mail.'],
  ['A partir de quando conta',`Do dia em que você cria a conta. Compra de antes não entra. Só o pedido que você acabou de mandar entra: crie a conta no mesmo aparelho em até ${REGRAS.horas} horas.`],
  ['Como ganhar nuvens',`Cada dindin pago vale 1. A primeira compra dá mais ${REGRAS.presente} de presente. Pedido com ${REGRAS.grande} dindins pagos ou mais dá mais ${REGRAS.extra}. Provar os ${ALBUM.length} sabores da casa dá ${REGRAS.album}, uma vez só.`],
  ['O que não dá nuvem','Pedido que não virou compra, dindin de presente ou de prêmio, e fiado enquanto não for pago.'],
  ['Quando elas entram','Depois que a Nuv confirma a compra, em até 1 dia. Valem a partir do próximo pedido.'],
  ['Prêmios',PREMIOS.map(p=>`${p.nuvens} nuvens: ${p.nome}, junto de ${p.junto} pagos.`).join(' ')],
  ['Como usar',`Um prêmio por pedido. Vale qualquer sabor do dia de até R$ ${REGRAS.teto}. Pra um sabor mais caro, é só pagar a diferença.`],
  ['Validade',`As nuvens valem por ${REGRAS.dias} dias depois da última compra, e cada compra renova todas.`],
  ['Convite',`Quando o vizinho que você chamou faz a primeira compra, cada um ganha ${REGRAS.convite} nuvens. Ele precisa morar em outro apartamento e nunca ter comprado na Nuv. O seu código aparece depois da sua primeira compra.`],
  ['Aniversário',`São ${REGRAS.aniversario} nuvens com a primeira compra do mês, uma vez por ano. Vale pra quem criou a conta e contou a data antes de o mês começar. A data não muda depois de salva.`],
  ['Prêmio não vira dinheiro','E não passa pra outra conta. Se o pedido não virar compra, as nuvens do prêmio voltam.'],
  ['Mudanças','Se uma regra mudar ou o clube acabar, a Nuv avisa 30 dias antes no cardápio. Até lá, dá pra usar as nuvens que você já tem.'],
  ['Sair e voltar','Quem sai perde as nuvens. Se voltar, começa do zero, e os presentes da primeira compra e do álbum não repetem. O de aniversário só entra um ano depois da volta.'],
  ['Conta repetida ou pedido inventado','Perde as nuvens, depois de uma conversa.'],
  ['Seus dados','A Nuv guarda nome, WhatsApp, e-mail, endereço de entrega, pedidos e, se você quiser dizer, o aniversário. Serve pra contar as nuvens, entregar e avisar dos prêmios. Ninguém mais recebe esses dados, e a senha nem a gente vê. Pra ver ou corrigir, fale no WhatsApp. Pra apagar, toque em “Sair do clube”.']
];
const RESUMO=[
  ['1 dindin pago vale 1 nuvem',`Na primeira compra, mais ${REGRAS.presente} de presente. Levando ${REGRAS.grande} ou mais, uma extra.`],
  ['A nuvem entra quando a gente confirma a compra','Leva até 1 dia. Pedido que não virou compra não conta.'],
  ['Com 5, 9, 16 ou 24, você troca','É um prêmio por pedido, e ele vai junto dos dindins que você paga.'],
  [`As nuvens valem ${REGRAS.dias} dias`,'Contam da última compra, e cada compra renova todas.'],
  ['É uma conta por pessoa','Com o seu WhatsApp e o seu e-mail.']
];
const PERGUNTAS=[
  ['Preciso de conta pra pedir?','Não. Dá pra pedir sem conta, como sempre. Ela só serve pra juntar nuvens.'],
  ['Já fiz o pedido. Quando as nuvens entram?','Quando a Nuv confirmar que ele virou compra, em até 1 dia. Até lá, ele aparece aqui como esperando.'],
  ['Comprei sem usar o site. Conta?','Conta. Vale pedido pelo WhatsApp e compra na barraca também. É só dizer que você é do clube.'],
  ['Comprei antes de criar a conta. Conta?','Não. O clube começou agora, e todo mundo sai do zero. Só o pedido que você acabou de mandar por este aparelho entra.'],
  ['Como uso um prêmio?','Toque em Usar, escolha o sabor e ponha junto os dindins que o prêmio pede. Ele vai escrito no pedido do WhatsApp.'],
  ['As nuvens vencem?',`Só se você passar ${REGRAS.dias} dias sem comprar. Cada compra renova todas.`],
  ['Posso ter duas contas?','Não. É uma por pessoa: o mesmo WhatsApp ou o mesmo e-mail não entra duas vezes.']
];

/** Os dindins de foto no cartão de cada prêmio, e a cor do fundo. Só entra sabor que o prêmio cobre inteiro. */
const ARTE={por3:{sabores:['pudim'],cor:'lilac'},um:{sabores:['ninho-geleia'],cor:'gold'},dois:{sabores:['maracuja','ovomaltine'],cor:'purple'},tres:{sabores:['ninho-nutella','morango','ninho-oreo'],cor:'sky'}};

raiz.CLUBE={PREMIOS,REGRAS,ALBUM,ARTE,REGULAMENTO,valeDoPedido,pagaNoPremio,contaDoPremio,situacao,cartela,saboresDoPremio,pedidosAte,andamento,empurra,levando,mesmaChave,fone,mascara,email,usuario,erroSenha,aniversario,dataCurta,dataLonga,fraseDoErro,linkDoConvite,textoDoConvite,linhasDoPremio,quais};

/* ---------- desenho ---------- */
if(typeof document==='undefined')return;
const CORPO=raiz.NUV?.CORPO||'M185 385a72 72 0 0 1-6-142a96 96 0 0 1 172-62a84 84 0 0 1 104 78a66 66 0 0 1-14 126z';
// a nuvenzinha que conta: a mesma silhueta da Nuv, pequena. O corpo muda de cor com o que ela é; o rosto é sempre o mesmo.
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<path id="nvzC" d="${CORPO}"/>
<g id="nvzR"><g fill="#FBB0A6"><ellipse cx="232" cy="300" rx="21" ry="14"/><ellipse cx="394" cy="300" rx="21" ry="14"/></g><g fill="#282655"><circle cx="268" cy="262" r="16"/><circle cx="358" cy="262" r="16"/></g><path d="M288 292q25 26 50 0" fill="none" stroke="#282655" stroke-width="13" stroke-linecap="round"/></g>
<g id="nvzB" fill="none" stroke-linecap="round"><path d="M440 306Q492 292 508 236" stroke="#282655" stroke-width="58"/><path d="M440 306Q492 292 508 236" stroke="#FFFDF8" stroke-width="20"/><path d="M512 228a40 40 0 0 1-22-68l-8-34a15 15 0 0 1 29-7l7 27 6-34a15 15 0 0 1 30 5l-4 36 17-22a15 15 0 0 1 25 17l-25 40a40 40 0 0 1-55 40z" fill="#FFFDF8" stroke="#282655" stroke-width="18" stroke-linejoin="round"/></g></defs></svg>`);
/** cls: vazia (falta juntar), vem (esperando a Nuv), pres (de presente, ainda não caiu), ouro (de presente) ou oi (acenando). */
const nvz=(cls='')=>`<svg class="nvz ${cls}" viewBox="136 122 346 288" aria-hidden="true">${cls==='oi'?'<use class="br" href="#nvzB"/>':''}<use class="c" href="#nvzC"/>${cls==='vazia'?'':'<use href="#nvzR"/>'}</svg>`;
// a que chega: o lugar vazio fica desenhado, e a nuvem cai em cima dele
const nvzCai=i=>`<svg class="nvz vazia" viewBox="136 122 346 288" aria-hidden="true" style="--i:${i}"><use class="c" href="#nvzC"/><g class="cai"><use class="d" href="#nvzC"/><use href="#nvzR"/></g></svg>`;
const custo=n=>`<em class="cb-custo">${nvz()}${n}</em>`;

document.head.append(Object.assign(document.createElement('style'),{textContent:`
.nvz{display:block;width:100%;height:auto;overflow:visible}.nvz .c,.nvz .d{fill:#FFFDF8;stroke:#282655;stroke-width:22;stroke-linejoin:round}
.nvz.vazia .c{fill:rgba(255,255,255,.55);stroke:#8E86AE;stroke-width:14;stroke-dasharray:38 26;stroke-linecap:round}
.nvz.vem .c{fill:#CFE6FD;stroke:#0062CC;stroke-dasharray:44 30;stroke-linecap:round}.nvz.pres .c{fill:#FFEFC2;stroke:#8A5A00;stroke-dasharray:44 30;stroke-linecap:round}.nvz.ouro .c{fill:var(--gold)}
.nvz.vem use:last-child,.nvz.pres use:last-child{opacity:.6}
.nvz .br{transform-origin:440px 300px;animation:cbtchau 5s ease-in-out .9s 9}@keyframes cbtchau{0%,34%,to{transform:rotate(0)}5%,17%,29%{transform:rotate(-26deg)}11%,23%{transform:rotate(16deg)}}
.nvz .cai{transform-origin:309px 266px;animation:cbcai .62s cubic-bezier(.35,1.45,.5,1) backwards;animation-delay:calc(var(--i)*75ms + .25s)}@keyframes cbcai{from{transform:translateY(-1500px) rotate(-24deg);opacity:0}30%{opacity:1}}
.cb-custo{display:inline-flex;align-items:center;gap:4px;font:700 17px/1 var(--fd);font-style:normal;color:var(--navy);white-space:nowrap;font-variant-numeric:tabular-nums}.cb-custo .nvz{width:27px;flex:none}
/* o dindin de verdade, recortado da foto: --h é a altura, e o arquivo tem sempre 1 por 2 */
.dd{display:block;height:var(--h);width:calc(var(--h)/2);transform-origin:50% 90%;transform:translate(var(--x,0px),0) rotate(var(--r,0deg)) scale(1)}.dd b{display:block;height:100%}.dd :is(img,.bag){display:block;width:100%;height:100%;object-fit:contain}
/* o movimento: ele entra pulando de trás do cartão, uma luz passa, balança umas vezes e para */
.dd b{position:relative;transform-origin:50% 88%}.dd b::after{content:"";position:absolute;inset:0;opacity:0;pointer-events:none;background:linear-gradient(112deg,transparent 42%,rgba(255,255,255,.75) 50%,transparent 58%) 100% 0/300% 100%;-webkit-mask:var(--m) center/100% 100% no-repeat;mask:var(--m) center/100% 100% no-repeat}
.antes .dd{opacity:0}.pula .dd{animation:cbpula .6s cubic-bezier(.3,1.5,.45,1) calc(.08s + var(--i)*.11s) backwards}
.pula .dd b{animation:cbginga 3.8s ease-in-out calc(.75s + var(--i)*.3s) 5}.pula .dd b::after{animation:cbluz 1.1s ease-in-out calc(.65s + var(--i)*.16s)}
@keyframes cbpula{from{opacity:0;transform:translate(var(--x,0px),62%) rotate(calc(var(--r,0deg) - 24deg)) scale(.5)}45%{opacity:1}}
@keyframes cbginga{0%,to{transform:rotate(0)}25%{transform:rotate(2.8deg)}75%{transform:rotate(-2.8deg)}}
@keyframes cbluz{0%{opacity:1;background-position:100% 0}99%{opacity:1}to{opacity:0;background-position:0 0}}
/* no topo da página: o botão do clube e o balão que chama */
#clubeBt{position:relative;display:flex;align-items:center;gap:7px;min-height:44px;padding:0 12px 0 9px;border:var(--traco);border-radius:14px;background:var(--cream);color:var(--navy);font:700 17px/1 var(--fd);font-variant-numeric:tabular-nums;box-shadow:0 3px 0 var(--navy);touch-action:manipulation;transition:transform .1s,box-shadow .1s}
#clubeBt:active{transform:translateY(2px);box-shadow:0 1px 0 var(--navy)}#clubeBt .nvz{width:29px}#clubeBt:is(.fora,.novas){background:var(--gold)}#clubeBt.fora{gap:15px}
.help .cu{display:none}
.cb-oi{position:absolute;z-index:5;right:0;top:calc(100% + 13px);width:184px;background:var(--gold);color:var(--navy);border:var(--traco);border-radius:15px;box-shadow:0 4px 0 var(--navy);animation:brotar .32s cubic-bezier(.3,1.6,.5,1)}
.cb-oi::before{content:"";position:absolute;left:var(--rabo,30px);top:-9px;width:13px;height:13px;background:var(--gold);border:solid var(--navy);border-width:2.5px 0 0 2.5px;transform:rotate(45deg)}
.cb-oib{display:block;width:100%;padding:9px 12px 11px;text-align:left;touch-action:manipulation}.cb-oib b{display:block;padding-right:22px;font:700 17px/1.1 var(--fd);text-wrap:balance}.cb-oib span{display:block;min-height:2.6em;margin-top:3px;font:500 14px/1.3 var(--fb)}
.cb-oib .troca{animation:surgir .3s}
.cb-oix{position:absolute;right:-4px;top:-6px;width:44px;height:40px;display:grid;place-items:center;padding:0}.cb-oix svg{width:15px}
@media (max-width:430px){.bar.cb>b{font-size:18px;line-height:.98;width:min-content}.bar.cb .help .lg{display:none}.bar.cb .help .cu{display:inline}}
@media (max-width:379px){.cb-oi{width:162px}}
/* no celular o recado fica em cima do balão da Nuv: a abertura guarda o lugar dele, e fechar não faz a página pular */
@media (max-width:679px){.bar.cb+.palco .txt{padding-bottom:46px}}@media (max-width:350px){.bar.cb+.palco .txt{padding-bottom:56px}}
@media (max-width:340px){.cb-oi{width:146px}.cb-oib{padding:8px 9px 9px}.cb-oib b{font-size:16px}.cb-oib span{font-size:13px}#clubeBt.fora{gap:12px;padding:0 8px 0 6px;font-size:16px}#clubeBt.fora .nvz{width:26px}}
@media (min-width:680px){.cb-oi{position:relative;right:auto;top:auto;width:292px;margin:-8px 9px -8px 0}.cb-oi::before{left:auto;right:-9px;top:calc(50% - 7px);border-width:2.5px 2.5px 0 0}.cb-oib{padding:7px 14px 9px}.cb-oib span{min-height:1.3em;margin-top:1px}}
/* a faixa depois da promoção do dia */
.cb-faixa{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:24px;padding:13px 14px 15px 13px;background:var(--lilac);color:var(--navy);border:3px solid var(--navy);border-radius:20px;box-shadow:5px 5px 0 var(--navy)}
.cb-faixa .nvz{flex:none}.cb-faixa>.fotos{margin:-34px 0 -8px -2px}.cb-faixa>.fotos .dd{--h:112px}.cb-faixa>.fotos .dd:not(:only-child){--h:92px}.cb-faixa>.nvz{width:58px}.cb-faixa h2{font:700 20px/1.12 var(--fd)}.cb-faixa p{margin:2px 0 0;font:500 15px/1.35 var(--fb);color:var(--ink)}.cb-faixa>.add{width:auto;padding:0 15px}
.cb-barra{display:block;height:9px;margin-top:8px;border-radius:9px;background:linear-gradient(90deg,var(--sky) calc(var(--p)*100%),#fff 0);box-shadow:0 0 0 2.5px var(--navy)}
.cb-faixa.conv{display:block;padding:16px 15px 17px}.cb-ft{display:flex;align-items:center;gap:28px}.cb-ft .nvz{width:66px}.cb-faixa.conv h2{font-size:23px}
.cb-eq{display:grid;grid-template-columns:auto auto auto auto auto;justify-content:space-between;align-items:end;gap:0 5px;margin-top:14px;padding:12px 11px 10px;background:var(--paper);border:3px solid var(--navy);border-radius:16px;text-align:center;font:600 14px/1.15 var(--fd)}
.cb-eq i{display:flex;justify-content:center;align-items:end;gap:3px;height:50px;margin-bottom:6px}.cb-eq .nvz{width:clamp(23px,7.4vw,31px);margin-bottom:6px}.cb-eq>b{align-self:center;margin-bottom:20px;font:700 24px/1 var(--fd);color:var(--purple)}
.cb-eq .pr i{position:relative}.cb-eq .dd{--h:96px;--r:8deg;flex:none;margin:0 14px -5px 0}.cb-eq .etq{position:absolute;left:calc(50% - 6px);bottom:0}.cb-eq small{grid-column:1/-1;margin-bottom:5px;font:600 15px/1.2 var(--fd);color:var(--ink);text-align:left}
.etq{padding:3px 7px 4px;background:var(--gold);border:2.5px solid var(--navy);border-radius:10px;font:700 16px/1 var(--fd);white-space:nowrap;transform:rotate(-7deg)}
.cb-fb{display:flex;align-items:center;gap:10px;margin-top:15px}.cb-fb .btn{flex:1;padding:0 12px}.cb-fb .alt{flex:none;width:auto;min-height:48px;padding:0 6px}
/* quando a faixa aparece, a conta se faz: uma nuvem de cada vez, o dindin pula e o preço carimba. Nada começa escondido */
.cb-faixa .pula .dd{animation:cbpulo .85s ease-in-out .1s}.cb-eq.pula .nvz{animation:cbconta .5s ease-in-out calc(.1s + var(--v,0)*.12s)}.cb-eq.pula .nvz+.nvz{--v:1}.cb-eq.pula .nvz.ouro{--v:3}.cb-eq.pula .ouro+.ouro{--v:4}.cb-eq.pula .ouro+.ouro+.ouro{--v:5}
.cb-eq.pula .dd{animation-delay:1s}.cb-eq.pula .dd b{animation-delay:1.9s}.cb-eq.pula .dd b::after{animation-delay:1.7s}.cb-eq.pula .etq{animation:cbcarimba .5s ease-in-out 1.55s}
@keyframes cbconta{45%{transform:translateY(-9px) scale(1.2)}}@keyframes cbcarimba{45%{transform:rotate(-15deg) scale(1.4)}}
@keyframes cbpulo{22%{transform:translate(var(--x,0px),5%) rotate(var(--r,0deg)) scale(1.06,.92)}52%{transform:translate(var(--x,0px),-15%) rotate(calc(var(--r,0deg) + 7deg)) scale(.97,1.05)}78%{transform:translate(var(--x,0px),2%) rotate(var(--r,0deg)) scale(1.03,.97)}}
#clubeFaixa.conv .cb-livre{margin-top:11px;text-align:center;font-size:14px}
@media (max-width:350px){.cb-faixa{grid-template-columns:auto minmax(0,1fr)}.cb-faixa>.nvz{width:48px}.cb-faixa>.add{grid-column:1/-1;width:100%}.cb-ft .nvz{width:54px}.cb-faixa.conv h2{font-size:20px}.cb-eq{padding:11px 10px 9px;font-size:13px;gap:0 3px}.cb-eq>span{width:min-content}.cb-eq .nvz{width:20px}.cb-eq i{gap:2px}.cb-eq>b{margin-bottom:28px}.cb-fb{flex-wrap:wrap;gap:6px 0}.cb-fb>*{flex:1 0 100%!important}#clubeFaixa.conv .cb-livre{margin-top:0}.cb-eq .etq{left:calc(50% - 14px);font-size:15px}}
@media (min-width:760px){.cb-faixa{padding:18px 24px 20px;gap:20px}.cb-faixa>.nvz{width:84px}.cb-faixa h2{font-size:27px}.cb-faixa p{font-size:17px}.cb-faixa>.add{min-height:52px;padding:0 26px;font-size:18px}
.cb-faixa.conv{padding:28px 26px 24px}.cb-faixa.conv h2{font-size:31px}#clubeFaixa.conv .cb-livre{text-align:left;font-size:15px}.cb-ft{gap:38px}.cb-ft .nvz{width:92px}.cb-eq{margin-top:18px;padding:18px 22px 18px;font-size:17px}.cb-eq small{font-size:18px}.cb-eq i{height:76px}.cb-eq .dd{--h:132px;margin-right:22px}.cb-eq .nvz{width:38px;margin-bottom:12px}.cb-eq>b{font-size:32px;margin-bottom:28px}.etq{font-size:19px}.cb-fb .btn{flex:0 1 auto;padding:0 28px;font-size:18px}}
@media (min-width:1000px){.cb-faixa.conv{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:0 34px;padding:24px 28px}.cb-eq{grid-row:1/4;grid-column:2;margin:0}}
/* a página do clube: a mesma folha do pedido, só que inteira e com o céu em cima */
#panel.clube{height:100dvh;max-height:100dvh;border-width:0;border-radius:0;display:flex;flex-direction:column}
#panel.clube>*{flex:none}
.vt{display:grid;place-items:center;width:44px;height:44px;margin-left:-13px;padding:0;color:inherit}.vt svg{width:25px}.x.eu svg{width:28px}.x.eu{margin-right:-4px}
#panel.clube .hd,#panel.clube .cb-ceu{background:var(--sky);color:#fff}#panel.clube .hd{padding-top:max(12px,env(safe-area-inset-top))}
#panel.clube .hd :focus-visible,#panel.clube .cb-ceu>:focus-visible{outline-color:var(--gold)}
.cb-ceu{position:relative;margin:0 -18px;padding:0 18px 34px}
.cb-ceu>.onda{position:absolute;left:0;bottom:-1px;width:100%;height:26px;display:block}
.cb-ceu .fala{margin:4px 0 0;position:relative;z-index:1}.cb-ceu .fala .ass{margin-bottom:-9px}.cb-ceu .fala .balao{margin-bottom:26px}
.cb-ceu .fala.grande{gap:22px;margin:0}.cb-ceu .fala.grande .ass{width:min(150px,44%);margin:0}.cb-ceu .fala.grande .balao{margin:0}
/* na abertura, duas mãos de verdade brindam com a Nuv */
.cb-brinde{--m:clamp(150px,50vw,204px);--sobra:max(0px,(100vw - 430px)*.45);position:absolute;inset:0;overflow:hidden;pointer-events:none}
.cb-brinde::before{content:"";position:absolute;left:50%;top:118px;width:560px;height:560px;margin:-280px;background:repeating-conic-gradient(from 5deg,rgba(255,255,255,.13) 0 7deg,transparent 7deg 18deg);-webkit-mask:radial-gradient(closest-side,#000 25%,transparent 92%);mask:radial-gradient(closest-side,#000 25%,transparent 92%)}
.cb-brinde b{position:absolute;top:46px;transform-origin:0 100%;transform:rotate(-3deg);left:calc(var(--m)*-.29 + var(--sobra))}.cb-brinde b+b{left:auto;right:calc(var(--m)*-.33 + var(--sobra));transform-origin:100% 100%;transform:rotate(3deg)}
.cb-brinde img{display:block;height:var(--m);width:auto;transform-origin:0 100%}.cb-brinde b+b img{transform-origin:100% 100%}
.cb-brinde.antes b{opacity:0}.cb-brinde.pula b{animation:cbmaoE .8s cubic-bezier(.3,1.4,.5,1) .12s backwards}.cb-brinde.pula b+b{animation-name:cbmaoD;animation-delay:.2s}
.cb-brinde.pula img{animation:cbtimE 1s ease-in-out 1.15s 2,cbvaE 4.6s ease-in-out 3.4s 5}.cb-brinde.pula b+b img{animation-name:cbtimD,cbvaD}
@keyframes cbmaoE{from{transform:translate(-105%,30%) rotate(-38deg)}}@keyframes cbmaoD{from{transform:translate(105%,30%) rotate(38deg)}}
@keyframes cbtimE{45%{transform:translate(5px,-11px) rotate(8deg)}}@keyframes cbtimD{45%{transform:translate(-5px,-11px) rotate(-8deg)}}
@keyframes cbvaE{50%{transform:translateY(-4px) rotate(1.6deg)}}@keyframes cbvaD{50%{transform:translateY(-4px) rotate(-1.6deg)}}
.cb-tit{position:relative;font:700 30px/1.06 var(--fd);text-align:center}.cb-brinde~.cb-tit{max-width:290px;margin:0 auto}.cb-ceu>.cb-sub{margin:7px auto 0;max-width:36ch;text-align:center;text-wrap:balance;font:500 16px/1.4 var(--fb)}
.cb-card{position:relative;padding:14px 14px 13px;background:var(--paper);color:var(--navy);border:3px solid var(--navy);border-radius:22px;box-shadow:5px 5px 0 var(--navy)}.cb-sub+.cb-card{margin-top:17px}
.cb-num{display:flex;align-items:baseline;gap:7px;font:700 21px/1 var(--fd)}.cb-num b{font-size:46px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}.cb-num small{margin-left:auto;text-align:right;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-num strong{color:var(--navy)}
.cb-lug{display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:7px 6px;max-width:calc(var(--c)*66px);margin:11px 0 10px}
.cb-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0 0 9px;font:600 14px/1.3 var(--fd);color:var(--soft)}.cb-leg span{display:inline-flex;align-items:center;gap:6px}.cb-leg .nvz{width:22px}
.cb-card>p{margin:0;font:600 17px/1.25 var(--fd)}.cb-card>p+p{margin-top:6px;font:500 15px/1.4 var(--fb);color:var(--ink)}
/* quanto dá: a pessoa mexe e vê as nuvens entrando */
.cb-simq{display:grid;grid-template-columns:minmax(0,1fr) 138px;gap:12px;align-items:center}.cb-simq h4{margin:0;font:700 18px/1.15 var(--fd)}
.cb-simr{display:grid;align-content:start;min-height:204px}.cb-simr .cb-lug{align-content:start;min-height:98px;margin-top:14px}
.cb-simr p{margin:0;font:500 15px/1.4 var(--fb);color:var(--ink)}.cb-simr p b{font:700 18px/1.25 var(--fd);color:var(--navy)}.cb-simr p+p{margin-top:5px}
.cb-abas{position:sticky;top:66px;z-index:2;display:flex;justify-content:space-between;gap:6px;margin:0 -18px;padding:0 18px;background:var(--cream);border-bottom:3px solid var(--navy)}
.cb-abas button{min-height:52px;padding:0 5px;font:600 17px var(--fd);color:var(--soft);white-space:nowrap}.cb-abas .on{color:var(--navy);box-shadow:inset 0 -5px 0 var(--sky)}.cb-abas button:focus-visible{outline-offset:-4px}
.cb-corpo{padding:18px 0 34px}.cb-corpo>:first-child{margin-top:0}
.cb-corpo h3,.cb-bl h3{font:700 23px/1.12 var(--fd);color:var(--ink)}.cb-corpo>h3{margin:28px 0 11px}
:where(.cb-corpo,.cb-form) p{margin:0;font:500 16px/1.45 var(--fb)}#panel .cb-nota{margin-top:12px;font-size:15px;color:var(--soft)}
/* prêmios */
.cb-prs{display:grid;grid-template-columns:1fr 1fr;gap:50px 14px;padding-top:30px}
.cb-pr{isolation:isolate;display:grid;grid-template-rows:112px 1fr auto;padding:0;background:var(--paper);color:var(--navy);border:3px solid var(--navy);border-radius:20px;text-align:center}
.cb-pr.da{box-shadow:0 5px 0 var(--navy);touch-action:manipulation;transition:transform .1s,box-shadow .1s}.cb-pr.da:active{transform:translateY(3px);box-shadow:0 2px 0 var(--navy)}.cb-pr.da.pula .dd b::after{animation:cbluz 1.1s ease-in-out calc(.65s + var(--i)*.16s),cbluz 1.1s ease-in-out calc(5s + var(--i)*.16s),cbluz 1.1s ease-in-out calc(10s + var(--i)*.16s)}
.cb-pr.da img{transition:transform .28s cubic-bezier(.34,1.56,.64,1);transform-origin:50% 88%}.cb-pr.da:active img{transform:scale(1.07)}@media (hover:hover){.cb-pr.da:hover img{transform:scale(1.07) translateY(-3px)}}
/* os dindins saltam pra fora do cartão: o palco corta dos lados e embaixo, e em cima fica livre */
.cb-pr>i{--raio:rgba(255,255,255,.3);position:relative;display:block;border-radius:17px 17px 0 0;background:repeating-conic-gradient(from 3deg at 50% 84%,var(--raio) 0 9deg,transparent 9deg 20deg) var(--f);clip-path:inset(-60px 0 0)}
.cb-pr .lilac{--f:var(--lilac)}.cb-pr .gold{--f:var(--gold)}.cb-pr .purple{--f:var(--purple);--raio:rgba(255,255,255,.1)}.cb-pr .sky{--f:var(--sky);--raio:rgba(255,255,255,.14)}
.cb-pr .dd{--h:164px;position:absolute;left:calc(50% - var(--h)/4);bottom:-24px;transform-origin:50% 86%}
/* as estrelinhas da marca piscam em volta */
.cb-corpo{--e:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -50 100 100'%3E%3Cpath d='M0-43C5-17 17-5 43 0C17 5 5 17 0 43C-5 17-17 5-43 0C-17-5-5-17 0-43Z' fill='%23FFD66B' stroke='%23131736' stroke-width='9' stroke-linejoin='round'/%3E%3C/svg%3E")}.cb-pr>.gold{--e:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-50 -50 100 100'%3E%3Cpath d='M0-43C5-17 17-5 43 0C17 5 5 17 0 43C-5 17-17 5-43 0C-17-5-5-17 0-43Z' fill='%23FFF6E6' stroke='%23131736' stroke-width='9' stroke-linejoin='round'/%3E%3C/svg%3E")}
.cb-pr>i::before,.cb-pr>i::after{content:"";position:absolute;width:26px;height:26px;left:14%;top:18px;background:var(--e) center/contain no-repeat}
.cb-pr>i::after{width:18px;height:18px;left:auto;right:14%;top:11px}.cb-pr .q2::before{left:45%;top:-19px}.cb-pr .q2::after{right:4%;top:52px}.cb-pr .q3::before{left:4%;top:-27px}.cb-pr .q3::after{right:5%;top:-22px}
.cb-pr.antes>i::before,.cb-pr.antes>i::after{opacity:0}.cb-pr.pula>i::before{animation:cbpisca 2.6s ease-in-out .45s 5 backwards}.cb-pr.pula>i::after{animation:cbpisca 2.6s ease-in-out 1.5s 5 backwards}
@keyframes cbpisca{0%,82%,to{transform:none}91%{transform:rotate(45deg) scale(.15)}}
.cb-pr .q1 .dd{--r:8deg}.cb-pr .q2 .dd{--r:-14deg;--x:-17px}.cb-pr .q2 .dd+.dd{--r:12deg;--x:19px}
.cb-pr .q3 .dd{--h:146px;--r:-19deg;--x:-20px}.cb-pr .q3 .dd+.dd{--h:162px;--r:1deg;--x:0px;z-index:1}.cb-pr .q3 .dd+.dd+.dd{--h:146px;--r:19deg;--x:20px;z-index:0}
.cb-pr .cb-custo{position:absolute;z-index:2;left:0;bottom:0;padding:5px 9px 4px 7px;background:var(--paper);border:solid var(--navy);border-width:2.5px 2.5px 0 0;border-radius:0 13px 0 0}
.cb-pr .etq{position:absolute;z-index:2;right:7px;bottom:9px;font-size:18px}
.cb-pr>b{position:relative;margin-top:-1px;display:grid;align-content:center;padding:10px 8px 10px;border-top:3px solid var(--navy);font:700 18px/1.12 var(--fd);text-wrap:balance}.cb-pr>b small{display:block;margin-top:4px;font:500 14px/1.25 var(--fb);color:var(--soft)}
.cb-usar{display:grid;place-items:center;min-height:44px;border-radius:0 0 17px 17px;background:var(--sky);color:#fff;border-top:var(--traco);font:700 17px/1 var(--fd)}.cb-pr.da:hover .cb-usar{background:#0060CB}.cb-pr.no .cb-usar{background:var(--green)}
.cb-falta{display:block;padding:0 13px 13px;font:600 15px/1.2 var(--fd);color:var(--soft)}.cb-falta u{display:block;height:8px;margin-bottom:7px;border-radius:8px;background:linear-gradient(90deg,var(--sky) calc(var(--p)*100%),#DCD3E6 0)}
.cb-prs.so .cb-pr{grid-template-rows:112px 1fr}.cb-prs.so .cb-pr>b{padding-bottom:12px}
/* blocos */
.cb-bl{margin-top:18px;padding:15px 15px 17px;background:var(--paper);border:3px solid var(--navy);border-radius:20px}
.cb-bl h3{display:flex;justify-content:space-between;align-items:center;gap:10px}.cb-bl .cb-custo{padding:4px 9px 5px 6px;background:#fff;border:2.5px solid var(--navy);border-radius:12px;font-size:18px}
.cb-bl>p{margin-top:6px}.cb-bl .btn{width:100%;margin-top:14px;padding:0 12px}.cb-bl b{font-weight:700}
/* dois vizinhos brindando, em cima do convite */
#convite{margin-top:70px}.cb-tim{--m:216px;--l:58px;position:relative;display:block;height:126px;margin:-15px -15px 15px;border-radius:17px 17px 0 0;background:repeating-conic-gradient(from 3deg at 50% 26%,rgba(255,255,255,.32) 0 9deg,transparent 9deg 20deg) var(--gold);clip-path:inset(-64px 0 0);overflow-x:clip}.cb-tim:not(:has(img)){display:none}
.cb-tim::after{content:"";position:absolute;inset:auto 0 0;height:3px;background:var(--navy)}
.cb-tim::before{content:"";position:absolute;left:calc(50% - 15px);top:-41px;width:30px;height:30px;background:var(--e) center/contain no-repeat}
.cb-tim b{position:absolute;bottom:-64px;right:calc(50% + var(--l));transform-origin:50% 100%;transform:rotate(22deg)}.cb-tim b+b{right:auto;left:calc(50% + var(--l));transform:rotate(-22deg)}.cb-tim img{display:block;height:var(--m);width:auto;transform-origin:50% 100%}
.cb-tim.antes b,.cb-tim.antes::before{opacity:0}.cb-tim.pula b{animation:cbvizE .7s cubic-bezier(.3,1.4,.5,1) .1s backwards}.cb-tim.pula b+b{animation-name:cbvizD;animation-delay:.18s}
.cb-tim.pula img{animation:cbtocaE .52s ease-in-out .95s 2,cbtocaE 4.4s ease-in-out 3s 5}.cb-tim.pula b+b img{animation-name:cbtocaD,cbtocaD}.cb-tim.pula::before{animation:cbestala .5s cubic-bezier(.3,1.8,.5,1) 1.18s backwards,cbpisca 2.6s ease-in-out 2.2s 5}
@keyframes cbvizE{from{transform:translate(-80px,150px) rotate(62deg)}}@keyframes cbvizD{from{transform:translate(80px,150px) rotate(-62deg)}}
@keyframes cbtocaE{50%{transform:rotate(3deg)}}@keyframes cbtocaD{50%{transform:rotate(-3deg)}}@keyframes cbestala{from{opacity:0;transform:rotate(-60deg) scale(.1)}}
.cb-rec{display:grid;grid-template-columns:44px 1fr;gap:12px;align-items:center;margin-bottom:18px;padding:11px 14px 12px 11px;background:var(--gold);border:3px solid var(--navy);border-radius:18px;font:600 16px/1.3 var(--fd)}
.cb-ops{display:grid;gap:9px;margin-top:12px}.cb-ops button{display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;min-height:52px;padding:6px 13px;border:2.5px solid #9C94B8;border-radius:14px;background:#fff;text-align:left;font:700 17px/1.2 var(--fd)}
.cb-ops [aria-checked=true]{border-color:var(--navy);background:#E3F0FE;box-shadow:3px 3px 0 var(--navy)}
.cb-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:12px 9px;margin-top:14px}
.cb-alb span{display:block;text-align:center;font:600 13px/1.15 var(--fd);color:var(--soft)}.cb-alb i{display:grid;place-items:center;height:112px;margin-bottom:6px;border:2.5px dashed #8E86AE;border-radius:14px;background:#EDE8F5}
.cb-alb .dd{--h:98px}.cb-alb span:not(.foi) b::after{content:none}.cb-alb :is(img,.bag){filter:brightness(0);opacity:.13}
.cb-alb .foi{color:var(--navy)}.cb-alb .foi i{border:2.5px solid var(--navy);background:repeating-conic-gradient(from 3deg at 50% 60%,rgba(255,255,255,.22) 0 10deg,transparent 10deg 22deg) var(--sky)}.cb-alb .foi :is(img,.bag){filter:none;opacity:1}.cb-alb .foi .dd{--h:112px;--r:-5deg}.cb-alb .foi:nth-child(even) .dd{--r:6deg}
.cb-data{display:grid;grid-template-columns:84px 1fr;gap:10px;margin-top:12px}.cb-data+.err+.btn{margin-top:12px}
select.in{appearance:none;-webkit-appearance:none;padding-right:38px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23131736' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 9l7 7 7-7'/%3E%3C/svg%3E") no-repeat right 12px center/19px}
/* pedidos que esperam a Nuv: a trilha mostra em que pé cada um está */
.cb-pds{margin:0 0 20px;padding:0 14px;list-style:none;background:var(--paper);border:3px solid var(--navy);border-radius:20px}.cb-pds li{padding:13px 0 12px}.cb-pds li+li{border-top:2px solid #EAE3F2}
.cb-pds h4{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0;font:700 18px/1.2 var(--fd)}.cb-pds h4 small{font:500 14px/1.3 var(--fb);color:var(--soft)}
.cb-pds p{margin-top:8px;font-size:15px}.cb-pds .alt{width:auto;min-height:44px;display:inline-flex;justify-content:flex-start;margin-bottom:-6px;padding:0;font-size:15px}
.cb-tri{display:grid;grid-template-columns:repeat(3,1fr);margin:12px 0 0;padding:0;list-style:none;font:600 14px/1.2 var(--fd);color:var(--soft);text-align:center}
.cb-pds .cb-tri li{position:relative;padding:28px 3px 0;border:0}.cb-tri li::before{content:"";position:absolute;z-index:1;left:calc(50% - 10px);top:0;width:20px;height:20px;border:3px dashed #8E86AE;border-radius:50%;background:var(--paper)}
.cb-tri li+li::after{content:"";position:absolute;left:calc(-50% + 13px);right:calc(50% + 13px);top:11px;height:3px;border-radius:3px;background:#CFC8E0}
.cb-tri .foi{color:var(--navy)}.cb-tri .foi::before{border:3px solid var(--navy);background:var(--sky) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='4.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13l5 5L19 7'/%3E%3C/svg%3E") center/14px no-repeat}.cb-tri .foi+li::after{background:var(--navy)}
.cb-tri .ja{color:var(--navy)}.cb-tri .ja::before{border:3px solid var(--navy);background:var(--gold);animation:cbpulsa 1.8s ease-in-out infinite}@keyframes cbpulsa{50%{box-shadow:0 0 0 6px rgba(255,214,107,.55)}}
.cb-ext{margin:0;padding:0 14px;list-style:none;background:var(--paper);border:3px solid var(--navy);border-radius:18px}
.cb-ext li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 0;font:700 16px/1.25 var(--fd)}.cb-ext li+li{border-top:2px solid #EAE3F2}
.cb-ext small{display:block;margin-top:2px;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-ext b{font-size:20px;font-variant-numeric:tabular-nums;color:#0F6B3B}.cb-ext .menos{color:var(--soft)}
.cb-faq{padding:0 15px;background:var(--paper);border:3px solid var(--navy);border-radius:18px}.cb-faq details+details{border-top:2px solid #EAE3F2}
.cb-faq summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;padding:8px 0;font:700 17px/1.2 var(--fd);text-decoration:none;list-style:none;cursor:pointer}.cb-faq summary::-webkit-details-marker{display:none}
.cb-faq summary::after{content:"";flex:none;width:11px;height:11px;margin:-5px 4px 0 0;border:solid var(--navy);border-width:0 3px 3px 0;border-radius:2px;transform:rotate(45deg);transition:transform .18s}.cb-faq [open] summary::after{transform:translateY(5px) rotate(225deg)}
.cb-faq p{padding:0 0 14px;font-size:15px;color:var(--ink)}
.cb-regras{margin:0;padding:0 0 6px 24px;font:500 15px/1.5 var(--fb)}.cb-regras li{padding-left:4px}.cb-regras li+li{margin-top:9px}.cb-regras b{font:700 16px/1.3 var(--fd)}
.cb-lista{margin:0;padding:0;list-style:none;display:grid;gap:13px}.cb-lista li{display:grid;grid-template-columns:62px 1fr;gap:13px;align-items:center;font:500 16px/1.35 var(--fb)}.cb-lista b{display:block;font:700 18px/1.2 var(--fd)}.cb-lista .cb-custo{justify-self:start;font-size:20px}
.cb-lista.n{counter-reset:p}.cb-lista.n li{grid-template-columns:28px 1fr;align-items:start}.cb-lista.n li::before{counter-increment:p;content:counter(p);font:700 28px/1 var(--fd);color:var(--sky)}
.cb-nao{margin:0;padding:12px 15px 13px;list-style:none;display:grid;gap:8px;background:#EDE8F5;border:3px solid var(--navy);border-radius:18px;font:600 16px/1.3 var(--fd)}.cb-nao li{display:grid;grid-template-columns:17px 1fr;gap:11px;align-items:baseline}.cb-nao li::before{content:"";width:15px;height:15px;align-self:center;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23C8283C' stroke-width='5' stroke-linecap='round'%3E%3Cpath d='M5 5l14 14M19 5L5 19'/%3E%3C/svg%3E") center/contain no-repeat}
.cb-dados{margin:0;padding:0 14px;background:var(--paper);border:3px solid var(--navy);border-radius:18px}.cb-dados div{padding:11px 0 12px}.cb-dados div+div{border-top:2px solid #EAE3F2}.cb-dados dt{font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-dados dd{margin:1px 0 0;font:700 17px/1.25 var(--fd);overflow-wrap:anywhere}
.cb-conta{display:grid;margin-top:14px}.cb-conta .alt{justify-content:flex-start}
#panel .alt.fim{color:var(--red)}.larga{width:100%}
/* formulários */
#panel.clube .cb-form{flex:1 0 auto;display:flex;flex-direction:column;padding-top:6px}.cb-form>.lbl:first-child{margin-top:10px}
.cb-dica{color:var(--soft)}.cb-form .cb-dica{margin-top:6px;font-size:14px;line-height:1.35}.err:not(:empty)+.cb-dica{display:none}
.cb-senha{position:relative}.cb-senha .in{padding-right:104px}.cb-senha .alt{position:absolute;right:5px;top:3px;width:auto;min-height:48px;padding:0 10px;font-size:15px}
.cb-aceito{display:grid;grid-template-columns:26px 1fr;gap:12px;align-items:start;margin-top:20px;font:500 15px/1.45 var(--fb);cursor:pointer}.cb-aceito input{width:25px;height:25px;margin:0;accent-color:var(--sky)}
.cb-link{padding:0;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.cb-aviso{display:grid;grid-template-columns:40px 1fr;gap:11px;align-items:center;margin-top:14px;padding:10px 13px 11px 11px;border:2.5px solid var(--navy);border-radius:14px;background:#E3F0FE;font:600 15px/1.35 var(--fd)}#panel .cb-aviso{font:600 15px/1.35 var(--fd)}
.cb-geral{padding:0 0 9px;margin:0;text-align:center}
#panel.clube .nav{margin-top:auto}.cb-dois{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cb-dois .alt{min-height:44px}
/* sabor do prêmio */
.cb-troca{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:9px;margin-bottom:14px}.cb-troca button{display:grid;justify-items:center;gap:4px;align-content:center;min-height:64px;padding:6px;border:2.5px solid #9C94B8;border-radius:14px;background:var(--paper);font:700 14px/1.1 var(--fd)}.cb-troca [aria-pressed=true]{border-color:var(--navy);background:#E3F0FE;box-shadow:0 3px 0 var(--navy)}
.cb-sab{margin:0;padding:0;list-style:none;display:grid;gap:11px}.cb-sab .conta,.cb-sab button.linha1{display:grid;grid-template-columns:66px minmax(0,1fr) auto;gap:13px;align-items:center;width:100%;padding:0 14px 0 0;text-align:left;font:700 18px/1.15 var(--fd)}
.cb-sab li>span:not(.stp){padding:6px 0}.cb-sab li{overflow:hidden;background:var(--paper);border:3px solid var(--navy);border-radius:17px}.cb-sab .conta{padding-right:10px;grid-template-columns:66px minmax(0,1fr) 116px}
.cb-sab i{position:relative;align-self:stretch;min-height:68px;overflow:hidden;border-right:3px solid var(--navy);background:repeating-conic-gradient(from 3deg at 50% 90%,rgba(255,255,255,.2) 0 10deg,transparent 10deg 22deg) var(--sky)}.cb-sab .dd{--h:104px;position:absolute;left:calc(50% - 26px);top:7px;--r:9deg}.cb-sab li:nth-child(even) .dd{--r:-8deg}
.cb-sab small{display:block;margin-top:2px;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-sab em{font:700 16px/1 var(--fd);color:#0F6B3B}.cb-sab em.mais{color:#0062CC}
/* o clube dentro do pedido */
.cb-ped{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:14px;padding:10px 11px 12px 12px;background:var(--lilac);border:3px solid var(--navy);border-radius:16px;font:600 16px/1.25 var(--fd)}
.cb-ped>.nvz{width:42px}.cb-ped small{display:block;margin-top:2px;font:500 14px/1.35 var(--fb);color:var(--ink)}.cb-ped .add{width:auto;padding:0 14px}.cb-ped .alt{width:auto;min-width:48px;min-height:44px;padding:0 4px;font-size:15px}
.cb-ped>.nvz.oi{margin-right:7px}.cb-ped .cb-emp{grid-column:1/-1;margin:0;padding-top:9px;border-top:2px solid var(--ink);font:600 15px/1.3 var(--fd)}
.cb-ped.tem{background:var(--paper)}.fotos{display:flex}.fotos .dd{--r:8deg}.fotos .dd:not(:only-child){--r:-7deg}.fotos .dd+.dd{--r:7deg;margin-left:calc(var(--h)*-.19)}.fotos .dd+.dd+.dd{--r:16deg}
.cb-ped .fotos{margin:-24px 0 -6px}.cb-ped .dd{--h:88px}.cb-ped .dd:not(:only-child){--h:78px}
.done .cb-ped{margin:0}.cb-fim{display:grid;gap:10px;padding:15px 15px 17px;background:var(--gold);border:3px solid var(--navy);border-radius:18px;text-align:left}.cb-fim>div{display:grid;grid-template-columns:62px 1fr;gap:27px;align-items:center}.done .cb-fim h3{font:700 21px/1.15 var(--fd)}.done .cb-fim p{margin:3px 0 0;font:500 15px/1.4 var(--fb);color:var(--navy)}.cb-fim .btn{width:100%}
#cbT .cb-mini{display:inline-flex;align-items:center;gap:4px;margin-left:8px;vertical-align:-4px;font-style:normal;font-weight:700}.cb-mini .nvz{width:21px}
@media (max-width:350px){.cb-tit{font-size:26px}.cb-num b{font-size:40px}.cb-abas button{font-size:16px;padding:0 2px}.cb-sab .conta{grid-template-columns:54px minmax(0,1fr) 104px;gap:9px;padding-right:7px;font-size:16px}.cb-prs{gap:38px 14px}.cb-pr>i::after{right:3%}.cb-pr .q2::after{content:none}.cb-pr>b{font-size:16px}.cb-pr .dd{--h:150px}.cb-pr .q2 .dd{--h:140px;--x:-13px}.cb-pr .q2 .dd+.dd{--x:15px}.cb-pr .q3 .dd{--h:120px;--x:-15px}.cb-pr .q3 .dd+.dd{--h:138px;--x:0px}.cb-pr .q3 .dd+.dd+.dd{--h:120px;--x:15px}.cb-ped{gap:9px}.cb-ped>.nvz{width:34px}.cb-simq{grid-template-columns:minmax(0,1fr) 122px}.cb-simq h4{font-size:16px}.cb-tri{font-size:13px}.cb-fim>div{grid-template-columns:50px 1fr;gap:23px}}
@media (min-width:560px){.cb-brinde{--m:230px}.cb-brinde b{top:20px;left:-14px}.cb-brinde b+b{left:auto;right:-26px}}
@media (min-width:760px){#panel.clube{height:min(860px,92dvh);max-height:92dvh;border-width:3px;border-radius:24px}#panel.clube .hd{padding-top:14px}.cb-pr{grid-template-rows:150px 1fr auto}.cb-prs.so .cb-pr{grid-template-rows:150px 1fr}.cb-pr .dd{--h:206px}.cb-pr .q3 .dd{--h:184px}.cb-pr .q3 .dd+.dd{--h:204px}.cb-pr .q3 .dd+.dd+.dd{--h:184px}}
`}));

/* ---------- a página, a conta e o clube dentro do pedido ---------- */
/** d: as peças do index.html que o clube usa. Devolve os ganchos que ele chama. */
raiz.criaClube=d=>{
const{$,esc,brl,store,calm,track,toast,waLink,cli}=d,quero=new URLSearchParams(location.search);
const s=(n,um,mais)=>`${n} ${n===1?um:mais}`,nuvens=n=>s(n,'nuvem','nuvens'),s1=n=>s(n,'dindin','dindins'),faltam=n=>`${n===1?'Falta':'Faltam'} ${n}`;
const premioDe=id=>PREMIOS.find(p=>p.id===id),itemFixo=id=>d.itemOf(id)||d.ITENS.find(f=>f.id===id);
const primeiro=nome=>{const n=String(nome||'').trim().split(/\s+/)[0]||'';return n.charAt(0).toUpperCase()+n.slice(1)},nome1=()=>primeiro(eu?.conta.nome);
const HORA=3600e3,cola=html=>html.replace(/R\$ /g,'R$\u00a0');   // o valor não se separa do R$

/** Chama uma função do banco. null: sem internet ou o banco não respondeu. fica: termina de mandar mesmo se a pessoa sair da página. */
async function rpc(nome,args={},fica=false){const freio=new AbortController(),t=setTimeout(()=>freio.abort(),9000);
  try{const r=await fetch(d.PAINEL.url.replace(/\/$/,'')+'/rest/v1/rpc/'+nome,{method:'POST',signal:freio.signal,keepalive:fica,headers:{apikey:d.PAINEL.chave,Authorization:'Bearer '+d.PAINEL.chave,'Content-Type':'application/json'},body:JSON.stringify(args)});
    const texto=await r.text();return r.ok?texto?JSON.parse(texto):{ok:true}:null}catch(e){return null}finally{clearTimeout(t)}}

/* ---------- o que este aparelho lembra ---------- */
let ligado=store.get('nuv.clubeOn',false)===true;         // a última resposta do banco vale até chegar a nova
let eu=(c=>c?.token&&c.conta?.pedidos?c:null)(store.get('nuv.clube',null));   // {token, conta, t}
let escolha=store.get('nuv.premio',null);                 // o prêmio que vai neste pedido: {id, sabores, t}
let fila=(l=>Array.isArray(l)?l.filter(x=>x?.key&&x.ficha):[])(store.get('nuv.fila',[]));   // pedidos que o banco ainda não respondeu que anotou
let meu=store.get('nuv.meuPedido',null);                  // o último pedido deste aparelho: {key, code, t, pagos, sig, dono}
let amigo=(a=>a?.c&&Date.now()-a.t<60*24*HORA?a.c:'')(store.get('nuv.amigo',null));
{const c=(quero.get('amigo')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(c){amigo=c;store.set('nuv.amigo',{c,t:Date.now()})}}
const guarda=(token,conta)=>{eu={token,conta,t:Date.now()};store.set('nuv.clube',eu)};
const poePremio=e=>{escolha=e;store.set('nuv.premio',e)},guardaFila=()=>store.set('nuv.fila',fila),guardaMeu=m=>{meu=m;store.set('nuv.meuPedido',m)};
/** A resposta chegou, e a pessoa pode ter saído da conta enquanto esperava. */
const aindaEh=token=>eu?.token===token;
function esquece(){eu=null;poePremio(null);for(const k of['nuv.clube','nuv.nuvens'])store.set(k,null)}

/** A conta de quem entrou, já com os pedidos que esperam a Nuv. */
const naFila=x=>({codigo:x.code,status:'novo',em:new Date(x.t).toISOString(),pagos:x.ficha.pagos,total:x.ficha.total,premio:x.ficha.premio?.nuvens||0});
const agora=()=>andamento(eu.conta,fila.filter(x=>x.token===eu.token).map(naFila));
const presente=a=>soma(a.presentes),estreia=()=>REGRAS.presente+(amigo?REGRAS.convite:0);
/** Nuvens que dá pra usar agora: as do prêmio que já foi num pedido não contam. */
const saldo=()=>eu?agora().livre:0;
const escolhido=()=>{const p=eu&&escolha&&Date.now()-escolha.t<72*HORA&&premioDe(escolha.id);return p&&p.nuvens<=saldo()?p:null};
/** O pedido que este aparelho acabou de mandar sem conta: se a pessoa criar a conta agora, ele conta. */
const semDono=()=>meu&&!meu.dono&&Date.now()-meu.t<REGRAS.horas*HORA?meu:null;

/* ---------- o pedido anotado pra Nuv aprovar ---------- */
const novaChave=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
/** O pedido foi pro WhatsApp: ele também cai na tela da Nuv, que diz se virou compra. Nuvem só entra depois disso. */
function enviou(c,code,ficha){if(!ligado||d.fechado)return;
  const dono=eu?.conta.whatsapp||'',quantos=l=>l.map(x=>[x.id||x.nome,x.qtd]),sig=JSON.stringify([quantos(ficha.itens),ficha.kits.map(k=>[k.nome,k.qtd,quantos(k.sabores)]),ficha.premio&&[ficha.premio.id,quantos(ficha.premio.sabores)],ficha.lugar]);
  const mesma=mesmaChave(meu,{sig,dono}),key=mesma||novaChave();
  guardaMeu({key,code,t:mesma?meu.t:Date.now(),pagos:ficha.pagos,sig,dono});
  fila=[...fila.filter(x=>x.key!==key),{key,code,t:Date.now(),token:eu?.token||'',ficha}];guardaFila();
  if(c.clube?.vale){track('clube_premio',c.clube.p.id);poePremio(null)}
  desenhaFora();anota()}
let anotando=null;
/** Manda pro banco o que está na fila. Sem sinal, fica pra próxima: a chave é a mesma, então nada entra duas vezes. */
const anota=()=>anotando??=(async()=>{let mudou=false;
  for(const x of[...fila]){const sai=()=>{fila=fila.filter(y=>y!==x&&y.key!==x.key);guardaFila()};
    if(Date.now()-x.t>48*HORA){sai();continue}
    const manda=()=>rpc('club_order',{p_token:x.token||eu?.token||null,p_key:x.key,p_code:x.code,p_order:x.ficha},true);let r=await manda();
    // já decidido, há r.ha segundos. Se foi depois deste envio, é ele mesmo: o banco anotou e a resposta se perdeu. Se foi antes, este é outro
    if(r?.erro==='decidido'&&!(r.ha*1000<Date.now()-x.t)){const key=novaChave();if(meu?.key===x.key)guardaMeu({...meu,key,t:x.t});x.key=key;guardaFila();r=await manda()}
    if(!r||r.erro==='muitos')break;
    sai();if(r.conta&&eu){guarda(eu.token,r.conta);mudou=true}}
  anotando=null;if(mudou)tudo()})();
addEventListener('online',()=>fila.length&&anota());

/* ---------- o prêmio e o clube no pedido ---------- */
/** O prêmio que vai neste pedido, ou null. pagos: dindins pagos. Ele vai por fora: não conta pra promoção do dia. */
function noPedido(pagos){const p=ligado&&!d.fechado&&escolhido();if(!p)return null;
  const fora=escolha.sabores.find(id=>!d.itemOf(id)?.disp);if(fora||escolha.sabores.length!==p.dindins)return{p,acabou:itemFixo(fora)||{nome:'sabor'},vale:false,paga:0,falta:0,sabores:[]};
  const sabores=escolha.sabores.map(d.itemOf),falta=Math.max(0,p.junto-pagos);
  return{p,sabores,falta,vale:!falta,paga:falta?0:contaDoPremio(p,sabores),cheio:sabores.reduce((a,f)=>a+f.preco,0)}}
const precoDoPremio=x=>x.paga?brl(x.paga):'grátis';
const linha=c=>c.clube?.vale?`<div class="d"><span>${esc(quais(c.clube.sabores))} do clube</span><span><s>${brl(c.clube.cheio)}</s> ${precoDoPremio(c.clube)}</span></div>`:'';
/** Quantas nuvens este pedido vale pra quem está vendo, com o presente da primeira compra. */
const valeAqui=pagos=>valeDoPedido(pagos,eu?presente(agora()):estreia());
/** Na barra do pedido: as nuvens que ele vale. */
const tag=c=>!ligado||d.fechado||!c.leva?'':`<i class="cb-mini">${nvz()}<span class="so-voz">Vale </span>${valeAqui(c.leva)}<span class="so-voz"> nuvens no clube</span></i>${c.clube?.vale?' <em>+ prêmio</em>':''}`;
/** Linhas da mensagem do WhatsApp. */
const naMensagem=c=>c.clube?.vale?linhasDoPremio(c.clube.p,c.clube.sabores):'';
/** Embaixo do botão de enviar: o pedido também fica com a Nuv. */
const aviso=()=>ligado&&!d.fechado?' Ele também fica anotado com a gente.':'';
/** O dindin de verdade: recortado da foto, com contorno de figurinha. Sabor que ainda não tem recorte mostra o desenho. */
const din=(f,i=0)=>`<span class="dd" style="--i:${i}"><b${f.recorte?` style="--m:url(${esc(f.recorte)})"`:''}>${f.recorte?`<img src="${esc(f.recorte)}" width="240" height="480" alt="" decoding="async" data-dd="${esc(f.id)}">`:d.bag(f)}</b></span>`;
// a foto não chegou: no lugar dela vai o desenho
document.addEventListener('error',e=>{const i=e.target;if(i.tagName!=='IMG')return;if(i.dataset.dd){i.parentNode.removeAttribute('style');i.outerHTML=d.bag(itemFixo(i.dataset.dd))}else if(i.closest('.cb-brinde,.cb-tim'))i.remove()},true);
const fotos=l=>`<span class="fotos" aria-hidden="true">${l.map((f,i)=>din(f,i)).join('')}</span>`;
const doPremio=p=>ARTE[p.id].sabores.map(itemFixo);
const ped=(cls,ini,texto,mais,botao,pe='')=>cola(`<div class="cb-ped ${cls}">${ini}<div${botao?'':' style="grid-column:2/-1"'}>${texto}${mais?`<small>${mais}</small>`:''}</div>${botao}${pe}</div>`);
const bt=(acao,texto,v='',cls='add')=>`<button class="${cls}" type="button" data-clube="${acao}"${v?` data-v="${v}"`:''}>${texto}</button>`;
const zapDoConvite=()=>`href="https://wa.me/?text=${encodeURIComponent(textoDoConvite(eu.conta.codigo,d.SITE))}" target="_blank" rel="noopener" data-clube="convidou"`;
/** O convite de vizinho em uma linha, na primeira aba. Só quem já comprou tem código. */
const chamaVizinho=()=>eu?.conta.codigo?ped('',nvz('oi'),'Chame um vizinho',`Na primeira compra dele, entram ${REGRAS.convite} nuvens pra cada um.`,`<a class="add" ${zapDoConvite()}>Convidar</a>`):'';
/** O clube dentro da folha do pedido: quanto ele vale, o prêmio que dá pra usar e o empurrão pro próximo. */
function noCarrinho(c){if(!ligado||d.fechado)return'';const n=c.leva,v=valeAqui(n),vale=`Este pedido vale ${nuvens(v)}`,x=c.clube;
  const chega=(tem,q=tem+v,y=situacao(q))=>(y.premio&&y.premio!==situacao(tem).premio?`No próximo, já dá ${y.premio.nome}.`:y.proximo?`${tem?`Com ele, você chega a ${q}. `:''}${faltam(y.faltam)} pra ${y.proximo.nome}.`:'');
  const empurrao=(tem,pr)=>{const e=empurra(n,tem,pr);return e?`<p class="cb-emp">Com mais ${s1(e.mais)}, você chega a ${e.chega} e ganha ${e.premio.nome}.</p>`:''};
  if(!eu)return n?ped('',nvz('oi'),`${vale} no clube`,`${chega(0)} É de graça, e dá pra criar a conta depois de enviar.`,bt('cadastro','Quero'),empurrao(0,estreia())):'';
  const a=agora(),usa=x?.vale?x.p.nuvens:0,tem=a.livre+a.vem-usa,da=situacao(a.livre).premio,junto=n?cola(`<p class="sure">${vale}. ${chega(tem)}</p>`):'';
  if(x?.acabou)return ped('',nvz(),`O ${esc(x.acabou.nome)} acabou`,'Escolha outro sabor pro seu prêmio.',bt('usar','Trocar',x.p.id));
  if(x)return ped(x.vale?'tem':'',fotos(x.sabores),`${esc(quais(x.sabores))}, ${x.vale?precoDoPremio(x):x.p.paga?'por R$ 3':'grátis'}`,x.vale?`Prêmio do clube, ${x.p.nuvens} nuvens`:`Ponha mais ${s1(x.falta)} pra ele ir junto.`,bt('tirar','Tirar','','alt'))+junto;
  if(da)return ped('',nvz(),`Você tem ${nuvens(a.livre)}. Já dá ${da.nome}`,n<da.junto?`Ele vai junto de ${da.junto} dindins pagos.`:n?`${vale}.`:'',bt('usar','Usar',da.id),n?empurrao(tem,presente(a)):'');
  return n?ped('',nvz(),vale,chega(tem),'',empurrao(tem,presente(a))):''}
/** Na tela final, depois de mandar o pedido. */
function depois(u){if(!ligado)return'';const n=Object.values(u.i).reduce((a,q)=>a+q,0)+u.k.reduce((a,x)=>a+Object.values(x.sab||{}).reduce((b,q)=>b+q,0)*x.q,0);if(!n)return'';
  if(!eu){const v=valeAqui(n),y=situacao(v),ate=semDono()&&new Date(meu.t+REGRAS.horas*HORA);
    return cola(`<section class="cb-fim"><div>${nvz('oi')}<div><h3>Este pedido vale ${nuvens(v)}</h3><p>${y.premio?`Com elas, o próximo já tem ${y.premio.nome}.`:`Com elas, ${faltam(y.faltam).toLowerCase()} pra ${y.proximo.nome}.`} Crie sua conta grátis${ate?` até amanhã, às ${ate.getHours()}h${String(ate.getMinutes()).padStart(2,'0')},`:''} e ele já conta.</p></div></div>${bt('cadastro','Criar minha conta','','btn')}${bt('entrar','Já tenho conta','','alt')}</section>`)}
  const a=agora(),p=a.esperando.find(p=>p.codigo===u.id);if(!p)return'';const y=situacao(a.livre+a.vem);
  return ped('',nvz('vem'),`${nuvens(p.vale)} esperando`,`${p.vale===1?'Ela entra':'Elas entram'} quando a gente confirmar sua compra, em até 1 dia${y.premio?`. Aí já dá ${y.premio.nome}`:''}.`,bt('abrir','Ver'))}
/** O recado que o cardápio manda no grupo do prédio leva o convite de quem é do clube. Null pra quem não tem código. */
const convite=quem=>ligado&&!d.fechado&&eu?.conta.codigo?{texto:`Pelo meu convite, a sua primeira compra vem com ${nuvens(REGRAS.presente+REGRAS.convite)} no Clube da Nuv: ${linkDoConvite(eu.conta.codigo,d.SITE,quem)}`,ganha:`Cada ${quem} que comprar pela primeira vez te dá ${nuvens(REGRAS.convite)}.`}:null;

/* ---------- na página do cardápio: a nuvenzinha que chama e a faixa ---------- */
let botao=null,faixa=null,oi=null,giro=0,falou='',dentro='';
const VANTAGENS=['É de graça, e só entra quem quer.','Comprou 1 dindin, ganhou 1 nuvem.','5 nuvens valem 1 dindin por R$ 3.','Com 9 nuvens, 1 dindin sai grátis.',`Sua 1ª compra vale ${REGRAS.presente} nuvens a mais.`];
/** Quantas nuvens a pessoa já viu cair neste aparelho. */
const visto=()=>store.get('nuv.nuvens',0);
const naSessao=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){return''}};
const CONVIDE='Chame um vizinho!',QUINZENA=14*24*HORA;
/** O recado do balão pra quem já é do clube. É um por visita, menos nuvem que caiu, que sempre avisa (o true no fim).
    Sem novidade nenhuma, lembra do convite de vizinho, e aí descansa 14 dias. */
function recadinho(){const a=agora(),x=situacao(a.livre),n=levando(a.livre+a.vem,presente(a));
  if(a.livre>visto())return[`Caíram ${nuvens(a.livre-visto())}!`,'Toque pra ver no clube.',true];
  if(x.premio&&!escolhido())return['Já dá prêmio!',`${x.premio.nome}, esperando você.`];
  if(a.esperando.length)return null;
  if(!eu.conta.card)return[`${presente(a)} nuvens pra você`,'Caem na sua primeira compra.'];
  if(n&&n<4)return[`Quase lá, ${esc(nome1())}!`,`Leve ${n} e já dá ${situacao(a.livre+a.vem).proximo.nome}.`];
  return eu.conta.codigo&&(oi||Date.now()-store.get('nuv.chamou',0)>QUINZENA)?[CONVIDE,`Entram ${REGRAS.convite} nuvens pra cada um.`]:null}
function calaOi(){clearInterval(giro);oi?.remove();oi=null}
function chama(){const r=ligado&&!d.fechado&&eu&&recadinho(),ja=!oi&&naSessao('nuv.oi'),quer=!ligado||d.fechado?null:eu?!r||ja&&(!r[2]||ja===r[0])?null:r:Date.now()-store.get('nuv.semOi',0)<30*24*HORA?null:amigo?['Um vizinho te chamou!',`Sua 1ª compra vem com ${estreia()} nuvens.`]:['Participe do clube!',VANTAGENS[0]];
  const k=quer?.join('|')||'';if(k===falou&&!!oi===!!quer)return;falou=k;calaOi();if(!quer)return;
  oi=Object.assign(document.createElement('div'),{className:'cb-oi',innerHTML:cola(`<button class="cb-oib" type="button"><b>${quer[0]}</b><span><span class="troca">${quer[1]}</span></span></button><button class="cb-oix" type="button" aria-label="Fechar o recado do clube">${d.X}</button>`)});
  const convida=quer[0]===CONVIDE;if(convida)store.set('nuv.chamou',Date.now());
  botao.before(oi);ajeita();if(eu)naSessao('nuv.oi',quer[0]);
  oi.firstChild.onclick=()=>{const p=eu&&!escolhido()&&situacao(saldo()).premio;calaOi();if(p)return TOQUES.usar(p.id);abre();if(convida){TOQUES.aba('ganhar');$('#convite')?.scrollIntoView({block:'center'})}};
  oi.lastChild.onclick=()=>{if(!eu)store.set('nuv.semOi',Date.now());calaOi();botao.focus({preventScroll:true})};
  // conta uma vantagem de cada vez, uma volta só, e para enquanto a pessoa está lendo
  if(!eu&&!amigo&&!calm){let i=0;const o=oi;giro=setInterval(()=>{if(document.hidden||o.matches(':hover,:focus-within'))return;i++;const x=o.querySelector('.troca'),y=x.cloneNode();y.textContent=cola(VANTAGENS[i%VANTAGENS.length]);x.replaceWith(y);if(i>=VANTAGENS.length)clearInterval(giro)},3800)}}
/** O rabinho do balão aponta pro botão, em qualquer largura. */
function ajeita(){if(!oi)return;const a=oi.getBoundingClientRect(),b=botao.getBoundingClientRect();oi.style.setProperty('--rabo',Math.max(12,Math.min(a.width-30,b.left+b.width/2-a.left-9))+'px')}
addEventListener('resize',ajeita);document.fonts?.ready.then(ajeita);
const equacao=()=>`<div class="cb-eq" role="img" aria-label="Na primeira compra, 2 dindins mais ${REGRAS.presente} nuvens de presente: 1 dindin por R$ 3 no próximo pedido"><small>Já na primeira compra:</small><span><i>${nvz().repeat(2)}</i>2 dindins</span><b>+</b><span><i>${nvz('ouro').repeat(REGRAS.presente)}</i>${REGRAS.presente} de presente</span><b>=</b><span class="pr"><i>${din(itemFixo(PRIMEIRO))}<span class="etq">R$ 3</span></i>1 no próximo</span></div>`;
function desenhaFora(){if(!ligado){calaOi();botao?.remove();faixa?.remove();botao=faixa=null;dentro='';$('.bar').classList.remove('cb');return}
  if(!botao){$('.bar').classList.add('cb');const h=$('#help');if(!h.children.length)h.innerHTML=`<span class="lg">${esc(h.textContent)}</span><span class="cu">Dúvida?</span>`;
    botao=Object.assign(document.createElement('button'),{type:'button',id:'clubeBt'});h.before(botao);
    faixa=Object.assign(document.createElement('section'),{id:'clubeFaixa'});faixa.setAttribute('aria-label','Clube da Nuv');$('#ticket').after(faixa);
    botao.onclick=()=>abre();faixa.addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;const p=eu&&!escolhido()&&situacao(saldo()).premio;if(p)TOQUES.usar(p.id);else if(b.dataset.f==='cadastro')abre('cadastro');else abre()})}
  const tipo=(eu?'':'fora')+(eu&&saldo()>visto()?'novas':''),texto=nvz(eu?'':'oi')+`<span>${eu?saldo():'Clube'}</span>`;
  if(botao.className!==tipo||botao.dataset.t!==texto){botao.className=tipo;botao.dataset.t=texto;botao.innerHTML=texto;botao.setAttribute('aria-label',eu?`Clube da Nuv: ${nuvens(saldo())}`:'Clube da Nuv: conhecer')}
  faixa.className='cb-faixa'+(eu?'':' conv');let h;
  if(!eu)h=`<div class="cb-ft">${nvz('oi')}<div><h2>${amigo?'Um vizinho te chamou pro clube':'Participe do Clube da Nuv'}</h2><p>${amigo?`É de graça, e a sua primeira compra vem com ${estreia()} nuvens de presente.`:'É de graça. Cada dindin que você compra vale 1 nuvem.'}</p></div></div>${equacao()}
    <div class="cb-fb"><button class="btn" type="button" data-f="cadastro">Quero participar</button><button class="alt" type="button" data-f="ver">Como funciona</button></div><p class="cb-livre">Só quer pedir? Pode, nem precisa de conta.</p>`;
  else{const a=agora(),n=a.livre,x=situacao(n),l=levando(n+a.vem,presente(a)),prox=situacao(n+a.vem).proximo;
    h=cola(`${x.premio?fotos(doPremio(x.premio)):nvz()}<div><h2>${esc(nome1())}, você tem ${nuvens(n)}</h2><p>${x.premio?`Já dá ${x.premio.nome}.`:a.vem?`Mais ${a.vem} esperando a gente confirmar seu pedido.`:prox?`Levando ${s1(l)}, já dá ${prox.nome}.`:''}</p>${x.proximo?`<u class="cb-barra" style="--p:${(n/x.proximo.nuvens).toFixed(3)}"></u>`:''}</div><button class="add" type="button" data-f="ver">${x.premio&&!escolhido()?'Usar':'Ver'}</button>`)}
  // igual ao que já está lá, não mexe: quem está vendo não perde a animação nem o foco
  if(h!==dentro){dentro=h;faixa.innerHTML=h;olhoF?.disconnect();if(!somou&&mexe())olhoF=aoVer(faixa.querySelectorAll('.cb-eq,.fotos'),{threshold:.6},c=>{somou=true;c.classList.add('pula')})}
  chama()}

/* ---------- abrir, fechar e trocar de tela ---------- */
// tela: abrindo | inicio | cadastro | entrar | link | conta | sabor | trocar | apagar | regras | desligado
// origem: a tela do pedido de onde a pessoa veio (itens, rever, pagamento ou ok), ou vazio. direto: foi do pedido pro sabor do prêmio
let tela='inicio',aba='premios',origem='',direto=false,antes='inicio',caindo=0,link=null,sab=null,sim=2,aberto=false,limpo='',ocupado=false;
const VAZIO={nome:'',fone:'',email:'',usuario:'',pass:'',nova:'',dia:'',mes:'',convite:'',adulto:false};let f={...VAZIO};
const naTela=()=>d.view()==='clube'&&!$('#sheet').hidden;
/** Põe o clube no histórico, pro "voltar" do celular andar uma tela por vez em vez de sair do site.
    A rolagem fica por nossa conta enquanto ele está aberto: senão o navegador desfaz o "ir pros sabores". */
function marca(){try{if(aberto)return history.replaceState({clube:1},'','?clube');limpo=location.pathname+location.search+location.hash;history.scrollRestoration='manual';history.pushState({clube:1},'','?clube');aberto=true}catch(e){}}
function abre(t='inicio'){origem=$('#sheet').hidden||d.view()==='clube'?'':d.view();direto=!!origem&&['sabor','cadastro','entrar'].includes(t);tela=t;if(t==='inicio')aba='premios';if(t==='cadastro')preenche();caindo=0;
  marca();d.mostra('clube');track('clube_abriu');if(eu)atualiza(15e3)}
/** Sai do clube pra uma tela do pedido. O endereço volta a ser o do cardápio. */
function pedido(v){vista='';if(aberto)try{history.replaceState({clube:1},'',limpo)}catch(e){}d.mostra(v)}
const temVolta=()=>!!origem||!['inicio','abrindo','desligado','link'].includes(tela);
addEventListener('popstate',()=>{try{history.scrollRestoration='auto'}catch(e){}if(!aberto)return;aberto=false;if($('#sheet').hidden)return;
  if(naTela()&&temVolta()){marca();TOQUES.voltar()}else d.fecha()});
/** O index.html avisa que a folha fechou. */
function fechou(){origem=vista='';clearInterval(troca);Object.assign(f,{pass:'',nova:''});if(aberto){aberto=false;try{history.back()}catch(e){}}}
function vai(t){tela=t;f.pass=f.nova='';d.mostra('clube')}
/** Redesenha sem sair do lugar; o foco volta pro mesmo botão. */
function pinta(){if(!naTela())return;const P=$('#panel'),y=P.scrollTop,foco=document.activeElement,a=foco?.closest?.('#panel [data-clube]'),k=a?`[data-clube="${a.dataset.clube}"]${a.dataset.v?`[data-v="${CSS.escape(a.dataset.v)}"]`:''}`:foco?.id&&P.contains(foco)?'#'+foco.id:'';
  d.renderStep();P.scrollTop=y;if(k)P.querySelector(k)?.focus({preventScroll:true})}
/** Mostra a conta nova onde ela aparece. Quem está escrevendo ou copiando o Pix fica em paz. */
function tudo(){desenhaFora();d.cartUI();if(naTela()){if(!['cadastro','entrar','link','trocar'].includes(tela))pinta()}else if(!$('#sheet').hidden&&['itens','rever'].includes(d.view()))d.renderStep()}

let lendo=null;
/** Pergunta ao banco como está a conta, se o que eu sei tem mais de "idade" ms. Devolve a resposta. */
function atualiza(idade=0){if(!eu||(Date.now()-eu.t<idade))return Promise.resolve();
  return lendo??=(async()=>{const token=eu.token,r=await rpc('club_me',{p_token:token});lendo=null;if(!aindaEh(token))return r;
    if(r?.ok){const era=JSON.stringify(eu.conta),tinha=eu.conta.card?.nuvens||0;guarda(token,r.conta);const veio=(r.conta.card?.nuvens||0)-tinha;
      if(JSON.stringify(r.conta)!==era){tudo();if(veio>0&&$('#sheet').hidden)d.fala(`${veio===1?'Caiu 1 nuvem':`Caíram ${veio} nuvens`} na sua conta!`)}}
    else if(r?.erro==='sessao'){esquece();if(naTela()&&!['regras','link'].includes(tela)){tela='entrar';toast(fraseDoErro(r));d.renderStep()}tudo()}
    return r})()}
document.addEventListener('visibilitychange',()=>{if(document.hidden||!ligado)return;if(fila.length)anota();atualiza(30e3)});
setInterval(()=>{if(!document.hidden&&ligado&&eu&&naTela()&&agora().esperando.length)atualiza(20e3)},30e3);

/** Chamado uma vez, quando a página está pronta. */
async function liga(){const senha=quero.get('senha'),quer=quero.has('clube')||senha!==null;
  if(quer&&history.state?.clube){aberto=true;limpo=location.pathname}   // recarregou a página com o clube aberto
  else if(quer||quero.has('amigo'))try{history.replaceState(null,'',quero.has('de')?`?de=${encodeURIComponent(quero.get('de'))}`:location.pathname)}catch(e){}
  if(quer)abre('abrindo');desenhaFora();
  const r=await rpc('club_on');if(r!==null){ligado=r===true;store.set('nuv.clubeOn',ligado)}
  desenhaFora();
  if(quer&&naTela())if(!ligado)vai('desligado');else if(senha)await abreLink(senha);else vai('inicio');
  if(ligado){d.cartUI();if(fila.length)anota();atualiza(60e3)}}
async function abreLink(token){const r=await rpc('club_link',{p_link:token});if(!naTela())return;
  if(r?.ok){link={token,nome:r.nome||''};return vai('link')}
  link=null;vai(eu?'inicio':'entrar');if(eu)toast(fraseDoErro(r));else diz(r?.erro==='link'?`${ERROS.link} Peça outro em “Esqueci a senha”.`:fraseDoErro(r))}

/* ---------- desenho das telas ---------- */
const VOLTA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
const PESSOA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M4 20.500c1-4.300 4-6.200 8-6.200s7 1.900 8 6.200"/></svg>';
const ONDA='<svg class="onda" viewBox="0 0 1000 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q125 -4 250 10T500 12T750 10T1000 12V26H0Z" fill="#FEF4E2"/></svg>';
const topo=(t,volta,grande,conta)=>`<div class="hd"><div class="r1">${volta?`<button class="vt" type="button" data-clube="voltar" aria-label="Voltar">${VOLTA}</button>`:''}<h2 id="pt" tabindex="-1">${t}</h2>${conta?`<button class="x eu" type="button" data-clube="conta" aria-label="Sua conta">${PESSOA}</button>`:''}<button class="x" aria-label="Fechar">${d.X}</button></div></div><div class="cb-ceu"><div class="fala${grande?' grande':''}" data-ponto="topo"></div>`;
const err=k=>`<p class="err" id="ce-${k}" role="alert"></p>`,GERAL='<p class="err cb-geral" id="ce-geral" role="alert"></p>';
const conversa=(texto,rotulo='Falar com a Nuv',cls='btn zap')=>`<a class="${cls}" href="${esc(waLink(texto))}" target="_blank" rel="noopener">${rotulo}</a>`;
const rs=t=>cola(esc(t));

/** A cartela: um lugar pra cada nuvem do próximo prêmio. As últimas "caem" chegam caindo. */
function lugares(n,{caem=0,vem=0,pres=0}={}){const k=cartela(n,vem,pres),c=k.lugares<10?5:8,tipo=i=>i<k.cheias?'':i<k.cheias+k.vem?'vem':i<k.cheias+k.vem+k.presente?'pres':'vazia';
  return`<div class="cb-lug" style="--c:${c}" role="img" aria-label="${k.cheias} de ${k.lugares} nuvens${vem?`, mais ${vem} esperando a Nuv confirmar`:''}${pres?`, mais ${pres} de presente na próxima compra`:''}">${Array.from({length:k.lugares},(_,i)=>i>=k.cheias-caem&&i<k.cheias?nvzCai(i-k.cheias+Math.min(caem,k.cheias)):nvz(tipo(i))).join('')}</div>`}
const legenda=l=>`<div class="cb-leg" aria-hidden="true">${l.map(([c,t])=>`<span>${nvz(c)}${t}</span>`).join('')}</div>`;
/** Os quatro prêmios. so: só mostra, sem saldo nem botão. */
function premios(so){const n=saldo(),no=so?null:escolhido();
  return`<div class="cb-prs${so?' so':''}">${PREMIOS.map(p=>{const{sabores:l,cor}=ARTE[p.id],da=!so&&p.nuvens<=n,meu=no?.id===p.id;
    const dentro=`<i class="q${l.length} ${cor}">${l.map((id,i)=>din(itemFixo(id),i)).join('')}${custo(p.nuvens)}${p.paga?`<span class="etq">R$ ${p.paga}</span>`:''}</i><b>${rs(p.nome)}<small>junto de ${p.junto} pagos</small></b>`;
    return da?`<button class="cb-pr da${meu?' no':''}" type="button" data-clube="${meu?'verpedido':'usar'}" data-v="${p.id}">${dentro}<span class="cb-usar">${meu?'No pedido':'Usar'}</span></button>`
      :`<div class="cb-pr">${dentro}${so?'':`<span class="cb-falta"><u style="--p:${(n/p.nuvens).toFixed(3)}"></u>${faltam(p.nuvens-n)}</span>`}</div>`}).join('')}</div>`}
const NOTA=`<p class="cb-nota">Vale qualquer sabor do dia de até R$ ${REGRAS.teto}. É um prêmio por pedido, e ele vai junto dos dindins que você paga.</p>`;
const jeito=([n,t,x])=>`<li>${custo('+'+n)}<div><b>${t}</b>${x}</div></li>`;
const naoDa=()=>`<ul class="cb-nao">${NAO_DA.map(t=>`<li>${t}</li>`).join('')}</ul>`;
const perguntas=l=>`<div class="cb-faq">${l.map(([p,r])=>`<details><summary>${p}</summary><p>${rs(r)}</p></details>`).join('')}</div>`;

/* mexe aqui e vê as nuvens entrando: quanto dá o primeiro pedido, e em quantos sai o grátis */
function simula(){const pr=estreia(),n=sim,extra=n>=REGRAS.grande?REGRAS.extra:0,v=valeDoPedido(n,pr),x=situacao(v),k=cartela(v),c=k.lugares<10?5:8,vezes=pedidosAte(n,PREMIOS[1].nuvens);
  const l=Array.from({length:k.lugares},(_,i)=>nvz(i<n+extra?'':i<v?'ouro':'vazia')).join('');
  return`<div class="cb-lug" style="--c:${c}" role="img" aria-label="${v} nuvens">${l}</div><p><b>${nuvens(v)}:</b> ${s1(n)}${extra?`, ${extra} extra por levar ${REGRAS.grande} ou mais`:''}${extra?' e ':' + '}${pr} de presente.</p>
  <p>${x.premio?`No próximo pedido, já dá <b>${rs(x.premio.nome)}</b>.`:`${faltam(x.faltam)} pra <b>${rs(x.proximo.nome)}</b>.`}</p>${vezes>1?`<p>Guardando e levando ${n} de novo, o grátis sai no ${vezes}º pedido.</p>`:''}`}
const simulador=()=>`<section class="cb-card" aria-labelledby="simT"><div class="cb-simq"><h4 id="simT">Quantos dindins no seu primeiro pedido?</h4><span class="stp"><button type="button" data-sim="-1" aria-label="Um dindin a menos"${sim>1?'':' disabled'}>−</button><b id="simN">${sim}</b><button type="button" data-sim="1" aria-label="Um dindin a mais"${sim<8?'':' disabled'}>+</button></span></div><div class="cb-simr" id="simR" role="status">${simula()}</div></section>`;

/** Os pedidos que ainda não viraram nuvem, e em que pé está cada um. */
function trilha(a){const l=[...a.esperando,...a.recusados];if(!l.length)return'';const hoje=new Date().toDateString();
  const quando=em=>{const t=new Date(em);return`${t.toDateString()===hoje?'hoje':`${t.getDate()}/${t.getMonth()+1}`}, ${t.getHours()}h${String(t.getMinutes()).padStart(2,'0')}`};
  const passo=(t,c)=>`<li${c?` class="${c}"`:''}>${t}</li>`;
  return`<h3>Seus pedidos</h3><ul class="cb-pds">${l.map(p=>{const cab=`<h4>Pedido #${esc(p.codigo)}<small>${quando(p.em)}</small></h4>`;
    if(p.status==='nao')return`<li>${cab}<p>Não virou compra, então não deu nuvem.${p.premio?' As do prêmio voltaram pra você.':''}</p>${conversa(`Oi! Meu pedido #${p.codigo} apareceu no clube como não comprado, mas eu comprei. Pode ver?`,'Foi engano? Fale com a gente','alt')}</li>`;
    const ok=p.status==='venda';
    return`<li>${cab}<ol class="cb-tri">${passo('Pedido mandado','foi')}${passo(ok?'Compra confirmada':'A Nuv confirma',ok?'foi':'ja')}${passo(p.vale?`+${nuvens(p.vale)}`:'Nuvens',ok?'ja':'')}</ol><p>${ok?'Tudo certo! Suas nuvens já estão chegando.':'A gente confirma quando o pedido virar compra, em até 1 dia.'}${p.premio?` As ${p.premio} nuvens do prêmio ficam separadas.`:''}</p>${ok?'':conversa(`Oi! Montei o pedido #${p.codigo} no site, mas não vou querer. Pode tirar?`,'Desisti desse pedido','alt')}</li>`}).join('')}</ul>`}

const TELAS={
abrindo:()=>topo('Clube da Nuv',false,true)+ONDA+'</div>',
desligado:()=>topo('Clube da Nuv',false,true)+`<h3 class="cb-tit">O clube não está aberto agora</h3><p class="cb-sub">Assim que abrir, a gente avisa por aqui.</p>${ONDA}</div><div class="nav one"><button class="btn" type="button" data-clube="pedir">Ver os sabores</button></div>`,
inicio:()=>eu?pagina():visita(),
cadastro(){const p=semDono();return topo('Criar minha conta',true)+ONDA+`</div><form class="cb-form" data-form="cadastro" novalidate>
  ${p?`<p class="cb-aviso">${nvz('ouro')}<span>O pedido #${esc(p.code)} que você acabou de mandar já entra: ele vale ${nuvens(valeDoPedido(p.pagos,estreia()))}.</span></p>`:''}
  ${campo('nome','Seu nome','autocomplete="name" autocapitalize="words"')}
  ${campo('fone','Seu WhatsApp','type="tel" inputmode="tel" autocomplete="tel" placeholder="(85) 90000-0000"','É uma conta por número.')}
  ${campo('email','Seu e-mail','type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="nome@email.com"','Também serve pra entrar.')}
  ${campoSenha('pass','Crie uma senha','new-password','Pelo menos 6 letras ou números.')}
  ${amigo?`<p class="cb-aviso">${nvz('ouro')}<span>Convite de vizinho: mais ${REGRAS.convite} nuvens na sua primeira compra.</span></p>${err('convite')}`:`<details${f.convite?' open':''}><summary>Tenho um código de convite</summary><input class="in" id="c-convite" data-cf="convite" autocomplete="off" autocapitalize="characters" maxlength="8" aria-label="Código do convite" aria-describedby="ce-convite" value="${esc(f.convite)}">${err('convite')}</details>`}
  <label class="cb-aceito"><input type="checkbox" id="c-adulto" data-cf="adulto"${f.adulto?' checked':''} aria-describedby="ce-adulto"><span>Tenho 18 anos ou mais e aceito as <button class="cb-link" type="button" data-clube="regras">regras do clube</button>. Meus dados servem pra contar as nuvens, entregar e avisar dos prêmios.</span></label>${err('adulto')}
  <div class="nav one">${GERAL}<button class="btn">Criar minha conta</button><button class="alt" type="button" data-clube="entrar">Já tenho conta</button></div></form>`},
entrar:()=>topo('Entrar',true)+ONDA+`</div><form class="cb-form" data-form="entrar" novalidate>
  ${campo('usuario','WhatsApp ou e-mail','autocomplete="username" autocapitalize="none" spellcheck="false" inputmode="email" placeholder="(85) 90000-0000"')}
  ${campoSenha('pass','Sua senha','current-password')}
  <div class="nav one">${GERAL}<button class="btn">Entrar</button><div class="cb-dois">${conversa('Oi! Esqueci a senha do Clube da Nuv. Pode me mandar um link novo?','Esqueci a senha','alt')}<button class="alt" type="button" data-clube="cadastro">Criar conta</button></div></div></form>`,
link:()=>topo('Senha nova')+ONDA+`</div><form class="cb-form" data-form="link" novalidate>${campoSenha('pass','Crie uma senha nova','new-password','Pelo menos 6 letras ou números. Da próxima vez, você entra com ela.')}
  <div class="nav one">${GERAL}<button class="btn">Salvar e entrar</button></div></form>`,
trocar:()=>topo('Trocar a senha',true)+ONDA+`</div><form class="cb-form" data-form="trocar" novalidate>${campoSenha('pass','Senha de agora','current-password')}${campoSenha('nova','Senha nova','new-password','Pelo menos 6 letras ou números.')}
  <div class="nav one">${GERAL}<button class="btn">Trocar a senha</button></div></form>`,
conta(){const c=eu.conta,linha=(t,x)=>x?`<div><dt>${t}</dt><dd>${esc(x)}</dd></div>`:'';
  return topo('Sua conta',true)+ONDA+`</div><div class="cb-corpo"><dl class="cb-dados">${linha('Nome',c.nome)}${linha('WhatsApp',mascara(c.whatsapp))}${linha('E-mail',c.email)}${linha('Entrega do último pedido',c.lugar)}${linha('No clube desde',c.desde&&dataLonga(c.desde))}</dl>
  <p class="cb-nota">Algum dado errado? ${conversa('Oi! Preciso corrigir um dado da minha conta do Clube da Nuv.','Chame no WhatsApp','cb-link')} que a gente arruma.</p>
  <div class="cb-conta">${bt('irtrocar','Trocar a senha','','alt')}${bt('sair','Sair deste aparelho','','alt')}${bt('irapagar','Sair do clube','','alt fim')}</div></div><div class="nav one">${bt('voltar','Voltar pro clube','','btn')}</div>`},
apagar:()=>topo('Sair do clube',true)+ONDA+`</div><div class="cb-corpo"><p>Você perde ${eu.conta.card?.nuvens?`as suas ${nuvens(eu.conta.card.nuvens)}`:'a sua conta'}, e a gente apaga do clube o seu nome, WhatsApp, e-mail, endereço e aniversário. Não dá pra desfazer.</p><p class="cb-nota">Quer só sair neste aparelho? Volte e toque em “Sair deste aparelho”. Suas nuvens continuam guardadas.</p></div>
  <div class="nav one">${GERAL}<button class="btn" type="button" data-clube="voltar">Continuar no clube</button><button class="alt fim" type="button" data-clube="apagar">Apagar minha conta</button></div>`,
regras:()=>topo('Regras do clube',true)+ONDA+`</div><div class="cb-corpo">${regras()}</div><div class="nav one"><button class="btn" type="button" data-clube="voltar">Entendi</button></div>`,
sabor(){const p=premioDe(sab.id),da=PREMIOS.filter(x=>x.nuvens<=saldo()),l=saboresDoPremio(d.menu()),n=contaSab();
  const preco=x=>{const v=pagaNoPremio(p,x.preco);return v?`<em class="mais">${brl(v).replace(',00','')}</em>`:'<em>grátis</em>'},det=x=>x.preco>REGRAS.teto?`<small>Passa R$ ${x.preco-REGRAS.teto} do prêmio</small>`:'';
  return topo('Escolher o prêmio',true)+ONDA+`</div><div class="cb-corpo">${da.length>1?`<div class="cb-troca" role="group" aria-label="Qual prêmio">${da.map(x=>`<button type="button" data-clube="premio" data-v="${x.id}" aria-pressed="${x===p}">${custo(x.nuvens)}${x.nome.replace(/ dindins? /,' ').replace('R$ ','R$\u00a0')}</button>`).join('')}</div>`:''}
  <ul class="cb-sab">${l.map(x=>p.dindins>1?`<li class="conta" data-id="${esc(x.id)}"><i>${din(x)}</i><span>${esc(d.curto(x))}<small>${pagaNoPremio(p,x.preco)?`+ ${brl(pagaNoPremio(p,x.preco))}`:'grátis'}</small></span>${d.contador(sab.q[x.id]||0,'data-cs',x.nome,n>=p.dindins)}</li>`
    :`<li><button class="linha1" type="button" data-clube="por" data-v="${esc(x.id)}"><i>${din(x)}</i><span>${esc(x.nome)}${det(x)}</span>${preco(x)}</button></li>`).join('')}</ul><p class="cb-nota">Ele vai junto de ${p.junto} dindins pagos no mesmo pedido.</p></div>
  ${p.dindins>1?`<div class="nav one"><button class="btn" type="button" data-clube="por"${n===p.dindins?'':' disabled'}>${n===p.dindins?'Colocar no pedido':`${n} de ${p.dindins}. ${faltam(p.dindins-n)}`}</button></div>`:''}`}
};
const contaSab=()=>Object.values(sab.q).reduce((a,b)=>a+b,0);
const regras=()=>`<ol class="cb-regras">${REGULAMENTO.map(([t,x])=>`<li><b>${t}.</b> ${rs(x)}</li>`).join('')}<li><b>Dúvidas.</b> WhatsApp ${esc(d.WHATS_MOSTRAR)}.</li></ol>`;

/** Mãos de verdade segurando dindin: duas brindam com a Nuv na abertura e duas brindam em "Chame um vizinho". */
const mao=(n,w)=>`<b><img src="dindins/mao-${n}.webp" width="${w}" height="560" alt="" decoding="async"></b>`;
const BRINDE=`<div class="cb-brinde" aria-hidden="true">${mao('morango-nutella',421)}${mao('ninho-geleia',448)}</div>`;
function visita(){return topo('Clube da Nuv',!!origem,true)+`${BRINDE}<h3 class="cb-tit">Junte nuvens e troque por dindin</h3><p class="cb-sub">É de graça, e só entra quem quer. Pra pedir, não precisa de conta.</p>${simulador()}${ONDA}</div>
  <div class="cb-corpo"><h3>O que dá pra trocar</h3>${premios(true)}${NOTA}
  <h3>Como funciona</h3><ol class="cb-lista n">${PASSOS.map(([t,x])=>`<li><div><b>${t}</b>${x}</div></li>`).join('')}</ol>
  <h3>O que dá nuvem</h3><ul class="cb-lista">${DA.map(jeito).join('')}</ul>
  <h3>O que não dá</h3>${naoDa()}
  <h3>Só pra quem é do clube</h3><ul class="cb-lista"><li>${nvz()}<div><b>Sabor novo um dia antes</b>Você pede antes de ele ir pros grupos.</div></li><li>${nvz()}<div><b>Voto no próximo sabor</b>A gente faz o que ganhar.</div></li></ul>
  <h3>Perguntas</h3>${perguntas(PERGUNTAS)}
  <button class="alt" type="button" data-clube="regras">Ler as regras completas</button></div>
  <div class="nav one"><button class="btn" type="button" data-clube="cadastro">Criar minha conta grátis</button><div class="cb-dois"><button class="alt" type="button" data-clube="entrar">Já tenho conta</button>${origem?bt('voltar','Voltar pro pedido','','alt'):bt('pedir','Só quero pedir','','alt')}</div></div>`}

const ABAS=[['premios','Prêmios'],['ganhar','Ganhar'],['extrato','Extrato'],['regras','Regras']];
function pagina(){const c=eu.conta,a=agora(),n=a.livre,x=situacao(n),pr=presente(a),vale=c.card?.vale,l=levando(n+a.vem,pr),prox=situacao(n+a.vem).proximo;
  const caixa=[...(a.vem?[['vem','esperando a Nuv confirmar']]:[]),...(pr?[['pres','de presente na próxima compra']]:[])];
  const frase=x.proximo?`${faltam(x.faltam)} ${x.faltam===1?'nuvem':'nuvens'} pra ${rs(x.proximo.nome)}`:'Você chegou no maior prêmio!';
  const depoisDele=a.vem&&situacao(n+a.vem).premio,dica=a.vem?`${a.vem===1?'Mais 1 entra':`Mais ${a.vem} entram`} quando a gente confirmar seu pedido.${depoisDele&&depoisDele!==x.premio?` Aí já dá ${rs(depoisDele.nome)}.`:''}`:!c.card?`Na primeira compra, caem ${pr} de presente. Levando ${s1(l)}, já dá ${rs(prox.nome)}.`:prox?`${pr?`Com ${pr===1?'a':'as'} ${pr} de presente, levando`:'Levando'} ${s1(l)}, você chega lá.`:'';
  return topo('Clube da Nuv',!!origem,false,true)+`<section class="cb-card" aria-label="Suas nuvens"><div class="cb-num"><b id="cbN">${n}</b><span>${n===1?'nuvem':'nuvens'}</span>${vale&&n?`<small>${n===1?'vale':'valem'} até <strong>${dataCurta(vale)}</strong></small>`:''}</div>${lugares(n,{caem:caindo,vem:a.vem,pres:pr})}${caixa.length?legenda(caixa):''}
  <p>${frase}</p>${dica?`<p>${dica}</p>`:''}</section>${ONDA}</div>
  <nav class="cb-abas" aria-label="Partes do clube">${ABAS.map(([k,t])=>`<button type="button" data-clube="aba" data-v="${k}"${k===aba?' class="on" aria-current="true"':''}>${t}</button>`).join('')}</nav>
  <div class="cb-corpo">${ABA[aba](a)}</div>
  ${proximo(x.premio)}`}
/** O próximo passo fica sempre à vista, embaixo: voltar pro pedido, usar o prêmio que já dá ou pedir. */
function proximo(premio){const c=d.calc(),um=b=>`<div class="nav one">${b}</div>`;
  if(origem)return um(bt('voltar','Voltar pro pedido','','btn'));if(d.fechado)return um(bt('pedir','Ver os sabores','','btn'));
  if(escolhido())return um(bt('verpedido',c.n+c.nk?'Ver o pedido':'Escolher os dindins','','btn'));
  return premio?`<div class="nav">${bt('pedir','Pedir dindins','','btn claro')}${bt('usar','Usar prêmio',premio.id,'btn')}</div>`:um(bt('pedir','Pedir dindins','','btn'))}
const ABA={
premios(a){const c=eu.conta;return(c.recado?`<p class="cb-rec">${nvz()}<span>${esc(c.recado)}</span></p>`:'')+trilha(a)+(a.esperando.length+a.recusados.length?'<h3>Prêmios</h3>':'')+premios()+NOTA+chamaVizinho()+enquete(c.enquete)},
ganhar(){const c=eu.conta,k=c.card||{album:[],convites:0},provou=new Set(k.album),faltou=ALBUM.filter(id=>!provou.has(id)),hoje=faltou.filter(id=>d.itemOf(id)?.disp);
  return`<ul class="cb-lista">${DA.slice(0,c.card?1:2).concat([DA[2]]).map(jeito).join('')}</ul>
  <section class="cb-bl" id="convite"><i class="cb-tim" aria-hidden="true">${mao('pudim',239)}${mao('ninho-oreo',258)}</i><h3>Chame um vizinho${custo('+'+REGRAS.convite)}</h3><p>Quando ele fizer a primeira compra, entram ${REGRAS.convite} nuvens pra você e ${REGRAS.convite} pra ele.</p>${c.codigo?`<a class="btn zap" ${zapDoConvite()}>Convidar no WhatsApp</a><p class="cb-nota">Seu código é <b>${esc(c.codigo)}</b>. Vale pra quem mora em outro apartamento e nunca comprou.${k.convites?` Já ${k.convites===1?'veio':'vieram'} ${s(k.convites,'vizinho','vizinhos')} por você.`:''}</p>`
    :'<p class="cb-nota">Seu código aparece aqui depois da sua primeira compra.</p>'}</section>
  <section class="cb-bl"><h3>Álbum da Nuv${custo('+'+REGRAS.album)}</h3><p>${faltou.length?`Você provou ${provou.size} dos ${ALBUM.length} sabores da casa. Com todos, ganha ${REGRAS.album} nuvens.`:`Álbum completo! As ${REGRAS.album} nuvens já entraram.`}</p>
    <div class="cb-alb">${ALBUM.map(id=>{const x=itemFixo(id);return`<span${provou.has(id)?' class="foi"':''}><i>${din(x)}</i>${esc(d.curto(x))}<span class="so-voz">${provou.has(id)?', já provou':', falta provar'}</span></span>`}).join('')}</div>
    ${hoje.length&&!d.fechado?bt('provar',hoje.length>1?`Pedir ${hoje.length>3?3:hoje.length} que faltam`:`Pedir ${esc(d.curto(d.itemOf(hoje[0])))}`,'','btn claro'):''}</section>
  <section class="cb-bl"><h3>Seu aniversário${custo('+'+REGRAS.aniversario)}</h3>${c.aniversario?`<p>${dataLonga(c.aniversario)}. As ${REGRAS.aniversario} nuvens entram com a sua primeira compra do mês.</p>`
    :`<p>Conte o dia, e no seu mês entram ${REGRAS.aniversario} nuvens com a primeira compra.</p><form data-form="niver" novalidate>${campoData()}<button class="btn claro">Salvar a data</button></form><p class="cb-nota">Precisa contar antes de o mês começar, e a data não muda depois de salva.</p>`}</section>`},
extrato(a){const c=eu.conta.card;return trilha(a)+(c?.extrato.length?`${a.esperando.length+a.recusados.length?'<h3>O que já entrou</h3>':''}<ul class="cb-ext">${c.extrato.map(e=>`<li><span>${esc(e.t)}<small>${dataCurta(e.d)}</small></span><b${e.n<0?' class="menos"':''}>${e.n>0?'+':'−'}${Math.abs(e.n)}</b></li>`).join('')}</ul>`:'<p>Suas nuvens vão aparecer aqui, compra por compra.</p>')
  +`<p class="cb-nota">${c?.vale?`Suas nuvens valem até ${dataLonga(c.vale)}. Cada compra renova todas.`:`As nuvens valem ${REGRAS.dias} dias depois da última compra, e cada compra renova todas.`}${c?.esperando?` Mais ${c.esperando} quando o fiado for pago.`:''}</p>`},
regras(){return`<ol class="cb-lista n">${RESUMO.map(([t,x])=>`<li><div><b>${rs(t)}</b>${rs(x)}</div></li>`).join('')}</ol>
  <h3>O que não dá nuvem</h3>${naoDa()}<h3>Perguntas</h3>${perguntas(PERGUNTAS.slice(1))}<h3>Regras completas</h3>${regras()}
  <div style="margin-top:16px">${conversa('Oi! Preciso de ajuda com o Clube da Nuv.','Falar com a Nuv','btn zap larga')}</div>`}
};
const enquete=e=>!e?'':`<section class="cb-bl"><h3>${esc(e.pergunta)}</h3><div class="cb-ops" role="radiogroup" aria-label="${esc(e.pergunta)}">${e.opcoes.map(o=>`<button type="button" role="radio" aria-checked="${e.voto===o.id}" data-clube="votar" data-v="${esc(o.id)}">${nvz(e.voto===o.id?'':'vazia')}<span>${esc(o.nome)}</span></button>`).join('')}</div><p class="cb-nota">${e.voto?'Voto guardado. ':''}${e.ate?`${e.voto?'Dá pra trocar':'Vote'} até ${dataCurta(e.ate)}.`:''}</p></section>`;

/* ---------- campos ---------- */
const dizDica=(k,t)=>t?`<p class="cb-dica" id="cd-${k}">${t}</p>`:'';
const campo=(k,rotulo,attrs,dica)=>`<label class="lbl" for="c-${k}">${rotulo}</label><input class="in" id="c-${k}" data-cf="${k}" ${attrs} value="${esc(f[k])}" aria-describedby="ce-${k}${dica?` cd-${k}`:''}">${err(k)}${dizDica(k,dica)}`;
const campoSenha=(k,rotulo,auto,dica)=>`<label class="lbl" for="c-${k}">${rotulo}</label><div class="cb-senha"><input class="in" id="c-${k}" data-cf="${k}" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" maxlength="72" aria-describedby="ce-${k}${dica?` cd-${k}`:''}">${bt('mostrar','Mostrar',k,'alt')}</div>${err(k)}${dizDica(k,dica)}`;
const campoData=()=>`<div class="cb-data"><input class="in" id="c-dia" data-cf="dia" inputmode="numeric" maxlength="2" placeholder="Dia" aria-label="Dia do aniversário" aria-describedby="ce-niver" value="${esc(f.dia)}"><select class="in" id="c-mes" data-cf="mes" aria-label="Mês do aniversário"><option value="">Mês</option>${MESES.map((m,i)=>`<option value="${i+1}"${+f.mes===i+1?' selected':''}>${m}</option>`).join('')}</select></div>${err('niver')}`;
/** Mostra os erros nos campos e leva o foco pro primeiro. e: {campo: frase} */
function erros(e){document.querySelectorAll('#panel .err[id^="ce-"]').forEach(p=>{const k=p.id.slice(3);p.textContent=e[k]||'';const c=document.getElementById('c-'+(k==='niver'?'dia':k));c?.classList.toggle('bad',!!e[k]);c?.toggleAttribute('aria-invalid',!!e[k]);if(e[k])p.closest('details')?.setAttribute('open','')});
  const k=Object.keys(e)[0];if(!k)return false;const c=document.getElementById('c-'+(k==='niver'?'dia':k));c?.focus({preventScroll:true});(c||$('#ce-'+k))?.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'});return true}
const diz=t=>erros({geral:t});
/** Aproveita o nome que a pessoa já escreveu num pedido. */
function preenche(){f.nome||=cli.nome.trim();if(!f.fone&&fone(f.usuario))f.fone=mascara(f.usuario);if(!f.email&&email(f.usuario))f.email=email(f.usuario)}

/* ---------- mandar os formulários ---------- */
async function mandando(form,faz){if(ocupado)return;ocupado=true;erros({});const b=form.querySelector('.btn:not([type=button])'),t=b.textContent;b.disabled=true;b.textContent='Só um instante…';
  try{return await faz()}finally{ocupado=false;if(b.isConnected){b.disabled=false;b.textContent=t}}}
const CAMPO={nome:'nome',whatsapp:'fone',ja_tem:'fone',email:'email',email_tem:'email',aniversario:'niver',idade:'adulto',senha:'pass',senha_fraca:'pass',convite:'convite'};
/** O banco recusou: a frase vai no campo certo, ou em cima do botão. */
const recusa=(r,troca={})=>{const k={...CAMPO,...troca}[r?.erro];erros({[k&&document.getElementById('ce-'+k)?k:'geral']:fraseDoErro(r)});return false};
/** Entrou na conta. No meio de um pedido, volta pra ele; senão, abre a página. */
function entrou(r,evento){const nova=evento==='clube_cadastro';guarda(r.token,r.conta);for(const x of fila)x.token||=r.token;guardaFila();
  if(semDono())guardaMeu({...meu,dono:r.conta.whatsapp});if(!cli.nome.trim()){cli.nome=r.conta.nome;d.saveCli()}
  track(evento);f={...VAZIO};link=null;aba='premios';calaOi();if(!nova)store.set('nuv.nuvens',saldo());   // o que a conta já tinha não é novidade neste aparelho
  if(origem&&origem!=='ok'){toast(nova?`Conta criada, ${nome1()}! Agora é só terminar o pedido.`:`Oi, ${nome1()}! Você tem ${nuvens(saldo())}.`);desenhaFora();return pedido(origem)}
  caindo=Math.max(0,saldo()-visto());vai('inicio');desenhaFora()}
/** Antes de entrar, o pedido que acabou de sair tem que estar no banco: é ele que passa a contar. */
const comPedido=async()=>{if(fila.length)await anota();return semDono()?.key||null};
const FORMS={
async cadastro(form){const e={},senha=erroSenha(f.pass,f.fone,f.email);if(f.nome.trim().length<2)e.nome=ERROS.nome;if(!fone(f.fone))e.fone=ERROS.whatsapp;if(!email(f.email))e.email=ERROS.email;if(senha)e.pass=ERROS[senha];if(!f.adulto)e.adulto=ERROS.idade;if(erros(e))return;
  await mandando(form,async()=>{const convite=amigo||f.convite.trim().toUpperCase(),r=await rpc('club_join',{p_name:f.nome.trim(),p_phone:fone(f.fone),p_email:email(f.email),p_pass:f.pass,p_adult:true,p_invite:convite||null,p_order:await comPedido()});
    if(r?.ok)return entrou(r,'clube_cadastro');
    if(r?.erro==='convite'&&amigo){amigo='';store.set('nuv.amigo',null);const pass=f.pass;d.renderStep();f.pass=$('#c-pass').value=pass;return recusa(r)}   // o código do link não vale mais: abre o campo e a pessoa decide
    if(r?.erro==='ja_tem'||r?.erro==='email_tem')f.usuario=r.erro==='ja_tem'?f.fone:f.email;   // pra "Já tenho conta" abrir com ele escrito
    return recusa(r)})},
async entrar(form){const e={};if(!usuario(f.usuario))e.usuario=ERROS.usuario;if(!f.pass)e.pass='Escreva sua senha.';if(erros(e))return;
  await mandando(form,async()=>{const r=await rpc('club_login',{p_user:usuario(f.usuario),p_pass:f.pass,p_order:await comPedido()});if(r?.ok)return entrou(r,'clube_entrou');return recusa(r,{nao_confere:'pass'})})},
async link(form){const senha=erroSenha(f.pass);if(erros(senha?{pass:ERROS[senha]}:{}))return;
  await mandando(form,async()=>{const r=await rpc('club_link_pass',{p_link:link.token,p_pass:f.pass});if(r?.ok)return entrou(r,'clube_entrou');return recusa(r)})},
async trocar(form){const e={},senha=erroSenha(f.nova,eu.conta.whatsapp,eu.conta.email);if(!f.pass)e.pass='Escreva a senha de agora.';if(senha)e.nova=ERROS[senha];if(erros(e))return;
  await mandando(form,async()=>{const t=eu.token,r=await rpc('club_pass',{p_token:t,p_old:f.pass,p_new:f.nova});if(!aindaEh(t))return;if(!r?.ok)return recusa(r,{nao_confere:'pass',senha:'nova',senha_fraca:'nova'});guarda(r.token||t,r.conta);f={...VAZIO};vai('conta');toast('Senha trocada.')})},
async niver(form){const dia=aniversario(f.dia,f.mes);if(!dia)return erros({niver:ERROS.aniversario});
  await mandando(form,async()=>{const t=eu.token,r=await rpc('club_birthday',{p_token:t,p_birthday:dia});if(!aindaEh(t))return;if(!r?.ok)return recusa(r);guarda(t,r.conta);pinta();toast('Data guardada.')})}
};

/* ---------- toques ---------- */
const irSabores=()=>{d.fecha();$('#sabores').scrollIntoView({behavior:calm?'auto':'smooth'})};
const TOQUES={
abrir(){if(d.view()!=='clube')abre()},
voltar(){if(tela==='regras'){const guardado={...f};vai(antes);f=guardado;return d.renderStep()}if(tela==='trocar'||tela==='apagar')return vai('conta');
  if(origem&&(direto||['inicio','link','desligado'].includes(tela)))return pedido(origem);vai('inicio')},
aba(v){aba=v;caindo=0;const P=$('#panel'),y=P.scrollTop;pinta();P.scrollTop=Math.min(y,$('.cb-ceu').offsetHeight)},
regras(){const guardado={...f};antes=tela;vai('regras');f=guardado},
cadastro(){if(d.view()!=='clube')return abre('cadastro');preenche();vai('cadastro')},
entrar(){if(d.view()!=='clube')return abre('entrar');f.usuario||=f.fone||f.email;vai('entrar')},
conta(){vai('conta')},irtrocar(){vai('trocar')},irapagar(){vai('apagar')},
mostrar(k,b){const i=$('#c-'+k),ver=i.type==='password';i.type=ver?'text':'password';b.textContent=ver?'Esconder':'Mostrar';i.focus()},
async sair(){const t=eu.token;esquece();rpc('club_logout',{p_token:t});vai('inicio');tudo();toast('Você saiu. Suas nuvens continuam guardadas.')},
async apagar(_,b){if(ocupado)return;ocupado=true;b.disabled=true;const r=await rpc('club_leave',{p_token:eu.token});ocupado=false;b.disabled=false;if(!r?.ok&&r?.erro!=='sessao')return diz(fraseDoErro(r));esquece();vai('inicio');tudo();toast('Conta apagada. Obrigada por ter vindo!')},
async votar(v){const t=eu.token,r=await rpc('club_vote',{p_token:t,p_option:v});if(!aindaEh(t))return;if(!r?.ok)return toast(fraseDoErro(r));guarda(t,r.conta);pinta()},
convidou(){track('clube_convidou')},
usar(v){if(d.fechado)return toast('A Nuv tá de férias. Os prêmios voltam junto com ela.');if(!d.menu().some(x=>x.disp))return toast('Hoje acabou tudo! Seu prêmio espera até amanhã.');
  sab={id:v,q:{}};if(d.view()!=='clube')return abre('sabor');direto=false;vai('sabor')},
premio(v){sab={id:v,q:{}};pinta()},
por(v){const p=premioDe(sab.id),l=v?[v]:Object.entries(sab.q).flatMap(([id,q])=>Array(q).fill(id));if(l.length!==p.dindins)return;
  d.novoPedido();poePremio({id:p.id,sabores:l,t:Date.now()});desenhaFora();d.cartUI();const x=d.calc().clube;
  if(x?.vale)return pedido(origem==='rever'?'rever':'itens');
  irSabores();d.fala(`${p.dindins>1?'Prêmios guardados':'Prêmio guardado'}! Agora ponha ${s1(x?.falta||p.junto)} pra ir junto.`)},
tirar(){poePremio(null);d.cartUI();d.renderStep()},
verpedido(){const c=d.calc();if(c.n+c.nk)return pedido('itens');irSabores()},
pedir(){d.novoPedido();irSabores()},
provar(){d.novoPedido();const provou=new Set(eu.conta.card?.album||[]);for(const id of ALBUM.filter(id=>!provou.has(id)&&d.itemOf(id)?.disp).slice(0,3))if(!d.cart.i[id])d.poe(id);pedido('itens')}
};
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-clube]');if(b){TOQUES[b.dataset.clube]?.(b.dataset.v||'',b);return}
  const q=e.target.closest('[data-cs]');if(q){const id=q.closest('li').dataset.id,v=(sab.q[id]||0)+ +q.dataset.cs;if(v>0)sab.q[id]=v;else delete sab.q[id];return d.renderStep()}
  const m=e.target.closest('[data-sim]');if(m){sim=Math.max(1,Math.min(8,sim+ +m.dataset.sim));$('#simN').textContent=sim;$('#simR').innerHTML=simula();document.querySelectorAll('#panel [data-sim]').forEach(b=>b.disabled=b.dataset.sim<0?sim===1:sim===8)}});
$('#panel').addEventListener('submit',e=>{const F=e.target.closest('[data-form]');if(!F)return;e.preventDefault();FORMS[F.dataset.form](F)});
$('#panel').addEventListener('input',e=>{const t=e.target,k=t.dataset.cf;if(!k)return;
  if(k==='adulto')f.adulto=t.checked;
  else if(k==='fone'){const fim=t.selectionEnd===t.value.length;f.fone=mascara(t.value);if(fim)t.value=f.fone}
  else f[k]=k==='dia'?t.value=t.value.replace(/\D/g,''):t.value;
  const p=document.getElementById('ce-'+(k==='dia'||k==='mes'?'niver':k));if(p?.textContent){p.textContent='';t.classList.remove('bad');t.removeAttribute('aria-invalid')}});

/* ---------- o que a Nuv diz em cada tela ---------- */
function falas(){const oi=nome1()?`Oi, ${nome1()}! `:'';
  if(tela==='abrindo')return['Abrindo o clube…','pensa','pensando'];
  if(tela==='desligado')return['Já, já eu te conto!','oiPerto','risada'];
  if(tela==='cadastro')return['É rapidinho. Quem é você?','pronta','curiosa'];
  if(tela==='entrar')return['Que bom te ver de novo!','aceno','risada'];
  if(tela==='link')return[`Oi${link.nome?`, ${primeiro(link.nome)}`:''}! Bora criar outra senha.`,'oiPerto','risada'];
  if(tela==='trocar')return['Bora trocar a senha.','joia','esperta'];
  if(tela==='conta')return['Tá tudo aqui, só você vê.','joia','esperta'];
  if(tela==='apagar')return['Vou sentir sua falta…','pronta','triste'];
  if(tela==='regras')return['Tá tudo aqui, sem letra miúda.','joia','esperta'];
  if(tela==='sabor'){const p=premioDe(sab.id),n=contaSab();return p.dindins>1?[n===p.dindins?'Fechou! Pode colocar no pedido.':n?'Mais um!':`Escolha ${p.dindins}. Pode repetir!`,'pronta','gulosa']:['Qual sabor vai ser?','pronta','gulosa']}
  if(!eu)return[amigo?'Foi um vizinho que te chamou? Adorei!':'Oi! Quer juntar nuvens comigo?','viva','risada'];
  const a=agora(),n=a.livre,x=situacao(n);
  if(caindo)return[caindo===1?'Caiu 1 nuvem nova!':`Caíram ${caindo} nuvens novas!`,'vibra','estrelas'];
  if(escolhido())return['Seu prêmio já tá no pedido!','joia','risada'];
  if(x.premio)return[`${oi}Já dá ${rs(x.premio.nome).replace(' ','\u00a0')}!`,'joia','risada'];
  if(a.vem)return[`${oi}Já, já a gente confirma seu pedido.`,'joia','risada'];
  if(!eu.conta.card)return[`${oi}Guardei ${nuvens(presente(a))} pra você.`,'oiPerto','risada'];
  return[`${oi}${x.faltam<3?'Tá quase!':`Você já tem ${nuvens(n)}.`}`,x.faltam<3?'vibra':'oiPerto','risada']}
const fala=()=>{const[t,pose,cara]=falas();return{t,onde:'topo',sempre:true,pose,cara,foto:naMao()}};
/** O que a Nuv da página diz quando a visita está parada. Tocar nela abre o clube. */
const IDEIA='Já conhece o clube? É de graça, e 5 nuvens valem 1 dindin por R$ 3.';
const ideia=()=>ligado&&!eu&&!d.fechado?IDEIA:'';

/* ---------- o movimento dos dindins ---------- */
let vista='',olho=null,olhoF=null,troca=0,vez=0,somou=false;
/** Chama `faz` uma vez por elemento, quando ele aparece e as fotos dele já carregaram (ou depois de 1,5 s). */
const mexe=()=>!calm&&!!window.IntersectionObserver;
function aoVer(l,onde,faz){const o=new IntersectionObserver(v=>v.forEach(async({target:c,isIntersecting})=>{if(!isIntersecting)return;o.unobserve(c);
    await Promise.race([Promise.all([...c.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,1500))]);faz(c)}),onde);
  l.forEach(c=>o.observe(c));return o}
/** Dentro da folha, cada cartão entra pulando na primeira vez que a tela abre: redesenhar não repete.
    Basta aparecer um pedacinho acima dos botões de baixo, senão ele ficaria vazio na cara de quem não rolou. */
function entram(P){olho?.disconnect();const k=tela+(tela==='inicio'&&eu?aba:'');if(k===vista)return;vista=k;
  if(mexe()){const l=P.querySelectorAll('.cb-pr,.cb-alb,.cb-brinde,.cb-tim');l.forEach(c=>c.classList.add('antes'));
    olho=aoVer(l,{root:P,rootMargin:`0px 0px -${P.querySelector('.nav')?.offsetHeight||0}px`},c=>c.classList.replace('antes','pula'))}
  mostraSabores()}
/** Na abertura, a Nuv mostra um sabor de cada vez, uma volta só. */
const NA_MAO=[PRIMEIRO,'ninho-geleia','maracuja','morango-nutella','ovomaltine'],naMao=()=>itemFixo(NA_MAO[vez])?.recorte;
function mostraSabores(){clearInterval(troca);vez=0;if(calm||eu||tela!=='inicio')return;
  troca=setInterval(()=>{if(document.hidden)return;if(!naTela()||tela!=='inicio'||eu){vez=0;return clearInterval(troca)}vez=(vez+1)%NA_MAO.length;d.naMao(naMao());if(!vez)clearInterval(troca)},2600)}

/** Desenha a tela da vez dentro do #panel. */
function desenha(P){if(['conta','trocar','apagar','sabor'].includes(tela)&&!eu||tela==='link'&&!link)tela='inicio';
  if(tela==='inicio'&&eu&&!caindo)caindo=Math.max(0,saldo()-visto());P.innerHTML=TELAS[tela]();entram(P);
  if(tela==='inicio'&&eu){const era=visto(),n=saldo();if(n!==era)store.set('nuv.nuvens',n);
    if(caindo&&!calm){const b=$('#cbN'),de=n-caindo;b.textContent=de;for(let i=1;i<=caindo;i++)setTimeout(()=>{if(b.isConnected)b.textContent=de+i},260+75*i+260)}
    botao?.classList.remove('novas')}}

return{liga,abre,noPedido,linha,tag,naMensagem,aviso,enviou,noCarrinho,depois,convite,desenha,fala,ideia,fechou,quer:quero.has('clube')||quero.has('senha')};
};
})(typeof window==='undefined'?globalThis:window);
