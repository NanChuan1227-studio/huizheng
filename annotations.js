// New comparison marks use a card-wide image band; legacy/image marks keep their own frame.
function annotationBounds(a) {
  a=annotationView(a);if(!a)return null;
  if (a.type === 'text') {
    const r = annotationRect(a);
    const size = (a.width + 19) / markBase(a);
    const lines = wrap(a.text, (1-a.x)*r.w, `bold ${size*r.w}px sans-serif`);
    return {x:a.x, y:a.y, w:Math.min(1-a.x, Math.max(...lines.map(l=>ctx.measureText(l).width))/r.w), h:Math.min(1-a.y,lines.length*size*r.w*1.3/r.h)};
  }
  const points = a.type === 'brush' ? a.points : [{x:a.x1,y:a.y1},{x:a.x2,y:a.y2}];
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};
}
function drawAnnotation(a) {
  a=annotationView(a);if(!a)return;
  const r=annotationRect(a);if(!r)return;
  const clip=r.clip||r;ctx.save();ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();
  ctx.strokeStyle=ctx.fillStyle=a.color || '#c44336';
  ctx.lineWidth=(a.width || 5)*r.w/markBase(a); ctx.lineCap=ctx.lineJoin='round';
  if(a.type==='text') {
    const fontSize=(a.width+19)*r.w/markBase(a);
    ctx.font=`bold ${fontSize}px sans-serif`; ctx.textBaseline='top';
    wrap(a.text,(1-a.x)*r.w,ctx.font).forEach((l,i)=>ctx.fillText(l,r.x+a.x*r.w,r.y+a.y*r.h+i*fontSize*1.3));
  } else if(a.type==='brush') {
    ctx.beginPath(); a.points.forEach((p,i)=>{const x=r.x+p.x*r.w,y=r.y+p.y*r.h;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
    if(a.points.length===1){ctx.beginPath();ctx.arc(r.x+a.points[0].x*r.w,r.y+a.points[0].y*r.h,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}
  } else {
    const p={x:r.x+a.x1*r.w,y:r.y+a.y1*r.h},q={x:r.x+a.x2*r.w,y:r.y+a.y2*r.h};
    const angle=Math.atan2(q.y-p.y,q.x-p.x),head=Math.max(14,ctx.lineWidth*4);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x-head*Math.cos(angle-.48),q.y-head*Math.sin(angle-.48));ctx.lineTo(q.x-head*Math.cos(angle+.48),q.y-head*Math.sin(angle+.48));ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
function drawSelection() {
  if(state.exporting || state.selected<0)return;
  const a=state.arrows[state.selected]; if(!a)return;
  const b=annotationBounds(a),r=annotationRect(a);if(!b||!r)return;
  ctx.save();if(r.clip){ctx.beginPath();ctx.rect(r.clip.x,r.clip.y,r.clip.w,r.clip.h);ctx.clip();}ctx.strokeStyle='#176baa';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.strokeRect(r.x+b.x*r.w-6,r.y+b.y*r.h-6,b.w*r.w+12,b.h*r.h+12);ctx.restore();
}
function commitAnnotations(next,previous=state.arrows) {
  const before=projectHistory.capture();before.annotations=structuredClone(previous);projectHistory.push('修改标注',before);
  state.undo.push(structuredClone(previous));
  if(state.undo.length>100)state.undo.shift();
  state.redo=[];state.arrows=next;state.selected=-1;render();syncAnnotationControls();
  localProject.request(true);
}
function syncAnnotationControls() {
  $('undo').disabled=!state.undo.length;$('redo').disabled=!state.redo.length;
  $('deleteMark').disabled=state.selected<0||!annotationView(state.arrows[state.selected]);$('clear').disabled=!state.arrows.length;
}
function findAnnotation(p) {
  const tolerance=10*1080/canvas.getBoundingClientRect().width;
  const dist=(u,v)=>{const dx=v.x-u.x,dy=v.y-u.y,t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.y-u.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy);};
  for(let i=state.arrows.length-1;i>=0;i--){
    const a=annotationView(state.arrows[i]);if(!a)continue;const r=annotationRect(a);if(!r||r.clip&&!pointInImage(p,r))continue;
    if(a.type==='text'){const b=annotationBounds(a);if(p.x>=r.x+b.x*r.w-tolerance&&p.x<=r.x+(b.x+b.w)*r.w+tolerance&&p.y>=r.y+b.y*r.h-tolerance&&p.y<=r.y+(b.y+b.h)*r.h+tolerance)return i;}
    else {const pts=(a.type==='brush'?a.points:[{x:a.x1,y:a.y1},{x:a.x2,y:a.y2}]).map(q=>({x:r.x+q.x*r.w,y:r.y+q.y*r.h}));if(pts.some((q,j)=>dist(q,pts[Math.max(0,j-1)])<tolerance+(a.width||5)))return i;}
  }return -1;
}
// Test the entire pointer path so a fast eraser drag cannot skip a thin stroke.
function eraserHits(mark,p,q) {
  const a=annotationView(mark);if(!a)return false;
  const r=annotationRect(a);if(!r)return false;
  const radius=10*W/canvas.getBoundingClientRect().width;
  if(r.clip){const path=clipSegmentToRect(p,q,r.clip,radius);if(!path)return false;[p,q]=path;}
  const inkPadding=(a.width||5)*r.w/markBase(a)/2;
  const distance=(v,u,w)=>{const dx=w.x-u.x,dy=w.y-u.y,t=Math.max(0,Math.min(1,((v.x-u.x)*dx+(v.y-u.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(v.x-u.x-t*dx,v.y-u.y-t*dy);};
  const side=(u,v,w)=>(v.x-u.x)*(w.y-u.y)-(v.y-u.y)*(w.x-u.x);
  const near=(u,v,tolerance)=>{
    if(r.clip){const segment=clipSegmentToRect(u,v,r.clip,inkPadding);if(!segment)return false;[u,v]=segment;}
    const crosses=Math.max(Math.min(p.x,q.x),Math.min(u.x,v.x))<=Math.min(Math.max(p.x,q.x),Math.max(u.x,v.x))&&Math.max(Math.min(p.y,q.y),Math.min(u.y,v.y))<=Math.min(Math.max(p.y,q.y),Math.max(u.y,v.y))&&side(p,q,u)*side(p,q,v)<=0&&side(u,v,p)*side(u,v,q)<=0;
    return crosses||Math.min(distance(p,u,v),distance(q,u,v),distance(u,p,q),distance(v,p,q))<=tolerance;
  };
  if(a.type==='text'){
    const b=annotationBounds(a),clip=r.clip||r,x=Math.max(r.x+b.x*r.w,clip.x),y=Math.max(r.y+b.y*r.h,clip.y),endX=Math.min(r.x+(b.x+b.w)*r.w,clip.x+clip.w),endY=Math.min(r.y+(b.y+b.h)*r.h,clip.y+clip.h);if(endX<x||endY<y)return false;const left=x-radius,top=y-radius,right=endX+radius,bottom=endY+radius;
    const inside=v=>v.x>=left&&v.x<=right&&v.y>=top&&v.y<=bottom;
    const corners=[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}];
    return inside(p)||inside(q)||corners.some((v,i)=>near(v,corners[(i+1)%4],0));
  }
  const width=(a.width||5)*r.w/markBase(a),tolerance=radius+width/2;
  const pts=(a.type==='brush'?a.points:[{x:a.x1,y:a.y1},{x:a.x2,y:a.y2}]).map(v=>({x:r.x+v.x*r.w,y:r.y+v.y*r.h}));
  if(pts.some((v,i)=>near(v,pts[Math.max(0,i-1)],tolerance)))return true;
  if(a.type!=='arrow')return false;
  const [start,end]=pts,angle=Math.atan2(end.y-start.y,end.x-start.x),head=Math.max(14,width*4);
  const triangle=[end,...[-.48,.48].map(offset=>({x:end.x-head*Math.cos(angle+offset),y:end.y-head*Math.sin(angle+offset)}))];
  return triangle.some((v,i)=>near(v,triangle[(i+1)%3],radius));
}
function syncAnnotationCursor(){
  canvas.style.cursor=state.tool==='pan'?'grab':state.tool==='select'?'default':state.tool==='eraser'?'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\'%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'10\' fill=\'none\' stroke=\'white\' stroke-width=\'3\'/%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'10\' fill=\'none\' stroke=\'%233b344d\'/%3E%3C/svg%3E") 12 12, crosshair':'crosshair';
}
function setupAnnotations() {
  let erasing=null;
  function eraseTo(p){if(!erasing)return;const next=state.arrows.filter(a=>!eraserHits(a,erasing.last,p));erasing.last=p;if(next.length===state.arrows.length)return;erasing.changed=true;state.arrows=next;render();syncAnnotationControls();}
  function finishErase(){if(!erasing)return;const {before,changed}=erasing;erasing=null;if(changed)commitAnnotations([...state.arrows],before);}
  const hints={select:'点击图片或文字编辑',eraser:'拖过标注，擦掉整笔',pan:'拖动浏览画布',arrow:'按住拖动，画出箭头',brush:'按住拖动，画出笔迹',text:'点击画布写字，Enter 完成'};
  document.querySelectorAll('[data-tool]').forEach(btn=>btn.onclick=()=>{if(!finishTextEditor())return;finishErase();state.tool=btn.dataset.tool;state.selected=-1;state.pending=null;document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));$('toolHint').textContent=hints[state.tool];syncAnnotationCursor();render();syncAnnotationControls();});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || state.pending||erasing)return;
    if(beginStudioPan(e))return;
    if(!finishTextEditor())return;
    const p=point(e);state.selected=-1;
    if(state.tool==='eraser'){erasing={before:structuredClone(state.arrows),last:p,changed:false};canvas.setPointerCapture(e.pointerId);e.preventDefault();eraseTo(p);render();syncAnnotationControls();return;}
    if(state.tool==='select'){state.selected=findAnnotation(p);if(state.selected>=0&&state.arrows[state.selected].type==='text')openTextEditor(state.arrows[state.selected],state.selected);render();syncAnnotationControls();return;}
    const r={x:0,y:0,w:W,h:reportHeight()},q={x:p.x/r.w,y:p.y/r.h};
    const a={space:'page',baseWidth:W,type:state.tool,color:$('markColor').value,width:Number($('markWidth').value)};
    if(a.type==='text'){
      a.x=q.x;a.y=q.y;a.anchor=anchorAt(p);openTextEditor(a);return;
    }
    a.anchors=a.type==='brush'?[anchorAt(p)]:[anchorAt(p),anchorAt(p)];
    state.pending=a;canvas.setPointerCapture(e.pointerId);lastPointer={clientX:e.clientX,clientY:e.clientY};autoScroll();
  });
  let lastPointer=null,scrollFrame=null;
  const update=e=>{
    const a=state.pending;if(!a)return;const raw=point(e),p={x:Math.max(0,Math.min(W,raw.x)),y:Math.max(0,Math.min(reportHeight(),raw.y))};
    if(a.type==='brush'){const last=resolveAnchor(a.anchors.at(-1));if(!last||Math.hypot(p.x-last.x,p.y-last.y)>1.5)a.anchors.push(anchorAt(p));}
    else a.anchors[1]=anchorAt(p);
  };
  function stopScroll(){if(scrollFrame)cancelAnimationFrame(scrollFrame);scrollFrame=null;lastPointer=null;}
  function autoScroll(){
    if(!state.pending||!lastPointer){stopScroll();return;}
    const pane=document.querySelector('.preview'),b=pane.getBoundingClientRect(),old=pane.scrollTop;
    if(lastPointer.clientY>b.bottom-45)pane.scrollTop+=14;else if(lastPointer.clientY<b.top+45)pane.scrollTop-=14;
    if(old!==pane.scrollTop){update(lastPointer);render();}
    scrollFrame=requestAnimationFrame(autoScroll);
  }
  canvas.addEventListener('pointermove',e=>{if(moveStudioPan(e))return;if(erasing){eraseTo(point(e));return;}if(state.pending){lastPointer={clientX:e.clientX,clientY:e.clientY};update(e);render();}});
  canvas.addEventListener('pointerup',e=>{if(endStudioPan())return;if(erasing){eraseTo(point(e));finishErase();return;}if(!state.pending)return;update(e);const a=state.pending;state.pending=null;stopScroll();const pts=a.anchors.map(resolveAnchor);if(a.type==='brush'||Math.hypot(pts[1].x-pts[0].x,pts[1].y-pts[0].y)>4)commitAnnotations([...state.arrows,a]);else render();});
  canvas.addEventListener('pointercancel',()=>{endStudioPan();finishErase();state.pending=null;stopScroll();render();});
  canvas.addEventListener('lostpointercapture',finishErase);
  window.addEventListener('blur',()=>{finishErase();state.pending=null;stopScroll();render();});
  $('undo').onclick=()=>{if(!state.undo.length)return;state.redo.push(structuredClone(state.arrows));state.arrows=state.undo.pop();state.selected=-1;render();syncAnnotationControls();localProject.request(true);};
  $('redo').onclick=()=>{if(!state.redo.length)return;state.undo.push(structuredClone(state.arrows));state.arrows=state.redo.pop();state.selected=-1;render();syncAnnotationControls();localProject.request(true);};
  $('deleteMark').onclick=()=>{if(state.selected>=0)commitAnnotations(state.arrows.filter((_,i)=>i!==state.selected));};
  $('clear').onclick=()=>{if(state.arrows.length)commitAnnotations([]);};
  document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(e.target.closest('input,textarea,select')||e.target.isContentEditable)return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();finishErase();$(e.shiftKey?'redo':'undo').click();}else if(e.key==='Delete'||e.key==='Backspace'){if(state.selected>=0){e.preventDefault();$('deleteMark').click();}}else if(e.key==='Escape'){finishErase();state.pending=null;state.selected=-1;render();syncAnnotationControls();}});
  setupTextEditor();
  syncAnnotationControls();
}
