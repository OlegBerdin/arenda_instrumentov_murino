'use strict';
const byId=id=>document.getElementById(id);
const money=n=>Number(n).toLocaleString('ru-RU');
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]/g,'');
const list=byId('list'), dialog=byId('calc'), days=byId('days'), weekends=byId('weekends');
const node=(tag,text,cls='')=>{
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  return el;
};
const deposit=t=>t.deposit?'Залог '+money(t.deposit)+' ₽':'Залог не указан';
const range=(t,d)=>money(t.price*d)+(t.max?'–'+money(t.max*d):'');
function show(t){
  byId('selected').textContent=t.name;
  byId('note').textContent=t.desc;
  byId('deposit').textContent=deposit(t);
  byId('fields').hidden=t.clarify;
  byId('week').hidden=!t.weekend;
  days.value=1;
  weekends.value=0;
  function update(){
    const d=days.valueAsNumber,w=weekends.valueAsNumber;
    let result='';
    if(!t.clarify){
      if(!Number.isSafeInteger(d)||d<1)result='Введите целое число суток от 1';
      else if(t.weekend&&(!Number.isInteger(w)||w<0||w>d))result='Проверьте число выходных';
      else result='Аренда — '+(t.weekend?money(t.price*(d-w)+t.weekend*w):range(t,d))+' ₽';
    }
    byId('sum').textContent=result;
  }
  days.oninput=weekends.oninput=update;
  update();
  dialog.showModal();
}
function render({site,items}){
  byId('drill').src=site.image;
  for(const key of ['address','hours','phone','map','tg','source']){
    document.querySelectorAll('[data-'+key+']').forEach(el=>{
      if(['address','hours','phone'].includes(key))el.textContent=site[key];
      if(el.tagName==='A')el.href=key==='phone'?'tel:'+site.phoneHref:key==='tg'?site.telegram:site[key];
    });
  }
  const all=items.filter(t=>t.visible);
  let group='Все';
  const filters=byId('filters'),search=byId('search');
  function draw(){
    list.replaceChildren();
    const matches=all.filter(t=>(group==='Все'||t.group===group)&&norm(t.name+' '+t.desc).includes(norm(search.value)));
    byId('count').textContent=matches.length;
    for(const t of matches){
      const card=node('article','');
      card.append(node('span',t.group,'tag'),node('h3',t.name));
      if(t.desc)card.append(node('p',t.desc));
      const bottom=node('div','','bottom'),price=node('div','');
      if(!t.clarify)price.append(node('strong',(t.weekend?'от ':'')+range(t,1)+' '+t.unit));
      else price.append(node('b','Тариф требует уточнения'));
      price.append(node('div',deposit(t),'deposit'));
      const open=node('button',t.clarify?'Уточнить ↗':'Рассчитать','yellow btn');
      open.onclick=()=>show(t);
      bottom.append(price,open);
      card.append(bottom);
      list.append(card);
    }
    if(!matches.length)list.append(node('p','Ничего не найдено. Измените запрос или выберите «Все».'));
  }
  for(const name of new Set(['Все',...all.map(t=>t.group)])){
    const chip=node('button',name,'chip');
    chip.setAttribute('aria-pressed',String(name===group));
    chip.onclick=()=>{
      group=name;
      for(const b of filters.children)b.setAttribute('aria-pressed',String(chip===b));
      draw();
    };
    filters.append(chip);
  }
  search.oninput=draw;
  draw();
}
if(window.previewData)render(window.previewData);
else if(location.protocol==='file:'){
  list.textContent='Выберите файл data.json из папки сайта для загрузки каталога.';
  const file=node('input','');file.type='file';file.accept='.json';
  file.onchange=async()=>render(JSON.parse(await file.files[0].text()));
  list.append(file);
}else fetch('data.json',{cache:'no-store'}).then(r=>r.json()).then(render).catch(()=>list.textContent='Не удалось загрузить каталог. Обновите страницу.');
