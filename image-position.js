// Alignment within the overflow, stored independently for each image/view.
function positionedImageRect(frame,size,position){
  const x=size.w>frame.w+1e-6?(position?.x??.5):.5,y=size.h>frame.h+1e-6?(position?.y??.5):.5;
  return{x:frame.x+(frame.w-size.w)*x,y:frame.y+(frame.h-size.h)*y,w:size.w,h:size.h};
}
function canPanImage(s){return !!s?.image&&(s.rect.w>s.w+1e-6||s.rect.h>s.h+1e-6);}
let imagePanGesture=null;
function moveImageInFrame(cardId,materialId,dx,dy,origin){
  const s=findImageSlot(cardId,materialId);if(!canPanImage(s))return;const r=origin||s.rect,old=s.m.imagePosition||{x:.5,y:.5};
  const position={x:s.rect.w>s.w+1e-6?Math.max(0,Math.min(1,(r.x+dx-s.x)/(s.w-s.rect.w))):old.x,y:s.rect.h>s.h+1e-6?Math.max(0,Math.min(1,(r.y+dy-s.y)/(s.h-s.rect.h))):old.y};
  if(Math.abs(position.x-old.x)<1e-8&&Math.abs(position.y-old.y)<1e-8)return;if(!imagePanGesture)projectHistory.push('调整裁切位置');s.m.imagePosition=position;render();localProject.request();
}
function startImagePan(e,cardId,materialId,hit){
  if(e.button!==0||state.tool!=='select'||studioSpace||imageResizeGesture||imagePanGesture)return;
  const s=findImageSlot(cardId,materialId);if(!canPanImage(s)||!pointInImage(point(e),state.imageRects.get(materialId))||findAnnotation(point(e))>=0)return;
  if(!finishTextEditor())return;e.preventDefault();selectDirectCard(cardId);
  imagePanGesture={before:projectHistory.capture(),cardId,materialId,material:s.m,original:s.m.imagePosition?{...s.m.imagePosition}:undefined,origin:{...s.rect},startX:e.clientX,startY:e.clientY,pointerId:e.pointerId,hit,active:false,last:null,frame:0};
  hit.setPointerCapture(e.pointerId);const gesture=imagePanGesture;hit.addEventListener('lostpointercapture',()=>{if(imagePanGesture===gesture&&!gesture.active)finishImagePan(true);},{once:true});
}
function applyImagePanPointer(e){const g=imagePanGesture;if(!g?.active)return;const scale=canvas.clientWidth/W;moveImageInFrame(g.cardId,g.materialId,(e.clientX-g.startX)/scale,(e.clientY-g.startY)/scale,g.origin);}
function finishImagePan(cancel=false){
  const g=imagePanGesture;if(!g)return;imagePanGesture=null;if(g.frame)cancelAnimationFrame(g.frame);
  if(cancel){if(g.original===undefined)delete g.material.imagePosition;else g.material.imagePosition=g.original;}
  const capture=$('imagePanCapture');capture.hidden=true;if(capture.hasPointerCapture(g.pointerId))capture.releasePointerCapture(g.pointerId);if(g.hit.hasPointerCapture(g.pointerId))g.hit.releasePointerCapture(g.pointerId);
  if(g.active){if(!cancel&&JSON.stringify(g.original)!==JSON.stringify(g.material.imagePosition))projectHistory.push('调整裁切位置',g.before);render();localProject.request(true);}
}
function syncImagePositionUI(){const guide=$('imagePanGuide');if(!guide)return;guide.hidden=!imagePanGesture?.active;if(imagePanGesture?.active){const s=findImageSlot(imagePanGesture.cardId,imagePanGesture.materialId);if(s)placeDirect(guide,{x:s.x,y:s.y,w:s.w,h:s.h});}}
function bindImagePan(hit,c,s){
  if(!canPanImage(s))return;hit.dataset.canPan='true';hit.title='按住拖动调整裁切位置；方向键微调';hit.setAttribute('aria-description','可在固定图片框内拖动；方向键移动图片，Shift 加速。');
  hit.addEventListener('pointerdown',e=>startImagePan(e,c.id,s.m.id,hit));
  hit.addEventListener('keydown',e=>{const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!direction)return;e.preventDefault();e.stopPropagation();const step=e.shiftKey?24:6;moveImageInFrame(c.id,s.m.id,direction[0]*step,direction[1]*step);document.querySelector('.direct-image[data-material-id="'+s.m.id+'"] .direct-image-hit')?.focus({preventScroll:true});});
}
function setupImagePosition(){
  const capture=document.createElement('div');capture.id='imagePanCapture';capture.hidden=true;capture.setAttribute('aria-hidden','true');document.body.append(capture);
  const guide=document.createElement('div');guide.id='imagePanGuide';guide.hidden=true;guide.textContent='拖动调整裁切位置';guide.setAttribute('aria-hidden','true');$('paper').append(guide);
  window.addEventListener('pointermove',e=>{
    const g=imagePanGesture;if(!g||e.pointerId!==g.pointerId)return;
    if(!g.active){if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<4)return;g.active=true;state.selected=-1;document.querySelectorAll('[popover]:popover-open').forEach(el=>el.hidePopover());capture.hidden=false;capture.setPointerCapture(g.pointerId);syncDirectEditor();}
    e.preventDefault();e.stopImmediatePropagation();g.last={clientX:e.clientX,clientY:e.clientY};if(!g.frame)g.frame=requestAnimationFrame(()=>{g.frame=0;if(imagePanGesture===g)applyImagePanPointer(g.last);});
  },true);
  window.addEventListener('pointerup',e=>{const g=imagePanGesture;if(!g||e.pointerId!==g.pointerId)return;if(g.active){e.preventDefault();e.stopImmediatePropagation();applyImagePanPointer(e);}finishImagePan();},true);
  window.addEventListener('pointercancel',e=>{if(imagePanGesture&&e.pointerId===imagePanGesture.pointerId)finishImagePan(true);},true);
  capture.onlostpointercapture=()=>finishImagePan(true);
  document.addEventListener('keydown',e=>{if(imagePanGesture&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finishImagePan(true);}},true);
  window.addEventListener('blur',()=>finishImagePan(true));window.addEventListener('resize',()=>finishImagePan(true));
}
