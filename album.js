const $=s=>document.querySelector(s);
const stage=$('#stage'),image=$('#album-image'),rail=$('#thumbs'),light=$('#lightbox');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const highlights=[27,20,7,43,12,14,10,61,66];
const captions={
  27:'منظر جوي لأمتار والكورنيش',20:'البلدة على امتداد الشاطئ',
  7:'إطلالة على الساحل والكورنيش',43:'شاطئ أمتار والجبال',
  12:'منظر بانورامي للساحل',14:'أمتار من الأعلى',10:'امتداد الشاطئ من الأعلى',
  61:'الكورنيش من زاوية جوية',66:'إطلالة جوية على الساحل'
};
let photos=[],index=0,auto=!reduced.matches,visible=true,elapsed=0,last=0,loadId=0;
const duration=5500;
const path=(p,thumb=false)=>'./assets/album/'+(thumb?'thumbs/':'originals/')+p.file;
const caption=p=>captions[p.number]||'لقطة '+String(p.number).padStart(2,'0')+' من ألبوم أمتار';
function updateToggle(){
  $('#autoplay').textContent=auto?'إيقاف العرض التلقائي':'تشغيل العرض التلقائي';
  $('#autoplay').setAttribute('aria-pressed',String(auto));
}
function show(n){
  if(!photos.length)return;
  index=(n+photos.length)%photos.length;elapsed=0;last=0;
  const p=photos[index],token=++loadId;
  const next=new Image();
  next.onload=()=>{
    if(token!==loadId)return;
    image.src=next.src;image.alt=caption(p);
    $('#stage-bg').style.backgroundImage='url("'+path(p)+'")';
    const preload=new Image();preload.src=path(photos[(index+1)%photos.length]);
  };
  next.onerror=()=>{if(token===loadId)$('#caption').textContent='تعذر تحميل هذه الصورة. انتقل إلى الصورة التالية.'};
  next.src=path(p);
  $('#caption').textContent=caption(p);
  $('#count').textContent=String(index+1).padStart(2,'0')+' / '+photos.length;
  $('#progress').style.width='0%';
  [...rail.children].forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
  const b=rail.children[index];
  if(b){
    const r=rail.getBoundingClientRect(),q=b.getBoundingClientRect();
    if(q.left<r.left||q.right>r.right)rail.scrollBy({left:(q.left+q.right-r.left-r.right)/2,behavior:reduced.matches?'instant':'smooth'});
  }
  if(light.open)showLight();
}
function showLight(){
  const p=photos[index];if(!p)return;
  $('#light-image').src=path(p);$('#light-image').alt=caption(p);
  $('#light-caption').textContent=caption(p)+' · '+(index+1)+' / '+photos.length;
}
function step(n){show(index+n)}
$('#prev').onclick=$('#light-prev').onclick=()=>step(-1);
$('#next').onclick=$('#light-next').onclick=()=>step(1);
$('#expand').onclick=()=>{if(!photos.length)return;showLight();light.showModal()};
$('#light-close').onclick=()=>light.close();
light.addEventListener('close',()=>{elapsed=0;last=0});
light.addEventListener('click',e=>{if(e.target===light)light.close()});
$('#autoplay').onclick=()=>{auto=!auto;elapsed=0;last=0;updateToggle()};
function arrows(e){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();step(e.key==='ArrowLeft'?1:-1);
  }
}
stage.addEventListener('keydown',arrows);light.addEventListener('keydown',arrows);
for(const el of [stage,light]){
  let start=null;
  el.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
  el.addEventListener('touchend',e=>{
    if(start===null)return;
    const dx=e.changedTouches[0].clientX-start;start=null;
    if(Math.abs(dx)>45)step(dx>0?1:-1);
  },{passive:true});
}
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0}).observe(stage);
document.addEventListener('visibilitychange',()=>last=0);
reduced.addEventListener('change',()=>{auto=!reduced.matches;updateToggle();last=0});
function tick(t){
  if(auto&&visible&&!document.hidden&&!light.open&&photos.length){
    if(last)elapsed+=Math.min(t-last,250);
    if(elapsed>=duration)step(1);
    $('#progress').style.width=Math.min(100,elapsed/duration*100)+'%';
    last=t;
  }else last=0;
  requestAnimationFrame(tick);
}
async function init(){
  try{
    const res=await fetch('./assets/album/manifest.json');
    if(!res.ok)throw Error('manifest');
    const rows=JSON.parse((await res.text()).replace(/^\uFEFF/,''));
    const all=rows.map((p,i)=>({...p,number:i+1}));
    photos=[...highlights.map(n=>all[n-1]).filter(Boolean),...all.filter(p=>!highlights.includes(p.number))];
    photos.forEach((p,i)=>{
      const b=document.createElement('button'),img=document.createElement('img');
      b.type='button';b.setAttribute('aria-label','عرض '+caption(p));
      img.src=path(p,true);img.alt='';img.loading='lazy';img.decoding='async';
      b.append(img);b.onclick=()=>show(i);rail.append(b);
    });
    show(0);updateToggle();requestAnimationFrame(tick);
  }catch{
    $('#caption').textContent='تعذر تحميل الألبوم. أعد تحميل الصفحة للمحاولة مجددًا.';
    $('#autoplay').disabled=true;
  }
}
init();
