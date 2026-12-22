(() => {
  const get=id=>document.getElementById(id);
  const localBuild=Number(document.querySelector('meta[name=avatar-studio-release]').content);
  const localVersion=document.querySelector('meta[name=avatar-studio-version]').content;
  const settings=get('studioSettings'), state=get('studioUpdateState');
  const checkButton=get('studioCheckUpdate'), notesButton=get('studioShowNews');
  const refresh=get('studioRefreshVersion'), notes=get('studioReleaseNotes');
  const profile=get('studioProfileToggle'), menu=get('studioSettingsOpen');
  let release=null, inflight=null, lastCheck=0, automaticNotes=false;
  get('studioCurrentVersion').textContent=localVersion;
  function setNotes(show){
    if(show&&release){
      get('studioReleaseHeading').textContent='Novidades da versão '+release.version;
      get('studioReleaseItems').replaceChildren(...release.notes.map(line=>{
        const li=document.createElement('li');li.textContent=line;return li;
      }));
    }
    notes.hidden=!show;
    notesButton.setAttribute('aria-expanded',String(show));
  }
  function paint(){
    const pending=Boolean(release&&release.build>localBuild);
    for(const dot of document.querySelectorAll('[data-update-dot]'))dot.hidden=!pending;
    profile.setAttribute('aria-label',pending?'Menu de perfil, atualização disponível':'Menu de perfil');
    menu.setAttribute('aria-label',pending?'Definições, atualização disponível':'Definições');
    refresh.hidden=!pending;
    notesButton.hidden=pending;
    settings.classList.toggle('has-pending-update',pending);
    if(pending){
      automaticNotes=true;
      setNotes(true);
    }else if(automaticNotes){
      automaticNotes=false;
      setNotes(false);
    }
  }
  async function check(){
    if(inflight)return inflight;
    inflight=(async()=>{
      try{
        lastCheck=Date.now();
        const url=new URL('../release.json',location.href);
        url.searchParams.set('check',String(lastCheck));
        const res=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)});
        if(!res.ok)throw Error('release unavailable');
        const result=await res.json();
        if(!Number.isSafeInteger(result.build)||result.build<1||
           typeof result.version!=='string'||result.version.length>48||
           !Array.isArray(result.notes)||result.notes.length<1||result.notes.length>12||
           !result.notes.every(n=>typeof n==='string'&&n.length>0&&n.length<400))throw Error('invalid release');
        if(release?.build!==result.build&&!notes.hidden)setNotes(false);
        release=result.build>=localBuild?result:null;
        paint();
        return true;
      }catch{return false;}
    })();
    try{return await inflight;}finally{inflight=null;}
  }
  checkButton.addEventListener('click',async()=>{
    checkButton.disabled=true;state.textContent='A procurar atualizações…';
    const ok=await check();
    state.textContent=!ok?'Não foi possível verificar agora. Tenta novamente.'
      :release&&release.build>localBuild?'Nova versão disponível: '+release.version+'.':'Já tens a versão mais recente.';
    checkButton.disabled=false;
  });
  notesButton.addEventListener('click',async()=>{
    if(!notes.hidden){setNotes(false);return;}
    notesButton.disabled=true;
    if(!release)await check();
    if(!release){
      state.textContent='Não foi possível carregar as novidades. Tenta novamente.';
      notesButton.disabled=false;return;
    }
    setNotes(true);
    notesButton.disabled=false;
  });
  refresh.addEventListener('click',()=>{
    if(!release||release.build<=localBuild)return;
    if(location.hash==='#new'&&!window.confirm('Atualizar a página fecha o editor. As alterações não guardadas podem perder-se. Queres continuar?'))return;
    const url=new URL(location.href);
    url.searchParams.set('v','release-'+release.build);
    location.assign(url);
  });
  menu.addEventListener('click',()=>{
    paint();
    void check();
  });
  settings.addEventListener('close',()=>{state.textContent='';});
  const refreshOnReturn=()=>{if(!document.hidden&&Date.now()-lastCheck>=300000)void check();};
  document.addEventListener('visibilitychange',refreshOnReturn);
  setInterval(refreshOnReturn,300000);
  void check();
})();
