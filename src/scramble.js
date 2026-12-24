(() => {
 'use strict';
 const root=document.getElementById('sigma-scramble');
 if(!root)return;
 const $=id=>root.querySelector('#'+id);
 const puzzles=[
  {word:'INTAKE',clue:'The rollers that collect pollen from the field.'},
  {word:'TURRET',clue:'The rotating assembly that aims the shooter.'},
  {word:'MECANUM',clue:'The wheel design that helps the robot strafe sideways.'},
  {word:'PINPOINT',clue:'Our odometry sensor for estimating position.'},
  {word:'LIMELIGHT',clue:'The vision camera that spots a target.'}
 ];
 let round=0,tokens=[],picked=[],solved=false;
 const letters=$('scramble-letters'),guess=$('scramble-guess'),input=$('scramble-input');
 const feedback=$('scramble-feedback'),next=$('scramble-next');
 const say=(s,status='')=>{feedback.textContent=s;feedback.dataset.status=status;};
 function shuffle(word){
  const source=[...word];let out=source.slice();
  for(let tries=0;tries<8;tries++){
   for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
   if(out.join('')!==word)return out;
  }
  return [...word].reverse();
 }
 function render(){
  const current=puzzles[round];
  $('scramble-progress').textContent=String(round+1).padStart(2,'0')+' / '+String(puzzles.length).padStart(2,'0');
  $('scramble-hint').textContent='CLUE / '+current.clue;
  letters.replaceChildren();
  tokens.forEach((letter,i)=>{
   const btn=document.createElement('button');btn.type='button';btn.textContent=letter;
   btn.setAttribute('aria-label','Add letter '+letter);btn.disabled=picked.includes(i)||solved;
   btn.addEventListener('click',()=>{if(solved)return;picked.push(i);input.value='';render();if(picked.length===tokens.length)check();});
   letters.append(btn);
  });
  guess.replaceChildren();
  for(let i=0;i<current.word.length;i++){
   if(i<picked.length){
    const index=picked[i],btn=document.createElement('button');btn.type='button';btn.textContent=tokens[index];
    btn.setAttribute('aria-label','Remove letter '+tokens[index]);btn.disabled=solved;
    btn.addEventListener('click',()=>{if(solved)return;picked.splice(i,1);render();});guess.append(btn);
   }else{
    const slot=document.createElement('span');slot.className='scramble-slot';slot.textContent='·';slot.setAttribute('aria-hidden','true');guess.append(slot);
   }
  }
  next.hidden=!solved;next.textContent=round===puzzles.length-1?'Play again ↺':'Next word →';
 }
 function check(){
  if(solved)return;
  const raw=(input.value.trim()||picked.map(i=>tokens[i]).join('')).toUpperCase().replace(/[^A-Z]/g,'');
  if(raw.length!==puzzles[round].word.length){say('Use all '+puzzles[round].word.length+' letters, then check.');return;}
  if(raw===puzzles[round].word){
   solved=true;say(round===puzzles.length-1?'All five decoded! Brilliant engineering instincts.':'Correct! The workshop is one step closer to launch.','correct');render();
  }else say('Not quite. Try another arrangement — you’ve got this.','wrong');
 }
 function start(n){
  round=n;solved=false;picked=[];input.value='';
  tokens=shuffle(puzzles[round].word);say('Pick a letter to begin.');render();
 }
 $('scramble-form').addEventListener('submit',e=>{e.preventDefault();check();});
 $('scramble-clear').addEventListener('click',()=>{if(solved)return;picked=[];input.value='';say('Cleared. Make another attempt.');render();});
 $('scramble-shuffle').addEventListener('click',()=>{if(solved)return;tokens=shuffle(puzzles[round].word);picked=[];input.value='';say('Letters shuffled.');render();});
 $('scramble-reset').addEventListener('click',()=>start(0));
 next.addEventListener('click',()=>start(round===puzzles.length-1?0:round+1));
 start(0);
})();