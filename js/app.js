(function () {
  'use strict';
  const money = new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'});
  const labels = {'bolo-decorado':'Bolos decorados', doces:'Doces', doces_cento:'Doces por cento'};
  const products = Object.entries(cardapioData).flatMap(([category, items]) => items.map((item, index) => ({...item, category, id:category + ':' + index})));
  const byId = new Map(products.map(p => [p.id,p]));
  const cartKey = 'docepecado-cart-v2', orderKey = 'docepecado-demo-order-v2';
  const read = (key, fallback) => {try {return JSON.parse(sessionStorage.getItem(key)) ?? fallback;} catch {return fallback;}};
  const write = (key, value) => sessionStorage.setItem(key, JSON.stringify(value));
  let cart = read(cartKey, []);
  if (!Array.isArray(cart)) cart = [];
  cart = cart.filter(x => byId.has(x.id) && Number.isFinite(x.qty) && x.qty >= 1);
  const isCake = p => p.category === 'bolo-decorado';
  const rounded = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const extraPrice = name => (RECHEIOS_PAGOS.find(r => r.nome === name) || {}).valor || 0;
  const fillsFor = row => Array.isArray(row.fills) ? row.fills.slice(0,2) : row.fill ? [row.fill] : [];
  const lineTotal = row => rounded(byId.get(row.id).valor * row.qty + fillsFor(row).reduce((sum,name)=>sum+extraPrice(name),0));
  const total = () => rounded(cart.reduce((sum,row) => sum + lineTotal(row),0));
  const save = () => write(cartKey, cart);
  const el = (tag, cls, text) => {const n=document.createElement(tag); if(cls)n.className=cls; if(text !== undefined)n.textContent=text; return n;};
  function image(p, cls) {const img=el('img',cls);img.src=p.imagem;img.alt=p.descricao;img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='img/sem-imagem.jpg';};return img;}
  function cartIcon() {
    const ns='http://www.w3.org/2000/svg', icon=document.createElementNS(ns,'svg');
    const attrs={viewBox:'0 0 24 24',width:'20',height:'20',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'};
    Object.entries(attrs).forEach(([key,value])=>icon.setAttribute(key,value));
    icon.classList.add('cart-icon');
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d','M2 3h2l2.4 11.2a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6L22 7H5');
    icon.append(path);
    [9,18].forEach(x=>{const wheel=document.createElementNS(ns,'circle');wheel.setAttribute('cx',x);wheel.setAttribute('cy','20');wheel.setAttribute('r','1.5');icon.append(wheel);});
    return icon;
  }
  function button(label, cls, action) {const b=el('button',cls,label);b.type='button';b.addEventListener('click',action);return b;}
  function add(id, qty) {const row=cart.find(x=>x.id===id);if(row)row.qty=rounded(row.qty+qty);else cart.push({id,qty,fills:[]});save();updateCount();}
  function updateCount() {const count=document.getElementById('cart-count');if(count)count.textContent=cart.length;}
  function unit(p) {return isCake(p) ? 'kg' : p.und === 'Cento' ? 'cento' : 'un.';}
  function quantity(p, value, onChange) {
    const wrap=el('div','quantity'); const input=el('input');input.type='number';input.min='1';input.step=isCake(p)?'0.1':'1';input.value=value;input.setAttribute('aria-label','Quantidade de '+p.descricao);
    function normalize(v) {return Math.max(1, isCake(p)?Math.round(v*10)/10:Math.round(v));}
    const set = v => {const n=normalize(Number.isFinite(v)?v:1);input.value=n;onChange(n);};
    wrap.append(button('−','step',()=>set(Number(input.value)-(isCake(p)?0.1:1))),input,button('+','step',()=>set(Number(input.value)+(isCake(p)?0.1:1))));
    input.addEventListener('change',()=>set(Number(input.value)));return wrap;
  }
  let guideTimer, guideDismiss;
  function showGuide(step, message) {
    let box=document.getElementById('tutorial-tip');
    if(!box) {
      box=el('aside','tutorial-tip');box.id='tutorial-tip';box.setAttribute('aria-label','Dica do tutorial');
      const copy=el('div','tutorial-copy');
      const status=el('div','tutorial-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      copy.append(el('span','tutorial-step'),status);
      const close=button('×','tutorial-close',()=>dismissGuide());close.setAttribute('aria-label','Fechar dica');
      box.append(copy,close);document.body.append(box);
    }
    clearTimeout(guideTimer);clearTimeout(guideDismiss);
    box.querySelector('.tutorial-step').textContent='Tutorial · '+step+' de 4';
    box.querySelector('.tutorial-status').textContent=message;
    box.classList.remove('leaving');box.hidden=false;
    guideTimer=setTimeout(dismissGuide,10000);
  }
  function dismissGuide() {
    const box=document.getElementById('tutorial-tip');if(!box)return;
    clearTimeout(guideTimer);clearTimeout(guideDismiss);
    box.classList.add('leaving');guideDismiss=setTimeout(()=>{box.hidden=true;},450);
  }
  function showContextGuide() {
    const page=document.body.dataset.page;
    if(page==='menu') {
      if(cart.length)showGuide(2,'Clique no carrinho para revisar seu pedido.');
      else showGuide(1,'Adicione um ítem ao carrinho para começar');
    } else if(page==='checkout') {
      if(cart.length)showGuide(3,'Confira os itens, ajuste as quantidades e clique em Enviar pedido.');
      else showGuide(1,'Volte ao cardápio e adicione um item ao carrinho.');
    } else if(page==='panel') {
      showGuide(4,'Seu pedido apareceu no painel. Você pode compartilhá-lo pelo WhatsApp.');
    }
  }
  function setupGuide() {
    const header=document.querySelector('.topbar');if(!header)return;
    const current=header.lastElementChild, actions=el('div','header-actions');
    const help=button('Como usar','tutorial-help',showContextGuide);
    current.before(actions);actions.append(help,current);
    showContextGuide();
    window.addEventListener('pageshow',event=>{if(event.persisted)showContextGuide();});
  }
  function menu() {
    updateCount();
    const cartButton=document.getElementById('open-cart');
    cartButton.prepend(cartIcon());
    cartButton.addEventListener('click',()=>location.href='checkout.html');
    const nav=document.getElementById('categories'), catalog=document.getElementById('products');
    const links=new Map(), sections=[];
    const search=document.getElementById('product-search'), clear=document.getElementById('clear-search');
    const status=document.getElementById('search-status'), empty=document.getElementById('search-empty');
    const normalize=text=>text.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    function selectCategory(key) {
      links.forEach((link,id)=>{
        link.classList.toggle('selected',id===key);
        if(id===key)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }
    Object.entries(labels).forEach(([key,label])=>{
      const items=products.filter(p=>p.category===key);
      const section=el('section','catalog-section');section.id='sec-'+key;
      const heading=el('div','section-heading'), title=el('div');
      title.append(el('span','eyebrow','NOSSO CARDÁPIO'),el('h2','',label));
      const count=el('span','muted',items.length+' opções');heading.append(title,count);section.append(heading);
      const list=el('div','product-list'), cards=[];
      items.forEach(p=>{
        const card=el('article','product');card.append(image(p,'product-image'));
        const body=el('div','product-body');
        body.append(el('h3','',p.descricao));
        if(p.massa)body.append(el('p','muted',p.massa));
        const price=el('strong','price',money.format(p.valor)+' / '+unit(p));
        body.append(price);
        const itemTotal=el('strong','item-total');
        itemTotal.setAttribute('aria-live','polite');
        let qty=1;
        const updateItemTotal=n=>{
          qty=n;itemTotal.textContent='Total do item: '+money.format(rounded(p.valor*n));
        };
        const controls=quantity(p,1,updateItemTotal);
        controls.querySelector('input').addEventListener('input',event=>{
          const n=event.target.valueAsNumber;
          if(Number.isFinite(n) && n>=1 && (isCake(p) || Number.isInteger(n)))updateItemTotal(n);
        });
        updateItemTotal(1);
        const feedback=el('span','feedback');feedback.setAttribute('role','status');
        const actions=el('div','product-actions');
        const addButton=button('Adicionar ao carrinho','primary add-to-cart',()=>{add(p.id,qty);showGuide(2,'Clique no carrinho para revisar seu pedido.');feedback.textContent='Adicionado ao carrinho';setTimeout(()=>feedback.textContent='',1800);});
        addButton.prepend(cartIcon());actions.append(controls,addButton);
        const footer=el('div','product-footer');
        footer.append(actions,itemTotal,feedback);card.append(body,footer);list.append(card);
        cards.push({card,searchText:normalize([p.descricao,p.massa||'',label,unit(p)].join(' '))});
      });
      section.append(list);catalog.append(section);sections.push({key,section,cards,count});
      const link=el('a','category',label);link.href='#'+section.id;
      link.addEventListener('click',()=>selectCategory(key));links.set(key,link);nav.append(link);
    });
    function syncCategory() {
      const offset=document.querySelector('.topbar').offsetHeight+nav.offsetHeight+24;
      const visible=sections.filter(item=>!item.section.hidden);
      if(!visible.length){selectCategory(null);return;}
      let current=visible[0];
      visible.forEach(item=>{if(item.section.getBoundingClientRect().top<=offset)current=item;});
      if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2 && window.scrollY>0)current=visible[visible.length-1];
      selectCategory(current.key);
    }
    function filterProducts() {
      const query=normalize(search.value), terms=query.split(/\s+/).filter(Boolean);
      let total=0;
      sections.forEach(({key,section,cards,count})=>{
        let matches=0;
        cards.forEach(({card,searchText})=>{
          const match=terms.every(term=>searchText.includes(term));
          card.hidden=!match;if(match)matches++;
        });
        section.hidden=matches===0;links.get(key).hidden=matches===0;
        count.textContent=matches+' '+(matches===1?'opção':'opções');total+=matches;
      });
      clear.hidden=!query;nav.hidden=total===0;empty.hidden=total!==0;
      status.textContent=query?total+' '+(total===1?'produto encontrado':'produtos encontrados'):'';
      syncCategory();
    }
    search.addEventListener('input',filterProducts);
    search.addEventListener('keydown',event=>{if(event.key==='Escape'){search.value='';filterProducts();}});
    clear.addEventListener('click',()=>{search.value='';filterProducts();search.focus();});
    let ticking=false;
    window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{syncCategory();ticking=false;});}},{passive:true});
    window.addEventListener('resize',syncCategory);
    if(location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target)requestAnimationFrame(()=>target.scrollIntoView());}
    syncCategory();
  }
  function checkout() {
    const list=document.getElementById('checkout-items'), lines=document.getElementById('summary-lines'), send=document.getElementById('send-order');
    function updateSummary() {
      lines.replaceChildren();
      cart.forEach(row=>{
        const p=byId.get(row.id), line=el('div','summary-line');
        line.append(el('span','',row.qty+' '+unit(p)+' · '+p.descricao),el('strong','',money.format(lineTotal(row))));lines.append(line);
      });
      document.getElementById('total-value').textContent=money.format(total());send.disabled=!cart.length;
    }
    function render() {
      list.replaceChildren();
      if(!cart.length) {
        const empty=el('div','empty');empty.append(el('h2','','Seu carrinho está vazio'),el('p','muted','Escolha produtos no cardápio para continuar.'));
        const a=el('a','back','Voltar ao cardápio');a.href='doceria.html';empty.append(a);list.append(empty);
      }
      cart.forEach((row,index)=>{
        const p=byId.get(row.id), card=el('article','product review-product'), body=el('div','product-body');
        card.append(image(p,'product-image'));
        body.append(el('h3','',p.descricao));
        if(p.massa)body.append(el('p','muted',p.massa));
        body.append(el('strong','price',money.format(p.valor)+' / '+unit(p)));card.append(body);
        const footer=el('div','product-footer'), itemTotal=el('strong','item-total');
        itemTotal.setAttribute('aria-live','polite');
        function refresh() {
          itemTotal.textContent='Total do item: '+money.format(lineTotal(row));save();updateSummary();
        }
        if(isCake(p)) {
          const field=el('fieldset','accompaniments');
          field.append(el('legend','','Acompanhamentos'));
          const hint=el('span','accompaniment-hint','Selecione até 2 acompanhamentos.');hint.id='fill-hint-'+index;
          field.setAttribute('aria-describedby',hint.id);field.append(hint);
          const options=el('div','accompaniment-options'), checks=[];
          const selected=new Set(fillsFor(row));
          const choices=[...RECHEIOS_GRATIS.map(name=>({name,price:0})),...RECHEIOS_PAGOS.map(r=>({name:r.nome,price:r.valor}))];
          function syncChecks() {
            checks.forEach(({input,name})=>{input.checked=selected.has(name);input.disabled=selected.size>=2&&!selected.has(name);});
          }
          choices.forEach(({name,price})=>{
            const label=el('label','accompaniment-option'), input=el('input');input.type='checkbox';input.value=name;
            label.append(input,el('span','',name),el('small','',price?'+'+money.format(price):'Grátis'));
            checks.push({input,name});
            input.addEventListener('change',()=>{
              if(input.checked && selected.size<2)selected.add(name);
              else selected.delete(name);
              row.fills=[...selected];delete row.fill;syncChecks();refresh();
            });
            options.append(label);
          });
          syncChecks();field.append(options);card.append(field);
        }
        const actions=el('div','product-actions');
        actions.append(quantity(p,row.qty,n=>{row.qty=n;refresh();}),button('Remover','remove',()=>{cart.splice(index,1);save();render();}));
        footer.append(actions,itemTotal);card.append(footer);list.append(card);
        itemTotal.textContent='Total do item: '+money.format(lineTotal(row));
      });
      updateSummary();
    }
    send.addEventListener('click',()=>{
      if(!cart.length)return;
      const order={id:String(Date.now()).slice(-6),created:new Date().toISOString(),items:cart.map(row=>({...row,fills:fillsFor(row),description:byId.get(row.id).descricao,massa:byId.get(row.id).massa||'',unit:unit(byId.get(row.id)),amount:lineTotal(row)})),total:total()};
      write(orderKey,order);cart=[];save();send.disabled=true;document.getElementById('success').hidden=false;
      setTimeout(()=>location.href='painel.html',2000);
    });render();
  }
  function panel() {
    const container=document.getElementById('panel-content'), order=read(orderKey,null);
    if(!order || !Array.isArray(order.items)) {container.append(el('p','empty','Nenhum pedido de demonstração disponível.'));return;}
    container.append(el('div','incoming','● Novo pedido recebido'));
    const card=el('article','order-card'), head=el('div','order-head');
    head.append(el('h3','','Pedido #'+order.id),el('span','badge','Recebido'));card.append(head,el('p','muted',new Date(order.created).toLocaleString('pt-BR')));
    order.items.forEach(item=>{const line=el('div','order-line');const detail=el('div','');detail.append(el('strong','',item.description),el('p','muted',item.qty+' '+item.unit+(item.massa?' · '+item.massa:'')));if(fillsFor(item).length)detail.append(el('p','muted','Acompanhamentos: '+fillsFor(item).join(', ')));line.append(detail,el('strong','',money.format(item.amount)));card.append(line);});
    const foot=el('div','total');foot.append(el('span','','Total'),el('strong','',money.format(order.total)));card.append(foot);
    const message=['Pedido Doce Pecado #'+order.id,'',...order.items.map((item,i)=>(i+1)+'. '+item.description+' — '+item.qty+' '+item.unit+(item.massa?' · '+item.massa:'')+(fillsFor(item).length?' · Acompanhamentos: '+fillsFor(item).join(', '):'')+' · '+money.format(item.amount)),'','Total: '+money.format(order.total)].join('\n');
    const share=el('a','primary share-order','Compartilhar pelo WhatsApp');share.href='https://wa.me/5598982663835?text='+encodeURIComponent(message);share.target='_blank';share.rel='noopener noreferrer';card.append(share);container.append(card);
  }
  const page=document.body.dataset.page;if(page==='menu')menu();if(page==='checkout')checkout();if(page==='panel')panel();setupGuide();
})();
