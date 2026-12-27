let studioSpace=false,studioPan=null;
function beginStudioPan(e){
  if(state.tool!=='pan'&&!studioSpace)return false;
  const pane=document.querySelector('.preview');studioPan={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop};
  canvas.setPointerCapture(e.pointerId);canvas.classList.add('is-panning');e.preventDefault();return true;
}
function moveStudioPan(e){if(!studioPan)return false;const pane=document.querySelector('.preview');pane.scrollLeft=studioPan.left-(e.clientX-studioPan.x);pane.scrollTop=studioPan.top-(e.clientY-studioPan.y);return true;}
function endStudioPan(){const active=!!studioPan;studioPan=null;canvas.classList.remove('is-panning');return active;}
function syncStudioControls(){
  $('currentMarkColor').style.background=$('markColor').value;
  document.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===$('markColor').value)));
}
function positionStudioPopover(el,trigger,above=false){
  const b=trigger.getBoundingClientRect(),width=el.id==='toolOptions'?265:310;
  const left=el.id==='toolOptions'?b.right+12:b.right-width;
  el.style.left=Math.max(12,Math.min(left,window.innerWidth-width-12))+'px';el.style.right='auto';
  el.style.top=Math.max(12,Math.min(above?b.top-270:b.bottom+10,window.innerHeight-320))+'px';
}
function setupStudioUI(){
  hydrateIcons();$('openMethods').prepend(iconElement('book'));
  for(const [popover,trigger,above]of [['themePopover','themeToggle',false],['toolOptions','toolSettingsToggle',false],['shortcutHelp','helpToggle',true]]){
    $(popover).addEventListener('beforetoggle',e=>{if(e.newState==='open')positionStudioPopover($(popover),$(trigger),above);});
  }
  document.querySelectorAll('[data-theme]').forEach(b=>b.addEventListener('click',()=>{if($('themePopover').matches(':popover-open'))$('themePopover').hidePopover();}));
  document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{$('markColor').value=b.dataset.color;$('markColor').dispatchEvent(new Event('input',{bubbles:true}));syncStudioControls();});
  $('markColor').addEventListener('input',syncStudioControls);
  $('focusPreview').onclick=()=>{if(!finishTextEditor())return;const enabled=document.body.dataset.focusPreview!=='true';document.body.dataset.focusPreview=String(enabled);$('focusPreview').setAttribute('aria-pressed',String(enabled));$('focusPreview').setAttribute('aria-label',enabled?'返回方法库':'专注编辑');$('focusPreview').title=enabled?'返回方法库':'专注编辑';render();};
  let toastTimer;
  new MutationObserver(()=>{clearTimeout(toastTimer);$('status').classList.add('is-visible');toastTimer=setTimeout(()=>$('status').classList.remove('is-visible'),4200);}).observe($('status'),{childList:true,characterData:true,subtree:true});
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable=true]'))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();void localProject.flush();return;}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Space'){
      if(e.target.closest('button,a,summary,[role=button]'))return;
      e.preventDefault();studioSpace=true;document.body.classList.add('temporary-pan');canvas.style.cursor='grab';return;
    }
    const tool={v:'select',a:'arrow',b:'brush',t:'text',e:'eraser',h:'pan'}[e.key.toLowerCase()];
    if(tool){e.preventDefault();document.querySelector('[data-tool="'+tool+'"]').click();}
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space'){studioSpace=false;document.body.classList.remove('temporary-pan');endStudioPan();syncAnnotationCursor();}});
  window.addEventListener('blur',()=>{studioSpace=false;document.body.classList.remove('temporary-pan');endStudioPan();});
  canvas.addEventListener('dblclick',e=>{
    if(state.tool!=='select'||studioSpace)return;
    const p=point(e);let materialId;
    for(const [id,r]of state.imageRects)if(pointInImage(p,r)){materialId=id;break;}
    if(!materialId){const z=state.zones[hit(p)],c=state.cards.find(c=>c.id===z?.cardId);if(c)materialId=z.materialId||c.materials[c.type==='comparison'&&p.x>540?1:0]?.id;}
    const c=state.cards.find(c=>c.materials.some(m=>m.id===materialId));if(!c)return;
    activateCard(c.id,false);if(c.type==='zoom'&&materialId===c.materials[1].id){openCropEditor(c.id);return;}const input=$('upload-'+materialId);if(input)input.click();
  });
  syncStudioControls();
}
