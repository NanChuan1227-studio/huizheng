// Whole-report marks anchor to images/cards where possible, rather than stretching
// when the report becomes taller. Header/footer and blank areas are also editable.
function anchorAt(p){
  for(const [materialId,r]of state.imageRects){if(pointInImage(p,r)){const m=state.cards.flatMap(c=>c.materials).find(m=>m.id===materialId);return {kind:'image',materialId,assetId:m?.assetId,x:(p.x-r.x)/r.w,y:(p.y-r.y)/r.h};}}
  for(const [cardId,r]of state.cardFrames){if(p.y>=r.y&&p.y<r.y+r.h)return {kind:'card',cardId,x:p.x/W,dy:p.y-r.y};}
  if(p.y>=reportHeight()-145)return {kind:'footer',x:p.x/W,dy:p.y-(reportHeight()-145)};
  return {kind:'page',x:p.x/W,y:p.y};
}
function resolveAnchor(p){
  if(!p)return null;
  if(p.kind==='image'){
    const r=state.imageRects.get(p.materialId),m=state.cards.flatMap(c=>c.materials).find(m=>m.id===p.materialId);
    if(!r||m?.assetId!==p.assetId)return null;const point={x:r.x+p.x*r.w,y:r.y+p.y*r.h};return pointInImage(point,r)?point:null;
  }
  if(p.kind==='card'){const r=state.cardFrames.get(p.cardId);return r?{x:p.x*W,y:r.y+p.dy}:null;}
  if(p.kind==='footer')return {x:p.x*W,y:reportHeight()-145+p.dy};
  return {x:p.x*W,y:p.y};
}
function annotationView(a){
  if(!a)return null;
  if(a.space!=='page')return annotationRect(a)?a:null;
  const normalize=p=>({x:p.x/W,y:p.y/reportHeight()});
  if(a.type==='text'){const p=resolveAnchor(a.anchor);return p?{...a,...normalize(p)}:null;}
  const points=a.anchors?.map(resolveAnchor);if(!points?.length||points.some(p=>!p))return null;
  if(a.type==='brush')return {...a,points:points.map(normalize)};
  const [p,q]=points.map(normalize);return {...a,x1:p.x,y1:p.y,x2:q.x,y2:q.y};
}
function usesMaterial(a,cardId,materialId){
  if(a.space==='image')return a.materialId===materialId;
  if(a.space==='card')return a.cardId===cardId;
  return [a.anchor,...(a.anchors||[])].some(p=>p?.kind==='image'&&p.materialId===materialId);
}
