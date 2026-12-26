import {createHouse} from './scene.js';
const $=s=>document.querySelector(s);
const landing=$('#landing'),tour=$('#tour'),panel=$('#panel'),body=$('#panel-body');
const keys=new Set(),joy={forward:0,right:0};
let house=null,playing=false,last=0,drag=null,joyPointer=null,lockIntent=false,wasTour=false;
const whatsapp='212601555902';
const places=[
  ['salon','الصالون','الأريكة الزرقاء وطاولة الجلوس'],
  ['bedroom','غرفة النوم','سرير مزدوج ومفروشات زرقاء'],
  ['kitchen','المطبخ','مطبخ مجهز وخزائن خشبية'],
  ['bathroom','الحمام','مغسلة وتجهيزات الحمام'],
  ['terrace','الشرفة البحرية','إطلالة على الكورنيش والبحر']
];
const marks=[
  {name:'المنزل والموج',path:'<path d="M7 29 26 9l19 20M13 30V23m26 7v-7M7 36c7-5 12-5 19 0s12 5 19 0M7 43c7-5 12-5 19 0s12 5 19 0"/>'},
  {name:'الشرفة الساحلية',path:'<path d="M10 40V16l16-8 16 8v24M16 36V19l10-5 10 5v17M7 40h38M13 32h26m-19-9v13m6-16v16m6-13v13"/>'},
  {name:'أفق أمتار',path:'<circle cx="26" cy="24" r="11"/><path d="M6 30h40M7 36c6-4 12-4 19 0s13 4 19 0M7 43c6-4 12-4 19 0s13 4 19 0M26 7v4M11 13l4 4m26-4-4 4"/>'}
];
function storedMark(){try{return Math.min(2,Math.max(0,Number(localStorage.getItem('amtar-mark'))||0))}catch{return 0}}
function setMark(i){$('.mark').innerHTML=marks[i].path;try{localStorage.setItem('amtar-mark',String(i))}catch{}}
setMark(storedMark());
function resetInput(){keys.clear();joy.forward=joy.right=0;$('#joystick span').style.transform='';drag=null;}
function releaseLock(){if(document.pointerLockElement){lockIntent=true;document.exitPointerLock();}}
function showPanel(html){if(!panel.open)wasTour=playing;playing=false;resetInput();releaseLock();body.innerHTML=html;if(!panel.open)panel.showModal();}
function closePanel(){if(panel.open)panel.close();}
$('#close').onclick=closePanel;
panel.addEventListener('close',()=>{body.querySelector('video')?.pause();if(wasTour&&!tour.hidden){playing=true;last=0;}wasTour=false;});
panel.addEventListener('click',e=>{if(e.target===panel)closePanel()});
function videoPanel(){
  showPanel('<h2>الفيديو الحقيقي للمنزل</h2><p>جولة مصورة في منزل شاطئ أمتار، تشمل الداخل والشرفة والإطلالة البحرية.</p><video controls playsinline preload="metadata" poster="./assets/terrace-door.jpg" src="./assets/house-tour.mp4"></video><p><a class="primary" href="'+wa('السلام عليكم، أود الاستفسار عن منزل أمتار الظاهر في الفيديو.')+'" target="_blank" rel="noopener">استفسر عبر واتساب ↗</a></p>');
}
document.querySelectorAll('[data-open-video]').forEach(b=>b.onclick=videoPanel);
function wa(message){return 'https://wa.me/'+whatsapp+'?text='+encodeURIComponent(message)}
function requestPanel(){
  showPanel('<h2>استفسر عن المنزل</h2><p>المنزل المختار · شاطئ أمتار</p><form id="request-form"><label>تاريخ الوصول (اختياري)<input type="date" name="arrival"></label><label>تاريخ المغادرة (اختياري)<input type="date" name="departure"></label><label>عدد الضيوف (اختياري)<input type="number" min="1" max="50" name="guests" placeholder="مثلاً 4"></label><p id="form-error" role="alert"></p><button class="primary" type="submit">افتح واتساب لإرسال الطلب ↗</button></form><p>سترسل الرسالة بنفسك عبر واتساب. يؤكد الوسيط التوفر لاحقًا.</p>');
  const form=$('#request-form'),now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  form.arrival.min=today;form.departure.min=today;
  form.arrival.onchange=()=>{form.departure.min=form.arrival.value||today};
  form.onsubmit=e=>{
    e.preventDefault();const a=form.arrival.value,d=form.departure.value;
    if((a&&!d)||(!a&&d)||(a&&d&&d<=a)){$('#form-error').textContent='أدخل تاريخَي الوصول والمغادرة بالترتيب الصحيح، أو اتركهما فارغين.';return}
    const msg=['السلام عليكم، أود الاستفسار عن منزل أمتار المطل على البحر.',a&&'الوصول: '+a,d&&'المغادرة: '+d,form.guests.value&&'عدد الضيوف: '+form.guests.value,'هل المنزل متاح؟'].filter(Boolean).join('\n');
    window.open(wa(msg),'_blank','noopener');
  };
}
$('#request').onclick=requestPanel;
function logoPanel(){
  showPanel('<h2>اختر شعار أمتار</h2><p>ثلاثة اقتراحات أولية قابلة للتعديل.</p><div class="logo-grid">'+marks.map((m,i)=>'<button data-mark="'+i+'" aria-pressed="'+(i===storedMark())+'"><svg viewBox="0 0 52 52" class="logo-preview" aria-hidden="true">'+m.path+'</svg><span>'+m.name+'</span></button>').join('')+'</div><p><button id="download-logo" class="glass">تنزيل الشعار بصيغة SVG</button></p>');
  body.querySelectorAll('[data-mark]').forEach(b=>b.onclick=()=>{setMark(Number(b.dataset.mark));body.querySelectorAll('[data-mark]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  $('#download-logo').onclick=()=>{
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52"><g fill="none" stroke="#b28a45" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+marks[storedMark()].path+'</g></svg>';
    const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='amtar-logo-'+(storedMark()+1)+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
$('#logos').onclick=logoPanel;
function selectPlaces(){
  showPanel('<h2>أقسام المنزل</h2><p>اختر وجهة للانتقال إليها مباشرة.</p><div class="place-list">'+places.map(([id,name,desc])=>'<button class="glass" data-place="'+id+'"><strong>'+name+'</strong> · '+desc+'</button>').join('')+'</div><p><button class="secondary" id="place-video">شاهد الفيديو الحقيقي</button></p>');
  body.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{house.goTo(b.dataset.place);closePanel()});
  $('#place-video').onclick=videoPanel;
}
$('#places').onclick=selectPlaces;
function start(){
  landing.hidden=true;tour.hidden=false;
  try{
    if(!house)house=createHouse($('#canvas-host'),type=>{if(type==='video')videoPanel()},(name,near)=>{$('#zone').textContent=name;$('#interact').hidden=!near});
    house.enable(true);house.resize();$('#loading').hidden=true;playing=true;last=0;requestAnimationFrame(frame);
  }catch(err){
    console.error(err);tour.hidden=true;landing.hidden=false;
    showPanel('<h2>الجولة غير متاحة على هذا المتصفح</h2><p>تحتاج الجولة إلى دعم WebGL. يمكنك مشاهدة الفيديو الحقيقي والتواصل عبر واتساب.</p><button class="primary" id="fallback-video">شاهد الفيديو</button>');
    $('#fallback-video').onclick=videoPanel;
  }
}
function frame(t){
  if(tour.hidden)return;
  const dt=last?Math.min(.05,(t-last)/1000):0;last=t;
  if(playing){
    const has=(...k)=>k.some(x=>keys.has(x));
    house.update(dt,{forward:Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown'))+joy.forward,
      right:Number(has('KeyD'))-Number(has('KeyA'))+joy.right,
      turn:Number(has('ArrowLeft'))-Number(has('ArrowRight'))});
  }
  requestAnimationFrame(frame);
}
$('#enter').onclick=start;
$('#back').onclick=()=>{playing=false;resetInput();releaseLock();tour.hidden=true;landing.hidden=false;$('#enter').focus();};
$('#entrance').onclick=()=>{house.reset();resetInput()};
$('#interact').onclick=()=>house.interact();
function pause(){
  showPanel('<h2>الجولة متوقفة</h2><p>يمكنك استئناف الجولة أو مشاهدة الفيديو الحقيقي.</p><button id="resume" class="primary">استئناف الجولة</button> <button id="pause-video" class="glass">الفيديو</button>');
  $('#resume').onclick=closePanel;$('#pause-video').onclick=videoPanel;
}
$('#pause').onclick=pause;
$('#lock').onclick=()=>{if(!document.pointerLockElement){try{const p=$('#canvas-host canvas').requestPointerLock();p?.catch?.(()=>{});}catch{}}};
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement){if(!lockIntent&&playing&&!tour.hidden&&!panel.open)pause();lockIntent=false;}
});
document.addEventListener('keydown',e=>{
  if(!playing||tour.hidden||panel.open)return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape'].includes(e.code)){
    if(e.code==='Escape'){if(!document.pointerLockElement)pause();return}
    if(e.target.closest('button,a,input,textarea')&&e.code==='Space')return;
    e.preventDefault();keys.add(e.code);
    if(e.code==='Space'&&!e.repeat){e.preventDefault();house.select();}
  }
});
document.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',resetInput);
document.addEventListener('mousemove',e=>{if(playing&&document.pointerLockElement)house.look(e.movementX,e.movementY)});
const canvasHost=$('#canvas-host');
canvasHost.addEventListener('pointerdown',e=>{
  if(!playing||document.pointerLockElement)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
  canvasHost.setPointerCapture(e.pointerId);
});
canvasHost.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||!playing)return;
  if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5)drag.moved=true;
  if(drag.moved)house.look(e.clientX-drag.x,e.clientY-drag.y);
  drag.x=e.clientX;drag.y=e.clientY;
});
canvasHost.addEventListener('pointerup',e=>{
  if(drag&&drag.id===e.pointerId&&!drag.moved&&playing){
    const r=canvasHost.getBoundingClientRect();house.select({x:(e.clientX-r.left)/r.width*2-1,y:-(e.clientY-r.top)/r.height*2+1});
  }drag=null;
});
canvasHost.addEventListener('pointercancel',()=>drag=null);
canvasHost.addEventListener('click',()=>{if(document.pointerLockElement&&playing)house.select()});
const stick=$('#joystick');
function moveStick(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const l=Math.max(1,Math.hypot(x,y)/35),dx=x/l,dy=y/l;
  joy.right=dx/35;joy.forward=-dy/35;stick.querySelector('span').style.transform='translate('+dx+'px,'+dy+'px)';
}
stick.addEventListener('pointerdown',e=>{if(!playing)return;joyPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e)});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)moveStick(e)});
function stopStick(){joyPointer=null;joy.forward=joy.right=0;stick.querySelector('span').style.transform='';}
stick.addEventListener('pointerup',stopStick);stick.addEventListener('pointercancel',stopStick);
