const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';

// Inactive panels still participate in grid sizing, including after font changes.
function switcher(root, update = () => {}) {
  const section = typeof root==='string'? find(root):root;
  const buttons = [...section.querySelectorAll('.choices button')];
  const deck = section.querySelector('.deck');
  const panels = [...deck.children];
  function select(index) {
    buttons.forEach((button,i) => {
      button.setAttribute('aria-pressed',String(i===index));
      panels[i].inert = i!==index;
      panels[i].setAttribute('aria-hidden',String(i!==index));
    });
    update(index,buttons[index]);
  }
  buttons.forEach((button,i) => button.onclick = () => select(i));
  select(0);
  deck.dataset.ready = '';
  section.classList.add('interactive');
  return select;
}

const questions = [
 ['Когда пришла заявка и когда ушло КП? Сверим время в переписке и в CRM.',
  'Код считает доставку, менеджер обсуждает скидку.'],
 ['Где сотрудник бросает новый инструмент? Посчитаем заказы без двойного ввода.',
  'Проверим, можно ли передать данные в CRM напрямую.'],
 ['О чём тебя спрашивали дважды за неделю? Запишем число повторных вопросов.',
  'Сохраним ответ в базе, а исключения оставим тебе.']
];
const timeline=find('.timeline');
let chosenStage=0;
const stage = switcher('#process',i=>{
  chosenStage=i/4;
  timeline.style.setProperty('--completion',chosenStage);
});
switcher('#situations',(i,button)=>{
  find('#issue').textContent=button.textContent;
  const panels=find('.conversation .deck').children;
  questions[i].forEach((text,j)=>panels[j+1].querySelector('p').textContent=text);
  stage(0);
});
document.querySelectorAll('.window').forEach(section=>switcher(section));
switcher('.training');
switcher('.roles');

const qty=find('#qty');
const units=(amount,capacity)=>Math.ceil(amount/capacity);
const calc=find('.calc');
const flow=[...calc.querySelectorAll('.flow li')];
const stops=[...calc.querySelectorAll('.halt')];
const destination=find('#destination').textContent;
const day='дневная доставка';
const requests=[
  {address:destination,window:day},
  {address:destination,window:day,discount:true},
  {window:day},
  {address:destination,window:'разгрузка после 22:00'}
];
let mode=0;
function calculate(){
  const n=qty.valueAsNumber;
  const {address,window:slot,discount}=requests[mode];
  const conditions=address?address+(slot===day?', '+day:'. Разгрузка после 22:00.'):'Доставь днём.';
  const quote=node=>{
    node.replaceChildren('«Нужно ',node.querySelector('[data-n]'),' шт. '+conditions+(discount?' Сделаешь скидку?':'')+'»');
  };
  const fields=[n+' шт.',address||'адрес не указан',slot];
  if(discount)fields.push('запрос скидки');
  find('output').value=n;
  calc.querySelectorAll('[data-n]').forEach(node=>node.textContent=n);
  quote(find('#message'));
  find('#fields').textContent=fields.join(' · ');
  const stop=stops[mode-1];
  calc.classList.toggle('stopped',!!stop);
  const answer=find('#answer');
  const pallets=calc.querySelector('[data-pallets]');
  if(stop){
    const [message,reason,action]=stop.querySelectorAll('p');
    quote(message);
    find('#calc-step').textContent='Расчёт остановлен';
    find('#formula').textContent=reason.textContent;
    find('#route').textContent='Передача менеджеру';
    find('#next').textContent=action.textContent;
    pallets.textContent=answer.textContent='';
    return;
  }
  const count=units(n,24), rate=12;
  const result=count*rate+' ед.';
  pallets.textContent=count;
  const noun=count===1?'палету':count<5?'палеты':'палет';
  find('#calc-step').textContent='Программа считает по прайсу';
  find('#formula').textContent=n+' делим на 24 и округляем вверх. Получаем '+count+' '+noun+'. По '+rate+' ед. за палету – '+result;
  find('#route').textContent='Черновик КП на проверке';
  find('#next').textContent='Менеджер сверяет количество, адрес, окно доставки и тариф до отправки.';
  if(answer.textContent!==result && !reduced.matches)
    answer.animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:280,easing:ease});
  answer.textContent=result;
}
function trace(){
  if(reduced.matches) return;
  flow.forEach((node,i)=>{
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{backgroundColor:'transparent'},{backgroundColor:'#ff6b2c45'},{backgroundColor:'transparent'}],
      {id:'trace',delay:i*165,duration:540,easing:'ease-out'});
  });
}
qty.oninput=calculate;
qty.onchange=trace;
switcher(calc,i=>{
  mode=i;
  calculate();
  if(calc.classList.contains('interactive')) trace();
});
const powerBlocks=length=>units(length,5);
const measured=powerBlocks(14.1);
find('#computed').textContent=measured;
const matches=Number(find('#record').textContent)===measured;
find('#match').textContent=matches?'Совпадает':'Расхождение. Сверяем правило с документом.';
find('#before').textContent=powerBlocks(15.0)+' блока питания';
find('#after').textContent=powerBlocks(15.5)+' блока питания';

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
dialog.querySelector('button').onclick=()=>dialog.close();

// Keep target headings clear of the actual header at every zoom level.
const header=find('#top');
const root=document.documentElement;
const menu=find('.mobile-links button');
const nav=find('#sections');
const narrow=matchMedia('(max-width: 900px)');
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.hidden=narrow.matches&&!open;
}
function adaptMenu(){
  menu.parentElement.hidden=!narrow.matches;
  setMenu(false);
}
adaptMenu();
narrow.addEventListener('change',adaptMenu);
menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true');
header.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
document.addEventListener('pointerdown',e=>{if(!header.contains(e.target))setMenu(false)});
document.addEventListener('focusin',e=>{if(!header.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){
    setMenu(false);
    menu.focus();
  }
});
const headerSize=()=>root.style.setProperty('--header',header.offsetHeight+'px');
headerSize();
new ResizeObserver(headerSize).observe(header);
let ride=0;
function cancelRide(){cancelAnimationFrame(ride);ride=0}
for(const type of ['wheel','touchstart','keydown','pointerdown'])addEventListener(type,cancelRide,{passive:true});
function visit(target,instant=false){
  cancelRide();
  const start=scrollY;
  const dest=target===header?0:start+target.getBoundingClientRect().top-parseFloat(getComputedStyle(target).scrollMarginTop);
  const time=performance.now();
  function frame(now){
    const p=instant||reduced.matches?1:Math.min(1,(now-time)/410);
    scrollTo({top:start+(dest-start)*(1-(1-p)**3),behavior:'instant'});
    if(p<1)ride=requestAnimationFrame(frame);
    else{
      ride=0;
      if(!target.hasAttribute('tabindex'))target.tabIndex=-1;
      target.focus({preventScroll:true});
    }
  }
  frame(time);
}
document.querySelectorAll('a[href^="#"]').forEach(link=>{
  if(link.closest('.document'))return;
  link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button)return;
    const target=document.getElementById(link.hash.slice(1));
    if(!target)return;
    event.preventDefault();
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    visit(target);
  });
});
if(location.hash)addEventListener('load',()=>{
  const target=document.getElementById(location.hash.slice(1));
  if(target)visit(target,true);
},{once:true});

function runPaths(){
  if(reduced.matches) return;
  document.querySelectorAll('.track i').forEach((bar,i)=>{
    bar.getAnimations().forEach(a=>a.cancel());
    const end=getComputedStyle(bar).transform;
    bar.animate([{transform:'scaleX(0)'},{transform:end}],
      {duration:i===3?600:1000,delay:i*90,fill:'backwards',easing:ease});
    bar.parentElement.nextElementSibling.animate([{opacity:.32},{opacity:1}],
      {duration:420,delay:650+i*90,fill:'backwards',easing:ease});
  });
}
reduced.addEventListener('change',()=>{
  if(reduced.matches) document.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
});

if('IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting) continue;
      const el=entry.target;
      reveal.unobserve(el);
      if(reduced.matches) continue;
      if(el.matches('#paths .routes')) runPaths();
      if(el.matches('.flow')) trace();
      const stagger=el.matches('.routes,.timeline,.training .choices,.stages,.windows');
      [...(stagger?el.children:[el])].forEach((item,i)=>item.animate([
        {opacity:.25,transform:'translateY(16px)'},{opacity:1,transform:'none'}
      ],{duration:540,delay:i*65,easing:ease,fill:'backwards'}));
    }
  });
  document.querySelectorAll('section:not(.hero) h2,.routes,.timeline,.flow,.training .choices,.stages,.windows,#contact .actions').forEach(el=>reveal.observe(el));
}

const reading=find('.reading');
const clamp=x=>Math.min(1,Math.max(0,x));
let scrollFrame=0;
function updateProgress(){
  scrollFrame=0;
  const rect=timeline.getBoundingClientRect();
  const total=document.documentElement.scrollHeight-innerHeight;
  const read=total>0?clamp(scrollY/total):0;
  const viewed=clamp((innerHeight*.72-rect.top)/Math.max(1,rect.height));
  reading.style.transform='scaleX('+read+')';
  timeline.style.setProperty('--completion',reduced.matches?chosenStage:Math.max(chosenStage,viewed));
}
function queueProgress(){
  if(!scrollFrame) scrollFrame=requestAnimationFrame(updateProgress);
}
addEventListener('scroll',queueProgress,{passive:true});
addEventListener('resize',queueProgress);
document.addEventListener('toggle',queueProgress,true);
reduced.addEventListener('change',queueProgress);
updateProgress();
