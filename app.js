const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 960px)');
const menu = find('.menu');
const nav = find('nav');

// Keep directory URLs for HTTP, but open index files in a downloaded copy.
if(location.protocol === 'file:'){
  for(const a of document.links){
    const url = new URL(a.href);
    if(url.protocol==='file:' && url.pathname.endsWith('/')){
      url.pathname+='index.html';
      a.href=url;
    }
  }
}

function showMenu(open){
  menu.hidden=!mobile.matches;
  menu.setAttribute('aria-expanded',String(open));
  nav.hidden=mobile.matches&&!open;
}
showMenu(false);
menu.onclick=()=>showMenu(nav.hidden);
mobile.addEventListener('change',()=>showMenu(false));
nav.onclick=()=>showMenu(false);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && mobile.matches && !nav.hidden){
    showMenu(false);
    menu.focus();
  }
});
for(const event of ['pointerdown','focusin']){
  document.addEventListener(event,e=>{
    if(!e.target.closest('header') && !nav.hidden && mobile.matches)showMenu(false);
  });
}

// Keep long jumps short and allow the reader to interrupt them.
let scrollFrame=0;
function cancelScroll(){cancelAnimationFrame(scrollFrame)}
for(const event of ['wheel','touchstart','keydown','pointerdown']){
  addEventListener(event,cancelScroll,{passive:true});
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button)return;
  const target=document.getElementById(link.hash.slice(1));
  if(!target||target.id==='rule-discount-4')return;
  event.preventDefault();
  cancelScroll();
  if(location.hash!==link.hash)history.pushState(null,'',link.hash);
  const from=scrollY, startTime=performance.now();
  const to=target.id==='top'?0:from+target.getBoundingClientRect().top-parseFloat(getComputedStyle(target).scrollMarginTop);
  function step(now){
    const t=reduced.matches?1:Math.min(1,(now-startTime)/380);
    scrollTo({top:from+(to-from)*(1-(1-t)**3),behavior:'instant'});
    if(t<1)scrollFrame=requestAnimationFrame(step);
    else{
      if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
      target.focus({preventScroll:true});
    }
  }
  step(startTime);
});

const sticky=find('.sticky');
const start=find('.hero, .offer-intro');
const finish=find('#contact');
let frame=0;
function positionCTA(){
  frame=0;
  sticky.hidden=!mobile.matches || start.getBoundingClientRect().bottom>0
    || finish.getBoundingClientRect().top<=innerHeight;
}
function scheduleCTA(){if(!frame)frame=requestAnimationFrame(positionCTA)}
addEventListener('scroll',scheduleCTA,{passive:true});
addEventListener('resize',scheduleCTA);
document.addEventListener('toggle',scheduleCTA,true);
new ResizeObserver(scheduleCTA).observe(document.body);
positionCTA();

function switcher(section,update=()=>{}){
  const buttons=[...section.querySelectorAll('.choices button')];
  const panels=[...section.querySelector('.deck').children];
  function select(index){
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===index));
      panels[i].hidden=i!==index;
    });
    update(index);
    scheduleCTA();
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i));
  section.classList.add('interactive');
  select(0);
}
document.querySelectorAll('.roles,.training').forEach(section=>switcher(section));

const units=(amount,capacity)=>Math.ceil(amount/capacity);
function pack(pieces,perBox){
  const boxes=units(pieces,perBox);
  return {boxes,pallets:units(boxes,24)};
}
const packing=find('#packing');
if(packing){
  const closed=pack(576,12);
  find('#actual-boxes').textContent=closed.boxes;
  find('#actual-pallets').textContent=closed.pallets;
  const matches=closed.boxes===Number(find('#expected-boxes').textContent)
    &&closed.pallets===Number(find('#expected-pallets').textContent);
  find('#match').textContent=matches?'Фасовка и число палет совпадают.':'Расхождение. Проверь редакцию прайса.';
  packing.onchange=()=>{
    const order=pack(600,Number(packing.value));
    find('#recalculated').textContent='600 штук · '+order.boxes+' коробок · '+order.pallets+' палеты';
  };
  packing.onchange();
}

function boxWord(n){
  if(n%100>=11 && n%100<=14)return 'коробок';
  return n%10===1?'коробка':n%10>=2 && n%10<=4?'коробки':'коробок';
}
function calculator(calc){
  const slider=find('#qty');
  const total=find('#total');
  const panels=[...calc.querySelector('.deck').children];
  const countCell=calc.querySelector('[data-pallets]');
  const address='Казань, ул. Складская, 14';
  let mode=0;
  function paint(value,changed){
    if(changed&&!reduced.matches){
      for(const node of [total,countCell]){
        node.getAnimations().forEach(animation=>animation.cancel());
        node.animate([{backgroundColor:'#ffb18b',color:'#161614'},{}],450);
      }
    }
    total.textContent=value;
  }
  function calculate(){
    const n=slider.valueAsNumber;
    const branch=mode;
    const amount=n+' '+boxWord(n);
    const q='Плитка Ф-12, '+amount;
    const comparison='В PDF: '+n*12+' шт. · В чате: '+n+' упак. по 10 – '+n*10+' шт.';
    const request=[q+'. '+address+', дневная доставка',
      'Там '+n+' упак., вроде по 10. Успеете к пятнице до обеда?',
      q+'. '+address+', днём. Сделаешь скидку?',q+'. Доставь днём',q+'. '+address+'. Разгрузка после 22:00'][branch];
    const fields=[amount+' · '+address+' · днём',comparison,
      amount+' · '+address+' · днём · скидка',amount+' · днём · адрес не указан',amount+' · '+address+' · после 22:00'][branch];
    slider.style.setProperty('--fill',100*(n-1)/119+'%');
    find('output').value=n;
    find('#message').textContent='«'+request+'»';
    find('#fields').textContent='Ф-12 · '+fields;
    panels.forEach((p,i)=>p.hidden=branch!==i);
    calc.classList.toggle('stopped',!!branch);
    if(branch){
      const panel=panels[branch];
      panel.querySelector('.excerpt').textContent=branch===1?comparison:find('#message').textContent;
      find('#calc-step').textContent='Расчёт остановлен';
      find('#formula').textContent=panel.querySelectorAll('p')[1].textContent;
      find('#route').textContent='Передача менеджеру';
      find('#next').textContent=panel.querySelectorAll('p')[2].textContent;
      paint('Остановлено · менеджеру',false);
      return;
    }
    const count=units(n,24);
    const pallets=count+' '+(count===1?'палета':count<5?'палеты':'палет');
    const changed=countCell.textContent!==pallets;
    const sum=count*12+' ед.';
    find('#calc-step').textContent='Программа сверяет прайс';
    find('#formula').textContent=n+' делим на 24 и округляем вверх. '+pallets+' по 12 ед. – '+sum;
    find('#route').textContent='Черновик передан на проверку';
    find('#next').textContent='Менеджер сверяет фасовку, адрес и тариф до отправки.';
    calc.querySelector('[data-n]').textContent=n;
    calc.querySelector('[data-box]').textContent=boxWord(n);
    countCell.textContent=pallets;
    find('#answer').textContent=sum;
    paint(pallets+' · '+sum,changed);
  }
  const buttons=[...calc.querySelectorAll('.choices button')];
  function setMode(i){
    mode=i;
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    calculate();
  }
  buttons.forEach((button,i)=>button.onclick=()=>setMode(i));
  slider.oninput=calculate;
  calc.classList.add('interactive');
  setMode(0);
}
if(find('.calc'))calculator(find('.calc'));

const dialog=find('dialog');
document.querySelectorAll('.example').forEach(example=>{
  const doc=example.querySelector('.document');
  const summary=example.querySelector('summary');
  const decision=doc.querySelector('.decision');
  if(decision){
    const initial=decision.textContent;
    doc.onchange=()=>decision.textContent=doc.querySelector('input:not(:checked)')?initial:decision.dataset.done;
  }
  doc.querySelectorAll('a[href^="#"]').forEach(link=>link.onclick=e=>{
    e.preventDefault();
    const source=doc.querySelector(link.hash);
    source.open=true;
    source.querySelector('summary').focus({preventScroll:true});
    source.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
  });
  if(!dialog.showModal)return;
  const button=document.createElement('button');
  button.className='preview';
  button.textContent=summary.textContent;
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label',summary.textContent+' '+example.closest('article').querySelector('h3').textContent);
  example.replaceWith(button);
  button.onclick=()=>{
    dialog.querySelector('div').replaceChildren(doc);
    dialog.setAttribute('aria-label',doc.querySelector('h3').textContent);
    dialog.showModal();
    dialog.scrollTop=0;
    dialog.onclose=()=>button.focus({preventScroll:true});
  };
});
if(dialog)dialog.querySelector('button').onclick=()=>dialog.close();

const routes=find('.routes');
if(routes && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    observer.disconnect();
    if(!reduced.matches)routes.querySelectorAll('i').forEach((bar,i)=>{
      bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:480,delay:i*65,fill:'backwards',easing:'ease-out'});
    });
  });
  observer.observe(routes);
}
