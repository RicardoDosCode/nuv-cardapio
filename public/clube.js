/* Clube da Nuv: as regras, o login e a página do clube, sem biblioteca.
   O index.html chama criaClube(...) e usa os ganchos que ela devolve. Se este arquivo não carregar, ou se o clube
   estiver desligado no painel, o cardápio funciona igual, só que sem o clube.
   O site não vê venda nem cadastro de ninguém: ele só pergunta ao banco pela conta de quem entrou (funções club_*).
   As regras são as mesmas do painel (src/lib/club-rules.ts). Mudou lá? Mude aqui e em testes/clube.test.mjs.
   Mudou este arquivo? Aumente o número do v= em clube.js?v=1, no index.html (o navegador guarda a cópia por 7 dias). */
(raiz=>{
'use strict';
/* ---------- regras ---------- */
const PREMIOS=[
  {id:'por3',nuvens:5,dindins:1,paga:3,nome:'1 dindin por R$ 3'},
  {id:'um',nuvens:9,dindins:1,paga:0,nome:'1 dindin grátis'},
  {id:'dois',nuvens:16,dindins:2,paga:0,nome:'2 dindins grátis'},
  {id:'tres',nuvens:24,dindins:3,paga:0,nome:'3 dindins grátis'}
];
const REGRAS={
  presente:2,      // nuvens na primeira compra
  grande:4,        // pedido com este tanto de dindins pagos ganha a extra
  extra:1,
  convite:3,       // pra cada um, quando o vizinho faz a primeira compra
  aniversario:5,
  album:5,         // por provar todos os sabores do álbum
  junto:2,         // o prêmio vai junto deste tanto de dindins pagos, ou mais
  teto:7,          // o prêmio cobre o sabor até este preço
  dias:90          // validade, contada da última compra
};
/** Os 8 sabores da casa, pelos ids de ITENS. */
const ALBUM=['pudim','ninho-nutella','ninho-geleia','morango-nutella','ninho-oreo','ovomaltine','maracuja','morango'];
const PRIMEIRO='pudim';   // o sabor que aparece na frente na hora de escolher o prêmio

/** Nuvens que um pedido dá. */
const valeDoPedido=(pagos,primeira=false)=>pagos>0?pagos+(pagos>=REGRAS.grande?REGRAS.extra:0)+(primeira?REGRAS.presente:0):0;
/** Quanto a pessoa paga por um dindin deste preço dentro do prêmio. */
const pagaNoPremio=(p,preco)=>preco-Math.max(0,Math.min(preco,REGRAS.teto)-p.paga);
/** O maior prêmio que já dá, o próximo e quantas nuvens faltam pra ele. */
function situacao(nuvens){const proximo=PREMIOS.find(p=>p.nuvens>nuvens);
  return{premio:PREMIOS.findLast(p=>p.nuvens<=nuvens),proximo,faltam:proximo?proximo.nuvens-nuvens:0}}
/** A cartela da página: um lugar pra cada nuvem do próximo prêmio. */
function cartela(nuvens){const lugares=(situacao(nuvens).proximo||PREMIOS.at(-1)).nuvens,cheias=Math.min(nuvens,lugares);return{lugares,cheias,sobra:nuvens-cheias}}
/** Sabores que dá pra levar no prêmio hoje: Pudim na frente, e quem passa do teto no fim. */
const saboresDoPremio=menu=>{const ordem=f=>(f.preco<=REGRAS.teto?0:2)+(f.id===PRIMEIRO?0:1);return menu.filter(f=>f.disp).sort((a,b)=>ordem(a)-ordem(b))};

/** Só os 11 números de um celular, ou vazio se não for um. Celular escrito do jeito antigo ganha o 9 da frente.
    Se já começa com 9 e tem só 8 números, faltou um: melhor perguntar do que adivinhar. */
function fone(texto){let n=String(texto).replace(/\D/g,'');if(n.length>11&&n.startsWith('55'))n=n.slice(2);
  if(/^\d\d[6-8]\d{7}$/.test(n))n=n.slice(0,2)+'9'+n.slice(2);return/^[1-9]\d9\d{8}$/.test(n)?n:''}
function mascara(texto){let n=String(texto).replace(/\D/g,'');if(n.length>11&&n.startsWith('55'))n=n.slice(2);n=n.slice(0,11);
  return n.length<3?n&&'('+n:`(${n.slice(0,2)}) ${n.slice(2,7)}${n.length>7?'-'+n.slice(7):''}`}
const OBVIAS=['0123','1234','2345','3456','4567','5678','6789','4321','9876','1212','2580'];
/** Vazio se a senha serve; senão, o mesmo código de erro do banco. */
const erroSenha=(senha,tel='')=>!/^\d{4}$/.test(senha)?'senha':/^(.)\1{3}$/.test(senha)||OBVIAS.includes(senha)||(tel&&senha===fone(tel).slice(-4))?'senha_fraca':'';
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
/** Dia e mês viram MM-DD, ou vazio se esse dia não existe. */
function aniversario(dia,mes){const d=+dia,m=+mes;if(!(d>0&&m>0&&m<=12)||d>new Date(2024,m,0).getDate())return'';return`${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
const dataCurta=ymd=>{const[m,d]=ymd.slice(-5).split('-');return`${+d}/${+m}`};
const dataLonga=ymd=>{const[m,d]=ymd.slice(-5).split('-');return`${+d} de ${MESES[m-1]}`};

/** O prêmio que já foi num pedido fica separado até o painel registrar a venda, ou por 2 dias. */
const separado=(usou,card,agora=Date.now())=>!!usou&&(card?.usados||0)<=usou.usados&&agora-usou.t<48*3600e3;

const ERROS={
  desligado:'O clube está fechado agora. Chame a gente no WhatsApp.',
  nome:'Escreva seu nome.',
  whatsapp:'Confira o número, com o DDD. Ex.: (85) 98765-4321.',
  lugar:'Escreva um endereço mais curto.',
  aniversario:'Esse dia não existe. Confira o dia e o mês.',
  idade:'Pra entrar no clube, precisa ter 18 anos e aceitar as regras.',
  senha:'A senha tem 4 números.',
  senha_fraca:'Essa é fácil de adivinhar. Escolha outra, que não seja seguida, repetida nem o fim do seu WhatsApp.',
  muitos:'Muita gente entrando ao mesmo tempo. Tente de novo daqui a pouco.',
  convite:'Esse código de convite não existe. Confira ou deixe em branco.',
  ja_tem:'Esse WhatsApp já tem conta no clube. Entre com a sua senha.',
  nao_confere:'O WhatsApp ou a senha não confere.',
  link:'Esse link já foi usado ou venceu.',
  sessao:'Entre de novo pra ver suas nuvens.',
  enquete:'Essa votação já fechou.'
};
/** O que dizer quando o banco recusa (r.erro) ou não responde (null). */
function fraseDoErro(r){if(!r)return'Sem internet agora. Confira o sinal e tente de novo.';
  if(r.erro==='travado'){const m=Math.max(1,Math.ceil(r.minutos||15)),h=Math.round(m/60);return`Muitas tentativas. Espere ${m<90?`${m} minuto${m>1?'s':''}`:`${h} horas`} ou peça um link novo no WhatsApp.`}
  return ERROS[r.erro]||'Não deu certo. Tente de novo ou chame a gente no WhatsApp.'}

/** Convite pro vizinho. Só leva o código: nada de nome, telefone ou endereço. */
const linkDoConvite=(codigo,site)=>`${site}?amigo=${encodeURIComponent(codigo)}&de=vizinho`;
const textoDoConvite=(codigo,site)=>`Entra comigo no Clube da Nuv? Cada dindin vale 1 nuvem, e nuvem vira dindin por R$ 3 ou grátis. Pelo meu convite, a sua primeira compra dá ${REGRAS.convite} nuvens pra você e ${REGRAS.convite} pra mim: ${linkDoConvite(codigo,site)}`;

const reais=v=>'R$ '+v.toFixed(2).replace('.',',');
const juntos=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
/** "1 Pudim e 2 Morango" */
const quais=sabores=>juntos([...new Set(sabores.map(f=>f.nome))].map(n=>`${sabores.filter(f=>f.nome===n).length} ${n}`));
const contaDoPremio=(p,sabores)=>Math.round(sabores.reduce((a,f)=>a+pagaNoPremio(p,f.preco),0)*100)/100;
/** A linha do prêmio na mensagem do WhatsApp. */
function linhasDoPremio(p,sabores){const paga=contaDoPremio(p,sabores);return`☁️ Prêmio do Clube da Nuv (${p.nuvens} nuvens): ${quais(sabores)}, ${paga?'por '+reais(paga):'grátis'}`}

raiz.CLUBE={PREMIOS,REGRAS,ALBUM,valeDoPedido,pagaNoPremio,contaDoPremio,situacao,cartela,saboresDoPremio,fone,mascara,erroSenha,aniversario,dataCurta,dataLonga,separado,fraseDoErro,linkDoConvite,textoDoConvite,linhasDoPremio,quais};

/* ---------- desenho ---------- */
if(typeof document==='undefined')return;
const CORPO=raiz.NUV?.CORPO||'M185 385a72 72 0 0 1-6-142a96 96 0 0 1 172-62a84 84 0 0 1 104 78a66 66 0 0 1-14 126z';
// a nuvenzinha que conta: a mesma silhueta da Nuv, pequena
document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<path id="nvzC" d="${CORPO}"/>
<g id="nvz"><use href="#nvzC" fill="#FFFDF8" stroke="#282655" stroke-width="22" stroke-linejoin="round"/><g fill="#FBB0A6"><ellipse cx="232" cy="300" rx="21" ry="14"/><ellipse cx="394" cy="300" rx="21" ry="14"/></g><g fill="#282655"><circle cx="268" cy="262" r="16"/><circle cx="358" cy="262" r="16"/></g><path d="M288 292q25 26 50 0" fill="none" stroke="#282655" stroke-width="13" stroke-linecap="round"/></g></defs></svg>`);
const nvz=(cls='',at='')=>`<svg class="nvz ${cls}" viewBox="136 122 346 288" aria-hidden="true"${at}><use href="#${cls.includes('vazia')?'nvzC':'nvz'}"/></svg>`;
// a que chega: o lugar vazio fica desenhado, e a nuvem cai em cima dele
const nvzCai=i=>`<svg class="nvz" viewBox="136 122 346 288" aria-hidden="true" style="--i:${i}"><use class="lugar" href="#nvzC"/><use class="cai" href="#nvz"/></svg>`;
const custo=n=>`<em class="cb-custo">${nvz()}${n}</em>`;

document.head.append(Object.assign(document.createElement('style'),{textContent:`
.nvz{display:block;width:100%;height:auto;overflow:visible}
.nvz.vazia,.nvz .lugar{fill:rgba(255,255,255,.55);stroke:#8E86AE;stroke-width:14;stroke-dasharray:38 26;stroke-linecap:round}
.nvz .cai{transform-origin:309px 266px;animation:cbcai .62s cubic-bezier(.35,1.45,.5,1) backwards;animation-delay:calc(var(--i)*75ms + .25s)}@keyframes cbcai{from{transform:translateY(-1500px) rotate(-24deg);opacity:0}30%{opacity:1}}
.cb-custo{display:inline-flex;align-items:center;gap:4px;font:700 17px/1 var(--fd);font-style:normal;color:var(--navy);white-space:nowrap;font-variant-numeric:tabular-nums}.cb-custo .nvz{width:27px;flex:none}
/* entrada do clube na página: o botão do topo e a faixa depois da promoção do dia */
#clubeBt{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 12px 0 9px;border:var(--traco);border-radius:14px;background:var(--cream);color:var(--navy);font:700 17px/1 var(--fd);font-variant-numeric:tabular-nums;box-shadow:0 3px 0 var(--navy);touch-action:manipulation;transition:transform .1s,box-shadow .1s}
#clubeBt:active{transform:translateY(2px);box-shadow:0 1px 0 var(--navy)}#clubeBt .nvz{width:29px}#clubeBt.novas{background:var(--gold)}
.help .cu{display:none}
@media (max-width:430px){.bar.cb b{font-size:18px;line-height:.98;width:min-content}.bar.cb .help .lg{display:none}.bar.cb .help .cu{display:inline}}
@media (max-width:340px){#clubeBt.fora span{display:none}#clubeBt.fora{padding:0 7px}}
.cb-faixa{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:24px;padding:13px 14px 15px 13px;background:var(--lilac);color:var(--navy);border:3px solid var(--navy);border-radius:20px;box-shadow:5px 5px 0 var(--navy)}
.cb-faixa>.nvz{width:58px}.cb-faixa h2{font:700 20px/1.12 var(--fd)}.cb-faixa p{margin:2px 0 0;font:500 15px/1.35 var(--fb);color:var(--ink)}.cb-faixa .add{width:auto;padding:0 15px}
@media (max-width:350px){.cb-faixa{grid-template-columns:auto minmax(0,1fr)}.cb-faixa>.nvz{width:48px}.cb-faixa .add{grid-column:1/-1;width:100%}}
@media (min-width:760px){.cb-faixa{padding:18px 24px 20px;gap:20px}.cb-faixa>.nvz{width:84px}.cb-faixa h2{font-size:27px}.cb-faixa p{font-size:17px}.cb-faixa .add{min-height:52px;padding:0 26px;font-size:18px}}
/* a página do clube: a mesma folha do pedido, só que inteira e com o céu em cima */
#panel.clube{height:100dvh;max-height:100dvh;border-width:0;border-radius:0;display:flex;flex-direction:column}
#panel.clube>*{flex:none}
.vt{display:grid;place-items:center;width:44px;height:44px;margin-left:-13px;padding:0;color:inherit}.vt svg{width:25px}
#panel.clube .hd,#panel.clube .cb-ceu{background:var(--sky);color:#fff}#panel.clube .hd{padding-top:max(12px,env(safe-area-inset-top))}
#panel.clube .hd :focus-visible,#panel.clube .cb-ceu>:focus-visible{outline-color:var(--gold)}
.cb-ceu{position:relative;margin:0 -18px;padding:0 18px 34px}
.cb-ceu>.onda{position:absolute;left:0;bottom:-1px;width:100%;height:26px;display:block}
.cb-ceu .fala{margin:4px 0 0;position:relative;z-index:1}.cb-ceu .fala .ass{margin-bottom:-9px}.cb-ceu .fala .balao{margin-bottom:26px}
.cb-ceu .fala.grande{gap:15px;margin:2px 0 4px}.cb-ceu .fala.grande .ass{width:min(196px,54%);margin:0}.cb-ceu .fala.grande .balao{margin:0}
.cb-tit{font:700 30px/1.06 var(--fd);text-align:center}.cb-ceu>.cb-sub{margin:7px auto 0;max-width:34ch;text-align:center;text-wrap:balance;font:500 16px/1.4 var(--fb)}
.cb-card{position:relative;padding:14px 14px 13px;background:var(--paper);color:var(--navy);border:3px solid var(--navy);border-radius:22px;box-shadow:5px 5px 0 var(--navy)}
.cb-num{display:flex;align-items:baseline;gap:7px;font:700 21px/1 var(--fd)}.cb-num b{font-size:46px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}.cb-num small{margin-left:auto;text-align:right;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-num strong{color:var(--navy)}
.cb-lug{display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:7px 6px;max-width:calc(var(--c)*66px);margin:11px 0 10px}
.cb-card>p{margin:0;font:600 17px/1.25 var(--fd)}.cb-card>p+p{margin-top:7px;font:500 14px/1.4 var(--fb);color:var(--soft)}
.cb-card .alt{width:auto;min-height:44px;display:inline-flex;margin-bottom:-8px;padding:0;font-size:15px}
.cb-abas{position:sticky;top:66px;z-index:2;display:flex;justify-content:space-between;gap:6px;margin:0 -18px;padding:0 18px;background:var(--cream);border-bottom:3px solid var(--navy)}
.cb-abas button{min-height:52px;padding:0 5px;font:600 17px var(--fd);color:var(--soft);white-space:nowrap}.cb-abas .on{color:var(--navy);box-shadow:inset 0 -5px 0 var(--sky)}.cb-abas button:focus-visible{outline-offset:-4px}
.cb-corpo{padding:18px 0 34px}.cb-corpo>:first-child{margin-top:0}
.cb-corpo h3,.cb-bl h3{font:700 23px/1.12 var(--fd);color:var(--ink)}.cb-corpo>h3{margin:28px 0 11px}
:where(.cb-corpo,.cb-form) p{margin:0;font:500 16px/1.45 var(--fb)}#panel .cb-nota{margin-top:12px;font-size:15px;color:var(--soft)}
/* prêmios */
.cb-prs{display:grid;grid-template-columns:1fr 1fr;gap:16px 14px}
.cb-pr{isolation:isolate;display:grid;grid-template-rows:104px 1fr auto;padding:0;background:var(--paper);color:var(--navy);border:3px solid var(--navy);border-radius:20px;overflow:hidden;text-align:center}
.cb-pr.da{box-shadow:0 5px 0 var(--navy);touch-action:manipulation;transition:transform .1s,box-shadow .1s}.cb-pr.da:active{transform:translateY(3px);box-shadow:0 2px 0 var(--navy)}
.cb-pr>i{position:relative;display:block;overflow:hidden;border-bottom:3px solid var(--navy);background:var(--f)}
.cb-pr .bag{position:absolute;left:50%;top:9px;width:62px;margin-left:-31px;transform-origin:50% 130%;transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.cb-pr .q2 .bag:nth-of-type(1){transform:rotate(-13deg)}.cb-pr .q2 .bag:nth-of-type(2){transform:rotate(13deg)}
.cb-pr .q3 .bag:nth-of-type(1){transform:rotate(-24deg)}.cb-pr .q3 .bag:nth-of-type(3){transform:rotate(24deg)}.cb-pr .q3 .bag:nth-of-type(2){z-index:1}
.cb-pr .cb-custo{position:absolute;z-index:2;left:0;top:0;padding:4px 9px 5px 6px;background:var(--paper);border:solid var(--navy);border-width:0 2.5px 2.5px 0;border-radius:0 0 13px 0}
.cb-pr .etq{position:absolute;z-index:2;right:7px;bottom:9px;padding:4px 8px 5px;background:var(--gold);border:2.5px solid var(--navy);border-radius:10px;font:700 18px/1 var(--fd);transform:rotate(-7deg)}
.cb-pr>b{display:grid;place-items:center;padding:10px 8px 8px;font:700 18px/1.12 var(--fd);text-wrap:balance}
.cb-usar{display:grid;place-items:center;min-height:44px;background:var(--sky);color:#fff;border-top:var(--traco);font:700 17px/1 var(--fd)}.cb-pr.da:hover .cb-usar{background:#0060CB}.cb-pr.no .cb-usar{background:var(--green)}
.cb-falta{display:block;padding:0 13px 13px;font:600 15px/1.2 var(--fd);color:var(--soft)}.cb-falta u{display:block;height:8px;margin-bottom:7px;border-radius:8px;background:linear-gradient(90deg,var(--sky) calc(var(--p)*100%),#DCD3E6 0)}
.cb-prs.so .cb-pr{grid-template-rows:104px 1fr}.cb-prs.so .cb-pr>b{padding-bottom:12px}
/* blocos */
.cb-bl{margin-top:18px;padding:15px 15px 17px;background:var(--paper);border:3px solid var(--navy);border-radius:20px}
.cb-bl h3{display:flex;justify-content:space-between;align-items:center;gap:10px}.cb-bl .cb-custo{padding:4px 9px 5px 6px;background:#fff;border:2.5px solid var(--navy);border-radius:12px;font-size:18px}
.cb-bl>p{margin-top:6px}.cb-bl .btn{width:100%;margin-top:14px;padding:0 12px}.cb-bl b{font-weight:700}
.cb-rec{display:grid;grid-template-columns:44px 1fr;gap:12px;align-items:center;margin-bottom:18px;padding:11px 14px 12px 11px;background:var(--gold);border:3px solid var(--navy);border-radius:18px;font:600 16px/1.3 var(--fd)}
.cb-ops{display:grid;gap:9px;margin-top:12px}.cb-ops button{display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;min-height:52px;padding:6px 13px;border:2.5px solid #9C94B8;border-radius:14px;background:#fff;text-align:left;font:700 17px/1.2 var(--fd)}
.cb-ops [aria-checked=true]{border-color:var(--navy);background:#E3F0FE;box-shadow:3px 3px 0 var(--navy)}
.cb-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:12px 9px;margin-top:14px}
.cb-alb span{display:block;text-align:center;font:600 13px/1.15 var(--fd);color:var(--soft)}.cb-alb i{display:grid;place-items:center;aspect-ratio:1;margin-bottom:5px;overflow:hidden;border:2.5px dashed #8E86AE;border-radius:14px;background:#EDE8F5}
.cb-alb img{width:100%;height:100%;object-fit:cover}.cb-alb .bag{height:88%;width:auto}.cb-alb i>*{filter:grayscale(1);opacity:.32}
.cb-alb .foi{color:var(--navy)}.cb-alb .foi i{border:2.5px solid var(--navy);background:#9FCBF7}.cb-alb .foi i>*{filter:none;opacity:1}
.cb-data{display:grid;grid-template-columns:84px 1fr;gap:10px;margin-top:12px}.cb-data+.err+.btn{margin-top:12px}
select.in{appearance:none;-webkit-appearance:none;padding-right:38px;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23131736' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 9l7 7 7-7'/%3E%3C/svg%3E") no-repeat right 12px center/19px}
.cb-ext{margin:0;padding:0 14px;list-style:none;background:var(--paper);border:3px solid var(--navy);border-radius:18px}
.cb-ext li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 0;font:700 16px/1.25 var(--fd)}.cb-ext li+li{border-top:2px solid #EAE3F2}
.cb-ext small{display:block;margin-top:2px;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-ext b{font-size:20px;font-variant-numeric:tabular-nums;color:#0F6B3B}.cb-ext .menos{color:var(--soft)}
.cb-faq{padding:0 15px;background:var(--paper);border:3px solid var(--navy);border-radius:18px}.cb-faq details+details{border-top:2px solid #EAE3F2}
.cb-faq summary{justify-content:space-between;gap:12px;min-height:54px;padding:8px 0;font:700 17px/1.2 var(--fd);text-decoration:none;list-style:none}.cb-faq summary::-webkit-details-marker{display:none}
.cb-faq summary::after{content:"";flex:none;width:11px;height:11px;margin:-5px 4px 0 0;border:solid var(--navy);border-width:0 3px 3px 0;border-radius:2px;transform:rotate(45deg);transition:transform .18s}.cb-faq [open] summary::after{transform:translateY(5px) rotate(225deg)}
.cb-faq p{padding:0 0 14px;font-size:15px;color:var(--ink)}.cb-faq p+p{margin-top:-6px}
.cb-regras{margin:0;padding:0 0 6px 24px;font:500 15px/1.5 var(--fb)}.cb-regras li{padding-left:4px}.cb-regras li+li{margin-top:9px}.cb-regras b{font:700 16px/1.3 var(--fd)}
.cb-lista{margin:0;padding:0;list-style:none;display:grid;gap:13px}.cb-lista li{display:grid;grid-template-columns:62px 1fr;gap:13px;align-items:center;font:500 16px/1.35 var(--fb)}.cb-lista b{display:block;font:700 18px/1.2 var(--fd)}.cb-lista .cb-custo{justify-self:start;font-size:20px}
.cb-lista.n{counter-reset:p}.cb-lista.n li{grid-template-columns:28px 1fr;align-items:start}.cb-lista.n li::before{counter-increment:p;content:counter(p);font:700 28px/1 var(--fd);color:var(--sky)}
.cb-conta{display:grid}.cb-conta .alt{justify-content:flex-start}
#panel .alt.fim{color:var(--red)}.larga{width:100%}
/* formulários */
#panel.clube .cb-form{flex:1 0 auto;display:flex;flex-direction:column;padding-top:6px}.cb-form .lbl:first-child{margin-top:10px}
.cb-onde{display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px}.cb-onde label{display:grid;place-items:center;min-height:52px;padding:5px;border:3px solid #9C94B8;border-radius:15px;background:var(--paper);font:700 15px/1.1 var(--fd);text-align:center;cursor:pointer}
.cb-onde input{position:absolute;opacity:0;pointer-events:none}.cb-onde :checked+span{color:var(--navy)}.cb-onde label:has(:checked){border-color:var(--navy);background:#E3F0FE;box-shadow:0 3px 0 var(--navy)}.cb-onde label:has(:focus-visible){outline:3px solid var(--sky);outline-offset:2px}
.cb-pin{position:relative;display:grid;grid-template-columns:repeat(4,62px) 1fr;gap:9px;align-items:center}
.cb-pin input{position:absolute;inset:0 auto 0 0;width:275px;height:64px;padding:0;border:0;background:none;color:transparent;caret-color:transparent;outline:0;font-size:16px}
.cb-pin i{display:grid;place-items:center;height:64px;border:3px solid var(--navy);border-radius:16px;background:#fff;font:700 28px/1 var(--fd);font-style:normal;pointer-events:none;position:relative}
.cb-pin i .nvz{width:40px;animation:brotar .22s cubic-bezier(.3,1.6,.5,1)}.cb-pin input:focus~i.vem{box-shadow:0 0 0 4px var(--gold)}.cb-pin input.bad~i{border-color:var(--red)}
.cb-pin .alt{position:relative;width:auto;padding:0 4px;font-size:15px}
.cb-aceito{display:grid;grid-template-columns:26px 1fr;gap:12px;align-items:start;margin-top:20px;font:500 15px/1.45 var(--fb);cursor:pointer}.cb-aceito input{width:25px;height:25px;margin:0;accent-color:var(--sky)}
.cb-link{padding:0;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.cb-aviso{margin-top:14px;padding:10px 13px;border:2.5px solid var(--navy);border-radius:14px;background:#E3F0FE;font:600 15px/1.35 var(--fd)}
.cb-geral{padding:0 0 9px;margin:0;text-align:center}.cb-codigo{display:flex;justify-content:center;gap:9px;margin:13px 0 14px}.cb-codigo i{display:grid;place-items:center;width:52px;height:62px;border:3px solid var(--navy);border-radius:14px;background:#fff;font:700 32px/1 var(--fd);font-style:normal}
#panel.clube .nav{margin-top:auto}
/* sabor do prêmio */
.cb-troca{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:9px;margin-bottom:14px}.cb-troca button{display:grid;justify-items:center;gap:4px;align-content:center;min-height:64px;padding:6px;border:2.5px solid #9C94B8;border-radius:14px;background:var(--paper);font:700 14px/1.1 var(--fd)}.cb-troca [aria-pressed=true]{border-color:var(--navy);background:#E3F0FE;box-shadow:0 3px 0 var(--navy)}
.cb-sab{margin:0;padding:0;list-style:none;display:grid;gap:11px}.cb-sab .conta,.cb-sab button.linha1{display:grid;grid-template-columns:66px minmax(0,1fr) auto;gap:13px;align-items:center;width:100%;padding:0 14px 0 0;text-align:left;font:700 18px/1.15 var(--fd)}
.cb-sab li>span{padding:6px 0}.cb-sab li{overflow:hidden;background:var(--paper);border:3px solid var(--navy);border-radius:17px}.cb-sab .conta{padding-right:10px;grid-template-columns:66px minmax(0,1fr) 116px}
.cb-sab i{display:grid;place-items:center;align-self:stretch;min-height:66px;overflow:hidden;border-right:3px solid var(--navy);background:#9FCBF7}.cb-sab img{width:100%;height:100%;max-height:72px;object-fit:cover}.cb-sab .bag{height:58px}
.cb-sab small{display:block;margin-top:2px;font:500 14px/1.3 var(--fb);color:var(--soft)}.cb-sab em{font:700 16px/1 var(--fd);color:#0F6B3B}.cb-sab em.mais{color:#0062CC}
/* o clube dentro do pedido */
.cb-ped{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin-top:14px;padding:10px 11px 12px 12px;background:var(--lilac);border:3px solid var(--navy);border-radius:16px;font:600 16px/1.25 var(--fd)}
.cb-ped>.nvz{width:42px}.cb-ped small{display:block;margin-top:2px;font:500 14px/1.35 var(--fb);color:var(--ink)}.cb-ped .add{width:auto;padding:0 14px}.cb-ped .alt{width:auto;min-width:48px;min-height:44px;padding:0 4px;font-size:15px}
.cb-ped.tem{background:var(--paper)}.cb-ped .fotos{display:flex}.cb-ped .fotos span{display:grid;place-items:center;width:46px;height:46px;overflow:hidden;border:2.5px solid var(--navy);border-radius:12px;background:#9FCBF7}.cb-ped .fotos span+span{margin-left:-20px}.cb-ped .fotos img{width:100%;height:100%;object-fit:cover}.cb-ped .fotos .bag{height:38px}
.done .cb-ped{margin:0}
@media (max-width:350px){.cb-tit{font-size:26px}.cb-num b{font-size:40px}.cb-abas button{font-size:16px;padding:0 2px}.cb-pin{grid-template-columns:repeat(4,49px) 1fr;gap:6px}.cb-pin input{width:214px}.cb-pin .alt{padding:0}.cb-sab .conta{grid-template-columns:54px minmax(0,1fr) 104px;gap:9px;padding-right:7px;font-size:16px}.cb-pr>b{font-size:16px}.cb-pr .bag{width:54px;margin-left:-27px}.cb-onde label{font-size:14px;letter-spacing:-.01em}.cb-ped{gap:9px}.cb-ped>.nvz{width:34px}}
@media (min-width:760px){#panel.clube{height:min(860px,92dvh);max-height:92dvh;border-width:3px;border-radius:24px}#panel.clube .hd{padding-top:14px}.cb-pr{grid-template-rows:124px 1fr auto}.cb-prs.so .cb-pr{grid-template-rows:124px 1fr}.cb-pr .bag{width:74px;margin-left:-37px}}
`}));

/* ---------- textos ---------- */
const REGULAMENTO=[
  ['Quem participa','Qualquer cliente com 18 anos ou mais. É grátis, com uma conta por número de WhatsApp. A família pode usar a mesma conta.'],
  ['Como ganhar nuvens',`Cada dindin pago vale 1. A primeira compra no clube dá ${REGRAS.presente} de presente. Pedido com ${REGRAS.grande} dindins ou mais dá ${REGRAS.extra} extra. O mês do aniversário dá ${REGRAS.aniversario}. Provar os ${ALBUM.length} sabores da casa dá ${REGRAS.album}, uma vez só.`],
  ['Convite',`Quando o vizinho que você chamou faz a primeira compra, cada um ganha ${REGRAS.convite} nuvens. Ele precisa morar em outro apartamento e nunca ter comprado na Nuv.`],
  ['Quando elas entram','Em até 1 dia depois do pedido pago. Valem a partir do próximo pedido.'],
  ['Prêmios',PREMIOS.map(p=>`${p.nuvens} nuvens: ${p.nome}.`).join(' ')],
  ['Como usar',`Um prêmio por pedido, junto de ${REGRAS.junto} dindins pagos ou mais. Vale qualquer sabor do dia de até R$ ${REGRAS.teto}. Pra um sabor mais caro, é só pagar a diferença.`],
  ['Validade',`As nuvens valem por ${REGRAS.dias} dias depois da última compra, e cada compra renova todas. A Nuv avisa antes de vencer.`],
  ['Aniversário',`Vale pra quem entrou antes do mês do aniversário e comprou nos últimos ${REGRAS.dias} dias. A data não muda depois de salva.`],
  ['Prêmio não vira dinheiro','E não passa pra outra conta. Pedido cancelado devolve o prêmio e tira as nuvens dele.'],
  ['Mudanças','Se uma regra mudar ou o clube acabar, a Nuv avisa 30 dias antes no cardápio. Até lá, dá pra usar as nuvens que você já tem.'],
  ['Conta falsa ou compra inventada','Perde as nuvens, depois de uma conversa.'],
  ['Seus dados','A Nuv guarda nome, WhatsApp, apartamento, compras e, se você quiser dizer, o aniversário. Serve pra contar as nuvens, entregar e avisar dos prêmios. Ninguém mais recebe esses dados. Pra ver, corrigir ou apagar, fale no WhatsApp ou toque em “Sair do clube”.']
];
const PERGUNTAS=[
  ['Comprei e a nuvem não apareceu','Ela entra em até 1 dia depois do pedido pago. Se passou disso, chame a gente e diga o dia da compra.'],
  ['Comprei sem usar o site. Conta?','Conta. Vale pedido pelo WhatsApp e compra na barraca também. É só dizer que você é do clube.'],
  ['Como uso um prêmio?',`Toque em Usar, escolha o sabor e ponha junto ${REGRAS.junto} dindins ou mais. O prêmio vai escrito no pedido do WhatsApp.`],
  ['As nuvens vencem?',`Só se você passar ${REGRAS.dias} dias sem comprar. Cada compra renova todas, e a gente avisa antes.`],
  ['A família pode usar a mesma conta?','Pode. É uma conta por número de WhatsApp, e quem mora com você pode comprar nela.']
];

/* ---------- a página, o login e o prêmio no pedido ---------- */
/** d: as peças do index.html que o clube usa. Devolve os ganchos que ele chama. */
raiz.criaClube=d=>{
const{$,esc,brl,store,calm,track,toast,waLink,cli}=d,quero=new URLSearchParams(location.search);
const s=(n,um,mais)=>`${n} ${n===1?um:mais}`,nuvens=n=>s(n,'nuvem','nuvens'),faltam=n=>`${n===1?'Falta':'Faltam'} ${n}`;
const premioDe=id=>PREMIOS.find(p=>p.id===id),itemFixo=id=>d.itemOf(id)||d.ITENS.find(f=>f.id===id);
const nome1=()=>{const n=(eu?.conta.nome||'').trim().split(/\s+/)[0]||'';return n.charAt(0).toUpperCase()+n.slice(1)};

/** Chama uma função do banco. null: sem internet ou o banco não respondeu. */
async function rpc(nome,args={}){const freio=new AbortController(),t=setTimeout(()=>freio.abort(),9000);
  try{const r=await fetch(d.PAINEL.url.replace(/\/$/,'')+'/rest/v1/rpc/'+nome,{method:'POST',signal:freio.signal,headers:{apikey:d.PAINEL.chave,Authorization:'Bearer '+d.PAINEL.chave,'Content-Type':'application/json'},body:JSON.stringify(args)});
    const texto=await r.text();return r.ok?texto?JSON.parse(texto):{ok:true}:null}catch(e){return null}finally{clearTimeout(t)}}

/* ---------- o que este aparelho lembra ---------- */
let ligado=store.get('nuv.clubeOn',false)===true;         // a última resposta do banco vale até chegar a nova
let eu=(c=>c?.token&&c.conta?c:null)(store.get('nuv.clube',null));   // {token, conta, t}
let escolha=store.get('nuv.premio',null);                 // o prêmio que vai neste pedido: {id, sabores, t}
let usou=store.get('nuv.usou',null);                      // o que já foi num pedido e o painel ainda não registrou
let amigo=(a=>a?.c&&Date.now()-a.t<60*864e5?a.c:'')(store.get('nuv.amigo',null));
{const c=(quero.get('amigo')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(c){amigo=c;store.set('nuv.amigo',{c,t:Date.now()})}}
const guarda=(token,conta)=>{eu={token,conta,t:Date.now()};store.set('nuv.clube',eu)};
const poePremio=e=>{escolha=e;store.set('nuv.premio',e)};
function esquece(){eu=null;usou=null;poePremio(null);for(const k of['nuv.clube','nuv.usou','nuv.nuvens'])store.set(k,null)}

const SEM={nuvens:0,esperando:0,vale:null,usados:0,album:[],extrato:[]},card=()=>({...SEM,...eu?.conta.card});
const ativo=()=>eu?.conta.status==='ativo',novo=()=>eu?.conta.status==='novo';
const reservado=()=>ativo()&&separado(usou,card())?usou:null;
/** Nuvens que dá pra usar agora: as que foram num pedido a caminho já não contam. */
const saldo=()=>Math.max(0,card().nuvens-(reservado()?.nuvens||0));
const escolhido=()=>{const p=escolha&&Date.now()-escolha.t<72*3600e3&&premioDe(escolha.id);return p&&ativo()&&p.nuvens<=saldo()?p:null};
/** Primeira compra de quem está vendo: null quando o site não tem como saber. */
const estreia=()=>ativo()?!card().extrato.length:null;

/* ---------- o prêmio no pedido ---------- */
/** O prêmio que vai neste pedido, ou null. pagos: dindins pagos. Ele vai por fora: não conta pra promoção do dia. */
function noPedido(pagos){const p=ligado&&!d.fechado&&escolhido();if(!p)return null;
  const fora=escolha.sabores.find(id=>!d.itemOf(id)?.disp);if(fora||escolha.sabores.length!==p.dindins)return{p,acabou:itemFixo(fora)||{nome:'sabor'},vale:false,paga:0,falta:0,sabores:[]};
  const sabores=escolha.sabores.map(d.itemOf),falta=Math.max(0,REGRAS.junto-pagos);
  return{p,sabores,falta,vale:!falta,paga:falta?0:contaDoPremio(p,sabores),cheio:sabores.reduce((a,f)=>a+f.preco,0)}}
const precoDoPremio=x=>x.paga?brl(x.paga):'grátis';
const pagosDe=c=>c.leva;
const linha=c=>c.clube?.vale?`<div class="d"><span>${esc(quais(c.clube.sabores))} do clube</span><span><s>${brl(c.clube.cheio)}</s> ${precoDoPremio(c.clube)}</span></div>`:'';
const tag=c=>c.clube?.vale?' <em>+ prêmio</em>':'';
/** Linhas da mensagem do WhatsApp. */
const naMensagem=c=>c.clube?.vale?linhasDoPremio(c.clube.p,c.clube.sabores):'';
const noFim=()=>ligado&&novo()?`☁️ Quero entrar no Clube da Nuv. Meu código é ${eu.conta.conferir}`:'';
/** O pedido foi pro WhatsApp: o prêmio fica separado até o painel registrar a venda. */
function enviou(c,pedido){if(!c.clube?.vale)return;track('clube_premio',c.clube.p.id);usou={id:c.clube.p.id,nuvens:c.clube.p.nuvens,pedido,usados:card().usados,t:Date.now()};store.set('nuv.usou',usou);poePremio(null);desenhaFora()}
const fotos=l=>`<span class="fotos" aria-hidden="true">${l.map(f=>`<span>${d.art(f)}</span>`).join('')}</span>`;
const ped=(cls,ini,texto,mais,botao)=>`<div class="cb-ped ${cls}">${ini}<div>${texto}${mais?`<small>${mais}</small>`:''}</div>${botao}</div>`;
const bt=(acao,texto,v='',cls='add')=>`<button class="${cls}" type="button" data-clube="${acao}"${v?` data-v="${v}"`:''}>${texto}</button>`;
/** O clube dentro da folha do pedido: o prêmio escolhido, o que dá pra usar e quanto este pedido vale. */
function noCarrinho(c){if(!ligado||d.fechado)return'';const n=pagosDe(c),v=n?`Este pedido vale ${nuvens(valeDoPedido(n,estreia()===true))}`:'';
  if(!eu)return n?ped('',nvz(),`${v} no clube`,amigo?`Mais ${REGRAS.presente} de presente e ${REGRAS.convite} do convite, se for sua primeira compra.`:`Mais ${REGRAS.presente} de presente, se for sua primeira compra.`,bt('abrir','Entrar')):'';
  if(novo())return ped('',nvz(),v||'Seu cadastro no clube',`Seu código ${esc(eu.conta.conferir)} vai junto na mensagem, e a gente confirma sua conta.`,'');
  const x=c.clube,s=situacao(saldo());
  if(x?.acabou)return ped('',nvz(),`O ${esc(x.acabou.nome)} acabou`,'Escolha outro sabor pro seu prêmio.',bt('usar','Trocar',x.p.id));
  if(x)return ped(x.vale?'tem':'',fotos(x.sabores),`${esc(quais(x.sabores))}, ${x.vale?precoDoPremio(x):x.p.paga?'por R$ 3':'grátis'}`,x.vale?`Prêmio do clube, ${x.p.nuvens} nuvens`:`Ponha mais ${s1(x.falta)} pra ele ir junto.`,bt('tirar','Tirar','','alt'))+(v?`<p class="sure">${v}.</p>`:'');
  if(s.premio)return ped('',nvz(),`Você tem ${nuvens(saldo())}. Já dá ${s.premio.nome}`,v&&v+'.',bt('usar','Usar',s.premio.id));
  return v?ped('',nvz(),v,`Com ele, você chega a ${saldo()+valeDoPedido(n,estreia())}.`,''):''}
const s1=n=>s(n,'dindin','dindins');
/** Na tela final, depois de mandar o pedido. */
function depois(u){if(!ligado)return'';const n=Object.values(u.i).reduce((a,q)=>a+q,0)+u.k.reduce((a,x)=>a+Object.values(x.sab||{}).reduce((b,q)=>b+q,0)*x.q,0);if(!n)return'';
  if(!eu)return ped('',nvz(),`Este pedido vale ${nuvens(valeDoPedido(n))} no clube`,'Entre agora pra ele já contar.',bt('abrir','Entrar'));
  if(novo())return ped('',nvz(),'Seu código foi na mensagem','Quando a gente confirmar, suas nuvens aparecem no clube.',bt('abrir','Ver'));
  const vem=valeDoPedido(n,estreia()===true),depoisDele=situacao(saldo()+vem).premio;
  return ped('',nvz(),`${nuvens(vem)} a caminho`,`${vem===1?'Ela entra':'Elas entram'} em até 1 dia depois do pagamento${depoisDele?`, e aí já dá ${depoisDele.nome}`:''}.`,bt('abrir','Ver'))}

/* ---------- na página do cardápio: o botão do topo e a faixa ---------- */
let botao=null,faixa=null;
function desenhaFora(){if(!ligado){botao?.remove();faixa?.remove();botao=faixa=null;$('.bar').classList.remove('cb');return}
  if(!botao){$('.bar').classList.add('cb');const h=$('#help');if(!h.children.length)h.innerHTML=`<span class="lg">${esc(h.textContent)}</span><span class="cu">Dúvida?</span>`;
    botao=Object.assign(document.createElement('button'),{type:'button',id:'clubeBt'});h.before(botao);
    faixa=Object.assign(document.createElement('section'),{className:'cb-faixa',id:'clubeFaixa'});faixa.setAttribute('aria-label','Clube da Nuv');$('#ticket').after(faixa);
    botao.onclick=()=>abre();faixa.addEventListener('click',e=>{if(!e.target.closest('button'))return;const p=ativo()&&!escolhido()&&situacao(saldo()).premio;if(p)TOQUES.usar(p.id);else abre()})}
  const n=saldo(),x=situacao(n),caem=ativo()&&n>visto();
  botao.className=(ativo()?'':'fora')+(caem?' novas':'');botao.innerHTML=nvz()+`<span>${ativo()?n:'Clube'}</span>`;botao.setAttribute('aria-label',ativo()?`Clube da Nuv: ${nuvens(n)}`:'Clube da Nuv');
  const[t,p,b]=!eu?['Clube da Nuv',amigo?`Um vizinho te chamou: entre e ganhe ${REGRAS.convite} nuvens na primeira compra.`:'Cada dindin vale 1 nuvem. Com 5, leve 1 por R$ 3.','Conhecer']
    :novo()?['Falta 1 passo no clube','Mande seu código pra gente.','Ver código']
    :[`${esc(nome1())}, você tem ${nuvens(n)}`,x.premio?`Já dá ${x.premio.nome}.`:`${faltam(x.faltam)} pra ${x.proximo.nome}.`,x.premio?'Usar':'Ver'];
  faixa.innerHTML=`${nvz()}<div><h2>${t}</h2><p>${p}</p></div><button class="add" type="button">${b}</button>`}
/** Quantas nuvens a pessoa já viu cair neste aparelho. */
const visto=()=>store.get('nuv.nuvens',0);

/* ---------- abrir, fechar e trocar de tela ---------- */
// tela: abrindo | inicio | cadastro | senha | entrar | link | sabor | trocar | apagar | regras | desligado
// origem: a tela do pedido de onde a pessoa veio (itens, rever ou ok), ou vazio. direto: foi do pedido pro sabor do prêmio
let tela='inicio',aba='premios',origem='',direto=false,antes='inicio',caindo=0,link=null,sab=null,aberto=false,limpo='',ocupado=false,mostra=false;
const VAZIO={nome:'',fone:'',onde:'',bloco:'',apto:'',bairro:'',pin:'',nova:'',dia:'',mes:'',convite:'',adulto:false};let f={...VAZIO};
const naTela=()=>d.view()==='clube'&&!$('#sheet').hidden;
/** Põe o clube no histórico, pro "voltar" do celular andar uma tela por vez em vez de sair do site.
    A rolagem fica por nossa conta enquanto ele está aberto: senão o navegador desfaz o "ir pros sabores". */
function marca(){try{if(aberto)return history.replaceState({clube:1},'','?clube');limpo=location.pathname+location.search+location.hash;history.scrollRestoration='manual';history.pushState({clube:1},'','?clube');aberto=true}catch(e){}}
function abre(t='inicio'){origem=$('#sheet').hidden||d.view()==='clube'?'':d.view();direto=!!origem&&t==='sabor';tela=t;if(t==='inicio')aba='premios';caindo=0;
  marca();d.mostra('clube');track('clube_abriu');if(eu)atualiza(15e3)}
/** Sai do clube pra uma tela do pedido. O endereço volta a ser o do cardápio. */
function pedido(v){if(aberto)try{history.replaceState({clube:1},'',limpo)}catch(e){}d.mostra(v)}
const temVolta=()=>!!origem||!['inicio','abrindo','desligado','link'].includes(tela);
addEventListener('popstate',()=>{try{history.scrollRestoration='auto'}catch(e){}if(!aberto)return;aberto=false;if($('#sheet').hidden)return;
  if(naTela()&&temVolta()){marca();TOQUES.voltar()}else d.fecha()});
/** O index.html avisa que a folha fechou. */
function fechou(){mostra=false;origem='';Object.assign(f,{pin:'',nova:''});if(aberto){aberto=false;try{history.back()}catch(e){}}}
function vai(t){tela=t;mostra=false;f.pin=f.nova='';d.mostra('clube')}
/** Redesenha sem sair do lugar; o foco volta pro mesmo botão. */
function pinta(){if(!naTela())return;const P=$('#panel'),y=P.scrollTop,foco=document.activeElement,a=foco?.closest?.('#panel [data-clube]'),k=a?`[data-clube="${a.dataset.clube}"]${a.dataset.v?`[data-v="${CSS.escape(a.dataset.v)}"]`:''}`:foco?.id&&P.contains(foco)?'#'+foco.id:'';
  d.renderStep();P.scrollTop=y;if(k)P.querySelector(k)?.focus({preventScroll:true})}
/** Mostra a conta nova onde ela aparece. Quem está escrevendo a entrega ou copiando o Pix fica em paz. */
function tudo(){desenhaFora();d.cartUI();if(naTela())pinta();else if(!$('#sheet').hidden&&['itens','rever'].includes(d.view()))d.renderStep()}

let lendo=null;
/** Pergunta ao banco como está a conta, se o que eu sei tem mais de "idade" ms. Devolve a resposta. */
function atualiza(idade=0){if(!eu||(Date.now()-eu.t<idade))return Promise.resolve();
  return lendo??=(async()=>{const token=eu.token,r=await rpc('club_me',{p_token:token});lendo=null;if(eu?.token!==token)return r;
    if(r?.ok){const era=JSON.stringify(eu.conta),status=eu.conta.status;guarda(token,r.conta);if(!separado(usou,card())&&usou){usou=null;store.set('nuv.usou',null)}
      if(JSON.stringify(r.conta)!==era)tudo();if(status==='novo'&&ativo()&&!naTela())d.fala(`${nome1()}, sua conta do clube tá pronta!`)}
    else if(r?.erro==='sessao'){esquece();if(naTela()&&['inicio','sabor','trocar','apagar'].includes(tela)){tela='entrar';toast(fraseDoErro(r))}tudo()}
    return r})()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ligado)atualiza(30e3)});

/** Chamado uma vez, quando a página está pronta. */
async function liga(){const quer=quero.get('clube');
  if(quer!==null&&history.state?.clube){aberto=true;limpo=location.pathname}   // recarregou a página com o clube aberto
  else if(quer!==null||quero.has('amigo'))try{history.replaceState(null,'',quero.has('de')?`?de=${encodeURIComponent(quero.get('de'))}`:location.pathname)}catch(e){}
  if(quer!==null)abre('abrindo');desenhaFora();
  const r=await rpc('club_on');if(r!==null){ligado=r===true;store.set('nuv.clubeOn',ligado)}
  desenhaFora();
  if(quer!==null&&naTela())if(!ligado)vai('desligado');else if(quer)await abreLink(quer);else vai('inicio');
  if(ligado){d.cartUI();atualiza(60e3)}}
async function abreLink(token){const r=await rpc('club_link',{p_link:token});if(!naTela())return;
  if(r?.ok){link={token,nome:r.nome||'',nuvens:r.nuvens||0,primeira:r.primeira};caindo=link.nuvens;vai('link');return}
  if(ativo()&&r){vai('inicio');return}
  link=null;vai('entrar');aviso(r?.erro==='link'?'Esse link já foi usado ou venceu. Se você já tem senha, é só entrar.':fraseDoErro(r))}

/* ---------- desenho das telas ---------- */
const VOLTA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg>';
const ONDA='<svg class="onda" viewBox="0 0 1000 26" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q125 -4 250 10T500 12T750 10T1000 12V26H0Z" fill="#FEF4E2"/></svg>';
const topo=(t,volta,grande)=>`<div class="hd"><div class="r1">${volta?`<button class="vt" type="button" data-clube="voltar" aria-label="Voltar">${VOLTA}</button>`:''}<h2 id="pt" tabindex="-1">${t}</h2><button class="x" aria-label="Fechar">${d.X}</button></div></div><div class="cb-ceu"><div class="fala${grande?' grande':''}" data-ponto="topo"></div>`;
const err=k=>`<p class="err" id="ce-${k}" role="alert"></p>`;
const GERAL='<p class="err cb-geral" id="ce-geral" role="alert"></p>';
const conversa=(texto,rotulo='Falar com a Nuv',cls='btn zap')=>`<a class="${cls}" href="${esc(waLink(texto))}" target="_blank" rel="noopener">${rotulo}</a>`;

/** A cartela: um lugar pra cada nuvem do próximo prêmio. As últimas "caem" chegam caindo. */
function lugares(n,caem=0){const k=cartela(n),c=k.lugares<10?5:8;
  return`<div class="cb-lug" style="--c:${c}" role="img" aria-label="${k.cheias} de ${k.lugares} nuvens">${Array.from({length:k.lugares},(_,i)=>i>=k.cheias?nvz('vazia'):i>=k.cheias-caem?nvzCai(i-k.cheias+Math.min(caem,k.cheias)):nvz()).join('')}</div>`}
const ARTE={por3:[['pudim'],'lilac'],um:[['ninho-nutella'],'gold'],dois:[['ovomaltine','morango'],'purple'],tres:[['maracuja','ninho-geleia','ninho-oreo'],'sky']};
/** Os quatro prêmios. so: só mostra, sem saldo nem botão. */
function premios(so){const n=saldo(),no=escolhido();
  return`<div class="cb-prs${so?' so':''}">${PREMIOS.map(p=>{const[l,cor]=ARTE[p.id],da=!so&&p.nuvens<=n,meu=no?.id===p.id;
    const dentro=`<i class="q${l.length}" style="--f:var(--${cor})">${l.map(id=>d.bag(itemFixo(id))).join('')}${custo(p.nuvens)}${p.paga?`<span class="etq">R$ ${p.paga}</span>`:''}</i><b>${p.nome}</b>`;
    return da?`<button class="cb-pr da${meu?' no':''}" type="button" data-clube="${meu?'verpedido':'usar'}" data-v="${p.id}">${dentro}<span class="cb-usar">${meu?'No pedido':'Usar'}</span></button>`
      :`<div class="cb-pr">${dentro}${so?'':`<span class="cb-falta"><u style="--p:${(n/p.nuvens).toFixed(3)}"></u>${faltam(p.nuvens-n)}</span>`}</div>`}).join('')}</div>`}
const NOTA=`<p class="cb-nota">Vale qualquer sabor do dia de até R$ ${REGRAS.teto}. É um prêmio por pedido, junto de ${REGRAS.junto} dindins ou mais.</p>`;
const MODOS=[[REGRAS.presente,'Na primeira compra','Presente de boas-vindas.'],[REGRAS.extra,`No pedido com ${REGRAS.grande} ou mais`,'Uma nuvem extra, toda vez.'],[REGRAS.convite,'Quando você chama um vizinho',`${REGRAS.convite} pra você e ${REGRAS.convite} pra ele, na primeira compra dele.`],[REGRAS.aniversario,'No mês do seu aniversário','Entram no dia 1º.'],[REGRAS.album,`Provando os ${ALBUM.length} sabores`,'Completou o Álbum da Nuv, ganhou.']];
const modo=([n,t,x])=>`<li>${custo('+'+n)}<div><b>${t}</b>${x}</div></li>`;

const TELAS={
abrindo:()=>topo('Clube da Nuv',false,true)+ONDA+'</div>',
desligado:()=>topo('Clube da Nuv',false,true)+`<h3 class="cb-tit">O clube não está aberto agora</h3><p class="cb-sub">Assim que abrir, a gente avisa por aqui.</p>${ONDA}</div><div class="nav one"><button class="btn" type="button" data-clube="pedir">Ver os sabores</button></div>`,
inicio:()=>!eu?visita():novo()?quase():pagina(),
cadastro:()=>topo('Entrar no clube',true)+ONDA+`</div><form class="cb-form" data-form="cadastro" novalidate>
  <label class="lbl" for="c-nome">Seu nome</label><input class="in" id="c-nome" data-cf="nome" autocomplete="name" autocapitalize="words" value="${esc(f.nome)}" aria-describedby="ce-nome">${err('nome')}
  <label class="lbl" for="c-fone">Seu WhatsApp</label><input class="in" id="c-fone" data-cf="fone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(85) 90000-0000" value="${esc(f.fone)}" aria-describedby="ce-fone">${err('fone')}
  <span class="lbl" id="cOnde">Onde você mora</span><div class="cb-onde" role="radiogroup" aria-labelledby="cOnde">${[...Object.entries(d.CONDOS),['fora','Outro lugar']].map(([k,n])=>`<label><input type="radio" name="c-onde" data-cf="onde" value="${k}"${f.onde===k?' checked':''}><span>${esc(n)}</span></label>`).join('')}</div>${err('onde')}
  <div class="campos meio" id="cCondo"><div><label class="lbl" for="c-bloco">Bloco</label><input class="in" id="c-bloco" data-cf="bloco" autocomplete="off" placeholder="Ex.: 3" value="${esc(f.bloco)}">${err('bloco')}</div><div><label class="lbl" for="c-apto">Apto</label><input class="in" id="c-apto" data-cf="apto" autocomplete="off" inputmode="numeric" placeholder="Ex.: 202" value="${esc(f.apto)}">${err('apto')}</div></div>
  <div id="cFora"><label class="lbl" for="c-bairro">Bairro <small>(opcional)</small></label><input class="in" id="c-bairro" data-cf="bairro" autocomplete="address-level3" value="${esc(f.bairro)}"></div>
  <div class="nav one">${GERAL}<button class="btn">Continuar</button></div></form>`,
senha:()=>topo('Entrar no clube',true)+ONDA+`</div><form class="cb-form" data-form="senha" novalidate>${campoPin('pin','Crie uma senha de 4 números','new-password')}
  <span class="lbl">Seu aniversário <small>(opcional)</small></span>${campoData()}
  ${amigo?`<p class="cb-aviso">Convite de vizinho: ${REGRAS.convite} nuvens pra cada um na sua primeira compra.</p>${err('convite')}`:`<details${f.convite?' open':''}><summary>Tenho um código de convite</summary><input class="in" id="c-convite" data-cf="convite" autocomplete="off" autocapitalize="characters" maxlength="8" aria-label="Código do convite" value="${esc(f.convite)}">${err('convite')}</details>`}
  ${aceito()}<div class="nav one">${GERAL}<button class="btn">Criar minha conta</button></div></form>`,
entrar:()=>topo('Entrar',true)+ONDA+`</div><form class="cb-form" data-form="entrar" novalidate>
  <label class="lbl" for="c-fone">Seu WhatsApp</label><input class="in" id="c-fone" data-cf="fone" type="tel" inputmode="tel" autocomplete="username" placeholder="(85) 90000-0000" value="${esc(f.fone)}" aria-describedby="ce-fone">${err('fone')}
  ${campoPin('pin','Sua senha de 4 números','current-password')}
  <div class="nav one">${GERAL}<button class="btn">Entrar</button>${conversa('Oi! Esqueci a senha do Clube da Nuv. Pode me mandar um link novo?','Esqueci a senha','alt')}</div></form>`,
link:()=>topo('Clube da Nuv')+`<section class="cb-card" aria-label="Suas nuvens"><div class="cb-num"><b>${link.nuvens}</b><span>${link.nuvens===1?'nuvem':'nuvens'}</span></div>${lugares(link.nuvens,caindo)}<p>${situacao(link.nuvens).premio?`Já dá ${situacao(link.nuvens).premio.nome}!`:`${faltam(situacao(link.nuvens).faltam)} pra ${situacao(link.nuvens).proximo.nome}`}</p></section>${ONDA}</div>
  <form class="cb-form" data-form="link" novalidate>${campoPin('pin',link.primeira?'Crie uma senha de 4 números':'Crie uma senha nova, de 4 números','new-password')}<p class="cb-nota">Da próxima vez, você entra com seu WhatsApp e essa senha.</p>${link.primeira?aceito():''}
  <div class="nav one">${GERAL}<button class="btn">Ver minhas nuvens</button></div></form>`,
trocar:()=>topo('Trocar a senha',true)+ONDA+`</div><form class="cb-form" data-form="trocar" novalidate>${campoPin('pin','Senha de agora','current-password')}${campoPin('nova','Senha nova','new-password')}
  <div class="nav one">${GERAL}<button class="btn">Trocar a senha</button></div></form>`,
apagar:()=>topo('Sair do clube',true)+ONDA+`</div><div class="cb-corpo"><p>Você perde ${card().nuvens?`as suas ${nuvens(card().nuvens)}`:'a sua conta'}, e a gente apaga daqui o seu nome, WhatsApp, apartamento e aniversário. Não dá pra desfazer.</p><p class="cb-nota">Quer só sair neste aparelho? Volte e toque em “Sair deste aparelho”. Suas nuvens continuam guardadas.</p></div>
  <div class="nav one">${GERAL}<button class="btn" type="button" data-clube="voltar">Continuar no clube</button><button class="alt fim" type="button" data-clube="apagar">Apagar minha conta</button></div>`,
regras:()=>topo('Regras do clube',true)+ONDA+`</div><div class="cb-corpo">${regras()}</div><div class="nav one"><button class="btn" type="button" data-clube="voltar">Entendi</button></div>`,
sabor:()=>{const p=premioDe(sab.id),da=PREMIOS.filter(x=>x.nuvens<=saldo()),l=saboresDoPremio(d.menu()),n=contaSab();
  const preco=x=>{const v=pagaNoPremio(p,x.preco);return v?`<em class="mais">${brl(v).replace(',00','')}</em>`:'<em>grátis</em>'},det=x=>x.preco>REGRAS.teto?`<small>Passa R$ ${x.preco-REGRAS.teto} do prêmio</small>`:'';
  return topo('Escolher o prêmio',true)+ONDA+`</div><div class="cb-corpo">${da.length>1?`<div class="cb-troca" role="group" aria-label="Qual prêmio">${da.map(x=>`<button type="button" data-clube="premio" data-v="${x.id}" aria-pressed="${x===p}">${custo(x.nuvens)}${x.nome.replace(/ dindins? /,' ').replace('R$ ','R$\u00a0')}</button>`).join('')}</div>`:''}
  <ul class="cb-sab">${l.map(x=>p.dindins>1?`<li class="conta" data-id="${esc(x.id)}"><i>${d.art(x)}</i><span>${esc(d.curto(x))}<small>${pagaNoPremio(p,x.preco)?`+ ${brl(pagaNoPremio(p,x.preco))}`:'grátis'}</small></span>${d.contador(sab.q[x.id]||0,'data-cs',x.nome,n>=p.dindins)}</li>`
    :`<li><button class="linha1" type="button" data-clube="por" data-v="${esc(x.id)}"><i>${d.art(x)}</i><span>${esc(x.nome)}${det(x)}</span>${preco(x)}</button></li>`).join('')}</ul></div>
  ${p.dindins>1?`<div class="nav one"><button class="btn" type="button" data-clube="por"${n===p.dindins?'':' disabled'}>${n===p.dindins?'Colocar no pedido':`${n} de ${p.dindins}. ${faltam(p.dindins-n)}`}</button></div>`:''}`}
};
const contaSab=()=>Object.values(sab.q).reduce((a,b)=>a+b,0);
const regras=()=>`<ol class="cb-regras">${REGULAMENTO.map(([t,x])=>`<li><b>${t}.</b> ${rs(x)}</li>`).join('')}<li><b>Dúvidas.</b> WhatsApp ${esc(d.WHATS_MOSTRAR)}.</li></ol>`;
const rs=t=>esc(t).replace(/R\$ /g,'R$\u00a0');

function visita(){return topo('Clube da Nuv',!!origem,true)+`<h3 class="cb-tit">Junte nuvens e troque por dindin</h3><p class="cb-sub">Cada dindin que você compra vale 1 nuvem. É de graça, e só precisa do seu WhatsApp.</p>${ONDA}</div>
  <div class="cb-corpo"><h3>O que dá pra trocar</h3>${premios(true)}${NOTA}
  <h3>Como funciona</h3><ol class="cb-lista n"><li><div><b>Entre com seu WhatsApp</b>Nome, onde você mora e uma senha de 4 números.</div></li><li><div><b>Peça como sempre</b>As nuvens entram sozinhas em até 1 dia depois do pagamento.</div></li><li><div><b>Troque no próximo pedido</b>Você escolhe o prêmio aqui, e ele vai escrito no WhatsApp.</div></li></ol>
  <h3>Dá pra ganhar mais</h3><ul class="cb-lista">${MODOS.map(modo).join('')}</ul>
  <h3>Só pra quem é do clube</h3><ul class="cb-lista"><li>${nvz()}<div><b>Sabor novo um dia antes</b>Você pede antes de ele ir pros grupos.</div></li><li>${nvz()}<div><b>Voto no próximo sabor</b>A gente faz o que ganhar.</div></li></ul>
  <p class="cb-aviso" style="margin-top:22px">Já comprou com a gente? As compras desde outubro de 2026 contam. Entre pra ver quantas nuvens você já tem.</p>
  <button class="alt" type="button" data-clube="regras">Ler as regras do clube</button></div>
  <div class="nav"><button class="btn claro" type="button" data-clube="entrar">Já tenho senha</button><button class="btn" type="button" data-clube="cadastro">Entrar no clube</button></div>`}

function quase(){const c=eu.conta,noPedido=origem==='itens'||origem==='rever',zap=(rotulo,cls)=>conversa(`Oi! Quero entrar no Clube da Nuv. Meu código é ${c.conferir}`,rotulo,cls);
  return topo('Clube da Nuv',!!origem)+`<section class="cb-card" aria-label="Confirmar o WhatsApp"><p>${noPedido?'Este código vai junto no seu pedido':'Mande este código pra gente'}</p><div class="cb-codigo" role="img" aria-label="Código ${esc(c.conferir)}">${[...String(c.conferir)].map(x=>`<i>${esc(x)}</i>`).join('')}</div><p>É assim que a gente sabe que o WhatsApp é seu. ${noPedido?'Você não precisa fazer mais nada.':'A mensagem já vai pronta.'}</p></section>${ONDA}</div>
  <div class="cb-corpo">${noPedido?bt('voltar','Voltar pro pedido','','btn larga')+zap('Mandar só o código, sem pedido','alt')
    :zap('Mandar no WhatsApp','btn zap larga')+bt('conferir','Já mandei. Ver se confirmou','','alt')+(origem?bt('voltar','Voltar pro pedido','','btn claro larga'):'')}
  <h3>Enquanto isso</h3><p>Suas nuvens aparecem aqui assim que a gente confirmar. Se você já comprou com a gente, as compras desde outubro de 2026 entram junto.</p>
  <h3>O que dá pra trocar</h3>${premios(true)}${NOTA}<h3>Sua conta</h3>${conta()}</div>`}

const ABAS=[['premios','Prêmios'],['ganhar','Ganhar'],['extrato','Extrato'],['ajuda','Ajuda']];
function pagina(){const c=card(),n=saldo(),x=situacao(n),r=reservado();
  return topo('Clube da Nuv',!!origem)+`<section class="cb-card" aria-label="Suas nuvens"><div class="cb-num"><b id="cbN">${n}</b><span>${n===1?'nuvem':'nuvens'}</span>${c.vale&&n?`<small>${n===1?'vale':'valem'} até <strong>${dataCurta(c.vale)}</strong></small>`:''}</div>${lugares(n,caindo)}
  <p>${x.proximo?`${faltam(x.faltam)} pra ${x.proximo.nome}`:'Você chegou no maior prêmio!'}</p>
  ${c.esperando?`<p>Mais ${nuvens(c.esperando)} quando o último pedido for pago.</p>`:''}${r?`<p>${r.nuvens} nuvens separadas pro pedido #${esc(r.pedido)}.</p>${bt('naomandei','Não mandei esse pedido','','alt')}`:''}</section>${ONDA}</div>
  <nav class="cb-abas" aria-label="Partes do clube">${ABAS.map(([k,t])=>`<button type="button" data-clube="aba" data-v="${k}"${k===aba?' class="on" aria-current="true"':''}>${t}</button>`).join('')}</nav>
  <div class="cb-corpo">${ABA[aba]()}</div>
  ${proximo(x.premio)}`}
/** O próximo passo fica sempre à vista, embaixo: voltar pro pedido, usar o prêmio que já dá ou pedir. */
function proximo(premio){const c=d.calc(),um=b=>`<div class="nav one">${b}</div>`;
  if(origem)return um(bt('voltar','Voltar pro pedido','','btn'));if(d.fechado)return um(bt('pedir','Ver os sabores','','btn'));
  if(escolhido())return um(bt('verpedido',c.n+c.nk?'Ver o pedido':'Escolher os dindins','','btn'));
  return premio?`<div class="nav">${bt('pedir','Pedir dindins','','btn claro')}${bt('usar','Usar prêmio',premio.id,'btn')}</div>`:um(bt('pedir','Pedir dindins','','btn'))}
const ABA={
premios(){const c=eu.conta;return(c.recado?`<p class="cb-rec">${nvz()}<span>${esc(c.recado)}</span></p>`:'')+premios()+NOTA+enquete(c.enquete)},
ganhar(){const c=eu.conta,k=card(),provou=new Set(k.album),faltou=ALBUM.filter(id=>!provou.has(id)),hoje=faltou.filter(id=>d.itemOf(id)?.disp);
  return`<p>Cada dindin que você paga vale 1 nuvem. No pedido com ${REGRAS.grande} ou mais, vem 1 extra.</p>
  <section class="cb-bl"><h3>Chame um vizinho${custo('+'+REGRAS.convite)}</h3><p>Quando ele fizer a primeira compra, entram ${REGRAS.convite} nuvens pra você e ${REGRAS.convite} pra ele.</p><a class="btn zap" href="https://wa.me/?text=${encodeURIComponent(textoDoConvite(c.codigo||'',d.SITE))}" target="_blank" rel="noopener" data-clube="convidou">Convidar no WhatsApp</a><p class="cb-nota">Seu código é <b>${esc(c.codigo)}</b>. Vale pra quem mora em outro apartamento e nunca comprou.${k.convites?` Já ${k.convites===1?'veio':'vieram'} ${s(k.convites,'vizinho','vizinhos')} por você.`:''}</p></section>
  <section class="cb-bl"><h3>Álbum da Nuv${custo('+'+REGRAS.album)}</h3><p>${faltou.length?`Você provou ${provou.size} dos ${ALBUM.length} sabores da casa. Com todos, ganha ${REGRAS.album} nuvens.`:'Álbum completo! As 5 nuvens já entraram.'}</p>
    <div class="cb-alb">${ALBUM.map(id=>{const x=itemFixo(id);return`<span${provou.has(id)?' class="foi"':''}><i>${d.art(x)}</i>${esc(d.curto(x))}<span class="so-voz">${provou.has(id)?', já provou':', falta provar'}</span></span>`}).join('')}</div>
    ${hoje.length&&!d.fechado?bt('provar',hoje.length>1?`Pedir ${hoje.length>3?3:hoje.length} que faltam`:`Pedir ${esc(d.curto(d.itemOf(hoje[0])))}`,'','btn claro'):''}</section>
  <section class="cb-bl"><h3>Seu aniversário${custo('+'+REGRAS.aniversario)}</h3>${c.aniversario?`<p>${dataLonga(c.aniversario)}. As ${REGRAS.aniversario} nuvens entram no dia 1º do mês, pra quem comprou nos últimos ${REGRAS.dias} dias.</p>`
    :`<p>Conte o dia, e no seu mês entram ${REGRAS.aniversario} nuvens.</p><form data-form="niver" novalidate>${campoData()}<button class="btn claro">Salvar a data</button></form><p class="cb-nota">Ela não muda depois de salva.</p>`}</section>`},
extrato(){const c=card();return(c.extrato.length?`<ul class="cb-ext">${c.extrato.map(e=>`<li><span>${esc(e.t)}<small>${dataCurta(e.d)}</small></span><b${e.n<0?' class="menos"':''}>${e.n>0?'+':'−'}${Math.abs(e.n)}</b></li>`).join('')}</ul>`:'<p>Suas nuvens vão aparecer aqui, compra por compra.</p>')
  +`<p class="cb-nota">${c.vale?`Suas nuvens valem até ${dataLonga(c.vale)}. Cada compra renova todas.`:`As nuvens valem ${REGRAS.dias} dias depois da última compra, e cada compra renova todas.`}</p>`},
ajuda(){return`<div class="cb-faq">${PERGUNTAS.map(([p,r])=>`<details><summary>${p}</summary><p>${rs(r)}</p></details>`).join('')}<details><summary>Regras do clube</summary>${regras()}</details></div>
  <div style="margin-top:16px">${conversa('Oi! Preciso de ajuda com o Clube da Nuv.','Falar com a Nuv','btn zap larga')}</div><h3>Sua conta</h3>${conta()}`}
};
const conta=()=>`<p>${esc(eu.conta.nome)}${eu.conta.lugar?`<br>${esc(eu.conta.lugar)}`:''}</p><div class="cb-conta">${ativo()?bt('irtrocar','Trocar a senha','','alt'):''}${bt('sair','Sair deste aparelho','','alt')}${bt('irapagar','Sair do clube','','alt fim')}</div>`;
const enquete=e=>!e?'':`<section class="cb-bl"><h3>${esc(e.pergunta)}</h3><div class="cb-ops" role="radiogroup" aria-label="${esc(e.pergunta)}">${e.opcoes.map(o=>`<button type="button" role="radio" aria-checked="${e.voto===o.id}" data-clube="votar" data-v="${esc(o.id)}">${nvz(e.voto===o.id?'':'vazia')}<span>${esc(o.nome)}</span></button>`).join('')}</div><p class="cb-nota">${e.voto?'Voto guardado. ':''}${e.ate?`${e.voto?'Dá pra trocar':'Vote'} até ${dataCurta(e.ate)}.`:''}</p></section>`;

/* ---------- campos ---------- */
const campoPin=(k,t,auto)=>`<label class="lbl" for="c-${k}">${t}</label><div class="cb-pin"><input id="c-${k}" data-cf="${k}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="${auto}" aria-describedby="ce-${k}"><i></i><i></i><i></i><i></i>${bt('mostrar','Mostrar','','alt')}</div>${err(k)}`;
const campoData=()=>`<div class="cb-data"><input class="in" id="c-dia" data-cf="dia" inputmode="numeric" maxlength="2" placeholder="Dia" aria-label="Dia do aniversário" aria-describedby="ce-niver" value="${esc(f.dia)}"><select class="in" id="c-mes" data-cf="mes" aria-label="Mês do aniversário"><option value="">Mês</option>${MESES.map((m,i)=>`<option value="${i+1}"${+f.mes===i+1?' selected':''}>${m}</option>`).join('')}</select></div>${err('niver')}`;
const aceito=()=>`<label class="cb-aceito"><input type="checkbox" id="c-adulto" data-cf="adulto"${f.adulto?' checked':''} aria-describedby="ce-adulto"><span>Tenho 18 anos ou mais e aceito as <button class="cb-link" type="button" data-clube="regras">regras do clube</button>. Meus dados servem pra contar as nuvens, entregar e avisar dos prêmios.</span></label>${err('adulto')}`;
function pinos(){for(const i of document.querySelectorAll('#panel .cb-pin input')){const v=f[i.dataset.cf];if(i.value!==v)i.value=v;
  [...i.parentNode.querySelectorAll('i')].forEach((q,j)=>{const quer=j<v.length?mostra?v[j]:nvz():'';if((q.dataset.q||'')!==quer){q.dataset.q=quer;q.innerHTML=quer}q.classList.toggle('vem',j===Math.min(3,v.length))});
  const b=i.parentNode.querySelector('.alt');b.textContent=mostra?'Esconder':'Mostrar'}}
function sincroniza(){const c=$('#cCondo');if(c){c.hidden=!Object.hasOwn(d.CONDOS,f.onde);$('#cFora').hidden=f.onde!=='fora'}pinos()}
const lugar=()=>Object.hasOwn(d.CONDOS,f.onde)?`${d.CONDOS[f.onde]}, bloco ${f.bloco.trim()}, apto ${f.apto.trim()}`:f.bairro.trim();
/** Mostra os erros nos campos e leva o foco pro primeiro. e: {campo: frase} */
function erros(e){document.querySelectorAll('#panel .err[id^="ce-"]').forEach(p=>{const k=p.id.slice(3);p.textContent=e[k]||'';const c=document.getElementById('c-'+(k==='niver'?'dia':k));c?.classList.toggle('bad',!!e[k]);c?.toggleAttribute('aria-invalid',!!e[k]);if(e[k])p.closest('details')?.setAttribute('open','')});
  const k=Object.keys(e)[0];if(!k)return false;const c=document.getElementById('c-'+(k==='niver'?'dia':k))||(k==='onde'?$('#panel [name=c-onde]'):null);c?.focus({preventScroll:true});(c||$('#ce-'+k))?.scrollIntoView({block:'center',behavior:calm?'auto':'smooth'});return true}
const aviso=t=>erros({geral:t});
function limpa(){f={...VAZIO}}
/** Aproveita o que a pessoa já escreveu num pedido. */
function preenche(){f.nome||=cli.nome.trim();if(!f.onde&&cli.entrega){f.onde=cli.entrega;f.bloco||=cli.bloco;f.apto||=cli.apto;f.bairro||=cli.bairro}}
/** E o contrário: quem se cadastra não escreve tudo de novo na entrega. */
function devolve(){if(!cli.nome.trim())cli.nome=f.nome.trim();if(!cli.entrega&&f.onde){cli.entrega=f.onde;if(f.onde!=='fora')Object.assign(cli,{bloco:f.bloco.trim(),apto:f.apto.trim()});else cli.bairro||=f.bairro.trim()}d.saveCli()}

/* ---------- mandar os formulários ---------- */
async function mandando(form,faz){if(ocupado)return;ocupado=true;erros({});const b=form.querySelector('.btn:not([type=button])'),t=b.textContent;b.disabled=true;b.textContent='Só um instante…';
  try{return await faz()}finally{ocupado=false;if(b.isConnected){b.disabled=false;b.textContent=t}}}
const CAMPO={nome:'nome',whatsapp:'fone',lugar:'bairro',aniversario:'niver',idade:'adulto',senha:'pin',senha_fraca:'pin',convite:'convite'};
/** O banco recusou: a frase vai no campo certo, ou em cima do botão. */
const recusa=(r,troca={})=>{const k={...CAMPO,...troca}[r?.erro];erros({[k&&document.getElementById('ce-'+k)?k:'geral']:fraseDoErro(r)});return false};
function entrou(r,evento){guarda(r.token,r.conta);track(evento);devolve();limpa();link=null;caindo=ativo()?saldo():0;tela='inicio';aba='premios';desenhaFora();d.cartUI();
  if(ativo()&&origem){toast(`Oi, ${nome1()}! Você tem ${nuvens(saldo())}.`);return pedido(origem)}
  vai('inicio')}
const FORMS={
async cadastro(){const e={};if(f.nome.trim().length<2)e.nome=ERROS.nome;if(!fone(f.fone))e.fone=ERROS.whatsapp;if(!f.onde)e.onde='Escolha onde você mora.';
  if(Object.hasOwn(d.CONDOS,f.onde)){if(!f.bloco.trim())e.bloco='Falta o bloco.';if(!f.apto.trim())e.apto='Falta o apartamento.'}
  if(!erros(e))vai('senha')},
async senha(form){const e={},s=erroSenha(f.pin,f.fone),dia=aniversario(f.dia,f.mes);if(s)e.pin=ERROS[s];if((f.dia||f.mes)&&!dia)e.niver=ERROS.aniversario;if(!f.adulto)e.adulto=ERROS.idade;if(erros(e))return;
  await mandando(form,async()=>{const r=await rpc('club_join',{p_name:f.nome.trim(),p_phone:fone(f.fone),p_place:lugar(),p_pin:f.pin,p_adult:true,p_birthday:dia||null,p_invite:amigo||f.convite.trim().toUpperCase()||null});
    if(r?.ok)return entrou(r,'clube_cadastro');
    if(r?.erro==='convite'&&amigo){amigo='';store.set('nuv.amigo',null);d.renderStep();return recusa(r)}   // o código do link não vale mais: abre o campo e a pessoa decide
    if(r?.erro==='ja_tem'){vai('entrar');return aviso(fraseDoErro(r))}
    if(['nome','whatsapp','lugar'].includes(r?.erro)){vai('cadastro');return recusa(r)}
    return recusa(r)})},
async entrar(form){const e={};if(!fone(f.fone))e.fone=ERROS.whatsapp;if(!/^\d{4}$/.test(f.pin))e.pin=ERROS.senha;if(erros(e))return;
  await mandando(form,async()=>{const r=await rpc('club_login',{p_phone:fone(f.fone),p_pin:f.pin});if(r?.ok)return entrou(r,'clube_entrou');f.pin='';pinos();return recusa(r,{nao_confere:'pin',travado:'geral'})})},
async link(form){const e={},s=erroSenha(f.pin);if(s)e.pin=ERROS[s];if(link.primeira&&!f.adulto)e.adulto=ERROS.idade;if(erros(e))return;
  await mandando(form,async()=>{const r=await rpc('club_link_pin',{p_link:link.token,p_pin:f.pin,p_adult:true});if(r?.ok)return entrou(r,link.primeira?'clube_cadastro':'clube_entrou');return recusa(r)})},
async trocar(form){const e={};if(!/^\d{4}$/.test(f.pin))e.pin=ERROS.senha;const s=erroSenha(f.nova);if(s)e.nova=ERROS[s];if(erros(e))return;
  await mandando(form,async()=>{const r=await rpc('club_pin',{p_token:eu.token,p_old:f.pin,p_new:f.nova});if(!r?.ok)return recusa(r,{nao_confere:'pin',senha:'nova',senha_fraca:'nova'});guarda(r.token||eu.token,r.conta);limpa();aba='ajuda';vai('inicio');toast('Senha trocada.')})},
async niver(form){const dia=aniversario(f.dia,f.mes);if(!dia)return erros({niver:ERROS.aniversario});
  await mandando(form,async()=>{const r=await rpc('club_birthday',{p_token:eu.token,p_birthday:dia});if(!r?.ok)return recusa(r);guarda(eu.token,r.conta);pinta();toast('Data guardada.')})}
};

/* ---------- toques ---------- */
const TOQUES={
abrir(){if(d.view()!=='clube')abre()},
voltar(){if(tela==='senha')return vai('cadastro');if(tela==='regras')return volta1();if(tela==='trocar'||tela==='apagar'){aba='ajuda';return vai('inicio')}
  if(origem&&(direto||['inicio','link','desligado'].includes(tela)))return pedido(origem);vai('inicio')},
aba(v){aba=v;caindo=0;const P=$('#panel'),y=P.scrollTop;pinta();const topo=$('.cb-ceu').offsetHeight;P.scrollTop=Math.min(y,topo)},
regras(){const guardado={...f};antes=tela;vai('regras');f=guardado},
cadastro(){preenche();vai('cadastro')},
entrar(){vai('entrar')},
irtrocar(){vai('trocar')},irapagar(){vai('apagar')},
mostrar(){mostra=!mostra;pinos()},
async sair(){const t=eu.token;esquece();rpc('club_logout',{p_token:t});vai('inicio');tudo();toast('Você saiu. Suas nuvens continuam guardadas.')},
async apagar(_,b){if(ocupado)return;ocupado=true;b.disabled=true;const r=await rpc('club_leave',{p_token:eu.token});ocupado=false;b.disabled=false;if(!r?.ok&&r?.erro!=='sessao')return aviso(fraseDoErro(r));esquece();vai('inicio');tudo();toast('Conta apagada. Obrigada por ter vindo!')},
async conferir(_,b){b.disabled=true;const r=await atualiza();if(b.isConnected)b.disabled=false;if(!r)toast(fraseDoErro(null));else if(novo())toast('Ainda não. Assim que a gente vir sua mensagem, confirma.')},
async votar(v){const r=await rpc('club_vote',{p_token:eu.token,p_option:v});if(!r?.ok)return toast(fraseDoErro(r));guarda(eu.token,r.conta);pinta()},
convidou(){track('clube_convidou')},
naomandei(){usou=null;store.set('nuv.usou',null);tudo()},
usar(v){if(d.fechado)return toast('A Nuv tá de férias. Os prêmios voltam junto com ela.');if(!d.menu().some(x=>x.disp))return toast('Hoje acabou tudo! Seu prêmio espera até amanhã.');
  sab={id:v,q:{}};if(d.view()!=='clube')return abre('sabor');direto=false;vai('sabor')},
premio(v){sab={id:v,q:{}};pinta()},
por(v){const p=premioDe(sab.id),l=v?[v]:Object.entries(sab.q).flatMap(([id,q])=>Array(q).fill(id));if(l.length!==p.dindins)return;
  d.novoPedido();poePremio({id:p.id,sabores:l,t:Date.now()});desenhaFora();d.cartUI();const x=d.calc().clube;
  if(x?.vale)return pedido(origem==='rever'?'rever':'itens');
  d.fecha();$('#sabores').scrollIntoView({behavior:calm?'auto':'smooth'});d.fala(`${p.dindins>1?'Prêmios guardados':'Prêmio guardado'}! Agora ponha ${s1(x?.falta||REGRAS.junto)} pra ir junto.`)},
tirar(){poePremio(null);d.cartUI();d.renderStep()},
verpedido(){const c=d.calc();if(c.n+c.nk)return pedido('itens');d.fecha();$('#sabores').scrollIntoView({behavior:calm?'auto':'smooth'})},
pedir(){d.novoPedido();d.fecha();$('#sabores').scrollIntoView({behavior:calm?'auto':'smooth'})},
provar(){d.novoPedido();const provou=new Set(card().album);for(const id of ALBUM.filter(id=>!provou.has(id)&&d.itemOf(id)?.disp).slice(0,3))if(!d.cart.i[id])d.poe(id);pedido('itens')}
};
function volta1(){const guardado={...f};vai(antes);f=guardado;d.renderStep()}
$('#sheet').addEventListener('click',e=>{const b=e.target.closest('[data-clube]');if(b){TOQUES[b.dataset.clube]?.(b.dataset.v||'',b);return}
  const q=e.target.closest('[data-cs]');if(q){const id=q.closest('li').dataset.id,v=(sab.q[id]||0)+ +q.dataset.cs;if(v>0)sab.q[id]=v;else delete sab.q[id];d.renderStep()}});
$('#panel').addEventListener('submit',e=>{const F=e.target.closest('[data-form]');if(!F)return;e.preventDefault();FORMS[F.dataset.form](F)});
$('#panel').addEventListener('input',e=>{const t=e.target,k=t.dataset.cf;if(!k)return;
  if(k==='adulto')f.adulto=t.checked;
  else if(k==='pin'||k==='nova')f[k]=t.value.replace(/\D/g,'').slice(0,4);
  else if(k==='fone'){const fim=t.selectionEnd===t.value.length;f.fone=mascara(t.value);if(fim)t.value=f.fone}
  else f[k]=k==='dia'?t.value=t.value.replace(/\D/g,''):t.value;
  const p=document.getElementById('ce-'+(k==='dia'||k==='mes'?'niver':k));if(p?.textContent){p.textContent='';t.classList.remove('bad');t.removeAttribute('aria-invalid')}
  sincroniza();
  if(k==='pin'&&tela==='entrar'&&f.pin.length===4&&fone(f.fone))FORMS.entrar(t.form)});

/* ---------- o que a Nuv diz em cada tela ---------- */
function falas(){const oi=nome1()?`Oi, ${nome1()}! `:'';
  if(tela==='abrindo')return['Abrindo o clube…','pensa','pensando'];
  if(tela==='desligado')return['Já, já eu te conto!','oiPerto','risada'];
  if(tela==='cadastro')return['Primeiro, quem é você?','pronta','curiosa'];
  if(tela==='senha')return['Agora, a sua senha.','joia','feliz'];
  if(tela==='entrar')return['Que bom te ver de novo!','aceno','risada'];
  if(tela==='link'){const n=link.nome.trim().split(/\s+/)[0]||'';return[`Oi, ${n.charAt(0).toUpperCase()+n.slice(1)}! ${link.primeira?link.nuvens?`Guardei ${nuvens(link.nuvens)} pra você.`:'Bora juntar nuvens?':'Bora criar outra senha.'}`,'oiPerto','risada']}
  if(tela==='trocar')return['Bora trocar a senha.','joia','esperta'];
  if(tela==='apagar')return['Vou sentir sua falta…','pronta','triste'];
  if(tela==='regras')return['Tá tudo aqui, sem letra miúda.','joia','esperta'];
  if(tela==='sabor'){const p=premioDe(sab.id),n=contaSab();return p.dindins>1?[n===p.dindins?'Fechou! Pode colocar no pedido.':n?'Mais um!':`Escolha ${p.dindins}. Pode repetir!`,'pronta','gulosa']:['Qual sabor vai ser?','pronta','gulosa']}
  if(!eu)return[amigo?'Foi um vizinho que te chamou? Adorei!':'Oi! Quer juntar nuvens comigo?','viva','risada'];
  if(novo())return['Falta só 1 passo!','aponta','risada'];
  const n=saldo(),x=situacao(n),r=reservado();
  if(caindo)return[caindo===1?'Caiu 1 nuvem nova!':`Caíram ${caindo} nuvens novas!`,'vibra','estrelas'];
  if(escolhido())return['Seu prêmio já tá no pedido!','joia','risada'];
  if(r)return['Tô separando seu prêmio!','joia','esperta'];
  if(x.premio)return[`${oi}Já dá ${x.premio.nome.replace(' ','\u00a0')}!`,'joia','risada'];
  if(!n)return[`${oi}Sua primeira nuvem vem no próximo pedido.`,'oiPerto','risada'];
  return[`${oi}${x.faltam<3?'Tá quase!':`Você já tem ${nuvens(n)}.`}`,x.faltam<3?'vibra':'oiPerto','risada']}
const fala=()=>{const[t,pose,cara]=falas();return{t,onde:'topo',sempre:true,pose,cara}};

/** Desenha a tela da vez dentro do #panel. */
function desenha(P){if(tela==='inicio'&&ativo()&&!caindo)caindo=Math.max(0,saldo()-visto());
  if(tela==='link'&&!link)tela='inicio';P.innerHTML=TELAS[tela]();sincroniza();
  if(tela==='inicio'&&ativo()){const era=visto(),n=saldo();if(n!==era)store.set('nuv.nuvens',n);
    if(caindo&&!calm){const b=$('#cbN'),de=n-caindo;b.textContent=de;for(let i=1;i<=caindo;i++)setTimeout(()=>{if(b.isConnected)b.textContent=de+i},260+75*i+260)}
    botao?.classList.remove('novas')}}

return{liga,noPedido,linha,tag,naMensagem,noFim,enviou,noCarrinho,depois,desenha,fala,fechou,quer:quero.has('clube')};
};
})(typeof window==='undefined'?globalThis:window);
