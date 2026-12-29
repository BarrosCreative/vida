// Ponte: entrega ao app os mesmos servicos que ele ja usava, agora vindos do cofre.
(()=>{const C=window.Cofre,s=C.sessao();const login=()=>location.replace(C.BASE);if(!s){login();return}
const uid=s.id,raiz='data/users/'+uid,col=c=>c.slice(raiz.length+1)||'base',mapa={},ouv={};let desde='',primeira=null;
const falha=e=>{if(e.codigo=='sessao')login();throw e};
const puxa=async()=>{const mud=new Set;let ini=0,ult=desde;for(;;){const q=desde?`&mudou=gte.${encodeURIComponent(new Date(Date.parse(desde)-15000).toISOString())}`:'';
  const L=await(await C.api(`/rest/v1/registros?select=col,id,data,mudou&order=mudou,col,id&limit=1000&offset=${ini}${q}`)).json();
  for(const x of L){const m=mapa[x.col]??={};if(m[x.id]?.mudou!=x.mudou){m[x.id]=x;mud.add(x.col)}if(x.mudou>ult)ult=x.mudou}if(L.length<1000)break;ini+=1000}
 desde=ult;return mud};
const foto=c=>({docs:Object.values(mapa[c]||{}).map(x=>({id:x.id,data:()=>x.data})),metadata:{fromCache:false}});
let emCurso=null;const sinc=()=>emCurso??=(async()=>{try{for(const c of await puxa())ouv[c]?.(foto(c))}finally{emCurso=null}})();
const inicio=()=>primeira??=puxa().catch(e=>{primeira=null;return falha(e)});
const db={collection:p=>{const c=col(p);return{limit:()=>({onSnapshot:(f,er)=>{inicio().then(()=>{ouv[c]=f;f(foto(c))}).catch(er);return()=>{delete ouv[c]}}}),
 doc:id=>({set:d=>C.api('/rest/v1/registros?on_conflict=dono,col,id',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({col:c,id,data:d})}).catch(falha)})}}};
const guardaFoto=async(id,b)=>window.DIRETO?window.DIRETO.poe(id,b):(await caches.open(C.PRIV)).put(location.origin+'/_blob/'+id,new Response(b,{headers:{'Content-Type':'image/jpeg'}}));
const assets={upload:async b=>{const id=crypto.randomUUID();await C.enviar('fotos',id,b,'image/jpeg');await guardaFoto(id,b);return{id}}};
window.claude={use:async n=>({user:{id:async()=>uid},db,assets})[n]||null};
const viva=()=>{if(document.visibilityState=='visible'&&primeira&&navigator.onLine)sinc().catch(e=>{if(e.codigo=='sessao')login()})};
setInterval(viva,20000);document.addEventListener('visibilitychange',viva);addEventListener('online',viva);
navigator.serviceWorker?.addEventListener('message',async ev=>{const id=ev.data?.foto,p=ev.ports[0];if(!id||!p)return;try{const b=await C.baixar('fotos',id);await guardaFoto(id,b);p.postMessage(b)}catch{p.postMessage(null)}});
let mexeu=false;for(const t of['pointerdown','keydown'])addEventListener(t,()=>mexeu=true,{once:true,capture:true});
if(!window.DIRETO)C.instalar().then(nova=>{if(nova&&!mexeu)location.reload()}).catch(e=>{if(e.codigo=='sessao')login()});
addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.type='button';b.id='sair';b.textContent='Sair deste aparelho';let certo=false;
 b.onclick=async()=>{let n=0;try{n=Object.keys(JSON.parse(localStorage.getItem('plp:'+uid))?.d||{}).length}catch{}
  if(!certo){certo=true;b.textContent=n?'Há mudanças não enviadas. Sair mesmo assim?':'Tocar de novo para sair';setTimeout(()=>{certo=false;b.textContent='Sair deste aparelho'},6000);return}
  onbeforeunload=null;await C.sair();login()};document.getElementById('nav').append(b)})})();
