(() => {
  const canvas = document.querySelector('.stage canvas');
  const diagram = document.querySelector('#diagram');
  const context = diagram.getContext('2d');
  const diagramHome=diagram.parentElement;
  diagram.width=366; diagram.height=226;
  const articles = [...document.querySelectorAll('#tour article')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const control = id => document.getElementById(id);
  const tour = document.querySelector('#tour');
  const pin = tour.querySelector('.pin');
  const inspection = document.body.classList.contains('inspector');
  const compact = matchMedia('(max-width:700px), (max-aspect-ratio:9/8)');
  const canAnimate = !reduced && !!window.gsap;
  const chapters=[];
  if(!inspection){
    const rail=document.createElement('div');
    rail.className='mobile-chapters';
    articles.forEach((article,index)=>{
      const chapter=document.createElement('section');
      if(index===0){
        const intro=pin.querySelector('.welcome-copy');
        chapter.append(...[...intro.children].slice(0,3).map(el=>el.cloneNode(true)));
        const start=document.createElement('a');
        start.href='#mobile-chapter-1';start.className='cta';start.textContent='Follow the ball ↓';
        chapter.append(start);
      }else{
        const heading=document.createElement('h2');
        heading.textContent=article.querySelector('h3').textContent;
        chapter.append(article.querySelector('small').cloneNode(true),heading,article.querySelector('p').cloneNode(true));
        const notes=article.querySelector('details');
        if(notes)chapter.append(notes.cloneNode(true));
      }
      chapter.id='mobile-chapter-'+index;
      rail.append(chapter);chapters.push(chapter);
    });
    tour.append(rail);tour.classList.add('mobile-story');
  }
  const reveal={intake:0,turret:0,yaw:0,push:0};
  let introTween=null,cycleTime=0,overviewPaused=false,manualUntil=0;
  const skip=control('skip-assembly');
  function finishReveal(){
    introTween?.kill();
    introTween=null;
    reveal.intake=0;
    reveal.turret=0;
    delete pin.dataset.assemblyStep;
    reveal.yaw=0;reveal.push=0;
    wake();pin.dataset.reveal='complete';
    updateMotionControl();
  }
  function updateMotionControl(){
    skip.hidden=inspection||!canAnimate||active!==0||pin.classList.contains('fallback');
    skip.textContent=overviewPaused?'Resume motion':'Pause motion';
  }
  skip.onclick=()=>{
    overviewPaused=!overviewPaused;
    if(overviewPaused&&introTween){introTween.kill();introTween=null}
    updateMotionControl();wake();
  };
  let loadPollen=()=>{};
  let active = -1, time = 0, paused = reduced;
  let yaw = .48, pitch = .35, zoom = 1, render = () => {};
  let inspecting = false;
  const durations=[14,6,6,2.8,6,5];

  const direction=control('direction');
  function setPaused(value){
    paused=value;
    control('play').textContent=paused?'Play':'Pause';
  }
  const picker=control('assembly');
  let isolated=0;
  const assemblyNotes=[
    'Drag to orbit. Select an assembly for a closer look. Distances in this model are illustrative.',
    'The flexible rollers grip the pollen and draw it into the guide. The side supports keep the intake shaft aligned.',
    'The feed roller and belt move pollen toward the shooter. The rails guide it between the two mechanisms.',
    'The drum accelerates pollen against the curved guide. The turret changes the direction of the shot.',
    'The angled rollers let this wheel produce sideways force. Four wheels working together let the robot strafe.',
    'The Limelight 3A model sits above the frame. It measures the angle to an AprilTag so the turret can correct its aim.',
    'The REV hub connects the control software to the hardware. The battery space and wiring are approximate.',
    'The frame ties the two side rails together. Rotate it to see the cross braces and mounting points.'
  ];
  const explode=control('explode');
  const spread={amount:0};
  function separate(open){
    window.gsap?.killTweensOf(spread);
    spread.amount=time/durations[0];
    const apply=()=>{time=spread.amount*durations[0];wake()};
    explode.textContent=open?'Reassemble':'Explode';
    if(canAnimate)gsap.to(spread,{amount:+open,duration:1.15,ease:'power2.inOut',onUpdate:apply});
    else {spread.amount=+open;apply()}
  }
  if(explode)explode.onclick=()=>separate(explode.textContent==='Explode');
  const actions=['Replay','Intake','Shoot','Drive','Track','Aim'];
  function run(){time=0;setPaused(false);wake()}
  direction.onchange=()=>{time=0;setPaused(reduced);wake()};
  const callouts=control('callouts');
  const annotations=[
    [['Intake',[.19,.09,.12]],['Flywheel',[.012,.38,.015]],['Mecanum drive',[-.14,.052,.19]]],
    [['Pickup rollers',[.178,.105,.09]],['Transfer',[-.033,.17,.02]]],
    [['Flywheel',[.028,.315,.048]],['Guide',[-.072,.331,.041]]],
    [],[],
    [['Limelight 3A',[.111,.307,0]]]
  ];
  const angles = [.48,.7,.14,.65,.6,1.25];
  let alliance = 'blue';
  const plates = [];
  function updateAlliance(side) {
    alliance = side;
    // Keep the lighting, stage and other materials identical across alliances.
    document.querySelectorAll('[data-side][aria-pressed]').forEach(button=>{
      button.setAttribute('aria-pressed',button.dataset.side===side);
    });
    for(const material of plates) material.color.setHex(side==='red'?0xc20b14:0x053be0);
  }
  document.querySelectorAll('button[data-side]').forEach(button=>{
    button.onclick=()=>updateAlliance(button.dataset.side);
  });
  function select(index) {
    if (index === active) return;
    if(index>0 && canAnimate && (introTween||reveal.intake||reveal.turret)){
      introTween?.kill();
      introTween=gsap.to(reveal,{intake:0,turret:0,yaw:0,push:0,duration:.94,ease:'sine.inOut',onComplete:finishReveal});
    }
    if(index!==0)opening(false);
    active = index;
    cycleTime=0;delete pin.dataset.assemblyCycle;updateMotionControl();
    if(index===1||index===2)loadPollen();
    wake();
    if(control('assembly-replay') && canAnimate)control('assembly-replay').hidden=index!==0;
    inspecting = false;
    articles.forEach((article,i) => article.hidden = i !== index);
    pin.dataset.scene=index;
    if(control('chapter-select'))control('chapter-select').value=String(index);
    if(canAnimate && index>0&&!compact.matches){
      articles[index].animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
    }
    time = 0;
    control('replay').textContent=actions[index];
    if(!inspection)setPaused(index===0 || reduced || pin.classList.contains('fallback'));

    control('driving').hidden=index!==3;
    callouts.replaceChildren(...(inspection?[]:annotations[index]).map(([label],i)=>{
      const element=document.createElement(index===0?'button':'span');
      if(index===0){
        element.className='hotspot';
        element.onclick=()=>{jump([1,2,3][i]);canvas.focus({preventScroll:true})};
        element.setAttribute('aria-label','Explore '+label);
      }
      element.textContent=label;
      return element;
    }));
    yaw = angles[index];
    pitch = .35;
    zoom = 1;
    control('back').disabled = index === 0;
    const next=control('next');
    next.setAttribute('aria-label',index===5?'Follow our journey':'Next scene');
    next.textContent=index===5?'Journey ↗':'→';
    diagram.hidden = index < 3 || !context;
    placeDiagram(index);
  }
  function jump(index) {
    if(compact.matches)opening(false);
    select(index);
    if(compact.matches){chapters[index].scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});return;}
    const top=tour.offsetTop+index*pin.offsetHeight;
    scrollTo({top,behavior:reduced?'instant':'smooth'});
  }
  if(!inspection){
    const nav=document.querySelector('.scene-nav');
    const label=document.createElement('label');label.htmlFor='chapter-select';label.textContent='Chapter';
    const chooser=document.createElement('select');chooser.id='chapter-select';
    ['Overview','Intake','Flywheels','Mecanum drive','Pinpoint','Limelight'].forEach((name,i)=>chooser.add(new Option(name,String(i))));
    chooser.addEventListener('change',()=>jump(Number(chooser.value)));
    nav.append(label,chooser);
    control('enter-tour').onclick=()=>{jump(1);canvas.focus({preventScroll:true})};
    control('explore-robot').onclick=()=>{
      finishReveal();opening(false);
      wake();canvas.focus({preventScroll:true});
    };
  }
  const begin=control('begin');
  if(begin)begin.onclick=()=>jump(1);
  control('back').onclick = () => jump(active - 1);
  control('next').onclick = () => {
    if(active<5)return jump(active+1);
    location.assign('season.html');
  };
  setPaused(true);
  control('play').onclick = () => {
    if(paused && time>=durations[active])time=0;
    setPaused(!paused);
  };
  control('replay').onclick=run;
  control('reset').onclick = () => {
    if(inspection){window.gsap?.killTweensOf(spread);explode.textContent='Explode'}
    time=0; yaw=angles[active]; pitch=.35; zoom=1; inspecting=false;
    setPaused(true);
  };
  function magnify(factor) { zoom = Math.max(.65, Math.min(2.2, zoom * factor)); }
  control('inspect-reset')?.addEventListener('click',()=>{yaw=angles[active];pitch=.35;zoom=1;inspecting=true;wake();});
  canvas.onkeydown = event => {
    const keys = {
      ArrowLeft: () => yaw -= .16, ArrowRight: () => yaw += .16,
      ArrowUp: () => pitch = Math.min(1.2, pitch + .12),
      ArrowDown: () => pitch = Math.max(-.55, pitch - .12),
      '+': () => magnify(1.13), '=': () => magnify(1.13), '-': () => magnify(1/1.13)
    };
    if (keys[event.key]) { if(introTween)finishReveal(); inspecting=true;manualUntil=performance.now()+2000;event.preventDefault();keys[event.key]();wake(); }
  };
  // Pointer tracking uses actual coordinates so touch, mouse and pinch share one path.
  const fingers = new Map();
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  canvas.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse' && event.button!==0)return;
    if(introTween)finishReveal();
    inspecting=true; wake();
    fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    canvas.setPointerCapture(event.pointerId);
    canvas.dataset.drag='1';
  });
  canvas.addEventListener('pointermove',event=>{
    const previous=fingers.get(event.pointerId);
    if(!previous)return;
    const current={x:event.clientX,y:event.clientY};
    if(fingers.size===2){
      const other=[...fingers].find(([id])=>id!==event.pointerId)[1];
      const oldDistance=distance(previous,other);
      if(oldDistance>5)magnify(distance(current,other)/oldDistance);
    }else if(fingers.size===1){
      yaw+=(current.x-previous.x)*.012;
      if(event.pointerType!=='touch'||inspection)pitch=Math.max(-.55,Math.min(1.2,pitch+(current.y-previous.y)*.009));
    }
    fingers.set(event.pointerId,current);wake();
  });
  function releasePointer(event){
    fingers.delete(event.pointerId);
    if(!fingers.size){delete canvas.dataset.drag;manualUntil=performance.now()+1600;wake()}
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,releasePointer);
  canvas.addEventListener('wheel',event=>{
    if(!inspection||document.activeElement!==canvas||event.ctrlKey)return;
    event.preventDefault();event.stopPropagation();inspecting=true;
    const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
    magnify(Math.exp(-Math.max(-120,Math.min(120,pixels))*.0013));wake();
  },{passive:false});

  const driveCommands=[[1,0,0],[0,1,0],[.7,.7,0],[0,0,1]];
  const moves = [[0,-1,0,'Forward'],[1,0,0,'Sideways'],[.7,-.7,0,'Diagonal'],[0,0,1,'Turn']];
  function sketch() {
    if (!context || active < 3) return;
    const c=context,w=245,h=154;
    c.setTransform(diagram.width/w,0,0,diagram.height/h,0,0);
    c.fillStyle = '#e9eef5'; c.fillRect(0,0,w,h);
    c.font = '13px system-ui'; c.fillStyle = '#192632';
    if (active === 5) {
      const error=16*Math.max(0,1-time/3.1);
      const x = w/2 + error*4;
      c.fillText('Simulated Limelight view',12,20);
      c.strokeStyle='#174fc4'; c.beginPath(); c.moveTo(w/2,32);c.lineTo(w/2,113);c.stroke();
      c.fillStyle='#182435';c.fillRect(x-22,53,44,44);
      c.fillStyle='#fff';c.fillRect(x-17,58,34,34);
      c.fillStyle='#182435';
      for(let i=0;i<4;i++) for(let j=0;j<4;j++) if ((i*3+j*7+i*j)%5<3) c.fillRect(x-16+j*8,59+i*8,8,8);
      c.strokeStyle='#147252';c.strokeRect(x-26,49,52,52);
      c.fillStyle='#192632';c.fillText('Horizontal error  '+error.toFixed(1)+'°',12,138);
      return;
    }
    const phase = time / durations[3];
    const [dx,dy,turn,label] = moves[direction.selectedIndex];
    c.strokeStyle='#cdd7e4';
    for (let x=15;x<w;x+=20) {c.beginPath();c.moveTo(x,31);c.lineTo(x,124);c.stroke();}
    for (let y=34;y<125;y+=20) {c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke();}
    c.fillText(active===3 ? label+' · top view' : 'Pinpoint · simulated field',12,20);
    const x = active===3 ? 109+dx*47*phase : 44+Math.min(1,time/5.8)*149;
    const y = active===3 ? 90+dy*31*phase : 105-39*Math.sin((x-44)/149*Math.PI);
    const heading = active===3 ? turn*phase*2 : (x-44)/149*.9;
    c.save(); c.translate(x,y); c.rotate(heading); c.strokeStyle='#174fc4';c.lineWidth=2;
    c.strokeRect(-14,-12,28,24);c.beginPath();c.moveTo(0,0);c.lineTo(0,-20);c.stroke();c.restore();
    if(active===3){
      const [f,side,r]=driveCommands[direction.selectedIndex];
      const speeds=[f+side+r,f-side-r,f-side+r,f+side-r];
      c.save();c.translate(x,y);c.rotate(heading);
      speeds.forEach((value,index)=>{
        const wx=index%2===0?-18:18, wy=index<2?-9:9;
        c.fillStyle=value===0?'#6b7786':value>0?'#174fc4':'#a64323';
        c.fillRect(wx-3,wy-5,6,10);
        if(value!==0)c.fillText(value>0?'↑':'↓',wx-3,wy+3);
      });
      c.restore();
      c.fillStyle='#192632';c.fillText('↑ Forward   ↓ Reverse',12,141);
    }
    if (active===3 && !turn) {
      c.fillStyle='#174fc4';c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.fillText('⟶',18,5);c.restore();
    }
    if(active===4){
      c.strokeStyle='#925000';c.save();c.translate(x+5,y-3);c.rotate(heading+.09);c.strokeRect(-14,-12,28,24);c.restore();
      c.fillStyle='#925000';c.fillText('Amber = estimated pose',12,141);
    }
  }
  // Keep the projected robot centred across the two different canvas layouts.
  let flight;
  function opening(show){
    if(inspection||pin.classList.contains('welcome')===show)return;
    const a=canvas.getBoundingClientRect();
    flight?.cancel();
    pin.classList.toggle('welcome',show);
    if(reduced||compact.matches)return;
    const b=canvas.getBoundingClientRect();
    const x=a.x-b.x+(a.width-b.width)/2,y=a.y-b.y+(a.height-b.height)/2;
    const scale=Math.min(a.width,a.height)/Math.min(b.width,b.height);
    flight=canvas.animate([{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'none'}],{duration:820,easing:'cubic-bezier(.33,0,.2,1)'});
  }
  let awakeUntil=0,frameId=0;
  select(0);
  const requested = Number(new URLSearchParams(location.search).get('scene'));
  if(!inspection && Number.isInteger(requested) && requested>=1 && requested<=6){
    select(requested-1);
    if(compact.matches)opening(false);else scrollTo(0,(requested-1)*pin.offsetHeight);
    // Restore explicit scene links after the browser and ScrollTrigger finish startup.
    addEventListener('pageshow', event=>{
      if(!event.persisted && performance.getEntriesByType('navigation')[0]?.type==='navigate')
        requestAnimationFrame(()=>jump(requested-1));
    },{once:true});
  }
  function syncScene(){
    if(inspection)return;
    if(compact.matches){
      const edge=pin.getBoundingClientRect().bottom;
      const threshold=edge+Math.max(44,(innerHeight-edge)*.28);
      let current=0;
      chapters.forEach((section,index)=>{if(section.getBoundingClientRect().top<=threshold)current=index});
      opening(current===0);
      select(current);
      return;
    }
    const progress=Math.max(0,-tour.getBoundingClientRect().top/pin.offsetHeight);
    const step=Math.round(progress);
    if(step===0 && active>0)opening(true);
    if(pin.classList.contains('welcome') && !reduced){
      const amount=Math.min(1,progress*2);
      pin.style.setProperty('--leave',amount);
    }
    select(Math.max(0,Math.min(articles.length-1,step)));
  }
  if(!inspection && window.gsap && window.ScrollTrigger){
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({trigger:tour,start:'top top',end:'bottom bottom',onUpdate:syncScene,onRefresh:syncScene});
  }
  function placeDiagram(index){
    const host=!inspection&&compact.matches&&index>=3?chapters[index]:diagramHome;
    if(diagram.parentElement!==host)host.append(diagram);
  }
  compact.addEventListener('change',()=>{placeDiagram(active);syncScene()});
  let prior=0,lastDiagram='',inView=true;
  let width=canvas.clientWidth,height=canvas.clientHeight;
  new ResizeObserver(()=>{
    wake();width=canvas.clientWidth;height=canvas.clientHeight;
    syncScene();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;wake()}).observe(canvas);
  if(!inspection && !window.ScrollTrigger)addEventListener('scroll',syncScene,{passive:true});

  // Avoid layout and UI updates while the viewer is settled.
  function wake(){
    awakeUntil=performance.now()+1800;
    if(!frameId)frameId=requestAnimationFrame(frame);
  }
  for(const event of ['keydown','input','click','change','wheel','pointerdown','resize','pageshow','visibilitychange'])
    window.addEventListener(event,wake,{capture:true,passive:true});
  canvas.addEventListener('pointermove',()=>{if(canvas.dataset.drag)wake()},{passive:true});
  wake();

  function frame(now){
    frameId=0;
    if(document.hidden)return;
    const dt=Math.min(.05,(now-prior)/1000);prior=now;
    if(!inView)return;
    const looping=!inspection&&canAnimate&&active===0&&!overviewPaused&&!pin.classList.contains('fallback');
    if(paused && !introTween && !looping && now>awakeUntil)return;
    if(looping&&!introTween&&!fingers.size&&now>=manualUntil){
      yaw+=dt*.22;
      cycleTime=(cycleTime+dt)%10;
      // The intake moves first. The turret follows, then seats first on return.
      const t=cycleTime;
      const ease=n=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,n)));
      reveal.intake=ease((t-1)/2.0)*(1-ease((t-6.1)/2.2));
      reveal.turret=ease((t-1.65)/2.05)*(1-ease((t-5.4)/2.2));
      reveal.push=.12*Math.max(reveal.intake,reveal.turret);
      const phase=t<1||t>=8.3?'assembled':t<3.7?'separating':t<5.4?'exploded':'reassembling';
      if(pin.dataset.assemblyCycle!==phase)pin.dataset.assemblyCycle=phase;
    }
    if(!frameId)frameId=requestAnimationFrame(frame);
    if(!paused){
      wake();
      time=Math.min(durations[active],time+dt);
      if(time>=durations[active]){
        if(active===0)time=0;
        else setPaused(true);
      }
    }
    const key=active>=3?[active,Math.round(time*30),direction.selectedIndex].join(':'):'';
    render(dt);
    if(key!==lastDiagram){sketch();lastDiagram=key;}
  }
  function fallback(){pin.classList.add('fallback');if(!inspection){const overview=control('explore-robot');overview.textContent='Robot overview ↗';}finishReveal();setPaused(true);render=()=>{};control('viewer-status').textContent='Static view · 3D unavailable';control('viewer-status').hidden=false;}
  try {
    const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.outputEncoding=THREE.sRGBEncoding;

    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(39,1,.01,12);
    scene.add(new THREE.HemisphereLight(0xffffff,0x536b81,1.3));
    const light = new THREE.DirectionalLight(0xffffff,1.4);
    light.position.set(3,5,4);scene.add(light);
    const rim=new THREE.DirectionalLight(0xd2e4ff,.72);
    rim.position.set(-3,3,-4);scene.add(rim);
    const rig = new THREE.Group();
    const carriage=new THREE.Group();
    scene.add(carriage);carriage.add(rig);
    const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
    const pollen=new THREE.Mesh(new THREE.SphereGeometry(.0355,24,16),new THREE.MeshStandardMaterial({color:0xffcc42}));
    rig.add(pollen);
    let pollenReady=false;
    loadPollen=()=>{
      loadPollen=()=>{};
      fetch('pollen.json').then(response=>response.json()).then(([positions,indices])=>{
      const shape=new THREE.BufferGeometry();
      shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      shape.setIndex(indices);
      shape.computeVertexNormals();
      pollen.geometry.dispose();
      pollen.geometry=shape;
      pollen.material.color.setHex(0xfba900);
      pollen.material.roughness=.46;
      pollenReady=true;wake();
    }).catch(()=>console.warn('Using nominal pollen sphere'));
    };
    if(active===1||active===2)loadPollen();
    else if(!inspection && !navigator.connection?.saveData)setTimeout(loadPollen,1200);
    new THREE.GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('robot.glb',({scene:model})=>{
      wake();model.updateMatrixWorld(true);
      const center=new THREE.Box3().setFromObject(model).getCenter(vector());
      const rotating=[], panels=[], groups=[], boundsByPart=assemblyNotes.map(()=>new THREE.Box3());
      const focusPoint=vector();let partDistance=1;
      // Use authored coordinates in metres. Three.js Y is up.
      function pivot(point,axis,kind=1){
        const root=new THREE.Group();root.position.copy(point);rig.add(root);
        rotating.push({root,axis,kind});return root;
      }
      const wheels=[];
      for (const x of [.096,-.144]) {
        for (const z of [-.188,.188]) wheels.push(pivot(vector(x,.055,z),'z',3));
      }
      const intake=pivot(vector(.178,.065,0),'z',1);
      const launcher=pivot(vector(.028,.300,0),'z',2);
      const turret=pivot(vector(-.030,.241,0),'y',5);
      turret.add(launcher);
      launcher.position.sub(turret.position);
      const batches=new Map(), highlights=[], separation=[];
      model.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const name=(mesh.name||mesh.parent.name).toLowerCase();
        const position=vector().setFromMatrixPosition(mesh.matrixWorld);
        const partName=name.replace(/[^a-z0-9_]/g,'');
        const fixedTurret=/^turret_(turntablebearing|sidepinion|pinionbolt)/.test(partName);
        const fixedIntake=/^intake_(uppercapjoint|sparsupport)/.test(partName);
        let parent=rig;
        if(/^drive_(swyft|wheel|6708|683|bearing|m3|roller)/.test(name)){
          parent=wheels[(position.x<0?2:0)+(position.z>0?1:0)];
        }else if(/^intake_(tread|yellow|lime|wheel|intake)/.test(name))parent=intake;
        else if(/^shooter_(lime|drum)/.test(name))parent=launcher;
        else if(/^(shooter|turret)_/.test(name) && !fixedTurret)parent=turret;
        const shooterCover=position.z>0 && /^shooter_(round|upper|lower|bearing|axle|cheek)/.test(name);
        const intakeCover=position.z>.15 && /^drive_(side|truss|plate|blue|team|fastener|hex)/.test(name);
        const cover=shooterCover?2:intakeCover?1:0;
        const plate=mesh.material.name==='Blue plate' && name.startsWith('drive_');
        const chapter = name.startsWith('intake_') || name.startsWith('transfer_') ? 1 :
          name.startsWith('shooter_') ? 2 : wheels.includes(parent) ? 3 :
          name.startsWith('turret_') ? 5 : -1;
        // Keep locating brackets and the deck-side bearing fixed.
        // Insertion axes illustrate the available model, not a verified build procedure.
        let assembly=null;
        let offset=[0,0,0];
        if(name.startsWith('intake_') && !fixedIntake){
          assembly='intake';
          offset=[inspection?.13:.066,0,0];
        }else if(/^(shooter|turret)_/.test(name) && !fixedTurret){
          assembly='turret';
          offset=[0,inspection?.16:.083,0];
        }else if(inspection && name.startsWith('transfer_'))offset=[0,.075,-.15];
        else if(inspection && wheels.includes(parent))offset=[position.x*.28,-.025,position.z>0?.095:-.095];
        else if(inspection && /^drive_(blue|team|sign|plate|side|hex|fastener)/.test(name))offset=[0,.025,position.z>0?.09:-.09];
        // Isolate a single wheel so its rollers can be inspected at full scale.
        const part=!inspection?0:name.startsWith('intake_')?1:name.startsWith('transfer_')?2:
          name.startsWith('turret_ll3a')?5:/^(turret|shooter)_/.test(name)?3:
          parent===wheels[1]?4:name.startsWith('hubs_')?6:name.startsWith('drive_')&&!wheels.includes(parent)&&!name.startsWith('drive_wheel')?7:0;
        if(part)boundsByPart[part].expandByObject(mesh);
        const key=[part,assembly,offset.join(','),chapter,parent.id,mesh.material.uuid,cover,plate].join('/');
        if(!batches.has(key))batches.set(key,{part,chapter,parent,material:mesh.material.clone(),cover,plate,offset,assembly,pieces:[],vertices:0,indices:0});
        parent.updateWorldMatrix(true,false);
        const pose=parent.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
        const entry=batches.get(key),geo=mesh.geometry;
        entry.pieces.push({pose,geo});
        entry.vertices+=geo.attributes.position.count;
        entry.indices+=geo.index?.count??geo.attributes.position.count;
      });
      // Bake only the transforms within a rigid group. Articulated parents remain live.
      const tmp=vector(),normalMatrix=new THREE.Matrix3();
      for(const {part,chapter,parent,material,cover,plate,offset,assembly,pieces,vertices,indices} of batches.values()){
        const positions=new Float32Array(3*vertices),normals=new Float32Array(3*vertices);
        const faces=vertices>65535?new Uint32Array(indices):new Uint16Array(indices);
        let base=0,cursor=0;
        for(const {pose,geo} of pieces){
          const {position,normal}=geo.attributes;
          normalMatrix.getNormalMatrix(pose);
          for(let i=0;i<position.count;i++){
            tmp.fromBufferAttribute(position,i).applyMatrix4(pose).toArray(positions,(base+i)*3);
            tmp.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,(base+i)*3);
          }
          const count=geo.index?.count??position.count;
          for(let i=0;i<count;i++)faces[cursor++]=base+(geo.index?geo.index.getX(i):i);
          base+=position.count;
        }
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
        geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));
        geometry.setIndex(new THREE.BufferAttribute(faces,1));
        const batch=new THREE.Mesh(geometry,material);
        batch.matrixAutoUpdate=false;
        batch.frustumCulled=false;
        parent.add(batch);
        if(inspection)groups.push({part,batch});
        if(offset.some(Boolean))separation.push({batch,offset,assembly});
        if(chapter>0) highlights.push({chapter,material});
        material.transparent=false;
        material.opacity=1;
        material.depthWrite=true;
        material.side=THREE.DoubleSide;
        if(cover)panels.push({batch,cover});
        if(plate)plates.push(material);
      }
      batches.clear();
      updateAlliance(alliance);
      const intakePath=new THREE.CatmullRomCurve3([
        vector(.315,.036,0),vector(.20,.037,0),vector(.138,.062,0),
        vector(.06,.13,0),vector(-.045,.195,0),vector(-.055,.25,0)
      ]);
      const shotPath=new THREE.CatmullRomCurve3([
        vector(-.055,.25,0),vector(-.041,.288,0),vector(-.035,.329,0),
        vector(.002,.363,0),vector(.056,.380,0),vector(.17,.414,0),vector(.32,.392,0)
      ]);
      // An illustrative guide surface, drawn only in the cutaway.
      const guideVertices=[],guideIndices=[];
      for(let i=0;i<=24;i++){
        const angle=3.42-(i/24)*1.93;
        const x=.028+Math.cos(angle)*.105;
        const y=.300+Math.sin(angle)*.105;
        guideVertices.push(x,y,-.041,x,y,.041);
        if(i<24){
          const a=i*2;
          guideIndices.push(a,a+2,a+1,a+1,a+2,a+3);
        }
      }
      const guideGeometry=new THREE.BufferGeometry();
      guideGeometry.setAttribute('position',new THREE.Float32BufferAttribute(guideVertices,3));
      guideGeometry.setIndex(guideIndices);
      guideGeometry.computeVertexNormals();
      const guideSurface=new THREE.Mesh(guideGeometry,new THREE.MeshStandardMaterial({
        color:0x437fb3,side:THREE.DoubleSide,roughness:.8,transparent:true,opacity:.5,depthWrite:false
      }));
      rig.add(guideSurface);
      const pathLines = [intakePath,shotPath].map(path=>{
        const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(32)),new THREE.LineBasicMaterial({color:0x8bd8ff,transparent:true,opacity:.63}));
        rig.add(line);return line;
      });
      rig.position.copy(center).negate();
  
      function playReveal(){
        if(introTween || active!==0)return;
        yaw=angles[0];pitch=.35;zoom=1;inspecting=false;
        reveal.intake=1;
        reveal.turret=1;
        reveal.yaw=-.53;reveal.push=.10;
        pin.dataset.reveal='playing';
        pin.dataset.assemblyStep='intake';
        skip.hidden=false;
        introTween=gsap.timeline({onComplete:finishReveal})
          .to(reveal,{intake:0,duration:2.35,ease:'sine.inOut'},.55)
          .call(()=>pin.dataset.assemblyStep='turret',[],2.95)
          .to(reveal,{turret:0,duration:2.55,ease:'sine.inOut'},2.95)
          .call(()=>pin.dataset.assemblyStep='camera',[],5.5)
          .to(reveal,{yaw:0,duration:6.9,ease:'sine.inOut'},1.5)
          .to(reveal,{push:0,duration:5.8,ease:'sine.inOut'},2.6);
      }
      const replayReveal=control('assembly-replay');
      if(replayReveal && canAnimate){
        replayReveal.hidden=active!==0;
        replayReveal.onclick=playReveal;
      }
      finishReveal();
      if(inspection){
        const article=control('part1'),heading=article.querySelector('h1'),original=heading.innerHTML;
        const options=[...document.querySelectorAll('[data-isolate]')];
        function isolate(id){
          if(!boundsByPart[id] || (id && boundsByPart[id].isEmpty()))return;
          isolated=id;
          picker.value=String(id);
          options.forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.isolate===id)));
          for(const {part,batch} of groups)batch.visible=!id||part===id;
          if(id){
            const box=boundsByPart[id];
            box.getCenter(focusPoint).sub(center);
            partDistance=box.getSize(vector()).length()*1.67;
            heading.classList.toggle('long-name',id===6);heading.textContent=picker.selectedOptions[0].text;
          }else{
            heading.classList.remove('long-name');focusPoint.set(0,0,0);heading.innerHTML=original;
          }
          pin.classList.toggle('isolated',!!id);
          article.querySelector('p').textContent=assemblyNotes[id];
          zoom=1;pitch=.32;yaw=id===1?1.08:id===5?1.15:.48;
          if(id)separate(false);
        }
        picker.onchange=()=>isolate(+picker.value);
        options.forEach(btn=>btn.onclick=()=>isolate(+btn.dataset.isolate));
        const query=new URLSearchParams(location.search);
        isolate(Number(query.get('part'))||0);
        if(!isolated && query.get('explode')==='1')separate(true);
      }
      let lastWidth=0,lastHeight=0,lastSignature='';
      let viewYaw=yaw+reveal.yaw,viewPitch=pitch,viewDistance=introTween?1.16:1.04,viewHeight=-.018;
      let cameraChapter=-1,litChapter=-1;
      let slowFrames=0,lastDraw=0,lightweight=false,restore=false;
      let lastGap=-1,lastIntake=-1,lastTurret=-1;
      const chapterPose={distance:1.0,height:-.018};
      const labelPoint=new THREE.Vector3();
      render=(dt)=>{
        const blend=(reduced||canvas.dataset.drag)?1:1-Math.exp(-dt*(inspecting?24:11));
        const deltaYaw=yaw+reveal.yaw-viewYaw;
        const targetYaw=viewYaw+Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw));
        const gap=isolated?0:inspection?time/durations[0]:Math.max(reveal.intake,reveal.turret);
        if(cameraChapter!==active){
          const pose={
            distance:active===2?(compact.matches?.95:.72):active===1?1.10:active===3?1.42:1.06,
            height:active===2?.116:active===1?-.06:-.018
          };
          if(canAnimate && cameraChapter>=0){
            gsap.to(chapterPose,{...pose,duration:.48,ease:'power2.out',overwrite:true});
          }else Object.assign(chapterPose,pose);
          cameraChapter=active;
        }
        const distanceGoal=(isolated?partDistance:chapterPose.distance+reveal.push+(inspection?gap*.43:0))/zoom;
        viewHeight=isolated?0:chapterPose.height;
        viewDistance+=(distanceGoal-viewDistance)*blend;
        if(Math.abs(viewDistance-distanceGoal)<.0001)viewDistance=distanceGoal;
        viewYaw+=(targetYaw-viewYaw)*blend;viewPitch+=(pitch-viewPitch)*blend;
        if(Math.abs(targetYaw-viewYaw)<.0001)viewYaw=targetYaw;
        if(Math.abs(pitch-viewPitch)<.001)viewPitch=pitch;
        const w=width,h=height;
        if(!w||!h)return;
        const signature=[pollenReady,isolated,active,time,viewPitch,viewYaw,viewDistance,viewHeight,alliance,direction.selectedIndex,gap,reveal.intake,reveal.turret,w,h].join('/');
        const now=performance.now();
        // Lower the pixel budget only under sustained load. Restore sharp edges at rest.
        restore=lightweight && signature===lastSignature && now-lastDraw>220;
        if(signature===lastSignature && !restore)return;
        const wasLight=lightweight;
        if(restore){lightweight=false;slowFrames=0}
        else if(!lightweight){
          slowFrames=now-lastDraw<250 && dt>.021 ? slowFrames+1 : Math.max(0,slowFrames-1);
          if(slowFrames>=3)lightweight=true;
        }
        lastDraw=now;lastSignature=signature;
        if(w!==lastWidth||h!==lastHeight||wasLight!==lightweight){
          const density=Math.min(2,devicePixelRatio,Math.sqrt(1450000/(w*h)));
          renderer.setDrawingBufferSize(w,h,density*(lightweight?.76:1));
          camera.aspect=w/h;camera.updateProjectionMatrix();lastWidth=w;lastHeight=h;
        }
        const distance=viewDistance/Math.min(1,camera.aspect);
        camera.position.set(distance*Math.sin(viewYaw)*Math.cos(viewPitch),viewHeight+distance*Math.sin(viewPitch),distance*Math.cos(viewYaw)*Math.cos(viewPitch));
        camera.position.add(focusPoint);
        camera.lookAt(focusPoint.x,viewHeight+focusPoint.y,focusPoint.z);
        const t=time/durations[active];
        // +X is the intake end, +Z is robot right. Keep wheel angles and body travel on one timebase.
        const [f,r,spin]=driveCommands[direction.selectedIndex];
        const phase=active===3?t:0;
        carriage.position.set(f*.26*(phase-(active===3?.5:0)),0,r*.26*(phase-(active===3?.5:0)));
        carriage.rotation.y=-2*phase*spin;
        if(active===4){
          const progress=Math.min(1,time/5.8);
          carriage.position.set(.09*Math.sin(Math.PI*progress),0,.18*(progress-.5));
          carriage.rotation.y=-.9*progress;
        }
        if(gap!==lastGap||reveal.intake!==lastIntake||reveal.turret!==lastTurret)for(const {batch,offset,assembly} of separation){
          const progress=inspection?gap:reveal[assembly]||0;
          batch.position.set(offset[0]*progress,offset[1]*progress,offset[2]*progress);
          batch.updateMatrix();
        }
        lastGap=gap;lastIntake=reveal.intake;lastTurret=reveal.turret;
        if(callouts.hidden!==(gap>.02))callouts.hidden=gap>.02;
        pollen.visible=active===1||active===2;
        guideSurface.visible=active===2;
        pathLines.forEach((line,i)=>line.visible=active===i+1);
        if(pollen.visible){
          pollen.position.copy((active===1?intakePath:shotPath).getPointAt(active===2?t**1.55:t));
          const squash=active===2?1-.24*Math.max(0,1-Math.abs(t-.47)/.16):1;
          pollen.scale.set(squash,1/Math.sqrt(squash),1/Math.sqrt(squash));
          pollen.rotation.z=-t*8;
        }
        // Hide only the near assembly for each cutaway.
        if(litChapter!==active){
          litChapter=active;
          panels.forEach(({batch,cover})=>{if(!inspection)batch.visible=active!==cover;});
          for(const item of highlights)item.material.emissive.setHex(item.chapter===active?0x031322:0);
        }
        const forward=f,strafe=r;
        const signs=[forward+strafe+spin*2.37,forward-strafe-spin*2.37,forward-strafe+spin*2.37,forward+strafe-spin*2.37];
        let i=0;
        for(const part of rotating){
          part.root.rotation[part.axis]=part.kind===3 ? (active===3?-t*.26/.055*signs[i]:active===4?-t*3:0) :
            part.kind===5 ? (active===5?-.42*Math.max(0,1-time/3.1):0) :
            active===part.kind?time*(part.kind===2?-16:6):0;
          if(part.kind===3)i++;
        }

        renderer.render(scene,camera);
        if(!inspection && !compact.matches) annotations[active].forEach(([,coordinate],i)=>{
          labelPoint.fromArray(coordinate);
          rig.localToWorld(labelPoint).project(camera);
          const element=callouts.children[i];
          const visible=Math.abs(labelPoint.x)<.90 && Math.abs(labelPoint.y)<.9;
          element.classList.toggle('flip',labelPoint.x>.44);
          if(element.hidden===visible)element.hidden=!visible;
          if(visible){
            const x=Math.round((labelPoint.x+1)*w*.5),y=Math.round((1-labelPoint.y)*h*.5);
            if(element._x!==x || element._y!==y){
              element.style.translate=x+'px '+y+'px';
              element._x=x;element._y=y;
            }
          }
        });
        if(canvas.dataset.part!==String(active+1))canvas.dataset.part=active+1;
        if(!control('viewer-status').hidden)control('viewer-status').hidden=true;
      };
    },undefined,fallback);
    canvas.addEventListener('webglcontextlost',fallback);
  } catch { fallback(); }
})();
