(function(){
  'use strict';
  const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
  const fmt=n=>money.format(n), round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const sizes=[{id:'p',name:'Pequena',pieces:4},{id:'m',name:'Média',pieces:6},{id:'g',name:'Grande',pieces:8}];
  const flavors=[
    {id:'marg',name:'Marguerita',prices:[32,45,58]},
    {id:'cal',name:'Calabresa',prices:[34,48,62]},
    {id:'fran',name:'Frango com catupiry',prices:[36,51,66]},
    {id:'pep',name:'Pepperoni',prices:[38,54,70]},
    {id:'port',name:'Portuguesa',prices:[37,52,68]}
  ];
  const foods=[
    {id:'classic',cat:'hamburgueres',name:'Burger clássico',desc:'Carne grelhada, cheddar, alface e tomate no brioche.',price:27,img:'burger'},
    {id:'bacon',cat:'hamburgueres',name:'Bacon cheddar',desc:'Burger com cheddar, bacon crocante e molho da casa.',price:32,img:'burger'},
    {id:'duplo',cat:'hamburgueres',name:'Burger duplo',desc:'Duas carnes, queijo e cebola caramelizada.',price:38,img:'burger'},
    {id:'combo-p',cat:'combos',name:'Combo pizza',desc:'Pizza média marguerita, batata e refrigerante 350 ml.',price:59,img:'combo'},
    {id:'combo-b',cat:'combos',name:'Combo burger',desc:'Burger clássico, batata e refrigerante 350 ml.',price:39,img:'combo'},
    {id:'las-b',cat:'lasanhas',name:'Lasanha à bolonhesa',desc:'Massa fresca, molho de carne e muçarela.',price:35,img:'lasanha'},
    {id:'las-f',cat:'lasanhas',name:'Lasanha de frango',desc:'Frango cremoso, molho branco e muçarela.',price:33,img:'lasanha'},
    {id:'cola',cat:'bebidas',name:'Refrigerante 350 ml',desc:'Lata gelada. Sabor cola.',price:7,img:'bebida'},
    {id:'suco',cat:'bebidas',name:'Suco de laranja',desc:'Copo de 400 ml.',price:10,img:'bebida'},
    {id:'agua',cat:'bebidas',name:'Água mineral',desc:'Garrafa de 500 ml.',price:4,img:'bebida'}
  ];
  const extras=[{name:'Alface',price:0},{name:'Tomate',price:0},{name:'Cebola caramelizada',price:2},{name:'Queijo extra',price:3},{name:'Bacon extra',price:4},{name:'Molho da casa',price:0}];
  // Valores de exemplo para a demonstração em São Luís.
  const districts=[['Centro',7],['São Francisco',8],['Renascença',9],['Ponta d’Areia',10],['Calhau',11],['Cohama',10],['Cohafuma',11],['Turu',13],['Olho d’Água',14],['Anil',11],['Vinhais',10],['Maranhão Novo',10],['Angelim',12],['Cohab',14],['Cidade Olímpica',18],['Cidade Operária',17],['São Cristóvão',15],['Coroadinho',12],['João Paulo',10],['Monte Castelo',9],['Liberdade',9],['Alemanha',9],['Bequimão',11],['Parque Shalom',12],['Jardim Eldorado',13],['Vila Palmeira',10]];
  const cartKey='pizza-demo-cart-v1',orderKey='pizza-demo-order-v1';
  function read(key,fallback){try{return JSON.parse(sessionStorage.getItem(key))??fallback;}catch{return fallback;}}
  function write(key,value){sessionStorage.setItem(key,JSON.stringify(value));}
  let cart=read(cartKey,[]);if(!Array.isArray(cart))cart=[];
  cart=cart.filter(row=>row && Number.isInteger(row.qty) && row.qty>0 && (row.type==='pizza' ? sizes.some(s=>s.id===row.size)&&Array.isArray(row.flavors)&&row.flavors.length>=1&&row.flavors.length<=2&&row.flavors.every(id=>flavors.some(f=>f.id===id)) : foods.some(f=>f.id===row.id)));
  const save=()=>write(cartKey,cart);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const btn=(text,cls,fn)=>{const n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;};
  const guide=message=>window.showMenuGuide?.(message);
  const image=(name,alt)=>{const box=el('div','food-photo'),img=el('img');img.src='img/pizzaria/'+name+'.webp';img.alt=alt;img.loading='lazy';box.append(img);return box;};
  function flavorPrice(size,id){const i=sizes.findIndex(s=>s.id===size);return flavors.find(f=>f.id===id).prices[i];}
  function portionPrice(size,id,halves){return round(flavorPrice(size,id)/(halves?2:1));}
  function pizzaPrice(size,ids){return round(ids.reduce((sum,id)=>sum+portionPrice(size,id,ids.length===2),0));}
  function name(row){return row.type==='pizza'?'Pizza '+sizes.find(s=>s.id===row.size).name+' · '+row.flavors.map(id=>flavors.find(f=>f.id===id).name).join(' / '):foods.find(f=>f.id===row.id).name;}
  function price(row){return row.type==='pizza'?pizzaPrice(row.size,row.flavors):foods.find(f=>f.id===row.id).price;}
  function isBurger(row){return row.type==='food' && foods.find(f=>f.id===row.id)?.cat==='hamburgueres';}
  function extra(row){return (row.extras||[]).reduce((sum,n)=>sum+(extras.find(e=>e.name===n)?.price||0),0);}
  function line(row){return round((price(row)+extra(row))*row.qty);}
  function add(row,qty=1){
    const key=JSON.stringify([row.type,row.id||'',row.size||'',row.flavors||[]]);
    const existing=cart.find(r=>JSON.stringify([r.type,r.id||'',r.size||'',r.flavors||[]])===key && !(r.extras||[]).length);
    if(existing)existing.qty+=qty;else cart.push({...row,qty,extras:[]});
    save();updateCount();guide('Item adicionado. Clique no carrinho para revisar seu pedido.');
  }
  function updateCount(){const n=document.getElementById('pizza-count');if(n)n.textContent=cart.reduce((sum,r)=>sum+r.qty,0);}
  function quantityControl(label,onChange){
    const wrap=el('div','qty-control menu-quantity'),input=el('input');
    input.type='number';input.min='1';input.step='1';input.value='1';
    input.setAttribute('aria-label','Quantidade de '+label);
    let value=1;
    const minus=btn('−','',()=>set(value-1)),plus=btn('+','',()=>set(value+1));
    minus.setAttribute('aria-label','Diminuir quantidade de '+label);
    plus.setAttribute('aria-label','Aumentar quantidade de '+label);
    function set(n){value=Number.isSafeInteger(n)&&n>=1?n:1;input.value=value;minus.disabled=value===1;onChange(value);}
    input.addEventListener('input',()=>{const n=input.valueAsNumber;if(Number.isSafeInteger(n)&&n>=1){value=n;minus.disabled=n===1;onChange(n);}});
    input.addEventListener('change',()=>set(input.valueAsNumber));
    minus.disabled=true;wrap.append(minus,input,plus);return wrap;
  }
  function selectOptions(values,selected){const s=el('select','field-control');values.forEach(v=>{const o=el('option','',v.name);o.value=v.id;s.append(o);});s.value=selected;return s;}
  function field(text,control){const label=el('label','field-label');label.append(el('span','',text),control);label.style.display='grid';label.style.gap='5px';return label;}
  function builder(){
    const box=el('div','builder'),fields=el('div','builder-fields');
    box.append(image('pizza','Pizza artesanal com dois sabores'),fields);
    fields.append(el('span','kicker','PIZZA PERSONALIZADA'),el('h3','','Monte sua pizza'),el('p','muted','Escolha o tamanho e um ou dois sabores.'));
    const size=selectOptions(sizes.map(s=>({id:s.id,name:s.name+' · '+s.pieces+' fatias'})),'m');
    fields.append(field('Tamanho',size));
    const mode=el('div','choice-row'),one=el('input'),two=el('input');
    [one,two].forEach((r,i)=>{r.type='radio';r.name='flavor-mode';r.value=String(i+1);});
    one.checked=true;
    [one,two].forEach((r,i)=>{const l=el('label');l.append(r,document.createTextNode(i?'2 sabores':'1 sabor'));mode.append(l);});
    fields.append(el('span','field-label','Quantidade de sabores'),mode);
    const first=selectOptions(flavors,'marg'),second=selectOptions(flavors,'cal');
    const secondField=field('Segundo sabor',second);secondField.hidden=true;
    fields.append(field('Primeiro sabor',first),secondField);
    let qty=1;
    const cost=el('div','builder-price'),amount=el('strong');cost.append(el('span','','Total das pizzas'),amount);
    const quantity=quantityControl('pizza',n=>{qty=n;refresh();});
    const breakdown=el('p','pizza-breakdown');breakdown.setAttribute('aria-live','polite');
    const note=el('p','builder-note','Em dois sabores, cada metade custa 50% do preço do respectivo sabor.');
    const addButton=btn('Adicionar ao carrinho','solid',()=>{const ids=chosen();if(!ids)return;add({type:'pizza',size:size.value,flavors:ids.slice().sort()},qty);addButton.textContent='Adicionado ✓';setTimeout(()=>addButton.textContent='Adicionar ao carrinho',1500);});
    function chosen(){if(one.checked)return [first.value];return first.value===second.value?null:[first.value,second.value];}
    function refresh(){
      secondField.hidden=!two.checked;
      if(two.checked && first.value===second.value)second.value=flavors.find(f=>f.id!==first.value).id;
      const halves=two.checked;
      [first,second].forEach(select=>[...select.options].forEach(option=>{
        const flavor=flavors.find(f=>f.id===option.value);
        option.textContent=flavor.name+' · '+fmt(portionPrice(size.value,flavor.id,halves))+(halves?' / metade':' / pizza');
      }));
      const ids=chosen();amount.textContent=ids?fmt(round(pizzaPrice(size.value,ids)*qty)):'Escolha sabores diferentes';
      breakdown.textContent=ids&&halves?ids.map(id=>flavors.find(f=>f.id===id).name+' '+fmt(portionPrice(size.value,id,true))).join(' + ')+' = '+fmt(pizzaPrice(size.value,ids))+' por pizza':'';
      addButton.disabled=!ids;
    }
    [size,one,two,first,second].forEach(c=>c.addEventListener('change',refresh));
    two.addEventListener('change',()=>{if(two.checked)guide('Escolha dois sabores. Cada metade custa 50% do preço do próprio sabor.');});
    fields.append(quantity,breakdown,cost,note,addButton);refresh();return box;
  }
  const categories=[['pizzas','Pizzas'],['hamburgueres','Hambúrgueres'],['combos','Combos'],['lasanhas','Lasanhas'],['bebidas','Bebidas']];
  function menu(){
    updateCount();const catalog=document.getElementById('pizza-catalog');
    categories.forEach(([id,label])=>{
      const section=el('section','food-section');section.id=id;section.append(el('h2','section-title',label));
      if(id==='pizzas')section.append(builder());
      else {
        const grid=el('div','food-grid');
        foods.filter(f=>f.cat===id).forEach(f=>{
          const card=el('article','food-card'),photo=image(f.img,'Imagem ilustrativa de '+f.name),info=el('div','food-info');
          info.append(el('h3','',f.name),el('p','',f.desc),el('strong','food-price',fmt(f.price)));
          let qty=1;
          const totalLabel=el('span','menu-item-total','Total: '+fmt(f.price));
          const quantity=quantityControl(f.name,n=>{qty=n;totalLabel.textContent='Total: '+fmt(round(f.price*n));});
          const b=btn('Adicionar ao carrinho','solid',()=>{add({type:'food',id:f.id},qty);b.textContent='Adicionado ✓';setTimeout(()=>b.textContent='Adicionar ao carrinho',1500);});
          const actions=el('div','food-actions');actions.append(quantity,b);
          info.append(actions,totalLabel);card.append(photo,info);grid.append(card);
        });section.append(grid);
      }catalog.append(section);
    });
    const links=[...document.querySelectorAll('.pizza-nav a')];
    function active(){let current=categories[0][0];const offset=document.querySelector('.show-header').offsetHeight+document.querySelector('.pizza-nav').offsetHeight+18;categories.forEach(([id])=>{if(document.getElementById(id).getBoundingClientRect().top<=offset)current=id;});links.forEach(a=>{a.classList.toggle('active',a.hash==='#'+current);if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
    window.addEventListener('scroll',active,{passive:true});window.addEventListener('resize',active);active();
    if(location.hash){const target=document.getElementById(location.hash.slice(1));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
  }
  function checkout(){
    const list=document.getElementById('pizza-review'),summary=document.getElementById('pizza-summary'),send=document.getElementById('pizza-send');
    const form=document.getElementById('delivery-form'),district=document.getElementById('district'),fields=document.getElementById('delivery-fields');
    const street=document.getElementById('street'),number=document.getElementById('number'),extraInput=document.getElementById('extra');
    districts.forEach(([n,fee])=>{const o=el('option','',n+' · '+fmt(fee));o.value=n;district.append(o);});
    const delivery=()=>form.elements.fulfillment.value==='delivery';
    const fee=()=>delivery()?(districts.find(([n])=>n===district.value)?.[1]||0):0;
    function updateSummary(){
      summary.replaceChildren();cart.forEach(row=>{const l=el('div','summary-line');l.append(el('span','',row.qty+' × '+name(row)),el('strong','',fmt(line(row))));summary.append(l);});
      if(delivery()){const l=el('div','summary-line');l.append(el('span','','Entrega'+(district.value?' · '+district.value:'')),el('strong','',district.value?fmt(fee()):'Selecione o bairro'));summary.append(l);}
      document.getElementById('pizza-total').textContent=fmt(round(cart.reduce((s,r)=>s+line(r),0)+fee()));
      send.disabled=!cart.length;
    }
    function syncDelivery(){const active=delivery();fields.hidden=!active;[district,street,number].forEach(n=>n.required=active);updateSummary();}
    form.addEventListener('change',event=>{
      syncDelivery();
      if(event.target.name==='fulfillment' && delivery())guide('Escolha o bairro e informe a rua e o número para a entrega.');
      if(event.target===district && district.value)guide('A taxa de entrega foi incluída no resumo.');
    });
    function render(){
      list.replaceChildren();
      if(!cart.length){const empty=el('div','empty-state');const a=el('a','','Voltar ao cardápio');a.href='pizza.html';empty.append(el('p','','Seu carrinho está vazio.'),a);list.append(empty);}
      cart.forEach((row,index)=>{
        const card=el('article','review-entry'),head=el('div','review-head'),priceLabel=el('strong','food-price');
        head.append(el('h3','',name(row)),priceLabel);card.append(head);
        const refresh=()=>{priceLabel.textContent=fmt(line(row));save();updateSummary();};
        const actions=el('div','choice-row'),qty=el('div','qty-control'),value=el('span','',row.qty);
        qty.append(btn('−','',()=>{row.qty=Math.max(1,row.qty-1);value.textContent=row.qty;refresh();}),value,btn('+','',()=>{row.qty++;value.textContent=row.qty;refresh();}));
        actions.append(qty,btn('Remover','remove-btn',()=>{cart.splice(index,1);save();render();}));card.append(actions);
        if(isBurger(row)){
          const set=el('fieldset','extras-set');set.append(el('legend','','Acompanhamentos do hambúrguer'),el('p','muted','Escolha até 2 por unidade.'));
          const selected=new Set((row.extras||[]).slice(0,2)),checks=[];
          function sync(){checks.forEach(([input,n])=>{input.checked=selected.has(n);input.disabled=selected.size>=2&&!selected.has(n);});}
          extras.forEach(e=>{const l=el('label'),input=el('input');input.type='checkbox';input.value=e.name;checks.push([input,e.name]);
            l.append(input,document.createTextNode(e.name+' · '+(e.price?'+'+fmt(e.price):'grátis')));set.append(l);
            input.addEventListener('change',()=>{if(input.checked&&selected.size<2)selected.add(e.name);else selected.delete(e.name);row.extras=[...selected];sync();refresh();});});
          sync();card.append(set);
        }
        list.append(card);priceLabel.textContent=fmt(line(row));
      });updateSummary();
    }
    send.addEventListener('click',()=>{
      if(!cart.length)return;
      if(!form.reportValidity()){guide('Preencha o bairro, a rua e o número para delivery.');return;}
      const order={id:String(Date.now()).slice(-6),created:new Date().toISOString(),status:'Novo',items:cart.map(r=>({...r,name:name(r),amount:line(r)})),fulfillment:delivery()?'Delivery':'Retirada',district:delivery()?district.value:'',address:delivery()?street.value.trim()+', '+number.value.trim()+(extraInput.value.trim()?' · '+extraInput.value.trim():''):'',fee:fee()};
      order.total=round(order.items.reduce((s,r)=>s+r.amount,0)+order.fee);
      write(orderKey,order);cart=[];save();send.disabled=true;document.getElementById('pizza-success').hidden=false;
      setTimeout(()=>location.href='pizza-painel.html',2000);
    });
    render();syncDelivery();
  }
  function panel(){
    const target=document.getElementById('pizza-panel'),order=read(orderKey,null);
    if(!order){target.append(el('p','empty-state','Nenhum pedido de demonstração disponível.'));return;}
    const statuses=['Novo','Em preparação','Aguardando retirada','Enviado','Concluído'];
    const card=el('article','panel-card'),head=el('div','panel-status-head');
    const badge=el('span','order-status-badge');
    badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');
    head.append(el('h2','','Pedido #'+order.id),badge);
    card.append(head,el('p','','Recebido · '+new Date(order.created).toLocaleString('pt-BR')));
    const statusField=el('label','panel-status-field'),select=el('select','field-control');
    statusField.append(el('span','field-label','Status do pedido'),select);
    statuses.forEach(status=>{const option=el('option','',status);option.value=status;select.append(option);});
    select.value=statuses.includes(order.status)?order.status:'Novo';
    function updateStatus(){
      order.status=select.value;badge.textContent=order.status;badge.dataset.status=String(statuses.indexOf(order.status));write(orderKey,order);
    }
    select.addEventListener('change',()=>{updateStatus();guide('Status atualizado no painel de demonstração.');});
    updateStatus();card.append(statusField);
    order.items.forEach(r=>{const l=el('div','summary-line');const info=el('div','',r.qty+' × '+r.name);if(r.extras?.length)info.append(el('p','muted','Acompanhamentos: '+r.extras.join(', ')));l.append(info,el('strong','',fmt(r.amount)));card.append(l);});
    card.append(el('p','',order.fulfillment+(order.district?' · '+order.district+' · '+order.address:'')));
    if(order.fulfillment==='Delivery')card.append(el('p','','Entrega: '+fmt(order.fee)));
    card.append(el('div','summary-total','Total: '+fmt(order.total)));target.append(card);
  }
  const page=document.body.dataset.guide;
  if(page==='pizza')menu();if(page==='pizza-checkout')checkout();if(page==='pizza-panel')panel();
})();
