import { DEFAULT_HUD_LAYOUT, persistSaveData } from './storage.js';

const HUD_WIDGET_DEFS = [
  { key: 'joystick', label: 'JOYSTICK',      w: 112, h: 112, round: true },
  { key: 'fire',     label: 'ATIRAR',        w: 78,  h: 78,  round: true },
  { key: 'alt',      label: 'MIRA',          w: 58,  h: 58,  round: true },
  { key: 'jump',     label: 'PULAR',         w: 54,  h: 54,  round: true },
  { key: 'crouch',    label: 'AGACHAR',       w: 54,  h: 54,  round: true },
  { key: 'sprint',    label: 'CORRER',        w: 54,  h: 54,  round: true },
  { key: 'leanLeft',  label: 'INCLINAR ESQ',  w: 50,  h: 50,  round: true },
  { key: 'leanRight', label: 'INCLINAR DIR',  w: 50,  h: 50,  round: true },
  { key: 'reload',    label: 'RECARREGAR',    w: 54,  h: 54,  round: true },
  { key: 'swap',      label: 'TROCAR',        w: 50,  h: 50,  round: true },
  { key: 'nade',      label: 'GRANADA',       w: 50,  h: 50,  round: true },
  { key: 'drop',      label: 'DROPAR',        w: 48,  h: 48,  round: true },
  { key: 'interact',  label: 'C4 / USAR',     w: 58,  h: 58,  round: true },
  { key: 'radar',     label: 'RADAR',         w: 110, h: 110, round: true },
  { key: 'score',     label: 'PLACAR',        w: 160, h: 46,  round: false },
];

export class HudEditorController {
  constructor(save, onApplyLayout, onClose) {
    this.save = save;
    this.onApplyLayout = onApplyLayout;
    this.onClose = onClose;

    this.overlay = document.getElementById('hud-editor-overlay');
    this.canvasArea = document.getElementById('hud-editor-stage');
    this.selectedLabel = document.getElementById('hud-ed-selected-name');
    this.scaleSlider = document.getElementById('hud-ed-scale');
    this.scaleVal = document.getElementById('hud-ed-scale-val');
    this.opacitySlider = document.getElementById('hud-ed-opacity');
    this.opacityVal = document.getElementById('hud-ed-opacity-val');

    this.draft = {};
    this.selectedKey = 'fire';
    this.nodes = new Map();
    this._drag = null;

    this._bindControls();
  }

  _bindControls() {
    this.scaleSlider?.addEventListener('input', () => {
      const val = Number(this.scaleSlider.value) / 100;
      if (this.draft[this.selectedKey]) {
        this.draft[this.selectedKey].scale = val;
        this.scaleVal.textContent = `${Math.round(val * 100)}%`;
        this._refreshNode(this.selectedKey);
      }
    });

    this.opacitySlider?.addEventListener('input', () => {
      const val = Number(this.opacitySlider.value) / 100;
      if (this.draft[this.selectedKey]) {
        this.draft[this.selectedKey].opacity = val;
        this.opacityVal.textContent = `${Math.round(val * 100)}%`;
        this._refreshNode(this.selectedKey);
      }
    });

    document.getElementById('btn-hud-ed-reset')?.addEventListener('click', () => {
      this.draft = structuredClone(DEFAULT_HUD_LAYOUT);
      this._renderNodes();
      this._selectWidget(this.selectedKey);
    });

    document.getElementById('btn-hud-ed-save')?.addEventListener('click', () => {
      this.save.hudLayout = structuredClone(this.draft);
      persistSaveData(this.save);
      this.onApplyLayout(this.save.hudLayout);
      this.close();
    });

    document.getElementById('btn-hud-ed-cancel')?.addEventListener('click', () => {
      this.close();
    });

    window.addEventListener('pointermove', (e) => {
      if (!this._drag) return;
      const rect = this.canvasArea.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const xPct = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
      this.draft[this._drag.key].xPct = Math.round(xPct * 10) / 10;
      this.draft[this._drag.key].yPct = Math.round(yPct * 10) / 10;
      this._refreshNode(this._drag.key);
    });

    window.addEventListener('pointerup', () => {
      this._drag = null;
    });
  }

  open(save) {
    this.save = save;
    this.draft = structuredClone(save.hudLayout || DEFAULT_HUD_LAYOUT);
    this.overlay.classList.remove('hidden');
    this._renderNodes();
    this._selectWidget(this.selectedKey);
  }

  close() {
    this._drag = null;
    this.overlay.classList.add('hidden');
    if (this.onClose) this.onClose();
  }

  _renderNodes() {
    if (!this.canvasArea) return;
    this.canvasArea.innerHTML = '';
    this.nodes.clear();

    for (const def of HUD_WIDGET_DEFS) {
      const node = document.createElement('div');
      node.className = `hud-ed-widget ${def.round ? 'is-round' : 'is-pill'}`;
      node.style.width = `${def.w}px`;
      node.style.height = `${def.h}px`;
      node.textContent = def.label;
      node.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this._selectWidget(def.key);
        this._drag = { key: def.key };
      });
      this.canvasArea.appendChild(node);
      this.nodes.set(def.key, node);
      this._refreshNode(def.key);
    }
  }

  _refreshNode(key) {
    const node = this.nodes.get(key);
    const cfg = this.draft[key];
    if (!node || !cfg) return;
    node.style.left = `${cfg.xPct}%`;
    node.style.top = `${cfg.yPct}%`;
    node.style.transform = `translate(-50%, -50%) scale(${cfg.scale})`;
    node.style.opacity = String(cfg.opacity);
    node.classList.toggle('selected', key === this.selectedKey);
  }

  _selectWidget(key) {
    this.selectedKey = key;
    const def = HUD_WIDGET_DEFS.find((d) => d.key === key);
    const cfg = this.draft[key];
    if (this.selectedLabel && def) {
      this.selectedLabel.textContent = def.label;
    }
    if (cfg && this.scaleSlider && this.opacitySlider) {
      this.scaleSlider.value = String(Math.round(cfg.scale * 100));
      this.scaleVal.textContent = `${Math.round(cfg.scale * 100)}%`;
      this.opacitySlider.value = String(Math.round(cfg.opacity * 100));
      this.opacityVal.textContent = `${Math.round(cfg.opacity * 100)}%`;
    }
    for (const k of this.nodes.keys()) {
      this._refreshNode(k);
    }
  }
}
