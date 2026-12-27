// Crops are normalized source coordinates, never a second compressed image file.
// The report and thumbnail both render directly from the original image pixels.
function drawCropBox(context,rect,crop){
  const x=rect.x+crop.x*rect.w,y=rect.y+crop.y*rect.h,w=crop.w*rect.w,h=crop.h*rect.h;
  context.save();context.strokeStyle='#fff';context.lineWidth=6;context.strokeRect(x,y,w,h);context.strokeStyle='#5650d8';context.lineWidth=3;context.strokeRect(x,y,w,h);context.restore();
}
let cropEditing=null;
function validCrop(c,image){return c&&Object.values(c).every(Number.isFinite)&&c.x>=0&&c.y>=0&&c.w*image.width>=1&&c.h*image.height>=1&&c.x+c.w<=1+1e-9&&c.y+c.h<=1+1e-9;}
function cropPointer(e){const b=$('cropCanvas').getBoundingClientRect(),r=cropEditing.rect;return{x:Math.max(0,Math.min(1,((e.clientX-b.left)*900/b.width-r.x)/r.w)),y:Math.max(0,Math.min(1,((e.clientY-b.top)*420/b.height-r.y)/r.h))};}
function paintCropEditor(syncFields=true){
  if(!cropEditing)return;const {image,rect,draft}=cropEditing,context=$('cropCanvas').getContext('2d');context.clearRect(0,0,900,420);context.fillStyle='#efedf5';context.fillRect(0,0,900,420);context.drawImage(image,rect.x,rect.y,rect.w,rect.h);
  const valid=validCrop(draft,image);if(valid){context.fillStyle='#5650d81a';context.fillRect(rect.x+draft.x*rect.w,rect.y+draft.y*rect.h,draft.w*rect.w,draft.h*rect.h);drawCropBox(context,rect,draft);}
  if(syncFields)for(const key of ['x','y','w','h'])$('crop-'+key).value=String(Math.round(draft[key]*10000)/100);
  $('applyCrop').disabled=!valid;$('cropError').textContent=valid?'':'请框选至少 1 × 1 原图像素，且选区须完整位于图片内。';
}
function openCropEditor(cardId){
  if(!finishTextEditor())return;const c=state.cards.find(c=>c.id===cardId);if(c?.type!=='zoom')return;const source=c.materials[0],image=state.assets.get(source.assetId)?.image;if(!image)return;
  const scale=Math.min(864/image.width,384/image.height);cropEditing={cardId,assetId:source.assetId,image,rect:{x:(900-image.width*scale)/2,y:(420-image.height*scale)/2,w:image.width*scale,h:image.height*scale},draft:c.crop?{...c.crop}:{x:0,y:0,w:1,h:1},start:null};paintCropEditor();$('cropDialog').showModal();$('cropCanvas').focus();
}
function setupExtendedCards(){
  const stage=$('cropCanvas'),dialog=$('cropDialog');
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||!cropEditing||cropEditing.start)return;
    const b=stage.getBoundingClientRect(),r=cropEditing.rect,x=(e.clientX-b.left)*900/b.width,y=(e.clientY-b.top)*420/b.height;if(x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h)return;
    e.preventDefault();stage.setPointerCapture(e.pointerId);cropEditing.previous={...cropEditing.draft};cropEditing.start=cropPointer(e);cropEditing.draft={...cropEditing.start,w:0,h:0};paintCropEditor();
  });
  const move=e=>{if(!cropEditing?.start)return;const p=cropPointer(e),s=cropEditing.start;cropEditing.draft={x:Math.min(p.x,s.x),y:Math.min(p.y,s.y),w:Math.abs(p.x-s.x),h:Math.abs(p.y-s.y)};paintCropEditor();};
  stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',e=>{move(e);if(cropEditing)cropEditing.start=null;});
  const cancelDrag=()=>{if(cropEditing?.start){cropEditing.draft=cropEditing.previous;cropEditing.start=null;paintCropEditor();}};
  stage.addEventListener('pointercancel',cancelDrag);stage.addEventListener('lostpointercapture',cancelDrag);
  for(const key of ['x','y','w','h'])$('crop-'+key).oninput=()=>{if(!cropEditing)return;cropEditing.start=null;cropEditing.draft=Object.fromEntries(['x','y','w','h'].map(k=>[k,$('crop-'+k).value===''?NaN:Number($('crop-'+k).value)/100]));paintCropEditor(false);};
  $('cropFull').onclick=()=>{if(cropEditing){cropEditing.draft={x:0,y:0,w:1,h:1};paintCropEditor();}};
  $('cancelCrop').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{cropEditing=null;});
  $('applyCrop').onclick=()=>{
    if(!cropEditing||!validCrop(cropEditing.draft,cropEditing.image))return;const c=state.cards.find(c=>c.id===cropEditing.cardId);if(!c||c.materials[0].assetId!==cropEditing.assetId){dialog.close();$('status').textContent='原图已变更，请重新框选。';return;}
    const changed=JSON.stringify(c.crop)!==JSON.stringify(cropEditing.draft);if(changed)projectHistory.push('重新框选放大区域');c.crop={...cropEditing.draft};c.materials[1].assetId=c.materials[0].assetId;
    if(changed){delete c.materials[1].imagePosition;state.pageAnnotations=state.pageAnnotations.filter(a=>!usesMaterial(a,c.id,c.materials[1].id));state.pageHistory={undo:[],redo:[]};}state.selected=-1;state.pending=null;dialog.close();updateCardList();populateEditor();render();syncAnnotationControls();localProject.request(true);$('status').textContent='放大图已生成。';
  };
}
