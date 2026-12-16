self.addEventListener('push', event => {
 const {title,body}=event.data.json()
 event.waitUntil(self.registration.showNotification(title,{body,icon:'./fit-studio.svg'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
  const portal=windows.find(w=>new URL(w.url).pathname.startsWith('/fit-cliente/'))
  return portal?portal.focus():self.clients.openWindow('/fit-cliente/')
 }))
})
