import './styles/main.css';
import { computeClusterGeometry, getBagDimensions, MIX_PRESETS } from './geometry/domeMath.js';
import { PRESETS, createDome } from './presets/clusters.js';
import { DomeScene3D } from './viewer/scene3d.js';
import {
  generatePreviewSectionSVG,
  downloadSectionSVG,
  downloadSectionPNG,
} from './export/sectionDrawing.js';
import {
  generateReportHTML,
  downloadMarkdownReport,
  printReportHTML,
} from './export/designReport.js';
import {
  getT,
  getDomeDisplayName,
  formatStructuralNote,
  formatWireStrandLabel,
} from './i18n.js';

/**
 * Resolve initial language from localStorage (default 'zh').
 */
function getInitialLang() {
  try {
    const saved = localStorage.getItem('superadobe_lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore storage errors
  }
  return 'zh';
}

const state = {
  lang: getInitialLang(),
  mode: 'single',
  activePreset: 'single',
  bagWidthCm: 50,
  mixPreset: 'cement_sandy',
  stabilizerPct: 10,
  plasterPreset: 'lime',
  domes: PRESETS.single.domes(),
  selectedDomeId: 'main',
  display: {
    showCourses: true,
    showWoodFrames: true,
    woodFrameMode: 'frame',
    showWire: false,
    showPlaster: false,
    showCompass: false,
    sectionCut: false,
    visibleCourseLimit: null,
  },
  cameraView: '3d',
};

let clusterData = null;
let buildTimer = null;

const canvasContainer = document.getElementById('canvas-3d');
const scene3D = new DomeScene3D(canvasContainer, {
  onSelectDome: (domeId) => {
    if (state.domes.some((d) => d.id === domeId)) {
      state.selectedDomeId = domeId;
      syncControlsFromSelectedDome();
      renderAll();
    }
  },
});

function getSelectedDome() {
  return state.domes.find((d) => d.id === state.selectedDomeId) || state.domes[0];
}

/**
 * Apply static translations to all [data-i18n] DOM nodes and language switcher state.
 */
function applyLanguageUI() {
  const t = getT(state.lang);
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
  document.title = t.pageTitle;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (typeof t[key] === 'string') {
      el.textContent = t[key];
    }
  });

  document.getElementById('btn-play-build').title = t.titlePlayBuild;
  document.getElementById('btn-close-report').setAttribute('aria-label', t.btnClose);

  document.querySelectorAll('#lang-switch .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === state.lang);
  });
}

function setLanguage(lang) {
  if (lang !== 'zh' && lang !== 'en') return;
  state.lang = lang;
  try {
    localStorage.setItem('superadobe_lang', lang);
  } catch {
    // ignore storage errors
  }
  applyLanguageUI();
  syncControlsFromSelectedDome();
  renderAll();
  // Refresh open report modal live if visible
  const modal = document.getElementById('report-modal');
  if (!modal.classList.contains('hidden') && clusterData) {
    document.getElementById('report-modal-body').innerHTML = generateReportHTML(
      clusterData,
      state,
      state.lang
    );
  }
}

function renderAll({ refitCamera = false } = {}) {
  const t = getT(state.lang);
  clusterData = computeClusterGeometry(state);

  const maxC = Math.max(1, clusterData.metrics.maxAboveCourses);
  const limitSlider = document.getElementById('ctrl-course-limit');
  limitSlider.max = String(maxC);
  if (state.display.visibleCourseLimit === null || state.display.visibleCourseLimit > maxC) {
    limitSlider.value = String(maxC);
    document.getElementById('val-course-limit').textContent = t.stepperAll;
  } else {
    limitSlider.value = String(state.display.visibleCourseLimit);
    document.getElementById('val-course-limit').textContent = t.stepperOf(
      state.display.visibleCourseLimit,
      maxC
    );
  }

  scene3D.update(clusterData, {
    selectedDomeId: state.selectedDomeId,
    ...state.display,
  });

  if (refitCamera) {
    scene3D.setCameraPreset(state.cameraView, clusterData);
  }

  renderDomeList();
  updateCompassHUD();

  // Right Panel Minimal Core Metrics
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const stabShort = mix.preset.stabilizerType === 'lime' ? t.stabShortLime : t.stabShortCement;

  document.getElementById('m-height').innerHTML = `${m.maxHeight.toFixed(2)} <span>m</span>`;
  document.getElementById('m-area').innerHTML = `${m.interiorArea.toFixed(1)} <span>m²</span>`;
  document.getElementById('m-courses').innerHTML = `${m.maxAboveCourses} <span>${t.mCoursesUnit}</span>`;
  document.getElementById('m-courses-sub').textContent = t.mCoursesSub(m.foundationRows);
  document.getElementById('m-sack').innerHTML = `${Math.round(m.totalSackLength)} <span>m</span>`;
  document.getElementById('m-sack-sub').textContent = t.mSackSub(mix.sackRolls100m);
  document.getElementById('m-fill').innerHTML = `${m.compactedFillM3.toFixed(1)} <span>m³</span>`;
  document.getElementById('m-fill-sub').textContent =
    mix.stabilizerPct > 0
      ? t.mFillSubStab(stabShort, mix.stabilizerPct, mix.stabilizerBags)
      : t.mFillSubRaw(m.looseFillM3);
  document.getElementById('m-wire').innerHTML = `${Math.round(m.barbedWireM)} <span>m</span>`;
  document.getElementById('m-wire-sub').textContent = formatWireStrandLabel(m.wireMode, state.lang);

  const sfBadge = document.getElementById('sf-badge');
  sfBadge.textContent = `SF ${m.safetyFactor.toFixed(2)}`;
  sfBadge.className = `sf-badge ${m.structuralStatus}`;
  document.getElementById('sf-note').textContent = formatStructuralNote(
    { noteKey: m.structuralNoteKey, minPierM: m.structuralMinPierM },
    state.lang
  );

  document.getElementById('section-preview').innerHTML = generatePreviewSectionSVG(
    clusterData,
    state.selectedDomeId
  );
}

function updateCompassHUD() {
  const t = getT(state.lang);
  const hud = document.getElementById('compass-hud');
  const showHud = state.display.showCompass || state.display.visibleCourseLimit !== null;
  hud.classList.toggle('hidden', !showHud);
  if (!showHud || !clusterData) return;

  const active =
    clusterData.domes.find((d) => d.dome.id === state.selectedDomeId) || clusterData.domes[0];
  if (!active) return;

  document.getElementById('hud-h-len').textContent = active.heightCompassLen
    ? `${active.heightCompassLen.toFixed(2)} m`
    : t.coordLayout;

  const above = active.courses.filter((c) => !c.isFoundation);
  const targetIdx =
    state.display.visibleCourseLimit !== null
      ? Math.min(above.length - 1, state.display.visibleCourseLimit - 1)
      : above.length - 1;
  const targetCourse = above[Math.max(0, targetIdx)];

  if (targetCourse) {
    document.getElementById('hud-c-label').textContent = t.hudCenterCompass(targetCourse.index + 1);
    document.getElementById('hud-c-len').textContent = `${targetCourse.centerCompassLen.toFixed(2)} m`;
  }
}

function renderDomeList() {
  const t = getT(state.lang);
  const listEl = document.getElementById('dome-list');
  listEl.innerHTML = '';

  state.domes.forEach((dome) => {
    const displayName = getDomeDisplayName(dome, state.lang);
    const isApse = dome.role === 'apse';
    const badgeText = isApse ? t.badgeApse : t.badgeMain;
    const metaText = isApse
      ? `Ø${dome.diameter.toFixed(1)}m · d=${(dome.orbitDist ?? 2.8).toFixed(2)}m · ${Math.round(dome.orbitAngle ?? 0)}°`
      : `Ø${dome.diameter.toFixed(1)}m · (${dome.x.toFixed(1)}, ${(dome.y ?? 0).toFixed(1)}, ${dome.z.toFixed(1)})`;

    const item = document.createElement('div');
    item.className = `dome-item ${isApse ? 'is-apse' : ''} ${dome.id === state.selectedDomeId ? 'active' : ''}`;
    item.innerHTML = `
      <div class="dome-item-info">
        <div class="dome-item-title-row">
          <span class="dome-role-badge ${isApse ? 'apse' : 'main'}">${badgeText}</span>
          <span class="dome-item-name">${displayName}</span>
        </div>
        <span class="dome-item-meta">${metaText}</span>
      </div>
      ${state.domes.length > 1 ? `<button type="button" class="dome-del-btn" data-del="${dome.id}" title="${t.titleDeleteDome}">×</button>` : ''}
    `;

    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-del]')) {
        e.stopPropagation();
        state.domes = state.domes.filter((d) => d.id !== dome.id);
        // Ensure at least one main dome exists
        if (!state.domes.some((d) => d.role !== 'apse') && state.domes.length > 0) {
          state.domes[0].role = 'main';
          state.domes[0].parentId = null;
        }
        // Reattach orphaned apses to first available main dome
        const fallbackMain = state.domes.find((d) => d.role !== 'apse') || state.domes[0];
        state.domes.forEach((d) => {
          if (d.role === 'apse' && !state.domes.some((h) => h.id === d.parentId)) {
            d.parentId = fallbackMain.id;
          }
        });
        if (state.selectedDomeId === dome.id) {
          state.selectedDomeId = state.domes[0].id;
        }
        syncControlsFromSelectedDome();
        renderAll();
        return;
      }
      state.selectedDomeId = dome.id;
      syncControlsFromSelectedDome();
      renderAll();
    });

    listEl.appendChild(item);
  });
}

function syncControlsFromSelectedDome() {
  const t = getT(state.lang);
  const d = getSelectedDome();
  if (!d) return;

  document.getElementById('active-dome-tag').textContent = getDomeDisplayName(d, state.lang);

  // Role-aware positioning: Main Dome -> Free DIY X/Y/Z, Buttress Apse -> Polar (Host + Center Distance + 360° Orbit Angle)
  const isApse = d.role === 'apse';
  document.getElementById('pos-main-controls').classList.toggle('hidden', isApse);
  document.getElementById('pos-apse-controls').classList.toggle('hidden', !isApse);

  if (isApse) {
    const hostSelect = document.getElementById('ctrl-host-dome');
    const mainDomes = state.domes.filter((m) => m.id !== d.id && m.role !== 'apse');
    const candidates = mainDomes.length > 0 ? mainDomes : state.domes.filter((m) => m.id !== d.id);
    hostSelect.innerHTML = candidates
      .map(
        (h) =>
          `<option value="${h.id}" ${h.id === d.parentId ? 'selected' : ''}>${getDomeDisplayName(h, state.lang)} (Ø${h.diameter.toFixed(1)}m)</option>`
      )
      .join('');
    document.getElementById('row-host-select').classList.toggle('hidden', candidates.length <= 1);

    const dist = d.orbitDist ?? 2.85;
    const ang = ((d.orbitAngle ?? 0) % 360 + 360) % 360;
    document.getElementById('ctrl-orbit-dist').value = dist;
    document.getElementById('val-orbit-dist').textContent = `${dist.toFixed(2)} m`;
    document.getElementById('ctrl-orbit-angle').value = ang;
    document.getElementById('val-orbit-angle').textContent = `${Math.round(ang)}°`;
  } else {
    document.getElementById('ctrl-pos-x').value = d.x;
    document.getElementById('val-pos-x').textContent = `${d.x.toFixed(2)} m`;
    document.getElementById('ctrl-pos-y').value = d.y ?? 0;
    document.getElementById('val-pos-y').textContent = `${(d.y ?? 0).toFixed(2)} m`;
    document.getElementById('ctrl-pos-z').value = d.z;
    document.getElementById('val-pos-z').textContent = `${d.z.toFixed(2)} m`;
  }

  document.querySelectorAll('#arch-type-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.arch === d.archType);
  });
  document.getElementById('row-curvature').classList.toggle('hidden', d.archType !== 'pointed');
  document
    .getElementById('row-height-ratio')
    .classList.toggle('hidden', d.archType !== 'parabolic' && d.archType !== 'elliptic');

  document.getElementById('ctrl-diameter').value = d.diameter;
  document.getElementById('val-diameter').textContent = `${d.diameter.toFixed(2)} m`;

  document.getElementById('ctrl-curvature').value = d.curvatureOffset ?? 0.45;
  document.getElementById('val-curvature').textContent = `${(d.curvatureOffset ?? 0.45).toFixed(2)} m`;

  document.getElementById('ctrl-height-ratio').value = d.heightRatio ?? 0.95;
  document.getElementById('val-height-ratio').textContent = (d.heightRatio ?? 0.95).toFixed(2);

  const sp = d.springlineZ ?? 0;
  document.getElementById('ctrl-springline').value = sp;
  document.getElementById('val-springline').textContent =
    sp === 0 ? '±0.00 m' : sp < 0 ? t.springlineSunken(sp) : `+${sp.toFixed(2)} m`;

  document.getElementById('ctrl-closed-top').checked = !!d.closedTop;
  document.getElementById('row-oculus').classList.toggle('hidden', !!d.closedTop);
  document.getElementById('ctrl-oculus').value = d.oculusRadius ?? 0.35;
  document.getElementById('val-oculus').textContent = `${(d.oculusRadius ?? 0.35).toFixed(2)} m`;

  const bag = getBagDimensions(state.bagWidthCm);
  document.getElementById('ctrl-bag-width').value = state.bagWidthCm;
  document.getElementById('val-bag-width').textContent = `${state.bagWidthCm} cm`;
  document.getElementById('bag-compacted-hint').textContent = `${(bag.b * 100).toFixed(1)} × ${(bag.h * 100).toFixed(1)} cm`;

  document.getElementById('ctrl-foundation').value = d.foundationRows ?? 3;
  document.getElementById('val-foundation').textContent = t.unitRows(d.foundationRows ?? 3);

  document.getElementById('ctrl-has-door').checked = !!d.hasDoor;
  document.getElementById('door-subcontrols').classList.toggle('hidden', !d.hasDoor);
  document.getElementById('ctrl-door-width').value = d.doorWidth ?? 0.95;
  document.getElementById('ctrl-door-angle').value = d.doorAngle ?? 90;
  document.getElementById('val-door-meta').textContent = `${(d.doorWidth ?? 0.95).toFixed(2)} m · ${d.doorAngle ?? 90}°`;

  const entryStyle = d.entryStyle ?? 'none';
  document.querySelectorAll('#entry-style-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.entry === entryStyle);
  });

  // Adjustable Windows
  const winCount = d.windowCount ?? 0;
  document.getElementById('ctrl-windows').value = winCount;
  document.getElementById('val-windows').textContent = t.unitPcs(winCount);
  document.getElementById('window-subcontrols').classList.toggle('hidden', winCount === 0);

  const wShape = d.windowShape ?? 'arched';
  document.querySelectorAll('#window-shape-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.wshape === wShape);
  });
  document.getElementById('row-win-arched-size').classList.toggle('hidden', wShape !== 'arched');
  document.getElementById('row-win-round-size').classList.toggle('hidden', wShape !== 'round');

  const winW = d.windowWidth ?? 0.56;
  const winH = d.windowHeight ?? 0.72;
  const winD = d.windowDiameter ?? 0.60;
  document.getElementById('ctrl-win-width').value = winW;
  document.getElementById('ctrl-win-height').value = winH;
  document.getElementById('val-win-arched').textContent = `${winW.toFixed(2)} × ${winH.toFixed(2)} m`;
  document.getElementById('ctrl-win-diameter').value = winD;
  document.getElementById('val-win-diameter').textContent = `${winD.toFixed(2)} m`;

  document.querySelectorAll('#mix-preset-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mix === state.mixPreset);
  });
  const isRaw = state.mixPreset === 'raw_earth';
  document.getElementById('row-stabilizer-pct').classList.toggle('hidden', isRaw);
  document.getElementById('ctrl-stab-pct').value = state.stabilizerPct;
  document.getElementById('val-stab-pct').textContent = `${state.stabilizerPct}%`;
  document.getElementById('mix-ratio-hint').textContent = isRaw
    ? t.mixRawHint
    : `${100 - state.stabilizerPct}:${state.stabilizerPct}`;

  document.querySelectorAll('#plaster-preset-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.plaster === state.plasterPreset);
  });
}

function loadPreset(presetKey) {
  const preset = PRESETS[presetKey];
  if (!preset) return;
  stopBuildAnimation();
  state.activePreset = presetKey;
  state.mode = preset.mode;
  state.bagWidthCm = preset.bagWidthCm;
  state.domes = preset.domes();
  state.selectedDomeId = state.domes[0].id;
  state.display.visibleCourseLimit = null;

  document.querySelectorAll('#mode-switch .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === state.mode);
  });
  document.getElementById('cluster-presets').classList.toggle('hidden', state.mode !== 'cluster');
  document.getElementById('cluster-section').classList.toggle('hidden', state.mode !== 'cluster');

  document.querySelectorAll('#cluster-presets .preset-pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.preset === presetKey);
  });

  syncControlsFromSelectedDome();
  renderAll({ refitCamera: true });
}

function stopBuildAnimation() {
  if (buildTimer) {
    clearInterval(buildTimer);
    buildTimer = null;
    document.getElementById('btn-play-build').textContent = '▶';
  }
}

function openReportModal() {
  if (!clusterData) return;
  document.getElementById('report-modal-body').innerHTML = generateReportHTML(
    clusterData,
    state,
    state.lang
  );
  document.getElementById('report-modal').classList.remove('hidden');
}

function closeReportModal() {
  document.getElementById('report-modal').classList.add('hidden');
}

function bindEvents() {
  // Language Switcher (ZH / EN)
  document.querySelectorAll('#lang-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  // Mode switch
  document.querySelectorAll('#mode-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      if (mode === state.mode) return;
      loadPreset(mode === 'single' ? 'single' : 'ecodome');
    });
  });

  // Cluster presets
  document.querySelectorAll('#cluster-presets .preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });

  // Add Interconnected Main Dome (Free DIY X/Y/Z) / Add Buttress Apse (Polar Distance + 360° Angle)
  document.getElementById('btn-add-dome').addEventListener('click', () => {
    const selected = getSelectedDome();
    const hostMain =
      selected.role === 'apse'
        ? state.domes.find((d) => d.id === selected.parentId) || state.domes[0]
        : selected;
    const mainCount = state.domes.filter((d) => d.role !== 'apse').length;
    const angle = (mainCount - 1) * 1.1;
    const newDia = 4.0;
    const dist = (hostMain.diameter + newDia) * 0.44;
    const newDome = createDome({
      nameKey: 'newDome',
      nameNum: mainCount + 1,
      role: 'main',
      diameter: newDia,
      curvatureOffset: 0.45,
      closedTop: false,
      oculusRadius: 0.32,
      x: +(hostMain.x + Math.cos(angle) * dist).toFixed(2),
      y: hostMain.y ?? 0,
      z: +(hostMain.z + Math.sin(angle) * dist).toFixed(2),
      windowCount: 1,
      windowShape: 'arched',
      windowWidth: 0.56,
      windowHeight: 0.72,
    });
    state.domes.push(newDome);
    state.selectedDomeId = newDome.id;
    syncControlsFromSelectedDome();
    renderAll();
  });

  document.getElementById('btn-add-apse').addEventListener('click', () => {
    const selected = getSelectedDome();
    const hostMain =
      selected.role === 'apse'
        ? state.domes.find((d) => d.id === selected.parentId) ||
          state.domes.find((d) => d.role !== 'apse') ||
          state.domes[0]
        : selected;
    const existingApses = state.domes.filter((d) => d.role === 'apse' && d.parentId === hostMain.id);
    const orbitAngle = (existingApses.length * 90 + 45) % 360;
    const apseD = Math.max(2.0, +(hostMain.diameter * 0.56).toFixed(1));
    const orbitDist = +(hostMain.diameter / 2 + apseD * 0.28).toFixed(2);
    const totalApses = state.domes.filter((d) => d.role === 'apse').length;

    const newApse = createDome({
      nameKey: 'newApse',
      nameNum: totalApses + 1,
      role: 'apse',
      parentId: hostMain.id,
      orbitDist,
      orbitAngle,
      diameter: apseD,
      curvatureOffset: 0.35,
      closedTop: true,
      windowCount: 1,
      windowShape: 'round',
      windowDiameter: 0.54,
    });
    state.domes.push(newApse);
    state.selectedDomeId = newApse.id;
    syncControlsFromSelectedDome();
    renderAll();
  });

  // Host Main Dome selector for Buttress Apse
  document.getElementById('ctrl-host-dome').addEventListener('change', (e) => {
    const d = getSelectedDome();
    if (d && d.role === 'apse') {
      d.parentId = e.target.value;
      syncControlsFromSelectedDome();
      renderAll();
    }
  });

  // Camera Presets
  document.querySelectorAll('#camera-presets .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      state.cameraView = view;
      document.querySelectorAll('#camera-presets .seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === view);
      });
      const shouldCut = view === 'section';
      state.display.sectionCut = shouldCut;
      document.getElementById('toggle-section').classList.toggle('active', shouldCut);
      renderAll({ refitCamera: true });
    });
  });

  // Arch Type
  document.querySelectorAll('#arch-type-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      getSelectedDome().archType = btn.dataset.arch;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Entry Style
  document.querySelectorAll('#entry-style-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      getSelectedDome().entryStyle = btn.dataset.entry;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Window Shape
  document.querySelectorAll('#window-shape-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      getSelectedDome().windowShape = btn.dataset.wshape;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Mix Preset
  document.querySelectorAll('#mix-preset-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.mix;
      state.mixPreset = key;
      state.stabilizerPct = MIX_PRESETS[key]?.defaultPct ?? 10;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Plaster Preset
  document.querySelectorAll('#plaster-preset-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.plasterPreset = btn.dataset.plaster;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Sliders
  const bindSlider = (id, onChange) => {
    document.getElementById(id).addEventListener('input', (e) => {
      onChange(parseFloat(e.target.value));
      syncControlsFromSelectedDome();
      renderAll();
    });
  };

  bindSlider('ctrl-pos-x', (v) => (getSelectedDome().x = v));
  bindSlider('ctrl-pos-y', (v) => (getSelectedDome().y = v));
  bindSlider('ctrl-pos-z', (v) => (getSelectedDome().z = v));
  bindSlider('ctrl-orbit-dist', (v) => (getSelectedDome().orbitDist = v));
  bindSlider('ctrl-orbit-angle', (v) => (getSelectedDome().orbitAngle = Math.round(v)));
  bindSlider('ctrl-diameter', (v) => (getSelectedDome().diameter = v));
  bindSlider('ctrl-curvature', (v) => (getSelectedDome().curvatureOffset = v));
  bindSlider('ctrl-height-ratio', (v) => (getSelectedDome().heightRatio = v));
  bindSlider('ctrl-springline', (v) => (getSelectedDome().springlineZ = v));
  bindSlider('ctrl-oculus', (v) => (getSelectedDome().oculusRadius = v));
  bindSlider('ctrl-bag-width', (v) => (state.bagWidthCm = v));
  bindSlider('ctrl-foundation', (v) => {
    state.domes.forEach((d) => (d.foundationRows = Math.round(v)));
  });
  bindSlider('ctrl-door-width', (v) => (getSelectedDome().doorWidth = v));
  bindSlider('ctrl-door-angle', (v) => (getSelectedDome().doorAngle = Math.round(v)));
  bindSlider('ctrl-windows', (v) => (getSelectedDome().windowCount = Math.round(v)));
  bindSlider('ctrl-win-width', (v) => (getSelectedDome().windowWidth = v));
  bindSlider('ctrl-win-height', (v) => (getSelectedDome().windowHeight = v));
  bindSlider('ctrl-win-diameter', (v) => (getSelectedDome().windowDiameter = v));
  bindSlider('ctrl-stab-pct', (v) => (state.stabilizerPct = Math.round(v)));

  // Switches
  document.getElementById('ctrl-closed-top').addEventListener('change', (e) => {
    getSelectedDome().closedTop = e.target.checked;
    syncControlsFromSelectedDome();
    renderAll();
  });

  document.getElementById('ctrl-has-door').addEventListener('change', (e) => {
    getSelectedDome().hasDoor = e.target.checked;
    syncControlsFromSelectedDome();
    renderAll();
  });

  // Layer Pills
  const bindLayerToggle = (id, key) => {
    const el = document.getElementById(id);
    el.addEventListener('click', () => {
      state.display[key] = !state.display[key];
      el.classList.toggle('active', state.display[key]);
      renderAll();
    });
  };
  bindLayerToggle('toggle-courses', 'showCourses');
  bindLayerToggle('toggle-wire', 'showWire');
  bindLayerToggle('toggle-plaster', 'showPlaster');
  bindLayerToggle('toggle-compass', 'showCompass');
  bindLayerToggle('toggle-section', 'sectionCut');

  const toggleWoodEl = document.getElementById('toggle-wood');
  toggleWoodEl.addEventListener('click', () => {
    state.display.showWoodFrames = !state.display.showWoodFrames;
    toggleWoodEl.classList.toggle('active', state.display.showWoodFrames);
    document.getElementById('row-wood-mode').classList.toggle('hidden', !state.display.showWoodFrames);
    renderAll();
  });

  document.querySelectorAll('#wood-mode-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.display.woodFrameMode = btn.dataset.wmode;
      document.querySelectorAll('#wood-mode-group .chip').forEach((b) => {
        b.classList.toggle('active', b.dataset.wmode === state.display.woodFrameMode);
      });
      renderAll();
    });
  });

  // Course-by-course build slider & animation
  document.getElementById('ctrl-course-limit').addEventListener('input', (e) => {
    stopBuildAnimation();
    const v = parseInt(e.target.value, 10);
    const maxC = clusterData?.metrics.maxAboveCourses ?? 30;
    state.display.visibleCourseLimit = v >= maxC ? null : v;
    renderAll();
  });

  document.getElementById('btn-play-build').addEventListener('click', () => {
    if (buildTimer) {
      stopBuildAnimation();
      return;
    }
    const maxC = clusterData?.metrics.maxAboveCourses ?? 25;
    let cur = 1;
    state.display.visibleCourseLimit = cur;
    document.getElementById('btn-play-build').textContent = '❚❚';
    renderAll();

    buildTimer = setInterval(() => {
      cur++;
      if (cur >= maxC) {
        state.display.visibleCourseLimit = null;
        renderAll();
        stopBuildAnimation();
      } else {
        state.display.visibleCourseLimit = cur;
        renderAll();
      }
    }, 110);
  });

  // Exports & Report Modal (passing active language!)
  document.getElementById('btn-export-svg').addEventListener('click', () => {
    if (clusterData) downloadSectionSVG(clusterData, state.selectedDomeId, state.lang);
  });
  document.getElementById('btn-export-png').addEventListener('click', () => {
    if (clusterData) downloadSectionPNG(clusterData, state.selectedDomeId, state.lang);
  });
  document.getElementById('btn-export-top').addEventListener('click', () => {
    if (clusterData) downloadSectionPNG(clusterData, state.selectedDomeId, state.lang);
  });

  document.getElementById('btn-open-report').addEventListener('click', openReportModal);
  document.getElementById('btn-open-report-top').addEventListener('click', openReportModal);
  document.getElementById('btn-close-report').addEventListener('click', closeReportModal);
  document.getElementById('report-modal').addEventListener('click', (e) => {
    if (e.target.id === 'report-modal') closeReportModal();
  });
  document.getElementById('btn-dl-report-md').addEventListener('click', () => {
    if (clusterData) downloadMarkdownReport(clusterData, state, state.lang);
  });
  document.getElementById('btn-print-report').addEventListener('click', () => {
    if (clusterData) printReportHTML(clusterData, state, state.lang);
  });
}

// Boot
bindEvents();
applyLanguageUI();
syncControlsFromSelectedDome();
renderAll({ refitCamera: true });
