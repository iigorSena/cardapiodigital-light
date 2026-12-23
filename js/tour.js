(function(){
  'use strict';
  const messages={
    root:['Escolha Doceria ou Pizzaria para explorar um modelo.'],
    pizza:['Monte uma pizza ou adicione outro produto ao carrinho.'],
    'pizza-checkout':['Revise os itens e escolha retirada ou delivery.'],
    'pizza-panel':['Use o seletor para simular as etapas do pedido no painel.']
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
