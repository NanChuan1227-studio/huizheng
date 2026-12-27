// Display size only: retain the original Blob and normalized crop/annotation data.
function imageDisplaySize(image,crop,columnWidth,baseHeight,requested=1){
  const iw=image.width*(crop?.w||1),ih=image.height*(crop?.h||1),fit=Math.min(columnWidth/iw,baseHeight/ih);
  const baseWidth=iw*fit,baseImageHeight=ih*fit,maxScale=2;
  const scale=Math.max(.25,Math.min(maxScale,Number.isFinite(requested)?requested:1));
  return {baseWidth,baseImageHeight,baseHeight,maxScale,scale,w:baseWidth*scale,h:baseImageHeight*scale,frameHeight:baseHeight};
}
function visibleImageRect(r){if(!r.clip)return {x:r.x,y:r.y,w:r.w,h:r.h};const x=Math.max(r.x,r.clip.x),y=Math.max(r.y,r.clip.y);return{x,y,w:Math.max(0,Math.min(r.x+r.w,r.clip.x+r.clip.w)-x),h:Math.max(0,Math.min(r.y+r.h,r.clip.y+r.clip.h)-y)};}
function pointInImage(p,r){return p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h&&(!r.clip||p.x>=r.clip.x&&p.x<=r.clip.x+r.clip.w&&p.y>=r.clip.y&&p.y<=r.clip.y+r.clip.h);}
function clipSegmentToRect(p,q,r,padding=0){
  const dx=q.x-p.x,dy=q.y-p.y;let low=0,high=1;
  for(const [direction,distance]of [[-dx,p.x-r.x+padding],[dx,r.x+r.w+padding-p.x],[-dy,p.y-r.y+padding],[dy,r.y+r.h+padding-p.y]]){
    if(direction===0){if(distance<0)return null;continue;}const t=distance/direction;if(direction<0)low=Math.max(low,t);else high=Math.min(high,t);if(low>high)return null;
  }
  return[{x:p.x+low*dx,y:p.y+low*dy},{x:p.x+high*dx,y:p.y+high*dy}];
}
let imageResizeGesture=null,imageSizeTarget=null;
function findImageSlot(cardId,materialId){return state.reportLayouts?.find(l=>l.card.id===cardId)?.slots.find(s=>s.m.id===materialId&&s.image);}
// A virtual centered corner keeps scaling responsive even at a panned/clipped edge.
function imageHandlePoint(s,scale=s.size.scale){return{x:s.x+s.w/2+s.size.baseWidth*scale/2,y:s.y+s.h/2+s.size.baseImageHeight*scale/2};}
function updateImageScale(cardId,materialId,value){
  const s=findImageSlot(cardId,materialId);if(!s)return;
  const scale=Math.max(.25,Math.min(s.size.maxScale,Math.round(value*100)/100));if(!Number.isFinite(scale)||Math.abs(scale-s.size.scale)<1e-8)return;
  if(!imageResizeGesture)projectHistory.push('调整图片大小');s.m.imageScale=scale;render();localProject.request();
}
function closestImageScale(s,p){
  const ox=s.x+s.w/2,oy=s.y+s.h/2,dx=s.size.baseWidth/2,dy=s.size.baseImageHeight/2;
  return Math.max(.25,Math.min(s.size.maxScale,((p.x-ox)*dx+(p.y-oy)*dy)/(dx*dx+dy*dy)));
}
function startImageResize(e,cardId,materialId){
  if(e.button!==0||imageResizeGesture||!finishTextEditor())return;e.preventDefault();e.stopPropagation();
  const s=findImageSlot(cardId,materialId);if(!s)return;selectDirectCard(cardId);state.selected=-1;
  document.querySelectorAll('[popover]:popover-open').forEach(el=>el.hidePopover());const p=point(e),handle=imageHandlePoint(s);
  imageResizeGesture={before:projectHistory.capture(),cardId,materialId,original:s.m.imageScale,material:s.m,pointerId:e.pointerId,offset:{x:p.x-handle.x,y:p.y-handle.y},frame:0,last:null};
  const capture=$('imageResizeCapture');capture.hidden=false;capture.setPointerCapture(e.pointerId);syncDirectEditor();
}
function applyImageResizePointer(e){
  const g=imageResizeGesture;if(!g)return;const s=findImageSlot(g.cardId,g.materialId);if(!s)return;
  const p=point(e);updateImageScale(g.cardId,g.materialId,closestImageScale(s,{x:p.x-g.offset.x,y:p.y-g.offset.y}));
}
function finishImageResize(cancel=false){
  const g=imageResizeGesture;if(!g)return;if(g.frame)cancelAnimationFrame(g.frame);
  if(cancel){if(g.original===undefined)delete g.material.imageScale;else g.material.imageScale=g.original;}
  if(!cancel&&g.original!==g.material.imageScale)projectHistory.push('调整图片大小',g.before);imageResizeGesture=null;$('imageResizeCapture').hidden=true;
  if($('imageResizeCapture').hasPointerCapture(g.pointerId))$('imageResizeCapture').releasePointerCapture(g.pointerId);
  render();localProject.request(true);
}
function addImageResizeHandle(container,c,s){
  if(!s.image)return;const button=document.createElement('button');button.type='button';button.className='image-resize-handle';button.dataset.materialId=s.m.id;button.setAttribute('role','slider');button.setAttribute('aria-label','调整图片大小');button.setAttribute('aria-valuemin','25');button.setAttribute('aria-valuemax',String(Math.round(s.size.maxScale*100)));button.setAttribute('aria-valuenow',String(Math.round(s.size.scale*100)));button.setAttribute('aria-valuetext',Math.round(s.size.scale*100)+'%');button.title='拖动等比例缩放；方向键微调，Enter 输入比例';
  const r=visibleImageRect(state.imageRects.get(s.m.id)),scale=canvas.clientWidth/W;button.style.left=(r.x+r.w)*scale-9+'px';button.style.top=(r.y+r.h)*scale-9+'px';button.onpointerdown=e=>startImageResize(e,c.id,s.m.id);
  button.onclick=e=>{e.preventDefault();if(!e.detail)openImageSize(c.id,s.m.id,button);};
  button.onkeydown=e=>{let value=s.size.scale;const step=e.shiftKey ? .1 : .01;if(['ArrowLeft','ArrowDown'].includes(e.key))value-=step;else if(['ArrowRight','ArrowUp'].includes(e.key))value+=step;else if(e.key==='Home')value=.25;else if(e.key==='End')value=s.size.maxScale;else return;e.preventDefault();e.stopPropagation();updateImageScale(c.id,s.m.id,value);document.querySelector('.image-resize-handle[data-material-id="'+s.m.id+'"]').focus({preventScroll:true});};container.append(button);
}
function syncImageResizeUI(){
  const guide=$('imageResizeGuide');if(!guide)return;guide.hidden=!imageResizeGesture;
  if(imageResizeGesture){const s=findImageSlot(imageResizeGesture.cardId,imageResizeGesture.materialId),r=state.imageRects.get(imageResizeGesture.materialId);if(s&&r){placeDirect(guide,visibleImageRect(r));guide.textContent=Math.round(s.size.scale*100)+'%';}}
  if(imageSizeTarget&&$('imageSizePopover').matches(':popover-open')){
    const s=findImageSlot(imageSizeTarget.cardId,imageSizeTarget.materialId);if(!s){$('imageSizePopover').hidePopover();return;}
    for(const id of ['imageSizeRange','imageSizePercent']){const input=$(id);input.max=String(Math.round(s.size.maxScale*100));if(id==='imageSizeRange'||document.activeElement!==input)input.value=String(Math.round(s.size.scale*100));}
    $('imageSizeValue').textContent=Math.round(s.size.scale*100)+'%';$('resetImageSize').disabled=s.m.imageScale===undefined||s.m.imageScale===1;$('centerImage').disabled=!s.m.imagePosition||Math.abs(s.m.imagePosition.x-.5)<1e-8&&Math.abs(s.m.imagePosition.y-.5)<1e-8;
  }
}
function openImageSize(cardId,materialId,trigger){
  if(!finishTextEditor())return;const s=findImageSlot(cardId,materialId);if(!s)return;selectDirectCard(cardId);imageSizeTarget={cardId,materialId};
  const popover=$('imageSizePopover'),r=trigger.getBoundingClientRect();if(popover.matches(':popover-open'))popover.hidePopover();popover.style.left=Math.max(12,Math.min(r.right-280,innerWidth-292))+'px';popover.style.top=Math.max(12,Math.min(r.bottom+8,innerHeight-290))+'px';popover.showPopover();syncImageResizeUI();
}
function setupImageResize(){
  const capture=document.createElement('div');capture.id='imageResizeCapture';capture.hidden=true;capture.setAttribute('aria-hidden','true');document.body.append(capture);
  const guide=document.createElement('div');guide.id='imageResizeGuide';guide.hidden=true;guide.setAttribute('aria-hidden','true');$('paper').append(guide);
  const popup=document.createElement('div');popup.id='imageSizePopover';popup.className='studio-popover';popup.popover='auto';
  const heading=document.createElement('h3');heading.textContent='图片大小';const help=document.createElement('p');help.textContent='放大后可拖动图片。';
  const range=document.createElement('input');range.id='imageSizeRange';range.type='range';range.min='25';range.step='1';range.setAttribute('aria-label','图片缩放比例');
  const row=document.createElement('div');row.className='image-size-percent';const label=document.createElement('label');label.textContent='比例 %';label.htmlFor='imageSizePercent';const number=document.createElement('input');number.id='imageSizePercent';number.type='number';number.min='25';number.step='1';const output=document.createElement('output');output.id='imageSizeValue';output.htmlFor='imageSizeRange';row.append(label,number,output);
  const reset=document.createElement('button');reset.id='resetImageSize';reset.type='button';reset.className='secondary';reset.textContent='恢复默认大小';const center=document.createElement('button');center.id='centerImage';center.type='button';center.className='secondary';center.textContent='恢复居中';popup.append(heading,help,range,row,reset,center);document.body.append(popup);
  range.oninput=()=>{if(imageSizeTarget)updateImageScale(imageSizeTarget.cardId,imageSizeTarget.materialId,Number(range.value)/100);};
  const applyNumber=()=>{if(!imageSizeTarget)return;const s=findImageSlot(imageSizeTarget.cardId,imageSizeTarget.materialId);if(!s)return;if(number.value!==''&&Number.isFinite(Number(number.value)))updateImageScale(imageSizeTarget.cardId,imageSizeTarget.materialId,Number(number.value)/100);number.value=String(Math.round(findImageSlot(imageSizeTarget.cardId,imageSizeTarget.materialId).size.scale*100));};
  number.onchange=applyNumber;number.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applyNumber();number.blur();}};
  reset.onclick=()=>{if(!imageSizeTarget)return;const s=findImageSlot(imageSizeTarget.cardId,imageSizeTarget.materialId);if(!s)return;projectHistory.push('恢复图片大小');delete s.m.imageScale;render();localProject.request(true);};
  center.onclick=()=>{if(!imageSizeTarget)return;const s=findImageSlot(imageSizeTarget.cardId,imageSizeTarget.materialId);if(!s)return;projectHistory.push('恢复图片居中');delete s.m.imagePosition;render();localProject.request(true);};
  capture.onpointermove=e=>{const g=imageResizeGesture;if(!g||e.pointerId!==g.pointerId)return;g.last={clientX:e.clientX,clientY:e.clientY};if(!g.frame)g.frame=requestAnimationFrame(()=>{g.frame=0;if(imageResizeGesture===g)applyImageResizePointer(g.last);});};
  capture.onpointerup=e=>{if(!imageResizeGesture||e.pointerId!==imageResizeGesture.pointerId)return;applyImageResizePointer(e);finishImageResize();};capture.onpointercancel=()=>finishImageResize(true);capture.onlostpointercapture=()=>finishImageResize(true);
  document.addEventListener('keydown',e=>{if(imageResizeGesture&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finishImageResize(true);}},true);
  window.addEventListener('blur',()=>finishImageResize(true));window.addEventListener('resize',()=>finishImageResize(true));
}
