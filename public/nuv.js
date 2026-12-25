/* A Nuv: mascote da Nuv Dindins em vetor, com esqueleto. Não usa biblioteca e não sabe nada do cardápio.
   Desenho refeito em cima da arte oficial da logo (615 x 615). As unidades daqui são os pixels dessa arte,
   por isso dá para sobrepor uma na outra e conferir.
   Uso:  const nuv = criaNuv(elemento, {acessorio:'natal'});  nuv.pose('oi');  nuv.cara('risada');  nuv.pula();
   Poses, caras e acessórios: listas POSES, CARAS e api.acessorio, mais abaixo.
   Mudou este arquivo? Aumente o número do v= em nuv.js?v=1, no index.html (o navegador guarda a cópia por 7 dias). */
(function(raiz){
'use strict';
const COR={linha:'#282655',creme:'#FEEFDC',claro:'#FFF9EE',sombra:'#E4CEC0',halo:'#C6BCE0',lilas:'#C2B6DB',azul:'#1372C8',roxo:'#493A76',lingua:'#9075AC',bochecha:'#FBB0A6',vermelho:'#E5363B',vermelho2:'#B8242F',neve:'#FFFDF8',neve2:'#CBD3E6',dourado:'#FFD66B'};
const f1=n=>Math.round(n*10)/10;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rad=g=>g*Math.PI/180;
const calmo=()=>!!(raiz.matchMedia&&raiz.matchMedia('(prefers-reduced-motion: reduce)').matches);
const sorteia=l=>l[Math.floor(Math.random()*l.length)];

/* ---------- corpo: os gomos, no sentido do relógio. Cada trecho: saída + dois controles + chegada ---------- */
const GOMOS=[
  [244,187, 250,158, 278,136, 312.5,136],
  [312.5,136, 347,136, 375,159, 381.5,188],
  [381.5,188, 404,182, 437,196, 437,229],
  [437,229, 457,232, 468,252, 468,277],
  [468,277, 468,302, 457,322, 438,333],
  [438,333, 437,351, 421,373, 396,373],
  [396,373, 387,373, 378,371, 371.5,367],
  [371.5,367, 358,385, 338,395, 316,395],
  [316,395, 296,395, 275,386, 262.5,367.5],
  [262.5,367.5, 255,373.5, 247,376.5, 236,376.5],
  [236,376.5, 205,377, 180,353, 178,324],
  [178,324, 162,314, 149.5,300, 149.5,278],
  [149.5,278, 149.5,251, 171,231, 193,228.5],
  [193,228.5, 193,217, 195,206, 203,197],
  [203,197, 212,186, 229,180.5, 244,187]
];
const CORPO='M244 187'+GOMOS.map(g=>'C'+g.slice(2).join(' ')).join('')+'Z';
const RISCOS='M262.5 368.5L259.5 360.5M371.5 368L374.8 357.5';
const BX=313,BY=392;            // apoio: de onde ela incha, amassa e inclina

/* ---------- formas de base ---------- */
// "membro": curva com grossura que varia, vira contorno fechado. Serve para dedo, polegar, vinco e mecha.
function membro(x0,y0,x1,y1,x2,y2,r0,r1,n){n=n||9;const e=[],d=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t,x=u*u*x0+2*u*t*x1+t*t*x2,y=u*u*y0+2*u*t*y1+t*t*y2;
    let tx=2*u*(x1-x0)+2*t*(x2-x1),ty=2*u*(y1-y0)+2*t*(y2-y1);const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const r=mix(r0,r1,t);e.push([x+ty*r,y-tx*r]);d.push([x-ty*r,y+tx*r])}
  const q=l=>{let s='';for(let i=1;i<l.length-1;i++){const a=l[i],b=l[i+1],f=i===l.length-2;s+=`Q${f1(a[0])} ${f1(a[1])} ${f1(f?b[0]:(a[0]+b[0])/2)} ${f1(f?b[1]:(a[1]+b[1])/2)}`}return s};
  d.reverse();
  return`M${f1(e[0][0])} ${f1(e[0][1])}${q(e)}A${f1(r1)} ${f1(r1)} 0 0 1 ${f1(d[0][0])} ${f1(d[0][1])}${q(d)}A${f1(r0)} ${f1(r0)} 0 0 1 ${f1(e[0][0])} ${f1(e[0][1])}Z`}
function elipse(cx,cy,rx,ry,g){const a=rad(g||0),c=Math.cos(a)*rx,s=Math.sin(a)*rx;
  return`M${f1(cx-c)} ${f1(cy-s)}A${f1(rx)} ${f1(ry)} ${f1(g||0)} 1 1 ${f1(cx+c)} ${f1(cy+s)}A${f1(rx)} ${f1(ry)} ${f1(g||0)} 1 1 ${f1(cx-c)} ${f1(cy-s)}Z`}

/* ---------- mãos ----------
   Desenhadas de pé (punho em 0,0, dedos para cima), do lado esquerdo de quem olha. A outra mão é o espelho.
   Toda mão tem a mesma quantidade de números, por isso uma vira a outra sem corte.
   p: palma cx,cy,rx,ry,giro | c: punho | d: 3 dedos + polegar, x0,y0,x1,y1,x2,y2,r0,r1 | v: 4 vincos, x0,y0,x1,y1,x2,y2,grossura
   s: onde fica o que ela segura (x,y) */
const Z=[0,-30,0,-30,0,-30,0];
const MAOS={
  joia:{p:[2,-46,31,29.5,0],c:[1,-16,22,14,0],
    d:[[-24,-46,-23.5,-58,-22,-69,10.6,12.8],[.5,-50,1,-60,1,-71.5,11.4,11.4],[18,-47,18,-55,17.5,-64.5,12,12.4],[-20,-36,-42,-45,-61,-41.5,14,9]],
    v:[[-33,-43,-36,-55,-32.5,-65,2.2],[-9.5,-80,-6,-73,-8,-63,2.2],[12.5,-79,14.5,-73,12.5,-63,2.2],Z],s:[0,-46]},
  aberta:{p:[0,-41,26,25,0],c:[0,-13,20,13,0],
    d:[[16,-54,21,-74,25,-92,10.5,9.6],[0,-58,-1,-80,-3,-100,10.5,9.8],[-16,-53,-23,-72,-29,-88,10.5,9.6],[16,-33,34,-39,45,-58,12,9]],
    v:[[-13,-37,-1,-31,11,-39,1.9],Z,Z,Z],s:[0,-48]},
  aponta:{p:[-2,-39,26,24,0],c:[0,-13,20,13,0],
    d:[[15,-50,17,-80,17,-108,10.6,9.8],[-3,-52,-4,-58,-4,-62,11.5,11.5],[-20,-44,-22,-51,-22,-55,10.5,10.5],[14,-28,8,-36,-6,-38,11,8]],
    v:[[-13.5,-71,-12,-63,-13.5,-55,2.1],[4,-74,4,-66,4.5,-56,2.1],[21,-37,5,-52,-13,-45,2.1],[-13,-45,-17,-39,-11,-33,2]],s:[0,-48]},
  mostra:{p:[0,-38,24,23,0],c:[0,-13,20,13,0],
    d:[[10,-52,14,-76,12,-98,10.5,9.3],[-3,-54,-3,-80,-5,-101,10.5,9.3],[-13,-48,-18,-72,-21,-92,10.5,9.3],[14,-32,34,-36,42,-52,12,9]],
    v:[[4,-96,5,-84,3,-70,1.9],[-12.5,-94,-11,-82,-10,-68,1.9],Z,Z],s:[0,-48]},
  punho:{p:[0,-37,28,25,0],c:[0,-11,21,13,0],
    d:[[18,-46,19,-54,19,-60,11.5,11.5],[0,-50,0,-58,0,-64,11.5,11.5],[-17,-46,-18,-54,-18,-59,11.5,11.5],[22,-28,30,-38,17,-45,11,9]],
    v:[[-9,-72,-7.5,-64,-8.5,-56,2.1],[9.5,-72,8.5,-64,9,-58,2.1],[8,-41,16,-34,25,-41,2.1],Z],s:[0,-40]},
  segura:{p:[15,-38,19,22,0],c:[9,-16,12,9,0],
    d:[[-18.6,-52.8,-10.4,-58.5,.6,-56,5.2,4.9],[-17.8,-39.6,-10.6,-45.2,-.6,-43,5.1,4.8],[-17.4,-24.5,-11,-32.5,-1.3,-29.4,5.4,4.9],[49,-27,51.5,-47,38,-43.4,4.6,6.3]],
    v:[Z,Z,Z,Z],s:[15.5,-38.2]}
};
const nums=m=>[].concat(m.p,m.c,...m.d,...m.v,m.s);
const MAO_N={};for(const k in MAOS)MAO_N[k]=nums(MAOS[k]);

function poeMao(n,wx,wy,giro,esp,esc){
  const a=rad(giro),c=Math.cos(a),s=Math.sin(a),
    P=(x,y)=>{x*=esp*esc;y*=esc;return[wx+x*c-y*s,wy+x*s+y*c]},
    M=(o,k,ex,ey)=>{const A=P(n[o],n[o+1]),B=P(n[o+2],n[o+3]),C=P(n[o+4],n[o+5]);return membro(A[0]+ex,A[1]+ey,B[0]+ex,B[1]+ey,C[0]+ex,C[1]+ey,Math.max(.1,n[o+6]*esc-k),Math.max(.1,n[o+7]*esc-k))},
    E=(o,k,ex,ey)=>{const A=P(n[o],n[o+1]);return elipse(A[0]+ex,A[1]+ey,Math.max(.1,n[o+2]*esc-k),Math.max(.1,n[o+3]*esc-k),giro+n[o+4]*esp)};
  const r={palma:E(0,0,0,0),palmaL:E(0,2.1,-1.5,-1.9),punho:E(5,0,0,0),punhoL:E(5,2.1,-1.5,-1.9),dedos:'',dedosL:'',vincos:'',s:P(n[70],n[71])};
  for(let i=0;i<4;i++){const o=10+i*8,fino=n[o+7]<7.5;r.dedos+=M(o,0,0,0);r.dedosL+=i===3&&!fino?M(o,3,-2.5,-1.3):M(o,fino?1.2:2.1,fino?-.6:-1.5,fino?-1:-1.9)}
  for(let i=0;i<4;i++){const o=42+i*7,w=n[o+6];if(w<.5)continue;const A=P(n[o],n[o+1]),B=P(n[o+2],n[o+3]),C=P(n[o+4],n[o+5]);r.vincos+=membro(A[0],A[1],B[0],B[1],C[0],C[1],w*esc,w*.55*esc,6)}
  // no meio da luva a linha do punho some, como na arte oficial
  const g0=P(mix(n[0],n[5],.75),mix(n[1],n[6],.8)),g1=P(mix(n[0],n[5],.2),mix(n[1],n[6],.3));
  r.emenda=membro(g0[0],g0[1],(g0[0]+g1[0])/2,(g0[1]+g1[1])/2,g1[0],g1[1],5*esc,8*esc,4);
  return r}

/* ---------- braço de mangueira: comprimento fixo, a curva se ajeita sozinha ---------- */
function compr(p){let l=0,x=p[0],y=p[1];for(let i=1;i<=12;i++){const t=i/12,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t,X=a*p[0]+b*p[2]+c*p[4]+d*p[6],Y=a*p[1]+b*p[3]+c*p[5]+d*p[7];l+=Math.hypot(X-x,Y-y);x=X;y=Y}return l}
function braco(sx,sy,sg,wx,wy,giro,L){ // sg: para onde o braço sai do ombro (graus, 0 = direita, 90 = baixo); giro: por onde ele chega na mão
  const a=rad(sg),ax=Math.cos(a),ay=Math.sin(a),b=rad(giro),bx=-Math.sin(b),by=Math.cos(b);
  L=Math.max(L,Math.hypot(wx-sx,wy-sy)*1.05);
  const mk=l=>[sx,sy,sx+ax*l,sy+ay*l,wx+bx*l,wy+by*l,wx,wy];
  let lo=6,hi=190;for(let i=0;i<13;i++){const m=(lo+hi)/2;if(compr(mk(m))<L)lo=m;else hi=m}
  const p=mk((lo+hi)/2);return`M${f1(p[0])} ${f1(p[1])}C${f1(p[2])} ${f1(p[3])} ${f1(p[4])} ${f1(p[5])} ${f1(p[6])} ${f1(p[7])}`}

/* ---------- bocas: contorno em 4 curvas (canto esq, cima, canto dir, baixo). Uma vira a outra ---------- */
// L, c1, c2, T, c3, c4, R, c5, c6, B, c7, c8   | extras: língua (subida, tamanho), vinco da bochecha, linha de baixo
const BOCAS={
  sorriso:{b:[-39.7,-.6, -24,7.5,-12,9.4, 0,9.4, 12,9.4,24,7.5, 39.7,-.6, 37,24,22,41.3, 0,41.3, -22,41.3,-37,24], l:[27,1],v:1,q:1},
  risada:{b:[-43,-4, -26,4,-13,6, 0,6, 13,6,26,4, 43,-4, 42,28,25,48, 0,48, -25,48,-42,28], l:[30,1],v:1,q:1},
  fechada:{b:[-33,1, -22,12,-11,15.5, 0,15.5, 11,15.5,22,12, 33,1, 22,12.4,11,16, 0,16, -11,16,-22,12.4], l:[44,0],v:1,q:0},
  ladinho:{b:[-22,9, -13,16,-4,18, 5,16, 16,14,26,8, 33,-2, 26,8.4,16,14.4, 5,16.5, -4,18.5,-13,16.4], l:[44,0],v:.6,q:0},
  a:{b:[-27,3, -18,2,-9,1, 0,1, 9,1,18,2, 27,3, 28,22,17,36, 0,36, -17,36,-28,22], l:[22,1],v:.4,q:1},
  e:{b:[-32,3, -20,6,-10,7, 0,7, 10,7,20,6, 32,3, 30,17,18,25, 0,25, -18,25,-30,17], l:[17,.9],v:.7,q:.6},
  o:{b:[-14,16, -14,5,-8,-1, 0,-1, 8,-1,14,5, 14,16, 14,27,8,34, 0,34, -8,34,-14,27], l:[26,.7],v:0,q:0},
  u:{b:[-8,16, -8,10,-5,7, 0,7, 5,7,8,10, 8,16, 8,22,5,26, 0,26, -5,26,-8,22], l:[40,0],v:0,q:0},
  m:{b:[-24,8, -15,13,-7,14.5, 0,14.5, 7,14.5,15,13, 24,8, 15,13.5,7,15, 0,15, -7,15,-15,13.5], l:[44,0],v:.5,q:0},
  oh:{b:[-17,17, -17,2,-10,-6, 0,-6, 10,-6,17,2, 17,17, 17,33,10,42, 0,42, -10,42,-17,33], l:[33,.8],v:0,q:0},
  azeda:{b:[-19,14, -13,4,-6,15, 0,12, 6,9,13,20, 19,11, 13,20.5,6,9.5, 0,12.5, -6,15.5,-13,4.5], l:[44,0],v:0,q:0},
  triste:{b:[-24,24, -16,14,-8,11, 0,11, 8,11,16,14, 24,24, 16,14.5,8,11.5, 0,11.5, -8,11.5,-16,14.5], l:[44,0],v:0,q:0},
  mastiga:{b:[-15,13, -10,17,-5,18, 0,18, 5,18,10,17, 15,13, 11,20,6,22, 0,22, -6,22,-11,20], l:[44,0],v:.9,q:0}
};
const BOCA_N={};for(const k in BOCAS){const m=BOCAS[k];BOCA_N[k]=m.b.concat(m.l,m.v,m.q)}

/* ---------- dindin: sacola da arte oficial, com as cores do sabor ---------- */
const DOFICIAL={calda:'#1372C8',corpo:'#493A76',faixa:'#C2B6DB',faixa2:'#1372C8'};
function coresDindin(cor){if(!cor)return DOFICIAL;const[a,b]=cor;return{calda:b,corpo:a,faixa:clareia(a,.45),faixa2:b}}
function rgb(h){const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]}
function clareia(h,k){return'#'+rgb(h).map(v=>Math.round(v+(255-v)*k).toString(16).padStart(2,'0')).join('')}
function escurece(h,k){return'#'+rgb(h).map(v=>Math.round(v*(1-k)).toString(16).padStart(2,'0')).join('')}
const SACO=[ // contorno da sacola: inteira, com uma mordida, com duas
  'M-31 -87L31 -87L27.5 64C27 74 32 84 34 97L-36.5 95.5C-34 84 -27 75 -27 64Z',
  'M-31.5 -87.5L4.6 -87C1.5 -79 4 -70.5 10 -69.5C11.5 -70 14.5 -69 16.5 -66.5C16 -61.5 21 -58.5 28 -60L26.2 64C26 74 30.5 84 32.5 97L-36.5 95.5C-34 84 -27 75 -27 64Z',
  'M-30.5 -61C-24 -66 -17 -62 -15.5 -56.5C-12 -58.5 -6 -57 -4 -51.5C0 -54 7 -53 9 -47C13 -50 21 -49 28 -44L26.2 64C26 74 30.5 84 32.5 97L-36.5 95.5C-34 84 -27 75 -27 64Z'];
const MIOLO=[
  'M-25.5 -77L25.5 -77L22 62C21.5 74 14 82 -2 82C-16 82 -22 74 -22 62Z',
  'M-26 -77L-1 -77C-4 -68 2 -59.5 8.5 -60.5C8.5 -54 15 -51 22 -54.5L20.6 62C20 74 13 82 -2 82C-16 82 -22 74 -22 62Z',
  'M-24.5 -51C-20 -54 -14 -51 -13 -46C-9 -48 -4 -46 -2 -41C3 -44 8 -42 10 -37C14 -40 19 -39 22 -35L20.6 62C20 74 13 82 -2 82C-16 82 -22 74 -22 62Z'];
// dindin de verdade: a foto recortada, com contorno de figurinha (arquivo de 1 por 2), e a forma do brilho lilás em volta dela
const FOTO='M0 -98C23 -98 37 -86 37 -64L34 70C33 92 20 104 0 104C-20 104 -33 92 -34 70L-37 -64C-37 -86 -23 -98 0 -98Z';
function desenhaDindin(c,mord,id){mord=mord||0;const L=COR.linha,topo=mord===0?-77:mord===1?-77:-55,q=mord===2?26:0;
  return`<path class="n-t10" d="${SACO[mord]}" fill="${L}" stroke="${L}"/><path d="${SACO[mord]}" fill="#D9D1EC"/>
  <clipPath id="${id}"><path d="${MIOLO[mord]}"/></clipPath><path class="n-t8" d="${MIOLO[mord]}" fill="${L}" stroke="${L}"/>
  <g clip-path="url(#${id})"><path d="M-40 -95H40V95H-40Z" fill="${c.corpo}"/>
  <path d="M-40 -14C-18 6 0 18 40 30V66C6 58 -14 46 -40 20Z" fill="${c.faixa}"/><path d="M-40 20C-14 46 6 56 40 64V80C4 74 -16 64 -40 42Z" fill="${c.faixa2}"/>
  <path class="n-t4" d="M-40 ${topo-30}H40V${-29+q}H22C20 ${-36+q} 15 ${-41.5+q} 9.5 ${-41.5+q}C2 ${-41.5+q} 4 ${-24.5+q} -3 ${-24.5+q}C-11 ${-24.5+q} -7 ${-49+q} -17 ${-49+q}C-22 ${-49+q} -26 ${-46+q} -28 ${-40+q}H-40Z" fill="${c.calda}" stroke="${L}"/>
  <path d="M15 -90V90H40V-90Z" fill="${L}" opacity=".13"/><path d="M-17 ${topo+8}V${topo+18}" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".55"/></g>
  <path class="n-t3" d="M-24 88.5C-8 87.5 8 88 21 89.5" fill="none" stroke="${L}" stroke-linecap="round"/>`}


/* ---------- acessórios ---------- */
const L_=COR.linha;
function bolas(l,k,ex,ey){return l.map(b=>elipse(b[0]+(ex||0),b[1]+(ey||0),Math.max(.1,b[2]-k),Math.max(.1,b[2]-k))).join('')}
const PELO_=[[245,178,13],[252,164,12],[263,152,12.5],[276,143,12.5],[290,136,12],[304,130,12],[318,126,12],[332,123,12],[344,125,12.5],[350,136,11],[342,146,11],[328,149,11.5],[313,152,11.5],[298,157,11.5],[284,164,11.5],[270,173,12],[257,182,11.5]];
const PELO=PELO_.map(p=>[p[0],p[1]+1,p[2]]);
const FAIXA=membro(250,172,278,142,340,136,14,13.5,10),FAIXAL=membro(248,168,276,137.5,339,131.5,10.5,10,10);
function gorro(bal){ // bal: quanto a ponta balança, em graus
  const a=rad(bal),c=Math.cos(a),s=Math.sin(a),px=252,py=104,R=(x,y)=>{x-=px;y-=py;return f1(px+x*c-y*s)+' '+f1(py+x*s+y*c)},H=(x,y)=>{const m=rad(bal*.45),cc=Math.cos(m),ss=Math.sin(m);x-=px;y-=py;return f1(px+x*cc-y*ss)+' '+f1(py+x*ss+y*cc)};
  const cone=`M241 166C236 152 235 142 ${H(236,134)}C${R(226,142)} ${R(212,148)} ${R(197,148)}C${R(189,146)} ${R(188,138)} ${R(194,136)}C${R(214,128)} ${H(226,103)} ${H(247,88)}C270 72 308 76 340 122L330 140Z`;
  const dobra=`M253 107C244 115 ${H(237,122)} ${H(236,135)}C${H(235,145)} 238 152 240 160`;
  const pom=[[184,143,13],...[0,1,2,3,4,5,6,7].map(i=>[184+10.5*Math.cos(i*.785+.3),143+10.5*Math.sin(i*.785+.3),6.6])].map(b=>{const p=R(b[0],b[1]).split(' ');return[+p[0],+p[1],b[2]]});
  return{cone,dobra,pom,contorno:cone+FAIXA+bolas(PELO,0)+bolas(pom,0)}}
function desenhaGorro(bal,id){const g=gorro(bal);
  return`<path class="n-t10" d="${g.cone}" fill="${L_}" stroke="${L_}"/><path d="${g.cone}" fill="${COR.vermelho}"/>
  <clipPath id="${id}"><path d="${g.cone}"/></clipPath><g clip-path="url(#${id})"><path d="M340 122C318 96 286 104 268 128C262 138 262 150 264 166H345Z" fill="${COR.vermelho2}" opacity=".55"/><path d="M262 92C272 84 288 83 300 90" fill="none" stroke="#FF8D8A" stroke-width="5" stroke-linecap="round"/></g>
  <path class="n-t4" d="${g.dobra}" fill="none" stroke="${L_}" stroke-linecap="round"/>
  <path class="n-t10" d="${bolas(g.pom,0)}${bolas(PELO,0)}${FAIXA}" fill="${L_}" stroke="${L_}"/><path d="${bolas(g.pom,0)}${bolas(PELO,0)}${FAIXA}" fill="${COR.neve2}"/><path d="${bolas(g.pom,1.6,-2,-2.8)}${bolas(PELO.slice(0,10),1.4,-.6,-1.4)}${FAIXAL}" fill="${COR.neve}"/>`}
// boné de entrega
const BONE_C='M250 176C246 142 272 114 313 114C354 114 380 142 376 176C352 166 274 166 250 176Z',BONE_A='M246 177C270 160 356 160 380 177C388 183 386 192 376 191C340 180 286 180 250 191C240 192 238 183 246 177Z';
function desenhaBone(){return`<path class="n-t10" d="${BONE_C}${BONE_A}" fill="${L_}" stroke="${L_}"/><path d="${BONE_C}" fill="#0071EB"/><path d="M340 118C368 128 380 148 376 176L352 170C356 150 352 132 340 118Z" fill="#0A57B8"/><path d="M268 142C274 130 284 123 296 120" fill="none" stroke="#7DB6FA" stroke-width="5" stroke-linecap="round"/>
  <path d="${BONE_A}" fill="#0071EB" class="n-t10" stroke="${L_}" style="paint-order:stroke"/><path d="M250 186C286 176 340 176 376 186" fill="none" stroke="#0A57B8" stroke-width="5" stroke-linecap="round"/>
  <path class="n-t3" d="M296 156C289 156 286 150 290 146C289 140 296 137 300 140C303 132 316 131 320 138C327 134 334 139 332 146C338 149 336 156 329 156Z" fill="${COR.creme}" stroke="${L_}"/>`}
// chapéu de bruxa
const BRUXA_C='M266 170C276 140 286 116 300 96C306 84 326 66 352 66C344 76 340 84 341 94C346 122 352 146 360 170Z';
const BRUXA='M236 178C262 158 364 158 390 178C396 184 390 192 380 190C340 180 286 180 246 190C236 192 230 184 236 178Z';
function desenhaBruxa(bal){const a=rad(bal*.6),t=(x,y)=>{const X=x-318,Y=y-120;return f1(318+X*Math.cos(a)-Y*Math.sin(a))+' '+f1(120+X*Math.sin(a)+Y*Math.cos(a))};const c=`M266 170C276 140 286 116 300 96C${t(306,84)} ${t(326,66)} ${t(352,66)}C${t(344,76)} ${t(340,84)} ${t(341,94)}C346 122 352 146 360 170Z`;
  return`<path class="n-t10" d="${c}${BRUXA}" fill="${L_}" stroke="${L_}"/><path d="${c}" fill="${COR.roxo}"/><path d="M268 164C294 154 334 154 358 164L354 148C332 140 296 140 272 150Z" fill="${COR.dourado}"/><path d="${BRUXA}" fill="${COR.roxo}" class="n-t10" stroke="${L_}" style="paint-order:stroke"/><path d="M250 184C286 174 340 174 376 184" fill="none" stroke="#6A55A6" stroke-width="4" stroke-linecap="round"/>`}
// coisas que ela veste no rosto (acompanham o rosto)
const EXTRAS={
  bigode:`<g><path class="n-t10" d="M0 24C-9 16 -22 17 -31 25C-37 30 -33 38 -26 36C-20 35 -17 38 -11 38C-6 38 -3 36 0 33C3 36 6 38 11 38C17 38 20 35 26 36C33 38 37 30 31 25C22 17 9 16 0 24Z" transform="translate(-.4 -2)" fill="${L_}" stroke="${L_}" style="stroke-width:8"/><path d="M0 24C-9 16 -22 17 -31 25C-37 30 -33 38 -26 36C-20 35 -17 38 -11 38C-6 38 -3 36 0 33C3 36 6 38 11 38C17 38 20 35 26 36C33 38 37 30 31 25C22 17 9 16 0 24Z" transform="translate(-.4 -2)" fill="#FFFDF8"/><path d="M-24 25C-17 21 -10 21 -5 24" fill="none" stroke="#DCE3F0" stroke-width="3.4" stroke-linecap="round"/></g>`,
  vovo:`<g fill="none"><g stroke="${L_}" style="stroke-width:12"><ellipse cx="-38" cy="3" rx="27" ry="19"/><ellipse cx="40" cy="3" rx="27" ry="19"/><path d="M-11 -2C-6 -8 8 -8 13 -2M-65 -2L-95 -17M67 -2L97 -17"/></g><g fill="${COR.creme}" fill-opacity=".62"><ellipse cx="-38" cy="3" rx="25" ry="17"/><ellipse cx="40" cy="3" rx="25" ry="17"/></g><g stroke="${COR.dourado}" stroke-width="5.2"><ellipse cx="-38" cy="3" rx="27" ry="19"/><ellipse cx="40" cy="3" rx="27" ry="19"/><path d="M-11 -2C-6 -8 8 -8 13 -2M-65 -2L-94 -16.5M67 -2L96 -16.5" stroke-linecap="round"/></g><path d="M-55 0C-53 -6 -48 -10 -42 -11M23 0C25 -6 30 -10 36 -11" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
  sol:`<g><path class="n-t10" d="M-74 -42C-60 -47 -20 -47 -7 -42C-4 -40 4 -40 7 -42C20 -47 60 -47 74 -42C77 -20 68 7 42 8C22 9 9 -4 6 -22C4 -26 -4 -26 -6 -22C-9 -4 -22 9 -42 8C-68 7 -77 -20 -74 -42Z" fill="${L_}" stroke="${L_}" stroke-linejoin="round"/><path d="M-66 -37C-54 -41 -24 -41 -13 -37C-11 -18 -22 2 -42 2C-61 1 -68 -18 -66 -37ZM66 -37C54 -41 24 -41 13 -37C11 -18 22 2 42 2C61 1 68 -18 66 -37Z" fill="#3A3272"/><path d="M-57 -32L-46 -32L-58 -12C-61 -18 -61 -26 -57 -32ZM-38 -32H-32L-50 -4L-54 -7ZM23 -32L34 -32L22 -12C19 -18 19 -26 23 -32ZM42 -32H48L30 -4L26 -7Z" fill="#8F86C9"/></g>`
};
const ESTRELA='M0 -17C1.6 -5.5 5.5 -1.6 17 0C5.5 1.6 1.6 5.5 0 17C-1.6 5.5 -5.5 1.6 -17 0C-5.5 -1.6 -1.6 -5.5 0 -17Z';
const CORACAO='M0 19C-14 9 -21.5 0 -21.5 -9.5C-21.5 -17.5 -15.5 -22 -9.8 -22C-5 -22 -1.6 -19 0 -15.4C1.6 -19 5 -22 9.8 -22C15.5 -22 21.5 -17.5 21.5 -9.5C21.5 0 14 9 0 19Z';
const ASTRO='M0 -25L6.9 -8.6L24.5 -7.3L11 4.1L15.3 21.4L0 12.1L-15.3 21.4L-11 4.1L-24.5 -7.3L-6.9 -8.6Z';
const SACOLA='M-36 6C-37 2 -34 0 -31 0L31 0C34 0 37 2 36 6L41 78C41 84 38 87 33 87L-33 87C-38 87 -41 84 -41 78Z',ALCA='M-17 0C-17 -22 17 -22 17 0';
function desenhaSacola(){return`<path class="n-t10" d="${ALCA}" fill="none" stroke="${L_}" style="stroke-width:14"/><path d="${ALCA}" fill="none" stroke="${COR.lilas}" stroke-width="5.4"/>
  <path class="n-t10" d="${SACOLA}" fill="${L_}" stroke="${L_}"/><path d="${SACOLA}" fill="#5B49A0"/><path d="M22 0H31C34 0 37 2 36 6L41 78C41 84 38 87 33 87H24Z" fill="${COR.roxo}"/><path class="n-t4" d="M-36 5C-20 22 20 22 36 5" fill="none" stroke="${L_}"/>
  <path class="n-t4" transform="translate(0 52) scale(1.12)" d="M-17 13C-26 13 -29 4 -23 -1C-25 -9 -16 -14 -10 -10C-6 -20 10 -20 13 -10C21 -13 28 -6 24 1C29 6 26 13 18 13Z" fill="${COR.creme}" stroke="${L_}"/><path d="M-6 50v4M6 50v4" stroke="${L_}" stroke-width="4" stroke-linecap="round"/><path d="M-5 58c3 3 7 3 10 0" fill="none" stroke="${L_}" stroke-width="3" stroke-linecap="round"/>`}
const FONE='M-25 -52C-25 -58 -21 -62 -15 -62L15 -62C21 -62 25 -58 25 -52L25 42C25 48 21 52 15 52L-15 52C-21 52 -25 48 -25 42Z';
function desenhaFone(){return`<path class="n-t10" d="${FONE}" fill="${L_}" stroke="${L_}"/><path d="${FONE}" fill="${L_}"/><rect x="-20" y="-54" width="40" height="94" rx="6" fill="#0071EB"/><path d="M-20 -30H20V-48C20 -52 18 -54 14 -54H-14C-18 -54 -20 -52 -20 -48Z" fill="${COR.lilas}"/><path d="M-13 14C-19 14 -21 7 -16 4C-17 -2 -11 -6 -7 -3C-4 -11 8 -10 9 -3C15 -5 20 1 17 6C20 10 18 14 13 14Z" fill="${COR.creme}"/>`}

/* ---------- calda: colunas alternadas de vão e pingo, do alto da cabeça até os ombros ---------- */
const COL=[128,170,192,210,232,248,266,284,299,310,328,345,363,381,399,417,439,500];   // divisas; coluna par = vão, ímpar = pingo
const NIVEL=[ // onde cada coluna termina, em cada nível: 0 = fora de vista, 1 a 3 = camadas, 4 = passou da nuvem inteira
  [128,130,128,130,128,130,128,130,128,130,128,130,128,130,128,130,128],
  [150,156,150,156,164,179,159,172,160,188,158,175,162,184,150,156,150],
  [190,200,198,224,186,199,179,195,181,214,180,197,184,210,198,228,190],
  [236,268,226,256,205,211,199,206,201,238,199,206,203,232,224,264,240],
  [408,430,408,430,408,430,408,430,408,430,408,430,408,430,408,430,408]
];
const VISC=[1,1.5,1,1.9,1,1.3,1,1.8,1,1.2,1,1.6,1,1.9,1,1.4,1];   // cada pingo desce no seu ritmo
function linhaCalda(nv,puxa,alto){const N=COL.length-1,y=[],q=.5523;nv=clamp(nv,0,4);const a=Math.min(3,Math.floor(nv)),f=nv-a;
  for(let i=0;i<N;i++)y.push(mix(NIVEL[a][i],NIVEL[a+1][i],Math.pow(f,VISC[i]))+(i%2?puxa||0:0));
  for(let i=1;i<N;i+=2)y[i]=Math.max(y[i],Math.max(y[i-1],y[i+1])+3);
  const r=i=>(COL[i+1]-COL[i])/2,h=(i,j)=>j<0||j>=N?0:Math.min(r(i)*1.15,Math.abs(y[i]-y[j])*r(i)/(r(i)+r(j)));
  let d=`M${COL[0]} ${f1(alto)}V${f1(y[0])}`;
  for(let i=0;i<N;i++){const s=i%2?-1:1,x0=COL[i],x1=COL[i+1],c=(x0+x1)/2,hl=h(i,i-1),hr=h(i,i+1),R=r(i);
    d+=`L${x0} ${f1(y[i]+s*hl)}C${x0} ${f1(y[i]+s*hl*(1-q))} ${f1(c-R*q)} ${f1(y[i])} ${f1(c)} ${f1(y[i])}C${f1(c+R*q)} ${f1(y[i])} ${x1} ${f1(y[i]+s*hr*(1-q))} ${x1} ${f1(y[i]+s*hr)}`}
  // borda de cima só aparece quando a calda está indo embora
  return d+`V${f1(alto)}`+(alto>60?`C420 ${f1(alto+26)} 380 ${f1(alto-24)} 313 ${f1(alto)}C250 ${f1(alto+24)} 200 ${f1(alto-22)} ${COL[0]} ${f1(alto)}`:'')+'Z'}

/* ---------- poses: onde cada mão fica ----------
   x,y: punho | g: giro da mão | pu: dobra do punho | s: ombro x,y | sg: saída do ombro | L: comprimento | m: mão | e: tamanho */
const E0={x:150,y:365,g:90,pu:0,sx:161,sy:304.5,sg:163,L:106,m:'joia',e:1};
const D0={x:455,y:283,g:8,pu:-58,sx:444,sy:342,sg:30,L:150,m:'segura',e:1};
const esp=o=>({...o,x:626-o.x,g:-o.g,pu:-(o.pu||0),sx:626-o.sx,sg:180-o.sg});
const M=(x,y,g,m,o)=>({x,y,g,m,pu:0,sx:162,sy:300,sg:175,L:122,e:1,...o});
const FE=M(192,350,62,'punho',{sg:160,L:128,sy:304}); // punho fechado perto do corpo
const POSES={
  oficial:{E:E0,D:D0,prop:'dindin'},
  oi:{E:M(108,228,-10,'aberta',{sy:298,sg:172,L:104}),D:D0,prop:'dindin',inc:-2},
  joia:{E:E0,D:esp(FE),prop:null},
  pronta:{E:FE,D:esp(FE),prop:null},
  comemora:{E:M(108,220,-20,'aberta',{sy:296,sg:172,L:112}),D:esp(M(108,220,-20,'aberta',{sy:296,sg:172,L:112})),prop:null},
  vibra:{E:M(150,232,-14,'aberta',{sx:166,sy:296,sg:196,L:84,e:.84}),D:esp(M(150,232,-14,'aberta',{sx:166,sy:296,sg:196,L:84,e:.84})),prop:null},
  oiPerto:{E:M(157,232,-13,'aberta',{sx:166,sy:296,sg:196,L:84,e:.84}),D:D0,prop:'dindin',inc:-2},
  aceno:{E:M(150,232,-14,'aberta',{sx:166,sy:296,sg:196,L:84,e:.84}),D:esp(FE),prop:null},
  viva:{E:M(108,220,-20,'aberta',{sy:296,sg:172,L:112}),D:{...D0,x:500,y:226,g:14,pu:-14,sx:462,sy:302,sg:12,L:112},prop:'dindin'},
  aponta:{E:FE,D:esp(M(130,322,-82,'aponta',{sg:158,sx:168,sy:306,L:40,e:.95})),prop:null,inc:2},
  apontaBaixo:{E:FE,D:esp(M(118,322,-172,'aponta',{sg:202,L:82,sx:164,sy:298,e:.95})),prop:null,inc:3},
  apontaCima:{E:FE,D:esp(M(112,250,-12,'aponta',{sg:172,L:86,sy:302})),prop:null},
  mostra:{E:FE,D:esp(M(130,320,-64,'mostra',{sg:158,sx:168,sy:306,L:40})),prop:null,inc:2},
  bochechas:{E:M(202,350,14,'aberta',{sg:150,L:124,sy:308,e:.74}),D:esp(M(202,350,14,'aberta',{sg:150,L:124,sy:308,e:.74})),prop:null},
  abraca:{E:M(204,378,74,'aberta',{sg:158,L:122,sy:304,e:.92,vira:true}),D:esp(M(214,368,70,'aberta',{sg:158,L:122,sy:304,e:.92,vira:true})),prop:null},
  pensa:{E:FE,D:esp(M(228,396,8,'aponta',{sg:150,L:142,sy:312,e:.84})),prop:null,inc:-3},
  morde:{E:E0,D:{...D0,x:442,y:352,g:-60,pu:-32,sx:456,sy:318,sg:0,L:112},prop:'dindin',inc:-2},
  segura:{E:FE,D:D0,prop:'dindin'},
  entrega:{E:E0,D:{...esp(M(124,318,180,'punho',{sg:206,L:72,sx:164,sy:298})),pu:0},prop:'sacola',inc:2},
  celular:{E:E0,D:{...D0,g:4},prop:'celular'},
  forca:{E:M(112,262,10,'punho',{sg:176,L:84,sy:308,pu:-10}),D:esp(M(112,262,10,'punho',{sg:176,L:84,sy:308,pu:-10})),prop:null}
};
/* ---------- caras ---------- */
// pe/pd: pálpebra de cima esq/dir (0 aberta, 1 fechada) | b: pálpebra de baixo (0 solta, 1 oficial, 2 olho sorrindo) | i: inclinação | p: tamanho da pupila
// s: sobrancelha (0 some) | sy: altura | si: inclinação | c: bochecha | o: olho especial
const CARAS={
  feliz:{boca:'sorriso'},
  calma:{boca:'fechada',b:.75},
  risada:{boca:'risada',b:2,c:1.15},
  contente:{boca:'fechada',b:2,c:1.2},
  surpresa:{boca:'oh',b:0,p:.8,s:1,sy:-9},
  curiosa:{boca:'u',b:.2,s:1,sy:-6,si:6},
  pensando:{boca:'ladinho',b:.6,s:1,sy:-5,si:5,sd:5,olha:[.75,-.95]},
  esperta:{boca:'ladinho',be:2,bd:1,s:1,sy:-5,si:4,sd:-4},
  apaixonada:{boca:'sorriso',o:'coracao',c:1.35},
  estrelas:{boca:'risada',o:'astro',c:1.15},
  azeda:{boca:'azeda',pe:1,pd:.55,b:1,i:-5,c:1.25,s:1,sy:4,si:-10},
  sono:{boca:'m',pe:.56,pd:.56,b:.75,i:-4,c:1,s:1,sy:-4,si:6},
  bocejo:{boca:'oh',pe:1,pd:1,b:.8,c:1,s:1,sy:-8},
  dorme:{boca:'u',pe:1,pd:1,b:.5,c:1.1},
  gulosa:{boca:'fechada',pe:.3,pd:.3,b:1,lam:1,c:1.2},
  mastigando:{boca:'mastiga',b:1.9,c:1.35},
  forte:{boca:'sorriso',pe:.16,pd:.16,b:1,s:1,sy:5,si:-15,i:7},
  cheia:{boca:'u',b:.3,s:1,sy:-6,c:1.3,bo:.7},
  triste:{boca:'triste',b:.2,pe:.14,pd:.14,s:1,sy:-3,si:16,c:.7}
};
const CARA0={pe:0,pd:0,b:1,i:0,p:1,s:0,sy:0,si:0,sd:0,c:1,o:null,lam:0,bo:0,boca:'sorriso'};

/* ---------- a personagem ---------- */
let seq=0;
const ns='http://www.w3.org/2000/svg';
const QUADROS={cheio:[90,100,446,352],perto:[128,112,392,300],corpo:[138,118,350,288],busto:[148,120,330,270]};
function criaNuv(alvo,op){op=Object.assign({acessorio:null,quadro:'cheio',vivo:false,segue:false,pose:'oficial',cara:'feliz',halo:true,rotulo:'Nuv, a nuvenzinha da Nuv Dindins'},op||{});
  const id='nv'+(++seq),svg=document.createElementNS(ns,'svg'),q=QUADROS[op.quadro]||op.quadro;
  svg.setAttribute('viewBox',q.join(' '));svg.setAttribute('class','nuv');
  if(op.rotulo){svg.setAttribute('role','img');svg.setAttribute('aria-label',op.rotulo)}else svg.setAttribute('aria-hidden','true');
  const mao=l=>`<g class="n-mao" data-l="${l}"><path class="n-braco" data-k="b${l}" fill="none" stroke="${L_}" stroke-linecap="round"/>
    <g data-k="pat${l}"></g><path class="n-t10" data-k="c1${l}" fill="${L_}" stroke="${L_}"/><path data-k="c2${l}" fill="${COR.lilas}"/><path data-k="c3${l}" fill="${COR.creme}"/>
    <path class="n-t10" data-k="p1${l}" fill="${L_}" stroke="${L_}"/><path data-k="p2${l}" fill="${COR.lilas}"/><path data-k="p3${l}" fill="${COR.creme}"/><path data-k="em${l}" fill="${COR.creme}"/>
    <g data-k="prop${l}"></g>
    <path class="n-t10" data-k="f1${l}" fill="${L_}" stroke="${L_}"/><path data-k="f2${l}" fill="${COR.lilas}"/><path data-k="f3${l}" fill="${COR.creme}"/><path class="n-vinco" data-k="v${l}" fill="${L_}"/></g>`;
  const olho=l=>`<g data-k="olho${l}"><clipPath id="${id}o${l}"><path data-k="oc${l}"/></clipPath><path data-k="of${l}" fill="${COR.claro}"/><g clip-path="url(#${id}o${l})"><path data-k="pu${l}" fill="${L_}"/><path data-k="br${l}" fill="${COR.claro}"/></g><path class="n-t4" data-k="oo${l}" fill="none" stroke="${L_}" stroke-linejoin="round"/><path class="n-t4" data-k="ol${l}" fill="none" stroke="${L_}" stroke-linecap="round"/></g><g data-k="esp${l}"></g><path class="n-t4 n-sob" data-k="so${l}" fill="none" stroke="${L_}" stroke-linecap="round"/>`;
  svg.innerHTML=`<defs><clipPath id="${id}c"><path d="${CORPO}"/></clipPath><clipPath id="${id}b"><path data-k="bocaC"/></clipPath></defs><g data-k="ceu"></g>
  <g data-k="tudo">
   <g class="n-halo" fill="${COR.halo}" stroke="${COR.halo}" stroke-linejoin="round" stroke-linecap="round"${op.halo?'':' display="none"'}><path class="n-h" d="${CORPO}"/><path class="n-hb" data-k="hbE" fill="none"/><path class="n-hb" data-k="hbD" fill="none"/><path class="n-h2" data-k="hmE"/><path class="n-h2" data-k="hmD"/><g data-k="hprop"><path class="n-h2" data-k="hpropp"/></g><g data-k="hace"><path class="n-h2" data-k="hacep"/></g></g>
   <path d="${CORPO}" fill="${COR.sombra}"/><g clip-path="url(#${id}c)"><path d="${CORPO}" fill="${COR.creme}" transform="translate(3 -17)"/><g data-k="calda"></g></g>
   <path class="n-t5" d="${CORPO}${RISCOS}" fill="none" stroke="${L_}" stroke-linejoin="round" stroke-linecap="round"/>
   <g data-k="rosto"><ellipse data-k="boE" fill="${COR.bochecha}"/><ellipse data-k="boD" fill="${COR.bochecha}"/>
    ${olho('E')}${olho('D')}
    <path class="n-t47" data-k="nariz" d="M2.1 1.1A7.8 7.8 0 1 0 -1.2 14.3" transform="translate(-3.2 1.4)" fill="none" stroke="${L_}" stroke-linecap="round"/>
    <path data-k="boca" fill="${L_}"/><g clip-path="url(#${id}b)"><g data-k="ling"><path d="M-23 0C-17 -7.5 -8 -9 -1 -7.5C5 -11 17 -12 24 -7.5C30 6 18 22 0 22C-16 22 -26 14 -23 0Z" fill="${COR.lingua}"/><path class="n-t3" d="M-1 -8C-3.5 -5 -4.6 -2.4 -4.8 0" fill="none" stroke="${L_}" stroke-linecap="round"/></g></g><path class="n-t4" data-k="bocaO" fill="none" stroke="${L_}" stroke-linejoin="round"/>
    <path class="n-t4 n-fino" data-k="vinc" fill="none" stroke="${L_}" stroke-linecap="round"/><g class="n-fino" data-k="queixo"><path d="M-15 0C-8 7.5 8 7.5 15 0C9 11 -9 11 -15 0Z" fill="${COR.lilas}"/><path class="n-t3" d="M-15.5 0C-8 6 8 6 15.5 0" fill="none" stroke="${L_}" stroke-linecap="round"/></g>
    <g data-k="lamb"><path class="n-t4" d="M-4 7C-7 -2 -4 -14 5 -15C14 -15 16 -3 11 6C8 11 -2 12 -4 7Z" fill="${COR.lingua}" stroke="${L_}" stroke-linejoin="round"/></g>
    <g data-k="extra"></g></g>
   <g data-k="ace"></g>${mao('E')}${mao('D')}
  </g><g data-k="brilho"></g>`;
  alvo.appendChild(svg);
  const el={};svg.querySelectorAll('[data-k]').forEach(e=>{el[e.dataset.k]=e});
  const guard={};
  const at=(k,a,v)=>{const c=k+a;if(guard[c]===v)return;guard[c]=v;el[k].setAttribute(a,v)};
  const htm=(k,v)=>{const c=k+'#';if(guard[c]===v)return;guard[c]=v;el[k].innerHTML=v};

  /* molas */
  const P={},V={},T={},K={},O={};
  const def=(k,v,r,a)=>{P[k]=v;V[k]=0;T[k]=v;K[k]=[r,a]};
  def('x',0,170,20);def('y',0,170,20);def('inc',0,150,13);def('ex',1,300,15);def('ey',1,300,15);
  def('lx',.95,150,21);def('ly',-.05,150,21);def('rx',0,110,17);def('ry',0,110,17);def('rr',2,120,16);
  for(const k of['pe','pd'])def(k,0,900,58);
  def('be',1,300,28);def('bd',1,300,28);def('i',0,300,28);def('p',1,260,18);def('s',0,400,34);def('sy',0,260,20);def('si',0,260,20);def('sd',0,260,20);def('c',1,220,20);def('bo',0,220,16);def('lam',0,260,18);
  def('mb',1,420,34);def('mE',1,340,25);def('mD',1,340,25);
  for(const l of'ED'){const o=l==='E'?E0:D0;for(const k of['x','y','g','pu','sx','sy','sg','L','e'])def(l+k,o[k],k==='x'||k==='y'?190:200,k==='x'||k==='y'?17:19)}
  def('ps',1,300,17);def('pg',0,170,10);def('hat',0,90,6);def('as',1,280,15);def('ay',0,200,15);def('ag',0,160,12);
  def('esp',0,340,16);def('mur',0,200,20);def('fx',0,320,17);
  const maoN={E:{de:MAO_N.joia,pa:MAO_N.joia},D:{de:MAO_N.segura,pa:MAO_N.segura}};
  const vira={E:false,D:false};
  let bocaN={de:BOCA_N.sorriso,pa:BOCA_N.sorriso},propTipo='dindin',propCor=null,propFoto=null,mord=1,acess=null,olhoEsp=null,extra='',temOlhar=false,camadas=[],cara='feliz',pose='oficial',k=1;
  const vet=(o,t)=>{if(t>=.999&&t<=1.001)return o.pa;const r=new Array(o.pa.length);for(let i=0;i<r.length;i++)r[i]=o.de[i]+(o.pa[i]-o.de[i])*t;return r};
  const off=n=>O[n]||0;

  /* ---------- desenho ---------- */
  function desenha(){
    const ox=P.x+off('x'),oy=P.y+off('y'),ex=P.ex+off('ex'),ey=P.ey+off('ey'),inc=P.inc+off('inc');
    at('tudo','transform',`translate(${f1(BX+ox)} ${f1(BY+oy)}) rotate(${f1(inc)}) scale(${ex.toFixed(3)} ${ey.toFixed(3)}) translate(${-BX} ${-BY})${O.volta?` rotate(${f1(O.volta)} 313 268)`:''}`);
    // o que é solto atrasa em relação ao corpo
    const vy=V.y+(O.vy||0),vx=V.x+(O.vx||0),lgY=clamp(-vy*.05,-24,24),lgX=clamp(-vx*.05,-20,20);
    // rosto
    const RX=313.4+P.rx+P.lx*2.2-2,RY=262+P.ry+P.ly*3+P.mur;
    at('rosto','transform',`translate(${f1(RX)} ${f1(RY)}) rotate(${f1(P.rr)})`);
    for(const l of'ED'){const s=l==='E'?-1:1,rx=21.3,ry=31.7,pal=clamp(P[l==='E'?'pe':'pd']+(O['p'+l]||0),0,1),b=clamp(P[l==='E'?'be':'bd'],-.2,2),ri=clamp(b-1,0,1),
        cx=37.35*s+P.lx*1.2,cy=-22.1+ri*7;
      const arco=x=>-ry*Math.sqrt(Math.max(0,1-(x/rx)*(x/rx))),fecha=x=>13+8.5*(1-(x/rx)*(x/rx));
      const baixo=x=>{const u=x*s;let y=21.2+.01343*(u-21)*(u-21)*(b<=1?.35+.65*Math.max(0,b):1)+(b<=1?(1-b)*16:0);if(ri)y=mix(y,arco(x)+.6,ri*ri*(3-2*ri));return pal>.45?mix(y,fecha(x),(pal-.45)/.55):y};
      const topo=x=>{if(pal<.02)return-ry;const m=-ry-3+pal*(ry+16)-3.5*(1-(x/rx)*(x/rx))*(1-pal)-P.i*(x*s)/rx;return pal>.6?mix(m,fecha(x),(pal-.6)/.4):m};
      let d='',dl='';const n=44;for(let j=0;j<n;j++){const a=j/n*2*Math.PI-Math.PI/2,x=rx*Math.cos(a),y0=ry*Math.sin(a),lo=baixo(x),t=Math.min(topo(x),lo),y=y0<t?t:y0>lo?lo:y0;d+=(j?'L':'M')+f1(cx+x)+' '+f1(cy+y)}d+='Z';
      at('oc'+l,'d',d);at('of'+l,'d',d);at('oo'+l,'d',d);at('oo'+l,'class',ri>.8||pal>.9?'n-t5':'n-t4');
      // pupila com o corte de torta
      const pp=P.p,px=cx+P.lx*8*(1.02),py=cy+P.ly*9-1,prx=17*pp,pry=29*pp;
      at('pu'+l,'d',elipse(px,py,prx,pry));
      at('br'+l,'d',`M${f1(px-prx-6)} ${f1(py-10.5*pp)}L${f1(px-prx*.93)} ${f1(py-8.3*pp)}L${f1(px-prx*.33)} ${f1(py-.2)}L${f1(px-prx*.98)} ${f1(py+6*pp)}L${f1(px-prx-6)} ${f1(py+7*pp)}Z`);
      // risco da pálpebra de baixo passa do olho; some quando ela relaxa ou quando o olho sorri
      const f=(b<=1?clamp((b-.35)/.4,0,1):clamp(1-(b-1.1)/.3,0,1))*clamp(1-(pal-.6)/.25,0,1);
      if(f>.02){const u0=mix(9,-11.75,f),u1=mix(12,27.6,f);let q='';for(let j=0;j<=8;j++){const u=mix(u0,u1,j/8);q+=(j?'L':'M')+f1(cx+u*s)+' '+f1(cy+baixo(u*s))}dl=q}
      at('ol'+l,'d',dl||'M0 0');at('ol'+l,'opacity',f>.02?1:0);
      at('olho'+l,'opacity',olhoEsp&&P.esp>.35?0:1);
      if(olhoEsp){const e=Math.max(0,P.esp);htm('esp'+l,`<g transform="translate(${f1(cx)} ${f1(cy+3)}) scale(${(e*1.02).toFixed(3)}) rotate(${s*-6})">${olhoEsp==='coracao'?`<path class="n-t10" d="${CORACAO}" fill="${L_}" stroke="${L_}" stroke-linejoin="round"/><path d="${CORACAO}" fill="#F0566B"/><path d="M-13.5 -8C-13.5 -12.5 -11 -15 -8 -15.5" fill="none" stroke="#FFD9D4" stroke-width="4.5" stroke-linecap="round"/>`:`<path class="n-t10" d="${ASTRO}" fill="${L_}" stroke="${L_}" stroke-linejoin="round"/><path d="${ASTRO}" fill="${COR.dourado}"/><path d="M-9 -4L-3.5 -5.5L-1.5 -11" fill="none" stroke="#FFF3C9" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`}</g>`)}else htm('esp'+l,'');
      const so=clamp(P.s,0,1),sy=-68+P.sy+(1-so)*10+P.sd*s,si=-P.si*s;at('so'+l,'d',`M${f1(cx-13)} ${f1(sy+si*.45+4)}Q${f1(cx)} ${f1(sy-5)} ${f1(cx+13)} ${f1(sy-si*.45+4)}`);at('so'+l,'opacity',so>.05?1:0);
      const cc=P.c;at('bo'+l,'cx',f1(62*s));at('bo'+l,'cy',f1(17-ri*3));at('bo'+l,'rx',f1(14.8*mix(1,cc,.8)+P.bo*5));at('bo'+l,'ry',f1(9.4*cc+P.bo*5));at('bo'+l,'opacity',clamp(cc,.4,1))}
    if(extra)at('extra','transform',`translate(0 ${f1((1-P.fx)*-34)}) scale(${clamp(P.fx,0,1.3).toFixed(3)})`);
    // boca
    const m=vet(bocaN,P.mb+0),mx=-.4,my=26.6,B=(i)=>f1(m[i]+mx)+' '+f1(m[i+1]+my);
    const bd=`M${B(0)}C${B(2)} ${B(4)} ${B(6)}C${B(8)} ${B(10)} ${B(12)}C${B(14)} ${B(16)} ${B(18)}C${B(20)} ${B(22)} ${B(0)}Z`;
    at('boca','d',bd);at('bocaO','d',bd);at('bocaC','d',bd);
    at('ling','transform',`translate(${f1(mx+(m[6]+m[18])/2)} ${f1(my+m[24]+(1-m[25])*12)}) scale(${clamp(m[25],.3,1.1).toFixed(2)})`);
    const vz=clamp(m[26],0,1);at('vinc','d',`M${f1(m[0]+mx+2)} ${f1(m[1]+my-9*vz)}Q${f1(m[0]+mx+.5)} ${f1(m[1]+my+.5)} ${f1(m[0]+mx-10*vz)} ${f1(m[1]+my+3.4)}M${f1(m[12]+mx-2)} ${f1(m[13]+my-9*vz)}Q${f1(m[12]+mx-.5)} ${f1(m[13]+my+.5)} ${f1(m[12]+mx+10*vz)} ${f1(m[13]+my+3.4)}`);at('vinc','opacity',vz>.15?1:0);
    const qz=clamp(m[27],0,1);at('queixo','transform',`translate(${f1(mx+m[18])} ${f1(my+m[19]+7.6)}) scale(${mix(.5,1,qz).toFixed(2)})`);at('queixo','opacity',qz>.3?1:0);
    at('lamb','transform',`translate(${f1(m[12]+mx-9)} ${f1(m[13]+my+4)}) rotate(24) scale(${Math.max(0,P.lam).toFixed(2)})`);at('lamb','opacity',P.lam>.05?1:0);
    // calda
    if(camadas.length){const px=clamp(-vy*.03,-9,14);let c='';camadas.forEach((x,i)=>{if(x.n<=.02)return;const ult=i===camadas.length-1;
        c+=`<path class="n-t4" d="${linhaCalda(x.n,px,x.a)}" fill="${x.cor}" stroke="${L_}"/>`;
        if(ult&&x.n>.5&&x.a<60)c+=`<path d="M262 171C267 158 277 149 291 144" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" opacity=".62"/><circle cx="303" cy="141.5" r="2.7" fill="#fff" opacity=".62"/>`});htm('calda',c)}else htm('calda','');
    // mãos
    for(const l of'ED'){const s=(l==='E'?1:-1)*(vira[l]?-1:1),n=vet(maoN[l],clamp(P['m'+l],0,1.12)),hx=P[l+'x']+off(l+'x')+lgX,hy=P[l+'y']+off(l+'y')+lgY,g=P[l+'g']+off(l+'g'),e=P[l+'e'];
      const r=poeMao(n,hx,hy,g,s,e),temProp=propLado===l&&propTipo&&(P.ps>.02);
      const bd=braco(P[l+'sx'],P[l+'sy'],P[l+'sg'],hx,hy,g+P[l+'pu'],P[l+'L']);
      at('b'+l,'d',bd);at('c1'+l,'d',r.punho);at('c2'+l,'d',r.punho);at('c3'+l,'d',r.punhoL);
      const frente=maoN[l].pa===MAO_N.segura&&temProp;
      const pd=frente?r.palma:r.palma+r.dedos,pl=frente?r.palmaL:r.palmaL+r.dedosL;
      at('p1'+l,'d',pd);at('p2'+l,'d',pd);at('p3'+l,'d',pl);at('em'+l,'d',r.emenda);
      at('f1'+l,'d',frente?r.dedos:'M0 0');at('f2'+l,'d',frente?r.dedos:'M0 0');at('f3'+l,'d',frente?r.dedosL:'M0 0');at('v'+l,'d',r.vincos||'M0 0');
      if(op.halo){at('hb'+l,'d',bd);at('hb'+l,'fill',(l==='E'?hx>138:hx<488)&&hy>270?COR.halo:'none');at('hm'+l,'d',r.palma+r.dedos+r.punho+((l==='E'?hx>138:hx<488)&&hy>270?membro(P[l+'sx'],P[l+'sy'],(P[l+'sx']+hx)/2+(l==='E'?-8:8),(P[l+'sy']+hy)/2,hx,hy,9,9,4):''))}
      if(temProp){const t=`translate(${f1(r.s[0])} ${f1(r.s[1])}) rotate(${f1(propTipo==='sacola'?P.pg+off('pg'):g+P.pg+off('pg'))}) scale(${Math.max(0,P.ps).toFixed(3)})`;at('prop'+l,'transform',t);at('pat'+l,'transform',t);at('hprop','transform',t)}
      at('prop'+l,'display',temProp?'inline':'none');at('pat'+l,'display',temProp?'inline':'none')}
    at('hprop','display',propTipo&&P.ps>.02?'inline':'none');
    // acessório
    if(acess){const bal=P.hat+off('hat')+clamp(-vy*.10,-26,26)+clamp(vx*.08,-20,20);
      if(acess==='natal'){htm('ace',desenhaGorro(bal,id+'g'));at('hacep','d',gorro(bal).contorno)}
      const t=`translate(${f1(300)} ${f1(160+P.ay+off('ay'))}) rotate(${f1(P.ag+off('ag'))}) scale(${Math.max(0,P.as).toFixed(3)}) translate(-300 -160)`;at('ace','transform',t);at('hace','transform',t)}
  }
  /* ---------- relógio: só roda quando há algo se mexendo ---------- */
  let rodando=false,ult=0,tweens=[],visivel=true;
  function passo(t){if(!rodando)return;const dt=Math.min(.034,(t-ult)/1000||.016);ult=t;const y0=O.y||0,x0=O.x||0;
    for(const c in O)if(c!=='vy'&&c!=='vx')O[c]=0;
    tweens=tweens.filter(w=>{const u=clamp((t-w.t0)/w.dur,0,1);w.f(u,O);if(u>=1){w.fim();return false}return true});
    O.vy=((O.y||0)-y0)/dt;O.vx=((O.x||0)-x0)/dt;
    const h=1/120;let n=Math.max(1,Math.round(dt/h)),viva=tweens.length>0;
    for(const c in P){const[r,a]=K[c];let p=P[c],v=V[c],q=T[c];if(p===q&&v===0)continue;for(let i=0;i<n;i++){v+=((q-p)*r-v*a)*h;p+=v*h}
      if(Math.abs(q-p)<.002&&Math.abs(v)<.01){p=q;v=0}else viva=true;P[c]=p;V[c]=v}
    for(const x of camadas){for(let i=0;i<n;i++){x.v+=((x.t-x.n)*x.k-x.v*x.c)*h;x.n+=x.v*h}if(Math.abs(x.t-x.n)<.003&&Math.abs(x.v)<.01){x.n=x.t;x.v=0}else viva=true;if(x.some){x.a=Math.min(440,x.a+dt*x.some);viva=true}}
    if(camadas.some(x=>x.a>=436))camadas=camadas.filter(x=>x.a<436);
    if(op.vivo&&visivel){viva=true;const w=t/1000;O.ey=(O.ey||0)+Math.sin(w*1.9)*.007;O.ex=(O.ex||0)-Math.sin(w*1.9)*.005}
    desenha();if(viva)requestAnimationFrame(passo);else rodando=false}
  function acorda(){if(calmo()||op.parada){for(const c in P){P[c]=T[c];V[c]=0}desenha();return}if(!rodando){rodando=true;ult=performance.now();requestAnimationFrame(passo)}}
  const vai=o=>{for(const c in o)if(c in T)T[c]=o[c];acorda()};
  const tween=(dur,f)=>calmo()||op.parada?Promise.resolve():new Promise(fim=>{tweens.push({t0:performance.now(),dur,f,fim});acorda()});
  const dorme=ms=>new Promise(r=>setTimeout(r,ms));

  /* ---------- comandos ---------- */
  let propLado='D',piscaT,falaT=[],volta;
  const api={svg,P,T,V,K,vai,tween,dorme,acorda,desenha,
    get posicao(){return pose},get temAcessorio(){return !!acess},get expressao(){return cara},
    mao(l,m){const n=MAO_N[m];if(!n||maoN[l].pa===n)return;maoN[l]={de:vet(maoN[l],clamp(P['m'+l],0,1)),pa:n};P['m'+l]=0;V['m'+l]=0;T['m'+l]=1;acorda()},
    pose(n,o){const p=typeof n==='string'?POSES[n]:n;if(!p)return api;pose=n;const x={...p,...(o||{})};
      for(const l of'ED'){if(!x[l])continue;const h=x[l];for(const c of['x','y','g','pu','sx','sy','sg','L','e'])if(h[c]!==undefined)T[l+c]=h[c];api.mao(l,h.m);vira[l]=!!h.vira}
      T.inc=x.inc||0;if('prop'in x)api.prop(x.prop);acorda();return api},
    prop(t,cor){if(cor!==undefined)propCor=cor;const troca=t!==propTipo||cor!==undefined;
      if(t===null){T.ps=0;if(calmo()||op.parada)propTipo=null;else setTimeout(()=>{if(T.ps===0)propTipo=null},260);acorda();return api}
      if(troca||T.ps===0){const eraNada=!propTipo||P.ps<.1;propTipo=t;if(t==='dindin')mord=api._mord??1;pintaProp();T.ps=1;if(eraNada)P.ps=.2;else{P.ps=.82}}
      acorda();return api},
    sabor(cor,m){propCor=cor;mord=m??mord;api._mord=mord;if(propTipo!=='dindin'){api.prop('dindin',cor)}else{pintaProp();P.ps=.8;acorda()}return api},
    /** Põe um dindin de verdade na mão dela: o endereço da foto recortada. null volta pro desenho. Enquanto a foto não chega, fica o que estava. */
    foto(src){src=src||null;if(api._foto===src)return api;api._foto=src;const poe=()=>{if(api._foto!==src)return;propFoto=src;if(propTipo==='dindin'){pintaProp();P.ps=.8;acorda()}};
      if(!src)poe();else{const i=new Image();i.onload=poe;i.src=src;if(i.complete&&i.naturalWidth)poe()}return api},
    mordida(m){mord=m;api._mord=m;pintaProp();P.ps=.92;acorda()},
    cara(n,o){const c={...CARA0,...(CARAS[n]||{}),...(o||{})};cara=n;for(const x of['pe','pd','i','p','s','sy','si','sd','c','lam','bo'])T[x]=c[x];if(c.olha){T.lx=c.olha[0];T.ly=c.olha[1]}else if(temOlhar){T.lx=.95;T.ly=-.05}temOlhar=!!c.olha;T.be=c.be??c.b;T.bd=c.bd??c.b;
      if(c.o){olhoEsp=c.o;T.esp=1;if(P.esp>.5)P.esp=.6}else{T.esp=0;P.esp=0;olhoEsp=null}
      api.boca(c.boca);acorda();return api},
    boca(n){const b=BOCA_N[n];if(!b||bocaN.pa===b)return;bocaN={de:vet(bocaN,clamp(P.mb,0,1)),pa:b};P.mb=0;V.mb=0;T.mb=1;acorda()},
    olha(x,y,solta){const r=svg.getBoundingClientRect(),cx=r.left+r.width*.5,cy=r.top+r.height*.45,dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)||1,f=Math.min(1,d/(r.width*.9));
      vai({lx:clamp(dx/d*f*1.15,-1,1),ly:clamp(dy/d*f*1.1,-1,1),rx:dx/d*f*7,ry:dy/d*f*5});clearTimeout(volta);if(solta!==false)volta=setTimeout(()=>api.frente(),solta||2600)},
    olhaEm(e,solta){const r=e.getBoundingClientRect();api.olha(r.left+r.width/2,r.top+r.height/2,solta)},
    direcao(lx,ly){clearTimeout(volta);vai({lx,ly,rx:lx*6-5,ry:ly*5})},
    frente(){vai({lx:.95,ly:-.05,rx:0,ry:0})},
    puxa(dx,dy){const r=svg.getBoundingClientRect(),e=q[2]/(r.width||1);dx=clamp(dx*e*.55,-120,120);dy=clamp(dy*e*.45,-90,70);const s=Math.min(1,Math.hypot(dx,dy)/140);K.x=K.y=[260,26];K.inc=[220,22];T.x=dx;T.y=dy;T.inc=dx*.09;T.ex=1+Math.abs(dx)/140*.1-Math.abs(dy)/140*.04;T.ey=1+(dy<0?-dy:-dy*.7)/140*.14-Math.abs(dx)/140*.05;acorda();return s},
    solta(){K.x=K.y=[230,8.5];K.inc=[200,7];T.x=T.y=T.inc=0;T.ex=T.ey=1;acorda();setTimeout(()=>{K.x=K.y=[170,20];K.inc=[150,13]},1100)},
    pisca(){if(calmo())return;tween(170,(u,o)=>{const v=u<.4?u/.4:1-(u-.4)/.6;o.pE=v;o.pD=v})},
    pula(h,vezes){h=h||60;return tween(720,(u,o)=>{if(u<.16){const v=Math.sin(u/.16*Math.PI/2);o.ey-=.13*v;o.ex+=.1*v}else if(u<.62){const v=(u-.16)/.46;o.y-=h*4*v*(1-v);const e=Math.abs(1-2*v);o.ey+=.09*e-.13*Math.max(0,1-v*5);o.ex-=.06*e-.1*Math.max(0,1-v*5)}else{const v=(u-.62)/.38,a=Math.exp(-4.4*v)*Math.cos(v*11);o.ey-=.14*a*(1-v);o.ex+=.11*a*(1-v)}})},
    amassa(f){f=f||1;return tween(620,(u,o)=>{const a=Math.exp(-4.6*u)*Math.sin(u*17+.4)*(1-u);o.ey-=.17*f*a;o.ex+=.14*f*a})},
    gelatina(f){f=f||1;return tween(1150,(u,o)=>{const a=Math.exp(-2.8*u)*(1-u);o.ex+=.085*f*a*Math.sin(u*34);o.ey-=.085*f*a*Math.sin(u*34);o.inc+=3*f*a*Math.sin(u*34+1.2)})},
    chacoalha(f){f=f||1;return tween(560,(u,o)=>{const a=(1-u)*(1-u);o.x+=7*f*a*Math.sin(u*46);o.inc+=3.4*f*a*Math.sin(u*46+.8)})},
    gira(){return tween(900,(u,o)=>{const e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;o.volta=360*e;o.y-=44*4*u*(1-u)})},
    acena(n){n=n||3;return tween(360*n+200,(u,o)=>{const a=Math.min(1,u*8)*Math.min(1,(1-u)*6);o.Eg+=a*22*Math.sin(u*n*Math.PI*2);o.Ex+=a*9*Math.sin(u*n*Math.PI*2);o.inc+=a*1.6*Math.sin(u*n*Math.PI*2)})},
    batePalma(){return tween(900,(u,o)=>{const a=Math.min(1,u*8)*Math.min(1,(1-u)*6),s=Math.sin(u*6*Math.PI);o.Ex+=a*10*s;o.Dx-=a*10*s})},
    fala(txt,ms){falaT.forEach(clearTimeout);falaT=[];if(calmo())return 0;const MAP={a:'a',á:'a',ã:'a',â:'a',à:'a',e:'e',é:'e',ê:'e',i:'e',í:'e',o:'o',ó:'o',ô:'o',õ:'o',u:'u',ú:'u',m:'m',b:'m',p:'m'};
      let t=0;const lim=ms||2200;let ant='';for(const ch of String(txt).toLowerCase()){if(t>lim)break;const v=MAP[ch];if(ch===','||ch==='.'||ch==='!'||ch==='?'){falaT.push(setTimeout(()=>api.boca('fechada'),t));t+=150;ant='';continue}if(!v){t+=ch===' '?26:14;continue}if(v===ant){t+=40;continue}ant=v;falaT.push(setTimeout(()=>api.boca(v),t));t+=v==='m'?70:94}
      falaT.push(setTimeout(()=>api.boca((CARAS[cara]||{}).boca||'sorriso'),t+60));return t},
    acessorio(a,o){acess=a;o=o||{};const D={natal:()=>desenhaGorro(P.hat,id+'g'),bone:desenhaBone,bruxa:()=>desenhaBruxa(0)};
      if(!a){htm('ace','');at('hacep','d','M0 0');acorda();return api}
      htm('ace',D[a]());at('hacep','d',a==='natal'?gorro(P.hat).contorno:a==='bone'?BONE_C+BONE_A:BRUXA+BRUXA_C);
      if(!o.quieto&&!calmo()){P.as=.3;P.ay=-90;V.ay=0}T.as=1;T.ay=0;acorda();return api},
    tiraAcessorio(){if(!acess)return Promise.resolve();T.as=0;T.ay=-120;T.ag=-40;acorda();return dorme(320).then(()=>{api.acessorio(null);P.as=T.as=1;P.ay=T.ay=0;P.ag=T.ag=0})},
    opaGorro(){return tween(1100,(u,o)=>{const v=u<.75?u/.75:1,h=Math.sin(Math.PI*v);o.ay-=78*h;o.ag+=-360*(u<.75?v:1)*1;if(u>=.75)o.ag=0})},
    veste(x){extra=x&&EXTRAS[x]?EXTRAS[x]:'';if(extra){P.fx=.2;V.fx=0;T.fx=1}else{T.fx=0;P.fx=0}htm('extra',extra);acorda();return api},
    calda(l){camadas=l.map(x=>({cor:x.cor,n:x.n,t:x.n,v:0,a:40,k:60,c:11}));acorda();if(!rodando)desenha();return api},get camadas(){return camadas},
    get cheia(){return camadas.length},
    despeja(cor){for(const x of camadas)x.t=Math.min(3,x.t+1);camadas=camadas.filter((x,i)=>i>=camadas.length-3);camadas.push({cor,n:0,t:1,v:0,a:40,k:46,c:9.5});T.mur=camadas.length>2?7:camadas.length>1?3:0;if(calmo()||op.parada)for(const x of camadas)x.n=x.t;acorda();return api},
    recolhe(){const x=camadas.pop();if(!x)return api;T.mur=camadas.length>1?3:0;camadas.forEach((c,i)=>{c.t=camadas.length-i});if(calmo()||op.parada)for(const c of camadas)c.n=c.t;acorda();return api},
    escorre(){T.mur=0;if(calmo()||op.parada){camadas=[];P.mur=0;desenha();return Promise.resolve()}for(const x of camadas){x.t=4;x.k=90;x.c=17}setTimeout(()=>camadas.forEach(x=>x.some=760),230);acorda();return dorme(900)},
    brilha(n){if(calmo()||op.parada)return api;const pts=[[166,186,1],[134,227,.8],[389,131,1],[478,172,.8],[394,402,.8],[424,414,1],[120,300,.7],[506,268,.7]];const l=pts.slice().sort(()=>Math.random()-.5).slice(0,n||5);
      l.forEach(([x,y,e],i)=>{const g=document.createElementNS(ns,'g');g.innerHTML=`<path d="${ESTRELA}" fill="#614D83" stroke="#614D83" stroke-width="15" stroke-linejoin="round"/><path d="${ESTRELA}" fill="#FFF0DD"/>`;el.brilho.appendChild(g);const t0=performance.now()+i*70;const f=t=>{const u=(t-t0)/760;if(u<0){g.setAttribute('transform','scale(0)');return requestAnimationFrame(f)}if(u>=1)return g.remove();const s=e*(u<.35?1.15*Math.sin(u/.35*Math.PI/2):u<.55?1.15-.15*(u-.35)/.2:1-(u-.55)/.45);g.setAttribute('transform',`translate(${x} ${y}) rotate(${(u*50-20).toFixed(1)}) scale(${Math.max(0,s).toFixed(3)})`);requestAnimationFrame(f)};requestAnimationFrame(f)});return api},
    onde(ux,uy){const r=svg.getBoundingClientRect(),e=r.width/q[2];return[r.left+(ux+P.x+off('x')-q[0])*e,r.top+(uy+P.y+off('y')-q[1])*e]},
    farelo(cor,n){if(calmo()||op.parada)return api;for(let i=0;i<(n||9);i++){const c=document.createElementNS(ns,'g'),r=2.6+Math.random()*3.4;c.innerHTML=`<circle r="${f1(r)}" fill="${cor}" stroke="${L_}" stroke-width="2.4"/>`;el.brilho.appendChild(c);const a=-Math.PI*(.1+.8*Math.random()),v=90+Math.random()*130,t0=performance.now()+Math.random()*120;let vx=Math.cos(a)*v,vy=Math.sin(a)*v;
      const f=t=>{const u=(t-t0)/1000;if(u<0){c.setAttribute('transform','scale(0)');return requestAnimationFrame(f)}if(u>.75)return c.remove();c.setAttribute('transform',`translate(${f1(318+vx*u)} ${f1(300+vy*u+520*u*u)}) scale(${u>.5?((.75-u)*4).toFixed(2):1})`);requestAnimationFrame(f)};requestAnimationFrame(f)}return api},
    balanca(){return tween(1500,(u,o)=>{const a=Math.min(1,u*6)*Math.min(1,(1-u)*4);o.inc+=6*a*Math.sin(u*Math.PI*5);o.x+=9*a*Math.sin(u*Math.PI*5)})},
    morre(){clearInterval(piscaT);rodando=false;svg.remove()}};
  function pintaProp(){const k_='prop'+propLado;htm('pat'+propLado,'');at('hpropp','transform','translate(0 0)');if(propTipo==='dindin'){htm(k_,propFoto?`<image href="${propFoto}" x="-56" y="-112" width="112" height="224"/>`:desenhaDindin(coresDindin(propCor),mord,id+'m'+mord));at('hpropp','d',propFoto?FOTO:SACO[mord])}
    else if(propTipo==='sacola'){htm(k_,'');htm('pat'+propLado,`<g transform="translate(0 27)">${desenhaSacola()}</g>`);at('hpropp','d',SACOLA);at('hpropp','transform','translate(0 27)');return}else if(propTipo==='celular'){htm(k_,desenhaFone());at('hpropp','d',FONE)}else{htm(k_,'');at('hpropp','d','M0 0')}}

  // traço engorda quando ela fica pequena, para não sumir
  const mede=()=>{const w=svg.getBoundingClientRect().width||200;k=clamp(2.1/(5.4*w/q[2]),1,1.7);svg.style.setProperty('--k',k.toFixed(2));svg.classList.toggle('n-p',w<112)};
  if(op.estrelas){const E=[[166,186,1],[134,227,1],[389,131,1],[394,396,.68],[422,411,1],[448,385,.68]];
    htm('ceu',[[476,145],[485,155],[489,171]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="${COR.halo}"/>`).join('')+E.map(([x,y,e])=>`<g transform="translate(${x} ${y}) scale(${e})"><path d="${ESTRELA}" fill="#5B4585" stroke="#5B4585" stroke-width="${f1(15/e)}" stroke-linejoin="round"/><path d="${ESTRELA}" fill="#FFF0DD"/></g>`).join(''));
    htm('brilho',[[471.5,154,475,146,479.5,138.5],[476.5,161,483,156,491,150.5],[479.5,170,487,170.5,497,172]].map(p=>`<path class="n-t4" d="${membro(...p,.7,3.3,5)}" fill="${COR.azul}" stroke="${L_}" style="paint-order:stroke;stroke-width:6.4"/>`).join(''))}
  pintaProp();if(op.acessorio)api.acessorio(op.acessorio,{quieto:true});
  if(op.pose!=='oficial'||op.cara!=='feliz'){const p=op.parada;op.parada=true;api.pose(op.pose);api.cara(op.cara);for(const c in P){P[c]=T[c];V[c]=0}if(POSES[op.pose]&&POSES[op.pose].prop===null)propTipo=null;op.parada=p}
  mede();desenha();
  if(raiz.ResizeObserver)new ResizeObserver(mede).observe(svg);
  if(raiz.IntersectionObserver)new IntersectionObserver(e=>{visivel=e[0].isIntersecting;if(visivel&&op.vivo)acorda()}).observe(svg);
  if(!calmo()&&!op.parada)(function ciclo(){piscaT=setTimeout(()=>{if(visivel&&!document.hidden&&P.pe<.5&&P.pd<.5&&T.be<1.6&&T.bd<1.6&&!olhoEsp)api.pisca();ciclo()},2200+Math.random()*3400)})();
  if(op.vivo)acorda();
  return api}

/* medidas dos traços */
const CSS=`.nuv{display:block;width:100%;height:auto;overflow:visible;--k:1}.nuv path{stroke-linejoin:round}
.nuv .n-t10{stroke-width:calc(10px*var(--k))}.nuv .n-t8{stroke-width:calc(7.6px*var(--k))}.nuv .n-t5{stroke-width:calc(5.4px*var(--k))}.nuv .n-t47{stroke-width:calc(4.7px*var(--k))}.nuv .n-t4{stroke-width:calc(4.1px*var(--k))}.nuv .n-t3{stroke-width:calc(3.4px*var(--k))}
.nuv .n-braco{stroke-width:calc(17px + 4px*var(--k))}.nuv .n-h{stroke-width:calc(27px + 6px*(var(--k) - 1))}.nuv .n-h2{stroke-width:calc(32px + 8px*(var(--k) - 1))}.nuv .n-hb{stroke-width:calc(39px + 8px*(var(--k) - 1))}
.nuv.n-p .n-fino,.nuv.n-p .n-vinco{display:none}`;
if(typeof document!=='undefined'){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}

raiz.criaNuv=criaNuv;
raiz.NUV={EXTRAS,COR,POSES,CARAS,MAOS,BOCAS,desenhaDindin,coresDindin,clareia,escurece,ESTRELA,CORACAO,CORPO,calmo,sorteia,clamp,mix};
})(typeof window!=='undefined'?window:globalThis);
