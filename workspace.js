const $ = id => document.getElementById(id);
const canvas=$('report'),ctx=canvas.getContext('2d'),W=1080,MAX_HEIGHT=16000,MAX_AREA=18000000;
const uid=()=>crypto.randomUUID(),typeNames={comparison:'双图对比',detail:'单图细节',timeline:'时间线',zoom:'局部放大',gallery:'多图归组',section:'章节与总结'};
const state={title:'我的观察记录',cards:[],activeId:null,assets:new Map(),zones:[],imageRects:new Map(),pending:null,selected:-1,tool:'select',exporting:false,blocked:false,histories:new Map(),deleted:null,pageAnnotations:[],pageHistory:{undo:[],redo:[]},cardFrames:new Map()};
const activeCard=()=>state.cards.find(c=>c.id===state.activeId);
const history=()=>state.pageHistory;
Object.defineProperties(state,{arrows:{get:()=>state.pageAnnotations,set:v=>{state.pageAnnotations=v;}},undo:{get:()=>history().undo,set:v=>{history().undo=v;}},redo:{get:()=>history().redo,set:v=>{history().redo=v;}}});
function material(label=''){return {id:uid(),assetId:null,label,source:'',hideSource:false,time:'',description:''};}
function createCard(type){const c={id:uid(),type,title:typeNames[type],observation:'',inference:'',annotations:[],materials:Array.from({length:type==='section'?0:['comparison','timeline','gallery','zoom'].includes(type)?2:1},(_,i)=>material(type==='comparison'?'对比材料 '+(i?'B':'A'):type==='timeline'?'过程图 '+(i+1):type==='gallery'?'材料 '+(i+1):type==='zoom'?(i?'放大区域':'原图'):'细节材料'))};if(type==='zoom')c.crop=null;if(type==='gallery')c.columns=2;if(type==='section')c.sectionMode='chapter';return c;}
function wrap(text,max,font){ctx.font=font;const lines=[];for(const p of String(text).split('\n')){let line='';for(const ch of p){if(line&&ctx.measureText(line+ch).width>max){lines.push(line);line=ch;}else line+=ch;}lines.push(line);}return lines;}
function reportHeight(){return state.totalHeight||canvas.height;}
function point(e){const b=canvas.getBoundingClientRect();return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*W/b.width+(state.renderOffset||0)};}
function hit(p){return state.zones.findIndex(r=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);}
function annotationRect(a){if(a.space==='page')return {x:0,y:0,w:W,h:reportHeight()};return a.space==='image'?state.imageRects.get(a.materialId):state.zones.find(z=>z.cardId===a.cardId);}
function markBase(a){return a.baseWidth || (a.space==='image'?462:944);}
function render(options={}){
  const theme=getReportTheme();syncThemeControls();syncStudioControls();
  const titleLines=wrap(state.title||'未命名报告',944,'bold 42px sans-serif');let y=145+titleLines.length*56;const layouts=[];
  state.zones=[];state.imageRects=new Map();state.cardFrames=new Map();
  for(const [index,c]of state.cards.entries()){
    const heading=wrap(c.title||typeNames[c.type],944,c.type==='section'?'bold 38px sans-serif':'bold 30px sans-serif'),layout={card:c,index,top:y,heading,slots:[],blocks:[]};y+=heading.length*(c.type==='section'?50:42)+42;const zoneTop=y;
    const columns=c.type==='gallery'?(c.columns||2):['comparison','zoom'].includes(c.type)?2:1;
    const rows=[];for(let start=0;start<c.materials.length;start+=columns)rows.push(c.materials.slice(start,start+columns));
    for(const row of rows){
      const width=(944-20*(columns-1))/columns,h=c.type==='gallery'?320:c.type==='timeline'?360:480;
      const slots=row.map((m,i)=>{
        const s={m,x:68+i*(width+20),y,w:width,h},crop=c.type==='zoom'&&m===c.materials[1]?c.crop:null,img=c.type==='zoom'&&m===c.materials[1]&&!crop?null:state.assets.get(m.assetId)?.image;
        if(img){s.image=img;s.crop=crop;s.size=imageDisplaySize(img,crop,width,h,m.imageScale);s.frameHeight=s.size.frameHeight;s.rect={x:s.x+(width-s.size.w)/2,y,w:s.size.w,h:s.size.h};}else s.frameHeight=h;
        if(c.type==='zoom'&&m===c.materials[0]&&c.crop)s.positionBox=c.crop;
        if(c.type==='zoom'&&m===c.materials[1])s.placeholder='框选后自动生成放大图';
        s.timeLines=c.type==='timeline'?wrap(m.time||'时间 / 阶段未填写',width,'20px sans-serif'):[];
        s.labels=wrap(m.label||'图片材料',width,'bold 23px sans-serif');
        s.sources=!m.hideSource&&m.source.trim()?wrap('来源：'+m.source,width,'20px sans-serif'):[];s.notes=['timeline','gallery'].includes(c.type)&&m.description?wrap(m.description,width,'23px sans-serif'):[];
        s.captionHeight=(s.timeLines.length?s.timeLines.length*28+8:0)+s.labels.length*34+(s.sources.length?16+s.sources.length*30:0)+(s.notes.length?16+s.notes.length*34:0);return s;
      });for(const s of slots){if(s.rect){s.rect=positionedImageRect({x:s.x,y:s.y,w:s.w,h:s.h},s.size,s.m.imagePosition);state.imageRects.set(s.m.id,{...s.rect,cardId:c.id,clip:{x:s.x,y:s.y,w:s.w,h:s.h}});}}layout.slots.push(...slots);y+=h+34+Math.max(...slots.map(s=>s.captionHeight))+32;
    }
    if(['timeline','gallery','zoom'].includes(c.type))layout.slots.forEach(s=>{if(s.rect||c.type!=='timeline')state.zones.push({...s.rect?visibleImageRect(state.imageRects.get(s.m.id)):{x:s.x,y:s.y,w:s.w,h:s.h},cardId:c.id,materialId:s.m.id,space:'image'});});
    else state.zones.push({cardId:c.id,x:68,y:zoneTop,w:944,h:c.type==='section'?1:layout.slots[0].h,space:'card'});
    const sections=[];if(c.observation.trim())sections.push([c.type==='section'?(c.sectionMode==='summary'?'总结要点':'章节导读'):'观察记录',c.observation,'observation']);if(c.inference.trim())sections.push([c.type==='section'?(c.sectionMode==='summary'?'待补充事项':'补充说明'):'分析与说明',c.inference,'inference']);
    for(const [title,text,key]of sections){const lines=wrap(text,944,'25px sans-serif');layout.blocks.push({title,lines,y,key});y+=52+lines.length*40+30;}
    layout.bottom=y;y+=90;state.cardFrames.set(c.id,{x:0,y:layout.top,w:W,h:y-layout.top});layouts.push(layout);
  }
  if(!state.cards.length)y+=120;const H=Math.ceil(y+150);state.totalHeight=H;state.blocked=H>MAX_HEIGHT||W*H>MAX_AREA;
  const scale=canvas.clientWidth/W||1,pane=document.querySelector('.preview'),top=Math.max(0,(pane.getBoundingClientRect().top-$('paper').getBoundingClientRect().top)/scale);
  const offset=options.offset??(state.blocked?Math.min(Math.max(0,H-4000),Math.max(0,Math.floor((top-800)/2000)*2000)):0),height=options.height??(state.blocked?Math.min(4000,H-offset):H);state.renderOffset=offset;
  canvas.width=W;canvas.height=height;canvas.style.position=state.blocked?'absolute':'';canvas.style.top=offset*scale+'px';$('paper').style.height=state.blocked?H*scale+'px':'';ctx.fillStyle=theme.background;ctx.fillRect(0,0,W,height);ctx.save();ctx.translate(0,-offset);
  ctx.fillStyle=theme.accent;ctx.font='20px sans-serif';ctx.fillText('视觉观察记录',68,70);ctx.fillStyle=theme.heading;ctx.font='bold 42px sans-serif';titleLines.forEach((l,i)=>ctx.fillText(l,68,140+i*56));
  for(const l of layouts){
    ctx.fillStyle=theme.accent;ctx.font='18px sans-serif';ctx.fillText(String(l.index+1).padStart(2,'0')+' / '+(l.card.type==='section'?(l.card.sectionMode==='summary'?'总结':'章节'):typeNames[l.card.type]),68,l.top);ctx.fillStyle=theme.heading;ctx.font=l.card.type==='section'?'bold 38px sans-serif':'bold 30px sans-serif';l.heading.forEach((t,i)=>ctx.fillText(t,68,l.top+40+i*(l.card.type==='section'?50:42)));
    for(const s of l.slots){
      ctx.fillStyle=theme.matte;ctx.fillRect(s.x,s.y,s.w,s.h);ctx.save();ctx.beginPath();ctx.rect(s.x,s.y,s.w,s.h);ctx.clip();if(s.image){if(s.crop)ctx.drawImage(s.image,s.crop.x*s.image.width,s.crop.y*s.image.height,s.crop.w*s.image.width,s.crop.h*s.image.height,s.rect.x,s.rect.y,s.rect.w,s.rect.h);else ctx.drawImage(s.image,s.rect.x,s.rect.y,s.rect.w,s.rect.h);if(s.positionBox)drawCropBox(ctx,s.rect,s.positionBox);}else{ctx.fillStyle=theme.placeholder;ctx.font='23px sans-serif';ctx.fillText(s.placeholder||'待添加图片',s.x+30,s.y+s.h/2);}ctx.restore();
      let cy=s.y+s.h+36;s.fieldRects={};
      if(s.timeLines.length){s.fieldRects.time={x:s.x,y:cy-23,w:s.w,h:s.timeLines.length*28};ctx.fillStyle=theme.accent;ctx.font='20px sans-serif';s.timeLines.forEach(t=>{ctx.fillText(t,s.x,cy);cy+=28;});cy+=8;}
      s.fieldRects.label={x:s.x,y:cy-26,w:s.w,h:s.labels.length*34};ctx.fillStyle=theme.body;ctx.font='bold 23px sans-serif';s.labels.forEach(t=>{ctx.fillText(t,s.x,cy);cy+=34;});
      if(s.sources.length){cy+=16;s.fieldRects.source={x:s.x,y:cy-23,w:s.w,h:s.sources.length*30};ctx.fillStyle=theme.muted;ctx.font='20px sans-serif';s.sources.forEach(t=>{ctx.fillText(t,s.x,cy);cy+=30;});}
      if(s.notes.length){cy+=16;s.fieldRects.description={x:s.x,y:cy-26,w:s.w,h:s.notes.length*34};ctx.fillStyle=theme.body;ctx.font='23px sans-serif';s.notes.forEach(t=>{ctx.fillText(t,s.x,cy);cy+=34;});}
    }

    for(const b of l.blocks){ctx.fillStyle=theme.accent;ctx.font='bold 22px sans-serif';ctx.fillText(b.title,68,b.y+12);ctx.fillStyle=theme.body;ctx.font='25px sans-serif';b.lines.forEach((t,i)=>ctx.fillText(t,68,b.y+60+i*40));}
    ctx.fillStyle=theme.line;ctx.fillRect(68,l.bottom+20,944,1);
  }
  if(!state.cards.length){ctx.fillStyle=theme.muted;ctx.font='25px sans-serif';ctx.fillText('添加一张卡片开始',68,y-40);}
  ctx.fillStyle=theme.line;ctx.fillRect(68,H-145,944,2);ctx.fillStyle=theme.muted;ctx.font='18px sans-serif';ctx.fillText('绘证',68,H-85);
  state.pageAnnotations.forEach(drawAnnotation);if(state.pending&&!state.exporting)drawAnnotation(state.pending);drawSelection();ctx.restore();
  state.reportLayouts=layouts;state.reportTitleRect={x:68,y:96,w:944,h:titleLines.length*56};
  $('dimensions').textContent='1080 × '+H+' px';$('reportLimit').hidden=!state.blocked;$('reportLimit').textContent='长图请使用分段导出。';positionTextEditor();syncDirectEditor();
}
function updateCardList(){
  const list=$('cardList');list.replaceChildren();state.cards.forEach((c,i)=>{
    const li=document.createElement('li');li.draggable=true;li.dataset.cardId=c.id;li.className=c.id===state.activeId?'active':'';
    const select=document.createElement('button');select.type='button';select.className='card-select';select.title=typeNames[c.type];select.setAttribute('aria-pressed',String(c.id===state.activeId));
    const number=document.createElement('span');number.className='card-index';number.textContent=String(i+1).padStart(2,'0');
    const symbol=document.createElement('span');symbol.className='card-type-icon';symbol.append(iconElement(c.type));
    const copy=document.createElement('span');copy.className='card-item-copy';const name=document.createElement('strong');name.textContent=c.title||typeNames[c.type];const meta=document.createElement('small');meta.textContent=c.type==='section'?(c.sectionMode==='summary'?'总结   纯文字':'章节   纯文字'):c.type==='zoom'?'局部放大   '+(c.crop?'已框选':'待框选'):typeNames[c.type]+'   '+c.materials.filter(m=>m.assetId).length+'/'+c.materials.length+' 张图片';copy.append(name,meta);select.append(number,symbol,copy);select.onclick=()=>activateCard(c.id);li.append(select);
    for(const [text,delta]of [['up',-1],['down',1]]){const b=document.createElement('button');b.type='button';b.className='card-order';b.append(iconElement(text));b.setAttribute('aria-label',(delta<0?'上移':'下移')+'第'+(i+1)+'张卡片');b.disabled=i+delta<0||i+delta>=state.cards.length;b.onclick=()=>moveCard(c.id,i+delta);li.append(b);}
    const remove=document.createElement('button');remove.type='button';remove.className='card-order card-remove';remove.append(iconElement('delete'));remove.setAttribute('aria-label','删除第'+(i+1)+'张卡片');remove.title='删除这张卡片';remove.onclick=()=>deleteReportCard(c.id);li.append(remove);
    li.ondragstart=e=>{e.dataTransfer.setData('text/plain',c.id);e.dataTransfer.effectAllowed='move';};li.ondragover=e=>e.preventDefault();li.ondrop=e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(state.cards.some(c=>c.id===id))moveCard(id,state.cards.findIndex(c=>c.id===li.dataset.cardId));};list.append(li);
  });$('cardCount').textContent=state.cards.length+' 张';$('restoreDeleted').hidden=!state.deleted;$('restoreDeleted').disabled=state.cards.length>=30;
  const selected=list.querySelector('.card-select[aria-pressed=true]');if(selected){const b=selected.getBoundingClientRect(),r=list.getBoundingClientRect();if(b.bottom>r.bottom)list.scrollTop+=b.bottom-r.bottom;else if(b.top<r.top)list.scrollTop-=r.top-b.top;}
}
function activateCard(id,scroll=true){if(!finishTextEditor())return false;state.activeId=id;state.pending=null;state.selected=-1;updateCardList();populateEditor();render();syncAnnotationControls();if(scroll){const frame=state.cardFrames.get(id);if(frame)document.querySelector('.preview').scrollTop=Math.max(0,frame.y*canvas.clientWidth/W-28);}localProject.request();return true;}
function moveCard(id,to){if(!finishTextEditor())return;const from=state.cards.findIndex(c=>c.id===id);if(from<0||to<0||to>=state.cards.length||from===to)return;projectHistory.push('卡片排序');const[c]=state.cards.splice(from,1);state.cards.splice(to,0,c);updateCardList();render();localProject.request(true);}
function populateEditor(){syncMethodTarget();}
async function uploadImage(cardId,materialId,input,droppedFile){
  const file=droppedFile||input.files[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024){$('status').textContent='请选择不超过 15 MB 的 JPG、PNG 或 WebP 图片。';input.value='';return;}const url=URL.createObjectURL(file);input.closest('.direct-image')?.classList.add('is-uploading');
  try{const image=new Image();image.src=url;await image.decode();if(image.width*image.height>40000000)throw Error();const c=state.cards.find(c=>c.id===cardId),m=c?.materials.find(m=>m.id===materialId);if(!m)return;projectHistory.push(m.assetId?'更换图片':'添加图片');if(textDraft&&(textDraft.cardId===cardId||usesMaterial(textDraft,cardId,materialId)))cancelTextEditor();const asset={id:uid(),blob:file,name:file.name,image};state.assets.set(asset.id,asset);m.assetId=asset.id;delete m.imagePosition;state.pageAnnotations=state.pageAnnotations.filter(a=>!usesMaterial(a,cardId,m.id)&&!(c.type==='zoom'&&usesMaterial(a,cardId,c.materials[1].id)));if(c.type==='zoom'){c.crop=null;c.materials[1].assetId=null;delete c.materials[1].imagePosition;}state.pageHistory={undo:[],redo:[]};state.selected=-1;if(state.activeId===cardId){state.selected=-1;state.pending=null;}updateCardList();render();syncAnnotationControls();localProject.request(true);$('status').textContent=c.type==='zoom'?'原图已放入，点击右侧放大图占位继续框选。':'图片已更换。';}catch{$('status').textContent='图片无法解码或尺寸过大，请更换图片。';}finally{URL.revokeObjectURL(url);input.closest('.direct-image')?.classList.remove('is-uploading');input.value='';}
}
function setupApp(){
  $('title').oninput=()=>{state.title=$('title').value;render();localProject.request();};
  $('addCard').onclick=()=>{if(!finishTextEditor())return;if(state.cards.length>=30){$('status').textContent='一个项目最多 30 张卡片。';return;}projectHistory.push('添加卡片');if(state.tool!=='select')document.querySelector('[data-tool=select]').click();const c=createCard($('newCardType').value);state.cards.push(c);activateCard(c.id);localProject.request(true);};
  $('restoreDeleted').onclick=()=>{if(!state.deleted||state.cards.length>=30||!finishTextEditor())return;const d=state.deleted;state.cards.splice(Math.min(d.index,state.cards.length),0,d.card);state.deleted=null;activateCard(d.card.id);localProject.request(true);};
  $('zoom').onchange=()=>{$('paper').style.width=$('zoom').value+'%';localProject.request();};
  $('export').onclick=async()=>{if(!finishTextEditor())return;render();if(state.blocked){$('status').textContent='报告超出 16,000 px 安全限制，请减少卡片后再导出。';return;}const btn=$('export');btn.disabled=true;try{state.exporting=true;render();const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'));const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='视觉观察报告.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);$('status').textContent='PNG 已生成，包含 '+state.cards.length+' 张卡片。';}catch{$('status').textContent='导出失败，请减少图片或报告高度后重试。';}finally{state.exporting=false;render();btn.disabled=false;}};
  setupThemes();setupMethodLibrary();setupExtendedCards();setupAnnotations();setupStudioUI();setupImageResize();setupImagePosition();setupDirectEditor();setupReleaseUI();render();setupLocalSave();
}
setupApp();
