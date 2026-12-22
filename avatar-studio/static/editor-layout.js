(() => {
  const get=id=>document.getElementById(id);
  const dialog=get('studioSaveDialog'), open=get('studioOpenSave');
  const save=get('saveExercise'), review=get('reviewed'), close=get('studioCloseSave');
  const steps=get('steps');
  if(!dialog||!open||!save||!review||!close||!steps)return;
  const sync=()=>{
    const ready=steps.lastElementChild.classList.contains('active');
    open.hidden=!ready||save.disabled||review.disabled;
    open.disabled=save.disabled||review.disabled;
    close.disabled=save.disabled&&review.disabled;
  };
  new MutationObserver(sync).observe(steps,{attributes:true,subtree:true,attributeFilter:['class']});
  const state=new MutationObserver(sync);
  for(const control of [save,review])state.observe(control,{attributes:true,attributeFilter:['disabled']});
  open.addEventListener('click',()=>{
    if(open.disabled||open.hidden)return;
    get('source').pause();
    dialog.showModal();
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('cancel',e=>{if(close.disabled)e.preventDefault();});
  dialog.addEventListener('close',()=>{if(!open.hidden&&!open.disabled)open.focus();});
  sync();
})();
