// Cofre: sessao, dados e arquivos privados.
(()=>{const{url,key}=window.CFG,LS='vida:sessao',BASE=new URL('./',document.currentScript.src).href,PRIV='privado';
const ler=()=>{try{return JSON.parse(localStorage.getItem(LS))}catch{return null}},gravar=s=>s?localStorage.setItem(LS,JSON.stringify(s)):localStorage.removeItem(LS);
const erro=(c,m)=>Object.assign(new Error(m||c),{codigo:c});
const auth=async(p,b,t)=>{let r;try{r=await fetch(url+'/auth/v1/'+p,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(b||{})})}catch{throw erro('rede')}
 if(r.status==429)throw erro('muitas');if(r.status>=500)throw erro('rede');const j=await r.json().catch(()=>({}));if(!r.ok)throw erro('negado',j.msg);return j};
const guarda=j=>{const s={a:j.access_token,r:j.refresh_token,x:Date.now()+j.expires_in*1000,id:j.user.id};gravar(s);return s};
const trava=f=>navigator.locks?navigator.locks.request('vida-sessao',f):f();
const token=async(forca)=>{const velho=ler();if(!velho)throw erro('sessao');if(!forca&&velho.x-Date.now()>60000)return velho.a;
 return trava(async()=>{const s=ler();if(!s)throw erro('sessao');if(s.a!=velho.a&&s.x-Date.now()>60000)return s.a;
  try{return guarda(await auth('token?grant_type=refresh_token',{refresh_token:s.r})).a}catch(e){if(e.codigo=='negado'){gravar(null);throw erro('sessao')}throw e}})};
const api=async(p,o={},v=0)=>{const t=await token(v==1);let r;try{r=await fetch(url+p,{...o,cache:'no-store',headers:{apikey:key,Authorization:'Bearer '+t,...o.headers}})}catch{throw erro('rede')}
 if(r.status==401&&!v)return api(p,o,1);if(!r.ok)throw erro(r.status>=500||r.status==429?'rede':'acesso',String(r.status));return r};
const TIPO={html:'text/html; charset=utf-8',jpg:'image/jpeg',json:'application/json',txt:'text/plain; charset=utf-8'};
const baixar=(b,n)=>api(`/storage/v1/object/authenticated/${b}/${n}`).then(r=>r.blob());
const enviar=(b,n,x,tipo,troca)=>api(`/storage/v1/object/${b}/${n}`,{method:'POST',headers:{'Content-Type':tipo,...(troca?{'x-upsert':'true'}:{})},body:x});
const versaoLocal=async()=>{const r=await(await caches.open(PRIV)).match(BASE+'app/versao.json');return r?r.json():null};
const marca=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16);
// so aceita o arquivo se for exatamente o da versao anunciada
const certo=async(n,h)=>{for(let i=0;i<4;i++){if(i)await new Promise(r=>setTimeout(r,1500*i));const b=await baixar('app',n);if(await marca(b)==h)return b}throw erro('rede')};
// baixa o app privado para este aparelho; so troca quando tudo chegou
const instalar=async(prog=()=>{})=>{const nova=JSON.parse(await(await baixar('app','versao.json')).text()),atual=await versaoLocal();const c=await caches.open(PRIV),g=await c.match(BASE+'app/'),bom=g&&await marca(await g.blob())==nova.arquivos['index.html'];if(atual?.v==nova.v&&bom)return false;
 const tem=atual?.arquivos||{},L=Object.entries(nova.arquivos).filter(([n,h])=>tem[n]!=h||n=='index.html'&&!bom),pronto=[];let i=0,feitos=0;
 await Promise.all(Array.from({length:6},async()=>{while(i<L.length){const[n,h]=L[i++],b=await certo(n,h);pronto.push([n,b]);prog(++feitos/L.length)}}));
 for(const[n,b]of pronto)await c.put(BASE+'app/'+(n=='index.html'?'':n),new Response(b,{headers:{'Content-Type':TIPO[n.split('.').pop()]||'application/octet-stream'}}));
 await c.put(BASE+'app/versao.json',new Response(JSON.stringify(nova),{headers:{'Content-Type':TIPO.json}}));return true};
const sair=async()=>{const s=ler();gravar(null);for(const k of Object.keys(localStorage))if(k.startsWith('plp:'))localStorage.removeItem(k);if(window.caches)await caches.delete(PRIV).catch(()=>{});if(s)await auth('logout?scope=local',{},s.a).catch(()=>{})};
window.Cofre={BASE,PRIV,sessao:ler,entrar:async(email,password)=>guarda(await auth('token?grant_type=password',{email,password})),criar:(email,password)=>auth('signup',{email,password}),api,baixar,certo,enviar,instalar,versaoLocal,sair}})();
