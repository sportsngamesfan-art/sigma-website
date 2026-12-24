(async()=>{
 const canvas=document.querySelector('#earth'),ctx=canvas.getContext('2d'),label=document.querySelector('#city-label');
 const stops=[...document.querySelectorAll('[data-point]')],points=stops.map(el=>el.dataset.point.split(',').map(Number));
 const map=await fetch('lib/world.json').then(r=>r.json());
 const land=topojson.feature(map,map.objects.land),borders=topojson.mesh(map,map.objects.countries,(a,b)=>a!==b);
 const grid=d3.geoGraticule10(), projection=d3.geoOrthographic().clipAngle(90).precision(.55),path=d3.geoPath(projection,ctx);
 let globe=null;
 let previous="",size=0,focus=-1,frame=0,view=[72,19,1],drag,offset=[0,0],at=[];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function paint(){
  const [lon,lat,k]=view,c=size/2;
  ctx.clearRect(0,0,size,size);ctx.save();ctx.beginPath();ctx.arc(c,c,c-2,0,2*Math.PI);ctx.clip();
  projection.translate([c,c]).rotate([-lon,-lat]).scale((c-2)*k);
  ctx.fillStyle='#102943';ctx.fillRect(0,0,size,size);
  function shape(s,color,fill=false){ctx.beginPath();path(s);if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.stroke()}}
  shape(grid,'#32516a');shape(land,'#8bc1de',true);shape(borders,'#497998');
  const shade=ctx.createRadialGradient(.76*c,.6*c,.24*c,c,c,c);
  shade.addColorStop(0,'#ffffff16');shade.addColorStop(.78,'#03122928');shade.addColorStop(1,'#000b2999');ctx.fillStyle=shade;ctx.fillRect(0,0,size,size);
  if(points[focus]&&d3.geoDistance([lon,lat],points[focus])<=Math.PI/2){const [x,y]=projection(points[focus]);ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fillStyle='#ff1824';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()}
  ctx.restore();
 }
 function update(){
   frame=0;
   const y=scrollY+innerHeight*(innerWidth<=700?.71:.5);
   let i=0;while(i+1<at.length&&y>=(at[i]+at[i+1])/2)i++;
   if(focus!==i){focus=i;offset=[0,0];label.textContent=stops[i].querySelector('h1,h2').textContent.replace(/\.$/,'');stops.forEach((s,j)=>s.classList.toggle('current',j===i));if(globe)globe.pointsData(points[i]?[{lat:points[i][1],lng:points[i][0]}]:[]);aimGlobe()}
   const goal=points[i],dif=(goal[0]+offset[0]-view[0]+540)%360-180;
   const target=[view[0]+dif,Math.max(-80,Math.min(80,goal[1]+offset[1])),Math.max(1,goal[2]-Math.abs(dif)*.07)];
   let moving=false;
   view=view.map((v,j)=>{let d=target[j]-v;if(reduce.matches||drag||Math.abs(d)<.004)return target[j];moving=true;return v+d*.14});
   const key=[focus,...view].join(":");if(key!==previous&&!globe){paint();previous=key}if(moving)queue()
 }
 function aimGlobe(){
   if(!globe||!points[focus])return;
   const [lng,lat,zoom]=points[focus];
   globe.pointOfView({lat,lng,altitude:2.35/zoom},reduce.matches?0:780);
 }
 const warm=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return;
   if(matchMedia('(max-width:700px), (pointer:coarse)').matches){warm.disconnect();return;}
   warm.disconnect();
   const script=document.createElement('script');
   script.src='lib/globe.gl.min.js';
   script.onload=()=>{
     const host=document.createElement('div');host.id='globe-webgl';
     host.setAttribute('aria-hidden','true');
     canvas.after(host);
     try{
       const countries=topojson.feature(map,map.objects.countries).features;
       const colors=['#9cd9e8','#b9d9a1','#83c6df','#a9c5e4','#7ab6cb'];
       globe=new Globe(host,{animateIn:false,rendererConfig:{alpha:true,antialias:true,powerPreference:'low-power'}})
         .backgroundColor('#00000000').atmosphereColor('#82bfff')
         .polygonsData(countries).polygonCapColor(d=>colors[Number(d.id||0)%colors.length])
         .polygonSideColor(()=> '#183e58').polygonStrokeColor(()=> '#183455').polygonAltitude(.011)
         .pointsData(points[focus]?[{lat:points[focus][1],lng:points[focus][0]}]:[]).pointColor(()=> '#ff1824').pointRadius(.20);
       globe.globeMaterial().color.set('#255788');
       globe.controls().enableZoom=false;
       globe.controls().enablePan=false;
       globe.renderer().setPixelRatio(Math.min(devicePixelRatio,1.5));
       function resize(){globe.width(host.clientWidth).height(host.clientHeight)}
       canvas.hidden=true;resize();new ResizeObserver(resize).observe(host);aimGlobe();
       new IntersectionObserver(([e])=>e.isIntersecting?globe.resumeAnimation():globe.pauseAnimation()).observe(host);
     }catch{globe?.pauseAnimation();globe=null;host.remove();canvas.hidden=false;measure()}
   };
   document.head.append(script);
 },{rootMargin:'180px'});
 warm.observe(canvas);
 function queue(){if(!frame)frame=requestAnimationFrame(update)}
 function measure(){
  previous="";const w=canvas.clientWidth; if(w>0){size=Math.min(1080,Math.round(w*devicePixelRatio));canvas.height=canvas.width=size;projection.clipExtent([[0,0],[size,size]]);}
  at=stops.map(s=>s.getBoundingClientRect().top+scrollY+s.offsetHeight/2);queue()
 }
 canvas.onpointerdown=e=>{if(e.pointerType==='touch')return;drag=[e.clientX,e.clientY,...offset];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;offset=[drag[2]-(e.clientX-drag[0])*.25/view[2],drag[3]+(e.clientY-drag[1])*.25/view[2]];queue()};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.ondblclick=()=>{offset=[0,0];queue()};
 addEventListener('scroll',()=>{if(scrollY<at.at(-1)+innerHeight)queue()},{passive:true});
 new ResizeObserver(measure).observe(document.querySelector('#travel'));addEventListener('resize',measure);measure()
})();
