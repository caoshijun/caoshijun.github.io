// Checks one board's release before the install button is offered: the manifest belongs to this
// site and this board, it has exactly one part (the merged Retro-Go image at 0x0), the image is an
// ESP32-S3 image (magic 0xE9, chip id 9) and it has the size and SHA-256 that releases.json lists.
export async function verifyVariant(variant, base, {signal, fetcher=fetch, cryptoApi=crypto, onProgress=()=>{}}={}) {
  const manifestURL=new URL(variant.manifest,base);
  if(manifestURL.origin!==new URL(base).origin) throw Error('Manifest origin mismatch');
  const response=await fetcher(manifestURL,{signal,cache:'no-cache'});
  if(!response.ok) throw Error(`Manifest HTTP ${response.status}`);
  const manifest=await response.json();
  const builds=manifest.builds;
  if(manifest.name!==`Retro-Go ${variant.label}` || builds?.length!==1 || builds[0].chipFamily!=='ESP32-S3' || builds[0].parts?.length!==1 || variant.files?.length!==1) throw Error('Manifest/board mismatch');
  const file=variant.files[0], part=builds[0].parts[0];
  const expected=new URL(file.path,base), actual=new URL(part.path,manifestURL);
  if(file.offset!==0 || part.offset!==0 || actual.href!==expected.href || actual.origin!==manifestURL.origin) throw Error('Firmware path/offset mismatch');
  onProgress(10);
  const result=await fetcher(actual,{signal,cache:'no-cache'});
  if(!result.ok) throw Error(`${file.name}: HTTP ${result.status}`);
  const bytes=await result.arrayBuffer();
  if(bytes.byteLength!==file.bytes) throw Error(`${file.name}: size mismatch`);
  const head=new DataView(bytes);
  if(head.getUint8(0)!==0xE9 || head.getUint16(12,true)!==9) throw Error(`${file.name}: not an ESP32-S3 image`);
  signal?.throwIfAborted(); onProgress(70);
  const hash=Array.from(new Uint8Array(await cryptoApi.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==file.sha256) throw Error(`${file.name}: SHA-256 mismatch`);
  signal?.throwIfAborted(); onProgress(100);
  return manifestURL.href;
}
