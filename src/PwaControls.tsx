import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './pwa.css';

interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{outcome:string}>; }
let pendingPrompt: InstallPrompt | null = null;
window.addEventListener('beforeinstallprompt', e=>{e.preventDefault();pendingPrompt=e as InstallPrompt;window.dispatchEvent(new Event('buraco-install-ready'));});
export function PwaControls(){
 const [prompt,setPrompt]=useState<InstallPrompt|null>(pendingPrompt);
 const [installed,setInstalled]=useState(()=>window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone));
 const [offline,setOffline]=useState(!navigator.onLine);
 const [update,setUpdate]=useState<ServiceWorker|null>(null);
 const [help,setHelp]=useState(false);
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 useEffect(()=>{
  const ready=()=>setPrompt(pendingPrompt);
  const done=()=>{pendingPrompt=null;setPrompt(null);setInstalled(true);setHelp(false);};
  const net=()=>setOffline(!navigator.onLine);
  const waiting=(e:Event)=>setUpdate((e as CustomEvent<ServiceWorker>).detail);
  window.addEventListener('buraco-install-ready',ready);window.addEventListener('appinstalled',done);window.addEventListener('online',net);window.addEventListener('offline',net);window.addEventListener('buraco-update-ready',waiting);
  void navigator.serviceWorker?.getRegistration().then(r=>{if(r?.waiting)setUpdate(r.waiting);}).catch(()=>{});
  return()=>{window.removeEventListener('buraco-install-ready',ready);window.removeEventListener('appinstalled',done);window.removeEventListener('online',net);window.removeEventListener('offline',net);window.removeEventListener('buraco-update-ready',waiting);};
 },[]);
 async function install(){if(!prompt){setHelp(true);return;}try{await prompt.prompt();const c=await prompt.userChoice;if(c.outcome==='accepted')setInstalled(true);}catch{setHelp(true);}finally{pendingPrompt=null;setPrompt(null);}}
 return <>{!installed&&<button type="button" className="btn btn-secondary pwa-install" onClick={()=>void install()}>Instalar aplicativo</button>}{createPortal(<><div className="pwa-notices" aria-live="polite">{offline&&<div className="pwa-notice">Sem internet · placar local disponível; compartilhamento pausado.</div>}{update&&<div className="pwa-notice">Nova versão disponível. <button onClick={()=>{update.postMessage({type:'SKIP_WAITING'});setUpdate(null);}}>Atualizar</button></div>}</div>{help&&<div className="pwa-help" role="dialog" aria-modal="true" aria-label="Instalar Buraco"><section><h2>Instalar Buraco</h2><p>{ios?'No Safari, toque em Compartilhar e escolha Adicionar à Tela de Início.':'No menu do navegador, escolha Instalar aplicativo ou Adicionar à tela inicial, quando disponível.'}</p><button className="btn btn-secondary" onClick={()=>setHelp(false)}>Fechar</button></section></div>}</>,document.body)}</>;
}
