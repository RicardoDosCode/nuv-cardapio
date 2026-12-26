// Regras do Clube da Nuv no cardápio. Rodar: node --test testes/*.mjs
// Os números são os mesmos do painel (src/lib/club-rules.ts): mudou lá, mude aqui.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
createRequire(import.meta.url)('../public/clube.js');
const C=globalThis.CLUBE,premio=id=>C.PREMIOS.find(p=>p.id===id);

/* ---------- prêmios e quanto vale um pedido ---------- */
test('os quatro prêmios custam 5, 9, 16 e 24 nuvens, e os maiores pedem mais dindins pagos junto',()=>{
  assert.deepEqual(C.PREMIOS.map(p=>[p.nuvens,p.dindins,p.paga,p.junto]),[[5,1,3,2],[9,1,0,2],[16,2,0,3],[24,3,0,4]]);
});

test('cada dindin pago vale 1 nuvem, e o pedido com 4 ou mais ganha uma extra',()=>{
  assert.deepEqual([0,1,3,4,7].map(n=>C.valeDoPedido(n)),[0,1,3,5,8]);
});

test('os presentes entram junto com o pedido, e pedido sem dindin pago não ganha nada',()=>{
  assert.equal(C.valeDoPedido(2,3),5);
  assert.equal(C.valeDoPedido(4,3),8);
  assert.equal(C.valeDoPedido(0,3),0);
});

test('o prêmio cobre o sabor até R$ 7, e acima disso a pessoa paga a diferença',()=>{
  assert.deepEqual([5,7,8,10].map(p=>C.pagaNoPremio(premio('um'),p)),[0,0,1,3]);
  assert.deepEqual([5,7,8,10].map(p=>C.pagaNoPremio(premio('por3'),p)),[3,3,4,6]);
});

test('situação mostra o maior prêmio que já dá, o próximo e quanto falta',()=>{
  const r=n=>{const s=C.situacao(n);return[s.premio?.id,s.proximo?.id,s.faltam]};
  assert.deepEqual(r(0),[undefined,'por3',5]);
  assert.deepEqual(r(5),['por3','um',4]);
  assert.deepEqual(r(13),['um','dois',3]);
  assert.deepEqual(r(24),['tres',undefined,0]);
  assert.deepEqual(r(31),['tres',undefined,0]);
});

test('a cartela tem os lugares do próximo prêmio: as que já entraram, as que esperam a Nuv e as de presente',()=>{
  const r=(...a)=>{const k=C.cartela(...a);return[k.lugares,k.cheias,k.vem,k.presente,k.sobra]};
  assert.deepEqual(r(0),[5,0,0,0,0]);
  assert.deepEqual(r(0,0,3),[5,0,0,3,0]);
  assert.deepEqual(r(7,1,5),[9,7,1,1,0]);   // o que não cabe na cartela fica só no texto
  assert.deepEqual(r(31,2),[24,24,0,0,7]);
});

test('sabores do prêmio: Pudim na frente, quem passa de R$ 7 no fim, sabor que acabou fica de fora',()=>{
  const f=(id,preco,disp=true)=>({id,preco,disp});
  const lista=C.saboresDoPremio([f('morango-nutella',8),f('morango',5),f('pudim',7),f('ovomaltine',6,false),f('ninho-oreo',6)]);
  assert.deepEqual(lista.map(x=>x.id),['pudim','morango','ninho-oreo','morango-nutella']);
});

test('levando 2 por vez, o dindin grátis sai no 3º pedido; levando 5, sai no 1º',()=>{
  assert.deepEqual([1,2,3,4,5].map(n=>C.pedidosAte(n,9)),[6,3,2,2,1]);
});

/* ---------- os dindins de verdade ---------- */
// os sabores saem do index.html, onde a Nuv edita o cardápio
const pagina=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const sabores=Object.fromEntries([...pagina.matchAll(/^ *\{id:'([\w-]+)',(.*?)cat:'.*?preco:([\d.]+)/gm)].map(([,id,ini,preco])=>[id,{preco:+preco,recorte:ini.match(/recorte:'([^']+)'/)?.[1]}]));

test('o cartão de cada prêmio mostra tantos dindins quantos ele dá, só de foto e de sabor que ele cobre inteiro',()=>{
  for(const p of C.PREMIOS){const l=C.ARTE[p.id].sabores;assert.equal(l.length,p.dindins,p.nome);assert.equal(new Set(l).size,l.length,p.nome);
    for(const id of l){assert.ok(sabores[id]?.recorte,`${id} sem recorte`);assert.ok(sabores[id].preco<=C.REGRAS.teto,`${id} passa do teto`)}}
});

test('os 8 sabores do álbum têm o dindin recortado da foto, e cada arquivo é leve',()=>{
  for(const id of C.ALBUM){assert.ok(sabores[id]?.recorte,`${id} sem recorte`);
    assert.ok(statSync(new URL('../public/'+sabores[id].recorte.split('?')[0],import.meta.url)).size<25e3,`${id} pesado`)}
});

/* ---------- a conta da pessoa ---------- */
const conta=(mais={})=>({nome:'Ana Souza',card:null,pedidos:[],codigo:null,...mais});
const card=(nuvens,mais={})=>({v:2,nuvens,esperando:0,vale:null,usados:0,convites:0,album:[],bonus:[],extrato:[],...mais});
const pedido=(codigo,pagos,mais={})=>({codigo,pagos,status:'novo',em:'2027-02-05T15:00:00Z',total:10,premio:0,...mais});
const resumo=a=>[a.nuvens,a.livre,a.vem,a.reservado,a.presentes.reduce((n,p)=>n+p.n,0)];

test('conta nova começa em zero, com o presente esperando a primeira compra',()=>{
  assert.deepEqual(resumo(C.andamento(conta())),[0,0,0,0,3]);
  assert.deepEqual(resumo(C.andamento(conta({convidado:true}))),[0,0,0,0,6]);   // veio por convite
});

test('pedido mandado não é nuvem: fica esperando a Nuv, e o saldo não muda',()=>{
  const a=C.andamento(conta({pedidos:[pedido('AB12',2)]}));
  assert.deepEqual(resumo(a),[0,0,5,0,0]);
  assert.deepEqual(a.esperando.map(p=>[p.codigo,p.vale]),[['AB12',5]]);
});

test('com dois pedidos esperando, só o mais antigo leva o presente',()=>{
  const a=C.andamento(conta({pedidos:[pedido('B',4,{em:'2027-02-05T16:00:00.5+00:00'}),pedido('A',2)]}));
  assert.deepEqual(a.esperando.map(p=>[p.codigo,p.vale]),[['A',5],['B',5]]);
});

test('pedido recusado sai da conta, devolve o presente e aparece como recusado',()=>{
  const a=C.andamento(conta({pedidos:[pedido('A',2,{status:'nao'})]}));
  assert.deepEqual(resumo(a),[0,0,0,0,3]);
  assert.deepEqual(a.recusados.map(p=>p.codigo),['A']);
});

test('o prêmio de um pedido esperando fica separado, e o de um recusado volta',()=>{
  assert.deepEqual(resumo(C.andamento(conta({card:card(14),pedidos:[pedido('A',2,{premio:9})]}))),[14,5,2,9,0]);
  assert.deepEqual(resumo(C.andamento(conta({card:card(14),pedidos:[pedido('A',2,{premio:9,status:'nao'})]}))),[14,14,0,0,0]);
});

test('aprovado que o saldo ainda não contou continua segurando o prêmio, pra ninguém usar duas vezes',()=>{
  const a=C.andamento(conta({card:card(9),pedidos:[pedido('A',2,{premio:9,status:'venda'})]}));
  assert.equal(a.livre,0);
  assert.equal(a.esperando[0].status,'venda');
});

test('pedido que ainda não chegou no banco conta uma vez só',()=>{
  const fila=[pedido('A',2,{premio:5}),pedido('B',1)];
  const a=C.andamento(conta({card:card(8),pedidos:[pedido('A',2,{premio:5})]}),fila);
  assert.deepEqual(resumo(a),[8,3,3,5,0]);
});

test('o presente de aniversário vem do painel, e pedido só com prêmio não gasta o presente',()=>{
  const c=conta({card:card(2,{bonus:[{t:'Presente de aniversário',n:5}]}),pedidos:[pedido('A',0),pedido('B',1,{em:'2027-02-05T16:00:00Z'})]});
  assert.deepEqual(C.andamento(c).esperando.map(p=>p.vale),[0,6]);
});

/* ---------- o empurrão no pedido ---------- */
test('o empurrão só aparece quando 1 ou 2 dindins a mais levam a um prêmio maior',()=>{
  const r=(...a)=>{const e=C.empurra(...a);return e&&[e.mais,e.premio.id]};
  assert.deepEqual(r(1,0,3),[1,'por3']);      // 1 + 3 de presente = 4: falta 1
  assert.deepEqual(r(2,6,0),[1,'um']);        // 6 + 2 = 8: falta 1 pro grátis
  assert.deepEqual(r(3,4,0),[1,'um']);        // com o 4º vem a extra: 4 + 5 = 9
  assert.deepEqual(r(1,6,0),[2,'um']);
  assert.equal(r(2,0,3),null);                // já dá, e o próximo está longe
  assert.equal(r(0,8,0),null);                // sem dindin pago, não tem empurrão
  assert.equal(r(2,30,0),null);
});

test('quantos dindins levar pra chegar no próximo prêmio, contando o presente e a extra',()=>{
  assert.equal(C.levando(0,3),2);    // conta nova: 2 + 3 de presente = 5
  assert.equal(C.levando(4),1);
  assert.equal(C.levando(5),4);      // com 3 chega a 8; o 4º traz a extra
  assert.equal(C.levando(8),1);
  assert.equal(C.levando(24),0);     // já está no maior prêmio
});

/* ---------- o mesmo pedido mandado duas vezes ---------- */
test('o mesmo pedido mandado de novo em até 2 horas usa a mesma chave, e outro pedido não',()=>{
  const agora=Date.UTC(2027,1,5,12),antes={key:'k1',sig:'pudim2',dono:'',t:agora-3600e3};
  assert.equal(C.mesmaChave(antes,{sig:'pudim2',dono:''},agora),'k1');
  assert.equal(C.mesmaChave(antes,{sig:'pudim2',dono:'ana'},agora),'k1');    // mandou, criou a conta e mandou de novo
  assert.equal(C.mesmaChave(antes,{sig:'pudim3',dono:''},agora),'');
  assert.equal(C.mesmaChave({...antes,t:agora-3*3600e3},{sig:'pudim2',dono:''},agora),'');
  assert.equal(C.mesmaChave({...antes,dono:'ana'},{sig:'pudim2',dono:'bia'},agora),'');
  assert.equal(C.mesmaChave({...antes,dono:'ana'},{sig:'pudim2',dono:''},agora),'');
  assert.equal(C.mesmaChave(null,{sig:'pudim2',dono:''},agora),'');
});

/* ---------- cadastro ---------- */
test('WhatsApp entra com 55, sem o 9 ou com pontuação, e fixo não vale',()=>{
  for(const t of['(85) 98765-4321','+55 85 98765-4321','85 8765-4321','5585987654321'])assert.equal(C.fone(t),'85987654321');
  for(const t of['','8532123456','98765-4321','(85) 9876'])assert.equal(C.fone(t),'');
  assert.equal(C.fone('85 9876-5432'),'');   // começa com 9 e tem 8 números: faltou um
});

test('a máscara do WhatsApp acompanha a digitação',()=>{
  assert.deepEqual(['8','85','859','8598765','85987654321','5585987654321'].map(C.mascara),['(8','(85','(85) 9','(85) 98765','(85) 98765-4321','(85) 98765-4321']);
});

test('e-mail sai em minúsculas e sem espaço, e o incompleto não passa',()=>{
  assert.equal(C.email(' Ana.Souza@Gmail.com '),'ana.souza@gmail.com');
  for(const t of['','ana','ana@','ana@gmail','ana @gmail.com','ana@gmail.c','a@b@c.com'])assert.equal(C.email(t),'',t);
});

test('pra entrar vale o WhatsApp ou o e-mail',()=>{
  assert.equal(C.usuario('(85) 98765-4321'),'85987654321');
  assert.equal(C.usuario('Ana@Gmail.com'),'ana@gmail.com');
  assert.equal(C.usuario('ana'),'');
});

test('senha: 6 ou mais, e não pode ser das mais óbvias, pedaço do WhatsApp nem o começo do e-mail',()=>{
  const e=s=>C.erroSenha(s,'(85) 98765-4321','ana.souza@gmail.com');
  for(const s of['','12','abc12','çã'.repeat(20)])assert.equal(e(s),'senha',s);
  for(const s of['111111','123456','987654','654321','8765432','ana.souza','Senha123','DINDIN','qwerty'])assert.equal(e(s),'senha_fraca',s);
  for(const s of['nuvem88','pudim é bom','Lia2019'])assert.equal(e(s),'',s);
});

test('aniversário: dia que não existe no mês não passa',()=>{
  assert.equal(C.aniversario('14','3'),'03-14');
  assert.equal(C.aniversario('29','2'),'02-29');
  assert.equal(C.aniversario('31','4'),'');
  assert.equal(C.aniversario('',''),'');
});

test('datas aparecem como a gente fala',()=>{
  assert.equal(C.dataCurta('2027-03-05'),'5/3');
  assert.equal(C.dataLonga('03-05'),'5 de março');
});

/* ---------- textos ---------- */
test('erro do banco vira frase com o que fazer, e a trava diz quanto tempo falta',()=>{
  assert.match(C.fraseDoErro({erro:'nao_confere'}),/WhatsApp, o e-mail ou a senha/);
  assert.match(C.fraseDoErro({erro:'ja_tem'}),/WhatsApp já tem conta/);
  assert.match(C.fraseDoErro({erro:'email_tem'}),/e-mail já tem conta/);
  assert.match(C.fraseDoErro({erro:'travado',minutos:15}),/15 minutos/);
  assert.match(C.fraseDoErro({erro:'travado',minutos:240}),/4 horas/);
  assert.match(C.fraseDoErro(null),/internet/);
  assert.match(C.fraseDoErro({erro:'coisa_nova'}),/WhatsApp/);
});

test('convite leva o código da pessoa e nada mais dela',()=>{
  const t=C.textoDoConvite('ABC234','https://exemplo.com/');
  assert.match(t,/https:\/\/exemplo\.com\/\?amigo=ABC234/);
  assert.match(t,/6 nuvens de presente/);   // 3 da primeira compra e 3 do convite
});

test('linhas do pedido no WhatsApp dizem o prêmio, os sabores e o que a pessoa paga',()=>{
  const l=C.linhasDoPremio(premio('dois'),[{nome:'Pudim',preco:7},{nome:'Morango c/ Nutella',preco:8}]);
  assert.equal(l,'☁️ Prêmio do Clube da Nuv (16 nuvens): 1 Pudim e 1 Morango c/ Nutella, por R$ 1,00');
  assert.equal(C.linhasDoPremio(premio('um'),[{nome:'Pudim',preco:7}]),'☁️ Prêmio do Clube da Nuv (9 nuvens): 1 Pudim, grátis');
  assert.equal(C.linhasDoPremio(premio('dois'),[{nome:'Pudim',preco:7},{nome:'Pudim',preco:7}]),'☁️ Prêmio do Clube da Nuv (16 nuvens): 2 Pudim, grátis');
});

test('as regras dizem que sair e voltar não repete os presentes',()=>{
  const r=C.REGULAMENTO.find(([t])=>/sair e voltar/i.test(t));
  assert.ok(r,'falta a regra de quem sai e volta');
  for(const p of [/perde/,/primeira compra/,/álbum/,/aniversário/])assert.match(r[1],p);
});

test('as regras escritas usam os mesmos números das contas',()=>{
  const t=C.REGULAMENTO.map(r=>r.join(' ')).join('\n');
  for(const p of C.PREMIOS)assert.ok(t.includes(`${p.nuvens} nuvens: ${p.nome}, junto de ${p.junto} pagos`),p.id);
  for(const x of['primeira compra dá mais 3','dá mais 1','90 dias','18 anos','R$ 7'])assert.ok(t.includes(x),x);
});
