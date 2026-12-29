// Abre o app sem guardar copia no aparelho, para navegadores que bloqueiam esse recurso. Exige login e internet.
(async()=>{const C=window.Cofre,av=document.getElementById('av');if(!C.sessao()){location.replace('./');return}
try{const ver=JSON.parse(await(await C.baixar('app','versao.json')).text()),L=Object.keys(ver.arquivos).filter(n=>/\.jpg$/.test(n)),F={};let i=0,feitos=0;
 const pag=C.certo('index.html',ver.arquivos['index.html']).then(b=>b.text());
 await Promise.all(Array.from({length:6},async()=>{while(i<L.length){const n=L[i++];F[n]=URL.createObjectURL(new Blob([await C.baixar('app',n)],{type:'image/jpeg'}));av.textContent=`Preparando o app: ${Math.round(++feitos/L.length*100)}%`}}));
 let h=await pag;const troca=(a,b)=>{if(h.split(a).length!=2)throw new Error('versao');h=h.replace(a,()=>b)};
 h=h.replaceAll('"../','"');troca('fsrc=f=>`v/${f}.jpg`','fsrc=f=>DIRETO.arq(`v/${f}.jpg`)');troca('<img src="img/${v}.jpg"','<img src="${DIRETO.arq(`img/${v}.jpg`)}"');troca('<img src="/_blob/${v}"','<img ${DIRETO.foto(v)}');
 const B={},vazia='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
 const poe=(id,b)=>{B[id]=URL.createObjectURL(b);for(const x of document.querySelectorAll(`img[data-b="${id}"]`))x.src=B[id]};
 window.DIRETO={arq:n=>F[n]||'',poe,foto:id=>{if(!B[id]){B[id]=vazia;C.baixar('fotos',id).then(b=>poe(id,new Blob([b],{type:'image/jpeg'}))).catch(()=>{delete B[id]})}return`src="${B[id]}" data-b="${id}"`}};
 document.open();document.write(h);document.close();
}catch(e){if(e.codigo=='sessao'){location.replace('./');return}if(e.codigo=='acesso')await C.sair();
 av.textContent=e.codigo=='rede'?'Sem conexão. Aqui o app precisa de internet. ':e.codigo=='acesso'?'Esta conta não tem acesso ao app. ':'Não consegui abrir. ';const a=document.createElement('a');a.href=e.codigo=='acesso'?'./':'direto.html';a.textContent=e.codigo=='acesso'?'Voltar':'Tentar de novo';av.append(a)}})();
