// Themes style the report only. Never transform source images or annotation styles.
const REPORT_THEMES=Object.freeze({
  white:{name:'专业白',background:'#ffffff',heading:'#24313a',body:'#334552',muted:'#536371',accent:'#963b35',line:'#d6dde2',matte:'#eef1f3',placeholder:'#536371'},
  dark:{name:'深色分析',background:'#20252c',heading:'#f3f3ef',body:'#e7ecef',muted:'#c0c8ce',accent:'#efbd80',line:'#4e5b66',matte:'#303842',placeholder:'#c0c8ce'},
  beige:{name:'柔和米色',background:'#f5ecdf',heading:'#493d33',body:'#54473b',muted:'#6d5947',accent:'#8b4435',line:'#cfbfae',matte:'#e9ddcc',placeholder:'#665340'}
});
function getReportTheme(){return REPORT_THEMES[$('theme').value]||REPORT_THEMES.white;}
function syncThemeControls(){
  document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===$('theme').value)));
  $('themeName').textContent=getReportTheme().name;
}
function setupThemes(){
  const change=()=>{syncThemeControls();render();localProject.request();};
  $('theme').addEventListener('input',change);
  document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{$('theme').value=b.dataset.theme;change();});
  syncThemeControls();
}
