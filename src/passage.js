// A single transient WebGL surface, loaded only near the archive.
(()=>{
 const historyPanel=document.querySelector('#award-art'),thanks=document.querySelector('.thanks');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(reduce.matches||!window.IntersectionObserver||navigator.connection?.saveData)return;
 const load=src=>new Promise((ok,fail)=>{
   const script=document.createElement('script');script.src=src;script.onload=ok;script.onerror=fail;document.head.append(script)
 });
 let setup,renderer,stop=()=>{},seed=20890;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function ready(){
   return setup??=Promise.all([load('lib/three.min.js'),load('lib/gsap.min.js'),fetch('glass.json').then(r=>r.json())]).then(([, ,cells])=>{
     renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
     renderer.domElement.className='passage';renderer.domElement.setAttribute('aria-hidden','true');
     return cells
   });
 }
 function play(host,cells,u=0,vImpact=0){
   stop();
   const T=window.THREE,glass=host===historyPanel,w=host.clientWidth,h=glass?host.clientHeight:Math.min(host.clientHeight,innerHeight*.63,540);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,w/h,.01,15);
   camera.position.z=1/Math.tan(25*Math.PI/180);
   const a=w/h,canvas=renderer.domElement;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(850000/(w*h))));
   renderer.setSize(w,h);host.prepend(canvas);
   const changes=[],p={t:0};
   if(glass){
     const rim=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.61});
     const light=new T.DirectionalLight(0xffffff,1.1);light.position.set(-1,2,4);
     scene.add(light,new T.AmbientLight(0xffffff,.62));
     // Shift the fracture centre while keeping all shared edges coincident.
     for(const [verts,indices] of cells){
       const v=verts.map((n,i)=>i%3===0?n+u*(1-Math.abs(n)):i%3===1?n+.5*vImpact*(1-Math.abs(2*n)):n);
       const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(indices);
       g.scale(a,2,1);g.computeVertexNormals();g.computeBoundingBox();
       const origin=g.boundingBox.getCenter(new T.Vector3());g.center();
       const piece=new T.Mesh(g,new T.MeshPhongMaterial({color:random()<.5?0x9edaff:0xd3f5ff,shininess:110,specular:0xffffff,depthWrite:false,transparent:true,opacity:.24,side:T.DoubleSide}));
       piece.add(new T.LineSegments(new T.EdgesGeometry(g),rim));scene.add(piece);
       const x=origin.x,y=origin.y,dx=x-u*a,dy=y-vImpact,d=Math.hypot(dx,dy)||.001;
       const delay=.085*Math.min(d,3),speed=(.45+random()*1.5)/(1+d*.65);
       const dz=random()*1.2-.2,rx=random()*8-4,ry=random()*9-4;
       changes.push(t=>{
         const q=Math.max(0,t-delay-.06);
         piece.visible=t>=delay*.45;
         piece.position.set(x+dx/d*speed*q,y+(dy/d*speed+.4)*q-5.7*q*q,dz*q);
         piece.rotation.set(rx*q,ry*q,q*dx);
         piece.material.opacity=.18+.32*Math.pow(Math.abs(Math.sin(ry*q*2.5)),8);
       });
     }
   }else{
     // A granular wave breaks across the top edge of the closing card.
     const count=w<600?2800:6400,pos=new Float32Array(count*3),rgb=new Float32Array(count*3),grains=[];
     for(let i=0;i<count;i++){
       const x=(random()*2-1)*a,y=.8+.12*Math.cos(x*4)+random()*.28;
       grains.push([x,y,random()*.28,random()*.9-.45,random()*1.3,random()*.85]);
       new T.Color([0xd78829,0xffce63,0xffefbf,0xb96c20][i%4]).toArray(rgb,i*3);
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));
     const grainsMesh=new T.Points(g,new T.PointsMaterial({size:.013,vertexColors:true,transparent:true,depthWrite:false}));
     grainsMesh.frustumCulled=false;scene.add(grainsMesh);
     changes.push(t=>{
       for(let i=0;i<count;i++){
         const [x,y,delay,wind,lift,z]=grains[i],q=Math.max(0,t-delay);
         pos[3*i]=x+(wind+.52*Math.sin(x*3))*q;pos[3*i+1]=y+lift*q-4*q*q;pos[3*i+2]=z*q;
       }
       g.attributes.position.needsUpdate=true;
     })
   }
   function draw(){
     changes.forEach(fn=>fn(p.t));
     canvas.style.opacity=String(Math.min(1,p.t*14,Math.max(0,(1-p.t)*2)));
     renderer.render(scene,camera);
   }
   const tween=gsap.to(p,{t:1,duration:glass?1.38:2.05,ease:glass?'none':'sine.in',onUpdate:draw,onComplete:clear});
   function clear(){
     tween.kill();canvas.remove();
     scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
     renderer.renderLists.dispose();stop=()=>{};
   }
   stop=clear
 }
 const replay=document.querySelector('#shatter');
 const pane=document.createElement('button');
 pane.className='pane';pane.innerHTML='<span>Tap to break the glass</span>';pane.hidden=true;
 historyPanel.append(pane);
 replay.textContent='Reset glass ↻';
 function arm(){
   stop();pane.hidden=reduce.matches;replay.hidden=true;
 }
 replay.onclick=()=>{arm();pane.focus({preventScroll:true})};
 pane.onclick=e=>{
   const r=pane.getBoundingClientRect(),coord=n=>Math.max(-.94,Math.min(.94,n));
   const x=e.detail?coord(2*(e.clientX-r.left)/r.width-1):0;
   const y=e.detail?coord(1-2*(e.clientY-r.top)/r.height):0;
   pane.hidden=true;replay.hidden=false;
   if(!e.detail)replay.focus({preventScroll:true});
   ready().then(cells=>{if(!reduce.matches&&pane.hidden)play(historyPanel,cells,x,y)}).catch(()=>{replay.hidden=true});
 };
 const warm=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){warm.disconnect();ready().then(arm).catch(()=>{})}
 },{rootMargin:'750px'});
 const trigger=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(!e.isIntersecting)continue;
     trigger.unobserve(e.target);
     if(reduce.matches)continue;
     ready().then(cells=>{
       const y=e.target.getBoundingClientRect().top;
       if(!reduce.matches&&y+e.target.clientHeight>0&&y<innerHeight)play(e.target,cells)
     }).catch(()=>stop());
   }
 },{rootMargin:'0px 0px -35% 0px'});
 warm.observe(historyPanel);warm.observe(thanks);trigger.observe(thanks);
 reduce.addEventListener('change',()=>{stop();pane.hidden=true;replay.hidden=true});addEventListener('pagehide',()=>stop());
})();
