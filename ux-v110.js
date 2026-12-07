/* Negocia.AI v0.9.16 - resumo primeiro, mensagem fixa embaixo e conferência de alvo/limite */
(function(){
  const prevFinishWizard=window.finishWizard;
  window.finishWizard=function(){
    const d=state.wizard.data,alvo=+d.target,limite=+d.limit,sobe=direction(d)==='up';
    if(alvo&&limite&&(sobe?limite>alvo:limite<alvo)){
      alert(sobe
        ?'Aqui o limite é o mínimo que você aceita: ele precisa ser igual ou menor que o alvo.'
        :'Aqui o limite é o máximo que você paga: ele precisa ser igual ou maior que o alvo.');
      state.wizard.step=2;render();
      return;
    }
    prevFinishWizard();
  };

  // À vista: valor entendido, resposta sugerida e próximo passo. O resto fica recolhido.
  function organizar(){
    const page=document.querySelector('.page'),box=page&&page.querySelector('.copilotbox');
    if(!box)return;

    const encerrar=box.querySelector(':scope > button.secondary');
    const tons=box.querySelector('.tonebar'),rotuloTom=tons&&tons.previousElementSibling;
    const cards=[...page.querySelectorAll('.card,.callout')].filter(el=>el.id!=='leitura'&&!el.parentElement.closest('.card'));
    const porTitulo=t=>cards.find(el=>{const h=el.querySelector('h3');return h&&h.textContent===t});
    const resposta=porTitulo('Resposta recomendada'),proximo=porTitulo('Próximo movimento');

    if(resposta){
      if(tons){resposta.insertBefore(tons,resposta.querySelector('.quote'));}
      const detalhes=document.createElement('details');
      detalhes.className='analise-completa';
      detalhes.innerHTML='<summary>Ver análise completa</summary>';
      cards.filter(el=>el!==resposta&&el!==proximo).forEach(el=>detalhes.appendChild(el));
      // a confiança era uma soma de pontos fixos, não uma medida de acerto
      [...page.querySelectorAll('.tiny')].filter(el=>el.textContent.startsWith('Confiança da leitura')).forEach(el=>el.remove());
      const painel=page.querySelector('.analysis-panel');
      page.insertBefore(resposta,box);
      if(proximo)page.insertBefore(proximo,box);
      page.insertBefore(detalhes,box);
      if(painel&&!painel.querySelector('.card,.callout'))painel.remove();
    }else if(tons){
      tons.remove();
    }
    if(rotuloTom)rotuloTom.remove();
    if(encerrar){encerrar.classList.add('encerrar');page.insertBefore(encerrar,box);}
  }

  const prevRenderCopilot=window.renderCopilot;
  window.renderCopilot=function(){prevRenderCopilot();organizar();};

  // depois de enviar, leva a tela ao que o app entendeu
  const prevSendCopilot=window.sendCopilot;
  window.sendCopilot=function(){
    const el=document.getElementById('copilotText');
    if(!el||!el.value.trim())return;
    prevSendCopilot();
    const leitura=document.getElementById('leitura');
    if(leitura&&leitura.scrollIntoView)leitura.scrollIntoView({block:'center'});
  };
})();
