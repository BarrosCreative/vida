// Entrega o app ja baixado neste aparelho. O conteudo privado so existe depois do login.
const CASCA='casca-1',PRIV='privado',BASE=new URL('./',self.location).pathname,ARQ=['','config.js','cofre.js','ponte.js','entrada.js','manifest.webmanifest','icone-192.png','icone-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CASCA).then(c=>c.addAll(ARQ.map(a=>new Request(BASE+a,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('casca-')&&k!=CASCA)await caches.delete(k);await self.clients.claim()})()));
const pedeFoto=async(ev,id)=>{const c=await self.clients.get(ev.clientId);if(!c)return null;return new Promise(ok=>{const m=new MessageChannel,t=setTimeout(()=>ok(null),20000);m.port1.onmessage=x=>{clearTimeout(t);ok(x.data)};c.postMessage({foto:id},[m.port2])})};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=self.location.origin)return;
 if(u.pathname.startsWith('/_blob/'))return e.respondWith((async()=>{const h=await(await caches.open(PRIV)).match(u.origin+u.pathname);if(h)return h;const b=await pedeFoto(e,u.pathname.slice(7));return b?new Response(b,{headers:{'Content-Type':'image/jpeg'}}):new Response('',{status:404})})());
 if(!u.pathname.startsWith(BASE))return;
 if(u.pathname.startsWith(BASE+'app/'))return e.respondWith((async()=>{const h=await(await caches.open(PRIV)).match(u.origin+u.pathname);return h||(r.mode=='navigate'?Response.redirect(BASE,302):new Response('',{status:404}))})());
 const chave=u.origin+u.pathname;if(!ARQ.includes(u.pathname.slice(BASE.length)))return;
 e.respondWith(fetch(r).then(async x=>{if(x.ok)await(await caches.open(CASCA)).put(chave,x.clone());return x}).catch(async()=>await(await caches.open(CASCA)).match(chave)||Response.error()))});
