let textDraft = null;
function positionTextEditor() {
  if(!textDraft)return;
  const view=annotationView(textDraft);if(!view)return;
  const r=annotationRect(view),paper=$('paper'),editor=$('inlineTextEditor');
  const scale=canvas.clientWidth/1080;
  const width=Math.min(260,paper.clientWidth);
  editor.style.width=width+'px';
  editor.style.left=Math.max(0,Math.min((r.x+view.x*r.w)*scale,paper.clientWidth-width))+'px';
  editor.style.top=(r.y+view.y*r.h)*scale+'px';
}
function openTextEditor(a,index=a.editingIndex??-1) {
  textDraft={...a,editingIndex:index};
  $('inlineText').value=index>=0?a.text||'':'';$('inlineTextError').textContent='';
  $('inlineTextEditor').hidden=false;
  $('inlineText').style.color=a.color;
  // White annotations still need visible input text on the light editing surface.
  if(a.color==='#ffffff')$('inlineText').style.color='#334b3e';
  positionTextEditor();$('inlineText').focus({preventScroll:true});
  localProject.request();
}
function cancelTextEditor() {
  textDraft=null;$('inlineTextEditor').hidden=true;$('inlineTextError').textContent='';
  localProject.request();
}
function finishTextEditor() {
  if(typeof finishReportFieldEditor==='function')finishReportFieldEditor();
  if(!textDraft)return true;
  const text=$('inlineText').value.trim();
  if(!text){cancelTextEditor();return true;}
  const view=annotationView(textDraft);if(!view){cancelTextEditor();return true;}
  const index=textDraft.editingIndex??-1,a={...view,text},r=annotationRect(a),size=(a.width+19)*r.w/markBase(a);delete a.editingIndex;
  // Keep all text within its image, moving away from the edge only when required.
  a.x=Math.min(a.x,.8);
  let lines=wrap(text,(1-a.x)*r.w,`bold ${size}px sans-serif`);
  if(lines.length*size*1.3>r.h){a.x=0;lines=wrap(text,r.w,`bold ${size}px sans-serif`);}
  if(lines.length*size*1.3>r.h){$('inlineTextError').textContent='图片高度不足，请缩短文字。';$('inlineText').focus({preventScroll:true});return false;}
  a.y=Math.max(0,Math.min(a.y,1-lines.length*size*1.3/r.h));
  if(a.space==='page')a.anchor=anchorAt({x:r.x+a.x*r.w,y:r.y+a.y*r.h});
  cancelTextEditor();commitAnnotations(index>=0&&index<state.arrows.length?state.arrows.map((old,i)=>i===index?a:old):[...state.arrows,a]);
  return true;
}
function setupTextEditor() {
  $('confirmText').onclick=finishTextEditor;
  $('cancelText').onclick=cancelTextEditor;
  $('inlineText').addEventListener('keydown',e=>{
    if(e.isComposing || e.keyCode===229)return;
    if(e.key==='Escape'){e.preventDefault();cancelTextEditor();}
    else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();finishTextEditor();}
  });
  new ResizeObserver(positionTextEditor).observe($('paper'));
  for(const id of ['undo','redo','clear','deleteMark'])$(id).addEventListener('click',cancelTextEditor);
}
