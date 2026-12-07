import { DEFAULT_FLOW_CONFIG, cloneFlowConfig } from './heart-flow.js';

const PHASE_BOOKMARKS = {
  filling: 0.2,
  ejection: 0.72,
  relaxation: 0.94
};

export function mountFlowEditor({ getFlow, setPhaseProgress, refreshFlow }) {
  const style = document.createElement('style');
  style.textContent = `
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
  `;
  document.head.appendChild(style);

  const panel = document.createElement('aside');
  panel.className = 'flow-ed';
  panel.setAttribute('aria-label', 'Éditeur de courbe de flux');
  panel.innerHTML = `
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
  `;
  document.body.appendChild(panel);

  const state = { phaseKey: 'filling', side: 'right', index: 0 };
  const ptsEl = panel.querySelector('#fe-pts');
  const noteEl = panel.querySelector('#fe-note');
  const sliders = [
    [panel.querySelector('#fe-x'), panel.querySelector('#fe-xv'), 0],
    [panel.querySelector('#fe-y'), panel.querySelector('#fe-yv'), 1],
    [panel.querySelector('#fe-z'), panel.querySelector('#fe-zv'), 2]
  ];

  function sync() {
    const flow = getFlow();
    if (!flow) return;
    flow.editorState = { ...state };
    const list = flow.config[state.side][state.phaseKey];
    if (state.index >= list.length) state.index = 0;

    ptsEl.innerHTML = list
      .map((p, i) => `<button type="button" data-pt="${i}" class="${i === state.index ? 'on' : ''}">${i + 1}. ${p.label}</button>`)
      .join('');

    const cur = list[state.index];
    sliders.forEach(([input, out, axis]) => {
      const val = cur.offset[axis];
      input.value = val;
      out.textContent = (val >= 0 ? '+' : '') + val.toFixed(2);
    });
    refreshFlow();
  }

  panel.addEventListener('click', async e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.act === 'min') {
      const min = panel.classList.toggle('min');
      btn.textContent = min ? 'Ouvrir' : 'Réduire';
      return;
    }
    if (btn.dataset.val) {
      const group = btn.parentElement.dataset.group;
      btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      if (group === 'phase') {
        state.phaseKey = btn.dataset.val;
        state.index = 0;
        setPhaseProgress(PHASE_BOOKMARKS[state.phaseKey]);
      } else {
        state.side = btn.dataset.val;
        state.index = 0;
      }
      sync();
      return;
    }
    if (btn.dataset.pt !== undefined) {
      state.index = +btn.dataset.pt;
      sync();
      return;
    }
    if (btn.dataset.act === 'reset') {
      const flow = getFlow();
      if (!flow) return;
      flow.config = cloneFlowConfig(DEFAULT_FLOW_CONFIG);
      noteEl.textContent = 'Courbes réinitialisées.';
      sync();
      return;
    }
    if (btn.dataset.act === 'copy') {
      const flow = getFlow();
      if (!flow) return;
      const json = JSON.stringify(flow.config, null, 2);
      try {
        await navigator.clipboard.writeText(json);
        noteEl.textContent = 'JSON copié ! Colle-le dans le chat.';
      } catch {
        window.prompt('Copie ce JSON et colle-le dans le chat :', json);
      }
    }
  });

  sliders.forEach(([input, out, axis]) => {
    input.addEventListener('input', () => {
      const flow = getFlow();
      if (!flow) return;
      const val = +input.value;
      flow.config[state.side][state.phaseKey][state.index].offset[axis] = val;
      out.textContent = (val >= 0 ? '+' : '') + val.toFixed(2);
      refreshFlow();
    });
  });

  setPhaseProgress(PHASE_BOOKMARKS[state.phaseKey]);
  sync();
  return { sync };
}
