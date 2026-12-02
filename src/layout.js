// Pure safe-area calculation, shared by tests and live DOM measurement.
export function safeLayout({width,height,gutter=18,gap=16,headerBottom=74,dockHeight=44,leftEdge=0,rightEdge=width,helpRight=0,hidden=false}){
 const top=Math.max(gutter,Math.ceil(headerBottom)+gap),bottom=Math.ceil(dockHeight)+gutter+gap;
 let left=leftEdge>0?Math.ceil(leftEdge)+gap:gutter,right=rightEdge<width?Math.ceil(width-rightEdge)+gap:gutter;
 if(width-left-right<160){left=gutter;right=gutter;}
 if(hidden){left=right=0;}
 const center=(left+width-right)/2, safeHalf=Math.max(0,Math.min(center-Math.max(gutter,helpRight?helpRight+gap:gutter),width-gutter-center));
 const dockMax=Math.max(1,Math.min(width-2*gutter,width-left-right,safeHalf*2));
 return {left,right,top:Math.min(top,Math.max(gutter,height-bottom-80)),bottom,center,dockMax};
}
export function installLayout(){
 const body=document.body,root=document.documentElement,stage=document.querySelector('#stage'),dock=document.querySelector('#cam-dock');
 const hud=document.querySelector('.hud-overlay'),caption=document.querySelector('.scene-caption'),inspector=document.querySelector('#inspector');
 let pending=false,previous='';
 const visible=el=>el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().width>0;
 function measure(){pending=false;const width=root.clientWidth,height=root.clientHeight;const hidden=body.classList.contains('ui-hidden');
  const style=getComputedStyle(root),gutter=parseFloat(style.getPropertyValue('--f-gutter'))||18,gap=parseFloat(style.getPropertyValue('--f-gap'))||16;
  const header=[...document.querySelectorAll('.top-bar, .brand-group, .top-actions')].filter(visible).map(x=>x.getBoundingClientRect().bottom);
  const leftEdge=width>=1200&&visible(hud)?Math.max(hud.getBoundingClientRect().right,visible(caption)?caption.getBoundingClientRect().right:0):0;
  const rightEdge=width>1030&&!inspector.classList.contains('collapsed')&&visible(inspector)?width-gutter-inspector.getBoundingClientRect().width:width;
  const help=document.querySelector('.ds-help');const helpRight=visible(help)?help.getBoundingClientRect().right:0;
  const l=safeLayout({width,height,gutter,gap,headerBottom:Math.max(gutter,...header),dockHeight:dock.getBoundingClientRect().height||44,leftEdge,rightEdge,helpRight,hidden});
  const captionTop=l.top+(visible(hud)?hud.getBoundingClientRect().height+gap:0);
  const vals={'--f-left':l.left,'--f-right':l.right,'--f-top':l.top,'--f-bottom':l.bottom,'--f-dock-center':l.center,'--f-dock-max':l.dockMax,'--f-caption-top':captionTop,'--f-glow-w':Math.max(320,(width-l.left-l.right)*.64),'--f-glow-h':Math.max(260,(height-l.top-l.bottom)*.78)};
  const key=JSON.stringify(vals);if(key!==previous){previous=key;for(const [k,v] of Object.entries(vals))root.style.setProperty(k,`${v}px`);}
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(measure);}}
 const observer=new ResizeObserver(schedule);for(const el of [root,stage,dock,hud,caption,inspector,...document.querySelectorAll('.top-bar,.brand-group,.top-actions')])if(el)observer.observe(el);
 const mutation=new MutationObserver(schedule);mutation.observe(body,{attributes:true,attributeFilter:['class']});mutation.observe(inspector,{attributes:true,attributeFilter:['class']});
 addEventListener('resize',schedule);document.fonts?.ready.then(schedule);schedule();return schedule;
}
