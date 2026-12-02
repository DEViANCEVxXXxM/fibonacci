import {clamp} from './math.js';
const FOV=44*Math.PI/180;
export function basis(view){let {yaw,pitch}=view,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);return {right:[cy,0,-sy],up:[-sy*sp,cp,-cy*sp],forward:[sy*cp,sp,cy*cp]};}
const dot=(a,x,y,z)=>a[0]*x+a[1]*y+a[2]*z;
export function projection(view,w,h,x,y,z){let b=basis(view),depth=view.distance-dot(b.forward,x,y,z);let focal=h/(2*Math.tan(FOV/2));return [w/2+dot(b.right,x,y,z)*focal/depth,h/2-dot(b.up,x,y,z)*focal/depth,depth,focal/depth];}
export function planeDelta(view,w,h,dx,dy,depth){let b=basis(view),s=depth*2*Math.tan(FOV/2)/h;return b.right.map((v,i)=>s*(v*dx-b.up[i]*dy));}

export class CanvasRenderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');if(!this.ctx)throw Error('2D context unavailable');this.name='Canvas fallback';this.dpr=1;}
 resize(w,h,dpr){this.w=w;this.h=h;this.dpr=dpr;this.canvas.width=Math.max(1,Math.round(w*dpr));this.canvas.height=Math.max(1,Math.round(h*dpr));}
 render(frame,view){
  const {ctx:c,w,h,dpr}=this;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const col=frame.color,style=`rgb(${col.map(Math.round).join(',')})`,bright=`rgb(${col.map(v=>Math.min(255,Math.round(v*1.08+18))).join(',')})`;
  const b=basis(view),f=h/(2*Math.tan(FOV/2));const proj=(x,y,z)=>{let d=view.distance-dot(b.forward,x,y,z);return [w/2+dot(b.right,x,y,z)*f/d,h/2-dot(b.up,x,y,z)*f/d,d,f/d];};
  if(frame.glow>.001){const g=c.createRadialGradient(w*.5,h*.46,0,w*.5,h*.46,Math.max(w,h)*(.16+.2*frame.glow));g.addColorStop(0,`rgba(${col.map(Math.round).join(',')},${.04+.07*frame.glow})`);g.addColorStop(.45,`rgba(${col.map(Math.round).join(',')},${.015+.03*frame.glow})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);}
  c.strokeStyle=style;c.lineWidth=.65;
  for(const g of frame.guides){if(g.alpha<=.005)continue;c.globalAlpha=g.alpha;c.beginPath();let a=g.positions;for(let i=0;i<a.length;i+=6){let p=proj(a[i],a[i+1],a[i+2]),q=proj(a[i+3],a[i+4],a[i+5]);if(p[2]>.1&&q[2]>.1){c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);}}c.stroke();}
  for(const g of frame.live??[]){const a=g.positions;c.strokeStyle=g.color?`rgb(${g.color.map(Math.round).join(',')})`:style;c.lineWidth=.7;for(let i=0;i<a.length;i+=6){const opacity=g.opacity[i/3]*g.alpha;if(opacity<.005)continue;const p=proj(a[i],a[i+1],a[i+2]),q=proj(a[i+3],a[i+4],a[i+5]);if(p[2]>.1&&q[2]>.1){c.globalAlpha=opacity;c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();}}}
  const drawPoints=(positions,alpha,size,opacityScale,colorStyle,glowMul=0)=>{
   c.fillStyle=colorStyle;c.strokeStyle=colorStyle;
   for(let i=0;i<positions.length/3;i++){
    let p=proj(positions[i*3],positions[i*3+1],positions[i*3+2]);if(p[2]<.1||p[0]<-12||p[0]>w+12||p[1]<-12||p[1]>h+12)continue;
    let r=clamp(size*.5*p[3]/45,.5,5),a=clamp(alpha[i]*frame.brightness*(.55+.45*clamp(1-(p[2]-view.distance)/7,0,1))*opacityScale,0,1);
    if(a<=.002)continue;
    if(frame.spectral){const k=clamp((view.distance-p[2]+4)/8,0,1)*frame.spectral;c.fillStyle=c.strokeStyle=`rgb(${col.map((v,j)=>Math.round(v*(1-k*.65)+[170,225,255][j]*k*.65)).join(',')})`;}
    if(glowMul>0){c.globalAlpha=a*glowMul;c.beginPath();c.arc(p[0],p[1],r*(2.2+frame.glow*2.2),0,Math.PI*2);c.fill();c.fillStyle=colorStyle;c.strokeStyle=colorStyle;}
    c.globalAlpha=a;
    c.beginPath();
    if(frame.glyph===1){c.arc(p[0],p[1],r*1.2,0,Math.PI*2);c.lineWidth=Math.max(.6,r*.4);c.stroke();}
    else if(frame.glyph===2){c.moveTo(p[0]-r*1.3,p[1]);c.lineTo(p[0]+r*1.3,p[1]);c.moveTo(p[0],p[1]-r*1.3);c.lineTo(p[0],p[1]+r*1.3);c.lineWidth=.8;c.stroke();}
    else {c.arc(p[0],p[1],r,0,Math.PI*2);c.fill();}
   }
  };
  if(frame.echo?.positions) drawPoints(frame.echo.positions,frame.echo.alpha,frame.size*1.08,frame.echo.opacityScale??.25,bright,Math.max(.12,frame.glow*.35));
  drawPoints(frame.positions,frame.alpha,frame.size,1,style,frame.glow*.28);
  c.globalAlpha=1;
 }
}

function makePointMaterial(T,opacityScale=.1){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:T.NormalBlending,uniforms:{uColor:{value:new T.Color()},uSize:{value:3},uDpr:{value:1},uBrightness:{value:1},uGlyph:{value:0},uSpectral:{value:0},uGlow:{value:.1},uOpacityScale:{value:opacityScale}},vertexShader:`attribute float aAlpha; varying float vAlpha,vDepth; uniform float uSize,uDpr,uGlyph; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(uSize*uDpr*12./max(1.,-p.z)*(uGlyph>0.5?1.5:1.),1.,(uGlyph>0.5?17.:13.)*uDpr);vDepth=clamp((16.+p.z)/8.,0.,1.);vAlpha=aAlpha*(.65+.35*clamp((14.+p.z)/7.,0.,1.));}`,
 fragmentShader:`uniform vec3 uColor;uniform float uBrightness,uGlyph,uSpectral,uGlow,uOpacityScale;varying float vAlpha,vDepth;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float edge=1.-smoothstep(.34,.5,d);float core=1.-smoothstep(.0,.25,d);if(uGlyph>0.5&&uGlyph<1.5)edge=(1.-smoothstep(.42,.5,d))*smoothstep(.22,.32,d);else if(uGlyph>1.5)edge=(1.-smoothstep(.045,.14,min(abs(p.x),abs(p.y))))*(1.-smoothstep(.38,.5,max(abs(p.x),abs(p.y))));float halo=(1.-smoothstep(.18,.5,d))*uGlow;vec3 col=mix(uColor,vec3(.66,.88,1.),vDepth*uSpectral*.65);vec3 finalColor=mix(col,vec3(1.),core*.28+halo*.08);float alpha=clamp(vAlpha*uBrightness*(edge+halo*.55)*uOpacityScale,0.,1.);gl_FragColor=vec4(finalColor,alpha);}`});
}

export class ThreeRenderer{
 constructor(canvas,T){
  this.T=T;this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!this.renderer.capabilities.isWebGL2)throw Error('WebGL 2 required');
  this.renderer.setClearColor(0x000000,0);this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(44,1,.1,100);
  this.geo=new T.BufferGeometry();this.material=makePointMaterial(T,1);this.points=new T.Points(this.geo,this.material);this.points.frustumCulled=false;this.scene.add(this.points);
  this.ghostGeo=new T.BufferGeometry();this.ghostMaterial=makePointMaterial(T,.2);this.ghostPoints=new T.Points(this.ghostGeo,this.ghostMaterial);this.ghostPoints.frustumCulled=false;this.scene.add(this.ghostPoints);
  this.lines=Array.from({length:2},()=>{let l=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({transparent:true,opacity:0,depthWrite:false}));l.frustumCulled=false;this.scene.add(l);return l;});
  this.liveLines=Array.from({length:5},()=>{const l=new T.LineSegments(new T.BufferGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uColor:{value:new T.Color()},uOpacity:{value:0}},vertexShader:`attribute float aOpacity; varying float vOpacity; void main(){vOpacity=aOpacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 uColor;uniform float uOpacity;varying float vOpacity;void main(){gl_FragColor=vec4(uColor,vOpacity*uOpacity);}`}));l.frustumCulled=false;this.scene.add(l);return l;});
  this.name='WebGL 2';
 }
 resize(w,h,dpr){this.w=w;this.h=h;this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.material.uniforms.uDpr.value=dpr;this.ghostMaterial.uniforms.uDpr.value=dpr;}
 #updateGeometry(geo,positions,alpha){
  const T=this.T;let a=geo.getAttribute('position');if(!a||a.array.length!==positions.length){geo.dispose();geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions.slice ? positions.slice() : new Float32Array(positions),3).setUsage(T.DynamicDrawUsage));geo.setAttribute('aAlpha',new T.BufferAttribute(alpha.slice ? alpha.slice() : new Float32Array(alpha),1).setUsage(T.DynamicDrawUsage));}
  else {a.array.set(positions);a.needsUpdate=true;let aa=geo.getAttribute('aAlpha');aa.array.set(alpha);aa.needsUpdate=true;}
  return geo;
 }
 render(frame,view){
  const T=this.T,b=basis(view);this.camera.position.set(...b.forward.map(v=>v*view.distance));this.camera.up.set(...b.up);this.camera.lookAt(0,0,0);
  this.geo=this.#updateGeometry(this.geo,frame.positions,frame.alpha);this.points.geometry=this.geo;
  const color=frame.color.map(v=>v/255);for(const mat of [this.material,this.ghostMaterial]){mat.uniforms.uColor.value.setRGB(...color);mat.uniforms.uGlyph.value=frame.glyph??0;mat.uniforms.uSpectral.value=frame.spectral??0;mat.uniforms.uGlow.value=frame.glow??0;}
  this.material.uniforms.uSize.value=frame.size;this.material.uniforms.uBrightness.value=frame.brightness;
  if(frame.echo?.positions){this.ghostGeo=this.#updateGeometry(this.ghostGeo,frame.echo.positions,frame.echo.alpha);this.ghostPoints.geometry=this.ghostGeo;this.ghostPoints.visible=true;this.ghostMaterial.uniforms.uSize.value=frame.size*1.05;this.ghostMaterial.uniforms.uBrightness.value=Math.max(.2,frame.brightness*.82);this.ghostMaterial.uniforms.uOpacityScale.value=frame.echo.opacityScale??.22;}
  else this.ghostPoints.visible=false;
  for(let i=0;i<2;i++){let l=this.lines[i],g=frame.guides[i];l.visible=!!g&&g.alpha>.005;if(!l.visible)continue;if(l.userData.source!==g.positions){l.geometry.dispose();l.geometry=new T.BufferGeometry();l.geometry.setAttribute('position',new T.BufferAttribute(g.positions,3));l.userData.source=g.positions;}l.material.color.setRGB(...color);l.material.opacity=g.alpha;}
  for(let i=0;i<this.liveLines.length;i++){const l=this.liveLines[i],g=frame.live?.[i];l.visible=!!g&&g.positions.length>0&&g.alpha>.005;if(!l.visible)continue;const a=l.geometry.getAttribute('position');if(!a||a.array.length!==g.positions.length){l.geometry.dispose();l.geometry=new T.BufferGeometry();l.geometry.setAttribute('position',new T.BufferAttribute(g.positions.slice(),3).setUsage(T.DynamicDrawUsage));l.geometry.setAttribute('aOpacity',new T.BufferAttribute(g.opacity.slice(),1).setUsage(T.DynamicDrawUsage));}else{a.array.set(g.positions);a.needsUpdate=true;const o=l.geometry.getAttribute('aOpacity');o.array.set(g.opacity);o.needsUpdate=true;}l.material.uniforms.uColor.value.setRGB(...(g.color?g.color.map(v=>v/255):color));l.material.uniforms.uOpacity.value=g.alpha;}
  this.renderer.render(this.scene,this.camera);
 }
}
