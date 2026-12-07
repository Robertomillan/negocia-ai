/* Negocia.AI v0.9.15 - mostra o valor entendido e deixa o usuário corrigir */
(function(){
  const NUMEROS=/\d[\d.,]*\s*(?:k\b|mil\b)?|\b(?:dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|\S+entos|mil|milh[aã]o|milh[oõ]es)(?![\wÀ-ú])/gi;
  const ultimoEvento=n=>n&&n.events&&n.events.length?n.events[n.events.length-1]:null;
  const valorLido=e=>(e.speaker==='me'?e.offer:e.analysis&&e.analysis.offer)||null;

  // valor: número maior que 100 corrige; null significa "não é oferta"
  window.corrigirLeitura=function(valor){
    // o motor ignora valores até 100, por isso não são aceitos aqui
    if(valor!==null&&!(Number.isFinite(valor)&&valor>100))return false;
    const data=db.get(),i=data.negotiations.findIndex(x=>x.id===state.currentId);if(i<0)return false;
    const n=data.negotiations[i],e=ultimoEvento(n);if(!e||e.speaker==='system')return false;

    const q=e.structure&&e.structure.quantity;
    const estrutura={...(e.structure||{}),unitPrice:valor,total:q&&valor?q*valor:null};
    if(e.speaker==='me'){
      e.offer=valor;e.structure=estrutura;state.lastAnalysis=null;
    }else{
      // shortcut: a análise é refeita só com o preço (parcelas e condições da frase se perdem); guardar as condições à parte se isso incomodar
      const frase=valor===null?String(e.text).replace(NUMEROS,' '):`Faço por R$ ${Math.round(valor).toLocaleString('pt-BR')}`;
      const a=window.buildAnalysis(frase,{...n,events:n.events.slice(0,-1)});
      a.offer=valor;a.structure={...(a.structure||{}),...estrutura};
      e.analysis=a;e.structure=a.structure;state.lastAnalysis=a;
    }
    e.corrigido=true;

    const aviso=valor===null?'Entendido: essa mensagem não traz uma oferta.':`Valor corrigido por você: ${money(valor)}.`;
    const balao=state.chat[state.chat.length-1];
    if(balao&&String(balao.role).startsWith('tool'))balao.text=aviso;
    n.chat=JSON.parse(JSON.stringify(state.chat));
    n.updatedAt=new Date().toISOString();
    db.set(data);
    render();
    return true;
  };

  window.enviarCorrecao=function(){
    const el=document.getElementById('valorCorrigido');
    const valor=parseMoneyToken(el&&el.value);
    if(!window.corrigirLeitura(valor||NaN))showToast('Digite um valor acima de 100. Ex.: 55.000 ou 55 mil');
  };

  window.abrirCorrecao=function(){
    document.getElementById('leituraForm').hidden=false;
    document.getElementById('valorCorrigido').focus();
  };

  function cartao(e){
    const v=valorLido(e);
    const titulo=v?`Entendi: ${e.speaker==='me'?'sua posição':'oferta'} de <b>${money(v)}</b>`:'Não identifiquei um valor nesta mensagem';
    return `<div class="card" id="leitura"><div>${titulo}</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="secondary" onclick="abrirCorrecao()">${v?'Corrigir valor':'Informar valor'}</button>
        ${v?'<button class="secondary" onclick="corrigirLeitura(null)">Não é oferta</button>':''}
      </div>
      <div id="leituraForm" hidden style="margin-top:8px">
        <div class="field"><label for="valorCorrigido">Valor correto</label><input id="valorCorrigido" inputmode="text" placeholder="Ex.: 55.000 ou 55 mil"></div>
        <button class="primary" onclick="enviarCorrecao()">Salvar valor</button>
      </div></div>`;
  }

  const prevRenderCopilot=window.renderCopilot;
  window.renderCopilot=function(){
    prevRenderCopilot();
    const e=ultimoEvento(getCurrent()),chat=document.querySelector('.chat');
    if(e&&e.speaker!=='system'&&chat)chat.insertAdjacentHTML('afterend',cartao(e));
  };
})();
