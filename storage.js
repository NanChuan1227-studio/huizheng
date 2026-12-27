// Keep the original database/stores; promote card marks to a project layer (v3).
// Older projects are backed up atomically with their first upgraded write.
const localProject={
  db:null,ready:false,restoring:false,revision:0,savedRevision:0,timer:null,writing:null,assetIds:new Set(),protectedIds:new Set(),failure:null,legacy:null,previous:null,diskToken:null,rawLoad:null,recoverable:null,
  settings:['zoom','markColor','markWidth','theme'],
  show(kind,message){$('saveStatus').dataset.state=kind;$('saveStatus').textContent=message;$('retrySave').hidden=kind!=='failed';},
  open(){return new Promise((resolve,reject)=>{
    let request;try{request=indexedDB.open('huizheng-local',1);}catch(e){reject(e);return;}let blocked=false;
    request.onupgradeneeded=()=>{request.result.createObjectStore('projects',{keyPath:'id'});request.result.createObjectStore('assets',{keyPath:'id'});};
    request.onblocked=()=>{blocked=true;reject(Error('本地数据库被其他页面占用，请关闭其他工作台后重试。'));};request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{if(blocked){request.result.close();return;}const db=request.result;db.onversionchange=()=>{db.close();this.db=null;this.failure=Error('本地存储已更新，请刷新。');this.show('failed','本地存储已更新，请刷新后继续。');};resolve(db);};
  });},
  load(){return new Promise((resolve,reject)=>{
    const tx=this.db.transaction(['projects','assets'],'readonly');let project,backup,backup2,remaining=3;const assets=[];
    const loaded=()=>{if(--remaining)return;const ids=[...new Set([...(project?.assetIds||[]),...(backup?.assetIds||[]),...(backup2?.assetIds||[])])];for(const id of ids){const req=tx.objectStore('assets').get(id);req.onsuccess=()=>{if(req.result)assets.push(req.result);};}};
    const p=tx.objectStore('projects').get('current');p.onsuccess=()=>{project=p.result;loaded();};const b=tx.objectStore('projects').get('legacy-v1-backup');b.onsuccess=()=>{backup=b.result;loaded();};
    const b2=tx.objectStore('projects').get('legacy-v2-backup');b2.onsuccess=()=>{backup2=b2.result;loaded();};
    tx.oncomplete=()=>resolve({project,backup,backup2,assets});tx.onabort=tx.onerror=()=>reject(tx.error||Error('读取失败，原项目已保留。'));
  });},
  async decode(asset){if(!(asset.blob instanceof Blob))throw Error('图片文件缺失。');const url=URL.createObjectURL(asset.blob);try{const image=new Image();image.src=url;await image.decode();if(!image.width||!image.height||image.width*image.height>40000000)throw Error('图片尺寸异常。');return {...asset,image};}finally{URL.revokeObjectURL(url);}},
  migrate(old){
    if(!old.fields||!Array.isArray(old.assetIds)||old.assetIds.length!==2||!Array.isArray(old.annotations))throw Error('旧项目结构异常。');
    const c=createCard('comparison'),f=old.fields;c.title=f.title||'双图对比';c.observation=f.description||'';c.inference=f.inference||'';
    c.materials.forEach((m,i)=>{m.assetId=old.assetIds[i];m.label=f[i?'labelRight':'labelLeft']||'';m.source=f[i?'sourceRight':'sourceLeft']||'';m.hideSource=!!old.hiddenSources?.[i];});
    const mark=a=>({...a,type:a.type||'arrow',cardId:c.id,space:'image',materialId:c.materials[a.side===1?1:0].id});
    c.annotations=old.annotations.map(mark);this.legacy=structuredClone(old);this.protectedIds=new Set(old.assetIds);
    return {schemaVersion:2,assetIds:old.assetIds,title:f.title||'视觉观察报告',cards:[c],activeId:c.id,deleted:null,settings:Object.fromEntries(this.settings.filter(id=>[...$(id).options].some(o=>o.value===old.settings?.[id])).map(id=>[id,old.settings[id]])),textDraft:old.textDraft?mark(old.textDraft):null};
  },
  validate(project,assets){
    if(!project||!Array.isArray(project.assetIds)||!project.assetIds.every(id=>typeof id==='string')||new Set(project.assetIds).size!==project.assetIds.length||project.schemaVersion!==3||typeof project.title!=='string'||project.title.length>80||!Array.isArray(project.cards)||project.cards.length>30||!Array.isArray(project.annotations)||project.annotations.length>10000)throw Error('项目版本或结构异常。');
    if(!project.settings||typeof project.settings!=='object'||Array.isArray(project.settings))throw Error('项目设置异常。');for(const [id,value]of Object.entries(project.settings))if(!this.settings.includes(id)||typeof value!=='string'||![...$(id).options].some(o=>o.value===value))throw Error('项目设置异常。');
    const ids=new Set(),materialIds=new Set(),unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
    for(const c of [...project.cards,...(project.deleted?[project.deleted.card]:[])]){
      if(!c||typeof c.id!=='string'||ids.has(c.id)||!Object.hasOwn(typeNames,c.type)||!Array.isArray(c.materials)||!Array.isArray(c.annotations))throw Error('卡片数据异常。');ids.add(c.id);
      for(const [key,max]of [['title',120],['observation',6000],['inference',3000]])if(typeof c[key]!=='string'||c[key].length>max)throw Error('卡片文字异常。');
      if(['comparison','zoom'].includes(c.type)&&c.materials.length!==2||c.type==='detail'&&c.materials.length!==1||c.type==='timeline'&&(c.materials.length<1||c.materials.length>12)||c.type==='gallery'&&(c.materials.length<2||c.materials.length>6)||c.type==='section'&&c.materials.length!==0)throw Error('卡片图片数量异常。');
      if(c.type==='gallery'&&![2,3].includes(c.columns)||c.type==='section'&&!['chapter','summary'].includes(c.sectionMode))throw Error('卡片布局异常。');
      for(const m of c.materials)if(m.imagePosition!==undefined&&(!m.imagePosition||!unit(m.imagePosition.x)||!unit(m.imagePosition.y)))throw Error('图片位置异常。');
      if(c.type==='zoom'&&c.crop&&(!['x','y','w','h'].every(k=>Number.isFinite(c.crop[k]))||c.crop.x<0||c.crop.y<0||c.crop.w<=0||c.crop.h<=0||c.crop.x+c.crop.w>1+1e-9||c.crop.y+c.crop.h>1+1e-9||!c.materials[0].assetId||c.materials[0].assetId!==c.materials[1].assetId))throw Error('框选区域异常。');
      for(const m of c.materials){if(typeof m.id!=='string'||materialIds.has(m.id))throw Error('材料编号异常。');materialIds.add(m.id);if(m.assetId&&!assets.has(m.assetId))throw Error('本地图片缺失。');if(m.imageScale!==undefined&&(!Number.isFinite(m.imageScale)||m.imageScale<.25||m.imageScale>2))throw Error('图片大小异常。');for(const [k,max]of [['label',60],['source',600],['time',100],['description',1000]])if(typeof m[k]!=='string'||m[k].length>max)throw Error('材料文字异常。');}
      for(const a of c.annotations){if(a.cardId!==c.id||!['arrow','brush','text'].includes(a.type)||!['image','card'].includes(a.space)||!Number.isFinite(a.width))throw Error('标注数据异常。');if(a.space==='image'&&!c.materials.some(m=>m.id===a.materialId&&m.assetId))throw Error('标注关联材料缺失。');if(a.type==='arrow'&&![a.x1,a.y1,a.x2,a.y2].every(unit)||a.type==='text'&&(!unit(a.x)||!unit(a.y)||typeof a.text!=='string')||a.type==='brush'&&(!Array.isArray(a.points)||!a.points.length||!a.points.every(p=>unit(p.x)&&unit(p.y))))throw Error('标注坐标异常。');}
    }
    const anchor=p=>p&&['image','card','page','footer'].includes(p.kind)&&unit(p.x)&&(p.kind==='image'?unit(p.y)&&typeof p.materialId==='string'&&typeof p.assetId==='string':p.kind==='card'?typeof p.cardId==='string'&&Number.isFinite(p.dy)&&p.dy>=0:p.kind==='footer'?Number.isFinite(p.dy):Number.isFinite(p.y)&&p.y>=0);
    for(const a of project.annotations){
      if(!['arrow','brush','text'].includes(a.type)||!Number.isFinite(a.width)||a.width<1||a.width>30||typeof a.color!=='string'||!/^#[a-fA-F0-9]{6}$/.test(a.color))throw Error('整页标注异常。');
      if(a.space==='page'){
        if(a.type==='text'&&a.text?.length>120||a.anchors?.length>100000)throw Error('标注内容过长。');
        if(a.type==='text'?(typeof a.text!=='string'||!anchor(a.anchor)):(!Array.isArray(a.anchors)||!a.anchors.length||!a.anchors.every(anchor)||a.type==='arrow'&&a.anchors.length!==2))throw Error('整页标注锚点异常。');
      }else if(!['image','card'].includes(a.space)||typeof a.cardId!=='string')throw Error('旧标注数据异常。');
    }
  },
  migratePage(p,backup){
    if(backup){this.previous=structuredClone(p);p.assetIds.forEach(id=>this.protectedIds.add(id));}
    const marks=[];
    for(const c of [...p.cards,...(p.deleted?[p.deleted.card]:[])]){for(const a of c.annotations){marks.push({...a,assetId:a.space==='image'?c.materials.find(m=>m.id===a.materialId)?.assetId:a.assetId});}c.annotations=[];}
    return {...p,schemaVersion:3,settings:Object.fromEntries(this.settings.filter(id=>[...$(id).options].some(o=>o.value===p.settings?.[id])).map(id=>[id,p.settings[id]])),annotations:marks};
  },
  snapshot(){
    const cards=structuredClone(state.cards),deleted=state.deleted?structuredClone(state.deleted):null;
    const assetIds=[...new Set([...cards,...(deleted?[deleted.card]:[])].flatMap(c=>c.materials.map(m=>m.assetId).filter(Boolean)))];
    return {id:'current',schemaVersion:3,updatedAt:Date.now(),title:state.title,cards,deleted,assetIds,annotations:structuredClone(state.pageAnnotations),activeId:state.activeId,settings:Object.fromEntries(this.settings.map(id=>[id,$(id).value])),textDraft:textDraft?{...structuredClone(textDraft),text:$('inlineText').value}:null};
  },
  async start(){
    if(this.restoring)return;this.restoring=true;this.ready=false;document.querySelector('main').inert=true;$('export').disabled=true;this.show('loading','正在恢复本地项目…');
    try{
      if(!this.db)this.db=await this.open();const loaded=await this.load();this.rawLoad=loaded;this.diskToken=loaded.project?.writeToken||null;this.recoverable=null;let p=loaded.project,migrated=false;
      this.protectedIds=new Set([...(loaded.backup?.assetIds||[]),...(loaded.backup2?.assetIds||[])]);
      if(p){
        if(p.schemaVersion===1){p=this.migrate(p);migrated=true;}
        if(p.schemaVersion===2){p=this.migratePage(p,!migrated);migrated=true;}
        const decoded=await Promise.allSettled(loaded.assets.map(a=>this.decode(a))),assets=new Map(decoded.filter(r=>r.status==='fulfilled').map(r=>[r.value.id,r.value]));const missing=p.assetIds.filter(id=>!assets.has(id));if(missing.length){this.recoverable={project:p,assets,missing};throw Error(missing.length+' 张图片无法读取，可先下载原数据备份，再恢复其他内容。');}this.validate(p,assets);
        if(cleanLegacyMethodCopy([...p.cards,...(p.deleted?[p.deleted.card]:[])]))migrated=true;
        state.assets=assets;state.cards=p.cards;state.pageAnnotations=p.annotations;state.pageHistory={undo:[],redo:[]};state.title=p.title;state.deleted=p.deleted||null;state.activeId=state.cards.some(c=>c.id===p.activeId)?p.activeId:state.cards[0]?.id||null;
        for(const id of this.settings)if([...$(id).options].some(o=>o.value===p.settings?.[id]))$(id).value=p.settings[id];
        this.assetIds=new Set([...loaded.assets.map(a=>a.id)]);$('paper').style.width=$('zoom').value+'%';
        $('title').value=state.title;updateCardList();populateEditor();render();syncAnnotationControls();
        if(p.textDraft&&annotationView(p.textDraft)){
          if(p.textDraft.cardId&&state.cards.some(c=>c.id===p.textDraft.cardId)){state.activeId=p.textDraft.cardId;updateCardList();populateEditor();}document.querySelector('[data-tool="text"]').click();openTextEditor(p.textDraft);$('inlineText').value=p.textDraft.text||'';
        }
      }else{const c=createCard('comparison');state.cards=[c];state.activeId=c.id;$('title').value=state.title;updateCardList();populateEditor();render();}
      this.failure=null;this.ready=true;this.restoring=false;this.savedRevision=this.revision;hideStorageProblem();syncMethodTarget();
      if(!loaded.project||migrated){this.request(true);await this.flush();}else this.show('saved','已保存   已恢复本地项目');
    }catch(e){this.failure=e;this.ready=false;this.show('failed','恢复失败：'+(e.message||'无法使用本地存储'));showStorageProblem(e.message||'无法读取本地存储。');}
    finally{this.restoring=false;document.querySelector('main').inert=!this.ready;$('export').disabled=!this.ready;}
  },
  request(immediate=false){if(!this.ready||this.restoring)return;this.revision++;clearTimeout(this.timer);this.show(this.failure?'failed':'saving',this.failure?'保存失败：修改暂未保存，请重试。':'保存中…');if(immediate)void this.flush();else this.timer=setTimeout(()=>this.flush(),300);},
  write(project,assets,previousIds){return new Promise((resolve,reject)=>{
    const tx=this.db.transaction(['projects','assets'],'readwrite'),token=uid();let error;tx.oncomplete=()=>{this.diskToken=token;resolve();};tx.onabort=tx.onerror=()=>reject(error||tx.error||Error('本地写入失败'));
    const read=tx.objectStore('projects').get('current');read.onsuccess=()=>{if((read.result?.writeToken||null)!==this.diskToken){error=Object.assign(Error('其他页面已保存新版本。本页修改尚未覆盖它，请先备份本页内容，再读取最新项目。'),{name:'ProjectConflictError'});tx.abort();return;}
      try{const store=tx.objectStore('assets');assets.forEach(a=>{if(!previousIds.has(a.id))store.put({id:a.id,blob:a.blob,name:a.name});});previousIds.forEach(id=>{if(!project.assetIds.includes(id)&&!this.protectedIds.has(id))store.delete(id);});if(this.legacy)tx.objectStore('projects').put({...this.legacy,id:'legacy-v1-backup'});if(this.previous)tx.objectStore('projects').put({...this.previous,id:'legacy-v2-backup'});tx.objectStore('projects').put({...project,writeToken:token});}catch(e){error=e;tx.abort();}
    };
  });},
  offerRecovery(){const recovery=this.recoverable;if(!recovery)return;requestAction('恢复可用内容？','保留卡片、文字与可读取的图片','无法读取的图片会显示为待上传，相关标注会移除。建议先下载原数据备份。',async()=>{try{const p=structuredClone(recovery.project),missing=new Set(recovery.missing);for(const c of [...p.cards,...(p.deleted?[p.deleted.card]:[])]){for(const m of c.materials)if(missing.has(m.assetId))m.assetId=null;if(c.type==='zoom'&&!c.materials[0].assetId){c.crop=null;c.materials[1].assetId=null;}c.annotations=c.annotations.filter(a=>!missing.has(a.assetId));}p.assetIds=p.assetIds.filter(id=>!missing.has(id));p.annotations=p.annotations.filter(a=>!missing.has(a.assetId)&&!(a.anchor&&missing.has(a.anchor.assetId))&&!a.anchors?.some(v=>missing.has(v.assetId)));this.validate(p,recovery.assets);await this.write(p,[...recovery.assets.values()],new Set());await this.start();$('status').textContent='可用内容已恢复，请补充缺失图片。';}catch(e){showStorageProblem('恢复失败：'+e.message);}});},
  async flush(){
    clearTimeout(this.timer);if(!this.ready||this.writing||this.savedRevision===this.revision)return this.writing;
    this.writing=(async()=>{while(this.savedRevision<this.revision){const revision=this.revision;try{this.show('saving','保存中…');const p=this.snapshot(),assets=p.assetIds.map(id=>state.assets.get(id));if(assets.some(a=>!a))throw Error('图片尚未准备完成');if(!this.db)this.db=await this.open();await this.write(p,assets,new Set(this.assetIds));this.assetIds=new Set([...p.assetIds,...this.protectedIds]);this.savedRevision=revision;this.failure=null;this.legacy=null;this.previous=null;}catch(e){this.failure=e;if(e.name==='ProjectConflictError'){this.ready=false;showStorageProblem(e.message,true);}this.show('failed',e.name==='QuotaExceededError'?'保存失败：浏览器空间不足，请释放空间后重试。':'保存失败：当前修改尚未保存，请重试。');return;}}this.show('saved','已保存   当前浏览器');})();
    try{await this.writing;}finally{this.writing=null;}
  }
};
function setupLocalSave(){
  [...localProject.settings,'inlineText'].forEach(id=>$(id).addEventListener('input',()=>localProject.request()));$('retrySave').onclick=()=>localProject.ready?localProject.flush():localProject.start();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void localProject.flush();});window.addEventListener('pagehide',()=>{void localProject.flush();});
  window.addEventListener('beforeunload',e=>{if(localProject.ready&&localProject.savedRevision<localProject.revision){void localProject.flush();e.preventDefault();e.returnValue='';}});void localProject.start();
}
