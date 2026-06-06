const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W, H;
function resize(){
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
}
addEventListener('resize', resize);
resize();

// bus state
const bus = {
  x: 0,
  y: 0,
  w: 120,
  h: 60,
  speed: 0,
  angle: 0,
  maxSpeed: 8,
};

bus.x = W/2;
bus.y = H*0.75;

let left=false,right=false;
addEventListener('keydown', e=>{ if(e.key==='ArrowLeft') left=true; if(e.key==='ArrowRight') right=true });
addEventListener('keyup', e=>{ if(e.key==='ArrowLeft') left=false; if(e.key==='ArrowRight') right=false });

// initialize particle system
const PS = new ParticleSystem();

// load luxury bus image (PNG preferred, falls back to SVG included)
const busImg = new Image();
let busImgLoaded = false;
busImg.onload = ()=> busImgLoaded = true;
busImg.onerror = ()=> {
  // fallback to included SVG
  busImg.src = 'assets/luxury-bus.svg';
};
// try PNG first (user can replace this file with a real PNG)
busImg.src = 'assets/luxury-bus.png';

// obstacles
const obstacles = [];
let spawnTimer = 0;
let spawnInterval = 1.2;
let gameOver = false;

// road rendering
function drawRoad(){
  // gradient background for road feel
  const grad = ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#3a3a3a'); grad.addColorStop(1,'#2b2b2b');
  ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);

  // side stripes
  ctx.fillStyle = '#232323'; ctx.fillRect(0,H*0.6,W,H*0.4);

  // center dashed lines
  ctx.strokeStyle='#f1f1f1'; ctx.lineWidth=6; ctx.setLineDash([30,30]);
  ctx.beginPath(); ctx.moveTo(W/2,0); ctx.lineTo(W/2,H); ctx.stroke(); ctx.setLineDash([]);
}

function drawBus(){
  ctx.save(); ctx.translate(bus.x,bus.y); ctx.rotate(bus.angle);
  // draw image if available
  if(busImgLoaded){
    const scale = Math.min(bus.w*1.1 / busImg.width, bus.h*1.1 / busImg.height) || 1;
    const iw = busImg.width * scale, ih = busImg.height * scale;
    ctx.drawImage(busImg, -iw/2, -ih/2, iw, ih);
    // glossy overlay
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(-iw/2, -ih/2, iw/2, ih/2);
    g.addColorStop(0, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.02)');
    ctx.fillStyle = g; ctx.fillRect(-iw/2, -ih/2, iw, ih);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // fallback: painted bus
    ctx.fillStyle='rgba(0,0,0,0.25)'; ctx.fillRect(-bus.w/2+6,bus.h/2-6,bus.w,8);
    ctx.fillStyle='#e67e22'; ctx.fillRect(-bus.w/2,-bus.h/2,bus.w,bus.h);
    ctx.fillStyle='rgba(255,255,255,0.9)'; ctx.fillRect(-bus.w/2+12,-bus.h/2+8,bus.w-24,18);
    ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(-bus.w/3,bus.h/2-6,12,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(bus.w/3,bus.h/2-6,12,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
}

function spawnObstacle(){
  const w = 60 + Math.random()*80;
  const h = 30 + Math.random()*30;
  const x = Math.random()*(W - w) + w/2;
  obstacles.push({x,y:-h-20,w,h,passed:false});
}

function drawObstacles(){
  for(const o of obstacles){
    ctx.save(); ctx.fillStyle='#9b59b6'; ctx.fillRect(o.x - o.w/2, o.y - o.h/2, o.w, o.h);
    // hazard mark
    ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.fillRect(o.x - 6, o.y - o.h/2 + 6, 12, o.h-12);
    ctx.restore();
  }
}

function resetGame(){
  gameOver = false; obstacles.length = 0; spawnTimer = 0; score = 0; prevAngle = 0;
  bus.x = W/2; bus.y = H*0.75; bus.angle = 0; bus.speed = 0; PS.p.length = 0;
  document.getElementById('overlay').classList.add('hidden');
}

function endGame(){
  gameOver = true;
  document.getElementById('final-score').textContent = 'Score: '+Math.floor(score);
  document.getElementById('overlay').classList.remove('hidden');
  // burst of sparks
  for(let i=0;i<40;i++) PS.spawnSpark(bus.x, bus.y, (Math.random()-0.5)*8, -Math.random()*6, '#ff6644', 40, 2+Math.random()*3);
}

let last=0,score=0;
let prevAngle = bus.angle;
function loop(t){
  const dt = Math.min(32, t-last)/1000; last=t;

  if(!gameOver){
    // controls
    if(left) bus.angle -= 2*dt;
    if(right) bus.angle += 2*dt;

    // accelerate forward slowly
    bus.speed += (1 - Math.abs(bus.speed)/bus.maxSpeed) * 0.05;
    bus.x += Math.sin(bus.angle) * bus.speed;
    bus.y -= Math.cos(bus.angle) * bus.speed * 0.3;

    // clamp
    bus.x = Math.max(bus.w/2, Math.min(W-bus.w/2, bus.x));
    bus.y = Math.max(bus.h/2, Math.min(H-bus.h/2, bus.y));

    // spawn smoke when moving
    if(Math.abs(bus.speed) > 0.5){
      PS.spawnSmoke(bus.x - Math.sin(bus.angle)*bus.w/2 - 10, bus.y + bus.h/4, -Math.sign(Math.sin(bus.angle)));
    }

    // spawn sparks when turning sharply
    const deltaAng = (bus.angle - prevAngle) / (dt || 0.016);
    if(Math.abs(deltaAng) > 2.5){
      for(let i=0;i<6;i++){
        const vx = (Math.random()-0.5)*6 + Math.sin(bus.angle)*-2;
        const vy = -Math.random()*4;
        PS.spawnSpark(bus.x - Math.sin(bus.angle)*bus.w/2, bus.y + bus.h/2, vx, vy, '#ffcc66', 24, 2+Math.random()*2);
      }
    }

    // obstacles spawn
    spawnTimer += dt;
    if(spawnTimer > spawnInterval){ spawnTimer = 0; spawnInterval = 0.9 + Math.random()*1.6; spawnObstacle(); }

    // update obstacles
    const obsSpeed = 1.2 + Math.abs(bus.speed)*0.6 + Math.floor(score/100)*0.2;
    for(let i=obstacles.length-1;i>=0;i--){
      const o = obstacles[i]; o.y += obsSpeed * 60 * dt;
      // passed
      if(!o.passed && o.y > bus.y + bus.h/2){ o.passed = true; score += 50; }
      // collision (circle approx)
      const rx = Math.max(bus.w,bus.h)/2 * 0.7;
      const ry = Math.max(o.w,o.h)/2;
      const dx = o.x - bus.x, dy = o.y - bus.y;
      if(dx*dx + dy*dy < (rx+ry)*(rx+ry)){
        endGame();
      }
      // remove offscreen
      if(o.y - o.h/2 > H + 200) obstacles.splice(i,1);
    }

    PS.update(dt);
    prevAngle = bus.angle;
  } else {
    // paused state: slowly dim particles
    PS.update(dt);
  }

  // draw
  drawRoad();
  drawObstacles();
  PS.draw(ctx);
  drawBus();

  // score
  document.getElementById('score').textContent = 'Score: '+Math.floor(score);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

document.getElementById('restart').addEventListener('click', resetGame);
document.getElementById('restart-overlay').addEventListener('click', resetGame);
