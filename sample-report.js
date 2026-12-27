// A separate viewer; opening the example never changes the current project.
async function openSampleReport(){
 let dialog=$('sampleDialog');if(dialog){dialog.showModal();return;}
 dialog=releaseDialog('sampleDialog','范例 线条与明暗观察');dialog.classList.add('sample-dialog');
 const sample=document.createElement('canvas');sample.width=1080;sample.height=1570;sample.setAttribute('aria-label','范例报告：线条交汇对比、明暗观察及编号说明');dialog.append(sample);const g=sample.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1080,1570);g.fillStyle='#c44336';g.font='20px sans-serif';g.fillText('视觉观察记录',68,70);g.fillStyle='#26323a';g.font='bold 42px sans-serif';g.fillText('从线条交点到光影关系',68,142);
 const sections=[{key:'line',top:220,title:'01 / 线条交点',lines:['观察：右侧衣领的线延伸到发束，交点已用红圈标出。','分析：沿同一根线追踪其起点、交汇处与终点。']},{key:'light',top:860,title:'02 / 明暗关系',lines:['观察：左上方受光面较亮，右下方暗面较暗。','分析：将光源方向、体块转折和接触阴影放在一起看。']}];
 for(const s of sections){g.fillStyle='#26323a';g.font='bold 30px sans-serif';g.fillText(s.title,68,s.top);const svg=createMethodExampleSvg(METHOD_EXAMPLES[s.key]),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();g.drawImage(image,68,s.top+30,944,516);}finally{URL.revokeObjectURL(url);}g.fillStyle='#43505b';g.font='23px sans-serif';s.lines.forEach((line,i)=>g.fillText(line,68,s.top+585+i*38));}
 const actions=releaseElement('div',undefined,undefined,'release-actions');actions.append(releaseButton('下载范例 PNG','downloadSample',()=>sample.toBlob(b=>{if(b)downloadFile(b,'绘证_成品范例.png');},'image/png')),releaseButton('回到我的报告','closeSample',()=>dialog.close(),'primary-button'));dialog.append(actions);dialog.showModal();
}
