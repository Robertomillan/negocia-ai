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
console.log(fails?`\n${fails} falha(s)`:'\ntudo passou');
process.exitCode=fails?1:0;
