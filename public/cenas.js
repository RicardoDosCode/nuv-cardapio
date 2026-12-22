/* Cenas do cardápio: as animações grandes da página, sem biblioteca.
   chegada  a Nuv entra voando, balança o título e pousa no botão
   mergulho as nuvens tomam a tela e abrem já nos sabores
   cupom    o canhoto da promoção do dia rasga de verdade
   calda    o cartão do sabor escolhido derrete, e as faixas coloridas também
   gelo     a surpresa vem congelada e a pessoa esfrega pra descobrir
   caixa    os dindins do pedido caem numa caixa térmica, com peso
   Quem pede menos movimento não passa por aqui: o index.html nem chama. */
(()=>{
const NS='http://www.w3.org/2000/svg',MAR='#131736',CREME='#FEF4E2';
const lim=(v,a,b)=>v<a?a:v>b?b:v,f1=v=>Math.round(v*10)/10,mix=(a,b,t)=>a+(b-a)*t;
const no=(tag,at={},html='')=>{const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);e.innerHTML=html;return e};
const div=(cls,html='')=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;return e};
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const quadro=(dur,f)=>new Promise(ok=>{let t0;const q=t=>{t0??=t;const u=Math.min(1,(t-t0)/dur);f(u);u<1?requestAnimationFrame(q):ok()};requestAnimationFrame(q)});
const acaso=s=>{let x=Math.sin(s*127.1+31.7)*43758.5;return x-Math.floor(x)};   // sempre o mesmo "acaso" pro mesmo número

document.head.append(Object.assign(document.createElement('style'),{textContent:`
.palco h1 .palavra{display:inline-block;transform-origin:50% 90%}
#heroNuv.voando{pointer-events:none}.arte.voando #hbub{visibility:hidden}
.fumo{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}
#mergulho{position:fixed;inset:0;z-index:45;overflow:hidden}
#mergulho>svg{position:absolute;left:0;top:0;width:100%;will-change:transform}
#mergulho .mn{position:absolute;left:50%;top:50%;width:min(62vw,300px);margin:-16vh 0 0 calc(min(62vw,300px)/-2);will-change:transform}
.canhoto{position:fixed;left:0;top:0;z-index:46;display:grid;align-content:center;gap:3px;padding:12px 8px;background:var(--gold);color:var(--navy);border:3px solid var(--navy);border-left-style:dashed;border-radius:0 20px 20px 0;box-shadow:5px 5px 0 var(--navy);font:700 14px/1.2 var(--fb);text-align:center;pointer-events:none;will-change:transform}
.canhoto b{font:700 33px/1 var(--fd);white-space:nowrap}
.ticket .r.puxa{animation:puxa 1.1s ease-in-out}@keyframes puxa{20%{transform:rotate(5deg)}40%{transform:rotate(-1deg)}60%{transform:rotate(4deg)}80%{transform:rotate(0)}}
.item .derrete{position:absolute;left:14px;bottom:0;width:calc(100% - 28px);height:26px;margin-bottom:-26px;overflow:visible;pointer-events:none;z-index:1}
.borda{position:absolute;left:0;top:calc(100% - 1px);width:100%;height:90px;overflow:visible;pointer-events:none}
.t3.gelado{touch-action:none;cursor:grab}
.t3c .gelo{position:absolute;inset:0;width:100%;height:100%;z-index:2;border-radius:15px}
.t3c.preso>*:not(.gelo){visibility:hidden}
.caixa{position:relative;height:126px;margin:-12px 0 17px;border:3px solid var(--navy);border-radius:10px 10px 20px 20px;background:#D6EBFD;box-shadow:inset 0 0 0 9px #fff,inset 0 0 0 11.5px var(--navy),0 5px 0 var(--navy);overflow:hidden;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}
.caixa .d{position:absolute;left:0;top:0;width:58px;height:104.4px;margin:-52.2px 0 0 -29px;will-change:transform}.caixa .d svg{display:block;width:100%;height:100%;overflow:visible}
.caixa .d.k{width:56px;height:56px;margin:-28px 0 0 -28px}
.caixa .fundo{position:absolute;left:9px;right:9px;bottom:9px;width:calc(100% - 18px);height:28px}.caixa .fundo.frente{z-index:1}
@media (max-height:700px){.caixa{height:100px}}
`}));

/* o desenho das pingas: larguras alternadas, cada uma com o seu comprimento; t vai de 0 (reta) a 1 (escorreu tudo) */
function pingas(larg,passo,semente){const l=[];let x=0,i=0;while(x<larg-passo*.55){const w=passo*(.62+.5*acaso(semente+i)),g=passo*(.34+.3*acaso(semente+i+50));l.push({x,w:Math.min(w,larg-x),g,k:acaso(semente+i+90)});x+=w+g;i++}
  const fim=l.at(-1),sobra=larg-(fim.x+fim.w),e=1+sobra/(larg-sobra);for(const p of l){p.x*=e;p.w*=e;p.g*=e}return l}
function desenhaPingas(l,comp,t,larg,alto=0){let d=`M0 ${-alto}`;
  l.forEach((p,i)=>{const r=p.w/2,y=Math.max(comp[i]*t,.01),ry=Math.min(r,y*.75),b=p.x+p.w,prox=l[i+1];
    d+=`L${f1(p.x)} ${f1(y-ry)}A${f1(r)} ${f1(ry)} 0 0 0 ${f1(b)} ${f1(y-ry)}`;
    if(prox){const g=(prox.x-b)/2,vao=Math.min(3*t+1,(y-ry)*.6,(comp[i+1]*t)*.25),gr=Math.min(g,Math.max(.01,Math.min(y-ry,comp[i+1]*t*.5)-vao));d+=`L${f1(b)} ${f1(vao+gr)}A${f1(g)} ${f1(gr)} 0 0 1 ${f1(prox.x)} ${f1(vao+gr)}`}});
  return d+`L${f1(larg)} ${-alto}Z`}

window.cenasNuv=({hero,pingo,respinga})=>{
const $=s=>document.querySelector(s);
/* ---------- chegada: um voo por cima do título, com vento ---------- */
const heroBt=$('#heroNuv'),arte=$('.arte'),h1=$('.palco h1');
h1.innerHTML=h1.textContent.trim().split(/\s+/).map(p=>`<span class="palavra">${p}</span>`).join(' ');
const palavras=[...h1.children];
let voando=false;
// curva suave que passa por todos os pontos [x,y,tamanho]
const curva=(P,u)=>{const n=P.length-1,s=Math.min(n-1e-6,u*n),i=Math.floor(s),t=s-i,p=j=>P[lim(j,0,n)];
  return P[0].map((_,k)=>{const a=p(i-1)[k],b=p(i)[k],c=p(i+1)[k],d=p(i+2)[k];return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)})};
const sopra=(e,forca)=>e.animate([{transform:'none'},{transform:`translate(${9*forca}px,${-7*forca}px) rotate(${5*forca}deg) skewX(${-9*forca}deg)`,offset:.22},{transform:`translate(${-3*forca}px,2px) rotate(${-2*forca}deg)`,offset:.55},{transform:`translate(${1.5*forca}px,0) rotate(${.8*forca}deg)`,offset:.8},{transform:'none'}],{duration:760,easing:'ease-out'});
async function voa(P,dur){voando=true;arte.classList.add('voando');heroBt.classList.add('voando');
  const base=heroBt.getBoundingClientRect(),rola=scrollY,cx=base.left+base.width/2,cy=base.top+base.height/2,fumo=no('svg',{class:'fumo','aria-hidden':'true'});document.body.append(fumo);
  const falta=palavras.map(e=>{const r=e.getBoundingClientRect();return{e,x:r.left+r.width/2}});let ultimo=0,ax=P[0][0],giro=0;
  const nuvinha=(x,y,r)=>{const g=no('g',{},`<path d="M-13 7a7 7 0 0 1 1-14 9 9 0 0 1 17-3 8 8 0 0 1 7 17z" fill="${CREME}" stroke="#282655" stroke-width="2.4" stroke-linejoin="round"/>`);fumo.append(g);const vx=(Math.random()-.5)*22,vy=(Math.random()-.4)*16;
    quadro(520,u=>g.setAttribute('transform',`translate(${f1(x+vx*u)} ${f1(y+vy*u)}) scale(${f1(r*(u<.2?u*5:1-(u-.2)/.8)*10)/10})`)).then(()=>g.remove())};
  hero.pose('comemora');hero.cara('risada');
  await quadro(dur,u=>{const e=u<.86?u*.96/.86:.96+.04*(1-(1-(u-.86)/.14)**2),[x,y,s]=curva(P,e),vx=x-ax;ax=x;giro=mix(giro,lim(vx*1.5,-20,20),.16);
    heroBt.style.transform=`translate(${f1(x)}px,${f1(y)}px) rotate(${f1(giro*(1-e**6))}deg) scale(${s.toFixed(3)})`;
    const px=cx+x,py=cy+y-(scrollY-rola);
    for(const w of falta)if(!w.foi&&px>w.x-30&&vx>0&&s>.4&&px<w.x+120){w.foi=true;sopra(w.e,1.15)}
    if(performance.now()-ultimo>70&&u<.9){ultimo=performance.now();nuvinha(px-34*s,py+34*s,.5+s*.7)}});
  heroBt.style.transform='';heroBt.classList.remove('voando');
  // pousou: ela amassa, o botão afunda e sobe poeirinha de nuvem
  hero.amassa(1.5);const bt=$('#pickForMe'),r=bt.getBoundingClientRect(),n=heroBt.getBoundingClientRect(),chao=n.bottom-10;
  if(Math.abs(r.top-n.bottom)<60)bt.animate([{transform:'none'},{transform:'translateY(4px)',boxShadow:'0 1px 0 #131736',offset:.25},{transform:'translateY(-2px)',offset:.6},{transform:'none'}],{duration:420,easing:'ease-out'});
  for(const d of[-1,1])for(let i=0;i<3;i++)nuvinha(n.left+n.width/2+d*(n.width*.22+i*16),chao-i*5,1.15-i*.25);
  setTimeout(()=>fumo.remove(),900);arte.classList.remove('voando');voando=false}
const largura=()=>innerWidth<760?innerWidth:Math.min(innerWidth,1300);
function chega(){const w=largura(),h=innerWidth<760?1:1.15;return voa([[-w*.98,30,.34],[-w*.68,-120*h,.46],[-w*.34,-165*h,.62],[w*.03,-175*h,.8],[w*.04,-64,.96],[0,0,1]],1750)}
function volta(){const w=largura(),fora=innerWidth-heroBt.getBoundingClientRect().left+60;return voa([[0,0,1],[-26,16,1],[w*.12,-120,.86],[fora,-190,.6],[fora,-420,.3],[-w*1.02,-420,.3],[-w*.98,-60,.4],[-w*.56,-150,.56],[-w*.1,-168,.78],[w*.03,-66,.96],[0,0,1]],3300)}

/* ---------- mergulho: a cortina de nuvens esconde o salto da página ---------- */
let mergulhando=false;
function ondas(w,h,borda,semente){let d=`M-20 ${borda}`,x=-20,i=0;const cima=[];while(x<w+20){const l=Math.min(74+70*acaso(semente+i++),w+24-x);cima.push(l);x+=l}
  for(const l of cima)d+=`a${f1(l/2)} ${f1(l*.42)} 0 0 1 ${f1(l)} 0`;d+=`V${h-borda}`;for(const l of cima.reverse())d+=`a${f1(l/2)} ${f1(l*.42)} 0 0 1 ${f1(-l)} 0`;return d+'Z'}
async function mergulha(pula){if(mergulhando)return pula();mergulhando=true;
  const w=innerWidth,h=innerHeight,b=74,H=h+2*b,c=div('');c.id='mergulho';c.setAttribute('aria-hidden','true');
  const cam=(cor,s)=>{const e=no('svg',{viewBox:`0 0 ${w} ${H}`,height:H},`<path d="${ondas(w,H,b,s)}" fill="${cor}" stroke="${MAR}" stroke-width="3"/>`);e.style.transform=`translateY(${h}px)`;c.append(e);return e};
  const tras=cam('#CDC6E4',3),frente=cam(CREME,17),n=div('mn');n.append(hero.svg.cloneNode(true));n.style.transform=`translateY(${h}px)`;c.append(n);document.body.append(c);
  const op={duration:430,easing:'cubic-bezier(.45,.05,.3,1)',fill:'forwards'},vai=(e,a,z,o)=>e.animate([{transform:`translateY(${a}px)`},{transform:`translateY(${z}px)`}],{...op,...o}).finished;
  try{
    vai(tras,h,-b,{duration:360});n.animate([{transform:`translateY(${h}px) rotate(-14deg)`},{transform:'translateY(0) rotate(6deg)'}],{...op,duration:500,easing:'cubic-bezier(.2,.9,.3,1.25)',delay:60});
    await vai(frente,h,-b,{delay:60});pula();await espera(190);
    n.animate([{transform:'translateY(0) rotate(6deg)'},{transform:`translateY(${-h}px) rotate(-10deg)`}],{...op,duration:400,easing:'cubic-bezier(.5,0,.8,.5)'});
    vai(frente,-b,-H-10,{delay:40,easing:'cubic-bezier(.5,0,.6,1)'});await vai(tras,-b,-H-10,{delay:130,easing:'cubic-bezier(.5,0,.6,1)'})
  }finally{c.remove();mergulhando=false}}

/* ---------- cupom: puxar de lado ou tocar rasga o canhoto ---------- */
// destino(): onde o canhoto gruda depois que a página já está no lugar. salto(): leva a página até lá.
function cupom(bt,{rasgou,salto,destino,grudou}){let x0=0,puxando=false,feito=false,dica=0;
  const chacoalha=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;clearInterval(dica);let n=0;dica=setInterval(()=>{if(feito||!bt.isConnected||++n>3)return clearInterval(dica);if(puxando)return;bt.classList.remove('puxa');void bt.offsetWidth;bt.classList.add('puxa')},5200)},{threshold:1});chacoalha.observe(bt);
  const inclina=d=>{const g=lim(d*.32,0,34);bt.style.transformOrigin=d>0?'0 100%':'0 0';bt.style.transform=d>0?`translate(${f1(d*.22)}px,${f1(d*.05)}px) rotate(${f1(g)}deg)`:''};
  bt.addEventListener('pointerdown',e=>{if(feito)return;x0=e.clientX;puxando=false;bt.classList.remove('puxa');bt.setPointerCapture?.(e.pointerId)});
  bt.addEventListener('pointermove',e=>{if(feito||!bt.hasPointerCapture?.(e.pointerId))return;const d=Math.abs(e.clientX-x0);if(d>6)puxando=true;if(puxando){bt.parentNode.classList.add('solto');inclina(d);if(d>74)rasga()}});
  const larga=()=>{if(feito||!puxando)return;bt.animate([{transform:bt.style.transform},{transform:'none'}],{duration:260,easing:'cubic-bezier(.3,1.8,.5,1)'});bt.style.transform='';setTimeout(()=>{puxando=false;if(!feito)bt.parentNode.classList.remove('solto')},240)};
  bt.addEventListener('pointerup',larga);bt.addEventListener('pointercancel',larga);
  bt.addEventListener('click',()=>{if(!puxando)rasga()});
  async function rasga(){if(feito)return;feito=true;clearInterval(dica);chacoalha.disconnect();
    const jeito=bt.style.transform;bt.style.transform='';const r=bt.getBoundingClientRect(),c=div('canhoto',bt.innerHTML);c.setAttribute('aria-hidden','true');c.style.width=r.width+'px';c.style.height=r.height+'px';
    // a borda do rasgo sai serrilhada
    let z='100% 0,140% 0,140% 140%,0 140%';for(let y=100,i=0;y>=0;y-=5,i++)z+=`,${i%2?0:5}px ${y}%`;c.style.clipPath=`polygon(${z})`;
    document.body.append(c);
    const em=(x,y,g,s=1)=>`translate(${f1(x)}px,${f1(y)}px) rotate(${g}deg) scale(${s})`,meio=[innerWidth/2-r.width/2,innerHeight*.2];
    for(let i=0;i<9;i++){const g=pingo(`<path d="M-4 -3L4 -4L3 4L-3 3Z" fill="#FFD66B" stroke="${MAR}" stroke-width="1.6"/>`),y=r.top+r.height*i/8,vx=(Math.random()-.35)*110,vy=-60-Math.random()*90;quadro(700,u=>g.setAttribute('transform',`translate(${f1(r.left+vx*u)} ${f1(y+vy*u+300*u*u)}) rotate(${f1(u*500)}) scale(${f1((1-u*u)*10)/10})`)).then(()=>g.remove())}
    const pula=rasgou();navigator.vibrate?.(18);
    await c.animate([{transform:em(r.left,r.top,0)+' '+jeito},{transform:em(r.left+26,r.top-26,13,1.06)}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1.3)',fill:'forwards'}).finished;
    if(pula){c.animate([{transform:em(r.left+26,r.top-26,13,1.06)},{transform:em(...meio,-7,1.18)}],{duration:480,easing:'cubic-bezier(.3,.9,.3,1)',fill:'forwards'});await mergulha(salto)}
    const de=pula?em(...meio,-7,1.18):em(r.left+26,r.top-26,13,1.06),a=destino(),alvo=a?.getBoundingClientRect();
    if(alvo){const s=alvo.width/r.width,x=alvo.left+alvo.width/2-r.width/2,y=alvo.top+alvo.height/2-r.height/2;
      await c.animate([{transform:de},{transform:em((pula?meio[0]:r.left)*.4+x*.6,Math.min(y,meio[1])-46,10,1.1),offset:.45},{transform:em(x,y,8,s)}],{duration:520,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'}).finished}
    c.remove();grudou()}}

/* ---------- calda no cartão: o sabor escolhido derrete por baixo ---------- */
const caldas=new WeakMap();
const vistos=new WeakSet();
function calda(cartao,cor,q){const quieto=!vistos.has(cartao);vistos.add(cartao);let s=caldas.get(cartao);if(s&&s.q===q)return;if(!q){if(!s)return;caldas.delete(cartao);const{svg}=s,t0=s.t;s.vivo=false;quadro(240,u=>s.pinta(t0*(1-u))).then(()=>svg.remove());return}
  const novo=!s;if(!s){const w=cartao.clientWidth-28;if(w<60)return;const l=pingas(w,31,cartao.dataset.id.length*7+cartao.dataset.id.charCodeAt(0)),svg=no('svg',{class:'derrete',viewBox:`0 0 ${w} 26`,'aria-hidden':'true',preserveAspectRatio:'none'},`<path fill="${cor}" stroke="${MAR}" stroke-width="3" stroke-linejoin="round"/><path fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>`);
    s={svg,t:0,a:l.map(()=>0),v:l.map(()=>0),pinta(t){s.t=t;const comp=l.map((p,i)=>Math.max(3,s.a[i]));svg.firstChild.setAttribute('d',desenhaPingas(l,comp,t,w,1.5));svg.lastChild.setAttribute('d',l.map((p,i)=>comp[i]*t>11&&p.w>15?`M${f1(p.x+p.w*.32)} 4V${f1(comp[i]*t-6)}`:'').join(''))}};
    s.l=l;cartao.append(svg);caldas.set(cartao,s)}
  s.q=q;const alvo=i=>7+s.l[i].k*(7+Math.min(4,q)*2);
  if(quieto){s.a=s.a.map((_,i)=>alvo(i));s.pinta(1);return}
  const vez=s.vez=(s.vez||0)+1;s.vivo=true;let t0,ant;
  if(!novo)s.v=s.v.map((_,i)=>130+90*acaso(i+q));
  const passo=t=>{if(!s.vivo||s.vez!==vez)return;t0??=t;const dt=Math.min(.032,(t-(ant??t))/1000),idade=t-t0;ant=t;
    s.a.forEach((a,i)=>{const at=novo?i*34:0;if(idade<at)return;const f=(alvo(i)-a)*210-s.v[i]*13;s.v[i]+=f*dt;s.a[i]=Math.min(24,a+s.v[i]*dt)});
    s.pinta(1);if(idade<1500)requestAnimationFrame(passo)};requestAnimationFrame(passo)}

/* ---------- faixas coloridas que derretem conforme a página rola ---------- */
function borda(sec,cor){const svg=no('svg',{class:'borda','aria-hidden':'true'},`<path fill="${cor}"/><path fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="4" stroke-linecap="round"/><path fill="${cor}" d=""/>`);sec.style.position='relative';sec.append(svg);
  let l=[],base=[],a=[],v=[],w=0,ativo=false,roda=false,ant=0,py=scrollY,vel=0,gotaEm=0,caindo=null;
  const mede=()=>{if(sec.clientWidth===w)return;w=sec.clientWidth;const passo=w<760?46:66;l=pingas(w,passo,w<760?5:11);
    // o título da parte de baixo fica do lado esquerdo: ali a calda é curtinha
    base=l.map(p=>{const m=(p.x+p.w/2)/w,livre=lim((m-.52)/.2,0,1);return mix(9+9*p.k,18+44*p.k,livre)});a=base.map(()=>0);v=base.map(()=>0)};
  const pinta=()=>{const comp=a.map(x=>Math.max(2,x));svg.children[0].setAttribute('d',desenhaPingas(l,comp,1,w,2));
    svg.children[1].setAttribute('d',l.map((p,i)=>p.w>24&&a[i]>26?`M${f1(p.x+p.w*.3)} ${f1(a[i]-24)}V${f1(a[i]-14)}`:'').join(''));
    svg.children[2].setAttribute('d',caindo?`M${f1(caindo.x)} ${f1(caindo.y-9)}c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12Z`:'')};
  const passo=t=>{if(!ativo){roda=false;return}const dt=Math.min(.032,(t-ant)/1000||.016);ant=t;const y=scrollY,vy=(y-py)/dt;py=y;vel=mix(vel,lim(vy,-3000,3000),.2);
    const r=sec.getBoundingClientRect(),p=lim((innerHeight*1.02-r.bottom)/(innerHeight*.55),0,1);let mexe=Math.abs(vel)>4||!!caindo;
    a.forEach((x,i)=>{const q=base[i]*p+lim(vel*.012*(.4+l[i].k),-16,26)*Math.min(1,base[i]/40),f=(q-x)*(70+60*l[i].k)-v[i]*8;v[i]+=f*dt;a[i]=Math.max(0,x+v[i]*dt);if(Math.abs(v[i])>1.5||Math.abs(q-x)>.4)mexe=true});
    if(!caindo&&p>.6&&vel>500&&t-gotaEm>2600){gotaEm=t;let m=0;a.forEach((x,i)=>{if(x>a[m])m=i});caindo={x:l[m].x+l[m].w/2,y:a[m],v:60};v[m]-=160}
    if(caindo){caindo.v+=900*dt;caindo.y+=caindo.v*dt;if(caindo.y>190){const s=svg.getBoundingClientRect();respinga([s.left+caindo.x,s.top+caindo.y],cor,5);caindo=null}}
    pinta();if(mexe)requestAnimationFrame(passo);else roda=false};
  const acorda=()=>{if(ativo&&!roda&&l.length){roda=true;ant=performance.now();py=scrollY;requestAnimationFrame(passo)}};
  new IntersectionObserver(es=>{ativo=es[0].isIntersecting;if(ativo){mede();acorda()}},{rootMargin:'60px 0px'}).observe(svg);
  addEventListener('scroll',acorda,{passive:true});addEventListener('resize',()=>{if(ativo){mede();acorda()}},{passive:true})}

/* ---------- gelo: a surpresa vem congelada; esfregar derrete, tocar trinca ---------- */
function gelo(grade,{quebrou,todos}){const cartas=[...grade.children],G=9,estado=new Map();
  for(const[i,b]of cartas.entries()){const r=[b.clientWidth,b.clientHeight],k=Math.min(2,devicePixelRatio||1),c=document.createElement('canvas');c.className='gelo';c.width=r[0]*k;c.height=r[1]*k;const x=c.getContext('2d');x.scale(k,k);const[w,h]=r;
    x.fillStyle='#BFE0FA';x.fillRect(0,0,w,h);x.fillStyle='#DDF0FE';for(let j=0;j<5;j++){const a=acaso(i*9+j)*w,o=acaso(i*9+j+20)*h,z=22+34*acaso(i+j+40);x.beginPath();x.moveTo(a-z,o);x.lineTo(a,o-z*.8);x.lineTo(a+z*.9,o+z*.2);x.lineTo(a+z*.1,o+z*.9);x.closePath();x.fill()}
    x.strokeStyle='#fff';x.lineCap='round';x.lineWidth=5;x.beginPath();x.moveTo(12,h*.34);x.lineTo(w*.34,12);x.moveTo(12,h*.34+16);x.lineTo(20,h*.34+7);x.stroke();
    x.font=`700 ${Math.min(64,h*.5)}px Fredoka`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=9;x.strokeStyle=MAR;x.strokeText('?',w/2,h*.5);x.fillStyle='#fff';x.fillText('?',w/2,h*.5);
    b.append(c);b.dataset.nome=b.getAttribute('aria-label');b.setAttribute('aria-label',`Sabor congelado ${i+1}. Toque pra quebrar o gelo`);b.classList.add('preso');estado.set(b,{c,x,w,h,limpo:new Set(),toques:0,ult:null})}
  grade.classList.add('gelado');let baixo=false,moveu=0,inicio=null,fim=false;
  const trinca=(s,px,py)=>{const{x}=s;x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();for(let k=0;k<6;k++){let a=k/6*6.28+Math.random()*.6,cx=px,cy=py;x.moveTo(cx,cy);for(let j=0;j<3;j++){a+=(Math.random()-.5)*.9;cx+=Math.cos(a)*(14+Math.random()*14);cy+=Math.sin(a)*(14+Math.random()*14);x.lineTo(cx,cy)}}x.stroke()};
  function quebra(b){const s=estado.get(b);if(!s)return;estado.delete(b);const r=b.getBoundingClientRect();s.c.remove();b.classList.remove('preso','vira');b.setAttribute('aria-label',b.dataset.nome);
    for(let i=0;i<10;i++){const px=r.left+r.width*(.12+.76*Math.random()),py=r.top+r.height*(.1+.8*Math.random()),z=9+Math.random()*13,g=pingo(`<path d="M${-z} ${f1(-z*.3)}L${f1(z*.2)} ${-z}L${z} ${f1(z*.4)}L${f1(-z*.3)} ${f1(z*.8)}Z" fill="${i%2?'#BFE0FA':'#EAF6FF'}" stroke="${MAR}" stroke-width="2.2" stroke-linejoin="round"/>`),vx=(px-r.left-r.width/2)*2.4,vy=-120-Math.random()*150,vg=(Math.random()-.5)*620;
      quadro(720,u=>g.setAttribute('transform',`translate(${f1(px+vx*u)} ${f1(py+vy*u+560*u*u)}) rotate(${f1(vg*u)}) scale(${(1-u**3).toFixed(2)})`)).then(()=>g.remove())}
    b.animate([{transform:'scale(.9)'},{transform:'scale(1.07) rotate(-2deg)',offset:.4},{transform:'none'}],{duration:380,easing:'ease-out'});navigator.vibrate?.(14);
    quebrou(cartas.indexOf(b),estado.size);if(!estado.size&&!fim){fim=true;grade.classList.remove('gelado');setTimeout(todos,60)}}
  const esfrega=(X,Y)=>{for(const[b,s]of estado){const r=b.getBoundingClientRect(),px=X-r.left-3,py=Y-r.top-3;if(px<-20||py<-20||px>s.w+20||py>s.h+20){s.ult=null;continue}
      const{x}=s,u=s.ult||[px,py];x.save();x.globalCompositeOperation='destination-out';x.lineWidth=40;x.lineCap='round';x.beginPath();x.moveTo(...u);x.lineTo(px+.1,py);x.stroke();x.restore();
      if(!s.ult)b.classList.remove('preso');
      const n=Math.max(1,Math.ceil(Math.hypot(px-u[0],py-u[1])/8));for(let i=0;i<=n;i++){const qx=mix(u[0],px,i/n),qy=mix(u[1],py,i/n);for(let gx=0;gx<G;gx++)for(let gy=0;gy<G;gy++)if(Math.hypot((gx+.5)*s.w/G-qx,(gy+.5)*s.h/G-qy)<21)s.limpo.add(gx*G+gy)}
      s.ult=[px,py];if(s.limpo.size>G*G*.52)quebra(b)}};
  grade.addEventListener('pointerdown',e=>{if(!estado.size)return;baixo=true;moveu=0;inicio=[e.clientX,e.clientY];for(const s of estado.values())s.ult=null;
    // o dedo pode passar de uma carta pra outra sem soltar
    if(e.target.hasPointerCapture?.(e.pointerId))e.target.releasePointerCapture(e.pointerId)});
  const mexe=e=>{if(!baixo||!estado.size)return;const d=Math.hypot(e.clientX-inicio[0],e.clientY-inicio[1]);moveu=Math.max(moveu,d);if(moveu>7)esfrega(e.clientX,e.clientY)},solta=()=>{baixo=false;setTimeout(()=>moveu=0,30)};
  grade.addEventListener('pointermove',mexe);grade.addEventListener('pointerup',solta);grade.addEventListener('pointercancel',solta);grade.addEventListener('pointerleave',solta);
  // enquanto está congelada, o toque trinca (o segundo quebra) e não troca o sabor
  grade.addEventListener('click',e=>{const b=e.target.closest('.t3c'),s=b&&estado.get(b);if(!s){if(moveu>7)e.stopPropagation();return}e.stopPropagation();if(moveu>7)return;
    const r=b.getBoundingClientRect(),tecla=e.detail===0;if(tecla||++s.toques>1)return quebra(b);trinca(s,e.clientX-r.left,e.clientY-r.top);b.animate([{transform:'none'},{transform:'translateX(-4px) rotate(-1.5deg)'},{transform:'translateX(4px) rotate(1.5deg)'},{transform:'none'}],{duration:200})},true);
  return{todos(){for(const b of[...estado.keys()])quebra(b)}}}

/* ---------- caixa térmica: os dindins do pedido caem, rolam e empilham ---------- */
// Cada dindin são dois pontos ligados (as pontas) com um raio em volta. Presente é um ponto só, maior.
const caixa=(()=>{const el=div('caixa');el.setAttribute('aria-hidden','true');let C=[],w=0,h=0,roda=false,ant=0,parado=0,gx=0,gy=1,mao=null,resto=0,E=1;const R=14.5,L=53,M=13,CHAO=11;
  // gelo picado: uma camada atrás e outra na frente dos dindins
  const cubos=(cor,alt,s)=>{let d='M-5 40';for(let x=-5,i=0;x<360;i++){const l=17+15*acaso(s+i),t=alt-7*acaso(s+i+30);d+=`L${f1(x)} ${f1(t+4)}L${f1(x+l*.45)} ${f1(t-3)}L${f1(x+l)} ${f1(t+3)}`;x+=l+1}return`<path d="${d}L365 40Z" fill="${cor}" stroke="${MAR}" stroke-width="2.4" stroke-linejoin="round"/>`};
  el.innerHTML=`<svg class="fundo" viewBox="0 0 350 28" preserveAspectRatio="none">${cubos('#BFE0FA',13,2)}</svg><svg class="fundo frente" viewBox="0 0 350 28" preserveAspectRatio="none">${cubos('#fff',22,9)}</svg>`;
  const ponto=(x,y)=>({x,y,px:x,py:y});
  const nasce=(id,tipo,html,i)=>{const e=div('d'+(tipo==='k'?' k':''),html);el.append(e);const x=lim(w*(.2+.6*acaso(i*3.7+C.length)),40,w-40),y=-46-i*52,g=(acaso(i+C.length*2.3)-.5)*2.4;
    const c=tipo==='k'?{id,tipo,e,r:25,p:[ponto(x,y)],g:0}:{id,tipo,e,r:R,p:[ponto(x+Math.sin(g)*L/2,y-Math.cos(g)*L/2),ponto(x-Math.sin(g)*L/2,y+Math.cos(g)*L/2)]};C.push(c)};
  const perto=(a,b)=>{ // o ponto mais perto entre dois segmentos (ou pontos)
    const A=a.p[0],B=a.p.at(-1),D=b.p[0],E=b.p.at(-1),ux=B.x-A.x,uy=B.y-A.y,vx=E.x-D.x,vy=E.y-D.y,wx=A.x-D.x,wy=A.y-D.y,a_=ux*ux+uy*uy,e=vx*vx+vy*vy,f=vx*wx+vy*wy;let s,t;
    if(a_<1e-6&&e<1e-6)s=t=0;else if(a_<1e-6){s=0;t=lim(f/e,0,1)}else{const c=ux*wx+uy*wy;if(e<1e-6){t=0;s=lim(-c/a_,0,1)}else{const b_=ux*vx+uy*vy,den=a_*e-b_*b_;s=den>1e-6?lim((b_*f-c*e)/den,0,1):.5;t=(b_*s+f)/e;if(t<0){t=0;s=lim(-c/a_,0,1)}else if(t>1){t=1;s=lim((b_-c)/a_,0,1)}}}
    return[s,t,A.x+ux*s-D.x-vx*t,A.y+uy*s-D.y-vy*t]};
  const empurra=(c,s,dx,dy)=>{if(c.p.length===1){c.p[0].x+=dx;c.p[0].y+=dy;return}const m=(1-s)*(1-s)+s*s;c.p[0].x+=dx*(1-s)/m;c.p[0].y+=dy*(1-s)/m;c.p[1].x+=dx*s/m;c.p[1].y+=dy*s/m};
  function sub(dt){for(const c of C)for(const p of c.p){const vx=(p.x-p.px)*.994,vy=(p.y-p.py)*.994;p.px=p.x;p.py=p.y;p.x+=vx+gx*1500*dt*dt;p.y+=vy+gy*1500*dt*dt}
    if(mao){const p=mao.p;p.x+=(mao.x-p.x)*.35;p.y+=(mao.y-p.y)*.35}
    for(let k=0;k<7;k++){
      for(const c of C)if(c.p.length>1){const[a,b]=c.p,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,q=(d-L*E)/d/2;a.x+=dx*q;a.y+=dy*q;b.x-=dx*q;b.y-=dy*q}
      for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j],[s,t,dx,dy]=perto(a,b),d=Math.hypot(dx,dy)||.01,f=(a.r+b.r)*E-d;if(f>0){const x=dx/d*f*.5,y=dy/d*f*.5;empurra(a,s,x,y);empurra(b,t,-x,-y);c_atrito(a);c_atrito(b)}}
      for(const c of C)for(const p of c.p){const r=c.r*E;if(p.x<M+r){p.x=M+r;p.py=mix(p.py,p.y,.08)}if(p.x>w-M-r){p.x=w-M-r;p.py=mix(p.py,p.y,.08)}if(p.y>h-M-CHAO-r){p.y=h-M-CHAO-r;p.px=mix(p.px,p.x,.1)}if(gy<0&&p.y<M+r)p.y=M+r}}}
  const c_atrito=c=>{for(const p of c.p){p.px=mix(p.px,p.x,.012);p.py=mix(p.py,p.y,.012)}};
  const pinta=()=>{for(const c of C){const[a,b=a]=c.p;if(c.tipo==='k'){c.g+=(a.x-a.px)*2.2;c.e.style.transform=`translate(${f1(a.x)}px,${f1(a.y)}px) rotate(${f1(c.g)}deg) scale(${E.toFixed(3)})`}else c.e.style.transform=`translate(${f1((a.x+b.x)/2)}px,${f1((a.y+b.y)/2)}px) rotate(${f1(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI-90)}deg) scale(${E.toFixed(3)})`}};
  const passo=t=>{if(!el.isConnected){roda=false;return}resto+=Math.min(.04,(t-ant)/1000);ant=t;let v=0;while(resto>=1/120){sub(1/120);resto-=1/120}for(const c of C)for(const p of c.p)v=Math.max(v,Math.abs(p.x-p.px)+Math.abs(p.y-p.py));
    pinta();parado=v<.06&&!mao?parado+1:0;if(parado<24)requestAnimationFrame(passo);else roda=false};
  const acorda=()=>{parado=0;if(!roda&&el.isConnected){roda=true;ant=performance.now();requestAnimationFrame(passo)}};
  // pedido grande: todo mundo encolhe um pouco pra caber
  // a caixa abre no lugar marcado e só acrescenta ou tira o que mudou no pedido
  function mostra(lugar,lista){if(!el.isConnected||el.parentNode!==lugar)lugar.append(el);w=el.clientWidth;h=el.clientHeight;E=Math.min(1,Math.max(.5,Math.sqrt(w*h/5600/Math.max(1,lista.length))));const quer=lista.slice(0,24),sobra=[...C];let n=0;
    const novos=quer.filter(q=>{const i=sobra.findIndex(c=>c.id===q.id);if(i<0)return true;sobra.splice(i,1);return false});
    for(const c of sobra){C.splice(C.indexOf(c),1);const[a]=c.p,m=c.e.style.transform;c.e.animate([{transform:m},{transform:`translate(${f1(a.x)}px,-60px) rotate(40deg)`}],{duration:300,easing:'cubic-bezier(.4,0,.8,.4)',fill:'forwards'}).finished.then(()=>c.e.remove(),()=>c.e.remove())}
    for(const q of novos)nasce(q.id,q.tipo,q.html,n++);for(const c of C)for(const p of c.p)if(p.x>w-M-c.r)p.x=p.px=w-M-c.r;acorda()}
  const dedo=e=>{const r=el.getBoundingClientRect();return[e.clientX-r.left-3,e.clientY-r.top-3]};
  el.addEventListener('pointerdown',e=>{const[x,y]=dedo(e);let m=null,d=46;for(const c of C)for(const p of c.p){const k=Math.hypot(p.x-x,p.y-y);if(k<d){d=k;m=p}}if(m){mao={p:m,x,y};el.setPointerCapture?.(e.pointerId)}else for(const c of C)for(const p of c.p){p.py=p.y+6+Math.random()*4;p.px=p.x+(Math.random()-.5)*6}acorda()});
  el.addEventListener('pointermove',e=>{if(mao){[mao.x,mao.y]=dedo(e);acorda()}});
  for(const n of['pointerup','pointercancel'])el.addEventListener(n,()=>{mao=null});
  // virar o celular vira a caixa (no iPhone o navegador não libera sem perguntar, então lá é só no dedo)
  addEventListener('deviceorientation',e=>{if(e.gamma==null||!el.isConnected)return;const x=lim(e.gamma/38,-1,1);if(Math.abs(x-gx)>.05){gx=x;acorda()}},{passive:true});
  return{mostra,limpa(){C.forEach(c=>c.e.remove());C=[];el.remove()},get n(){return C.length}}})();

return{chega,volta,get voando(){return voando},mergulha,cupom,calda,borda,gelo,caixa}};
})();
