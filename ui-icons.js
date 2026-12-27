const UI_ICONS={
  logo:'<path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8 12h8M8 16h5"/><path d="m3 8 4-4"/>',
  select:'<path d="m5 3 14 9-7 1-3 7z"/>',arrow:'<path d="M5 19 19 5M7 5h12v12"/>',brush:'<path d="m14 4 6 6-9 9-6-6zM14 4l2-2 6 6-2 2M5 13c-4 1-1 5-4 7 4 1 8-1 10-1"/>',
  text:'<path d="M4 5h16M12 5v15M8 20h8M4 5v3M20 5v3"/>',hand:'<path d="M8 12V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v8c0 5-3 7-7 7-3 0-5-2-7-5l-3-4a2 2 0 0 1 3-3l2 2"/>',
  undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12"/>',redo:'<path d="m16 5 5 5-5 5M21 10H10a6 6 0 0 0 0 12"/>',
  eraser:'<path d="m15 3 6 6-11 11H6l-4-4L15 3Z M9 9l6 6M10 20h11"/>',
  delete:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',grip:'<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 6"/>',
  comparison:'<rect x="2" y="4" width="8" height="16" rx="2"/><rect x="14" y="4" width="8" height="16" rx="2"/><path d="m4 15 2-3 2 3M16 15l2-3 2 3"/>',
  detail:'<rect x="3" y="3" width="16" height="16" rx="3"/><circle cx="11" cy="11" r="4"/><path d="m14 14 7 7"/>',
  zoom:'<rect x="2" y="3" width="11" height="13" rx="2"/><path d="M5 7h5v5H5zM14 11h7v10h-9v-3M10 10l7 7"/>',
  gallery:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  section:'<path d="M4 4h16M4 20h16M7 9h10M7 13h7M7 16h10"/>',
  timeline:'<path d="M5 4v16M10 5h10M10 12h7M10 19h10"/><circle cx="5" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="5" cy="19" r="2"/>',
  book:'<path d="M12 5c-3-3-7-2-10-1v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-7-2-10 1v15"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',palette:'<circle cx="12" cy="12" r="9"/><circle cx="8" cy="8" r="1"/><circle cx="14" cy="7" r="1"/><circle cx="17" cy="12" r="1"/><path d="M5 16c3-4 8-2 7 4"/>',
  focus:'<path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01"/>',check:'<path d="m5 12 4 4 10-10"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',chevron:'<path d="m9 5 7 7-7 7"/>'
};
function iconElement(name){const el=document.createElement('span');el.className='ui-icon';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(UI_ICONS[name]||UI_ICONS.image)+'</svg>';return el;}
function hydrateIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>el.replaceChildren(iconElement(el.dataset.icon)));}
