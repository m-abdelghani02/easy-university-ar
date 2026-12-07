import './style.css';
import './viewer.css';
import {icon} from './icons.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
import {USDZExporter} from 'three/addons/exporters/USDZExporter.js';
import {courses} from './courses.js';
import {coursePages} from './course-pages.js';
import {enableHeartSounds,disableHeartSounds,soundEnabled,playHeartSound} from './heart-sounds.js';
import {HeartFlow} from './heart-flow.js';
import {PhysicsModel} from './physics.js';
import {MathModel} from './math.js';
import {applyUnityCellMaterials} from './cell-materials.js';
const $=id=>document.getElementById(id),app=$('app'),stage=$('visual-stage');
const pageParams=new URLSearchParams(location.search);
const assetUrl=path=>import.meta.env.BASE_URL+path;
if(pageParams.get('embed')==='1')document.body.classList.add('embedded');
const requestedCourse=pageParams.get('course');
const hasCourseParam=Object.hasOwn(courses,requestedCourse);
const initialCourse=hasCourseParam?requestedCourse:'biology';
const startOnHome=!hasCourseParam&&!document.body.classList.contains('embedded');
let renderer,scene,camera,controls,content,mixer,action,physics,math,model,current=initialCourse,loadedCourse=null,progress=0,playing=false,playSpeed=1,heartRate=72,flow=false,external=false,labelsVisible=false,loading=false,loadId=0;
let arSession=null,hitSource=null,hitRequested=false,placed=false,reticle,arScale=.06,toastUntil=0,lastTime=0,readyPromise=Promise.resolve(),lastPhase=-1,loadError=false;
let heartLandmarks={},heartFlow=null,flowEditor=null,stars,blobURL,physicsARVersion=0,physicsARReady=false;
const cache=new Map();
const biologyMaterialsReady=new WeakSet();
const iosAssets=new Map();
const data=()=>courses[current];
const isiOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function status(message,seconds=0){$('status').textContent=message;toastUntil=seconds?performance.now()+seconds*1000:0;}
function updatePlaybackUI(){const b=$('play');if(!b)return;b.innerHTML=icon(playing?'pause':'play');b.setAttribute('aria-label',playing?'Mettre en pause':'Lire l’animation');}
function updateSoundUI(){const b=$('sound-toggle');if(!b)return;b.hidden=current!=='heart';b.innerHTML=icon(soundEnabled()?'sound':'mute')+'<span class="control-caption">'+(soundEnabled()?'Son':'Muet')+'</span>';b.setAttribute('aria-pressed',String(soundEnabled()));b.setAttribute('aria-label',soundEnabled()?'Couper le son':'Activer le son');b.title=soundEnabled()?'Couper le son':'Activer le son';}
function updateToolLabels(){
 const labels=$('labels-toggle'),expand=$('expand-view');
 labels.innerHTML=icon('labels')+'<span>Légendes</span><span class="tool-state">'+(labelsVisible?'ON':'OFF')+'</span>';
 labels.title=labelsVisible?'Masquer les légendes':'Afficher les légendes';
 $('focus').innerHTML=icon('focus')+'<span>Recentrer</span>';$('focus').title='Recentrer le modèle';
 const focused=document.body.classList.contains('viewer-focused');expand.innerHTML=icon(focused?'contract':'expand');expand.title=focused?'Réduire la vue':'Agrandir la vue';
 $('controls-toggle').innerHTML=icon('settings')+'<span class="control-caption">Réglages</span>';$('controls-toggle').title='Paramètres et étapes';
}
function setSettingsOpen(open){app.classList.toggle('controls-collapsed',!open);$('control-details').hidden=!open;$('controls-toggle').setAttribute('aria-expanded',String(open));if(open)$('sheet-close').focus({preventScroll:true});else $('controls-toggle').focus({preventScroll:true});}
function updateSize(){
 if(!renderer)return;
 const rect=stage.getBoundingClientRect(),w=rect.width;
 if(w<1)return;
 const canvas=$('scene'),top=arSession?0:88,bottom=arSession?0:Math.max(130,document.querySelector(".playback-dock").offsetHeight+42);
 const h=Math.max(160,rect.height-top-bottom);
 canvas.style.top=top+'px';canvas.style.height=h+'px';canvas.style.width=w+'px';
 
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function init(){
 try{renderer=new THREE.WebGLRenderer({canvas:$('scene'),antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){status('La 3D n’est pas disponible dans ce navigateur. Essayez Safari ou Chrome.');$('explore').disabled=true;return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.xr.enabled=true;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.01,100);camera.position.set(0,1,9);controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=3;controls.maxDistance=25;controls.autoRotate=false;
 const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;pmrem.dispose();scene.add(new THREE.HemisphereLight(0xbadfff,0x253647,2));const key=new THREE.DirectionalLight(0xffe0cf,3);key.position.set(-3,5,4);scene.add(key);const rim=new THREE.DirectionalLight(0x6cbfff,4);rim.position.set(3,1,-3);scene.add(rim);
 content=new THREE.Group();scene.add(content);
 const geo=new THREE.BufferGeometry(),points=[];for(let i=0;i<90;i++)points.push((Math.random()-.5)*16,(Math.random()-.5)*13,-4-Math.random()*8);geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));stars=new THREE.Points(geo,new THREE.PointsMaterial({color:0x64b5d9,size:.035,transparent:true,opacity:.35,depthWrite:false}));scene.add(stars);
 reticle=new THREE.Mesh(new THREE.RingGeometry(.075,.09,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x1f3fe0,side:THREE.DoubleSide}));reticle.matrixAutoUpdate=false;reticle.visible=false;scene.add(reticle);
 window.addEventListener('resize',updateSize);const sizeObserver=new ResizeObserver(updateSize);sizeObserver.observe(stage);sizeObserver.observe(document.querySelector('.controls'));sizeObserver.observe(document.querySelector('.playback-dock'));
 renderer.setAnimationLoop(tick);if(!startOnHome){loadedCourse=initialCourse;loadCourse(initialCourse);}
}
function normalise(root,height=3.65){root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),centre=box.getCenter(new THREE.Vector3());const wrapper=new THREE.Group();wrapper.add(root);root.position.sub(centre);wrapper.scale.setScalar(height/Math.max(size.y,.001));return wrapper;}
function find(prefix){let found;model?.traverse(n=>{if(n.name.startsWith(prefix))found=n;});return found;}
function prepareHeart(){
 for(const name of ['right_atrium_jnt','left_atrium_jnt','left_tricuspid_valve_jnt','right_tricuspid_valve_jnt','left_mitral_valve_jnt','right_mitral_valve_jnt','left_pulmonary_valve_jnt','right_pulmonary_valve_jnt','aortic_valve_01_jnt','aortic_valve_02_jnt','aortic_valve_03_jnt'])heartLandmarks[name]=find(name);
 if(heartFlow){heartFlow.dispose();heartFlow=null;}
 heartFlow=new HeartFlow(content);
}
function clearCourse(){if(heartFlow){heartFlow.dispose();heartFlow=null;}if(content){content.clear();content.rotation.set(0,0,0);content.position.set(0,0,0);content.scale.setScalar(1);}heartLandmarks={};physics=null;if(math){math.disposeGroup(math.fixed);math.disposeGroup(math.dynamic);}math=null;mixer=null;model=null;action=null;}
async function loadCourse(key){
 loadedCourse=key;
 if(arSession)await arSession.end();const id=++loadId;loading=true;loadError=false;current=key;progress=0;playing=false;flow=false;external=false;lastPhase=-1;clearCourse();refreshUI();status('Chargement du modèle…');$('explore').disabled=true;$('play').disabled=true;
 readyPromise=(async()=>{try{
  if(key==='math'){math=new MathModel();model=math.root;content.add(model);}else if(key==='physics'){physics=new PhysicsModel();model=physics.root;content.add(model);}else{
   let gltf=cache.get(key);if(!gltf){gltf=await new GLTFLoader().loadAsync(assetUrl('models/'+data().asset+'.glb'));cache.set(key,gltf);}if(id!==loadId)return;if(key==='biology'&&!biologyMaterialsReady.has(gltf)){await applyUnityCellMaterials(gltf);biologyMaterialsReady.add(gltf);}
   model=cloneSkeleton(gltf.scene);mixer=new THREE.AnimationMixer(model);if(gltf.animations.length){action=mixer.clipAction(gltf.animations[0]);action.play();}
   if(key==='biology'){
    // Fit the union of all seven phases, including separated daughter cells.
    const union=new THREE.Box3();for(let i=0;i<=7;i++){mixer.setTime(Math.min(20.999,i*3));model.updateMatrixWorld(true);union.union(new THREE.Box3().setFromObject(model));}mixer.setTime(0);const mount=new THREE.Group();mount.add(model);model.position.sub(union.getCenter(new THREE.Vector3()));mount.scale.setScalar(4/Math.max(union.getSize(new THREE.Vector3()).y,.01));content.add(mount);content.rotation.y=-.15;
   }else{mixer.setTime(.5);content.add(normalise(model));prepareHeart();content.rotation.y=0;}
   model.traverse(obj=>{if(obj.isMesh){obj.frustumCulled=false;if(key==='biology'&&obj.material){const meta=obj.material.userData?.easyUniversity||{},shader=meta.shader||'';obj.material.envMapIntensity=.4;if(shader.endsWith('/Membrane'))obj.renderOrder=3;else if(shader.endsWith('/Cytoplasm'))obj.renderOrder=1;else if(shader.endsWith('/NuclearEnvelope'))obj.renderOrder=2;}if(key==='heart'&&obj.material){obj.material.side=THREE.DoubleSide;obj.material.roughness=Math.max(.28,obj.material.roughness||.4);}}});
  }
  if(id!==loadId)return;loading=false;$('explore').disabled=false;$('play').disabled=false;updateModel();focus();status('');refreshUI();updateSize();$('ar').disabled=false;if(key==='heart'&&pageParams.get('flow-editor')==='1'){flow=true;$('flow')?.classList.add('active');progress=.2;playing=false;updatePlaybackUI();updateModel();import('./flow-editor.js').then(({mountFlowEditor})=>{if(!flowEditor)flowEditor=mountFlowEditor({getFlow:()=>heartFlow,setPhaseProgress:p=>{progress=p;playing=false;updatePlaybackUI();updateModel();},refreshFlow:()=>updateModel()});else flowEditor.sync();});}if(isiOS()){if(key==='physics'||key==='math')preparePhysicsAR();else prepareIOSAsset(key);}
 }catch(error){if(id!==loadId)return;loading=false;loadError=true;status('Le modèle n’a pas pu se charger. Rechargez la page.');console.error(error);}})();return readyPromise;
}
function phaseIndex(){if(current==='math')return progress<.01?0:progress<.34?1:progress<.8?2:3;if(current==='biology')return Math.min(6,Math.floor(progress*7));if(current==='heart')return progress<.5?0:progress<.6?1:progress<.9?2:3;return physics?.angle<.01?0:physics?.angle>89.99?1:2;}
function focus(){if(arSession)return;controls.reset();const distance=current==='math'?4.5:current==='physics'?Math.max(7,new THREE.Box3().setFromObject(content).getSize(new THREE.Vector3()).length()*1.25):current==='biology'?6:8.1;camera.position.set(current==='math'?distance*.52:current==='physics'?distance*.45:0,current==='math'?distance*.32:current==='physics'?distance*.18:.2,distance);controls.target.set(0,0,0);controls.minDistance=distance*.35;controls.maxDistance=distance*3;controls.update();}
function bonePosition(name){const o=heartLandmarks[name];return o?o.getWorldPosition(new THREE.Vector3()):null;}
function updateHeartFlow(dt=0){
 if(current!=='heart'||!heartFlow||loading||!model)return;
 content.updateMatrixWorld(true);
 const localPos=name=>{const p=bonePosition(name);return p?content.worldToLocal(p):null;};
 const rateScale=playing?(heartRate/72)*playSpeed:.55;
 heartFlow.update(flow&&!external,phaseIndex(),progress,playing,dt*rateScale,localPos);
}
function updateModel(){
 if(loading||!model)return;
 if(current==='math'){math.setProgress(progress);updateMathMetrics();}else if(current==='physics')physics.setProgress(progress);
 else if(mixer){mixer.setTime(current==='biology'?Math.min(20.999999,progress*21):((progress+.5)%1)*data().duration);model.traverse(o=>{o.visible=o.scale.lengthSq()>1e-10;});model.updateMatrixWorld(true);}
 if(current==='heart')updateHeartFlow(0);
 const phase=phaseIndex();$('phase-caption').textContent=data().phases[phase]+(current==='biology'?` · ${phase+1}/7`:'');$('description').textContent=data().descriptions[phase];$('timeline').value=progress;
 if(phase!==lastPhase){document.querySelectorAll('.phase').forEach((b,i)=>{b.classList.toggle('active',i===phase);b.setAttribute('aria-pressed',String(i===phase));});if(playing&&arSession){const item=$('phases').children[phase];if(item)$('phases').scrollTo({left:Math.max(0,item.offsetLeft-8),behavior:'smooth'});}lastPhase=phase;}
 updateLabels();
}
function refreshUI(){$("heart-rate-control").hidden=current!=="heart";$("rate").value=heartRate;$("rate-value").textContent=heartRate+" bpm";updateCoursePage();app.dataset.course=current;const c=data();$('subject').textContent=c.subject;$('title').textContent=c.title;$('subtitle').textContent=c.subtitle;$('breadcrumb').textContent=c.subject+' › '+c.title;$('lesson-title').textContent=c.title;$('summary').textContent=c.summary;$('takeaways').innerHTML=c.takeaways.map(t=>`<li>${t}</li>`).join('');$('poster').src=assetUrl('posters/'+current+'.jpg');document.querySelectorAll('button[data-course]').forEach(b=>{const selected=b.dataset.course===current;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});$('phases').innerHTML=c.phases.map((name,i)=>`<button class="phase ${i===phaseIndex()?'active':''}" data-phase="${i}" aria-pressed="${i===phaseIndex()}"><span class="phase-icon" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span>${name}</span></button>`).join('');
 $('special').innerHTML=current==='math'?mathControls():current==='heart'?`<div class="segmented"><button id="cutaway" class="active">Coupe</button><button id="exterior">Face externe</button><button id="flow">Flux schématique</button></div><div class="heart-audio"><p>Son cardiaque synchronisé. S1 accompagne la contraction ; S2 le début de la relaxation.</p><a href="https://commons.wikimedia.org/wiki/File:HROgg.ogg" target="_blank" rel="noopener">James Heilman, MD · Enregistrement CC0</a></div>`:current==='physics'?`<div class="metrics"><div><small>Rayon</small><strong id="radius"></strong></div><div><small>Pas de l’hélice</small><strong id="pitch"></strong></div><div><small>Force</small><strong id="force-value"></strong></div></div><div class="row"><label for="field">Champ B</label><input id="field" type="range" min="0" max="2" step=".01" value="1"><output id="field-value">1.00 T</output></div><div class="row"><label for="velocity">Vitesse v</label><input id="velocity" type="range" min="1" max="6" step=".01" value="3"><output id="velocity-value">3.00 × 10⁵ m/s</output></div><div class="row"><label for="angle">Angle θ</label><input id="angle" type="range" min="0" max="90" step="1" value="75"><output id="angle-value">75°</output></div><div class="segmented"><button id="charge">q = +e</button><button id="refit">Recentrer</button></div>`:'<p class="viewer-note">Fais tourner la cellule avec un doigt et pince pour zoomer. Active les légendes depuis la vue 3D pour identifier les structures. Les étapes se sélectionnent dans l’onglet Étapes.</p>';
 $('labels').innerHTML='';const names=current==='math'?['z = a r² · borne basse','z = h − b r² · borne haute','Coquille · dz entre les surfaces']:current==='heart'?['Oreillette droite','Ventricule gauche','Valves cardiaques']:current==='biology'?['Chromosomes / chromatine','Fuseau mitotique','Membrane plasmique']:['B · champ magnétique','v · vitesse','F · force'];names.forEach(text=>{const el=document.createElement('span');el.className='label';el.textContent=text;$('labels').append(el);});
 updatePlaybackUI();$('speed').textContent=playSpeed+'×';updateSoundUI();if(current==='math'&&math)updateMathMetrics();if(current==='physics'&&physics)updateMetrics();lastPhase=-1;
}

function mathControls(){const m=math||{a:1,b:1,h:2,fraction:.55,cutaway:true};return `<div class="math-legend"><span>● z = a(x² + y²)</span><span>● z = h − b(x² + y²)</span></div><div class="metrics"><div><small>Rayon R</small><strong id="math-radius"></strong></div><div><small id="math-result-label">Volume exact</small><strong id="math-volume"></strong></div><div><small>Volume balayé</small><strong id="math-built"></strong></div></div><div class="math-formula" id="math-formula"></div><div class="row"><label for="math-a">Courbure a</label><input id="math-a" type="range" min=".5" max="2" step=".05" value="${m.a}"><output id="math-a-value"></output></div><div class="row"><label for="math-b">Courbure b</label><input id="math-b" type="range" min=".5" max="2" step=".05" value="${m.b}"><output id="math-b-value"></output></div><div class="row"><label for="math-h">Hauteur h</label><input id="math-h" type="range" min="1" max="3" step=".05" value="${m.h}"><output id="math-h-value"></output></div><div class="row"><label for="math-r">Coquille r</label><input id="math-r" type="range" min="0" max="1" step=".01" value="${m.fraction}"><output id="math-r-value"></output></div><div class="math-bounds" id="math-bounds"></div><div class="segmented"><button id="math-cut" class="${m.cutaway?'active':''}" aria-pressed="${m.cutaway}">Coupe ¼</button><button id="math-integrand">Volume : f = 1</button><button id="math-reset">Exemple L2</button></div>`;}
function updateMathMetrics(){if(!$('math-volume'))return;const p=math.params,f=n=>n.toFixed(2);$('math-radius').textContent=f(p.R)+' u';$('math-result-label').textContent=math.weighted?'Intégrale de r³':'Volume exact';$('math-volume').textContent=f(math.weighted?p.weighted:p.volume)+(math.weighted?'':' u³');$('math-built').textContent=(100*(2*progress**2-progress**4)).toFixed(0)+' %';$('math-formula').innerHTML=math.weighted?'∭<sub>D</sub> r³ dV = ∫₀²π ∫₀ᴿ ∫ₐᵣ²ʰ⁻ᵇᵣ² r⁴ dz dr dθ':'V = ∫₀²π ∫₀ᴿ ∫ₐᵣ²ʰ⁻ᵇᵣ² r dz dr dθ = πh² / [2(a + b)]';for(const k of ['a','b','h'])$('math-'+k+'-value').textContent=f(math[k]);$('math-r-value').textContent=f(p.r)+' u';$('math-bounds').innerHTML=`0 ≤ r ≤ ${f(p.R)} · 0 ≤ θ ≤ 2π<br>À r = ${f(p.r)} : <b>${f(p.lower)} ≤ z ≤ ${f(p.upper)}</b> · dV = r dz dr dθ`;}

function updateMetrics(){const p=physics.params;$('radius').textContent=Number.isFinite(p.r)?(p.r*1000).toFixed(2)+' mm':'∞';$('pitch').textContent=Number.isFinite(p.pitch)?(p.pitch*1000).toFixed(2)+' mm':'—';$('force-value').textContent=(p.force*1e15).toFixed(1)+' fN';$('field-value').textContent=physics.B.toFixed(2)+' T';$('velocity-value').textContent=physics.v.toFixed(2)+' × 10⁵ m/s';$('angle-value').textContent=physics.angle+'°';}
function updateLabels(){if(!camera||!content||!model||loading){$('labels').hidden=true;return;}$('labels').hidden=!labelsVisible||!!arSession||external||loading;const rect=$('scene').getBoundingClientRect(),parent=stage.getBoundingClientRect();const anchors=current==='math'?math.anchors():current==='heart'?[bonePosition('right_atrium_jnt'),model.localToWorld(new THREE.Vector3(.028,.035,.006)),bonePosition('left_mitral_valve_jnt')]:current==='physics'?[new THREE.Vector3(-1,1.5,0),physics?.particle.position.clone(),physics?.force.position.clone()]:[new THREE.Vector3(.2,.5,0),new THREE.Vector3(-1,-.35,0),new THREE.Vector3(1.2,.7,0)];Array.from($('labels').children).forEach((el,i)=>{if(!anchors[i]){el.hidden=true;return;}const p=anchors[i].clone().project(camera);el.hidden=p.z>1||p.z<-1;el.style.left=Math.min(parent.width-154,Math.max(12,(p.x*.5+.5)*rect.width+20))+'px';el.style.top=Math.min(rect.bottom-parent.top-25,Math.max(rect.top-parent.top,(-p.y*.5+.5)*rect.height+rect.top-parent.top+(i-1)*22))+'px';});}
function tick(time,frame){let dt=lastTime?Math.min(.08,(time-lastTime)/1000):0;lastTime=time;if(playing&&!loading&&$('lesson').hidden&&!$('lab-view').hidden){const previous=progress;const duration=current==='heart'?60/heartRate:current==='biology'?21:current==='math'?12:5;progress+=dt/duration*playSpeed;if(progress>=1){if(current==='biology'||current==='math'){progress=1;playing=false;updatePlaybackUI();}else progress%=1;}if(current==='heart'&&soundEnabled()){const crossed=t=>previous<=progress?previous<t&&progress>=t:previous<t||progress>=t;if(crossed(.5))playHeartSound(0);if(crossed(.9))playHeartSound(1);}updateModel();}
 if(current==='heart'&&heartFlow&&flow&&!external&&!loading&&$('lesson').hidden&&!$('lab-view').hidden)updateHeartFlow(dt);
 if(toastUntil&&time>toastUntil){status('');toastUntil=0;}if(!arSession){controls?.update();if(stars){stars.rotation.y=Math.sin(time*.00006)*.2;stars.rotation.z=Math.sin(time*.00004)*.04;}updateLabels();}
 else if(frame){if(!hitRequested){hitRequested=true;arSession.requestReferenceSpace('viewer').then(space=>arSession.requestHitTestSource({space})).then(source=>hitSource=source).catch(()=>status('Détection de surface indisponible. Retournez en 3D.'));}if(hitSource){const hits=frame.getHitTestResults(hitSource);reticle.visible=hits.length>0&&!placed;if(hits.length){reticle.matrix.fromArray(hits[0].getPose(renderer.xr.getReferenceSpace()).transform.matrix);}}}
 if(renderer&&((!$('lab-view').hidden&&$('lesson').hidden)||arSession))renderer.render(scene,camera);
}
function openViewer(){if(loadError)return;setCourseView('lab');$('lesson').hidden=true;app.classList.remove('lesson-open');progress=0;playing=false;updatePlaybackUI();updateModel();updateSize();}
async function enterAR(){if(loading||!model){status('Attendez le chargement du modèle.',4);return;}if(isiOS()){await quickLook();return;}if(!window.isSecureContext){status('La RA nécessite une adresse HTTPS.',6);return;}let supported=false;try{supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar');}catch{}if(!supported){status('RA indisponible ici. Ouvrez ce lien dans Chrome sur un Android compatible, ou Safari sur iPhone.',8);return;}
 try{arSession=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay','local-floor'],domOverlay:{root:app}});hitRequested=false;hitSource=null;placed=false;content.visible=false;controls.enabled=false;stars.visible=false;document.body.classList.add('ar-active');renderer.xr.setReferenceSpaceType('local');arSession.addEventListener('select',()=>{if(reticle.visible){content.position.setFromMatrixPosition(reticle.matrix);content.position.y+=.12;content.scale.setScalar(arScale);content.rotation.set(0,0,0);content.visible=true;placed=true;reticle.visible=false;status('Modèle placé. Utilisez les contrôles pour explorer.',5);}});arSession.addEventListener('end',()=>{hitSource?.cancel();hitSource=null;arSession=null;hitRequested=false;reticle.visible=false;content.position.set(0,0,0);content.scale.setScalar(1);content.visible=true;controls.enabled=true;stars.visible=true;document.body.classList.remove('ar-active');$('ar').setAttribute('aria-pressed','false');$('three').setAttribute('aria-pressed','true');$('ar').classList.remove('active');$('three').classList.add('active');updateSize();focus();status('');});await renderer.xr.setSession(arSession);$('ar').setAttribute('aria-pressed','true');$('three').setAttribute('aria-pressed','false');$('ar').classList.add('active');$('three').classList.remove('active');updateSize();status('Déplacez le téléphone pour trouver une surface, puis touchez le cercle.');}
 catch(e){arSession?.end();arSession=null;document.body.classList.remove('ar-active');status('La RA n’a pas démarré. Vérifiez l’accès à la caméra puis réessayez.',8);console.warn('AR session failed',e);}
}
async function preparePhysicsAR(){
 const version=++physicsARVersion;physicsARReady=false;$('ar').disabled=true;
 try{const exportCourse=current;const clone=(exportCourse==='math'?math:physics).root.clone(true);clone.scale.setScalar(.035);clone.position.y=.13;const buffer=await new USDZExporter().parseAsync(clone,{quickLookCompatible:true});if(version!==physicsARVersion||current!==exportCourse)return;if(blobURL)URL.revokeObjectURL(blobURL);blobURL=URL.createObjectURL(new Blob([buffer],{type:'model/vnd.usdz+zip'}));physicsARReady=true;}catch(e){console.warn('USDZ export failed',e);}finally{if(version===physicsARVersion)$('ar').disabled=false;}
}
async function prepareIOSAsset(key){
 if(iosAssets.has(key)){if(current===key)$('ar').disabled=false;return;}
 if(current===key)$('ar').disabled=true;
 try{const response=await fetch(assetUrl('models/'+key+'.usdz'));if(!response.ok)throw new Error('AR asset unavailable');const bytes=await response.arrayBuffer();const file=new File([bytes],key+'.usdz',{type:'model/vnd.usdz+zip'});iosAssets.set(key,URL.createObjectURL(file));}
 catch(e){if(current===key)status('Le modèle RA n’a pas pu se charger. Réessayez ou continuez en 3D.',6);}
 finally{if(current===key)$('ar').disabled=false;}
}
async function quickLook(){
 let url=iosAssets.get(current);if(current==='physics'||current==='math'){if(!physicsARReady){status('Préparation du modèle RA. Touchez RA à nouveau dans un instant.',5);preparePhysicsAR();return;}url=blobURL;}else if(!url){status('Préparation du modèle RA. Touchez RA à nouveau dans un instant.',5);prepareIOSAsset(current);return;}
 $('quick-look').href=url;$('quick-look').click();status('La RA s’ouvre dans Quick Look. Revenez ici pour les contrôles de cours.',7);
}
function updateCoursePage(){
 const page=coursePages[current],c=data();
 document.title=page.title+' · Easy University';
 $('course-title').textContent=page.title;$('course-crumb-title').textContent=page.title;
 $('course-level').textContent=page.level;$('course-tag').textContent=page.tag;
 $('course-teacher').hidden=!page.teacher;
 if(page.teacher){$('teacher-name').textContent=page.teacher;$('teacher-initials').textContent=page.initials;$('course-teacher').href=page.teacherUrl;}
 $('course-cover').hidden=!page.cover;$('cover-fallback').hidden=!!page.cover;
 if(page.cover){$('course-cover').src=assetUrl(page.cover);$('course-cover').alt=page.title+' — couverture du cours';}
 else{$('cover-subject').textContent=page.title;$('cover-title').textContent=c.title;$('cover-model').src=assetUrl('posters/'+current+'.jpg');}
 $('lab-course-art').src=assetUrl(page.cover||'posters/'+current+'.jpg');$('lab-course-art').alt=page.title;
 $('course-about-text').textContent=page.about;$('chapter-title').textContent=page.chapter;
 $('resource-prompt-title').textContent=page.prompt;$('resource-lesson-title').textContent=page.resource;
 $('resource-lesson-meta').textContent=page.meta;$('shortcut-title').textContent=page.shortcut;
 $('lab-context').textContent=page.title+' · '+page.chapter;
 $('course-offer').hidden=!['biology','heart'].includes(current);$('course-reserve').href=page.url;$('source-course-link').href=page.url;
 $('comment-login').href='https://easy-university.com/login?redirect='+encodeURIComponent(new URL(page.url).pathname+new URL(page.url).search);
}
function renderCourseGrid(){
 const grid=$('course-grid');if(!grid)return;
 const order=['biology','heart','physics','math'];
 const cards=order.map(key=>{
  const page=coursePages[key];
  const img=assetUrl(page.cover||'posters/'+key+'.jpg');
  const teacher=page.teacher?`<span class="course-card-teacher"><span class="avatar">${page.initials}</span>${page.teacher}</span>`:'<span></span>';
  return `<article class="course-card">
   <div class="course-card-media"><img src="${img}" alt="${page.title}" loading="lazy"><span class="course-card-tag">${page.tag}</span></div>
   <div class="course-card-body">
    <h2>${page.title}</h2>
    <p class="course-card-resource">${page.resource}</p>
    <p class="course-card-about">${page.about}</p>
    <div class="course-card-meta">${teacher}<span>${page.meta}</span></div>
    <div class="course-card-actions">
     <button class="blue-button" data-open-course="${key}">Ouvrir le cours <span aria-hidden="true">→</span></button>
     <button class="course-card-lab" data-open-lab="${key}">Labo 3D <span aria-hidden="true">↗</span></button>
    </div>
   </div>
  </article>`;
 });
 cards.splice(2,0,`<article class="course-card">
  <div class="course-card-media"><img src="${assetUrl('posters/heart.jpg')}" alt="Explorer le cœur — Vue éclatée" loading="lazy"><span class="course-card-tag">L1 · Anatomie 3D</span></div>
  <div class="course-card-body">
   <h2>Explorer le cœur · Vue éclatée</h2>
   <p class="course-card-resource">Anatomie cardiaque · 11 structures &amp; cavités</p>
   <p class="course-card-about">Sépare les parois, oreillettes, gros vaisseaux et artères coronaires en vue éclatée, affiche les cavités internes et masque chaque structure individuellement.</p>
   <div class="course-card-meta"><span></span><span>Vue éclatée · Cavités · 3D</span></div>
   <div class="course-card-actions">
    <a class="blue-button" href="./heart-anatomy.html" style="text-decoration:none">Ouvrir le laboratoire <span aria-hidden="true">↗</span></a>
   </div>
  </div>
 </article>`);
 grid.innerHTML=cards.join('');
}
async function showHomePage(pushHistory=true){
 if(arSession)await arSession.end();
 playing=false;updatePlaybackUI();
 document.body.classList.remove('viewer-focused');
 $('home-view').hidden=false;$('course-view').hidden=true;
 document.title='Cours interactifs 3D & RA · Easy University';
 if(pushHistory&&!document.body.classList.contains('embedded')){
  const url=new URL(location.href);url.searchParams.delete('course');url.searchParams.delete('view');history.pushState(null,'',url);
 }
 window.scrollTo({top:0,behavior:'instant'});
}
async function openCoursePage(key,view='overview',pushHistory=true){
 $('home-view').hidden=true;$('course-view').hidden=false;
 if(pushHistory&&!document.body.classList.contains('embedded')){
  const url=new URL(location.href);url.searchParams.set('course',key);if(view==='lab')url.searchParams.set('view','lab');else url.searchParams.delete('view');history.pushState(null,'',url);
 }
 if(loadedCourse!==key){await loadCourse(key);}else{current=key;updateCoursePage();}
 setCourseView(view,false,false);
 window.scrollTo({top:0,behavior:'instant'});
}
function setCourseView(view,scroll=false,updateURL=true){
 const isLab=view==='lab';if(!isLab){document.body.classList.remove('viewer-focused');$('expand-view').setAttribute('aria-pressed','false');$('expand-view').setAttribute('aria-label','Agrandir la vue 3D');}$('course-overview').hidden=isLab;$('lab-view').hidden=!isLab;
 for(const name of ['overview','lab']){const selected=name===view;$('tab-'+name).setAttribute('aria-selected',String(selected));$('tab-'+name).tabIndex=selected?0:-1;}
 if(isLab){$('lesson').hidden=true;app.classList.remove('lesson-open');}else playing=false;updatePlaybackUI();updateToolLabels();
 if(updateURL&&!document.body.classList.contains('embedded')){const url=new URL(location.href);if(isLab)url.searchParams.set('view','lab');else url.searchParams.delete('view');history.replaceState(null,'',url);}
 requestAnimationFrame(()=>{updateSize();if(scroll)document.querySelector('.course-head').scrollIntoView({block:'start',behavior:'instant'});});
}
function setMobileMenu(open,focus=true){
 document.body.classList.toggle('mobile-menu-open',open);$('mobile-menu').setAttribute('aria-expanded',String(open));
 $('mobile-menu').setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');$('rail-dim').hidden=!open;
 const mobile=matchMedia('(max-width:760px)').matches;
 $('sidebar').inert=mobile&&!open;$('main').inert=mobile&&open;
 if(focus&&mobile)(open?$('rail-mobile-close'):$('mobile-menu')).focus({preventScroll:true});
}
window.addEventListener('resize',()=>setMobileMenu(false,false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('mobile-menu-open'))setMobileMenu(false);});
let noticeTimer;
function pageNotice(text){clearTimeout(noticeTimer);$('page-notice').textContent=text;$('page-notice').hidden=false;noticeTimer=setTimeout(()=>$('page-notice').hidden=true,4000);}
window.addEventListener('popstate',async()=>{
 if(document.body.classList.contains('embedded'))return;
 const p=new URLSearchParams(location.search),c=p.get('course');
 if(Object.hasOwn(courses,c))await openCoursePage(c,p.get('view')==='lab'?'lab':'overview',false);
 else await showHomePage(false);
});
document.addEventListener('click',async e=>{
 const navLink=e.target.closest('#nav-courses,#crumb-home');
 if(navLink){e.preventDefault();setMobileMenu(false,false);await showHomePage();return;}
 const button=e.target.closest('button');if(!button)return;const id=button.id;
 if(button.dataset.openCourse){await openCoursePage(button.dataset.openCourse,'overview');return;}
 if(button.dataset.openLab){await openCoursePage(button.dataset.openLab,'lab');return;}
 if(button.dataset.course){$('course-dialog').close();await openCoursePage(button.dataset.course,$('lab-view').hidden?'overview':'lab');return;}
 if(button.dataset.phase!==undefined){const i=+button.dataset.phase;playing=false;updatePlaybackUI();if(current==='physics'){physics.angle=[0,90,75][i];$('angle').value=physics.angle;physics.rebuild();updateMetrics();focus();progress=0;if(isiOS())preparePhysicsAR();}else progress=data().bookmarks[i];updateModel();if(current==='math'&&isiOS())preparePhysicsAR();return;}
 if(button.classList.contains('dialog-close')){button.closest('dialog').close();return;}
 if(id==='menu'||id==='lesson-menu'||id==='course-switch'){if(arSession)await arSession.end();$('course-dialog').showModal();}
 if(id==='credits-button'||id==='viewer-sources'||id==='home-credits-button'){if(arSession)await arSession.end();$('credits-dialog').showModal();}
 if(id==='explore'||id==='preview')openViewer();
 if(id==='exit'){document.body.classList.remove('viewer-focused');if(arSession)await arSession.end();playing=false;if(document.body.classList.contains('embedded')){$('lesson').hidden=false;app.classList.add('lesson-open');}else setCourseView('overview',true);}
 if(['resource-open','resource-lesson','shortcut-open','tab-lab'].includes(id)){setCourseView('lab',true);}
 if(id==='tab-overview'){if(arSession)await arSession.end();setCourseView('overview');}
 if(id==='lab-summary-button'){playing=false;$('lesson').hidden=false;app.classList.add('lesson-open');$('explore').focus({preventScroll:true});}
 if(id==='mobile-menu')setMobileMenu(!document.body.classList.contains('mobile-menu-open'));
 if(id==='rail-dim'||id==='rail-mobile-close')setMobileMenu(false);
 if(id==='rail-toggle'){const collapsed=document.body.classList.toggle('rail-collapsed');button.setAttribute('aria-expanded',String(!collapsed));button.setAttribute('aria-label',collapsed?'Développer le menu':'Réduire le menu');}
 if(id==='share-course'){const url=new URL(location.href);url.hash='';try{await navigator.clipboard.writeText(url.href);pageNotice('Lien du cours copié.');}catch{pageNotice(url.href);}}
 if(id==='sound-toggle'){if(soundEnabled())disableHeartSounds();else{button.disabled=true;const ok=await enableHeartSounds();button.disabled=false;if(!ok)status('Le son n’a pas pu démarrer. Réessayez.',5);}updateSoundUI();}
 if(id==='expand-view'){const focused=document.body.classList.toggle('viewer-focused');button.setAttribute('aria-pressed',String(focused));button.setAttribute('aria-label',focused?'Réduire la vue 3D':'Agrandir la vue 3D');updateToolLabels();requestAnimationFrame(updateSize);}
 if(id==='panel-phases'||id==='panel-settings'){const settings=id==='panel-settings';app.classList.toggle('show-settings',settings);for(const x of ['phases','settings']){$('panel-'+x).setAttribute('aria-selected',String(x===(settings?'settings':'phases')));$('panel-'+x).tabIndex=x===(settings?'settings':'phases')?0:-1;}requestAnimationFrame(updateSize);}
 if(id==='controls-toggle')setSettingsOpen(app.classList.contains('controls-collapsed'));
 if(id==='sheet-close')setSettingsOpen(false);
 if(id==='play'&&!loading){if(current==='heart'&&soundEnabled()&&!playing){const course=current;button.disabled=true;button.setAttribute('aria-busy','true');const ok=await enableHeartSounds();button.disabled=false;button.removeAttribute('aria-busy');if(course!==current)return;if(!ok)status('Le son n’a pas pu démarrer. La lecture 3D reste disponible.',5);}if(progress>=1)progress=0;playing=!playing;updatePlaybackUI();updateModel();}
 if(id==='restart'){progress=0;playing=false;updatePlaybackUI();updateModel();}
 if(id==='speed'){playSpeed=playSpeed===1?.5:playSpeed===.5?.25:1;$('speed').textContent=playSpeed+'×';updateSoundUI();}
 if(id==='focus'||id==='refit')focus();
 if(id==='ar')enterAR();if(id==='three'&&arSession)await arSession.end();
 if(id==='labels-toggle'){labelsVisible=!labelsVisible;button.setAttribute('aria-pressed',String(labelsVisible));button.setAttribute('aria-label',labelsVisible?'Masquer les légendes':'Afficher les légendes');updateToolLabels();updateLabels();}
 if(id==='cutaway'||id==='exterior'){external=id==='exterior';content.rotation.y=external?Math.PI:0;$('cutaway').classList.toggle('active',!external);$('exterior').classList.toggle('active',external);updateModel();}
 if(id==='flow'){flow=!flow;button.classList.toggle('active',flow);updateModel();}
 if(id==='math-cut'){math.cutaway=!math.cutaway;button.classList.toggle('active',math.cutaway);button.setAttribute('aria-pressed',String(math.cutaway));math.rebuild();updateModel();if(isiOS())preparePhysicsAR();}
 if(id==='math-integrand'){math.weighted=!math.weighted;button.classList.toggle('active',math.weighted);button.textContent=math.weighted?'Exercice : f = r³':'Volume : f = 1';updateMathMetrics();}
 if(id==='math-reset'){math.a=math.b=1;math.h=2;math.fraction=.55;progress=0;playing=false;math.rebuild();refreshUI();updateModel();if(isiOS())preparePhysicsAR();}
 if(id==='charge'){physics.sign*=-1;button.textContent=physics.sign>0?'q = +e':'q = −e';physics.rebuild();updateMetrics();updateModel();if(isiOS())preparePhysicsAR();}
});
document.addEventListener('input',e=>{if(['math-a','math-b','math-h','math-r'].includes(e.target.id)&&math){math.a=+$('math-a').value;math.b=+$('math-b').value;math.h=+$('math-h').value;math.fraction=+$('math-r').value;math.rebuild();updateModel();if(isiOS())preparePhysicsAR();}if(e.target.id==='timeline'){progress=+e.target.value;playing=false;updatePlaybackUI();updateModel();}if(e.target.id==='rate'){heartRate=+e.target.value;$('rate-value').textContent=heartRate+' bpm';}if(['field','velocity','angle'].includes(e.target.id)&&physics){physics.B=+$('field').value;physics.v=+$('velocity').value;physics.angle=+$('angle').value;physics.rebuild();updateMetrics();updateModel();if(isiOS())preparePhysicsAR();}});
app.addEventListener('beforexrselect',e=>{if(e.target.closest('button,input,.controls'))e.preventDefault();});
window.easyUniversity={debug:()=>({box:new THREE.Box3().setFromObject(content).getSize(new THREE.Vector3()).toArray(),rotation:content.rotation.toArray(),visibleMeshes:(()=>{let list=[];model?.traverseVisible(o=>{if(o.isMesh)list.push({name:o.name,color:o.material?.color?.getHexString(),scale:o.getWorldScale(new THREE.Vector3()).toArray()});});return list;})()}),get state(){return {course:current,progress,playing,loading,phase:phaseIndex(),ar:!!arSession,cameraDistance:camera.position.distanceTo(controls.target),math:math?{...math.params,fraction:math.fraction,cutaway:math.cutaway,weightedMode:math.weighted,accumulated:math.params.volume*(2*progress**2-progress**4)}:null,physics:physics?{B:physics.B,v:physics.v,angle:physics.angle,sign:physics.sign,...physics.params}:null};},ready:()=>readyPromise};
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon));updateToolLabels();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!app.classList.contains('controls-collapsed'))setSettingsOpen(false);});
document.querySelector('.mobile-control-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const b=e.key==='Home'?$('panel-phases'):e.key==='End'?$('panel-settings'):document.activeElement===$('panel-phases')?$('panel-settings'):$('panel-phases');b.click();b.focus();});
document.querySelector('.course-view-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const view=e.key==='Home'?'overview':e.key==='End'?'lab':$('tab-overview').getAttribute('aria-selected')==='true'?'lab':'overview';setCourseView(view);$('tab-'+view).focus();});
app.classList.add('controls-collapsed');$('controls-toggle').setAttribute('aria-expanded','false');$('control-details').hidden=true;
$('labels-toggle').setAttribute('aria-pressed',String(labelsVisible));
renderCourseGrid();
setMobileMenu(false,false);
if(startOnHome){$('home-view').hidden=false;$('course-view').hidden=true;document.title='Cours interactifs 3D & RA · Easy University';}
else{$('home-view').hidden=true;$('course-view').hidden=false;setCourseView(document.body.classList.contains('embedded')||pageParams.get('view')==='lab'?'lab':'overview',false,false);}
init();


if(import.meta.env.DEV&&pageParams.get("ar-preview")==="1")document.body.classList.add("ar-active");
