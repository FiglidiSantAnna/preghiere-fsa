importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
const CACHE="preghiere-fsa-v18";
const FILES=["./","./index.html","./manifest.json","./terza-it.js","./terza-pt.js","./terza-es.js","./terza-en.js",
 "./icons/icon-72.png","./icons/icon-96.png","./icons/icon-128.png","./icons/icon-144.png",
 "./icons/icon-152.png","./icons/icon-167.png","./icons/icon-180.png","./icons/icon-192.png",
 "./icons/icon-256.png","./icons/icon-384.png","./icons/icon-512.png","./icons/icon-maskable-512.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET") return;
  const url=new URL(e.request.url);
  if(url.pathname.endsWith(".mp4")) return; // video: sempre dalla rete (servono le richieste a intervalli)
  const isPagina = e.request.mode==="navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  if(isPagina){
    // pagina principale: file ormai molto pesante (16+ MB), quindi si apre
    // SUBITO dalla cache (stale-while-revalidate) invece di aspettare il
    // download completo dalla rete ad ogni apertura. In parallelo si scarica
    // la versione aggiornata e si salva in cache per la prossima apertura.
    e.respondWith(
      caches.match("./index.html").then(cached=>{
        const network = fetch(e.request).then(res=>{
          const copy=res.clone();
          caches.open(CACHE).then(c=>c.put("./index.html",copy)).catch(()=>{});
          return res;
        }).catch(()=> null);
        return cached || network || caches.match("./");
      })
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(r=> r || fetch(e.request).then(res=>{
      const copy=res.clone();
      caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});
      return res;
    }).catch(()=> caches.match("./index.html")))
  );
});
