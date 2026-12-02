import {clamp,mix,smooth,PHI} from './math.js';
// Adjacent states share point identity. Direction-independent paths make scrubbing reversible.
export const transitions=[
 {name:'Assembly',delay:.34,axis:0,turn:.32,lift:.55},
 {name:'Unwinding',delay:.25,axis:1,turn:-.85,lift:.42},
 {name:'Seeding',delay:.38,axis:2,turn:1.05,lift:.78},
 {name:'Unfolding',delay:.30,axis:3,turn:.48,lift:1.05},
 {name:'Recursion',delay:.32,axis:4,turn:-.9,lift:.62}
];
export function morphField(a,b,t,index,out,amount=1){
 if(t<=0){out.set(a);return out;}if(t>=1){out.set(b);return out;}
 const q=transitions[index],n=out.length/3;
 if(!q||amount===0){const s=smooth(t);for(let j=0;j<out.length;j++)out[j]=mix(a[j],b[j],s);return out;}
 for(let i=0;i<n;i++){
  const j=i*3,u=(i+.5)/n,x=a[j],y=a[j+1],z=a[j+2];
  const phase=q.axis===0?(i%8)/7:q.axis===1?clamp(Math.hypot(x,y)/4,0,1):q.axis===2?u:q.axis===3?clamp((y+4)/8,0,1):(i%6)/5;
  const delay=q.delay*amount, s=smooth(clamp((t-phase*delay)/(1-delay),0,1)),e=Math.sin(Math.PI*s)*amount;
  const X=mix(x,b[j],s),Y=mix(y,b[j+1],s),Z=mix(z,b[j+2],s),angle=q.turn*e*(.35+.65*phase),c=Math.cos(angle),d=Math.sin(angle);
  out[j]=X*c-Y*d;out[j+1]=X*d+Y*c;out[j+2]=Z+q.lift*e*Math.sin(i/PHI+phase*Math.PI);
 }return out;
}
// Exact damped harmonic oscillator for a constant target, independent of timestep.
export function springStep(x,v,target,dt,omega=10,damping=.63){
 const a=omega*damping,b=omega*Math.sqrt(1-damping*damping),y=x-target,k=(v+a*y)/b,e=Math.exp(-a*dt),c=Math.cos(b*dt),s=Math.sin(b*dt);
 const q=y*c+k*s;return [target+e*q,e*(-a*q-y*b*s+k*b*c)];
}
const profiles=[ [13,.78,.45,2.4],[11,.72,.60,2.8],[9,.58,.80,3.1],[8,.48,1.0,3.5],[10,.62,.85,4.1],[7,.45,1.0,2.5] ];
export class ElasticField{
 constructor(){this.anchor=[0,0,0];this.delta=[0,0,0];this.velocity=[0,0,0];this.desired=[0,0,0];this.waves=[];this.active=false;this.energy=0;this.radius=1;this.profile=profiles[0];}
 begin(anchor,radius){if(this.active)this.release();this.anchor=Array.from(anchor);this.radius=radius;this.delta.fill(0);this.velocity.fill(0);this.desired.fill(0);this.active=true;}
 pull(desired){this.desired=Array.from(desired);}
 release(){if(!this.active)return;this.active=false;const strength=Math.hypot(...this.delta);if(strength>.04){const direction=this.delta.map(x=>x/strength);this.waves.push({anchor:[...this.anchor],direction,radius:this.radius,age:0,amp:Math.min(.9,strength*.34)*this.profile[2],speed:this.profile[3]});if(this.waves.length>3)this.waves.shift();}this.desired.fill(0);}
 clear(){this.active=false;this.delta.fill(0);this.velocity.fill(0);this.desired.fill(0);this.waves.length=0;this.energy=0;}
 step(dt,state,radius,ripple=1){const a=Math.floor(state),b=Math.min(5,a+1),s=smooth(state-a);this.profile=profiles[a].map((x,i)=>mix(x,profiles[b][i],s));if(this.active)this.radius=radius;for(let j=0;j<3;j++){[this.delta[j],this.velocity[j]]=springStep(this.delta[j],this.velocity[j],this.desired[j],dt,this.profile[0],this.profile[1]);}if(!this.active&&Math.hypot(...this.delta,...this.velocity)<.0001){this.delta.fill(0);this.velocity.fill(0);}for(const w of this.waves)w.age+=dt;this.waves=this.waves.filter(w=>w.age<2.7);this.energy=Math.hypot(...this.delta)+this.waves.reduce((s,w)=>s+w.amp*Math.exp(-w.age*2)*ripple,0);}
 // Local pull plus traveling, decaying wave fronts; no change to mathematical rest pose.
 offset(x,y,z,out,ripple=1){let dx=0,dy=0,dz=0;if(this.active||this.delta[0]||this.delta[1]||this.delta[2]){const ax=x-this.anchor[0],ay=y-this.anchor[1],az=z-this.anchor[2],f=Math.exp(-(ax*ax+ay*ay+az*az)/(2*this.radius*this.radius));dx=this.delta[0]*f;dy=this.delta[1]*f;dz=this.delta[2]*f;}if(ripple>0)for(const w of this.waves){const ax=x-w.anchor[0],ay=y-w.anchor[1],az=z-w.anchor[2],r=Math.hypot(ax,ay,az),d=r-w.speed*w.age,width=Math.max(.35,w.radius*.65),v=w.amp*ripple*Math.exp(-w.age*1.6-d*d/(2*width*width))*Math.sin(d/width*2.2)*Math.min(1,w.age*12)*Math.min(1,(2.7-w.age)*4);dx+=w.direction[0]*v;dy+=w.direction[1]*v;dz+=w.direction[2]*v;}out[0]=x+dx;out[1]=y+dy;out[2]=z+dz;return out;}
}
