(() => {
  const get=id=>document.getElementById(id);
  const profile=get('studioProfile');
  const toggle=get('studioProfileToggle');
  const theme=get('studioGalleryTheme');
  const editorFooter=get('studioEditorFooter');
  const launch=(button,dialog)=>{
    get(button).addEventListener('click',()=>{
      profile.open=false;
      const panel=get(dialog);
      panel.showModal();
      panel.addEventListener('close',()=>toggle.focus(),{once:true});
    });
  };
  launch('studioSettingsOpen','studioSettings');
  launch('studioAccountOpen','studioAccount');
  const applyTheme=value=>{
    const current=value==='light'?'light':'dark';
    theme.value=current;
    document.body.dataset.galleryTheme=current;
  };
  try { applyTheme(localStorage.getItem('aql-avatar-gallery-theme')); } catch { applyTheme('dark'); }
  theme.addEventListener('change',()=>{
    applyTheme(theme.value);
    try { localStorage.setItem('aql-avatar-gallery-theme',theme.value); } catch {}
  });
  const switchView=()=>{
    editorFooter.hidden=location.hash!=='#new';
    document.body.dataset.studioView=editorFooter.hidden?'gallery':'editor';
  };
  switchView();
  addEventListener('hashchange',switchView);
  document.addEventListener('pointerdown',e=>{if(profile.open&&!profile.contains(e.target))profile.open=false;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&profile.open){profile.open=false;toggle.focus();}});
})();
