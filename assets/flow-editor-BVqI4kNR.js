import{c as m,D as w}from"./main-BpFu5WAV.js";import"./RoomEnvironment-B0GSbGpQ.js";const b={filling:.2,ejection:.72,relaxation:.94};function S({getFlow:l,setPhaseProgress:c,refreshFlow:p}){const f=document.createElement("style");f.textContent=`
    .flow-ed{position:fixed;top:14px;right:14px;z-index:90;width:min(330px,calc(100vw - 28px));background:#0d1b2ef2;color:#e7eefc;border:1px solid #3c5a82;border-radius:16px;padding:12px 14px;font:12px/1.4 "Fira Sans","Segoe UI",sans-serif;box-shadow:0 16px 40px #0009;backdrop-filter:blur(10px)}
    .flow-ed-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
    .flow-ed-head strong{font-size:13px;color:#fff;letter-spacing:.01em}
    .flow-ed-head button{background:#1c314e;color:#cfe0ff;border:1px solid #3c5a82;border-radius:8px;padding:4px 9px;font:600 11px/1 inherit;cursor:pointer}
    .flow-ed-seg{display:grid;grid-auto-flow:column;gap:5px;margin-bottom:8px}
    .flow-ed-seg button{background:#152842;color:#b8cbe8;border:1px solid #2e496d;border-radius:8px;padding:6px 4px;font:600 11px/1 inherit;cursor:pointer}
    .flow-ed-seg button.on{background:#1f3fe0;border-color:#6889ff;color:#fff}
    .flow-ed-pts{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px}
    .flow-ed-pts button{background:#152842;color:#cbd9f0;border:1px solid #2e496d;border-radius:7px;padding:5px 8px;font:600 11px/1 inherit;cursor:pointer}
    .flow-ed-pts button.on{background:#facc15;border-color:#fde047;color:#0b0f2e}
    .flow-ed-axes{display:grid;gap:7px;margin-bottom:10px}
    .flow-ed-axis{display:grid;grid-template-columns:18px 1fr 48px;align-items:center;gap:8px}
    .flow-ed-axis label{font-weight:700;color:#93c5fd}
    .flow-ed-axis input{width:100%;accent-color:#38d9ff;margin:0}
    .flow-ed-axis output{text-align:right;font-variant-numeric:tabular-nums;color:#fff;font-weight:600}
    .flow-ed-actions{display:flex;gap:7px}
    .flow-ed-actions button{flex:1;min-height:34px;border-radius:9px;border:1px solid #3c5a82;background:#1c314e;color:#e7eefc;font:700 12px/1 inherit;cursor:pointer}
    .flow-ed-actions button.primary{background:#1f3fe0;border-color:#6889ff;color:#fff}
    .flow-ed-note{margin:8px 0 0;font-size:11px;color:#9db4d4;min-height:15px}
    .flow-ed.min .flow-ed-body{display:none}
  `,document.head.appendChild(f);const o=document.createElement("aside");o.className="flow-ed",o.setAttribute("aria-label","Éditeur de courbe de flux"),o.innerHTML=`
    <div class="flow-ed-head">
      <strong>Éditeur de flux 3D</strong>
      <button type="button" data-act="min">Réduire</button>
    </div>
    <div class="flow-ed-body">
      <div class="flow-ed-seg" data-group="phase">
        <button type="button" data-val="filling" class="on">Remplissage</button>
        <button type="button" data-val="ejection">Éjection</button>
        <button type="button" data-val="relaxation">Relaxation</button>
      </div>
      <div class="flow-ed-seg" data-group="side">
        <button type="button" data-val="right" class="on">Cœur droit (Bleu)</button>
        <button type="button" data-val="left">Cœur gauche (Rouge)</button>
      </div>
      <div class="flow-ed-pts" id="fe-pts"></div>
      <div class="flow-ed-axes">
        <div class="flow-ed-axis"><label for="fe-x">X</label><input id="fe-x" type="range" min="-0.9" max="0.9" step="0.01"><output id="fe-xv"></output></div>
        <div class="flow-ed-axis"><label for="fe-y">Y</label><input id="fe-y" type="range" min="-0.9" max="0.9" step="0.01"><output id="fe-yv"></output></div>
        <div class="flow-ed-axis"><label for="fe-z">Z</label><input id="fe-z" type="range" min="-0.9" max="0.9" step="0.01"><output id="fe-zv"></output></div>
      </div>
      <div class="flow-ed-actions">
        <button type="button" class="primary" data-act="copy">Copier JSON</button>
        <button type="button" data-act="reset">Réinitialiser</button>
      </div>
      <p class="flow-ed-note" id="fe-note">Point jaune = point sélectionné. Tourne le cœur librement.</p>
    </div>
  `,document.body.appendChild(o);const e={phaseKey:"filling",side:"right",index:0},g=o.querySelector("#fe-pts"),u=o.querySelector("#fe-note"),x=[[o.querySelector("#fe-x"),o.querySelector("#fe-xv"),0],[o.querySelector("#fe-y"),o.querySelector("#fe-yv"),1],[o.querySelector("#fe-z"),o.querySelector("#fe-zv"),2]];function r(){const d=l();if(!d)return;d.editorState={...e};const t=d.config[e.side][e.phaseKey];e.index>=t.length&&(e.index=0),g.innerHTML=t.map((a,i)=>`<button type="button" data-pt="${i}" class="${i===e.index?"on":""}">${i+1}. ${a.label}</button>`).join("");const n=t[e.index];x.forEach(([a,i,y])=>{const s=n.offset[y];a.value=s,i.textContent=(s>=0?"+":"")+s.toFixed(2)}),p()}return o.addEventListener("click",async d=>{const t=d.target.closest("button");if(t){if(t.dataset.act==="min"){const n=o.classList.toggle("min");t.textContent=n?"Ouvrir":"Réduire";return}if(t.dataset.val){const n=t.parentElement.dataset.group;t.parentElement.querySelectorAll("button").forEach(a=>a.classList.remove("on")),t.classList.add("on"),n==="phase"?(e.phaseKey=t.dataset.val,e.index=0,c(b[e.phaseKey])):(e.side=t.dataset.val,e.index=0),r();return}if(t.dataset.pt!==void 0){e.index=+t.dataset.pt,r();return}if(t.dataset.act==="reset"){const n=l();if(!n)return;n.config=m(w),u.textContent="Courbes réinitialisées.",r();return}if(t.dataset.act==="copy"){const n=l();if(!n)return;const a=JSON.stringify(n.config,null,2);try{await navigator.clipboard.writeText(a),u.textContent="JSON copié ! Colle-le dans le chat."}catch{window.prompt("Copie ce JSON et colle-le dans le chat :",a)}}}}),x.forEach(([d,t,n])=>{d.addEventListener("input",()=>{const a=l();if(!a)return;const i=+d.value;a.config[e.side][e.phaseKey][e.index].offset[n]=i,t.textContent=(i>=0?"+":"")+i.toFixed(2),p()})}),c(b[e.phaseKey]),r(),{sync:r}}export{S as mountFlowEditor};
