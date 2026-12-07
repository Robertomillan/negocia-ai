// Uso: node tests/negocia.test.js   (carrega o app na ordem do index.html, com a tela simulada)
const fs=require('fs'),vm=require('vm'),assert=require('assert'),dir=__dirname+'/..';
const el=()=>new Proxy({style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},value:'',innerHTML:''},{get:(t,k)=>k in t?t[k]:(k==='querySelectorAll'?()=>[]:()=>null),set:(t,k,v)=>(t[k]=v,true)});
const store={};
const c={console,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=String(v),removeItem:k=>delete store[k]},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,MutationObserver:class{observe(){}},navigator:{},history:{pushState(){},replaceState(){}},location:{hash:''},addEventListener(){},scrollTo(){},requestAnimationFrame:()=>0,
document:{getElementById:el,querySelector:el,querySelectorAll:()=>[],createElement:el,addEventListener(){},head:{appendChild(){}},body:el(),documentElement:el()}};
c.window=c;vm.createContext(c);
// um script que não carrega derruba o teste: foi assim que o Beta 18 quebrou sem ninguém ver
for(const m of fs.readFileSync(dir+'/index.html','utf8').matchAll(/src="\.\/([^"?]+)/g))
  vm.runInContext(fs.readFileSync(dir+'/'+m[1],'utf8'),c,{filename:m[1]});

const neg=(events=[])=>({type:'product',title:'L200',asking:60000,target:45000,limit:50000,power:'low',events});
let fails=0;
const check=(nome,fn)=>{try{fn();console.log('ok   ',nome)}catch(e){fails++;console.log('FALHA',nome,'->',e.message.split('\n').join(' '))}};
const offer=(t,esperado,n=neg())=>check(`${t} = ${esperado}`,()=>assert.strictEqual(c.buildAnalysis(t,n).offer??null,esperado));

offer('Sessenta',60000);
offer('Cinquenta e oito mil',58000);
offer('quarenta e cinco mil e quinhentos',45500);
offer('52',52000);
offer('Tenho 42k',42000);
offer('3x iguais de 25 mil',75000);
offer('três parcelas de vinte mil',60000);
const anterior=neg([{speaker:'counterparty',analysis:{offer:58000}}]);
for(const t of ['seis vezes','em 6 vezes','6x']){
  offer(t,58000,anterior);                 // mantém o preço, muda só a condição
  offer(t,null);                           // sem preço anterior, não inventa um
  check(`${t}: nenhum valor extraído`,()=>assert.deepStrictEqual([...c.extractOffers(t,neg())],[]));
}
// correção do valor lido (última mensagem)
const run=code=>vm.runInContext(code,c);
const ultimo=()=>JSON.parse(JSON.stringify(run('getCurrent().events.at(-1)')));
const cenario=(eventos)=>{store[run('DBKEY')]=JSON.stringify({negotiations:[{...neg(eventos),id:'t',diagnosis:{bargaining:'Baixo',anchor:40000},chat:[]}],profile:{}});run("state.currentId='t';state.route='copilot';state.chat=[{role:'counterparty',text:'x'},{role:'tool-counterparty',text:'Preço percebido: R$ 80.000'}];state.lastAnalysis=null")};
const lida=()=>({speaker:'counterparty',text:'O carro tem 80000 km, faço por 55 mil',analysis:{offer:80000},structure:{quantity:null}});

check('corrigir troca o valor gravado e refaz a análise',()=>{cenario([lida()]);assert.strictEqual(c.corrigirLeitura(55000),true);const e=ultimo();assert.strictEqual(e.analysis.offer,55000);assert.strictEqual(e.text,lida().text);assert.strictEqual(e.corrigido,true);assert.ok(!JSON.stringify(e.analysis).includes('80.000'))});
check('"não é oferta" remove o valor',()=>{cenario([lida()]);c.corrigirLeitura(null);const e=ultimo();assert.strictEqual(e.analysis.offer??null,null);assert.ok(!JSON.stringify(e.analysis).includes('80.000'))});
check('corrige também a minha mensagem',()=>{cenario([{speaker:'me',text:'Tenho 2 carros, pago 42 mil',offer:2000,structure:{quantity:null}}]);c.corrigirLeitura(42000);assert.strictEqual(ultimo().offer,42000)});
check('valor corrigido vira o aviso no chat',()=>{cenario([lida()]);c.corrigirLeitura(55000);const t=run('state.chat.at(-1).text');assert.ok(t.includes('55.000')&&!t.includes('80.000'),t)});
check('valor inválido não altera nada',()=>{cenario([lida()]);for(const v of [0,-5,50,NaN])assert.strictEqual(c.corrigirLeitura(v),false);assert.strictEqual(ultimo().analysis.offer,80000)});

// alvo e limite coerentes no cadastro
const cria=(type,target,limit)=>{store[run('DBKEY')]=JSON.stringify({negotiations:[],profile:{}});c.alert=()=>{};run(`state.route='new';state.wizard={step:4,data:{type:'${type}',title:'t',asking:'100000',target:'${target}',limit:'${limit}'}}`);run('finishWizard()');return JSON.parse(store[run('DBKEY')]).negotiations.length};
for(const [tipo,alvo,limite,aceita] of [['product',80000,75000,0],['product',80000,85000,1],['product',80000,80000,1],['sale',90000,95000,0],['sale',90000,85000,1],['salary',90000,95000,0]])
  check(`${tipo}: alvo ${alvo}, limite ${limite} ${aceita?'aceita':'recusa'}`,()=>assert.strictEqual(cria(tipo,alvo,limite),aceita));

console.log(fails?`\n${fails} falha(s)`:'\ntudo passou');
process.exitCode=fails?1:0;
