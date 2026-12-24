// Regras do Clube da Nuv no cardápio. Rodar: node --test testes/
// Os números são os mesmos do painel (src/lib/club-rules.ts): mudou lá, mude aqui.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
createRequire(import.meta.url)('../public/clube.js');
const C=globalThis.CLUBE,premio=id=>C.PREMIOS.find(p=>p.id===id);

test('os quatro prêmios custam 5, 9, 16 e 24 nuvens',()=>{
  assert.deepEqual(C.PREMIOS.map(p=>[p.nuvens,p.dindins,p.paga]),[[5,1,3],[9,1,0],[16,2,0],[24,3,0]]);
});

test('cada dindin pago vale 1 nuvem, e o pedido com 4 ou mais ganha uma extra',()=>{
  assert.deepEqual([0,1,3,4,7].map(n=>C.valeDoPedido(n)),[0,1,3,5,8]);
});

test('a primeira compra ganha mais 2, e pedido sem dindin pago não ganha nada',()=>{
  assert.equal(C.valeDoPedido(2,true),4);
  assert.equal(C.valeDoPedido(0,true),0);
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

test('a cartela tem os lugares do próximo prêmio, e o que passa do último vira sobra',()=>{
  assert.deepEqual(C.cartela(0),{lugares:5,cheias:0,sobra:0});
  assert.deepEqual(C.cartela(7),{lugares:9,cheias:7,sobra:0});
  assert.deepEqual(C.cartela(31),{lugares:24,cheias:24,sobra:7});
});

test('sabores do prêmio: Pudim na frente, quem passa de R$ 7 no fim, sabor que acabou fica de fora',()=>{
  const f=(id,preco,disp=true)=>({id,preco,disp});
  const lista=C.saboresDoPremio([f('morango-nutella',8),f('morango',5),f('pudim',7),f('ovomaltine',6,false),f('ninho-oreo',6)]);
  assert.deepEqual(lista.map(x=>x.id),['pudim','morango','ninho-oreo','morango-nutella']);
});

test('WhatsApp entra com 55, sem o 9 ou com pontuação, e fixo não vale',()=>{
  for(const t of['(85) 98765-4321','+55 85 98765-4321','85 8765-4321','5585987654321'])assert.equal(C.fone(t),'85987654321');
  for(const t of['','8532123456','98765-4321','(85) 9876'])assert.equal(C.fone(t),'');
  assert.equal(C.fone('85 9876-5432'),'');   // começa com 9 e tem 8 números: faltou um
});

test('a máscara do WhatsApp acompanha a digitação',()=>{
  assert.deepEqual(['8','85','859','8598765','85987654321','5585987654321'].map(C.mascara),['(8','(85','(85) 9','(85) 98765','(85) 98765-4321','(85) 98765-4321']);
});

test('senha: 4 números, e não pode ser das mais óbvias nem o fim do WhatsApp',()=>{
  assert.equal(C.erroSenha('12','85987654321'),'senha');
  for(const s of['1111','1234','2580','4321'])assert.equal(C.erroSenha(s,'85987654321'),'senha_fraca');
  assert.equal(C.erroSenha('4829','85987654829'),'senha_fraca');
  assert.equal(C.erroSenha('4829','85987654321'),'');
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

test('prêmio que já foi num pedido fica separado até o painel registrar, ou por 2 dias',()=>{
  const agora=Date.UTC(2027,1,5,12),usou={id:'um',nuvens:9,pedido:'A1B2',usados:2,t:agora-3600e3};
  assert.equal(C.separado(usou,{usados:2},agora),true);
  assert.equal(C.separado(usou,{usados:3},agora),false);
  assert.equal(C.separado({...usou,t:agora-49*3600e3},{usados:2},agora),false);
  assert.equal(C.separado(null,{usados:2},agora),false);
});

test('erro do banco vira frase com o que fazer, e a trava diz quanto tempo falta',()=>{
  assert.match(C.fraseDoErro({erro:'nao_confere'}),/WhatsApp ou a senha/);
  assert.match(C.fraseDoErro({erro:'travado',minutos:15}),/15 minutos/);
  assert.match(C.fraseDoErro({erro:'travado',minutos:240}),/4 horas/);
  assert.match(C.fraseDoErro(null),/internet/);
  assert.match(C.fraseDoErro({erro:'coisa_nova'}),/WhatsApp/);
});

test('convite leva o código da pessoa e nada mais dela',()=>{
  const t=C.textoDoConvite('ABC234','https://exemplo.com/');
  assert.match(t,/https:\/\/exemplo\.com\/\?amigo=ABC234/);
  assert.match(t,/3 nuvens/);
});

test('linhas do pedido no WhatsApp dizem o prêmio, os sabores e o que a pessoa paga',()=>{
  const l=C.linhasDoPremio(premio('dois'),[{nome:'Pudim',preco:7},{nome:'Morango c/ Nutella',preco:8}]);
  assert.equal(l,'☁️ Prêmio do Clube da Nuv (16 nuvens): 1 Pudim e 1 Morango c/ Nutella, por R$ 1,00');
  assert.equal(C.linhasDoPremio(premio('um'),[{nome:'Pudim',preco:7}]),'☁️ Prêmio do Clube da Nuv (9 nuvens): 1 Pudim, grátis');
  assert.equal(C.linhasDoPremio(premio('dois'),[{nome:'Pudim',preco:7},{nome:'Pudim',preco:7}]),'☁️ Prêmio do Clube da Nuv (16 nuvens): 2 Pudim, grátis');
});
