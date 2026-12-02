import {clamp,mix,smooth} from './math.js';
export const renderModes={
 points:{glyph:0,topology:0,spectral:0,glow:.14,ghost:0},
 lattice:{glyph:1,topology:.52,spectral:.08,glow:.2,ghost:0},
 signal:{glyph:2,topology:.25,spectral:.65,glow:.22,ghost:.04},
 veil:{glyph:0,topology:.12,spectral:.4,glow:.46,ghost:.22},
 constellation:{glyph:1,topology:.74,spectral:.2,glow:.18,ghost:.06}
};

export function buildTopology(field,radius=.48){
 const grid=new Map(),n=field.length/3,cell=radius;
 const key=(x,y,z)=>`${x},${y},${z}`;
 const coords=i=>[Math.floor(field[i*3]/cell),Math.floor(field[i*3+1]/cell),Math.floor(field[i*3+2]/cell)];
 for(let i=0;i<n;i++){const k=key(...coords(i));if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);} 
 const edges=[],seen=new Set(),r2=radius*radius;
 for(let i=0;i<n;i++){
  const [x,y,z]=coords(i),j=i*3;let best=-1,bestD=r2;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
   const bucket=grid.get(key(x+dx,y+dy,z+dz));if(!bucket)continue;
   const stride=Math.max(1,Math.ceil(bucket.length/48));
   for(let k=i%stride;k<bucket.length;k+=stride){const h=bucket[k];if(h===i)continue;const q=h*3,d=(field[j]-field[q])**2+(field[j+1]-field[q+1])**2+(field[j+2]-field[q+2])**2;if(d>1e-9&&d<bestD){bestD=d;best=h;}}
  }
  if(best>=0){const a=Math.min(i,best),b=Math.max(i,best),k=a*n+b;if(!seen.has(k)){seen.add(k);edges.push(a,b);}}
 }
 return new Uint32Array(edges);
}

export function topologySegments(edges,positions,alpha,out=new Float32Array(edges.length*3),opacity=new Float32Array(edges.length)){
 for(let k=0;k<edges.length;k+=2){
  const a=edges[k],b=edges[k+1],visibility=Math.min(alpha[a],alpha[b]);
  const d=Math.hypot(positions[a*3]-positions[b*3],positions[a*3+1]-positions[b*3+1],positions[a*3+2]-positions[b*3+2]);
  const v=visibility*clamp(1-(d-.55)/1.2,0,1);
  for(let q=0;q<2;q++){const i=edges[k+q],j=i*3,h=(k+q)*3;out[h]=positions[j];out[h+1]=positions[j+1];out[h+2]=positions[j+2];opacity[k+q]=v;}
 }
 return {positions:out,opacity};
}

const cameras=[[.19,.12,1],[.06,.06,1.02],[.03,.04,1.08],[.12,.28,1.05],[.72,.25,.93],[.48,.35,1.02]];
export function directorPose(state){
 const a=Math.floor(clamp(state,0,5)),b=Math.min(5,a+1),t=smooth(clamp(state-a,0,1));
 return {yaw:mix(cameras[a][0],cameras[b][0],t),pitch:mix(cameras[a][1],cameras[b][1],t),zoom:mix(cameras[a][2],cameras[b][2],t)};
}

const cues=[
 {style:'points',xray:false,recursive:false,topology:0,connections:.55,glow:.16,ghost:0,guidePulse:.18},
 {style:'constellation',xray:false,recursive:false,topology:.55,connections:.72,glow:.18,ghost:.02,guidePulse:.24},
 {style:'signal',xray:true,recursive:false,topology:.28,connections:.55,glow:.24,ghost:.05,guidePulse:.26},
 {style:'veil',xray:false,recursive:false,topology:.18,connections:.42,glow:.42,ghost:.2,guidePulse:.16},
 {style:'constellation',xray:false,recursive:false,topology:.72,connections:.75,glow:.2,ghost:.06,guidePulse:.28},
 {style:'veil',xray:false,recursive:true,topology:.12,connections:.36,glow:.38,ghost:.3,guidePulse:.2}
];

export function cinematicState(time,tempo=1){
 const chapterDwell=7.2/Math.max(.35,tempo),bridge=2.6/Math.max(.35,tempo),total=6*(chapterDwell+bridge);
 let t=((time%total)+total)%total;
 for(let i=0;i<6;i++){
  if(t<chapterDwell){
   const local=t/chapterDwell;const pulse=.5-.5*Math.cos(local*Math.PI*2);
   return {state:i,chapter:i,next:(i+1)%6,progress:0,pulse,hold:true,...cues[i]};
  }
  t-=chapterDwell;
  if(t<bridge){
   const progress=smooth(t/bridge),next=(i+1)%6;
   const a=cues[i],b=cues[next],mixFlag=key=>progress<.5?a[key]:b[key];
   return {state:i===5?5*(1-progress):i+progress,chapter:i,next,progress,pulse:Math.sin(progress*Math.PI)**2,hold:false,
    style:mixFlag('style'),xray:mixFlag('xray'),recursive:mixFlag('recursive'),
    topology:mix(a.topology,b.topology,progress),connections:mix(a.connections,b.connections,progress),
    glow:mix(a.glow,b.glow,progress),ghost:mix(a.ghost,b.ghost,progress),guidePulse:mix(a.guidePulse,b.guidePulse,progress)};
  }
  t-=bridge;
 }
 return {state:0,chapter:0,next:1,progress:0,pulse:0,hold:true,...cues[0]};
}
