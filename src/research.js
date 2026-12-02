import {PHI,TAU,clamp,mix,smooth,fib} from './math.js';
// Research layers are presentation-only; none modifies the mathematical rest fields.
export const researchModes=['auto','off','flow','structure','traces','hybrid'];
const cues=[[.10,0,.0,.15],[.12,0,.08,.35],[.44,0,.42,.55],[.22,.86,.24,.52],[.28,.80,.22,.85],[.56,0,.70,.65]];
export function researchWeights(mode,state,cinematic,intensity=1){
 const i=Math.floor(clamp(state,0,5)),j=Math.min(5,i+1),s=smooth(clamp(state-i,0,1));
 let v=mode==='auto'?(cinematic?cues[i].map((x,k)=>mix(x,cues[j][k],s)):[0,0,0,0]):({off:[0,0,0,0],flow:[1,0,.12,.55],structure:[0,1,0,.5],traces:[.35,0,1,.25],hybrid:[.65,.78,.72,1]})[mode]??[0,0,0,0];
 return {flow:v[0]*intensity,structure:v[1]*intensity,trails:v[2]*intensity,dimension:v[3]*intensity};
}
// Smooth, bounded analytic displacement: differential swirl, radial wave, axial shear.
export function flowPoint(x,y,z,time,state,amount,out){
 if(amount<=0){out[0]=x;out[1]=y;out[2]=z;return out;}
 const r=Math.hypot(x,y),phase=time*.92-state*.74;
 const swirl=amount*(.16*Math.sin(phase+r*1.15)+.09*Math.cos(z*1.4-phase));
 const c=Math.cos(swirl),s=Math.sin(swirl),radial=1+amount*.065*Math.sin(r*2.2-phase*1.6);
 out[0]=(x*c-y*s)*radial;out[1]=(x*s+y*c)*radial;out[2]=z+amount*.28*Math.sin(r*1.65-phase)*Math.cos(Math.atan2(y,x)*2+phase);return out;
}
// An artistic bridge, zero displacement at both endpoints, independent of scrub direction.
export function dimensionBridge(positions,t,index,amount){
 if(amount<=0||t<=0||t>=1||index<0||index>4)return positions;
 const e=Math.sin(Math.PI*t)**2*amount,n=positions.length/3;
 for(let i=0;i<n;i++){const j=i*3,x=positions[j],y=positions[j+1],z=positions[j+2],r=Math.hypot(x,y),u=(i+.5)/n;
  if(index===3){const bend=e*.42*y,c=Math.cos(bend),s=Math.sin(bend);positions[j+1]=y*c-z*s;positions[j+2]=y*s+z*c+e*.62*Math.cos(r);}
  else if(index===2){positions[j+2]=z+e*.88*Math.sin(r*1.4-u*TAU);}
  else if(index===4){const turn=e*.48*Math.sin(r*1.3+u*TAU),c=Math.cos(turn),s=Math.sin(turn);positions[j]=x*c-z*s;positions[j+2]=x*s+z*c;}
  else {positions[j+2]=z+e*.6*Math.sin(x*1.1+y*.64+index*1.4);}
 }
 return positions;
}
// Consecutive Fibonacci index strides expose the two parastichy families at the current density.
export function parastichyStrides(n){const target=Math.sqrt(n);let k=2;while(k+1<fib.length-1&&fib[k+1]<=target)k++;return [fib[k],fib[k+1]];}
export function familyEdges(n,stride,limit=3000){const step=Math.max(1,Math.ceil((n-stride)/limit)),out=[];for(let i=0;i+stride<n;i+=step)out.push(i,i+stride);return new Uint32Array(out);}
export function familySegments(edges,positions,alpha,out=new Float32Array(edges.length*3),opacity=new Float32Array(edges.length)){
 for(let k=0;k<edges.length;k+=2){const a=edges[k],b=edges[k+1],j=a*3,l=b*3,d=Math.hypot(positions[j]-positions[l],positions[j+1]-positions[l+1],positions[j+2]-positions[l+2]);const o=Math.min(alpha[a],alpha[b])*clamp((2.4-d)/1.6,0,1);for(let q=0;q<2;q++){const m=edges[k+q]*3;out.set(positions.subarray(m,m+3),(k+q)*3);opacity[k+q]=o;}}return {positions:out,opacity};
}
// Real history (not an afterimage): time-sampled positions of a bounded subset of particles.
export class TemporalTraces{
 constructor(max=240,depth=9,interval=.085){this.max=max;this.depth=depth;this.interval=interval;this.clear();}
 clear(){this.history=[];this.indices=[];this.elapsed=0;this.count=0;this.out=null;this.opacity=null;}
 sample(positions,alpha,dt){const n=alpha.length;if(n!==this.count){this.clear();this.count=n;const step=Math.max(1,Math.ceil(n/this.max));for(let i=0;i<n;i+=step)this.indices.push(i);const length=this.indices.length*(this.depth-1)*2;this.out=new Float32Array(length*3);this.opacity=new Float32Array(length);}
  this.elapsed+=Math.max(0,dt);if(this.history.length&&this.elapsed<this.interval)return;this.elapsed%=this.interval;
  const p=new Float32Array(this.indices.length*3),a=new Float32Array(this.indices.length);for(let i=0;i<this.indices.length;i++){const j=this.indices[i];p.set(positions.subarray(j*3,j*3+3),i*3);a[i]=alpha[j];}this.history.unshift({p,a});if(this.history.length>this.depth)this.history.pop();}
 segments(){if(!this.out)return {positions:new Float32Array(0),opacity:new Float32Array(0)};let k=0;for(let h=0;h+1<this.history.length;h++){const a=this.history[h],b=this.history[h+1],fade=(1-h/(this.depth-1))**1.7;for(let i=0;i<this.indices.length;i++){const j=i*3,d=Math.hypot(a.p[j]-b.p[j],a.p[j+1]-b.p[j+1],a.p[j+2]-b.p[j+2]);const o=Math.min(a.a[i],b.a[i])*fade*clamp(d/.025,0,1)*clamp((1.4-d)/.8,0,1);this.out.set(a.p.subarray(j,j+3),k*3);this.out.set(b.p.subarray(j,j+3),(k+1)*3);this.opacity[k]=o;this.opacity[k+1]=o*.82;k+=2;}}this.opacity.fill(0,k);return {positions:this.out,opacity:this.opacity};}
}
// Discrete sampling tiers with hysteresis; base count is always restored when disabled.
export function detailTier(zoom,previous=0){if(previous===2)return zoom<1.55?(zoom<1.14?0:1):2;if(previous===1)return zoom>1.7?2:zoom<1.14?0:1;return zoom>1.7?2:zoom>1.25?1:0;}
export function detailCount(base,tier,quality='auto'){return Math.min(6765,Math.round(base*([1,1.25,1.6][quality==='low'?0:clamp(tier,0,2)]??1)));}
