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
// Assistente: a pergunta entra numa fila privada e o Mac da dona responde com o plano dela.
const falhaIA=(code,text='',quando)=>Object.assign(new Error(code),{code,text,quando}),pausa=ms=>new Promise(r=>setTimeout(r,ms));
const reduz=async f=>{try{const b=await createImageBitmap(f),k=Math.min(1,1568/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);b.close();const x=c.toDataURL('image/jpeg',.85).split(',')[1];if(!x)throw 0;return x}catch{throw falhaIA('image_rejected')}};
const PERG='/rest/v1/perguntas',MARCA='\n\n# DADOS DO APP\n',visto=async()=>(await C.api('/rest/v1/rpc/mac_visto',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();
const tira=async id=>{for(let i=0;i<4;i++)try{await C.api(PERG+'?id=eq.'+id,{method:'DELETE'});return}catch{await pausa(1500*(i+1))}};
// acompanha uma pergunta ate a resposta, mesmo que o Mac demore ou a conexao caia
const acompanha=async(id,{signal,onText=()=>{},onEstado=()=>{}}={})=>{let text='',n=0,sumiu=0;for(;;n++){if(signal?.aborted){tira(id);throw falhaIA('cancelled',text)}
 try{const[x]=await(await C.api(`${PERG}?id=eq.${id}&select=estado,resposta,erro,detalhe`)).json();
  if(!x){if(++sumiu>2)throw falhaIA('cancelled',text)}else{sumiu=0;
   if(x.estado=='feita')return{text:x.resposta};if(x.estado=='erro')throw falhaIA(x.erro||'falha','',x.detalhe);
   if(x.resposta&&x.resposta!=text){text=x.resposta;onText({text})}
   if(x.estado=='lendo')onEstado('lendo');else if(n>3&&n%4==0){const v=await visto();onEstado(v==null||v>45?'dormindo':'fila')}}
 }catch(e){if(e.code)throw e;if(e.codigo=='sessao')throw falhaIA('session_expired',text);if(e.codigo=='rede')onEstado('semrede')}
 for(let i=0;i<(n<200?10:40)&&!signal?.aborted;i++)await pausa(100)}};
const ia=async(M,{signal,images=[],id=crypto.randomUUID(),conversa='conversa',...o}={})=>{const[a,...mensagens]=M,i=a.content.indexOf(MARCA),imagens=await Promise.all([...images].map(reduz));if(signal?.aborted)throw falhaIA('cancelled');
 try{await C.api(PERG,{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({id,conversa,pedido:{regras:a.content.slice(0,i),dados:a.content.slice(i+MARCA.length),mensagens,imagens}})})}catch(e){tira(id);throw falhaIA(e.codigo=='sessao'?'session_expired':e.codigo=='rede'?'rede':'falha')}
 return acompanha(id,{signal,...o})};
Object.assign(ia,{limits:async()=>({images:true}),acompanha,tira,pendentes:async()=>(await C.api(PERG+'?select=id,conversa&order=criada')).json()});
let ligada=null;const temIA=()=>ligada??=visto().then(v=>{if(v!=null)localStorage.setItem('vida:ia','1');else localStorage.removeItem('vida:ia');return v!=null},()=>localStorage.getItem('vida:ia')=='1').then(s=>s?ia:null);
window.claude={use:async n=>n=='sample'?temIA():({user:{id:async()=>uid},db,assets})[n]||null};
const viva=()=>{if(document.visibilityState=='visible'&&primeira&&navigator.onLine)sinc().catch(e=>{if(e.codigo=='sessao')login()})};
setInterval(viva,20000);document.addEventListener('visibilitychange',viva);addEventListener('online',viva);
navigator.serviceWorker?.addEventListener('message',async ev=>{const id=ev.data?.foto,p=ev.ports[0];if(!id||!p)return;try{const b=await C.baixar('fotos',id);await guardaFoto(id,b);p.postMessage(b)}catch{p.postMessage(null)}});
let mexeu=false;for(const t of['pointerdown','keydown'])addEventListener(t,()=>mexeu=true,{once:true,capture:true});
if(!window.DIRETO)C.instalar().then(nova=>{if(nova&&!mexeu)location.reload()}).catch(e=>{if(e.codigo=='sessao')login()});
addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.type='button';b.id='sair';b.textContent='Sair deste aparelho';let certo=false;
 b.onclick=async()=>{let n=0;try{n=Object.keys(JSON.parse(localStorage.getItem('plp:'+uid))?.d||{}).length}catch{}
  if(!certo){certo=true;b.textContent=n?'Há mudanças não enviadas. Sair mesmo assim?':'Tocar de novo para sair';setTimeout(()=>{certo=false;b.textContent='Sair deste aparelho'},6000);return}
  onbeforeunload=null;await C.sair();login()};document.getElementById('nav').append(b)})})();
