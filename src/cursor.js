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
 toggle.className='menu-toggle';toggle.setAttribute('aria-controls',nav.id);
 header.insertBefore(toggle,nav);
 function open(value){
   toggle.textContent=value?'Close  ×':'Menu  ☰';
   toggle.setAttribute('aria-expanded',String(value));
   header.classList.toggle('expanded',value);
 }
 open(false);
 toggle.onclick=()=>open(toggle.getAttribute('aria-expanded')!=='true');
 document.addEventListener('pointerdown',e=>{if(header.classList.contains('expanded')&&!header.contains(e.target))open(false)});
 header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))open(false)});
 header.addEventListener('keydown',e=>{if(e.key==='Escape'){open(false);toggle.focus()}});
 nav.addEventListener('click',()=>open(false));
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
 wrap.className='shuffle';wrap.style.setProperty('--shuffle-ink',getComputedStyle(heading).color);ink.setAttribute('aria-hidden','true');
 piece.replaceWith(wrap);wrap.append(piece,ink);
 const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   observer.disconnect();
   if(motion.matches)return;
   const start=performance.now();
   function print(){
     const step=Math.floor((performance.now()-start)/36);
     if(step>=word.length+3||motion.matches){wrap.replaceWith(piece);return}
     ink.textContent=Array.from(word,(c,i)=>i<step-2?c:word[(i+step+2)%word.length]).join('');
     setTimeout(print,36);
   }
   wrap.classList.add('printing');print();
 },{threshold:.75});
 observer.observe(wrap);
})();

// A pair of workshop doors opens once, without locking the scroll position.
(()=>{
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches || !window.IntersectionObserver || !Element.prototype.animate)return;
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting)continue;
     const host=entry.target;
     observer.unobserve(host);
     if(motion.matches||host.matches(':focus-within')||entry.boundingClientRect.top<0)continue;
     const gate=document.createElement('div');
     gate.className='workshop';gate.setAttribute('aria-hidden','true');
     gate.innerHTML='<div>Σ</div><div>20890</div>';
     host.append(gate);
     const timing={duration:1200,easing:'cubic-bezier(.42,0,.2,1)',fill:'forwards'};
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
     pass.onfinish=clear;
     host.addEventListener('focusin',clear);
     motion.addEventListener('change',clear);
   }
 },{rootMargin:'0px 0px 35px 0px'});
 document.querySelectorAll('#our-story,#journal .cover').forEach(el=>observer.observe(el));
})();

(()=>{
 const header=document.querySelector('header'),nav=header.querySelector('nav');
 const captions=['Meet 20890 and follow the ball','Rotate seven individual assemblies','Meet our eight students','Explore the globe, journal and awards','Compare four sponsorship options','Find your first robotics program'];
 const preview=document.createElement('div');preview.className='nav-preview';preview.setAttribute('aria-hidden','true');header.append(preview);
 nav.querySelectorAll('a').forEach((a,i)=>{
   a.dataset.preview=captions[i];
   const show=()=>{preview.textContent=captions[i];preview.classList.add('visible')};
   a.addEventListener('pointerenter',show);a.addEventListener('focus',show);
 });
 function hide(){preview.classList.remove('visible')}
 nav.addEventListener('pointerleave',hide);nav.addEventListener('focusout',hide);
 header.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 for(const card of document.querySelectorAll('.card')){
   const button=document.createElement('button'),stub=document.createElement('div'),link=card.querySelector('a');
   button.className='tear';button.type='button';stub.className='stub';card.append(button,stub);stub.append(link);
   const label=card.querySelector('h3').textContent;
   function toggle(){
     const torn=card.classList.toggle('torn');
     button.textContent=torn?'Reattach ticket ↶':'Tear here →';
     button.setAttribute('aria-label',button.textContent+' '+label);
     button.setAttribute('aria-pressed',String(torn));stub.style.transform='';
   }
   button.textContent='Tear here →';button.setAttribute('aria-label','Tear here '+label);button.setAttribute('aria-pressed','false');
   let start,dx=0;
   button.onpointerdown=e=>{start=e.clientX;dx=0;button.setPointerCapture(e.pointerId)};
   button.onpointermove=e=>{
     if(start==null||card.classList.contains('torn'))return;
     dx=Math.max(0,Math.min(1,(e.clientX-start)/(card.clientWidth*.48)));
     stub.style.transform='translateY('+dx*18+'px) rotate('+dx*4+'deg)';
   };
   button.onpointercancel=()=>{start=null;stub.style.transform=''};
   button.onpointerup=()=>{start=null;stub.style.transform=''};
   button.onclick=toggle;
 }
})();

(()=>{
 const header=document.querySelector('header'),nav=header.querySelector('nav');
 const button=document.createElement('button');
 button.className='preview-toggle';button.textContent='⌄';
 button.setAttribute('aria-label','Preview all pages');button.setAttribute('aria-expanded','false');
 const list=document.createElement('div');list.className='preview-list';list.id='page-preview';list.hidden=true;
 button.setAttribute('aria-controls',list.id);
 for(const a of nav.querySelectorAll('a')){
   const item=document.createElement('a'),sub=document.createElement('span');
   item.href=a.href;item.textContent=a.textContent+' ↗';sub.textContent=a.dataset.preview;item.append(sub);list.append(item);
 }
 header.append(button,list);
 function open(value){button.setAttribute('aria-expanded',String(value));list.hidden=!value}
 button.onclick=()=>open(list.hidden);
 header.addEventListener('keydown',e=>{if(e.key==='Escape'&&!list.hidden){open(false);button.focus()}});
 header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))open(false)});
 document.addEventListener('pointerdown',e=>{if(!list.contains(e.target)&&!button.contains(e.target))open(false)});
})();

// Animate one continuous textured window on hover, keyboard focus and touch without intercepting
// taps or vertical scrolling. The original content always stays above the effect.
(()=>{
 for(const host of document.querySelectorAll('.library .render,.continue-path,#our-story')){
   host.classList.add('grain-split');
   const grain=document.createElement('div');grain.className='grain-layer';
   grain.setAttribute('aria-hidden','true');grain.innerHTML='<span></span>';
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
 for(const host of document.querySelectorAll('.pin,.team-feature,.continue-path,.outreach,.invitation,.ending,.join-end,.thanks')){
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

// Keep the top of the page softly frosted, without covering navigation or taps.
(()=>{
 const root=document.documentElement, edge=document.createElement('div');
 edge.className='page-edge';edge.setAttribute('aria-hidden','true');document.body.append(edge);
 const tour=document.querySelector('#tour');
 let frame=0;
 function update(){frame=0;root.classList.toggle('has-scrolled',scrollY>12);
   root.classList.toggle('past-tour',!!tour&&tour.getBoundingClientRect().bottom<72);}
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});update();
})();

// A moving editorial journal: scroll-linked gears, a tactile spin control
// and gentle, non-blocking entrance motion for the real story links.
(()=>{
 const journal=document.querySelector('#journal');
 if(!journal)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches)return;
 const cover=journal.querySelector('.cover'),svg=cover.querySelector('svg');
 const gears=[...svg.querySelectorAll(':scope > g')];
 const rotors=gears.map(gear=>{
   const rotor=document.createElementNS('http://www.w3.org/2000/svg','g');
   rotor.append(...gear.childNodes);gear.append(rotor);return rotor;
 });
 const spin=document.createElement('button');
 spin.type='button';spin.className='journal-gears';spin.setAttribute('aria-label','Spin the journal gears');svg.replaceWith(spin);spin.append(svg);
 let extra=0,aim=0,frame=0,visible=false;
 function queue(){if(!frame)frame=requestAnimationFrame(paint)}
 function paint(){
   frame=0;
   if(motion.matches)return;
   const rect=cover.getBoundingClientRect();
   const progress=Math.max(0,Math.min(1,(innerHeight-rect.top)/(innerHeight+rect.height)));
   extra+=(aim-extra)*.09;
   const angle=progress*170+extra;
   rotors[0].setAttribute('transform','rotate('+angle+')');
   rotors[1].setAttribute('transform','rotate('+(-angle*1.5)+')');
   if(Math.abs(aim-extra)>.12&&visible)queue();
 }
 spin.onclick=()=>{aim+=180;queue()};
 addEventListener('scroll',()=>{if(visible)queue()},{passive:true});
 addEventListener('resize',()=>{if(visible)queue()},{passive:true});
 if(window.IntersectionObserver){
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)queue()},{rootMargin:'120px'}).observe(cover);
   const observer=new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(!entry.isIntersecting)continue;
       observer.unobserve(entry.target);
       if(!motion.matches&&!entry.target.matches(':focus-within'))entry.target.animate([
         {opacity:.55,transform:'translateY(16px)'},{opacity:1,transform:'none'}
       ],{duration:520,easing:'cubic-bezier(.2,.75,.25,1)'});
     }
   },{threshold:.1});
   journal.querySelectorAll('.feature-note,.story').forEach(el=>observer.observe(el));
 }else{visible=true;queue()}
 motion.addEventListener('change',()=>{if(motion.matches){cancelAnimationFrame(frame);frame=0;rotors.forEach(el=>el.removeAttribute('transform'));spin.disabled=true}else{spin.disabled=false;queue()}});
})();

// End each page with one useful next step and a consistent, page-wide route map.
(()=>{
 const nextByPage={
  'index.html':['guide.html','Explore the mechanisms'],
  'guide.html':['team.html','Meet the team'],
  'team.html':['season.html','Follow the journey'],
  'season.html':['join.html','Explore FIRST'],
  'sponsor.html':['join.html','Explore FIRST'],
  'join.html':['index.html','Meet the robot'],
  'inspect.html':['guide.html','Explore the mechanisms']
 };
 const page=location.pathname.split('/').pop()||'index.html';
 let footer=document.querySelector('footer');
 if(!footer){footer=document.createElement('footer');document.querySelector('main').after(footer)}
 footer.setAttribute('aria-label','SIGMA site footer');
 const next=nextByPage[page]||nextByPage['index.html'];
 const feature=document.createElement('div');feature.className='footer-next';
 const label=document.createElement('small');label.textContent='Continue exploring';
 const link=document.createElement('a');link.href=next[0];link.textContent=next[1]+' ↗';
 feature.append(label,link);footer.prepend(feature);
 const map=document.createElement('nav');map.className='footer-map';map.setAttribute('aria-label','Footer links');
 if(footer.children.length>1){
  [...footer.children].filter(el=>el!==feature).forEach(el=>map.append(el));
 }else{
  const brand=document.createElement('img');brand.src='sigma-logo.webp';brand.alt='SIGMA 20890';brand.width=92;
  map.append(brand);
  for(const [href,text] of [['index.html','Home'],['guide.html','Mechanisms'],['team.html','Team'],['season.html','Journey'],['sponsor.html','Sponsor'],['join.html','Explore FIRST'],['mailto:ftc20890@gmail.com','Email SIGMA'],['https://www.instagram.com/ftc.sigma20890/','Instagram ↗'],['https://www.youtube.com/@ftcsigma20890','YouTube ↗']]){
   const item=document.createElement('a');item.href=href;item.textContent=text;map.append(item);
  }
 }
 footer.append(map);
})();
