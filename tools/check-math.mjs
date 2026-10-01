import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from '@playwright/test';
import {mathValues} from '../src/math.js';
const eps=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
// Numerically integrate independent midpoint shells across parameter range.
for(const [a,b,h] of [[1,1,2],[.5,2,3],[2,.5,1],[.5,.5,3]]){
 const p=mathValues(a,b,h);let volume=0,weighted=0,n=20000,dr=p.R/n;
 for(let i=0;i<n;i++){const r=(i+.5)*dr,shell=2*Math.PI*r*(h-(a+b)*r*r)*dr;volume+=shell;weighted+=shell*r**3;}
 eps(volume,p.volume,1e-6);eps(weighted,p.weighted,1e-6);
 eps(mathValues(a,b,h,1).lower,mathValues(a,b,h,1).upper);
}
eps(mathValues().volume,Math.PI);eps(mathValues().weighted,8*Math.PI/35);
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
await page.goto(process.env.TEST_URL||'http://127.0.0.1:5173');await page.waitForFunction(()=>window.easyUniversity&&!window.easyUniversity.state.loading,{timeout:60000});
await page.locator('[data-course="math"]').first().click();await page.waitForFunction(()=>!window.easyUniversity.state.loading);await page.locator('#explore').click();await page.waitForTimeout(250);
const initial=await page.evaluate(()=>window.easyUniversity.state);assert.equal(initial.course,'math');assert.equal(initial.progress,0);eps(initial.math.volume,Math.PI);
await page.screenshot({path:'tools/math-web.png'});if(!process.env.TEST_URL)await page.locator('#scene').screenshot({path:'public/posters/math.jpg'});
const camera=initial.cameraDistance;await page.locator('#math-h').fill('3');let p=await page.evaluate(()=>window.easyUniversity.state);eps(p.math.volume/initial.math.volume,2.25);eps(p.cameraDistance,camera);
await page.locator('#math-a').fill('2');p=await page.evaluate(()=>window.easyUniversity.state);eps(p.math.R,1);eps(p.math.volume,1.5*Math.PI);
await page.locator('#math-r').fill('1');p=await page.evaluate(()=>window.easyUniversity.state);eps(p.math.lower,p.math.upper);
await page.locator('#math-r').fill('0');p=await page.evaluate(()=>window.easyUniversity.state);eps(p.math.lower,0);eps(p.math.upper,3);
await page.locator('#math-reset').click();await page.locator('#math-integrand').click();assert.ok((await page.locator('#math-volume').innerText()).includes('0.72'));await page.locator('#math-cut').click();assert.equal((await page.evaluate(()=>window.easyUniversity.state)).math.cutaway,false);
await page.locator('#play').click();await page.waitForTimeout(450);assert.ok((await page.evaluate(()=>window.easyUniversity.state)).progress>0);await page.locator('#play').click();await page.locator('[data-phase="3"]').click();p=await page.evaluate(()=>window.easyUniversity.state);assert.equal(p.progress,1);eps(p.math.accumulated,p.math.volume);
await page.locator('#math-reset').click();await page.locator('[data-phase="2"]').click();await page.screenshot({path:'tools/math-sweep-web.png'});
await page.locator('#exit').click();assert.ok(await page.locator('#lesson').isVisible());
await page.locator('[data-course="physics"]').first().click();await page.waitForFunction(()=>!window.easyUniversity.state.loading);assert.ok((await page.evaluate(()=>window.easyUniversity.state)).physics);
await page.locator('[data-course="math"]').first().click();await page.waitForFunction(()=>!window.easyUniversity.state.loading);assert.equal((await page.evaluate(()=>window.easyUniversity.state)).progress,0);
// Test the iPhone handoff independently (native Quick Look itself needs an iPhone).
const ios=await browser.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});ios.on('pageerror',e=>errors.push(e.message));
await ios.addInitScript(()=>{window.arLinks=[];document.addEventListener('click',e=>{const a=e.target.closest('a[rel="ar"]');if(a){e.preventDefault();window.arLinks.push(a.href);}},true);});
await ios.goto(process.env.TEST_URL||'http://127.0.0.1:5173');await ios.waitForFunction(()=>window.easyUniversity&&!window.easyUniversity.state.loading,{timeout:60000});await ios.locator('[data-course="math"]').first().click();await ios.waitForFunction(()=>!window.easyUniversity.state.loading);await ios.locator('#explore').click();await ios.waitForFunction(()=>!document.getElementById('ar').disabled);await ios.locator('#ar').click();const first=await ios.evaluate(()=>window.arLinks.at(-1));assert.ok(first.startsWith('blob:'));
const asset=await ios.evaluate(async()=>{const r=await fetch(window.arLinks.at(-1)),b=await r.arrayBuffer();return {mime:r.headers.get('content-type'),bytes:b.byteLength,header:Array.from(new Uint8Array(b).slice(0,4))};});assert.equal(asset.mime,'model/vnd.usdz+zip');assert.deepEqual(asset.header,[80,75,3,4]);assert.ok(asset.bytes>10000);
await ios.locator('#math-h').fill('3');await ios.waitForFunction(()=>!document.getElementById('ar').disabled);await ios.locator('#ar').click();assert.notEqual(first,await ios.evaluate(()=>window.arLinks.at(-1)));
assert.deepEqual(errors,[]);console.log(JSON.stringify({initial,formulas:'passed numerical integration',controls:'passed',iosSnapshot:asset,errors},null,2));await browser.close();
