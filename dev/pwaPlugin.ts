import type { Plugin } from 'vite';
import { createHash } from 'node:crypto';
export function pwaPlugin(): Plugin {
 return { name:'buraco-pwa',apply:'build',generateBundle(_options,bundle){
 const assets=Object.keys(bundle).filter(p=>!p.endsWith('.map')).map(p=>'/'+p);
 const shell=[...new Set(['/','/index.html','/manifest.webmanifest','/favicon.svg','/icons/buraco-192.png','/icons/buraco-512.png','/icons/buraco-maskable.png','/icons/apple-touch-icon.png',...assets])];
 const version=createHash('sha256').update(JSON.stringify(Object.entries(bundle).map(([name,value])=>[name,value.type==='chunk'?value.code:String(value.source)]))).digest('hex').slice(0,16);
 const source=`const CACHE='buraco-shell-${version}';const SHELL=${JSON.stringify(shell)};
 self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
 self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('buraco-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
 self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting();});
 self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;if(r.mode==='navigate'){e.respondWith((async()=>{try{return await fetch(r);}catch{return (await caches.match('/index.html'))||Response.error();}})());return;}if(SHELL.includes(u.pathname))e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(u.pathname))||fetch(r);})());});`;
 this.emitFile({type:'asset',fileName:'sw.js',source});
 }};
}
