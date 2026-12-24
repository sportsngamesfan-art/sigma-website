(async()=>{
 const canvas=document.querySelector('#earth'),ctx=canvas.getContext('2d'),label=document.querySelector('#city-label');
 const stops=[...document.querySelectorAll('[data-point]')],points=stops.map(el=>el.dataset.point.split(',').map(Number));
 const progress=document.createElement('span');progress.className='journey-progress';progress.setAttribute('aria-live','polite');progress.setAttribute('aria-label','Journey progress');document.querySelector('.planet').append(progress);
 const map=await fetch('lib/world.json').then(r=>r.json());
 const land=topojson.feature(map,map.objects.land),borders=topojson.mesh(map,map.objects.countries,(a,b)=>a!==b);
 const grid=d3.geoGraticule10(), projection=d3.geoOrthographic().clipAngle(90).precision(.55),path=d3.geoPath(projection,ctx);
 let previous="",size=0,focus=-1,frame=0,view=[72,19,1],drag,offset=[0,0],at=[],lastFrame=0,visible=false;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function paint(){
  const [lon,lat,k]=view,c=size/2;
  ctx.clearRect(0,0,size,size);ctx.save();ctx.beginPath();ctx.arc(c,c,c-2,0,2*Math.PI);ctx.clip();
  projection.translate([c,c]).rotate([-lon,-lat]).scale((c-2)*k);
  ctx.fillStyle='#102943';ctx.fillRect(0,0,size,size);
  function shape(s,color,fill=false){ctx.beginPath();path(s);if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.stroke()}}
  shape(grid,'#32516a');shape(land,'#8bc1de',true);shape(borders,'#497998');
  if(focus>0){ctx.setLineDash([5,5]);shape({type:'LineString',coordinates:[points[focus-1],points[focus]]},'#fff');ctx.setLineDash([])}
  const shade=ctx.createRadialGradient(.76*c,.6*c,.24*c,c,c,c);
  shade.addColorStop(0,'#ffffff16');shade.addColorStop(.78,'#03122928');shade.addColorStop(1,'#000b2999');ctx.fillStyle=shade;ctx.fillRect(0,0,size,size);
  points.forEach((p,i)=>{if(i>focus||d3.geoDistance([lon,lat],p)>Math.PI/2)return;const [x,y]=projection(p);ctx.beginPath();ctx.arc(x,y,i===focus?7:3,0,Math.PI*2);ctx.fillStyle=i===focus?'#ffec83':'#fff';ctx.fill();ctx.strokeStyle='#061831';ctx.lineWidth=2;ctx.stroke()});
  ctx.restore();
 }
 function update(now){
   frame=0;
   if(!visible || document.hidden)return;
   const blend=1-Math.exp(-Math.min(48,now-lastFrame)*.009);
   lastFrame=now;
   const y=scrollY+innerHeight*(innerWidth<=700?.71:.5);
   let i=0;while(i+1<at.length&&y>=(at[i]+at[i+1])/2)i++;
   if(focus!==i){focus=i;offset=[0,0];label.textContent=stops[i].querySelector('h1,h2').textContent.slice(0,-1);progress.textContent=String(i+1).padStart(2,'0')+' / '+String(stops.length).padStart(2,'0');stops.forEach((s,j)=>s.classList.toggle('current',j===i))}
   const goal=points[i],dif=(goal[0]+offset[0]-view[0]+540)%360-180;
   const target=[view[0]+dif,Math.max(-80,Math.min(80,goal[1]+offset[1])),Math.max(1,goal[2]-Math.abs(dif)*.07)];
   let moving=false;
   view=view.map((v,j)=>{let d=target[j]-v;if(reduce.matches||drag||Math.abs(d)<.004)return target[j];moving=true;return v+d*blend});
   const key=[focus,...view].join(":");if(key!==previous){paint();previous=key}if(moving)queue()
 }
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 function measure(){
  previous="";const w=canvas.clientWidth;size=Math.min(1080,Math.round(w*devicePixelRatio));canvas.height=canvas.width=size;projection.clipExtent([[0,0],[size,size]]);
  at=stops.map(s=>s.getBoundingClientRect().top+scrollY+s.offsetHeight/2);queue()
 }
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Competition globe. Use arrow keys to rotate and Home to reset.');
 canvas.onpointerdown=e=>{
   if(!e.isPrimary)return;
   drag=[e.clientX,e.clientY,...offset,e.pointerId];
   canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
   if(!drag||e.pointerId!==drag[4])return;
   offset=[drag[2]-(e.clientX-drag[0])*.25/view[2],drag[3]+(e.clientY-drag[1])*.25/view[2]];
   queue();
 };
 canvas.onlostpointercapture=()=>{drag=null;queue()};
 canvas.ondblclick=()=>{offset=[0,0];queue()};
 canvas.onkeydown=e=>{
   const steps={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,8],ArrowDown:[0,-8]};
   const step=steps[e.key];
   if(!step&&e.key!=='Home')return;
   e.preventDefault();
   offset=step?[offset[0]+step[0],offset[1]+step[1]]:[0,0];
   queue();
 };
 addEventListener('scroll',()=>{if(scrollY<at.at(-1)+innerHeight)queue()},{passive:true});
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)queue()}).observe(canvas);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()});
 new ResizeObserver(measure).observe(document.querySelector('#travel'));addEventListener('resize',measure);measure()
})();
