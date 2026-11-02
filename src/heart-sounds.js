// Normal recording: James Heilman, MD, CC0. Permission to play is unlocked by a tap.
let ctx,buffers,loading,output,enabled=true;
const active=new Set();
export function soundEnabled(){return enabled;}
export function disableHeartSounds(){enabled=false;for(const s of active){try{s.stop();}catch{}}active.clear();}
export async function enableHeartSounds(){enabled=true;try{ctx ||= new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();if(!output){const gain=ctx.createGain(),compressor=ctx.createDynamicsCompressor();gain.gain.value=window.matchMedia&&window.matchMedia('(pointer: coarse)').matches?2.5:1;compressor.threshold.value=-6;compressor.knee.value=0;compressor.ratio.value=12;compressor.attack.value=.003;compressor.release.value=.12;gain.connect(compressor);compressor.connect(ctx.destination);output=gain;}loading ||= Promise.all(['s1','s2'].map(async name=>{const r=await fetch(import.meta.env.BASE_URL+'audio/'+name+'.wav');if(!r.ok)throw Error('Audio unavailable');return ctx.decodeAudioData(await r.arrayBuffer());}));buffers=await loading;return true;}catch(e){loading=null;console.warn('Heart audio unavailable',e);return false;}}
export function playHeartSound(index){if(!enabled||!buffers||ctx.state!=='running')return;const s=ctx.createBufferSource();s.buffer=buffers[index];s.connect(output);active.add(s);s.onended=()=>active.delete(s);s.start();}
