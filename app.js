const find = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';

// Inactive panels still participate in grid sizing, including after font changes.
function switcher(root, update = () => {}) {
  const section = find(root);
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
switcher('#systems .picker');
switcher('.training');

const qty=find('#qty');
const units=(amount,capacity)=>Math.ceil(amount/capacity);
function pallets(n) {
  const count=units(n,24);
  return count+' '+(count===1?'палета':count<5?'палеты':'палет');
}
function calculate() {
  const n=qty.valueAsNumber, count=units(n,24), rate=12;
  find('output').value=n;
  document.querySelectorAll('[data-n]').forEach(node=>node.textContent=n);
  find('#formula').textContent=n+' делим на 24, округляем вверх. Получаем '+count+'. Доставка – '+count+' по '+rate+' ед., итого '+count*rate+' ед.';
  const answer=find('#answer');
  const result='КП · Минск · '+pallets(n)+' · '+count*rate+' ед.';
  if(answer.textContent!==result && !reduced.matches)
    answer.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280,easing:ease});
  answer.textContent=result;
}
const flow=[...document.querySelectorAll('.flow span')];
function trace(){
  if(reduced.matches) return;
  document.getAnimations().filter(a=>a.id==='trace').forEach(a=>a.cancel());
  const nodes=[...flow,find('.branches .active')];
  nodes.forEach((node,i)=>{
    node.animate([{boxShadow:'inset 0 0 #ff6b2c'}, {boxShadow:'inset 0 4px #ff6b2c',background:'#ff6b2c44'}, {boxShadow:'inset 0 0 #ff6b2c'}],
      {id:'trace',delay:i*165,duration:465,easing:'ease-out'});
  });
}
qty.oninput=calculate;
qty.onchange=trace;
calculate();
switcher('.calc',i=>{
  document.querySelectorAll('.branches b').forEach((node,j)=>{
    node.classList.toggle('active',j===Number(i!==0));
  });
  if(find('.calc').classList.contains('interactive')) trace();
});
const measured=units(14.1,5);
find('#computed').textContent=measured;
const matches=Number(find('#record').textContent)===measured;
find('#match').textContent=matches?'Совпадает':'Расхождение. Сверяем правило с документом.';
find('#before').textContent=pallets(48);
find('#after').textContent=pallets(49);

const dialog=find('dialog');
if(dialog.showModal){
  let origin;
  document.querySelectorAll('.preview').forEach(link=>{
    link.setAttribute('aria-haspopup','dialog');
    link.onclick=event=>{
      event.preventDefault();
      origin=link;
      dialog.querySelector('div').replaceChildren(link.querySelector('img').cloneNode());
      dialog.showModal();
    };
  });
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>origin.focus({preventScroll:true});
}

const replay=find('#replay');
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
replay.onclick=runPaths;
replay.hidden=reduced.matches;
reduced.addEventListener('change',()=>{
  replay.hidden=reduced.matches;
  if(reduced.matches) document.getAnimations().forEach(a=>a.cancel());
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
      const stagger=el.matches('.routes,.timeline,.training .choices');
      [...(stagger?el.children:[el])].forEach((item,i)=>item.animate([
        {opacity:.25,transform:'translateY(16px)'},{opacity:1,transform:'none'}
      ],{duration:540,delay:i*65,easing:ease,fill:'backwards'}));
    }
  });
  document.querySelectorAll('section:not(.hero) h2,.routes,.timeline,.flow,.training .choices,#systems .picker,#contact .actions').forEach(el=>reveal.observe(el));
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

// A single finite wave, then redraw only while the pointer settles.
function grid(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  const fine=matchMedia('(hover:hover) and (pointer:fine) and (not (any-pointer:coarse))');
  const enabled=()=>fine.matches&&!reduced.matches&&!document.hidden;
  const hero=canvas.parentElement;
  let width,height,lastMove=0,previous=0,frame=0,wave=performance.now(),x=0,y=0,tx=0,ty=0,power=0,target=0;
  function paint(now){
    frame=0;
    const age=now-wave;
    const moving=enabled();
    const pulse=moving&&age<1550;
    const settling=moving && now-lastMove<360;
    const step=settling?1-Math.exp(-Math.min(now-previous,64)/60):1;
    previous=now;
    x+=(tx-x)*step;
    y+=(ty-y)*step;
    power+=(target-power)*step;
    ctx.clearRect(0,0,width,height);
    for(let b=21;b<height;b+=42){
      for(let a=21;a<width;a+=42){
        const dx=x-a,dy=y-b;
        const pull=moving?power*clamp(1-(dx*dx+dy*dy)/32000)**2:0;
        const radius=pulse?Math.hypot(a-width*.39,b-height*.3):0;
        const ring=pulse?clamp(1-Math.abs(radius-age*width/1100)/165)*clamp((1550-age)/350):0;
        const intensity=Math.max(pull,ring*.75);
        const angle=intensity*Math.PI/4;
        const size=3.4+intensity*2;
        const u=Math.cos(angle)*size,v=Math.sin(angle)*size;
        const px=a+dx*pull*.14,py=b+dy*pull*.14;
        ctx.strokeStyle=intensity>.08?'rgba(234,84,20,'+(.22+intensity*.78)+')':'rgba(81,58,37,.28)';
        ctx.beginPath();
        ctx.moveTo(px-u,py-v);ctx.lineTo(px+u,py+v);
        ctx.moveTo(px+v,py-u);ctx.lineTo(px-v,py+u);
        ctx.stroke();
      }
    }
    if(pulse||settling) wake();
  }
  function wake(){
    if(!frame) frame=requestAnimationFrame(paint);
  }
  function resize(){
    const dpr=Math.min(devicePixelRatio,1.5);
    width=canvas.clientWidth; height=canvas.clientHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    wake();
  }
  function reset(){
    wave=-Infinity;
    target=power=0;
    cancelAnimationFrame(frame);frame=0;
    if(!document.hidden) wake();
  }
  hero.addEventListener('pointermove',event=>{
    if(!enabled()||event.pointerType==='touch')return;
    const rect=canvas.getBoundingClientRect();
    tx=event.clientX-rect.left;ty=event.clientY-rect.top;
    if(power===0){x=tx;y=ty}
    lastMove=performance.now();target=1;wake();
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{if(target){lastMove=performance.now();target=0;wake()}});
  reduced.addEventListener('change',reset);
  fine.addEventListener('change',reset);
  document.addEventListener('visibilitychange',reset);
  new ResizeObserver(resize).observe(canvas);
}
grid(find('.hero canvas'));
