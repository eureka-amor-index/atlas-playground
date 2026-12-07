(() => {
  const canvas = document.getElementById('ecosystem');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const popEl=$('population'), foodEl=$('nutrients'), genEl=$('generations'), ageEl=$('world-age'), eventEl=$('eco-event');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w=0,h=0,dpr=1, beings=[], food=[], paused=false, speed=1, age=0, last=0, frameId=0, generation=1, tick=0, nutrientClock=0;
  const rand=(a,b)=>Math.random()*(b-a)+a;
  const palette=['#c7f36b','#7de4e1','#a89aff','#f5b7dc'];
  function organism(x=rand(20,w-20),y=rand(20,h-20),parent=null){
    const hue=parent?parent.hue:Math.floor(rand(0,palette.length));
    return {x,y,vx:rand(-.35,.35),vy:rand(-.35,.35),hue,energy:parent?rand(58,76):rand(72,100),size:parent?rand(3.1,4.6):rand(3.5,5.3),phase:rand(0,6.28),turn:rand(-1,1),age:0};
  }
  function addFood(x=rand(10,w-10),y=rand(10,h-10),n=7){
    for(let i=0;i<n;i++) food.push({x:x+rand(-24,24),y:y+rand(-24,24),r:rand(1.4,2.7),life:1});
    if(food.length>180) food.splice(0,food.length-180);
    eventEl.textContent='NUTRIENTS RELEASED';
    updateStats();
  }
  function resize(){
    const r=canvas.getBoundingClientRect(); dpr=Math.min(devicePixelRatio||1,2); w=r.width; h=r.height;
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!beings.length){for(let i=0;i<12;i++)beings.push(organism());for(let i=0;i<30;i++)food.push({x:rand(0,w),y:rand(0,h),r:rand(1.4,2.5),life:1});}
  }
  function updateStats(){
    popEl.textContent=String(beings.length).padStart(3,'0');foodEl.textContent=String(food.length).padStart(3,'0');genEl.textContent=String(generation).padStart(3,'0');
  }
  function draw(){
    ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(7,13,21,.25)';ctx.fillRect(0,0,w,h);
    for(const f of food){ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(199,243,107,'+(.25+.65*f.life)+')';ctx.shadowBlur=9;ctx.shadowColor='#c7f36b';ctx.fill();ctx.shadowBlur=0;}
    for(const b of beings){
      const color=palette[b.hue];ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
      ctx.beginPath();ctx.moveTo(b.size*1.7,0);ctx.quadraticCurveTo(0,b.size*1.2,-b.size*1.2,0);ctx.quadraticCurveTo(0,-b.size*1.2,b.size*1.7,0);
      ctx.fillStyle=color;ctx.globalAlpha=.78;ctx.shadowBlur=13;ctx.shadowColor=color;ctx.fill();ctx.shadowBlur=0;
      ctx.beginPath();ctx.arc(-b.size*.2,0,1,0,Math.PI*2);ctx.fillStyle='#081018';ctx.fill();ctx.restore();
      ctx.beginPath();ctx.arc(b.x,b.y,b.size*2.8,0,Math.PI*2);ctx.strokeStyle=color+'22';ctx.lineWidth=.7;ctx.stroke();
    }
  }
  function step(dt){
    const t=Math.min(dt,40)*speed/16.67;tick+=t;
    for(let i=beings.length-1;i>=0;i--){
      const b=beings[i];b.age+=t;b.energy-=.012*t;b.phase+=.035*t;
      let target=null,best=175;
      for(const f of food){const d=Math.hypot(f.x-b.x,f.y-b.y);if(d<best){best=d;target=f;}}
      if(target){const dx=target.x-b.x,dy=target.y-b.y,d=Math.hypot(dx,dy)||1;b.vx+=dx/d*.032*t;b.vy+=dy/d*.032*t;if(d< b.size+target.r+3){target.life=0;b.energy=Math.min(130,b.energy+32);eventEl.textContent='SOMEONE FOUND A MEAL';}}
      b.vx+=Math.cos(b.phase)*.012*t+b.turn*.002;b.vy+=Math.sin(b.phase*.83)*.012*t;
      b.vx*=Math.pow(.994,t);b.vy*=Math.pow(.994,t);
      const v=Math.hypot(b.vx,b.vy);if(v>1.25){b.vx=b.vx/v*1.25;b.vy=b.vy/v*1.25;}
      b.x+=b.vx*t;b.y+=b.vy*t;
      if(b.x<0)b.x=w;if(b.x>w)b.x=0;if(b.y<0)b.y=h;if(b.y>h)b.y=0;
      if(b.energy>112&&beings.length<55&&Math.random()<.0025*t){b.energy*=.53;beings.push(organism(b.x+rand(-9,9),b.y+rand(-9,9),b));generation++;eventEl.textContent='A NEW LITTLE ONE ARRIVED';}
      if(b.energy<=0){beings.splice(i,1);eventEl.textContent='A LIGHT WENT QUIET';}
    }
    food=food.filter(f=>f.life>0);for(const f of food)f.life-=.00018*t;
    // A quiet nutrient cycle: when the pantry runs low, a small cluster regrows near an edge.
    nutrientClock+=t;
    if(nutrientClock>=300&&food.length<90){
      nutrientClock=0;
      const edge=Math.floor(Math.random()*4), pad=18;
      const x=edge===0?pad:edge===1?w-pad:rand(pad,w-pad);
      const y=edge===2?pad:edge===3?h-pad:rand(pad,h-pad);
      for(let j=0;j<6;j++)food.push({x:x+rand(-18,18),y:y+rand(-18,18),r:rand(1.5,2.6),life:1});
      eventEl.textContent='THE WORLD GREW A LITTLE FOOD';
    }
    if(beings.length===0){beings.push(organism());eventEl.textContent='A NEW COLONY BEGINS';}
    age+=dt/1000*speed;
    updateStats();ageEl.textContent=String(Math.floor(age/60)).padStart(2,'0')+':'+String(Math.floor(age%60)).padStart(2,'0');
  }
  function loop(now){const dt=last?now-last:16;last=now;if(!paused)step(dt);draw();if(!reduced)frameId=requestAnimationFrame(loop);}
  function start(){if(reduced){draw();return;}cancelAnimationFrame(frameId);last=0;frameId=requestAnimationFrame(loop);}
  canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();addFood(e.clientX-r.left,e.clientY-r.top,10);});
  $('food-button').addEventListener('click',()=>addFood(w/2,h/2,12));
  $('spawn-button').addEventListener('click',()=>{if(beings.length<55){beings.push(organism());eventEl.textContent='A NEW VISITOR ENTERED';updateStats();}});
  $('pause-button').addEventListener('click',e=>{paused=!paused;e.currentTarget.textContent=paused?'▶ RESUME WORLD':'Ⅱ PAUSE WORLD';e.currentTarget.setAttribute('aria-pressed',String(paused));$('eco-status').textContent=paused?'WORLD PAUSED':'WORLD BREATHING';if(reduced&&!paused)draw();});
  $('speed').addEventListener('change',e=>{speed=Number(e.target.value);});
  window.addEventListener('resize',()=>{resize();draw();});
  resize();updateStats();draw();start();
})();