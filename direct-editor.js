// Native controls sit over the same layout that paints the exported report.
// All document text remains plain data; the controls themselves never enter PNGs.
const directFields=new Map();
let reportFieldEditing=null;
function directFieldId(cardId,key,materialId=''){return [cardId||'document',materialId,key].join(':');}
function directButton(text,label,action,icon){
  const b=document.createElement('button');b.type='button';b.className='direct-action';b.textContent=text;b.setAttribute('aria-label',label);b.title=label;if(icon)b.prepend(iconElement(icon));
  b.addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();document.querySelector('.preview').focus({preventScroll:true});}});b.onclick=action;return b;
}
function placeDirect(el,r){const scale=canvas.clientWidth/W;el.style.left=r.x*scale+'px';el.style.top=r.y*scale+'px';el.style.width=r.w*scale+'px';if(r.h!==undefined)el.style.height=r.h*scale+'px';}
function selectDirectCard(id){if(!id||id===state.activeId)return;state.activeId=id;updateCardList();syncMethodTarget();document.querySelectorAll('.direct-card').forEach(el=>el.dataset.active=String(el.dataset.cardId===id));localProject.request();}
function selectDrawnAnnotation(e){
  if(!e.detail)return false;const index=findAnnotation(point(e));if(index<0)return false;
  if(!finishTextEditor())return true;state.selected=index;
  if(state.arrows[index].type==='text')openTextEditor(state.arrows[index],index);
  render();syncAnnotationControls();return true;
}
function addDirectField(container,owner,key,label,r,options={}){
  const id=directFieldId(options.cardId,key,options.materialId),record={id,owner,key,label,r,max:options.max||6000,multiline:options.multiline!==false,...options};directFields.set(id,record);
  if(options.menuOnly)return record;
  const empty=options.placeholder&&!String(owner[key]||'').trim();
  const b=directButton(empty?'+ '+options.placeholder:'','编辑'+label,e=>{if(selectDrawnAnnotation(e))return;selectDirectCard(record.cardId);openReportField(id);});
  b.className='direct-field'+(empty?' is-empty':'');b.dataset.field=key;b.dataset.fieldId=id;if(record.cardId)b.dataset.cardId=record.cardId;if(record.materialId)b.dataset.materialId=record.materialId;b.setAttribute('aria-expanded',String(reportFieldEditing?.id===id));placeDirect(b,r);container.append(b);return record;
}
function syncDirectEditor(){
  syncImageResizeUI();syncImagePositionUI();const layer=$('directLayer');layer.hidden=state.exporting||state.tool!=='select'||!!imageResizeGesture||!!imagePanGesture?.active;if(layer.hidden)return;
  const theme=getReportTheme();layer.style.setProperty('--report-bg',theme.background);layer.style.setProperty('--report-matte',theme.matte);layer.style.setProperty('--report-text',theme.body);layer.style.setProperty('--report-muted',theme.placeholder);
  layer.replaceChildren();directFields.clear();
  addDirectField(layer,state,'title','报告标题',state.reportTitleRect,{max:80,multiline:false});
  for(const l of state.reportLayouts||[]){
    if(l.top>reportHeight()-145)continue;const c=l.card,group=document.createElement('div');group.className='direct-card';group.dataset.cardId=c.id;group.dataset.active=String(c.id===state.activeId);group.style.setProperty('--active-top',l.top*canvas.clientWidth/W+'px');group.style.setProperty('--active-height',(l.bottom-l.top)*canvas.clientWidth/W+'px');layer.append(group);
    const actions=document.createElement('div');actions.className='direct-card-actions';placeDirect(actions,{x:68,y:l.top-26,w:944});actions.style.top=l.top*canvas.clientWidth/W-28+'px';
    if(['gallery','section'].includes(c.type)){
      const select=document.createElement('select');select.dataset.cardOption=c.type==='gallery'?'columns':'sectionMode';select.setAttribute('aria-label',c.type==='gallery'?'归组网格布局':'章节卡片用途');
      for(const [value,text]of c.type==='gallery'?[['2','每行 2 张'],['3','每行 3 张']]:[['chapter','章节导读'],['summary','总结']]){const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);}
      select.value=String(c.type==='gallery'?c.columns:c.sectionMode);select.onchange=()=>{if(!finishTextEditor())return;selectDirectCard(c.id);projectHistory.push('调整卡片布局');if(c.type==='gallery')c.columns=Number(select.value);else c.sectionMode=select.value;updateCardList();render();localProject.request(true);};actions.append(select);
    }
    if(['gallery','timeline'].includes(c.type)){const add=directButton(c.type==='gallery'?'加图':'加条目','添加'+(c.type==='gallery'?'归组图片':'时间线条目'),()=>addReportMaterial(c.id),'plus');add.disabled=c.materials.length>=(c.type==='gallery'?6:12);actions.append(add);}
    actions.append(directButton('','删除这张卡片',()=>deleteReportCard(c.id),'delete'));group.append(actions);
    addDirectField(group,c,'title','卡片标题',{x:68,y:l.top+12,w:944,h:l.heading.length*(c.type==='section'?50:42)},{cardId:c.id,max:120,multiline:false});
    for(const s of l.slots){
      const m=s.m,derived=c.type==='zoom'&&m===c.materials[1],image=document.createElement('div');image.className='direct-image';image.dataset.materialId=m.id;placeDirect(image,{x:s.x,y:s.y,w:s.w,h:s.h});
      const choose=()=>{if(!finishTextEditor())return;selectDirectCard(c.id);if(derived)openCropEditor(c.id);else $('upload-'+m.id)?.click();};
      const hit=directButton(s.image?'':derived?(c.materials[0].assetId?'点击框选放大区域':'先点击左侧添加原图'):'点击添加图片',derived?'框选放大区域':s.image?'选择图片材料':'添加图片',e=>{if(selectDrawnAnnotation(e))return;if(!finishTextEditor())return;selectDirectCard(c.id);if(!s.image||derived)choose();});
      hit.className='direct-image-hit'+(s.image?' has-image':'');if(!s.image)hit.prepend(iconElement(derived?'zoom':'upload'));hit.disabled=derived&&!c.materials[0].assetId;
      if(!derived){
        const input=document.createElement('input');input.type='file';input.id='upload-'+m.id;input.accept='image/png,image/jpeg,image/webp';input.tabIndex=-1;input.hidden=true;input.setAttribute('aria-label','上传'+(m.label||'图片材料'));input.onchange=()=>uploadImage(c.id,m.id,input);image.append(input);
        hit.ondblclick=e=>{e.preventDefault();choose();};image.ondragover=e=>{e.preventDefault();image.classList.add('drag-over');};image.ondragleave=()=>image.classList.remove('drag-over');image.ondrop=e=>{e.preventDefault();image.classList.remove('drag-over');if(!finishTextEditor())return;selectDirectCard(c.id);const file=e.dataTransfer.files[0];if(file)void uploadImage(c.id,m.id,$('upload-'+m.id),file);};
      }
      bindImagePan(hit,c,s);image.append(hit);const tools=document.createElement('div');tools.className='direct-image-actions';
      if(s.image)tools.append(directButton('尺寸','设置图片大小',e=>openImageSize(c.id,m.id,e.currentTarget)));
      if(derived){if(c.materials[0].assetId)tools.append(directButton(c.crop?'重选区域':'框选区域','框选放大区域',choose,'zoom'));}
      else{
        const source=directButton(m.hideSource?'来源已隐藏':'来源','编辑图片来源',()=>{selectDirectCard(c.id);openReportField(directFieldId(c.id,'source',m.id));});tools.append(source);
        if(s.image)tools.append(directButton('','更换图片',choose,'upload'));
        tools.append(directButton('更多','图片更多操作',e=>openMaterialMenu(c,m,e.currentTarget)));
      }
      image.append(tools);group.append(image);addImageResizeHandle(group,c,s);
      const fieldOptions={cardId:c.id,materialId:m.id,max:60,multiline:false};
      addDirectField(group,m,'label','图片标签',s.fieldRects.label,fieldOptions);
      if(c.type==='timeline')addDirectField(group,m,'time','时间与阶段',s.fieldRects.time,{...fieldOptions,max:100});
      if(!derived)addDirectField(group,m,'source','图片来源',s.fieldRects.source||{x:s.x,y:s.y+s.h+10,w:s.w,h:40},{...fieldOptions,max:600,multiline:true,menuOnly:!s.fieldRects.source});
      if(['gallery','timeline'].includes(c.type))addDirectField(group,m,'description','图片说明',s.fieldRects.description||{x:s.x,y:s.y+s.h+10,w:s.w,h:40},{...fieldOptions,max:1000,multiline:true,menuOnly:!s.fieldRects.description});
    }
    let emptyIndex=0;
    for(const key of ['observation','inference']){
      const label=c.type==='section'?(key==='observation'?(c.sectionMode==='summary'?'总结要点':'章节导读'):(c.sectionMode==='summary'?'待补充事项':'补充说明')):key==='observation'?'观察记录':'分析与说明';
      const block=l.blocks.find(b=>b.key===key),r=block?{x:68,y:block.y+30,w:944,h:block.lines.length*40+16}:{x:68+emptyIndex++*482,y:l.bottom-38,w:462,h:36};
      addDirectField(group,c,key,label,r,{cardId:c.id,max:key==='observation'?6000:3000,placeholder:'添加'+label});
    }
  }
  positionReportFieldEditor();syncMethodTarget();
}
function openReportField(id){
  if(!finishTextEditor())return;const f=directFields.get(id);if(!f)return;selectDirectCard(f.cardId);reportFieldEditing={...f,original:f.owner[f.key],originalHidden:f.owner.hideSource};
  $('reportFieldLabel').textContent=f.label;$('reportFieldValue').value=f.owner[f.key]||'';$('reportFieldValue').maxLength=f.max;$('reportFieldValue').rows=f.multiline?4:1;$('reportFieldEditor').classList.toggle('compact-field',!f.multiline);$('reportFieldValue').wrap=f.multiline?'soft':'off';reportFieldEditing.before=projectHistory.capture();
  $('reportFieldHelp').textContent=f.multiline?'Ctrl/⌘ Enter 完成':'Enter 完成';$('reportSourceToggle').hidden=f.key!=='source';$('reportHideSource').checked=!!f.owner.hideSource;
  $('reportFieldEditor').hidden=false;positionReportFieldEditor();$('reportFieldValue').focus({preventScroll:true});$('reportFieldValue').select();$('reportFieldEditor').scrollIntoView({block:'nearest',inline:'nearest'});
  document.querySelectorAll('.direct-field').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.fieldId===id)));
}
function positionReportFieldEditor(){
  if(!reportFieldEditing)return;const f=directFields.get(reportFieldEditing.id);if(!f){finishReportFieldEditor();return;}const scale=canvas.clientWidth/W,width=Math.min(f.multiline?Math.max(f.r.w*scale,320):Math.max(Math.min(f.r.w*scale,420),240),$('paper').clientWidth-16),editor=$('reportFieldEditor');
  editor.style.width=width+'px';editor.style.left=Math.max(8,Math.min(f.r.x*scale,$('paper').clientWidth-width-8))+'px';editor.style.top=Math.max(0,f.r.y*scale-8)+'px';
}
function finishReportFieldEditor(cancel=false){
  if(!reportFieldEditing)return;const f=reportFieldEditing;reportFieldEditing=null;$('reportFieldEditor').hidden=true;document.querySelectorAll('.direct-field[aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false'));
  if(cancel){f.owner[f.key]=f.original;if(f.key==='source')f.owner.hideSource=f.originalHidden;if(f.owner===state)$('title').value=state.title;updateCardList();render();}
  if(!cancel&&f.before&&(f.original!==f.owner[f.key]||f.key==='source'&&f.originalHidden!==f.owner.hideSource))projectHistory.push('编辑'+f.label,f.before);
  localProject.request();
}
function revealReportField(cardId,key){
  if(state.tool!=='select')document.querySelector('[data-tool=select]').click();selectDirectCard(cardId);render();const f=directFields.get(directFieldId(cardId,key));if(f)document.querySelector('.preview').scrollTop=Math.max(0,f.r.y*canvas.clientWidth/W-120);
}
let pendingCardDeletion=null,deleteReturnFocus=null;
function deleteReportCard(id){
  if(!finishTextEditor())return;const c=state.cards.find(c=>c.id===id);if(!c)return;pendingCardDeletion=id;deleteReturnFocus=document.activeElement;$('deleteCardName').textContent=c.title||typeNames[c.type];$('deleteCardDialog').showModal();$('cancelDeleteCard').focus();
}
function performReportCardDeletion(id){
  const c=state.cards.find(c=>c.id===id);if(!c)return;
  projectHistory.push('删除卡片');cancelTextEditor();const i=state.cards.indexOf(c);state.deleted={card:c,index:i};state.cards.splice(i,1);state.activeId=state.cards[Math.min(i,state.cards.length-1)]?.id||null;state.pending=null;state.selected=-1;updateCardList();render();syncAnnotationControls();localProject.request(true);
}
function addReportMaterial(cardId){
  if(!finishTextEditor())return;const c=state.cards.find(c=>c.id===cardId);if(!c||!['gallery','timeline'].includes(c.type)||c.materials.length>=(c.type==='gallery'?6:12))return;
  projectHistory.push('添加材料');c.materials.push(material((c.type==='gallery'?'材料 ':'过程图 ')+(c.materials.length+1)));selectDirectCard(c.id);updateCardList();render();localProject.request(true);const last=state.reportLayouts.find(l=>l.card.id===c.id)?.slots.at(-1);if(last)document.querySelector('.preview').scrollTop=Math.max(0,last.y*canvas.clientWidth/W-100);
}
function openMaterialMenu(c,m,trigger){
  if(!finishTextEditor())return;selectDirectCard(c.id);const menu=$('materialActionsPopover');if(menu.matches(':popover-open'))menu.hidePopover();menu.replaceChildren();
  for(const [key,label]of [['label','编辑图片标签'],...(c.type==='timeline'?[['time','编辑时间 / 阶段']]:[]),...(['gallery','timeline'].includes(c.type)?[['description','编辑图片说明']]:[]),['source','编辑图片来源']])menu.append(directButton(label,label,()=>{menu.hidePopover();openReportField(directFieldId(c.id,key,m.id));}));
  if(['gallery','timeline'].includes(c.type))for(const [label,delta]of [['上移图片',-1],['下移图片',1],['删除图片',0]]){
    const i=c.materials.indexOf(m),b=directButton(label,label,()=>{menu.hidePopover();if(delta===0){requestAction('删除图片？',m.label||'图片材料','可撤销删除。',()=>removeReportMaterial(c.id,m.id));return;}projectHistory.push('材料排序');if(delta){c.materials.splice(i,1);c.materials.splice(i+delta,0,m);}else{c.materials.splice(i,1);state.arrows=state.arrows.filter(a=>!usesMaterial(a,c.id,m.id));state.pageHistory={undo:[],redo:[]};}state.selected=-1;updateCardList();render();syncAnnotationControls();localProject.request(true);});
    b.disabled=delta===0?c.materials.length<=(c.type==='gallery'?2:1):i+delta<0||i+delta>=c.materials.length;menu.append(b);
  }
  const r=trigger.getBoundingClientRect();menu.style.left=Math.max(12,Math.min(r.right-240,innerWidth-252))+'px';menu.style.top=Math.max(12,Math.min(r.bottom+8,innerHeight-350))+'px';menu.showPopover();
}
function setupDirectEditor(){
  $('cancelDeleteCard').onclick=()=>$('deleteCardDialog').close();
  $('confirmDeleteCard').onclick=()=>{if(pendingCardDeletion)performReportCardDeletion(pendingCardDeletion);deleteReturnFocus=null;$('deleteCardDialog').close();};
  $('deleteCardDialog').addEventListener('close',()=>{pendingCardDeletion=null;const target=deleteReturnFocus?.isConnected?deleteReturnFocus:$('restoreDeleted').hidden?$('addCard'):$('restoreDeleted');target.focus({preventScroll:true});deleteReturnFocus=null;});
  $('closeMethodExample').onclick=()=>$('methodExampleDialog').close();
  const menu=document.createElement('div');menu.id='materialActionsPopover';menu.popover='auto';menu.className='studio-popover material-menu';document.body.append(menu);
  $('reportFieldValue').oninput=()=>{const f=reportFieldEditing;if(!f)return;f.owner[f.key]=$('reportFieldValue').value;if(f.owner===state)$('title').value=state.title;if(f.key==='title')updateCardList();render();localProject.request();};
  $('reportHideSource').onchange=()=>{if(!reportFieldEditing)return;reportFieldEditing.owner.hideSource=$('reportHideSource').checked;render();localProject.request();};
  $('confirmReportField').onclick=()=>finishReportFieldEditor();$('cancelReportField').onclick=()=>finishReportFieldEditor(true);
  $('reportFieldValue').addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finishReportFieldEditor(true);}else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey||!reportFieldEditing?.multiline&&!e.shiftKey)){e.preventDefault();finishReportFieldEditor();document.querySelector('.preview').focus({preventScroll:true});}});
  document.addEventListener('pointerdown',e=>{if(reportFieldEditing&&!$('reportFieldEditor').contains(e.target))finishReportFieldEditor();},true);
  new ResizeObserver(()=>{if(state.reportLayouts)syncDirectEditor();}).observe($('paper'));
}
