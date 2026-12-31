const message = 'With the blessings of our elders, join Mandapalli Jyothsna and Palleti Praveen Kumar for Pradhanam on 27 January 2027 and the wedding on 28 January 2027. Both celebrations begin at 10:00 AM at Sri Convention, Kondagunturu, Kesavaram Road.';
const publicSite = /^https?:$/.test(location.protocol) && !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const text = publicSite ? message + ' ' + location.href.split('#')[0] : message;
const feedback = document.querySelector('#status');
document.querySelector('#share').onclick = async () => {
  try {
    if (navigator.share) await navigator.share({text});
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Invitation copied.';
    } else feedback.textContent = text;
  } catch (error) {
    if (error.name !== 'AbortError') feedback.textContent = text;
  }
};

const byId = id => document.getElementById(id);
const album = byId('album');
const viewer = document.querySelector('dialog');
const large = byId('large');
const order = 'g2 b2 g1 b6 b7 g3 b8 g4 g5 b1 b5 b3 b4 t7 t8 t1 t2 f2 f4 f15 f11 f12 f6 f8 f1 f13 t5 t6 t3 t9 t4'.split(' ');
const landscape = 'g1 g3 g5 b5 t2 t4 t5 t6 t9'.split(' ');
// Family frames retain the full group width. Eye positions are fractions of frame height.
const family = {
  f2: [.26, 'Jyothsna with her brother'],
  f4: [.32, 'Jyothsna kissing her brother on the cheek'],
  f15:[.30, 'Jyothsna with her mother'],
  f11:[.27, 'Jyothsna and Praveen with her mother'],
  f12:[.27, 'Family portrait beneath the flowers'],
  f6: [.26, 'Jyothsna and Praveen with family'],
  f8: [.28, 'Family portrait with the couple'],
  f1: [.27, 'The couple with Jyothsna’s brother and family'],
  f13:[.19, 'Jyothsna and Praveen with her mother, brother and family']
};
const familyRatio = id => id==='f15' ? 1 : id==='f13' ? 1350/936 : 16/9;
// Eye centres measured on 300px-high proofs. Paired portraits use the mean.
const eyes = {
  g1:110,g2:108,g3:109,g4:110,g5:94,
  b1:96,b2:76,b3:108,b4:88,b5:73,b6:87,b7:81,b8:77,
  t1:102,t2:110,t3:64,t4:90,t5:79,t6:101,t7:88,t8:90,t9:92
};
// Horizontal face centres, using the midpoint for paired portraits.
const focalX = {
  g1:.65,g2:.55,g3:.30,g4:.55,g5:.39,
  b1:.47,b2:.50,b3:.64,b4:.57,b5:.33,b6:.47,b7:.52,b8:.49,
  t1:.51,t2:.454,t3:.48,t4:.49,t5:.51,t6:.50,t7:.458,t8:.486,t9:.49
};
for(const [id,[eye]] of Object.entries(family)) eyes[id]=300*eye;
const photoURL = (id, size) => 'img/album-' + id + '-' + size + '.webp';
const label = i => String(i+1).padStart(2,'0') + ' / ' + order.length;
let current = innerWidth > 700 ? 2 : 0;
const slides = order.map((id,i) => {
  const btn = document.createElement('button');
  const img = new Image();
  const wide = landscape.includes(id);
  img.width = wide ? 640 : 427;
  img.height = wide ? 427 : 640;
  img.alt = ({g:'Praveen Kumar',b:'Jyothsna',t:'Jyothsna and Praveen Kumar'})[id[0]] + ' · ' + label(i);
  if(family[id]){
    img.width=640;
    img.height=Math.round(640/familyRatio(id));
    img.alt=family[id][1]+' · '+label(i);
  }
  img.loading = 'lazy';
  img.src = photoURL(id,640);
  btn.style.setProperty('--ratio',family[id] ? familyRatio(id) : wide ? '1.5' : '.667');
  btn.dataset.photo = id;
  btn.append(img);
  btn.onclick = () => {
    viewer.showModal();
    display(i);
  };
  album.append(btn);
  return btn;
});
function display(i) {
  current = (i + slides.length) % slides.length;
  large.style.setProperty('--eye',eyes[order[current]] / 300);
  large.alt = slides[current].firstChild.alt;
  large.src = photoURL(order[current],2160);
  byId('count').textContent = label(current);
  for(const offset of [-1,1]) {
    const neighbor = new Image();
    neighbor.src = photoURL(order[(current+offset+slides.length)%slides.length],2160);
  }
}
// Identical strips on each side keep the seam outside the viewport.
function duplicateStrip(){
  return slides.map((slide,i)=>{
    const copy=slide.cloneNode(true);
    copy.tabIndex=-1;
    copy.setAttribute('aria-hidden','true');
    copy.onclick=slide.onclick;
    return copy;
  });
}
const before=duplicateStrip(), after=duplicateStrip();
album.prepend(...before);
album.append(...after);
let period=0, origin=0, centres=[];
function center(i,behavior='auto'){
  current=(i+slides.length)%slides.length;
  if(!period)return;
  const offset=centres[current];
  const rounds=Math.round((album.scrollLeft-offset)/period);
  album.scrollTo({left:offset+rounds*period,behavior});
}
function wrap(x){
  if(!period)return x;
  // Rebase well away from either end, even during a short manual swipe.
  if(x>origin+period*1.25)return x-period;
  if(x<origin-period*.25)return x+period;
  return x;
}
function framePhotos(){
  const frames = slides.map(el=>[el.clientWidth,el.clientHeight]);
  slides.forEach((slide,i)=>{
    const id=order[i], [width,height]=frames[i];
    if(family[id]){
      const photo=slide.firstChild;
      const h=width/familyRatio(id);
      photo.style.width='100%';
      photo.style.height=h+'px';
      photo.style.left='0';
      photo.style.top=(height*.28-h*family[id][0])+'px';
      return;
    }
    const aspect=landscape.includes(id)?1.5:2/3;
    const eye=eyes[id]/300, x=focalX[id];
    const horizontal=width/(2*Math.min(x,1-x)*aspect);
    const h=Math.max(height*.28/eye,height*.72/(1-eye),width/aspect,
      Math.min(horizontal,height*(id==='b3'?1.28:1.29)));
    const w=h*aspect;
    const img=slide.firstChild;
    img.style.height=h+'px';
    img.style.width=w+'px';
    img.style.left=Math.min(0,Math.max(width-w,width/2-x*w))+'px';
    img.style.top=(height*.28-eye*h)+'px';
  });
}
new ResizeObserver(()=>{
  framePhotos();
  slides.forEach((el,i)=>{
    for(const copy of [before[i],after[i]])copy.firstChild.style.cssText=el.firstChild.style.cssText;
  });
  const mid=el=>el.getBoundingClientRect().left+el.getBoundingClientRect().width/2;
  centres=slides.map(el=>mid(el)-mid(album)+album.scrollLeft);
  origin=centres[0];
  period=mid(after[0])-mid(slides[0]);
  position=centres[current];
  album.scrollTo({left:position,behavior:'instant'});
}).observe(album);
byId('position').textContent=label(current);
album.onscroll=()=>{
  if(viewer.open || !period)return;
  const x=wrap(album.scrollLeft);
  if(Math.abs(x-album.scrollLeft)>1)album.scrollTo({left:x,behavior:'instant'});
  const distance=c=>Math.abs(c-x-Math.round((c-x)/period)*period);
  current=centres.reduce((best,c,i)=>distance(c)<distance(centres[best])?i:best,0);
  if(byId('position').textContent!==label(current))byId('position').textContent=label(current);
};
byId('back').onclick = ()=>center(current-1);
byId('forward').onclick = ()=>center(current+1);
byId('exit').onclick = ()=>viewer.close();
byId('prev').onclick = ()=>display(current-1);
byId('next').onclick = ()=>display(current+1);
viewer.onclose = ()=>{
  pauseBriefly();
  center(current,'instant');
  slides[current].focus({preventScroll:true});
  if(!slides[current].matches(':focus-visible'))slides[current].blur();
};
viewer.onkeydown = e=>{
  if(e.key==='ArrowRight')display(current+1);
  if(e.key==='ArrowLeft')display(current-1);
};
let start;
viewer.onpointerdown = e=>{
  start=e.isPrimary ? [e.clientX,e.clientY] : null;
  if (e.target.closest("button")) { start=null; return; } viewer.setPointerCapture(e.pointerId);
};
large.draggable=false;
viewer.onpointercancel=()=>{start=null};
viewer.onpointerup=e=>{
  if(!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];
  if(Math.abs(dx)>Math.max(40,Math.abs(dy)*1.4))display(current-Math.sign(dx));
  start=null;
};





// Follow native scrolling during interaction and resume from its final position.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = byId('motion');
const gallery = byId('gallery');
let paused = reduced.matches, visible = false, hovering = false, holding = false;
let started = 0, frame = 0, timer, resumeAt = 0, previous = 0, position = 0;
function pauseBriefly(){
  resumeAt = performance.now()+4000;
  schedule();
}
function schedule(){
  cancelAnimationFrame(frame);
  clearTimeout(timer);
  previous = 0;
  if(paused || !visible || document.hidden || viewer.open || hovering || holding ||
     gallery.querySelector(':focus-visible:not(#motion)')) return;
  const delay = resumeAt-performance.now();
  if(delay>0){timer=setTimeout(schedule,delay+5);return}
  position = album.scrollLeft - (parseFloat(album.style.getPropertyValue('--fraction')) || 0);
  started = performance.now();
  frame=requestAnimationFrame(glide);
}
function glide(now){
  const elapsed = previous ? Math.min(now-previous,48) : 0;
  previous=now;
  const ramp=Math.min(1,(now-started)/900);
  const speed=(innerWidth<700 ? 18 : 25)*ramp*ramp*(3-2*ramp);
  position=wrap(position+speed*elapsed/1000);
  album.scrollTo({left:position,behavior:'instant'});
  // Compensate for browser scroll offsets rounded to whole device pixels.
  album.style.setProperty('--fraction',(album.scrollLeft-position)+'px');
  frame=requestAnimationFrame(glide);
}
function updateToggle(){
  toggle.textContent=paused?'▶':'Ⅱ';
  toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');
  schedule();
}
toggle.onclick=()=>{
  paused=!paused;
  resumeAt=0;
  updateToggle();
};
reduced.onchange=()=>{paused=reduced.matches;updateToggle()};
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  schedule();
},{threshold:0.15}).observe(album);
album.addEventListener('pointerenter',e=>{
  if(e.pointerType==='mouse'){hovering=true;schedule()}
});
album.addEventListener('pointerleave',()=>{hovering=false;pauseBriefly()});
gallery.addEventListener('pointerdown',()=>{holding=true;schedule()});
for(const type of ['pointerup','pointercancel']) window.addEventListener(type,()=>{
  if(holding){holding=false;pauseBriefly()}
});
gallery.addEventListener('wheel',pauseBriefly,{passive:true});
gallery.addEventListener('focusin',schedule);
gallery.addEventListener('focusout',()=>requestAnimationFrame(schedule));
gallery.addEventListener('keydown',pauseBriefly);
album.addEventListener('scroll',()=>{
  if(performance.now()<resumeAt && !holding)pauseBriefly();
},{passive:true});
document.addEventListener('visibilitychange',schedule);
window.addEventListener('resize',pauseBriefly);
large.onload=()=>{
  if(!reduced.matches)large.animate([{opacity:.35},{opacity:1}],{duration:360,easing:'ease-out'});
};
updateToggle();

const entrance = new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entrance.unobserve(entry.target);
    if(!reduced.matches)entry.target.animate(
      [{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],
      {duration:850,delay:entry.target.matches('article+article')?110:0,
       easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
  }
},{threshold:.08});
document.querySelectorAll('#celebrations h2,.intro,.pair article,#family h2,#family .pair+p,#gallery h2,#venue>*,#close h2,#close .button').forEach(el=>entrance.observe(el));


function initOpening(){
  if(location.hash)return;
  const opening=byId('opening'), site=byId('site'), video=opening.querySelector('video');
  const startFilm=byId('openFilm'),skip=byId('skipFilm'),sound=byId('sound');
  let done=false;
  function enter(){
    if(done)return;
    done=true;
    video.pause();
    opening.classList.add('leaving');
    site.inert=false;
    window.scrollTo({top:0,behavior:'instant'});
    document.querySelector('.skip-link').focus({preventScroll:true});
    document.querySelector('.skip-link').blur();
    setTimeout(()=>opening.hidden=true,reduced.matches?0:780);
  }
  opening.hidden=false;
  site.inert=true;
  startFilm.focus({preventScroll:true});
  skip.onclick=enter;
  opening.onkeydown=e=>{if(e.key==='Escape')enter()};
  video.onended=enter;
  video.onerror=enter;
  sound.onclick=()=>{
    video.muted=!video.muted;
    sound.setAttribute('aria-label',video.muted?'Unmute':'Mute');
    sound.classList.toggle('muted',video.muted);
  };
  startFilm.onclick=()=>{
    video.muted=false;
    opening.classList.add('playing');
    sound.hidden=false;
    skip.focus({preventScroll:true});
    video.play().catch(enter);
  };
  video.onclick=()=>{if(video.paused&&!done)video.play().catch(enter)};
}
initOpening();
