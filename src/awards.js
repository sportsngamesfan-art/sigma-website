(()=>{
 const $=id=>document.getElementById(id),rows=[...document.querySelectorAll('.records tbody tr')],stage=$('awards'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const years=[...document.querySelectorAll('.records thead th')].slice(1);
 const [back,,next]=stage.querySelectorAll('button');
 let current=-1,frame=0;
 function show(index){
   if(index===current)return;
   current=index;
   const row=rows[index],values=[...row.cells].slice(1).map(td=>+td.dataset.n);
   const total=values.reduce((a,b)=>a+b),text='0'+(index+1)+' / 0'+rows.length+'  ·  '+total+' award'+(total===1?'':'s');
   const counter=$('counter');counter.setAttribute('role','status');counter.setAttribute('aria-live','polite');counter.setAttribute('aria-label',text);
   counter.replaceChildren(...Array.from(text,char=>{
     if(!/\d/.test(char))return document.createTextNode(char);
     const window=document.createElement('span'),strip=document.createElement('span');
     window.className='odo';window.setAttribute('aria-hidden','true');strip.className='odo-strip';
     strip.style.setProperty('--roll','-'+char+'em');strip.innerHTML=Array.from({length:10},(_,n)=>'<span>'+n+'</span>').join('');
     window.append(strip);return window;
   }));
   $('award-name').textContent=row.cells[0].textContent;
   $('bars').replaceChildren(...values.map((value,i)=>{
     const col=document.createElement('div');
     col.innerHTML='<b>'+value+'</b><span style="height:'+(value*33+3)+'%"></span>'+years[i].textContent;
     return col
   }));
   back.disabled=!index;next.disabled=index===rows.length-1;
   if(!motion.matches)$('award-name').animate([{opacity:.4,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:320});
 }
 const clamp=i=>Math.max(0,Math.min(rows.length-1,i));
 function sync(){
   frame=0;
   const r=stage.getBoundingClientRect(),space=r.height-stage.firstElementChild.offsetHeight;
   if(space>0)show(clamp(Math.round((innerHeight*.1-r.top)/space*(rows.length-1))));
 }
 function go(n){
   const i=clamp(current+n),r=stage.getBoundingClientRect();
   scrollTo({top:scrollY+r.top-innerHeight*.1+(r.height-stage.firstElementChild.offsetHeight)*i/(rows.length-1),behavior:motion.matches?'instant':'smooth'});
 }
 back.onclick=()=>go(-1);next.onclick=()=>go(1);
 function queue(){if(!frame)frame=requestAnimationFrame(sync)}
 show(0);sync();addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
 const thanks=document.querySelector('.thanks');
 const pool=document.createElement('div');pool.className='pool';pool.setAttribute('aria-hidden','true');
 pool.innerHTML='<span>Σ</span>';thanks.prepend(pool);
 thanks.onpointermove=e=>{
   if(motion.matches)return;
   const rect=thanks.getBoundingClientRect();
   pool.style.transform='translate3d('+(e.clientX-rect.left)+'px,'+(e.clientY-rect.top)+'px,0)';
   pool.style.opacity=1;
 };
 thanks.onpointerleave=thanks.onpointercancel=()=>pool.style.opacity=0;
})();
