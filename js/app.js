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
  const lineTotal = row => rounded(byId.get(row.id).valor * row.qty + extraPrice(row.fill));
  const total = () => rounded(cart.reduce((sum,row) => sum + lineTotal(row),0));
  const save = () => write(cartKey, cart);
  const el = (tag, cls, text) => {const n=document.createElement(tag); if(cls)n.className=cls; if(text !== undefined)n.textContent=text; return n;};
  function image(p, cls) {const img=el('img',cls);img.src=p.imagem;img.alt=p.descricao;img.loading='lazy';img.onerror=()=>{img.onerror=null;img.src='img/sem-imagem.jpg';};return img;}
  function button(label, cls, action) {const b=el('button',cls,label);b.type='button';b.addEventListener('click',action);return b;}
  function add(id, qty) {const row=cart.find(x=>x.id===id);if(row)row.qty=rounded(row.qty+qty);else cart.push({id,qty,fill:''});save();updateCount();}
  function updateCount() {const count=document.getElementById('cart-count');if(count)count.textContent=cart.length;}
  function unit(p) {return isCake(p) ? 'kg' : p.und === 'Cento' ? 'cento' : 'un.';}
  function quantity(p, value, onChange) {
    const wrap=el('div','quantity'); const input=el('input');input.type='number';input.min='1';input.step=isCake(p)?'0.1':'1';input.value=value;input.setAttribute('aria-label','Quantidade de '+p.descricao);
    function normalize(v) {return Math.max(1, isCake(p)?Math.round(v*10)/10:Math.round(v));}
    const set = v => {const n=normalize(Number.isFinite(v)?v:1);input.value=n;onChange(n);};
    wrap.append(button('−','step',()=>set(Number(input.value)-(isCake(p)?0.1:1))),input,button('+','step',()=>set(Number(input.value)+(isCake(p)?0.1:1))));
    input.addEventListener('change',()=>set(Number(input.value)));return wrap;
  }
  function menu() {
    updateCount();document.getElementById('open-cart').addEventListener('click',()=>location.href='checkout.html');
    const nav=document.getElementById('categories'), grid=document.getElementById('products');
    let active=Object.keys(labels)[0];
    function render() {
      nav.replaceChildren();
      Object.entries(labels).forEach(([key,label])=>{const b=button(label,'category'+(key===active?' selected':''),()=>{active=key;render();});b.setAttribute('aria-pressed',String(key===active));nav.append(b);});
      document.getElementById('category-title').textContent=labels[active];
      const items=products.filter(p=>p.category===active);
      document.getElementById('product-count').textContent=items.length+' opções';
      grid.replaceChildren();
      items.forEach(p=>{
        const card=el('article','product');card.append(image(p,'product-image'));
        const body=el('div','product-body');body.append(el('span','tag',unit(p)),el('h3','',p.descricao));
        if(p.massa)body.append(el('p','muted',p.massa));
        body.append(el('strong','price',money.format(p.valor)+' / '+unit(p)));
        let qty=1;const controls=quantity(p,1,n=>qty=n);
        const feedback=el('span','feedback');feedback.setAttribute('role','status');
        body.append(controls,button('Adicionar ao carrinho','primary',()=>{add(p.id,qty);feedback.textContent='Adicionado ao carrinho';setTimeout(()=>feedback.textContent='',1800);}),feedback);
        card.append(body);grid.append(card);
      });
    } render();
  }
  function checkout() {
    const list=document.getElementById('checkout-items'), lines=document.getElementById('summary-lines'), send=document.getElementById('send-order');
    function render() {
      list.replaceChildren();lines.replaceChildren();
      if(!cart.length) {const empty=el('div','empty');empty.append(el('h2','','Seu carrinho está vazio'),el('p','muted','Escolha produtos no cardápio para continuar.'));const a=el('a','back','Voltar ao cardápio');a.href='index.html';empty.append(a);list.append(empty);}
      cart.forEach((row,index)=>{
        const p=byId.get(row.id), card=el('article','review-card'), info=el('div','review-info');
        card.append(image(p,'review-image'));info.append(el('h3','',p.descricao),el('p','muted',p.massa || unit(p)));
        info.append(quantity(p,row.qty,n=>{row.qty=n;save();render();}));
        if(isCake(p)) {
          const label=el('label','fill-label','Recheio');const select=el('select');select.append(new Option('Selecione um recheio',''));
          RECHEIOS_GRATIS.forEach(name=>select.append(new Option(name+' · grátis',name)));
          RECHEIOS_PAGOS.forEach(r=>select.append(new Option(r.nome+' · + '+money.format(r.valor),r.nome)));
          select.value=row.fill||'';select.addEventListener('change',()=>{row.fill=select.value;save();render();});label.append(select);info.append(label);
        }
        info.append(el('strong','price',money.format(lineTotal(row))));
        info.append(button('Remover','remove',()=>{cart.splice(index,1);save();render();}));
        card.append(info);list.append(card);
        const line=el('div','summary-line');line.append(el('span','',row.qty+' '+unit(p)+' · '+p.descricao),el('strong','',money.format(lineTotal(row))));lines.append(line);
      });
      document.getElementById('total-value').textContent=money.format(total());send.disabled=!cart.length;
    }
    send.addEventListener('click',()=>{
      if(!cart.length)return;
      const order={id:String(Date.now()).slice(-6),created:new Date().toISOString(),items:cart.map(row=>({...row,description:byId.get(row.id).descricao,massa:byId.get(row.id).massa||'',unit:unit(byId.get(row.id)),amount:lineTotal(row)})),total:total()};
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
    order.items.forEach(item=>{const line=el('div','order-line');const detail=el('div','');detail.append(el('strong','',item.description),el('p','muted',item.qty+' '+item.unit+(item.massa?' · '+item.massa:'')));if(item.fill)detail.append(el('p','muted','Recheio: '+item.fill));line.append(detail,el('strong','',money.format(item.amount)));card.append(line);});
    const foot=el('div','total');foot.append(el('span','','Total'),el('strong','',money.format(order.total)));card.append(foot);
    const message=['Pedido Doce Pecado #'+order.id,'',...order.items.map((item,i)=>(i+1)+'. '+item.description+' — '+item.qty+' '+item.unit+(item.massa?' · '+item.massa:'')+(item.fill?' · Recheio: '+item.fill:'')+' · '+money.format(item.amount)),'','Total: '+money.format(order.total)].join('\n');
    const share=el('a','primary share-order','Compartilhar pelo WhatsApp');share.href='https://wa.me/5598982663835?text='+encodeURIComponent(message);share.target='_blank';share.rel='noopener noreferrer';card.append(share);container.append(card);
  }
  const page=document.body.dataset.page;if(page==='menu')menu();if(page==='checkout')checkout();if(page==='panel')panel();
})();
