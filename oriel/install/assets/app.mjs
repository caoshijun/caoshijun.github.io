import {verifyVariant} from './core.mjs';
import {initialLanguage,languageOptions,rememberLanguage,languages} from './language.mjs';
const $=id=>document.getElementById(id),base=new URL('../',import.meta.url);
const allowed=isSecureContext&&(location.protocol==='https:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname));
// Web Serial, or WebUSB (Android Chrome: ESP Web Tools 10.5 drives CH340 / CP210x / FTDI itself).
const supported='serial' in navigator||'usb' in navigator;
let catalog,release,selected,ready=false,busy=false,componentReady=false,generation=0,controller;
// catalog: releases.json (every release kept on the site, newest first); release: the one
// chosen in the version list (the newest unless ?version= or the list says otherwise).
let lang=initialLanguage(),messages={},languageTurn=0;
const t=key=>messages[key]||key;
function status(text,state='idle'){
 $('verificationText').textContent=text;$('verification').dataset.state=state;
 $('verification').querySelector('.verification-icon').textContent=state==='ready'?'✓':state==='error'?'!':state==='checking'?'◌':'○';
}
function refresh(){
 $('capabilityBadge').textContent=t(allowed&&supported?'browser.ready':'browser.requirements');$('capabilityBadge').dataset.state=allowed&&supported?'ready':'warning';
 $('environmentNotice').hidden=allowed&&supported;$('environmentNotice').textContent=t(!allowed?'browser.insecure':'environment.unsupported');
 $('installButton').disabled=!(ready&&componentReady&&supported&&allowed&&!busy);
 $('installButtonText').textContent=t(!selected?'connect.choose':!ready?'connect.wait':'connect.install');
 $('selectedModel').textContent=selected?`Oriel · ${selected.label}`:t('connect.none');
 if(selected&&ready)status(t('verify.ready'),'ready');
}
async function language(code,manual=false){
 const turn=++languageTurn;
 try{
  const response=await fetch(new URL('locales/'+code+'.json',base));if(!response.ok)throw Error('Language file HTTP '+response.status);
  const values=await response.json();if(turn!==languageTurn)return;messages=values;lang=code;
  document.documentElement.lang=code==='zh'?'zh-CN':code;document.title='Oriel v3.3.5 · '+t('nav.install');
  document.querySelectorAll('[data-i18n],[data-i18n-html]').forEach(el=>{const key=el.dataset.i18n||el.dataset.i18nHtml;if(!messages[key])return;if(el.dataset.i18nHtml)el.innerHTML=messages[key];else el.textContent=messages[key];});
  $('languageSelect').value=code;$('languageSelect').setAttribute('aria-label',t('language'));
  if(!selected)status(t('verify.idle'));if(manual)rememberLanguage(code);renderVersions();refresh();
 }catch(error){
  if(code!=='en')return language('en');
  status('Language files unavailable / 无法加载语言文件 · '+error.message,'error');
 }
}
languageOptions($('languageSelect'));$('languageSelect').onchange=()=>language($('languageSelect').value,true);
window.addEventListener('storage',event=>{if(event.key==='oriel-language'&&languages.some(([code])=>code===event.newValue)&&event.newValue!==lang)language(event.newValue);});
$('guideLink').href=base.pathname.endsWith('/install/')?new URL('../index.html',base):new URL('README.md',base);
function details(variant){
 const root=$('fileDetails');root.replaceChildren();
 for(const file of variant.files){
  const row=document.createElement('p'),link=document.createElement('a'),hash=document.createElement('code');link.href=new URL(file.path,base);
  link.textContent=`${file.name} · 0x${file.offset.toString(16).toUpperCase()} · ${file.bytes.toLocaleString()} B`;hash.textContent=file.sha256;
  row.append(link,document.createElement('br'),hash);root.append(row);
 }
}
function renderVersions(){
 const list=$('versionSelect');if(!catalog||!list)return;const value=release?.version;list.replaceChildren();
 for(const r of catalog.releases)list.add(new Option(r.version+(r.date?' · '+r.date:'')+(r.version===catalog.latest?' · '+t('version.latest'):''),r.version));
 if(value)list.value=value;
}
function chooseVersion(version){
 release=catalog.releases.find(r=>r.version===version)||catalog.releases[0];
 $('versionSelect').value=release.version;$('releaseVersion').textContent=release.version;
 $('versionNote').hidden=release.version===catalog.latest;
 document.querySelectorAll('.model-card').forEach(card=>{const input=card.querySelector('input'),missing=!release.variants.some(v=>v.id===card.dataset.model);input.disabled=missing;card.classList.toggle('unavailable',missing);});
 if(selected)select(selected.id);
}
async function select(id){
 const turn=++generation;controller?.abort();controller=new AbortController();ready=false;selected=release?.variants.find(variant=>variant.id===id);refresh();if(!selected)return;
 document.querySelectorAll('.model-card').forEach(el=>el.classList.toggle('selected',el.dataset.model===id));
 $('selectedSize').textContent=`${(selected.totalBytes/1048576).toFixed(2)} MB`;$('selectedDownload').href=new URL(selected.download,base);$('selectedDownload').download='';details(selected);
 $('retryVerify').hidden=true;$('verificationProgress').hidden=false;$('verificationProgress').value=0;status(t('verify.checking'),'checking');
 try{
  const url=await verifyVariant(selected,base,{signal:controller.signal,onProgress:value=>{if(turn===generation)$('verificationProgress').value=value;}});
  if(turn!==generation)return;$('installer').manifest=url;$('installer').setAttribute('manifest',url);ready=true;refresh();
 }catch(error){if(turn!==generation)return;status(t('verify.error')+' · '+error.message,'error');$('retryVerify').hidden=false;}
 finally{if(turn===generation){$('verificationProgress').hidden=true;refresh();}}
}
// Write speed for the install dialog (vendored ESP Web Tools reads window.orielBaud; default 460800).
const BAUDS=['115200','230400','460800','921600','1500000','2000000'];
function baud(value,save=false){if(!BAUDS.includes(value))value='460800';window.orielBaud=Number(value);$('baudSelect').value=value;if(save)try{localStorage.setItem('oriel-baud',value);}catch{}}
{let saved=null;try{saved=localStorage.getItem('oriel-baud');}catch{}baud(saved||'460800');}
$('baudSelect').onchange=()=>baud($('baudSelect').value,true);
$('modelChoices').disabled=true;
language(lang);
// releases.json since v3.3.3; a site still on release.json (one release) works as before.
const loadJson=async name=>{const response=await fetch(new URL(name,base),{cache:'no-cache'});if(!response.ok)throw Error('HTTP '+response.status);return response.json();};
loadJson('releases.json').catch(()=>loadJson('release.json').then(one=>({latest:one.version,releases:[one]}))).then(value=>{
 catalog=value;renderVersions();
 const wanted=new URLSearchParams(location.search).get('version');
 chooseVersion(catalog.releases.some(r=>r.version===wanted)?wanted:catalog.latest);
 $('modelChoices').disabled=false;
}).catch(error=>status(t('verify.catalogError')+' · '+error.message,'error'));
$('versionSelect').onchange=()=>chooseVersion($('versionSelect').value);
$('modelChoices').addEventListener('change',event=>select(event.target.value));$('retryVerify').onclick=()=>select(selected.id);
$('installer').addEventListener('click',event=>{if(!(ready&&componentReady&&supported&&allowed&&!busy)){event.preventDefault();event.stopImmediatePropagation();}},true);
if(allowed&&supported)import('../vendor/esp-web-tools/install-button.js').then(()=>{componentReady=true;refresh();}).catch(error=>{status(t('verify.componentError')+' · '+error.message,'error');});
new MutationObserver(()=>{busy=!!document.querySelector('ewt-install-dialog');$('baudSelect').disabled=busy;$('modelChoices').disabled=busy||!catalog;$('versionSelect').disabled=busy||!catalog;refresh();}).observe(document.body,{childList:true});
// Flash statistics: when the install dialog ends a flash (finished, or error and the stage it
// failed in), tell the update Worker the version, firmware and result. No device id; nothing
// is sent from a local copy of the installer. ESP Web Tools has no public event for this, so
// the dialog's _installState is polled.
const FLASH_STATS='https://oriel-update.caoshijun.workers.dev/flash';
let flashDialog=null,flashState,flashStage;
function reportFlash(result){
 if(location.protocol!=='https:'||!release||!selected)return;
 const url=`${FLASH_STATS}?v=${encodeURIComponent(release.version)}&b=${encodeURIComponent(selected.id)}&r=${result}&l=${encodeURIComponent(lang)}`;
 try{if(navigator.sendBeacon&&navigator.sendBeacon(url))return;}catch{}
 fetch(url,{method:'POST',mode:'no-cors',keepalive:true}).catch(()=>{});
}
setInterval(()=>{
 const dialog=document.querySelector('ewt-install-dialog');
 if(dialog!==flashDialog){flashDialog=dialog;flashState=flashStage=undefined;}
 const state=dialog?._installState?.state;if(state===flashState)return;flashState=state;
 if(state==='finished')reportFlash('ok');
 else if(state==='error')reportFlash('error'+(flashStage?'_'+flashStage:''));
 else if(state)flashStage=state;
},500);
