'use strict';
const $=id=>document.getElementById(id),status=$('status'),canvas=$('screen');
const decoder=new OrielUSB.ScreenDecoder(),encoder=new TextEncoder();
let port=null,writer=null,reader=null,readTask=null,closing=false,busy=false,timer=null,handshake=null,activeOp=null,info=null,pressed=null;
let frame=null,started=0,autoTimer=null;  // frame: the last complete screen {width,height,pixels,view,at}
// Transfer speed: the page connects at 115200, then asks the device for a faster rate
// ({"op":"baud"}) and reopens the port at it; no answer there within 3 s: back to 115200.
let baud=115200,switching=false,upgraded=false,verifyTimer=null;
const wantedBaud=()=>Number($('speed')?.value||115200);
// A screenshot whose lines arrive damaged is asked for again (twice); still damaged: one
// speed lower (2000000 -> 921600 -> 115200), then again. failed: the rest of the broken
// frame is skipped until its end (or 1.5 s of quiet).
let attempts=0,failed=false,failTimer=null,recapture=false;
function screenFailed(reason){
 failed=true;decoder.reset();clearTimeout(failTimer);failTimer=setTimeout(retryScreen,1500);
 status.textContent='屏幕数据有误（'+reason+'），正在重试…';
}
function retryScreen(){
 clearTimeout(failTimer);failTimer=null;failed=false;++attempts;
 if(attempts<=2){decoder.reset();started=Date.now();writer.write(encoder.encode('\nORIEL '+JSON.stringify({op:'screen'})+'\n')).catch(()=>finish());return;}
 const lower=baud>921600?921600:baud>115200?115200:0;
 finish();
 if(lower&&attempts<=6){attempts=0;recapture=true;status.textContent='传输出错，改用 '+lower+' 波特率重试…';send({op:'baud',rate:lower}).catch(e=>status.textContent=e.message);return;}
 attempts=0;status.textContent='截图多次出错，请检查数据线后重试';
}
function controls(){
 $('connect').disabled=!!port;$('disconnect').disabled=!port;$('capture').disabled=!writer||busy;$('save').disabled=!writer||busy||!info?.setup;
 if($('shot'))$('shot').disabled=!frame;
}
function finish(){clearTimeout(timer);clearInterval(handshake);handshake=null;activeOp=null;busy=false;controls();scheduleAuto();}
async function send(value){
 if(!writer)throw Error('请先连接设备');if(busy)throw Error('请等待当前操作完成');
 busy=true;activeOp=value.op;controls();timer=setTimeout(()=>{decoder.reset();finish();status.textContent='设备响应超时，请重试或重新连接';},90000);
 try{
  // The device answers lines that start with "ORIEL " (upper case).
  const bytes=encoder.encode('\nORIEL '+JSON.stringify(value)+'\n');
  await writer.write(bytes);
  // Some USB adapters reset the board when opened. Only the read-only handshake
  // is retried; configuration and touch commands are never replayed.
  if(value.op==='info'&&busy)handshake=setInterval(()=>{if(writer)writer.write(bytes).catch(()=>finish());},2000);
 }catch(e){finish();throw e;}
}
function capture(){if(!writer||busy)return;decoder.reset();attempts=0;started=Date.now();send({op:'screen'}).catch(e=>status.textContent=e.message);}
// Auto refresh: the next screenshot 2 s after the last one ends (the screen changes on its own
// while it scans, connects or calibrates).
function scheduleAuto(){clearTimeout(autoTimer);autoTimer=null;if($('auto')?.checked&&writer&&!busy)autoTimer=setTimeout(capture,2000);}
async function disconnect(){
 if(closing)return;closing=true;clearTimeout(timer);clearTimeout(autoTimer);clearInterval(handshake);handshake=null;autoTimer=null;
 try{if(reader)await reader.cancel();if(readTask)await readTask;if(writer){writer.releaseLock();writer=null;}if(port)await port.close();}
 catch(e){status.textContent=e.message;}
 finally{port=null;reader=null;readTask=null;info=null;pressed=null;decoder.reset();busy=false;closing=false;baud=115200;upgraded=false;clearTimeout(verifyTimer);controls();}
}
// The last screen as a PNG: native pixels, enlarged without smoothing (crisp at 2x - 4x).
function stamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
function savePng(){
 if(!frame||typeof document.createElement!=='function')return;
 const scale=Number($('scale')?.value||2),out=document.createElement('canvas');out.width=frame.width*scale;out.height=frame.height*scale;
 const g=out.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(canvas,0,0,out.width,out.height);
 out.toBlob(blob=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='oriel-'+(frame.view||'screen')+'-'+stamp()+(scale>1?'@'+scale+'x':'')+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);},'image/png');
}
async function reopen(rate){
 switching=true;
 try{if(reader)await reader.cancel();if(readTask)await readTask;if(writer){writer.releaseLock();writer=null;}await port.close();
  await port.open({baudRate:rate,bufferSize:65536});writer=port.writable.getWriter();reader=port.readable.getReader();baud=rate;}
 finally{switching=false;}
 readTask=readLoop();
}
async function upgrade(rate){
 try{await reopen(rate);status.textContent='正在以 '+rate+' 波特率确认连接…';
  verifyTimer=setTimeout(async()=>{busy=false;clearInterval(handshake);try{await reopen(115200);status.textContent='高速连接没有回应，已回到 115200（截图会慢一些）';await send({op:'info'});}catch(e){status.textContent=e.message;}},3000);
  await send({op:'info'});
 }catch(e){status.textContent='切换波特率失败：'+e.message;}
}
async function readLoop(){
 const textDecoder=new TextDecoder();let pending='';
 try{while(true){const {value,done}=await reader.read();if(done)break;pending+=textDecoder.decode(value,{stream:true});let end;
 while((end=pending.indexOf('\n'))>=0){const line=pending.slice(0,end).trim();pending=pending.slice(end+1);if(!line.startsWith('ORIEL '))continue;
 try{const msg=JSON.parse(line.slice(6));
 if(!busy)continue;
 if(msg.op&&msg.op!==activeOp&&!(activeOp==='screen'&&['pixels','screen-end'].includes(msg.op)))continue;
 if(msg.error)throw Error(msg.error);
 if(['screen','pixels','screen-end'].includes(msg.op)){
  if(failed){clearTimeout(failTimer);failTimer=setTimeout(retryScreen,msg.op==='screen-end'?0:1500);continue;}
  let done;try{done=decoder.accept(msg);}catch(e){screenFailed(e.message);continue;}
  if(!done){if(msg.op==='pixels')status.textContent='正在接收屏幕… '+Math.floor(decoder.progress()*100)+'%';continue;}
  canvas.width=done.width;canvas.height=done.height;canvas.getContext('2d').putImageData(new ImageData(done.pixels,done.width,done.height),0,0);
  frame={width:done.width,height:done.height,view:done.view,at:Date.now()};
  status.textContent='屏幕已刷新：'+(done.view||'')+' · '+done.width+'×'+done.height+' · '+((Date.now()-started)/1000).toFixed(1)+' s';
  attempts=0;finish();if($('autoSave')?.checked)savePng();continue;
 }
 finish();
 if(msg.op==='baud'){finish();setTimeout(()=>upgrade(msg.rate),0);continue;}
 if(msg.op==='info'){info=msg;clearTimeout(verifyTimer);verifyTimer=null;if(recapture){recapture=false;setTimeout(capture,0);}controls();status.textContent=`版本：${msg.version}${msg.board?' · '+msg.board+' · '+msg.controller:''}\n配网模式：${msg.setup?'是':'否'}\nIP：${msg.ip||'未联网'}${msg.view?'\n当前画面：'+msg.view:''}`;
  status.textContent+='\n串口：'+baud+' 波特';
  $('lan').hidden=!msg.ip;if(msg.ip){const url=new URL('http://'+msg.ip);$('lan').href=url.origin;}
  if(!upgraded&&!recapture&&baud===115200&&wantedBaud()>115200){upgraded=true;setTimeout(()=>send({op:'baud',rate:wantedBaud()}).catch(e=>status.textContent=e.message),0);}
 }else if(msg.op==='touch'){decoder.reset();started=Date.now();await send({op:'screen'});}
 else if(msg.saved){info=null;decoder.reset();controls();status.textContent='配置已保存，设备正在重启，请断开后重新连接。';}
 }catch(e){
  // A broken line (JSON) in the middle of a screenshot: retry like a damaged chunk.
  if(activeOp==='screen'&&busy&&e instanceof SyntaxError){screenFailed('line');continue;}
  decoder.reset();finish();status.textContent='设备响应：'+e.message;}}
 if(pending.length>8192)throw Error('串口数据过长');
 }}catch(e){if(!closing)status.textContent='连接中断：'+e.message;}
 finally{reader.releaseLock();reader=null;if(!closing&&!switching){status.textContent='设备已断开，请重新连接';setTimeout(disconnect,0);}}
}
$('connect').onclick=async()=>{try{
 if(!navigator.serial)throw Error('请使用支持 Web Serial 的桌面 Chrome / Edge');
 $('connect').disabled=true;port=await navigator.serial.requestPort();await port.open({baudRate:115200,bufferSize:65536});
 writer=port.writable.getWriter();reader=port.readable.getReader();readTask=readLoop();status.textContent='已连接，正在读取设备信息…';controls();await send({op:'info'});
}catch(e){const message=e.message;await disconnect();status.textContent=message;}};
$('disconnect').onclick=async()=>{await disconnect();status.textContent='已断开';};
$('capture').onclick=capture;
if($('shot'))$('shot').onclick=savePng;
if($('speed')){try{const saved=localStorage.getItem('oriel-usb-baud');if(saved)$('speed').value=saved;}catch{}$('speed').onchange=()=>{try{localStorage.setItem('oriel-usb-baud',$('speed').value);}catch{}};}
if($('auto'))$('auto').onchange=()=>{if($('auto').checked)capture();else{clearTimeout(autoTimer);autoTimer=null;}};
$('wifi').onsubmit=async e=>{e.preventDefault();try{
 if(!info?.setup)throw Error('设备必须处于配网模式');const ssid=$('ssid').value,password=$('password').value;
 if(!encoder.encode(ssid).length||encoder.encode(ssid).length>32||encoder.encode(password).length>63)throw Error('Wi-Fi 名称最多 32 字节，密码最多 63 字节');
 await send({op:'wifi',ssid,password});$('password').value='';
}catch(e){status.textContent=e.message;}};
function point(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(canvas.width-1,Math.floor((e.clientX-r.left)*canvas.width/r.width))),y:Math.max(0,Math.min(canvas.height-1,Math.floor((e.clientY-r.top)*canvas.height/r.height)))};}
canvas.onpointerdown=e=>{if(decoder.token===null||busy)return;pressed={...point(e),at:Date.now(),id:e.pointerId};canvas.setPointerCapture(e.pointerId);};
canvas.onpointercancel=()=>{pressed=null;};
canvas.onpointerup=async e=>{if(!pressed||pressed.id!==e.pointerId)return;const from=pressed,to=point(e);pressed=null;try{await send({op:'touch',x:from.x,y:from.y,toX:to.x,toY:to.y,hold:Date.now()-from.at>=600&&Math.abs(to.x-from.x)<=24&&Math.abs(to.y-from.y)<=24,token:decoder.token});}catch(error){status.textContent=error.message;}};
controls();
