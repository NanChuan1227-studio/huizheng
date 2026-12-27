// Portable, offline ZIP containers. Entries are stored verbatim, including originals.
const archiveLimit=512*1024*1024,utf8=new TextEncoder(),unutf8=new TextDecoder('utf-8',{fatal:true});
const crcTable=Array.from({length:256},(_,i)=>{for(let n=0;n<8;n++)i=(i&1)?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
function archiveCRC(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
async function makeArchive(entries){
 let offset=0;const body=[],directory=[];
 for(const entry of entries){const name=utf8.encode(entry.name),data=new Uint8Array(await entry.blob.arrayBuffer());if(offset+data.length>archiveLimit)throw Error('项目超过 512 MB，请分成多个项目备份。');const crc=archiveCRC(data),head=new Uint8Array(30+name.length),h=new DataView(head.buffer);h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);head.set(name,30);
 const central=new Uint8Array(46+name.length),d=new DataView(central.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);central.set(name,46);body.push(head,data);directory.push(central);offset+=head.length+data.length;
 }
 const size=directory.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);return new Blob([...body,...directory,end],{type:'application/zip'});
}
async function readArchive(file){
 if(file.size<22||file.size>archiveLimit)throw Error('请选择不超过 512 MB 的绘证项目文件。');const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),end=bytes.length-22;
 if(v.getUint32(end,true)!==0x06054b50||v.getUint16(end+4,true)||v.getUint16(end+6,true)||v.getUint16(end+20,true))throw Error('项目文件不完整。');const count=v.getUint16(end+10,true),size=v.getUint32(end+12,true),start=v.getUint32(end+16,true);if(count>500||start+size!==end)throw Error('项目目录异常。');let at=start;const entries=new Map();
 for(let i=0;i<count;i++){
  if(at+46>end||v.getUint32(at,true)!==0x02014b50)throw Error('项目目录损坏。');const length=v.getUint32(at+24,true),packed=v.getUint32(at+20,true),n=v.getUint16(at+28,true),extra=v.getUint16(at+30,true),comment=v.getUint16(at+32,true),local=v.getUint32(at+42,true),crc=v.getUint32(at+16,true);
  if(v.getUint16(at+10,true)!==0||packed!==length||at+46+n+extra+comment>end||local+30>start||v.getUint32(local,true)!==0x04034b50)throw Error('不支持此项目格式。');const name=unutf8.decode(bytes.subarray(at+46,at+46+n)),dataAt=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);
  if(!/^(project\.json|assets\/[a-zA-Z0-9_-]+)$/.test(name)||entries.has(name)||dataAt+length>start||v.getUint32(local+18,true)!==length)throw Error('项目文件结构异常。');const data=bytes.subarray(dataAt,dataAt+length);if(archiveCRC(data)!==crc)throw Error('项目文件校验失败。');entries.set(name,data);at+=46+n+extra+comment;
 }if(at!==end||!entries.has('project.json'))throw Error('未找到项目内容。');return entries;
}
function projectFilename(){return(state.title||'未命名报告').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,70);}
function downloadFile(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
async function backupProject(raw=false){
 try{if(!raw&&!finishTextEditor())return;const source=raw?localProject.rawLoad:null,p=source?.project||localProject.snapshot(),assets=source?source.assets:p.assetIds.map(id=>state.assets.get(id));if(!p)throw Error('未找到可备份的项目。');
 const metadata=assets.filter(a=>a?.blob instanceof Blob&&p.assetIds.includes(a.id)).map(a=>({id:a.id,name:a.name||'',type:a.blob.type}));const entries=[{name:'project.json',blob:new Blob([JSON.stringify({format:'huizheng-project',version:1,project:p,assets:metadata})],{type:'application/json'})}];metadata.forEach(m=>entries.push({name:'assets/'+m.id,blob:assets.find(a=>a.id===m.id).blob}));
 downloadFile(await makeArchive(entries),(p.title||'绘证项目').replace(/[\\/:*?"<>|]/g,'_').slice(0,70)+'.huizheng');$('status').textContent='备份已下载。';
 }catch(e){$('status').textContent='备份失败：'+e.message;}
}
let stagedProject=null;
async function stageProjectFile(file){
 try{if(!file)return;$('projectFileStatus').textContent='正在检查项目与图片…';const entries=await readArchive(file),data=JSON.parse(unutf8.decode(entries.get('project.json')));if(data.format!=='huizheng-project'||data.version!==1||!data.project||!Array.isArray(data.assets)||data.assets.length>400)throw Error('请选择绘证导出的项目文件。');
 const p=structuredClone(data.project);if(entries.size!==data.assets.length+1)throw Error('项目包含未登记的文件。');if(!Array.isArray(p.assetIds)||new Set(p.assetIds).size!==p.assetIds.length||data.assets.length!==p.assetIds.length)throw Error('图片清单异常。');const assets=new Map();
 for(const m of data.assets){if(!m||typeof m.id!=='string'||assets.has(m.id)||!p.assetIds.includes(m.id)||!entries.has('assets/'+m.id)||!['image/png','image/jpeg','image/webp'].includes(m.type)||typeof m.name!=='string')throw Error('图片清单异常。');const blob=new Blob([entries.get('assets/'+m.id)],{type:m.type});if(blob.size>15*1024*1024)throw Error('单张原图超过 15 MB。');assets.set(m.id,await localProject.decode({id:m.id,name:m.name,blob}));}
 if(p.schemaVersion===1||p.schemaVersion===2)throw Error('此备份版本过旧，请用原网页重新导出项目。');localProject.validate(p,assets);stagedProject={project:p,assets};$('importName').textContent=p.title||'未命名报告';$('importSummary').textContent=p.cards.length+' 张卡片   '+assets.size+' 张原图。导入后替换当前长图。';$('importProjectDialog').showModal();$('projectFileStatus').textContent='项目检查完成。';
 }catch(e){stagedProject=null;$('projectFileStatus').textContent='导入失败：'+e.message;}$('projectFile').value='';
}
