// Preserve older shared Journey links to the Team Journal.
if (location.pathname.endsWith('/journey.html') && /^#(?:journal(?:-title|-last-updated|-event-[012])?|fll-scrimmage|scrimmage-heading|devolotics|autofina|starlight-robotics|technorap|allied-connecters)$/.test(location.hash)) {
 location.replace('journal.html'+location.hash);
}
(()=>{
 const fine=matchMedia('(any-pointer:fine) and (forced-colors:none)');
 const root=document.documentElement, dot=document.createElement('div');
 dot.className='sigma-pointer';dot.setAttribute('aria-hidden','true');document.body.append(dot);
 let x=0,y=0,visible=false,frame=0;
 function hide(){
   visible=false;root.classList.remove('blue-pointer');
 }
 function paint(){
   frame=0;if(!visible)return;
   const el=document.elementFromPoint(x,y);
   if(!el||!fine.matches){hide();return}
   dot.style.transform='translate3d('+x+'px,'+y+'px,0)';
   let color=[25,30,33];
   for(let surface=el;surface;surface=surface.parentElement){
     const style=getComputedStyle(surface);
     const match=(style.backgroundImage.match(/rgba?\([^)]+\)/)?.[0]||style.backgroundColor).match(/[\d.]+/g)?.map(Number);
     if(match&&match.length>=3&&match[3]!==0){color=match;break}
   }
   const [r,g,b]=color;
   dot.style.setProperty('--pointer-color',.2126*r+.7152*g+.0722*b>145?'#16337a':b>r*1.25?'#ffdb88':'#83ceff');
   root.style.setProperty('--grain-x',x+'px');
   root.style.setProperty('--grain-y',y+'px');
   root.classList.add('blue-pointer');
 }
 function queue(){if(visible&&!frame)frame=requestAnimationFrame(paint)}
 function move(e){
   if(e.pointerType!=='mouse'||!fine.matches){hide();return}
   x=e.clientX;y=e.clientY;visible=true;queue();
 }
 for(const event of ['pointermove','pointerover','pointerdown','pointerup'])addEventListener(event,move,{passive:true,capture:true});
 addEventListener('scroll',queue,{passive:true,capture:true});
 root.addEventListener('pointerleave',hide);fine.addEventListener('change',hide);
 for(const event of ['blur','pagehide','pointercancel'])addEventListener(event,hide);
})();

// Compact navigation stays usable with a keyboard, touch or mouse.
(()=>{
 const header=document.querySelector('header'),nav=header.querySelector('nav');
 const toggle=document.createElement('button');
 nav.id='site-nav';nav.setAttribute('aria-label','Main');
 toggle.type='button';toggle.className='menu-toggle';toggle.setAttribute('aria-controls',nav.id);
 header.insertBefore(toggle,nav);
 function open(value){
   toggle.textContent=value?'Close  ×':'Menu  ☰';
   toggle.setAttribute('aria-expanded',String(value));
   header.classList.toggle('expanded',value);
 }
 open(false);
 toggle.onclick=()=>open(toggle.getAttribute('aria-expanded')!=='true');
 document.addEventListener('pointerdown',e=>{if(header.classList.contains('expanded')&&!header.contains(e.target))open(false)});
 header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))open(false)});
 header.addEventListener('keydown',e=>{if(e.key==='Escape'){open(false);toggle.focus()}});
 nav.addEventListener('click',e=>{if(e.target.closest('a[href]'))open(false)});
 matchMedia('(max-width: 700px)').addEventListener('change',()=>open(false));
})();

(()=>{
 const nav=document.querySelector('header nav'),active=nav.querySelector('[aria-current]')||nav.querySelector('[href="guide.html"]');
 const marker=document.createElement('span');marker.className='nav-focus';marker.setAttribute('aria-hidden','true');nav.prepend(marker);
 function follow(el){
   marker.style.transform='translateX('+el.offsetLeft+'px)';
   marker.style.width=el.offsetWidth+'px';
 }
 for(const a of nav.querySelectorAll('a')){
   a.onpointerenter=()=>follow(a);a.onfocus=()=>follow(a);
 }
 nav.onpointerleave=nav.onfocusout=()=>follow(active);
 new ResizeObserver(()=>follow(active)).observe(nav);
 document.fonts.ready.then(()=>follow(active));follow(active);
})();

// Reveal one printed word per page, keeping its real text in the layout.
(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches||!window.IntersectionObserver)return;
 const heading=document.querySelector('.page-title, #journal-title, #our-story h2');
 if(!heading)return;
 const node=heading.lastChild;
 if(node.nodeType!==3)return;
 const match=/[a-z]+(?=\W*$)/i.exec(node.data);
 if(!match)return;
 const word=match[0],piece=node.splitText(match.index);
 piece.splitText(word.length);
 const wrap=document.createElement('span'),ink=document.createElement('span');
 wrap.className='shuffle';ink.setAttribute('aria-hidden','true');
 piece.replaceWith(wrap);wrap.append(piece,ink);
 const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   observer.disconnect();
   if(motion.matches)return;
   const start=performance.now();
   function print(){
     const step=Math.floor((performance.now()-start)/55);
     if(step>=word.length+3||motion.matches){wrap.replaceWith(piece);return}
     ink.textContent=Array.from(word,(c,i)=>i<step-2?c:word[(i+step+2)%word.length]).join('');
     setTimeout(print,55);
   }
   wrap.classList.add('printing');print();
 },{threshold:.75});
 observer.observe(wrap);
})();

// A pair of workshop doors opens once, without locking the scroll position.
(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches || !window.IntersectionObserver || !Element.prototype.animate)return;
 const played=new WeakSet();
 const compact=matchMedia('(max-width:700px), (max-aspect-ratio:9/8)');
 const story=document.querySelector('#our-story');
 function reveal(host){
     if(!host||played.has(host)||motion.matches||host.matches(':focus-within'))return;
     played.add(host);observer.unobserve(host);
     const full=host.id==='our-story';
     const gate=document.createElement('div');
     gate.className=full?'workshop viewport-reveal':'workshop';gate.setAttribute('aria-hidden','true');
     gate.innerHTML='<div>Σ</div><div>20890</div>';
     (full?document.body:host).append(gate);
     // Cover the section before positioning it on a phone, avoiding a brief flash.
     if(full&&compact.matches)scrollTo({top:Math.round(scrollY+host.getBoundingClientRect().top),behavior:'instant'});
     const timing={duration:full?2100:1200,easing:'cubic-bezier(.42,0,.2,1)',fill:'forwards'};
     const doors=[...gate.children].map((leaf,i)=>leaf.animate([
       {transform:'rotateY(0deg)',opacity:1},
       {transform:'rotateY('+(i?74:-74)+'deg)',opacity:1,offset:.8},
       {transform:'rotateY('+(i?89:-89)+'deg)',opacity:0}
     ],timing));
     const pass=gate.animate([{transform:'scale(1)'},{transform:'scale(1.34)'}],timing);
     function clear(){
       host.removeEventListener('focusin',clear);
       motion.removeEventListener('change',clear);
       gate.remove();
       for(const anim of [...doors,pass])anim.cancel();
     }
     pass.onfinish=()=>{
       if(full)scrollTo({top:Math.round(scrollY+host.getBoundingClientRect().top),behavior:'instant'});
       clear();
     };
     host.addEventListener('focusin',clear);
     motion.addEventListener('change',clear);
 }
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting)continue;
     if(entry.boundingClientRect.top<0){observer.unobserve(entry.target);continue}
     reveal(entry.target);
   }
 },{threshold:[0,.45]});
 // The home story is revealed explicitly by the Limelight arrow, never by scrolling.
 document.querySelectorAll('#journal .cover').forEach(el=>observer.observe(el));
 document.addEventListener('sigma:story-reveal',()=>reveal(story));
})();

(()=>{
 const header=document.querySelector('header'),nav=header.querySelector('nav');
 const captions=['Meet 20890 and follow the ball','Rotate seven individual assemblies','Meet our eight students','Explore the globe and awards','Read the team journal and outreach updates','Compare four sponsorship options','Find your first robotics program'];
 const preview=document.createElement('div');preview.className='nav-preview';preview.setAttribute('aria-hidden','true');header.append(preview);
 let previewLink=null;
 function positionPreview(){
   if(!previewLink)return;
   const r=previewLink.getBoundingClientRect(),h=header.getBoundingClientRect();
   const half=preview.offsetWidth/2;
   const center=r.left+r.width/2-h.left;
   preview.style.left=Math.max(half+8,Math.min(h.width-half-8,center))+'px';
   preview.style.top=(r.bottom-h.top+8)+'px';
 }
 nav.querySelectorAll('a').forEach((a,i)=>{
   a.dataset.preview=captions[i];
   const show=()=>{
     previewLink=a;preview.textContent=captions[i];
     positionPreview();preview.classList.add('visible');
   };
   a.addEventListener('pointerenter',show);a.addEventListener('focus',show);
 });
 function hide(){previewLink=null;preview.classList.remove('visible')}
 addEventListener('resize',positionPreview,{passive:true});
 nav.addEventListener('scroll',positionPreview,{passive:true});
 nav.addEventListener('pointerleave',hide);nav.addEventListener('focusout',hide);
 header.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 for(const card of document.querySelectorAll('.card')){
   const button=document.createElement('button'),stub=document.createElement('div'),link=card.querySelector('a');
   button.className='tear';button.type='button';stub.className='stub';card.append(button,stub);stub.append(link);
   const label=card.querySelector('h3').textContent;
   function setTorn(torn){
     card.classList.toggle('torn',torn);
     button.textContent=torn?'Reattach ticket':'Drag to tear →';
     button.setAttribute('aria-label',torn?'Reattach '+label+' ticket':'Drag to tear '+label+' ticket; press Enter or Space to open');
     button.setAttribute('aria-pressed',String(torn));
     stub.style.transform='';
   }
   setTorn(false);
   let start=null, progress=0, wasTorn=false;
   button.addEventListener('pointerdown',e=>{
     if(e.pointerType==='mouse' && e.button!==0)return;
     start=e.clientX;progress=0;wasTorn=card.classList.contains('torn');
     button.setPointerCapture(e.pointerId);
   });
   button.addEventListener('pointermove',e=>{
     if(start===null||wasTorn)return;
     progress=Math.min(1,Math.abs(e.clientX-start)/Math.min(140,card.clientWidth*.4));
     stub.style.transform='translateY('+(progress*16)+'px) rotate('+(progress*2)+'deg)';
   });
   button.addEventListener('pointerup',()=>{
     if(start===null)return;
     start=null;
     if(wasTorn)setTorn(false);
     else if(progress>=.75)setTorn(true);
     else stub.style.transform='';
   });
   button.addEventListener('pointercancel',()=>{start=null;stub.style.transform=''});
   button.addEventListener('click',e=>{if(e.detail===0)setTorn(!card.classList.contains('torn'))});
 }
})();

// Split textured windows on hover, keyboard focus and touch without intercepting
// taps or vertical scrolling. The original content always stays above the effect.
(()=>{
 for(const host of document.querySelectorAll('.library .render')){
   host.classList.add('grain-split');
   const grain=document.createElement('div');grain.className='grain-layer';
   grain.setAttribute('aria-hidden','true');grain.innerHTML='<span></span><span></span>';
   host.prepend(grain);
   let timer;
   host.addEventListener('pointerdown',event=>{
     if(event.pointerType==='mouse')return;
     clearTimeout(timer);host.classList.add('grain-open');
   },{passive:true});
   const close=()=>{clearTimeout(timer);timer=setTimeout(()=>host.classList.remove('grain-open'),550)};
   host.addEventListener('pointerup',close,{passive:true});
   host.addEventListener('pointercancel',close,{passive:true});
 }
})();

// Local desktop pointer heat-light: one animation frame per pointer update.
// No cursor history, analytics, listeners on mobile, or input interception.
(()=>{
 const eligible=matchMedia('(hover:hover) and (pointer:fine) and (min-width:701px) and (prefers-reduced-motion:no-preference)');
 for(const host of document.querySelectorAll('.pin,.outreach,.invitation,.ending,.join-end,.thanks')){
   host.classList.add('heat-map');
   const light=document.createElement('span');light.className='heat-light';light.setAttribute('aria-hidden','true');host.append(light);
   let frame=0,x=0,y=0;
   host.addEventListener('pointermove',e=>{
     if(!eligible.matches||e.pointerType!=='mouse')return;
     x=e.clientX;y=e.clientY;
     if(frame)return;
     frame=requestAnimationFrame(()=>{frame=0;const r=host.getBoundingClientRect();light.style.setProperty('--heat-x',(x-r.left)+'px');light.style.setProperty('--heat-y',(y-r.top)+'px');host.classList.add('heat-active')});
   },{passive:true});
   const clear=()=>{cancelAnimationFrame(frame);frame=0;host.classList.remove('heat-active')};
   host.addEventListener('pointerleave',clear,{passive:true});eligible.addEventListener('change',clear);
 }
})();

(()=>{if(!matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;for(const card of document.querySelectorAll('#support .card')){card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect();card.style.setProperty('--shine-x',(e.clientX-r.left)+'px');card.style.setProperty('--shine-y',(e.clientY-r.top)+'px')},{passive:true})}})();
