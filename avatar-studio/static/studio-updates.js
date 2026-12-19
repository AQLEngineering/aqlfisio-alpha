(() => {
  const get=id=>document.getElementById(id);
  const localBuild=Number(document.querySelector('meta[name=avatar-studio-release]').content);
  const localVersion=document.querySelector('meta[name=avatar-studio-version]').content;
  const settings=get('studioSettings'), state=get('studioUpdateState');
  const checkButton=get('studioCheckUpdate'), notesButton=get('studioShowNews');
  const refresh=get('studioRefreshVersion'), notes=get('studioReleaseNotes');
  const profile=get('studioProfileToggle'), menu=get('studioSettingsOpen');
  const seenKey='aql-avatar-studio-seen-release';
  let release=null, inflight=null, lastCheck=0, seen=0;
  try { seen=Number(localStorage.getItem(seenKey))||0; } catch {}
  get('studioCurrentVersion').textContent=localVersion;
  function paint(){
    const unread=Boolean(release&&release.build>seen);
    for(const dot of document.querySelectorAll('[data-update-dot]'))dot.hidden=!unread;
    profile.setAttribute('aria-label',unread?'Menu de perfil, há novidades':'Menu de perfil');
    menu.setAttribute('aria-label',unread?'Definições, há novidades':'Definições');
    refresh.hidden=!(release&&release.build>localBuild);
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
        if(!Number.isSafeInteger(result.build)||result.build<localBuild||
           typeof result.version!=='string'||result.version.length>48||
           !Array.isArray(result.notes)||result.notes.length<1||result.notes.length>12||
           !result.notes.every(n=>typeof n==='string'&&n.length>0&&n.length<400))throw Error('invalid release');
        if(!release||result.build>=release.build){release=result;paint();}
        return true;
      }catch{return false;}
    })();
    try{return await inflight;}finally{inflight=null;}
  }
  checkButton.addEventListener('click',async()=>{
    checkButton.disabled=true;state.textContent='A procurar atualizações…';
    const ok=await check();
    state.textContent=!ok?'Não foi possível verificar agora. Tenta novamente.'
      :release.build>localBuild?'Nova versão disponível: '+release.version+'.':'Já tens a versão mais recente.';
    checkButton.disabled=false;
  });
  notesButton.addEventListener('click',async()=>{
    if(!notes.hidden){notes.hidden=true;notesButton.setAttribute('aria-expanded','false');return;}
    notesButton.disabled=true;
    if(!release&&!await check()){
      state.textContent='Não foi possível carregar as novidades. Tenta novamente.';
      notesButton.disabled=false;return;
    }
    get('studioReleaseHeading').textContent='Novidades da versão '+release.version;
    get('studioReleaseItems').replaceChildren(...release.notes.map(line=>{
      const li=document.createElement('li');li.textContent=line;return li;
    }));
    notes.hidden=false;notesButton.setAttribute('aria-expanded','true');
    seen=Math.max(seen,release.build);
    try{localStorage.setItem(seenKey,String(seen));}catch{}
    paint();notesButton.disabled=false;
  });
  refresh.addEventListener('click',()=>{
    if(!release||release.build<=localBuild)return;
    if(location.hash==='#new'&&!window.confirm('Atualizar a página fecha o editor. As alterações não guardadas podem perder-se. Queres continuar?'))return;
    const url=new URL(location.href);
    url.searchParams.set('v','release-'+release.build);
    location.assign(url);
  });
  settings.addEventListener('close',()=>{state.textContent='';});
  addEventListener('storage',e=>{if(e.key===seenKey){seen=Math.max(seen,Number(e.newValue)||0);paint();}});
  const refreshOnReturn=()=>{if(!document.hidden&&Date.now()-lastCheck>=300000)void check();};
  document.addEventListener('visibilitychange',refreshOnReturn);
  setInterval(refreshOnReturn,300000);
  void check();
})();
