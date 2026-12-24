(function(){
  'use strict';
  const sizes=[{id:'300',name:'300 ml',price:18},{id:'500',name:'500 ml',price:26},{id:'700',name:'700 ml',price:34}];
  const bases=[{id:'classic',name:'Açaí tradicional',price:0},{id:'banana',name:'Açaí com banana',price:2},{id:'cup',name:'Açaí com cupuaçu',price:3}];
  const toppings=[
    {id:'granola',name:'Granola',price:0},{id:'banana',name:'Banana',price:0},{id:'coco',name:'Coco ralado',price:0},{id:'pacoca',name:'Paçoca',price:0},{id:'morango',name:'Morango',price:3},{id:'leite',name:'Leite em pó',price:2},{id:'creme',name:'Creme de avelã',price:5},{id:'castanha',name:'Castanha',price:4}
  ];
  const presets=[
    {id:'tradicional',name:'Clássico de banana e granola',image:'tradicional',toppings:['banana','granola'],prices:[20,28,36]},
    {id:'morango',name:'Morango com leite em pó',image:'morango',toppings:['morango','leite'],prices:[23,31,39]},
    {id:'coco',name:'Coco com paçoca',image:'coco',toppings:['coco','pacoca','banana'],prices:[22,30,38]},
    {id:'chocolate',name:'Avelã e castanha',image:'chocolate',toppings:['creme','castanha'],prices:[26,34,42]}
  ];
  const cartKey='acai-demo-cart-v1',orderKey='acai-demo-order-v1';
  const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),fmt=n=>money.format(n);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const btn=(text,cls,fn)=>{const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;};
  const guide=message=>window.showMenuGuide?.(message);
  function read(key,fallback){try{return JSON.parse(sessionStorage.getItem(key))??fallback;}catch{return fallback;}}
  function write(key,value){sessionStorage.setItem(key,JSON.stringify(value));}
  const find=(list,id)=>list.find(x=>x.id===id);
  function valid(r){return r&&(!r.preset||find(presets,r.preset))&&find(sizes,r.size)&&find(bases,r.base)&&Array.isArray(r.toppings)&&r.toppings.every(id=>find(toppings,id))&&Number.isSafeInteger(r.qty)&&r.qty>0;}
  let cart=read(cartKey,[]);cart=Array.isArray(cart)?cart.filter(valid):[];
  const save=()=>write(cartKey,cart);
  const unitPrice=r=>r.preset?find(presets,r.preset).prices[sizes.findIndex(s=>s.id===r.size)]:find(sizes,r.size).price+find(bases,r.base).price+r.toppings.reduce((s,id)=>s+find(toppings,id).price,0);
  const line=r=>unitPrice(r)*r.qty;
  const desc=r=>find(sizes,r.size).name+' · '+(r.preset?find(presets,r.preset).name:find(bases,r.base).name);
  const toppingNames=r=>r.toppings.map(id=>find(toppings,id).name).join(', ');
  function quantity(value,change,label){
    const wrap=el('div','qty-control menu-quantity'),input=el('input');input.type='number';input.min='1';input.step='1';input.value=value;input.setAttribute('aria-label','Quantidade de '+label);
    let qty=value;
    const minus=btn('−','',()=>set(qty-1)),plus=btn('+','',()=>set(qty+1));
    minus.setAttribute('aria-label','Diminuir quantidade');plus.setAttribute('aria-label','Aumentar quantidade');
    function set(n){qty=Number.isSafeInteger(n)&&n>=1?n:1;input.value=qty;minus.disabled=qty===1;change(qty);}
    input.addEventListener('input',()=>{const n=input.valueAsNumber;if(Number.isSafeInteger(n)&&n>=1){qty=n;minus.disabled=n===1;change(n);}});
    input.addEventListener('change',()=>set(input.valueAsNumber));minus.disabled=qty===1;wrap.append(minus,input,plus);return wrap;
  }
  function count(){const n=document.getElementById('acai-count');if(n)n.textContent=cart.reduce((s,r)=>s+r.qty,0);}
  function add(row){
    const key=r=>JSON.stringify([r.preset||'',r.size,r.base,r.toppings.slice().sort()]);
    const old=cart.find(r=>key(r)===key(row));if(old)old.qty+=row.qty;else cart.push(row);
    save();count();guide('Açaí adicionado. Clique no carrinho para revisar.');
  }
  function radios(title,items,selected,change){
    const field=el('fieldset'),group=el('div','acai-options');field.append(el('legend','',title),group);
    items.forEach(item=>{const label=el('label'),input=el('input');input.type='radio';input.name=title;input.value=item.id;input.checked=item.id===selected;
      label.append(input,document.createTextNode(item.name+(item.price?' · '+fmt(item.price):'')));group.append(label);
      input.addEventListener('change',()=>{if(input.checked)change(item.id);});});return field;
  }
  function readyMenu(){
    count();const mount=document.getElementById('acai-ready');
    presets.forEach(p=>{
      const card=el('article','acai-ready-card'),photo=el('img','acai-ready-photo');photo.src='img/acai/'+p.image+'.webp';photo.alt=p.name;photo.loading='lazy';
      const body=el('div','acai-ready-body'),label=el('label','field-label','Tamanho'),select=el('select','field-control');
      sizes.forEach((s,i)=>{const option=el('option','',s.name+' · '+fmt(p.prices[i]));option.value=s.id;select.append(option);});select.value='500';label.append(select);
      let qty=1;const total=el('div','builder-price'),amount=el('strong');total.append(el('span','','Total'),amount);
      function update(){amount.textContent=fmt(p.prices[sizes.findIndex(s=>s.id===select.value)]*qty);}
      select.addEventListener('change',update);
      const button=btn('Adicionar ao carrinho','solid cart-action',()=>{add({preset:p.id,size:select.value,base:'classic',toppings:p.toppings.slice().sort(),qty});button.textContent='Adicionado ✓';setTimeout(()=>button.textContent='Adicionar ao carrinho',1500);});
      body.append(el('h3','',p.name),el('p','muted',p.toppings.map(id=>find(toppings,id).name).join(' · ')),label,quantity(1,n=>{qty=n;update();},p.name),total,button);
      card.append(photo,body);mount.append(card);update();
    });
  }
  function menu(){
    count();const mount=document.getElementById('acai-builder'),box=el('div','acai-builder'),photo=el('div','food-photo'),img=el('img');
    img.src='img/acai.webp';img.alt='Açaí com frutas e granola';photo.append(img);
    const fields=el('div','acai-fields');box.append(photo,fields);mount.append(box);
    let size='500',base='classic',qty=1;const selected=new Set();
    const total=el('div','builder-price'),amount=el('strong');total.append(el('span','','Total dos copos'),amount);
    function update(){amount.textContent=fmt(unitPrice({size,base,toppings:[...selected]})*qty);}
    fields.append(el('span','kicker','CÉU DE SABORES'),el('h2','','Monte seu açaí'));
    fields.append(radios('Tamanho',sizes,size,id=>{size=id;update();}),radios('Base',bases,base,id=>{base=id;update();}));
    const set=el('fieldset','acai-toppings'),hint=el('p','muted','Escolha até 3 acompanhamentos grátis. Extras pagos são opcionais.');
    set.append(el('legend','','Acompanhamentos e extras'),hint);const checks=[];
    function sync(){const free=[...selected].filter(id=>find(toppings,id).price===0).length;
      checks.forEach(({input,t})=>{input.checked=selected.has(t.id);input.disabled=t.price===0&&free>=3&&!selected.has(t.id);});update();}
    toppings.forEach(t=>{
      const label=el('label'),input=el('input');input.type='checkbox';input.value=t.id;checks.push({input,t});
      const thumb=el('img','topping-thumb');thumb.src='img/acai/'+(t.id==='morango'?'morango-extra':t.id==='coco'?'coco-ralado':t.id)+'.webp';thumb.alt='';thumb.loading='lazy';
      label.append(input,thumb,el('span','',t.name),el('small','',t.price?'+'+fmt(t.price):'Grátis'));set.append(label);
      input.addEventListener('change',()=>{if(input.checked)selected.add(t.id);else selected.delete(t.id);sync();});
    });
    fields.append(set,quantity(qty,n=>{qty=n;update();},'açaí'),total);
    const button=btn('Adicionar ao carrinho','solid cart-action',()=>{add({size,base,toppings:[...selected].sort(),qty});selected.clear();sync();button.disabled=true;button.textContent='Adicionado';setTimeout(()=>{button.disabled=false;button.textContent='Adicionar outro';},1000);});
    fields.append(button);sync();
  }
  function checkout(){
    const list=document.getElementById('acai-review'),summary=document.getElementById('acai-summary'),send=document.getElementById('acai-send');
    const form=document.getElementById('acai-delivery'),fields=document.getElementById('acai-delivery-fields'),district=document.getElementById('acai-district');
    const street=document.getElementById('acai-street'),number=document.getElementById('acai-number'),extra=document.getElementById('acai-extra');
    const districts=window.SAO_LUIS_DELIVERY;
    districts.forEach(([name,fee])=>{const o=el('option','',name+' · '+fmt(fee));o.value=name;district.append(o);});
    const delivery=()=>form.elements.fulfillment.value==='delivery';
    const fee=()=>delivery()?(districts.find(([name])=>name===district.value)?.[1]||0):0;
    function update(){
      summary.replaceChildren();cart.forEach(r=>{const l=el('div','summary-line');l.append(el('span','',r.qty+' × '+desc(r)),el('strong','',fmt(line(r))));summary.append(l);});
      if(delivery()){const l=el('div','summary-line');l.append(el('span','','Entrega'+(district.value?' · '+district.value:'')),el('strong','',district.value?fmt(fee()):'Selecione o bairro'));summary.append(l);}
      document.getElementById('acai-total').textContent=fmt(cart.reduce((s,r)=>s+line(r),0)+fee());send.disabled=!cart.length;
    }
    function syncDelivery(){fields.hidden=!delivery();[district,street,number].forEach(n=>n.required=delivery());update();}
    form.addEventListener('change',()=>{syncDelivery();if(delivery())guide('Selecione o bairro e informe o endereço de entrega.');});
    function render(){
      list.replaceChildren();list.className='acai-review';
      if(!cart.length){const e=el('div','empty-state'),a=el('a','','Voltar ao cardápio');a.href='acai.html';e.append(el('p','','Seu carrinho está vazio.'),a);list.append(e);}
      cart.forEach((r,i)=>{
        const card=el('article','review-entry'),head=el('div','review-head'),price=el('strong','food-price',fmt(line(r)));
        head.append(el('h3','',desc(r)),price);card.append(head,el('p','muted',toppingNames(r)||'Sem acompanhamentos'));
        const actions=el('div','choice-row');
        actions.append(quantity(r.qty,n=>{r.qty=n;price.textContent=fmt(line(r));save();update();},desc(r)),btn('Remover','remove-btn',()=>{cart.splice(i,1);save();render();}));
        card.append(actions);list.append(card);
      });update();
    }
    send.addEventListener('click',()=>{
      if(!cart.length||!form.reportValidity())return;
      const order={id:String(Date.now()).slice(-6),created:new Date().toISOString(),status:'Novo',items:cart.map(r=>({...r,description:desc(r),toppingNames:toppingNames(r),amount:line(r)})),fulfillment:delivery()?'Delivery':'Retirada',district:delivery()?district.value:'',address:delivery()?street.value.trim()+', '+number.value.trim()+(extra.value.trim()?' · '+extra.value.trim():''):'',fee:fee()};
      order.total=order.items.reduce((s,r)=>s+r.amount,0)+order.fee;
      write(orderKey,order);cart=[];save();send.disabled=true;document.getElementById('acai-success').hidden=false;setTimeout(()=>location.href='acai-painel.html',2000);
    });
    render();syncDelivery();
  }
  function panel(){
    const mount=document.getElementById('acai-panel'),order=read(orderKey,null);
    if(!order){mount.append(el('p','empty-state','Nenhum pedido de demonstração disponível.'));return;}
    const card=el('article','panel-card'),head=el('div','panel-status-head'),badge=el('span','order-status-badge');
    badge.setAttribute('role','status');head.append(el('h2','','Pedido #'+order.id),badge);card.append(head,el('p','',new Date(order.created).toLocaleString('pt-BR')));
    const label=el('label','panel-status-field'),select=el('select','field-control');
    const statuses=['Novo','Em preparação','Aguardando retirada','Enviado','Concluído'];
    statuses.forEach(s=>{const o=el('option','',s);o.value=s;select.append(o);});select.value=statuses.includes(order.status)?order.status:'Novo';
    function status(){order.status=select.value;badge.textContent=order.status;badge.dataset.status=String(statuses.indexOf(order.status));write(orderKey,order);}
    label.append(el('span','field-label','Status do pedido'),select);card.append(label);status();select.addEventListener('change',status);
    order.items.forEach(r=>{const line=el('div','summary-line'),info=el('div','',r.qty+' × '+r.description);if(r.toppingNames)info.append(el('p','muted',r.toppingNames));line.append(info,el('strong','',fmt(r.amount)));card.append(line);});
    card.append(el('p','',order.fulfillment+(order.district?' · '+order.district+' · '+order.address:'')));
    if(order.fulfillment==='Delivery')card.append(el('p','','Entrega: '+fmt(order.fee)));
    card.append(el('div','summary-total','Total: '+fmt(order.total)));mount.append(card);
  }
  const page=document.body.dataset.guide;if(page==='acai')readyMenu();if(page==='acai-build')menu();if(page==='acai-checkout')checkout();if(page==='acai-panel')panel();
})();
