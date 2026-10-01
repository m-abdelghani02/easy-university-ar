import * as THREE from 'three';

const asColor=value=>new THREE.Color().setRGB(value?.[0]??0,value?.[1]??0,value?.[2]??0,THREE.LinearSRGBColorSpace);

export async function applyUnityCellMaterials(gltf){
 const definitions=gltf.parser?.json?.materials??[];
 await Promise.all(definitions.map(async(def,index)=>{
  const info=def.extras?.easyUniversity;if(!info)return;
  const material=await gltf.parser.getDependency('material',index);if(!material)return;
  const loadTexture=async textureIndex=>{
   if(textureIndex===undefined||textureIndex===null)return null;
   const texture=await gltf.parser.getDependency('texture',textureIndex);if(!texture)return null;
   texture.colorSpace=THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;texture.needsUpdate=true;return texture;
  };
  const detail=await loadTexture(info.detailTexture),normalMap=await loadTexture(info.normalTexture);
  material.name=def.name||material.name;material.metalness=0;material.roughness=THREE.MathUtils.clamp(1-(info.smoothness??.45),.12,1);
  material.transparent=def.alphaMode==='BLEND';material.depthWrite=!material.transparent;material.side=THREE.FrontSide;
  const shaderName=info.shader||'';
  const membrane=shaderName.endsWith('/Membrane'),cytoplasm=shaderName.endsWith('/Cytoplasm'),filament=shaderName.endsWith('/Filaments');
  if(cytoplasm){material.side=THREE.BackSide;material.depthWrite=false;material.transparent=true;}
  if(membrane||cytoplasm)material.defines={...(material.defines||{}),USE_UV:''};
  if(detail||normalMap||membrane||cytoplasm){
   if(normalMap){material.normalMap=normalMap;material.normalScale.set(info.normalStrength??.38,info.normalStrength??.38);}
   material.onBeforeCompile=shader=>{
    shader.uniforms.euDetailMap={value:detail};shader.uniforms.euDetailScale={value:info.detailScale??1};shader.uniforms.euBumpStrength={value:info.bumpStrength??0};shader.uniforms.euOpacity={value:info.opacity??1};shader.uniforms.euRimStrength={value:info.rimStrength??0};shader.uniforms.euNormalStrength={value:info.normalStrength??0};shader.uniforms.euRimColor={value:asColor(info.rimColor)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vEUObjectPosition; varying vec3 vEUObjectNormal;');
    shader.vertexShader=shader.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\nvEUObjectPosition = transformed;\nvEUObjectNormal = objectNormal;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D euDetailMap; uniform float euDetailScale; uniform float euBumpStrength; uniform float euOpacity; uniform float euRimStrength; uniform float euNormalStrength; uniform vec3 euRimColor;
varying vec3 vEUObjectPosition; varying vec3 vEUObjectNormal;
float euMicrostructure(vec3 p,vec3 n){ vec3 w=pow(abs(normalize(n)),vec3(4.0)); w/=max(w.x+w.y+w.z,0.001); return texture2D(euDetailMap,p.yz*euDetailScale).r*w.x + texture2D(euDetailMap,p.xz*euDetailScale).r*w.y + texture2D(euDetailMap,p.xy*euDetailScale).r*w.z; }`);
    if(membrane||cytoplasm){
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float euNoise=texture2D(euDetailMap,vUv*vec2(euDetailScale,euDetailScale*0.6)).r;
float euRim=pow(clamp(1.0-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.0,1.0),${cytoplasm?'3.0':'3.6'});
diffuseColor.rgb *= ${cytoplasm?'(0.82+euNoise*0.28)':'(0.8+euNoise*0.35)'};
${cytoplasm?'diffuseColor.a=clamp(euOpacity+euRim*0.12,0.0,1.0);':'diffuseColor.a=clamp(euOpacity+euRim*0.61,0.0,1.0);'}`);
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight += euRimColor * euRim * euRimStrength * ${cytoplasm?'0.16':'0.45'};
#include <opaque_fragment>`);
    }else{
     shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float euDetail=euMicrostructure(vEUObjectPosition,vEUObjectNormal);
diffuseColor.rgb *= mix(0.72,1.14,euDetail);`);
     shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec3 euR1=cross(dFdy(vViewPosition),normal),euR2=cross(normal,dFdx(vViewPosition));float euDet=dot(dFdx(vViewPosition),euR1);
vec3 euGradient=(dFdx(euDetail)*euR1+dFdy(euDetail)*euR2)*sign(euDet)/max(abs(euDet),0.00001);
euGradient*=min(1.0,8.0/max(length(euGradient),0.001));normal=normalize(normal-euGradient*euBumpStrength);`);
    }
    if(filament)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=0.96;\noutgoingLight*=max(0.2,1.0-abs(dot(normalize(normal),normalize(vViewPosition)))*0.52);\n#include <opaque_fragment>');
   };
   material.customProgramCacheKey=()=>`eu-cell-${shaderName}-${detail?.uuid??'none'}-${normalMap?.uuid??'none'}`;
   material.needsUpdate=true;
  }
  if(filament){material.transparent=true;material.depthWrite=false;material.emissive=material.color.clone().multiplyScalar(.3);material.emissiveIntensity=info.intensity??1;}
  if(membrane){material.transparent=true;material.depthWrite=false;material.blending=THREE.CustomBlending;material.blendSrc=THREE.OneFactor;material.blendDst=THREE.OneMinusSrcAlphaFactor;material.blendEquation=THREE.AddEquation;material.toneMapped=false;material.premultipliedAlpha=true;}
 }));
}

