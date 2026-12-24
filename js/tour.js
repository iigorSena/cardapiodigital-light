(function(){
  'use strict';
  const messages={
    root:['Escolha Doceria, Pizzaria, Açaíteria ou Sorveteria para explorar um modelo.'],
    pizza:['Monte uma pizza ou adicione outro produto ao carrinho.'],
    'pizza-checkout':['Revise os itens e escolha retirada ou delivery.'],
    'pizza-panel':['Use o seletor para simular as etapas do pedido no painel.'],
    acai:['Escolha um açaí pronto ou abra Monte seu açaí para personalizar.'],
    'acai-build':['Escolha o tamanho, a base e os acompanhamentos do seu açaí.'],
    'acai-checkout':['Revise seu açaí e escolha retirada ou delivery.'],
    'acai-panel':['Use o seletor para simular o status do pedido.'],
    sorveteria:['Escolha um sabor pronto ou abra Monte seu sorvete.'],
    'sorveteria-build':['Escolha tamanho, sabores e coberturas para o seu sorvete.'],
    'sorveteria-checkout':['Confira os itens e escolha retirada ou delivery.'],
    'sorveteria-panel':['Acompanhe as etapas do pedido demonstrativo.']
  };
  let timer,fade;
  function show(message){
    let box=document.getElementById('menu-guide');
    if(!box){
      box=document.createElement('aside');box.id='menu-guide';box.className='menu-guide';
      const copy=document.createElement('div'),label=document.createElement('strong'),status=document.createElement('span'),close=document.createElement('button');
      label.textContent='Tutorial';status.className='guide-message';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      close.type='button';close.textContent='×';close.setAttribute('aria-label','Fechar dica');close.addEventListener('click',dismiss);
      copy.append(label,status);box.append(copy,close);document.body.append(box);
    }
    clearTimeout(timer);clearTimeout(fade);box.hidden=false;box.classList.remove('leaving');
    box.querySelector('.guide-message').textContent=message;timer=setTimeout(dismiss,10000);
  }
  function dismiss(){const box=document.getElementById('menu-guide');if(!box)return;clearTimeout(timer);box.classList.add('leaving');fade=setTimeout(()=>box.hidden=true,400);}
  window.showMenuGuide=show;
  const initial=messages[document.body.dataset.guide];
  if(initial){show(initial[0]);document.getElementById('guide-help')?.addEventListener('click',()=>show(initial[0]));}
})();
