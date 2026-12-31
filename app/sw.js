// MoneyScope offline support: keeps a copy of the app so it opens without internet.
// Bump VERSION on every build (build.py does this) so phones pick up the new version.
const VERSION='ms-1798717861', FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','fonts/newsreader.woff2','fonts/newsreader-italic.woff2','fonts/plex-sans.woff2'];
// the PDF and Excel readers are saved too, in their own store so they are not downloaded again with every new version.
// The photo reader is bigger: the app saves it once someone can use their own files. New reader files? Change the store's name here and in app.html.
const READERS='ms-readers-1', SMALL=['readers/pdf.min.js','readers/pdf.worker.min.js','readers/xlsx-0.20.3.full.min.js'];
const keepReaders=()=>caches.open(READERS).then(c=>Promise.all(SMALL.map(async f=>{ if(!await c.match(f)) await c.add(f); }))).catch(()=>{});
self.addEventListener('install',e=>{ e.waitUntil(Promise.all([caches.open(VERSION).then(c=>c.addAll(FILES)), keepReaders()])); self.skipWaiting(); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION&&x!==READERS).map(x=>caches.delete(x))))); caches.open(READERS).then(c=>c.delete('readers/xlsx.full.min.js')).catch(()=>{}); self.clients.claim(); });   // the old Excel reader (0.18.5) is unsafe: off the device
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  // readers never change: the saved copy first
  if(u.pathname.includes('/readers/')){ e.respondWith(caches.open(READERS).then(async c=>{ const hit=await c.match(u.href); if(hit) return hit; const r=await fetch(u.href); if(r.ok) c.put(u.href,r.clone()).catch(()=>{}); return r; })); return; }
  // everything else: network first (always the newest version when online), the saved copy when offline
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){ const c=r.clone(); caches.open(VERSION).then(x=>x.put(e.request,c)).catch(()=>{}); } return r; }).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html')))); });
