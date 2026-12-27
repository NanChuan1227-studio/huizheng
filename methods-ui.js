let selectedMethodId='light';
function showMethodView(view){$('methodLibrary').dataset.view=view;$('methodBack').hidden=view!=='article';}
function syncMethodTarget(){const c=activeCard();$('methodTarget').textContent=c?'当前卡片：'+(c.title||typeNames[c.type]):'先选一张卡片';$('methodTarget').title=$('methodTarget').textContent;document.querySelectorAll('[data-method-append]').forEach(b=>b.disabled=!c||!localProject.ready);document.querySelectorAll('[data-method-create]').forEach(b=>b.disabled=!localProject.ready);}

function methodElement(tag,text,className){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(className)el.className=className;return el;}
function methodMatches(m){
  const query=$('methodSearch').value.trim().toLowerCase(),group=$('methodCategory').value;
  return (group==='全部'||m.category===group)&&(!query||JSON.stringify(m).toLowerCase().includes(query)||m.sources.some(id=>METHOD_SOURCES[id].title.toLowerCase().includes(query)));
}
function renderMethodList(){
  const matches=METHODS.filter(methodMatches),list=$('methodList');list.replaceChildren();
  $('methodResultCount').textContent=matches.length+' / '+METHODS.length+' 个方法';
  if(!matches.some(m=>m.id===selectedMethodId))selectedMethodId=matches[0]?.id||null;
  for(const m of matches){
    const b=methodElement('button',undefined,'method-list-item');b.type='button';b.dataset.methodId=m.id;b.setAttribute('aria-pressed',String(m.id===selectedMethodId));
    const visual=methodElement('span',undefined,'method-visual');visual.setAttribute('aria-hidden','true');
    if(METHOD_EXAMPLES[m.id]){const svg=createMethodExampleSvg(METHOD_EXAMPLES[m.id]);svg.removeAttribute('role');svg.removeAttribute('aria-label');svg.querySelectorAll('text').forEach(t=>t.remove());visual.append(svg);}
    else{const names={'光影与空间':'perspective','结构与线条':'brush','细节与材质':'palette','来源与过程':'timeline','判断与反证':'comparison'};visual.append(iconElement(names[m.category]||'detail'));}
    const copy=methodElement('span',undefined,'method-item-copy');copy.append(methodElement('strong',m.title),methodElement('span',m.summary,'method-list-summary'));b.append(visual,copy);
    b.onclick=()=>{selectedMethodId=m.id;renderMethodList();showMethodView('article');$('methodArticle').scrollTop=0;$('methodArticle').focus({preventScroll:true});};list.append(b);
  }
  if(!matches.length)list.append(methodElement('p','没搜到，换个关键词试试。','muted'));
  renderMethodArticle();
}
function renderMethodArticle(){
  const article=$('methodArticle');article.replaceChildren();const m=METHODS.find(m=>m.id===selectedMethodId);
  if(!m){article.append(methodElement('h3','没有找到方法'),methodElement('p','试试其他关键词。'));return;}
  article.append(methodElement('h3',m.title),methodElement('p',m.summary,'method-lead'));
  const example=renderMethodExample(m);if(example)article.append(example);
  const section=(title,text,className)=>{const s=methodElement('section',undefined,className);s.append(methodElement('h4',title));if(text)s.append(methodElement('p',text));article.append(s);return s;};
  const steps=section('怎么观察');const ol=document.createElement('ol');m.steps.forEach(s=>ol.append(methodElement('li',s)));steps.append(ol);
  section('怎么标注',m.mark);section('观察要点',m.pitfalls,'method-caution');
  const buttons=methodElement('div',undefined,'method-apply-actions');
  const append=methodElement('button','插入观察提纲');append.dataset.methodAppend='true';append.type='button';append.disabled=!activeCard()||!localProject.ready;append.onclick=()=>applyMethod(m,false);
  const create=methodElement('button','用此方法新建卡片','secondary');create.dataset.methodCreate='true';create.type='button';create.disabled=!localProject.ready;create.onclick=()=>applyMethod(m,true);buttons.append(append,create);article.insertBefore(buttons,example?example.nextSibling:article.children[2]);
  const refs=section('参考资料');const ul=document.createElement('ul');
  for(const id of m.sources){const source=METHOD_SOURCES[id],li=document.createElement('li'),a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=source.title;li.append(a,methodElement('p',source.note));ul.append(li);}refs.append(ul);
}
function applyMethod(m,create){
  if(!localProject.ready||!finishTextEditor())return;
  if(create&&state.cards.length>=30){$('methodNotice').textContent='卡片已达 30 张上限，请先整理卡片。';return;}
  const c=create?createCard(m.recommended):activeCard();if(!c)return;
  const observation=(c.observation?c.observation+'\n\n':'')+'【'+m.title+'】\n'+m.prompt;
  const inference=c.inference;
  if(observation.length>6000||inference.length>3000){$('methodNotice').textContent='当前卡片文字空间不足，未修改任何正文。请精简文字，或用此方法新建卡片。';return;}
  projectHistory.push('插入方法提纲');c.observation=observation;c.inference=inference;
  if(create){c.title=m.title;state.cards.push(c);activateCard(c.id);}else{populateEditor();render();}
  localProject.request(true);$('status').textContent='已填入“'+m.title+'”观察提纲。';revealReportField(c.id,'observation');
}
function setupMethodLibrary(){
  $('openMethods').textContent='方法库   '+METHODS.length;
  for(const group of METHOD_GROUPS){const o=document.createElement('option');o.value=group;o.textContent=group;$('methodCategory').append(o);}
  const filter=()=>{showMethodView('list');renderMethodList();};$('methodSearch').oninput=filter;$('methodCategory').onchange=filter;
  $('openMethods').onclick=()=>{if(document.body.dataset.focusPreview==='true')$('focusPreview').click();$('methodNotice').textContent='';showMethodView('list');renderMethodList();$('methodSearch').focus();};
  $('methodBack').onclick=()=>{showMethodView('list');$('methodSearch').focus();};
  const sourceList=$('allMethodSources');
  for(const s of Object.values(METHOD_SOURCES)){const li=document.createElement('li'),a=document.createElement('a');a.textContent=s.title;a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a,methodElement('p',s.note));sourceList.append(li);}renderMethodList();
}
