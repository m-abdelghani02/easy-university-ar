// Short excerpts of a normal heart recording by James Heilman, MD (CC0).
// Audio is enabled only by a user gesture; Web Audio is supported by iOS Safari.
let ctx, buffers, enabled=false;
export async function enableHeartSounds(){
 try {
  ctx ||= new (window.AudioContext||window.webkitAudioContext)();
  await ctx.resume();
  if(!buffers){const files=['s1','s2'];buffers=await Promise.all(files.map(async name=>{const r=await fetch(import.meta.env.BASE_URL+'audio/'+name+'.wav');if(!r.ok)throw Error('Audio unavailable');return ctx.decodeAudioData(await r.arrayBuffer());}));}
  enabled=true;return true;
 } catch(e){console.warn('Heart audio unavailable',e);enabled=false;return false;}
}
export function disableHeartSounds(){enabled=false;}
export function soundEnabled(){return enabled;}
export function playHeartSound(index){if(!enabled||!buffers||ctx.state!=='running')return;const source=ctx.createBufferSource();source.buffer=buffers[index];source.connect(ctx.destination);source.start();}
