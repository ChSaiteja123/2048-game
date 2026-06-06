// particles.js - global ParticleSystem for smoke/sparks VFX
(function(global){
	class ParticleSystem {
		constructor(){ this.p = [] }
		spawnSmoke(x,y,dir){
			const life = 50 + Math.random()*40;
			this.p.push({
				x, y,
				vx: (Math.random()-0.5)*0.6 + (dir||0)*0.6,
				vy: -0.6 - Math.random()*0.8,
				size: 6 + Math.random()*8,
				life, age:0, type:'smoke'
			});
		}
		spawnSpark(x,y,vx,vy,color='#ffdd66',life=30,size=3){
			this.p.push({x,y,vx,vy,size,life,age:0,color,type:'spark'});
		}
		update(dt){
			for(let i=this.p.length-1;i>=0;i--){
				const q=this.p[i]; q.x += q.vx*dt*60; q.y += q.vy*dt*60; q.age += dt*60;
				if(q.type==='smoke'){
					q.vy += 0.02*dt*60; q.vx *= 0.995; q.size *= 0.997;
				} else if(q.type==='spark'){
					q.vy += 0.18*dt*60; q.vx *= 0.995; q.size *= 0.995;
				}
				if(q.age > q.life || q.size < 0.3) this.p.splice(i,1);
			}
		}
		draw(ctx){
			for(const q of this.p){
				if(q.type==='smoke'){
					const a = Math.max(0,1 - q.age/q.life);
					const g = ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,q.size*1.5);
					g.addColorStop(0, `rgba(220,220,220,${0.6*a})`);
					g.addColorStop(1, `rgba(80,80,80,${0.0})`);
					ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x,q.y,q.size,0,Math.PI*2); ctx.fill();
				} else if(q.type==='spark'){
					const a = Math.max(0,1 - q.age/q.life);
					ctx.fillStyle = q.color || '#ffcc66';
					ctx.globalAlpha = a;
					ctx.beginPath(); ctx.arc(q.x,q.y,q.size,0,Math.PI*2); ctx.fill();
					ctx.globalAlpha = 1;
				}
			}
		}
	}

	global.ParticleSystem = ParticleSystem;
})(window);


