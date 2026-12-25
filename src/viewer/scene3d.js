import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Minimalist architectural 3D renderer for SuperAdobe domes & clusters.
 * Renders pillowed earthbag courses, double barbed wire, lime plaster shell,
 * Khalili double-compass drafting arcs, and real-time section cuts.
 */
export class DomeScene3D {
  constructor(container, { onSelectDome } = {}) {
    this.container = container;
    this.onSelectDome = onSelectDome;
    this.domeHitMeshes = [];

    // Scene setup — warm architectural drafting paper atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3efe8);
    this.scene.fog = new THREE.Fog(0xf3efe8, 26, 58);

    // Camera
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 120);
    this.camera.position.set(7.5, 5.8, 9.2);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 32;
    this.controls.target.set(0, 1.5, 0);

    // Section clipping plane (slices along Z = 0, keeping Z <= 0)
    this.clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.001);
    this.activeClipPlanes = [];

    // Lighting — soft desert studio daylight
    this._setupLights();
    this._setupGround();

    // Dynamic geometry group
    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);

    // Selection ring on ground
    this.selectionRing = null;

    // Raycaster for clicking domes
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = new THREE.Vector2();
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 5) this._handleClick(e);
    });

    // Resize observer
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    // Animation loop
    this._animating = true;
    this._loop();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cbb8, 0.85);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5e4, 1.35);
    sun.position.set(10, 16, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 40;
    const d = 11;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xe2e8f0, 0.42);
    fill.position.set(-10, 7, -8);
    this.scene.add(fill);
  }

  _setupGround() {
    // Matte architectural ground plane
    const groundGeo = new THREE.CircleGeometry(28, 96);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xece6dc,
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    ground.position.y = -0.002;
    this.scene.add(ground);

    // Subtle concentric architectural scale rings (every 2m)
    const ringMat = new THREE.LineBasicMaterial({
      color: 0xd5cbbe,
      transparent: true,
      opacity: 0.65,
    });
    for (const r of [2, 4, 6, 8, 10]) {
      const pts = [];
      const segs = 96;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.003, Math.sin(a) * r));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      this.scene.add(new THREE.Line(lineGeo, ringMat));
    }

    // Subtle crosshairs along X and Z axes
    const axisMat = new THREE.LineBasicMaterial({
      color: 0xcbc0b0,
      transparent: true,
      opacity: 0.5,
    });
    const xLine = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-11, 0.003, 0),
      new THREE.Vector3(11, 0.003, 0),
    ]);
    const zLine = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.003, -11),
      new THREE.Vector3(0, 0.003, 11),
    ]);
    this.scene.add(new THREE.Line(xLine, axisMat));
    this.scene.add(new THREE.Line(zLine, axisMat));
  }

  _handleClick(event) {
    if (!this.onSelectDome || this.domeHitMeshes.length === 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(mouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.domeHitMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.domeId) {
      this.onSelectDome(hits[0].object.userData.domeId);
    }
  }

  /**
   * Rebuild the 3D scene from computed cluster geometry & display options.
   */
  update(clusterData, options = {}) {
    const {
      selectedDomeId = null,
      showCourses = true,
      showWire = false,
      showPlaster = false,
      showCompass = false,
      sectionCut = false,
      visibleCourseLimit = null, // null = all courses
    } = options;

    // Clear previous model group
    while (this.modelGroup.children.length > 0) {
      const child = this.modelGroup.children[0];
      this.modelGroup.remove(child);
      child.traverse?.((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    this.domeHitMeshes = [];

    // Update clipping plane
    this.activeClipPlanes = sectionCut ? [this.clipPlane] : [];
    if (sectionCut) {
      // Slice through Z = 0 (or selected dome's Z)
      const activeEntry = clusterData.domes.find((d) => d.dome.id === selectedDomeId) || clusterData.domes[0];
      const cutZ = activeEntry ? activeEntry.dome.z : 0;
      this.clipPlane.constant = cutZ + 0.002;
      this.controls.maxPolarAngle = Math.PI * 0.54;
    } else {
      this.controls.maxPolarAngle = Math.PI * 0.495;
    }

    const { b, h } = clusterData.bag;

    // Materials
    const bagMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      clippingPlanes: this.activeClipPlanes,
      side: sectionCut ? THREE.DoubleSide : THREE.FrontSide,
    });

    const plasterMat = new THREE.MeshStandardMaterial({
      color: 0xefe9df,
      roughness: 0.88,
      metalness: 0.0,
      transparent: showCourses,
      opacity: showCourses ? 0.58 : 1.0,
      clippingPlanes: this.activeClipPlanes,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0x6e5d4f,
      transparent: true,
      opacity: 0.75,
      clippingPlanes: this.activeClipPlanes,
    });

    for (const entry of clusterData.domes) {
      const { dome, courses, porch } = entry;
      const isSelected = dome.id === selectedDomeId;

      // Filter courses by visibleCourseLimit (build animation slider)
      const activeCourses = courses.filter((c) => {
        if (c.isFoundation) return sectionCut; // show foundation below ground only in section cut
        if (visibleCourseLimit !== null && c.index >= visibleCourseLimit) return false;
        return true;
      });

      // 1. Pillowed Earthbag Courses (single merged BufferGeometry per dome!)
      if (showCourses && activeCourses.length > 0) {
        const bagGeo = buildDomeCoursesGeometry(dome, activeCourses, porch, b, h, visibleCourseLimit);
        if (bagGeo) {
          const mesh = new THREE.Mesh(bagGeo, bagMat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.domeId = dome.id;
          this.modelGroup.add(mesh);
          this.domeHitMeshes.push(mesh);
        }
      }

      // 2. Smooth Plaster Shell (optional)
      if (showPlaster && activeCourses.length > 0) {
        const plasterGeo = buildPlasterShellGeometry(dome, activeCourses, b, h);
        if (plasterGeo) {
          const mesh = new THREE.Mesh(plasterGeo, plasterMat);
          mesh.castShadow = !showCourses;
          mesh.receiveShadow = true;
          mesh.userData.domeId = dome.id;
          this.modelGroup.add(mesh);
          if (!showCourses) this.domeHitMeshes.push(mesh);
        }
      }

      // 3. Double-strand Barbed Wire (optional)
      if (showWire && activeCourses.length > 0) {
        const wireGeo = buildBarbedWireGeometry(dome, activeCourses, b, h);
        if (wireGeo) {
          const lines = new THREE.LineSegments(wireGeo, wireMat);
          this.modelGroup.add(lines);
        }
      }

      // 4. Selection ground ring (only in multi-dome mode)
      if (isSelected && clusterData.domes.length > 1) {
        const rSel = dome.diameter / 2 + b + 0.16;
        const pts = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          pts.push(new THREE.Vector3(dome.x + Math.cos(a) * rSel, 0.012, dome.z + Math.sin(a) * rSel));
        }
        const selGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const selMat = new THREE.LineBasicMaterial({ color: 0xa85a3a, linewidth: 2 });
        this.modelGroup.add(new THREE.Line(selGeo, selMat));
      }

      // 5. Khalili Double-Compass Drafting Arcs (on selected dome or first dome)
      if (showCompass && (isSelected || clusterData.domes.length === 1)) {
        const compassGroup = buildCompassOverlay(dome, b);
        this.modelGroup.add(compassGroup);
      }
    }

    // Subtle section cut indicator line on ground when sectionCut is active
    if (sectionCut) {
      const cutZ = this.clipPlane.constant;
      const cutLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-8, 0.015, cutZ),
        new THREE.Vector3(8, 0.015, cutZ),
      ]);
      const cutLineMat = new THREE.LineDashedMaterial({
        color: 0xa85a3a,
        dashSize: 0.25,
        gapSize: 0.15,
      });
      const cutLine = new THREE.Line(cutLineGeo, cutLineMat);
      cutLine.computeLineDistances();
      this.modelGroup.add(cutLine);
    }
  }

  /**
   * Smoothly move camera to an architectural preset view.
   */
  setCameraPreset(preset, clusterData) {
    // Compute cluster bounding center & radius
    let cx = 0,
      cz = 0,
      maxR = 3;
    if (clusterData && clusterData.domes.length > 0) {
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const d of clusterData.domes) {
        const r = d.dome.diameter / 2 + clusterData.bag.b;
        minX = Math.min(minX, d.dome.x - r);
        maxX = Math.max(maxX, d.dome.x + r);
        minZ = Math.min(minZ, d.dome.z - r);
        maxZ = Math.max(maxZ, d.dome.z + r);
      }
      cx = (minX + maxX) / 2;
      cz = (minZ + maxZ) / 2;
      maxR = Math.max(2.6, Math.hypot(maxX - minX, maxZ - minZ) * 0.55);
    }
    const midY = Math.max(1.2, (clusterData?.metrics?.maxHeight ?? 3.5) * 0.42);
    const dist = maxR * 2.55;

    switch (preset) {
      case '3d':
        this.camera.position.set(cx + dist * 0.72, midY + dist * 0.52, cz + dist * 0.85);
        this.controls.target.set(cx, midY, cz);
        break;
      case 'plan':
        this.camera.position.set(cx, dist * 1.45, cz + 0.01);
        this.controls.target.set(cx, 0, cz);
        break;
      case 'elev':
        this.camera.position.set(cx, midY + 0.2, cz + dist * 1.25);
        this.controls.target.set(cx, midY, cz);
        break;
      case 'section':
        this.camera.position.set(cx, midY + 0.15, cz + dist * 1.18);
        this.controls.target.set(cx, midY * 0.9, cz);
        break;
    }
    this.controls.update();
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _loop() {
    if (!this._animating) return;
    requestAnimationFrame(() => this._loop());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this._animating = false;
    this.resizeObserver.disconnect();
    this.renderer.dispose();
  }
}

/**
 * Build a merged BufferGeometry of pillowed earthbag course arcs + porch for one dome.
 */
function buildDomeCoursesGeometry(dome, courses, porch, b, h, visibleCourseLimit) {
  const positions = [];
  const colors = [];
  const indices = [];

  // Pillowed stadium cross-section profile (10 points around the bag cross section)
  // Coordinates in (dr, dy) relative to (rCenter, zMid)
  const hw = b / 2;
  const hh = h / 2;
  const rEdge = hh * 0.88;
  const flatHalf = Math.max(0.01, hw - rEdge);
  const profile = [
    [-flatHalf, -hh],
    [flatHalf, -hh],
    [flatHalf + rEdge * 0.72, -hh * 0.72],
    [hw, 0],
    [flatHalf + rEdge * 0.72, hh * 0.72],
    [flatHalf, hh],
    [-flatHalf, hh],
    [-flatHalf - rEdge * 0.72, hh * 0.72],
    [-hw, 0],
    [-flatHalf - rEdge * 0.72, -hh * 0.72],
  ];
  const P = profile.length;

  const baseColor = new THREE.Color();

  for (const course of courses) {
    // Subtle natural adobe earth tonal variation per course
    if (course.isFoundation) {
      baseColor.setHex(0x9e9284);
    } else {
      const shade = ((course.index * 37) % 11) / 11; // deterministic warm variation
      const l = 0.70 + (shade - 0.5) * 0.055;
      baseColor.setHSL(0.088, 0.28, l);
    }

    for (const seg of course.segments) {
      const arcSpan = seg.endAngle - seg.startAngle;
      if (arcSpan < 0.01) continue;

      const steps = Math.max(4, Math.ceil((arcSpan / (Math.PI * 2)) * 72));
      const baseVert = positions.length / 3;

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const theta = seg.startAngle + t * arcSpan;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        for (let p = 0; p < P; p++) {
          const [dr, dy] = profile[p];
          const r = course.rCenter + dr;
          const x = dome.x + r * cosT;
          const y = course.zMid + dy;
          const z = dome.z + r * sinT;
          positions.push(x, y, z);

          // Slightly darken the horizontal crease between bags for tactile realism
          const groove = Math.abs(dy) > hh * 0.85 ? 0.92 : 1.0;
          colors.push(baseColor.r * groove, baseColor.g * groove, baseColor.b * groove);
        }
      }

      // Connect ring quads
      for (let s = 0; s < steps; s++) {
        const row0 = baseVert + s * P;
        const row1 = baseVert + (s + 1) * P;
        for (let p = 0; p < P; p++) {
          const pn = (p + 1) % P;
          const a = row0 + p;
          const bIdx = row0 + pn;
          const c = row1 + pn;
          const d = row1 + p;
          indices.push(a, d, c, a, c, bIdx);
        }
      }

      // End caps for non-full rings (clean folded earthbag ends at openings/portals)
      if (!seg.isFullRing) {
        // Start cap
        const startCenterIdx = positions.length / 3;
        const cos0 = Math.cos(seg.startAngle);
        const sin0 = Math.sin(seg.startAngle);
        positions.push(dome.x + course.rCenter * cos0, course.zMid, dome.z + course.rCenter * sin0);
        colors.push(baseColor.r * 0.92, baseColor.g * 0.92, baseColor.b * 0.92);
        for (let p = 0; p < P; p++) {
          const pn = (p + 1) % P;
          indices.push(startCenterIdx, baseVert + p, baseVert + pn);
        }

        // End cap
        const endRow = baseVert + steps * P;
        const endCenterIdx = positions.length / 3;
        const cos1 = Math.cos(seg.endAngle);
        const sin1 = Math.sin(seg.endAngle);
        positions.push(dome.x + course.rCenter * cos1, course.zMid, dome.z + course.rCenter * sin1);
        colors.push(baseColor.r * 0.92, baseColor.g * 0.92, baseColor.b * 0.92);
        for (let p = 0; p < P; p++) {
          const pn = (p + 1) % P;
          indices.push(endCenterIdx, endRow + pn, endRow + p);
        }
      }
    }
  }

  // Add arched doorway porch courses if enabled
  if (porch) {
    const dirX = Math.cos(porch.doorAngleRad);
    const dirZ = Math.sin(porch.doorAngleRad);
    const perpX = -dirZ;
    const perpZ = dirX;

    for (const pc of porch.courses) {
      if (visibleCourseLimit !== null && pc.index >= visibleCourseLimit) continue;
      const shade = ((pc.index * 37) % 11) / 11;
      baseColor.setHSL(0.088, 0.28, 0.70 + (shade - 0.5) * 0.055);

      const offsets = pc.type === 'ridge' ? [0] : [-pc.halfSpan, pc.halfSpan];
      for (const lat of offsets) {
        addStraightBagSegment(
          positions,
          colors,
          indices,
          profile,
          dome.x + dirX * porch.rStart + perpX * lat,
          dome.z + dirZ * porch.rStart + perpZ * lat,
          dome.x + dirX * (porch.rStart + porch.depth) + perpX * lat,
          dome.z + dirZ * (porch.rStart + porch.depth) + perpZ * lat,
          pc.zMid,
          perpX,
          perpZ,
          baseColor
        );
      }
    }
  }

  if (positions.length === 0) return null;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addStraightBagSegment(positions, colors, indices, profile, x0, z0, x1, z1, yMid, perpX, perpZ, color) {
  const P = profile.length;
  const baseVert = positions.length / 3;

  for (const [x, z] of [
    [x0, z0],
    [x1, z1],
  ]) {
    for (let p = 0; p < P; p++) {
      const [dr, dy] = profile[p];
      positions.push(x + perpX * dr, yMid + dy, z + perpZ * dr);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let p = 0; p < P; p++) {
    const pn = (p + 1) % P;
    const a = baseVert + p;
    const b = baseVert + pn;
    const c = baseVert + P + pn;
    const d = baseVert + P + p;
    indices.push(a, d, c, a, c, b);
  }

  // Caps
  const c0 = positions.length / 3;
  positions.push(x0, yMid, z0);
  colors.push(color.r * 0.92, color.g * 0.92, color.b * 0.92);
  for (let p = 0; p < P; p++) {
    indices.push(c0, baseVert + p, baseVert + ((p + 1) % P));
  }

  const c1 = positions.length / 3;
  positions.push(x1, yMid, z1);
  colors.push(color.r * 0.92, color.g * 0.92, color.b * 0.92);
  for (let p = 0; p < P; p++) {
    indices.push(c1, baseVert + P + ((p + 1) % P), baseVert + P + p);
  }
}

/**
 * Build double-strand barbed wire geometry on top of each above-grade course.
 */
function buildBarbedWireGeometry(dome, courses, b, h) {
  const pts = [];
  const wireOffsets = [-b * 0.24, b * 0.24];

  for (const course of courses) {
    if (course.isFoundation) continue;
    const y = course.zBottom + h + 0.004;
    for (const seg of course.segments) {
      const span = seg.endAngle - seg.startAngle;
      const steps = Math.max(4, Math.ceil((span / (Math.PI * 2)) * 64));
      for (const wo of wireOffsets) {
        const r = course.rCenter + wo;
        for (let s = 0; s < steps; s++) {
          const a0 = seg.startAngle + (s / steps) * span;
          const a1 = seg.startAngle + ((s + 1) / steps) * span;
          pts.push(
            dome.x + r * Math.cos(a0),
            y,
            dome.z + r * Math.sin(a0),
            dome.x + r * Math.cos(a1),
            y,
            dome.z + r * Math.sin(a1)
          );
        }
      }
    }
  }

  if (pts.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

/**
 * Build a smooth architectural lime-plaster shell around the active courses.
 */
function buildPlasterShellGeometry(dome, courses, b, h) {
  const above = courses.filter((c) => !c.isFoundation);
  if (above.length < 2) return null;

  const positions = [];
  const indices = [];
  const offsetOut = 0.025; // 2.5 cm lime plaster coat

  for (let i = 0; i < above.length; i++) {
    const c = above[i];
    const y0 = c.zBottom;
    const y1 = c.zBottom + h;
    const r0 = c.rOut + offsetOut;
    const r1 = (i + 1 < above.length ? above[i + 1].rOut : c.rOut) + offsetOut;

    for (const seg of c.segments) {
      const span = seg.endAngle - seg.startAngle;
      const steps = Math.max(4, Math.ceil((span / (Math.PI * 2)) * 64));
      const base = positions.length / 3;

      for (let s = 0; s <= steps; s++) {
        const a = seg.startAngle + (s / steps) * span;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        positions.push(dome.x + r0 * ca, y0, dome.z + r0 * sa);
        positions.push(dome.x + r1 * ca, y1, dome.z + r1 * sa);
      }

      for (let s = 0; s < steps; s++) {
        const v = base + s * 2;
        indices.push(v, v + 2, v + 3, v, v + 3, v + 1);
      }
    }
  }

  if (positions.length === 0) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build Nader Khalili's Double-Compass drafting overlay (center compass + height compass arcs).
 */
function buildCompassOverlay(dome, b) {
  const group = new THREE.Group();
  const phi = dome.diameter;
  const r0 = phi / 2;
  const wallH = dome.wallHeight ?? 0;

  const lineMat = new THREE.LineDashedMaterial({
    color: 0xa85a3a,
    dashSize: 0.14,
    gapSize: 0.1,
    transparent: true,
    opacity: 0.82,
    depthTest: false,
  });
  group.renderOrder = 10;

  if (dome.archType === 'pointed' || dome.archType === 'equilateral') {
    const dPrime = dome.archType === 'equilateral' ? 0 : dome.curvatureOffset ?? b;
    const Ra = phi + dPrime;
    const anchorOffset = r0 + dPrime;
    const apexAngle = Math.acos(Math.min(1, anchorOffset / Ra));

    // Left & Right Height Compass arcs in XY plane through dome center
    for (const sign of [-1, 1]) {
      const anchorX = dome.x - sign * anchorOffset;
      const pts = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * apexAngle;
        const x = anchorX + sign * Ra * Math.cos(ang);
        const y = wallH + Ra * Math.sin(ang);
        pts.push(new THREE.Vector3(x, y, dome.z));
      }
      const arcGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const arcLine = new THREE.Line(arcGeo, lineMat);
      arcLine.computeLineDistances();
      group.add(arcLine);

      // Radius line from compass anchor to apex
      const apexY = wallH + Ra * Math.sin(apexAngle);
      const radGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(anchorX, wallH, dome.z),
        new THREE.Vector3(dome.x, apexY, dome.z),
      ]);
      const radLine = new THREE.Line(radGeo, lineMat);
      radLine.computeLineDistances();
      group.add(radLine);
    }
  }

  // Center vertical axis
  const axisPts = [
    new THREE.Vector3(dome.x, 0, dome.z),
    new THREE.Vector3(dome.x, wallH + phi * 1.15, dome.z),
  ];
  const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPts);
  const axisLine = new THREE.Line(axisGeo, lineMat);
  axisLine.computeLineDistances();
  group.add(axisLine);

  return group;
}
