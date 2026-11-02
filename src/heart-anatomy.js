import './heart-anatomy.css';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id),stage=$('stage');
const renderer=new THREE.WebGLRenderer({canvas:$('heart'),antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.01,100);camera.position.set(0,.2,8.8);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=4;controls.maxDistance=18;scene.add(new THREE.HemisphereLight(0xbadfff,0x253647,2));const key=new THREE.DirectionalLight(0xffe0cf,3);key.position.set(-3,5,4);scene.add(key);const rim=new THREE.DirectionalLight(0x6cbfff,3);rim.position.set(3,1,-3);scene.add(rim);const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;pmrem.dispose();
const parts={
 'right-atrium':{name:'Paroi de l’oreillette droite',move:[-.7,.35,0],color:0xb66978},
 'left-atrium':{name:'Paroi de l’oreillette gauche',move:[.7,.35,-.1],color:0xc57879},
 'ventricular-wall':{name:'Paroi ventriculaire',move:[0,-.55,0],color:0xaa454b},
 'right-ventricle':{name:'Cavité ventriculaire droite',move:[-.55,-.1,.45],color:0x638cc6,cavity:true},
 'left-ventricle':{name:'Cavité ventriculaire gauche',move:[.55,-.1,.45],color:0xdb977f,cavity:true},
 'ascending-aorta':{name:'Aorte ascendante',move:[.3,.55,.05],color:0xd34e43},
 'aortic-arch':{name:'Crosse aortique',move:[.35,.85,0],color:0xd95e4d},
 'pulmonary-trunk':{name:'Tronc pulmonaire',move:[-.35,.8,0],color:0x596ec1},
 'superior-vena-cava':{name:'Veine cave supérieure',move:[-.8,.65,-.1],color:0x617fc9},
 'left-coronary':{name:'Artère coronaire gauche',move:[.6,0,.3],color:0xec9f67},
 'right-coronary':{name:'Artère coronaire droite',move:[-.6,0,.3],color:0xf0a76c}
};
let objects=[],target=0,amount=0,showCavities=false,scale=1;
new GLTFLoader().load('/models/heart-parts.glb',gltf=>{const model=gltf.scene;model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());scale=3.65/Math.max(size.x,size.y,size.z);model.position.sub(center);const mount=new THREE.Group();mount.scale.setScalar(scale);mount.add(model);scene.add(mount);
model.traverse(o=>{if(!o.isMesh||!parts[o.name])return;const info=parts[o.name];o.material=new THREE.MeshStandardMaterial({color:info.color,roughness:.43,metalness:.03,side:THREE.DoubleSide});o.frustumCulled=false;o.visible=!info.cavity;objects.push({mesh:o,info,base:o.position.clone(),shown:true});const b=document.createElement('button');b.textContent=info.name;b.setAttribute('aria-pressed','true');b.title='Afficher ou masquer';if(info.cavity)b.hidden=true;b.onclick=()=>{const p=objects.find(x=>x.mesh===o);p.shown=!p.shown;b.setAttribute('aria-pressed',String(p.shown))};$('parts').append(b);info.button=b});$('status').hidden=true;updateUI()},undefined,e=>{$('status').textContent='Le modèle n’a pas pu être chargé. Réessayez.';console.error(e)});
function updateUI(){let n=Math.round(target*100);$('separation').value=n;$('amount').textContent=n+' %';$('state').textContent=n?'Structures séparées':'Cœur assemblé';$('toggle').textContent=n?'Réassembler':'Séparer'}
$('separation').oninput=e=>{target=+e.target.value/100;updateUI()};$('toggle').onclick=()=>{target=target>.05?0:1;updateUI()};$('reset').onclick=()=>{target=0;showCavities=false;$('cavities').setAttribute('aria-pressed','false');objects.forEach(x=>{x.shown=true;x.info.button.setAttribute('aria-pressed','true');if(x.info.cavity)x.info.button.hidden=true});updateUI()};$('cavities').onclick=()=>{showCavities=!showCavities;$('cavities').setAttribute('aria-pressed',String(showCavities));objects.forEach(x=>{if(x.info.cavity)x.info.button.hidden=!showCavities})};$('recenter').onclick=()=>controls.reset();$('fullscreen').onclick=async()=>{const el=document.querySelector('.viewer');try{if(document.fullscreenElement)await document.exitFullscreen();else await el.requestFullscreen()}catch{document.body.classList.toggle('expanded')}};
function resize(){const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.zoom=Math.min(1,camera.aspect/1.05);camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(stage);resize();let last=0;renderer.setAnimationLoop(time=>{let dt=last?Math.min(.1,(time-last)/1000):0;last=time;amount=THREE.MathUtils.damp(amount,target,7,dt);camera.zoom=Math.min(1,camera.aspect/1.05)/(1+.34*amount);camera.updateProjectionMatrix();objects.forEach(p=>{p.mesh.visible=p.shown&&(!p.info.cavity||showCavities)&&!(showCavities&&p.mesh.name==='ventricular-wall');p.mesh.position.copy(p.base).addScaledVector(new THREE.Vector3(...p.info.move),amount/scale)});controls.update();renderer.render(scene,camera)});
