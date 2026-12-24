// A single transient WebGL surface, loaded only near the archive.
(()=>{
 const historyPanel=document.querySelector('#award-art'),thanks=document.querySelector('.thanks');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!window.IntersectionObserver||navigator.connection?.saveData)return;
 const load=src=>new Promise((ok,fail)=>{
   const script=document.createElement('script');script.src=src;script.onload=ok;script.onerror=fail;document.head.append(script)
 });
 let setup,renderer,stop=()=>{},seed=20890;
 let visible=false,broken=false,unavailable=false,drawFrame=0,animationHost,glassScene,glassCamera,glassMaterial;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function ready(){
   return setup??=Promise.all([window.THREE||load('lib/three.min.js'),window.gsap||load('lib/gsap.min.js'),fetch('glass.json').then(r=>{if(!r.ok)throw new Error('Glass geometry unavailable');return r.json()})]).then(([, ,cells])=>{
     renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
     renderer.domElement.className='passage';renderer.domElement.setAttribute('aria-hidden','true');
     renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();showFallback()});
     renderer.domElement.addEventListener('webglcontextrestored',()=>{unavailable=false;arm()});
     return cells
   });
 }
 function sizeRenderer(w,h){
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(850000/(w*h))));
   renderer.setSize(w,h);
 }
 const awardImage=historyPanel.querySelector('img');
 function preparePane(){
   const T=window.THREE;
   const image=document.createElement('canvas');
   image.width=256;image.height=336;
   image.getContext('2d').drawImage(awardImage,0,0,image.width,image.height);
   const texture=new T.CanvasTexture(image);
   texture.minFilter=T.LinearFilter;
   glassMaterial=new T.ShaderMaterial({
     uniforms:{art:{value:texture},artBox:{value:new T.Vector4()},pixel:{value:new T.Vector2()}},
     vertexShader:`
       varying vec2 point;
       void main(){point=uv;gl_Position=vec4(position.xy,0.,1.);}
     `,
     fragmentShader:`
       varying vec2 point;
       uniform sampler2D art;
       uniform vec4 artBox;
       uniform vec2 pixel;
       vec3 reflectedField(vec2 uv){
         float diagonal=uv.x+uv.y*.72;
         float sweep=exp(-pow((diagonal-.73)*7.,2.));
         float ribbon=exp(-pow((diagonal-.76)*28.,2.));
         return vec3(.035,.062,.17)+vec3(.25,.37,.55)*sweep+vec3(.68,.67,.55)*ribbon;
       }
       void main(){
         // The bevel follows the rounded pane, including the corners.
         vec2 extent=1./pixel;
         float radius=18.;
         vec2 q=abs((point-.5)*extent)-extent*.5+radius;
         float distance=length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
         vec2 norm=length(max(q,0.))>.01?normalize(max(q,0.)):step(q.yx,q.xy);
         norm*=sign(point-.5);
         float bevel=1.-smoothstep(2.,25.,-distance);
         float rim=exp(-pow((-distance-2.4)/1.65,2.));
         float innerRim=exp(-pow((-distance-9.5)/4.3,2.));
         vec2 warped=point-norm*pow(bevel,1.8)*34.*pixel;
         vec2 sampleUv=(warped-artBox.xy)/artBox.zw;
         vec2 inside=step(vec2(0.),sampleUv)*step(sampleUv,vec2(1.));
         vec4 award=texture2D(art,clamp(sampleUv,0.,1.));
         award.a*=inside.x*inside.y;
         vec2 dispersion=norm*5.*bevel*pixel;
         vec3 glass=vec3(reflectedField(warped+dispersion).r,reflectedField(warped).g,reflectedField(warped-dispersion).b);
         float shine=clamp(.52+dot(norm,vec2(-.3,.38)),.18,.95);
         vec3 light=mix(glass,vec3(.73,.86,1.),clamp(rim*shine+innerRim*.30,0.,1.));
         float mask=1.-smoothstep(-.65,.65,distance);
         float tint=(.075+.72*bevel+.35*rim)*mask;
         float alpha=award.a+(1.-award.a)*tint;
         gl_FragColor=vec4((award.rgb*award.a+light*tint*(1.-award.a))/max(alpha,.001),alpha);
       }
     `,
     transparent:true,depthWrite:false
   });
   glassScene=new T.Scene();
   glassScene.add(new T.Mesh(new T.PlaneGeometry(2,2),glassMaterial));
   glassCamera=new T.Camera();
 }
 function clearPane(){
   if(drawFrame){cancelAnimationFrame(drawFrame);drawFrame=0}
   if(!historyPanel.classList.contains('webgl-pane'))return;
   historyPanel.classList.remove('webgl-pane');
   renderer.domElement.remove();
 }
 function queuePane(){
   if(drawFrame||animationHost||!visible||!renderer||broken||unavailable||reduce.matches)return;
   drawFrame=requestAnimationFrame(()=>{
     drawFrame=0;
     try{
       const bounds=historyPanel.getBoundingClientRect(),art=awardImage.getBoundingClientRect();
       const {width:w,height:h}=bounds;
       if(!w||!h||!art.width||!art.height||!awardImage.naturalWidth)return;
       if(!glassScene)preparePane();
       stop();
       sizeRenderer(w,h);
       glassMaterial.uniforms.artBox.value.set((art.left-bounds.left)/w,(bounds.bottom-art.bottom)/h,art.width/w,art.height/h);
       glassMaterial.uniforms.pixel.value.set(1/w,1/h);
       const canvas=renderer.domElement;
       canvas.style.opacity='1';historyPanel.prepend(canvas);
       historyPanel.classList.add('webgl-pane');
       renderer.render(glassScene,glassCamera);
     }catch{showFallback()}
   });
 }
 function showFallback(){
   unavailable=true;clearPane();stop();
   pane.hidden=true;replay.hidden=true;
 }
 function play(host,cells,u=0,vImpact=0){
   clearPane();stop();
   const T=window.THREE,glass=host===historyPanel,w=host.clientWidth,h=glass?host.clientHeight:Math.min(host.clientHeight,innerHeight*.63,540);
   if(!w||!h)return;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,w/h,.01,15);
   camera.position.z=1/Math.tan(25*Math.PI/180);
   const a=w/h,canvas=renderer.domElement;
   sizeRenderer(w,h);host.prepend(canvas);
   animationHost=host;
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
     renderer.renderLists.dispose();animationHost=null;stop=()=>{};
     queuePane();
   }
   stop=clear
 }
 const replay=document.querySelector('#shatter');
 const pane=document.createElement('button');
 pane.type='button';pane.className='pane';pane.innerHTML='<span>Break the glass</span>';pane.hidden=true;
 historyPanel.append(pane);
 replay.textContent='Reset glass';
 function arm(){
   stop();broken=false;
   const inactive=reduce.matches||unavailable||!renderer;
   pane.hidden=inactive;replay.hidden=true;
   queuePane();
 }
 replay.onclick=()=>{arm();pane.focus({preventScroll:true})};
 pane.onclick=e=>{
   if(broken||unavailable||reduce.matches)return;
   const r=pane.getBoundingClientRect(),coord=n=>Math.max(-.94,Math.min(.94,n));
   const x=e.detail?coord(2*(e.clientX-r.left)/r.width-1):0;
   const y=e.detail?coord(1-2*(e.clientY-r.top)/r.height):0;
   broken=true;clearPane();
   pane.hidden=true;replay.hidden=false;
   if(!e.detail)replay.focus({preventScroll:true});
   ready().then(cells=>{if(!reduce.matches&&broken&&visible&&!unavailable)play(historyPanel,cells,x,y)}).catch(showFallback);
 };
 const warm=new IntersectionObserver(entries=>{
   if(!reduce.matches&&entries.some(e=>e.isIntersecting)){
     warm.disconnect();ready().then(arm).catch(showFallback);
   }
 },{rootMargin:'500px'});
 const trigger=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(!e.isIntersecting||reduce.matches||unavailable)continue;
     trigger.unobserve(e.target);
     ready().then(cells=>{
       const y=e.target.getBoundingClientRect().top;
       if(!reduce.matches&&!unavailable&&y+e.target.clientHeight>0&&y<innerHeight)play(e.target,cells)
     }).catch(showFallback);
   }
 },{rootMargin:'0px 0px -35% 0px'});
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   if(visible)queuePane();
   else{
     clearPane();
     if(animationHost===historyPanel)stop();
   }
 }).observe(historyPanel);
 new ResizeObserver(queuePane).observe(historyPanel);
 awardImage.addEventListener('load',queuePane);
 warm.observe(historyPanel);warm.observe(thanks);trigger.observe(thanks);
 reduce.addEventListener('change',()=>{
   clearPane();stop();arm();
   if(!reduce.matches&&!renderer&&!unavailable)warm.observe(historyPanel);
 });
 addEventListener('pagehide',()=>{clearPane();stop()});
})();
