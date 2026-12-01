'use strict';
(() => {
 const original=window.fetch.bind(window),target=sessionStorage.getItem('oriel-device');
 // Messages in the language chosen on the Oriel pages (oriel-language), else the browser's.
 const MESSAGES={
  en:['Go back to the connect page and choose a device','Invalid device address','Download failed: '],
  zh:['请返回连接页选择设备','设备地址无效','下载失败：'],
  de:['Zurück zur Verbindungsseite und ein Gerät wählen','Ungültige Geräteadresse','Download fehlgeschlagen: '],
  fr:['Revenez à la page de connexion et choisissez un appareil','Adresse d’appareil invalide','Échec du téléchargement : '],
  ja:['接続ページに戻ってデバイスを選んでください','デバイスのアドレスが正しくありません','ダウンロードに失敗しました：'],
  ko:['연결 페이지로 돌아가 기기를 선택하세요','기기 주소가 올바르지 않습니다','다운로드 실패: '],
  es:['Vuelve a la página de conexión y elige un dispositivo','Dirección del dispositivo no válida','Error en la descarga: ']
 };
 let code='';try{code=localStorage.getItem('oriel-language')||'';}catch{}
 const say=MESSAGES[String(code||(typeof navigator!=='undefined'&&navigator.language)||'en').toLowerCase().slice(0,2)]||MESSAGES.en;
 const assetBase=new URL('./',location.href);
 function resolve(input){
  if(typeof input!=='string'||!input.startsWith('/')||input.startsWith('//'))return input;
  if(input.startsWith('/api/')){
   if(!target)throw Error(say[0]);
   const url=new URL(target);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error(say[1]);
   return url.origin+input;
  }
  return new URL(input.slice(1),assetBase).href;
 }
 window.fetch=(input,init)=>{
  try{const routed=resolve(input);return original(routed,typeof input==='string'&&input.startsWith('/api/')?{...init,targetAddressSpace:'local',credentials:'omit'}:init);}
  catch(error){return Promise.reject(error);}
 };
 // hls.js uses XMLHttpRequest for the device's radio proxy.
 if(window.XMLHttpRequest){
  const open=window.XMLHttpRequest.prototype.open;
  window.XMLHttpRequest.prototype.open=function(method,url,...args){return open.call(this,method,resolve(url),...args);};
 }
 // Downloads are navigation, not fetch: retrieve them explicitly from the device.
 document.addEventListener('click',async event=>{
  const link=event.target.closest?.('a[download]');if(!link?.getAttribute('href')?.startsWith('/api/'))return;
  event.preventDefault();
  try{const response=await window.fetch(link.getAttribute('href'),{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);
   const url=URL.createObjectURL(await response.blob()),download=document.createElement('a');download.href=url;download.download=link.getAttribute('download')||'oriel-config.json';download.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(error){window.alert(say[2]+error.message);}
 });
})();
