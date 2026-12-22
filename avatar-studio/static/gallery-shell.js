(() => {
  const get=id=>document.getElementById(id);
  const profile=get('studioProfile');
  const toggle=get('studioProfileToggle');
  const theme=get('studioGalleryTheme');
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
    document.body.dataset.studioView=location.hash==='#new'?'editor':'gallery';
  };
  switchView();
  addEventListener('hashchange',()=>{
    switchView();
    if(location.hash==='#new'||location.hash==='#library'){
      requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
    }
  });
  document.addEventListener('pointerdown',e=>{if(profile.open&&!profile.contains(e.target))profile.open=false;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&profile.open){profile.open=false;toggle.focus();}});
})();
