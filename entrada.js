(()=>{const $=i=>document.getElementById(i),C=window.Cofre,av=m=>$('av').textContent=m;
const M={negado:'E-mail ou senha não conferem.',muitas:'Muitas tentativas. Espere alguns minutos e tente de novo.',rede:'Sem conexão com o servidor. Tente de novo em instantes.',acesso:'Esta conta não tem acesso ao app.',sessao:'Entre de novo para continuar.'};
const reg=navigator.serviceWorker?navigator.serviceWorker.register('sw.js'):Promise.reject();reg.catch(()=>{});
const abre=async()=>{if(!('serviceWorker'in navigator)||!window.caches)throw Object.assign(new Error,{codigo:'sw'});await Promise.race([reg.then(()=>navigator.serviceWorker.ready),new Promise((_,n)=>setTimeout(n,20000))]).catch(()=>{throw Object.assign(new Error,{codigo:'sw'})});
 if(!await C.versaoLocal())await C.instalar(p=>av(`Preparando o app: ${Math.round(p*100)}%`));navigator.storage?.persist?.().catch(()=>{});location.replace('app/')};
const falhou=e=>{av(e.codigo=='sw'?'Este navegador não permite guardar o app. Abra fora da janela anônima, no Safari ou no Chrome.':M[e.codigo]||'Não consegui abrir. Tente de novo.');$('go').disabled=false};

$('ver').onclick=()=>{const v=$('se').type=='password';$('se').type=v?'text':'password';$('ver').textContent=v?'Ocultar':'Mostrar';$('ver').setAttribute('aria-pressed',v);$('s2').type=$('se').type};
let novo=false;const troca=n=>{novo=n;$('lc').hidden=!n;$('s2').required=n;$('se').autocomplete=n?'new-password':'current-password';$('go').textContent=n?'Criar acesso':'Entrar';$('pr').textContent=n?'Já tenho senha':'Primeiro acesso: criar senha'};
$('pr').onclick=()=>{troca(!novo);av(novo?'Use uma senha só deste app, com 12 caracteres ou mais.':'')};
const cria=async()=>{if($('se').value.length<12)return av('A senha precisa de 12 caracteres ou mais.');if($('se').value!=$('s2').value)return av('As duas senhas estão diferentes.');$('go').disabled=true;av('Criando...');
 try{await C.criar($('em').value.trim(),$('se').value);$('se').value=$('s2').value='';troca(false);av('Pronto. Abra o e-mail de confirmação que chegou para você e toque no link.')}catch(e){av(e.codigo=='negado'?'Não consegui criar com estes dados. Confira o e-mail e tente uma senha mais forte.':M[e.codigo])}$('go').disabled=false};
$('f').onsubmit=async ev=>{ev.preventDefault();if(novo)return cria();$('go').disabled=true;av('Entrando...');try{await C.entrar($('em').value.trim(),$('se').value);$('se').value='';await abre()}catch(e){if(e.codigo=='acesso')await C.sair();falhou(e)}};
const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Jost:wght@200;300;400;500&display=swap';document.head.append(l);
let pi;addEventListener('beforeinstallprompt',e=>{e.preventDefault();pi=e;$('ins').hidden=false});$('ins').onclick=async()=>{await pi?.prompt();$('ins').hidden=true};
if(C.sessao()){$('go').disabled=true;av('Abrindo...');abre().catch(falhou)}else $('go').disabled=false})();
