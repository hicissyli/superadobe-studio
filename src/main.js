import './styles/main.css';
import { computeClusterGeometry, getBagDimensions } from './geometry/domeMath.js';
import { PRESETS, createDome } from './presets/clusters.js';
import { DomeScene3D } from './viewer/scene3d.js';
import {
  generatePreviewSectionSVG,
  downloadSectionSVG,
  downloadSectionPNG,
} from './export/sectionDrawing.js';

/**
 * Application State
 */
const state = {
  mode: 'single', // 'single' | 'cluster'
  activePreset: 'single',
  bagWidthCm: 50,
  domes: PRESETS.single.domes(),
  selectedDomeId: 'main',
  display: {
    showCourses: true,
    showWire: false,
    showPlaster: false,
    showCompass: false,
    sectionCut: false,
    visibleCourseLimit: null, // null = all
  },
  cameraView: '3d',
};

let clusterData = null;
let buildTimer = null;

// Initialize 3D Renderer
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
 * Recompute geometry, update 3D scene, right-panel core metrics, and live SVG section.
 */
function renderAll({ refitCamera = false } = {}) {
  clusterData = computeClusterGeometry(state);

  // Sync course build slider max
  const maxC = Math.max(1, clusterData.metrics.maxAboveCourses);
  const limitSlider = document.getElementById('ctrl-course-limit');
  limitSlider.max = String(maxC);
  if (state.display.visibleCourseLimit === null || state.display.visibleCourseLimit > maxC) {
    limitSlider.value = String(maxC);
    document.getElementById('val-course-limit').textContent = '全部';
  } else {
    limitSlider.value = String(state.display.visibleCourseLimit);
    document.getElementById('val-course-limit').textContent = `${state.display.visibleCourseLimit} / ${maxC} 层`;
  }

  // Update 3D scene
  scene3D.update(clusterData, {
    selectedDomeId: state.selectedDomeId,
    ...state.display,
  });

  if (refitCamera) {
    scene3D.setCameraPreset(state.cameraView, clusterData);
  }

  // Update Cluster dome list UI
  renderDomeList();

  // Update Right Panel Minimal Core Metrics
  const m = clusterData.metrics;
  document.getElementById('m-height').innerHTML = `${m.maxHeight.toFixed(2)} <span>m</span>`;
  document.getElementById('m-area').innerHTML = `${m.interiorArea.toFixed(1)} <span>m²</span>`;
  document.getElementById('m-courses').innerHTML = `${m.maxAboveCourses} <span>层</span>`;
  document.getElementById('m-courses-sub').textContent = `含基础 +${m.foundationRows} 层`;
  document.getElementById('m-sack').innerHTML = `${Math.round(m.totalSackLength)} <span>m</span>`;
  document.getElementById('m-fill').innerHTML = `${m.compactedFillM3.toFixed(1)} <span>m³</span>`;
  document.getElementById('m-fill-sub').textContent = `松散约 ${m.looseFillM3.toFixed(1)} m³`;
  document.getElementById('m-wire').innerHTML = `${Math.round(m.barbedWireM)} <span>m</span>`;

  // Structural Safety Factor badge
  const sfBadge = document.getElementById('sf-badge');
  sfBadge.textContent = `SF ${m.safetyFactor.toFixed(2)}`;
  sfBadge.className = `sf-badge ${m.structuralStatus}`;
  document.getElementById('sf-note').textContent = m.structuralNote;

  // Update Live 2D Section SVG Preview
  document.getElementById('section-preview').innerHTML = generatePreviewSectionSVG(
    clusterData,
    state.selectedDomeId
  );
}

/**
 * Render the list of domes in Cluster mode.
 */
function renderDomeList() {
  const listEl = document.getElementById('dome-list');
  listEl.innerHTML = '';

  state.domes.forEach((dome, idx) => {
    const item = document.createElement('div');
    item.className = `dome-item ${dome.id === state.selectedDomeId ? 'active' : ''}`;
    item.innerHTML = `
      <div class="dome-item-info">
        <span class="dome-item-name">${dome.name}</span>
        <span class="dome-item-meta">Ø${dome.diameter.toFixed(1)}m · (${dome.x.toFixed(1)}, ${dome.z.toFixed(1)})</span>
      </div>
      ${state.domes.length > 1 ? `<button type="button" class="dome-del-btn" data-del="${dome.id}" title="删除">×</button>` : ''}
    `;

    item.addEventListener('click', (e) => {
      if (e.target.closest('[data-del]')) {
        e.stopPropagation();
        state.domes = state.domes.filter((d) => d.id !== dome.id);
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

/**
 * Sync left-sidebar inputs to reflect the currently selected dome.
 */
function syncControlsFromSelectedDome() {
  const d = getSelectedDome();
  if (!d) return;

  document.getElementById('active-dome-tag').textContent = d.name;

  // Position
  document.getElementById('ctrl-pos-x').value = d.x;
  document.getElementById('val-pos-x').textContent = `${d.x.toFixed(2)} m`;
  document.getElementById('ctrl-pos-z').value = d.z;
  document.getElementById('val-pos-z').textContent = `${d.z.toFixed(2)} m`;

  // Arch Type
  document.querySelectorAll('#arch-type-group .chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.arch === d.archType);
  });
  document.getElementById('row-curvature').classList.toggle('hidden', d.archType !== 'pointed');
  document
    .getElementById('row-height-ratio')
    .classList.toggle('hidden', d.archType !== 'parabolic' && d.archType !== 'elliptic');

  // Dimensions
  document.getElementById('ctrl-diameter').value = d.diameter;
  document.getElementById('val-diameter').textContent = `${d.diameter.toFixed(2)} m`;

  document.getElementById('ctrl-curvature').value = d.curvatureOffset ?? 0.45;
  document.getElementById('val-curvature').textContent = `${(d.curvatureOffset ?? 0.45).toFixed(2)} m`;

  document.getElementById('ctrl-height-ratio').value = d.heightRatio ?? 0.95;
  document.getElementById('val-height-ratio').textContent = (d.heightRatio ?? 0.95).toFixed(2);

  document.getElementById('ctrl-wall-height').value = d.wallHeight ?? 0;
  document.getElementById('val-wall-height').textContent = `${(d.wallHeight ?? 0).toFixed(2)} m`;

  document.getElementById('ctrl-closed-top').checked = !!d.closedTop;
  document.getElementById('row-oculus').classList.toggle('hidden', !!d.closedTop);
  document.getElementById('ctrl-oculus').value = d.oculusRadius ?? 0.35;
  document.getElementById('val-oculus').textContent = `${(d.oculusRadius ?? 0.35).toFixed(2)} m`;

  // Bag & Foundation
  const bag = getBagDimensions(state.bagWidthCm);
  document.getElementById('ctrl-bag-width').value = state.bagWidthCm;
  document.getElementById('val-bag-width').textContent = `${state.bagWidthCm} cm`;
  document.getElementById('bag-compacted-hint').textContent = `${(bag.b * 100).toFixed(1)} × ${(bag.h * 100).toFixed(1)} cm`;

  document.getElementById('ctrl-foundation').value = d.foundationRows ?? 3;
  document.getElementById('val-foundation').textContent = `${d.foundationRows ?? 3} 层`;

  // Openings
  document.getElementById('ctrl-has-door').checked = !!d.hasDoor;
  document.getElementById('door-subcontrols').classList.toggle('hidden', !d.hasDoor);
  document.getElementById('ctrl-door-width').value = d.doorWidth ?? 0.95;
  document.getElementById('ctrl-door-angle').value = d.doorAngle ?? 90;
  document.getElementById('val-door-meta').textContent = `${(d.doorWidth ?? 0.95).toFixed(2)} m · ${d.doorAngle ?? 90}°`;
  document.getElementById('ctrl-has-porch').checked = !!d.hasPorch;

  document.getElementById('ctrl-windows').value = d.windowCount ?? 0;
  document.getElementById('val-windows').textContent = `${d.windowCount ?? 0} 个`;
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

  // Update mode UI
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

/**
 * Bind all UI events.
 */
function bindEvents() {
  // Mode switch
  document.querySelectorAll('#mode-switch .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      if (mode === state.mode) return;
      if (mode === 'single') {
        loadPreset('single');
      } else {
        loadPreset('ecodome');
      }
    });
  });

  // Cluster presets
  document.querySelectorAll('#cluster-presets .preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
  });

  // Add Dome / Add Apse
  document.getElementById('btn-add-dome').addEventListener('click', () => {
    const parent = getSelectedDome();
    const angle = state.domes.length * 1.35;
    const dist = (parent.diameter + 3.4) * 0.42;
    const newDome = createDome({
      name: `副穹顶 ${state.domes.length}`,
      diameter: 3.4,
      curvatureOffset: 0.4,
      closedTop: false,
      oculusRadius: 0.28,
      x: +(parent.x + Math.cos(angle) * dist).toFixed(2),
      z: +(parent.z + Math.sin(angle) * dist).toFixed(2),
      windowCount: 1,
    });
    state.domes.push(newDome);
    state.selectedDomeId = newDome.id;
    syncControlsFromSelectedDome();
    renderAll();
  });

  document.getElementById('btn-add-apse').addEventListener('click', () => {
    const parent = getSelectedDome();
    // Auto-place at ideal structural buttressing distance (~45° intersection)
    const angle = state.domes.length * 1.57 - Math.PI / 2;
    const apseD = Math.max(2.0, +(parent.diameter * 0.56).toFixed(1));
    const dist = parent.diameter / 2 + apseD * 0.28;
    const newApse = createDome({
      name: `壁龛 ${state.domes.length}`,
      diameter: apseD,
      curvatureOffset: 0.35,
      closedTop: true,
      x: +(parent.x + Math.cos(angle) * dist).toFixed(2),
      z: +(parent.z + Math.sin(angle) * dist).toFixed(2),
      windowCount: 1,
    });
    state.domes.push(newApse);
    state.selectedDomeId = newApse.id;
    syncControlsFromSelectedDome();
    renderAll();
  });

  // Camera Presets
  document.querySelectorAll('#camera-presets .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      state.cameraView = view;
      document.querySelectorAll('#camera-presets .seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === view);
      });
      // Automatically toggle 3D section cut when switching to Section view
      const shouldCut = view === 'section';
      state.display.sectionCut = shouldCut;
      document.getElementById('toggle-section').classList.toggle('active', shouldCut);
      renderAll({ refitCamera: true });
    });
  });

  // Arch Type buttons
  document.querySelectorAll('#arch-type-group .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = getSelectedDome();
      d.archType = btn.dataset.arch;
      syncControlsFromSelectedDome();
      renderAll();
    });
  });

  // Helper for numeric sliders
  const bindSlider = (id, onChange) => {
    document.getElementById(id).addEventListener('input', (e) => {
      onChange(parseFloat(e.target.value));
      syncControlsFromSelectedDome();
      renderAll();
    });
  };

  bindSlider('ctrl-pos-x', (v) => (getSelectedDome().x = v));
  bindSlider('ctrl-pos-z', (v) => (getSelectedDome().z = v));
  bindSlider('ctrl-diameter', (v) => (getSelectedDome().diameter = v));
  bindSlider('ctrl-curvature', (v) => (getSelectedDome().curvatureOffset = v));
  bindSlider('ctrl-height-ratio', (v) => (getSelectedDome().heightRatio = v));
  bindSlider('ctrl-wall-height', (v) => (getSelectedDome().wallHeight = v));
  bindSlider('ctrl-oculus', (v) => (getSelectedDome().oculusRadius = v));
  bindSlider('ctrl-bag-width', (v) => (state.bagWidthCm = v));
  bindSlider('ctrl-foundation', (v) => {
    state.domes.forEach((d) => (d.foundationRows = Math.round(v)));
  });
  bindSlider('ctrl-door-width', (v) => (getSelectedDome().doorWidth = v));
  bindSlider('ctrl-door-angle', (v) => (getSelectedDome().doorAngle = Math.round(v)));
  bindSlider('ctrl-windows', (v) => (getSelectedDome().windowCount = Math.round(v)));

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

  document.getElementById('ctrl-has-porch').addEventListener('change', (e) => {
    getSelectedDome().hasPorch = e.target.checked;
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

  // Course-by-course build slider & play button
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

  // Export Section Drawings
  document.getElementById('btn-export-svg').addEventListener('click', () => {
    if (clusterData) downloadSectionSVG(clusterData, state.selectedDomeId);
  });
  document.getElementById('btn-export-png').addEventListener('click', () => {
    if (clusterData) downloadSectionPNG(clusterData, state.selectedDomeId);
  });
  document.getElementById('btn-export-top').addEventListener('click', () => {
    if (clusterData) downloadSectionPNG(clusterData, state.selectedDomeId);
  });
}

// Boot
bindEvents();
syncControlsFromSelectedDome();
renderAll({ refitCamera: true });
