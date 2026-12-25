import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDomeWoodFrames } from './woodFrames.js';

/**
 * Minimalist architectural 3D renderer for SuperAdobe domes & clusters.
 * Features:
 * - Pillowed earthbag courses with watertight multi-dome interlocking (zero Z-fighting)
 * - True solid-capped geometric 3D section cut (no hollow tubes, no ghost floor shadows)
 * - Interactive Khalili Double-Compass (Height Compass + live Center Compass ray)
 * - Optional double/single barbed wire & lime plaster shell
 */
export class DomeScene3D {
  constructor(container, { onSelectDome } = {}) {
    this.container = container;
    this.onSelectDome = onSelectDome;
    this.domeHitMeshes = [];

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf3efe8);
    this.scene.fog = new THREE.Fog(0xf3efe8, 28, 64);

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 140);
    this.camera.position.set(7.5, 5.8, 9.2);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.minDistance = 2.5;
    this.controls.maxDistance = 38;
    this.controls.target.set(0, 1.5, 0);

    this._setupLights();
    this._setupGround();

    this.modelGroup = new THREE.Group();
    this.scene.add(this.modelGroup);

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = new THREE.Vector2();
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    });
    this.renderer.domElement.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist < 5) this._handleClick(e);
    });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this._animating = true;
    this._loop();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xd8cbb8, 0.88);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5e4, 1.32);
    sun.position.set(11, 17, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 48;
    const d = 13;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xe2e8f0, 0.44);
    fill.position.set(-10, 8, -9);
    this.scene.add(fill);
  }

  _setupGround() {
    const groundGeo = new THREE.CircleGeometry(32, 96);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xece6dc,
      roughness: 0.96,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    ground.position.y = -0.003;
    this.scene.add(ground);

    const ringMat = new THREE.LineBasicMaterial({
      color: 0xd5cbbe,
      transparent: true,
      opacity: 0.6,
    });
    for (const r of [2, 4, 6, 8, 10, 12]) {
      const pts = [];
      const segs = 96;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.003, Math.sin(a) * r));
      }
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
    }

    const axisMat = new THREE.LineBasicMaterial({
      color: 0xcbc0b0,
      transparent: true,
      opacity: 0.45,
    });
    this.scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-13, 0.003, 0),
          new THREE.Vector3(13, 0.003, 0),
        ]),
        axisMat
      )
    );
    this.scene.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0.003, -13),
          new THREE.Vector3(0, 0.003, 13),
        ]),
        axisMat
      )
    );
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

  update(clusterData, options = {}) {
    const {
      selectedDomeId = null,
      showCourses = true,
      showWire = false,
      showPlaster = false,
      showWoodFrames = true,
      woodFrameMode = 'formwork',
      showCompass = false,
      sectionCut = false,
      visibleCourseLimit = null,
    } = options;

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

    const activeEntry =
      clusterData.domes.find((d) => d.dome.id === selectedDomeId) || clusterData.domes[0];
    const cutZ = sectionCut ? (activeEntry ? activeEntry.dome.z : 0) : null;
    this.controls.maxPolarAngle = sectionCut ? Math.PI * 0.54 : Math.PI * 0.495;

    const { b, h } = clusterData.bag;

    const bagMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    });

    const plasterMat = new THREE.MeshStandardMaterial({
      color: 0xefe9df,
      roughness: 0.88,
      metalness: 0.0,
      transparent: showCourses,
      opacity: showCourses ? 0.56 : 1.0,
      side: THREE.DoubleSide,
    });

    const wireMat = new THREE.LineBasicMaterial({
      color: 0x6e5d4f,
      transparent: true,
      opacity: 0.78,
    });

    for (const entry of clusterData.domes) {
      const { dome, domeIndex, courses, openings, porch, wireStrands } = entry;
      const isSelected = dome.id === selectedDomeId;

      const activeCourses = courses
        .filter((c) => {
          if (c.isFoundation) return sectionCut;
          if (visibleCourseLimit !== null && c.index >= visibleCourseLimit) return false;
          return true;
        })
        .map((c) => {
          if (cutZ === null) return c;
          return {
            ...c,
            segments: clipSegmentsToHalfSpaceZ(c.segments, dome.z, c.rCenter, cutZ),
          };
        })
        .filter((c) => c.segments.length > 0);

      // 1. Pillowed Earthbag Courses with solid end-caps at openings & section plane
      if (showCourses && activeCourses.length > 0) {
        const bagGeo = buildDomeCoursesGeometry(
          dome,
          domeIndex,
          activeCourses,
          porch,
          b,
          h,
          visibleCourseLimit,
          cutZ
        );
        if (bagGeo) {
          const mesh = new THREE.Mesh(bagGeo, bagMat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.domeId = dome.id;
          this.modelGroup.add(mesh);
          this.domeHitMeshes.push(mesh);
        }
      }

      // 2. Smooth Lime Plaster Shell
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

      // 3. Barbed Wire (single or double strand per Khalili diameter rule)
      if (showWire && activeCourses.length > 0) {
        const wireGeo = buildBarbedWireGeometry(dome, activeCourses, b, h, wireStrands);
        if (wireGeo) {
          this.modelGroup.add(new THREE.LineSegments(wireGeo, wireMat));
        }
      }

      // 3.5. Khalili Wooden Door & Window Frames / Reusable Arch Formwork
      if (showWoodFrames && openings && openings.length > 0) {
        const maxBuiltZ = visibleCourseLimit !== null ? visibleCourseLimit * h : null;
        const woodGroup = buildDomeWoodFrames(dome, openings, {
          mode: woodFrameMode,
          maxBuiltZ,
          cutZ,
        });
        if (woodGroup) {
          this.modelGroup.add(woodGroup);
        }
      }

      // 4. Selection ground ring & polar orbit guide in cluster mode
      if (isSelected && clusterData.domes.length > 1) {
        const yRing = (dome.y ?? 0) + 0.012;
        const rSel = dome.diameter / 2 + b + 0.16;
        const pts = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          const pz = dome.z + Math.sin(a) * rSel;
          if (cutZ !== null && pz > cutZ + 0.02) continue;
          pts.push(new THREE.Vector3(dome.x + Math.cos(a) * rSel, yRing, pz));
        }
        if (pts.length > 1) {
          const selMat = new THREE.LineBasicMaterial({ color: 0xa85a3a });
          this.modelGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), selMat));
        }

        // If this is an attached buttress apse, draw polar center-to-center orbit vector & circle around host
        if (dome.role === 'apse' && dome.parentId) {
          const hostEntry = clusterData.domes.find((e) => e.dome.id === dome.parentId);
          if (hostEntry) {
            const host = hostEntry.dome;
            const orbitR = dome.orbitDist ?? Math.hypot(dome.x - host.x, dome.z - host.z);
            const orbitMat = new THREE.LineDashedMaterial({
              color: 0xa85a3a,
              dashSize: 0.14,
              gapSize: 0.1,
              transparent: true,
              opacity: 0.72,
              depthTest: false,
            });
            const vecGeo = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(host.x, yRing + 0.01, host.z),
              new THREE.Vector3(dome.x, yRing + 0.01, dome.z),
            ]);
            const vecLine = new THREE.Line(vecGeo, orbitMat);
            vecLine.computeLineDistances();
            vecLine.renderOrder = 11;
            this.modelGroup.add(vecLine);

            const circlePts = [];
            for (let i = 0; i <= 72; i++) {
              const a = (i / 72) * Math.PI * 2;
              circlePts.push(
                new THREE.Vector3(
                  host.x + Math.cos(a) * orbitR,
                  yRing + 0.005,
                  host.z + Math.sin(a) * orbitR
                )
              );
            }
            const orbitCircle = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(circlePts),
              new THREE.LineBasicMaterial({
                color: 0xa85a3a,
                transparent: true,
                opacity: 0.28,
              })
            );
            this.modelGroup.add(orbitCircle);
          }
        }
      }

      // 5. Khalili Double-Compass Drafting Overlay (Height Compass + live Center Compass)
      if (showCompass && (isSelected || clusterData.domes.length === 1)) {
        const aboveVisible = activeCourses.filter((c) => !c.isFoundation);
        const topCourse = aboveVisible.length > 0 ? aboveVisible[aboveVisible.length - 1] : null;
        this.modelGroup.add(buildCompassOverlay(dome, b, topCourse));
      }
    }

    // Section plane dashed line on ground
    if (cutZ !== null) {
      const cutLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-10, 0.014, cutZ),
        new THREE.Vector3(10, 0.014, cutZ),
      ]);
      const cutLineMat = new THREE.LineDashedMaterial({
        color: 0xa85a3a,
        dashSize: 0.24,
        gapSize: 0.14,
      });
      const cutLine = new THREE.Line(cutLineGeo, cutLineMat);
      cutLine.computeLineDistances();
      this.modelGroup.add(cutLine);
    }
  }

  setCameraPreset(preset, clusterData) {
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
        this.camera.position.set(cx, dist * 1.48, cz + 0.01);
        this.controls.target.set(cx, 0, cz);
        break;
      case 'elev':
        this.camera.position.set(cx, midY + 0.2, cz + dist * 1.25);
        this.controls.target.set(cx, midY, cz);
        break;
      case 'section':
        this.camera.position.set(cx, midY + 0.12, cz + dist * 1.15);
        this.controls.target.set(cx, midY * 0.88, cz);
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
 * Geometrically clip circular arc segments to the half-space Z <= cutZ.
 * Produces clean exact cut boundaries so every sliced bag receives a solid cross-section cap!
 */
function clipSegmentsToHalfSpaceZ(segments, domeZ, rCenter, cutZ) {
  const s = (cutZ - domeZ) / Math.max(0.01, rCenter);
  if (s >= 1) return segments; // entire ring is behind cutZ -> keep all
  if (s <= -1) return []; // entire ring is in front of cutZ -> clip all

  // sin(theta) <= s holds for theta in [PI - alpha, 2*PI + alpha], where alpha = asin(s)
  const alpha = Math.asin(s);
  const keepStart = Math.PI - alpha;
  const keepEnd = Math.PI * 2 + alpha;

  const out = [];
  for (const seg of segments) {
    // Check intersection with shifted copies of [keepStart, keepEnd]
    for (const shift of [-Math.PI * 2, 0, Math.PI * 2]) {
      const a0 = Math.max(seg.startAngle, keepStart + shift);
      const a1 = Math.min(seg.endAngle, keepEnd + shift);
      if (a1 - a0 > 0.015) {
        const isCutStart = Math.abs(a0 - (keepStart + shift)) < 1e-4;
        const isCutEnd = Math.abs(a1 - (keepEnd + shift)) < 1e-4;
        out.push({
          startAngle: a0,
          endAngle: a1,
          isFullRing: false,
          isCutStart,
          isCutEnd,
        });
      }
    }
  }
  return out;
}

/**
 * Build merged pillowed earthbag BufferGeometry for one dome + its entry vault/buttress.
 */
function buildDomeCoursesGeometry(dome, domeIndex, courses, porch, b, h, visibleCourseLimit, cutZ) {
  const positions = [];
  const colors = [];
  const indices = [];

  // Microscopic radial/vertical offset per dome to eliminate Z-fighting in solid wall junctions
  const eps = (domeIndex % 7) * 0.0018;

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
  const cutCapColor = new THREE.Color(0xc59a7a); // Crisp architectural section poché tint

  for (const course of courses) {
    if (course.isFoundation) {
      baseColor.setHex(0x9e9284);
    } else {
      const shade = ((course.index * 37) % 11) / 11;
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
          const r = course.rCenter + dr + eps;
          positions.push(dome.x + r * cosT, course.zMid + dy + eps * 0.5, dome.z + r * sinT);
          const groove = Math.abs(dy) > hh * 0.85 ? 0.92 : 1.0;
          colors.push(baseColor.r * groove, baseColor.g * groove, baseColor.b * groove);
        }
      }

      for (let s = 0; s < steps; s++) {
        const row0 = baseVert + s * P;
        const row1 = baseVert + (s + 1) * P;
        for (let p = 0; p < P; p++) {
          const pn = (p + 1) % P;
          indices.push(row0 + p, row1 + p, row1 + pn, row0 + p, row1 + pn, row0 + pn);
        }
      }

      // Solid end caps (with warm architectural poché tint when sliced by section cut!)
      if (!seg.isFullRing) {
        addRingEndCap(
          positions,
          colors,
          indices,
          profile,
          dome.x,
          dome.z,
          course.rCenter + eps,
          course.zMid + eps * 0.5,
          seg.startAngle,
          false,
          seg.isCutStart ? cutCapColor : baseColor.clone().multiplyScalar(0.92)
        );
        addRingEndCap(
          positions,
          colors,
          indices,
          profile,
          dome.x,
          dome.z,
          course.rCenter + eps,
          course.zMid + eps * 0.5,
          seg.endAngle,
          true,
          seg.isCutEnd ? cutCapColor : baseColor.clone().multiplyScalar(0.92)
        );
      }
    }
  }

  // Entry Vault or Stepped Buttress Walls (skip if entirely in front of section cut)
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
        const x0 = dome.x + dirX * porch.rStart + perpX * lat;
        const z0 = dome.z + dirZ * porch.rStart + perpZ * lat;
        const x1 = dome.x + dirX * (porch.rStart + pc.depth) + perpX * lat;
        const z1 = dome.z + dirZ * (porch.rStart + pc.depth) + perpZ * lat;

        if (cutZ !== null && z0 > cutZ && z1 > cutZ) continue;
        addStraightBagSegment(
          positions,
          colors,
          indices,
          profile,
          x0,
          z0,
          x1,
          z1,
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

function addRingEndCap(positions, colors, indices, profile, dx, dz, rCenter, yMid, angle, flip, capColor) {
  const P = profile.length;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const centerIdx = positions.length / 3;

  positions.push(dx + rCenter * cosA, yMid, dz + rCenter * sinA);
  colors.push(capColor.r, capColor.g, capColor.b);

  const ringStart = positions.length / 3;
  for (let p = 0; p < P; p++) {
    const [dr, dy] = profile[p];
    const r = rCenter + dr;
    positions.push(dx + r * cosA, yMid + dy, dz + r * sinA);
    colors.push(capColor.r, capColor.g, capColor.b);
  }

  for (let p = 0; p < P; p++) {
    const pn = (p + 1) % P;
    if (flip) indices.push(centerIdx, ringStart + pn, ringStart + p);
    else indices.push(centerIdx, ringStart + p, ringStart + pn);
  }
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

function buildBarbedWireGeometry(dome, courses, b, h, wireStrands = 2) {
  const pts = [];
  const wireOffsets = wireStrands === 1 ? [0] : [-b * 0.24, b * 0.24];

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

function buildPlasterShellGeometry(dome, courses, b, h) {
  const above = courses.filter((c) => !c.isFoundation);
  if (above.length < 2) return null;

  const positions = [];
  const indices = [];
  const offsetOut = 0.025;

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
 * Khalili Two-Chain Lancet Dome Compass overlay:
 * - Red dashed arcs: Height Compass (H) anchored at outer perimeter
 * - Dark ink solid ray: Center Compass (C) from center stake at springline to current top course!
 */
function buildCompassOverlay(dome, b, topCourse) {
  const group = new THREE.Group();
  const phi = dome.diameter;
  const r0 = phi / 2;
  const yBase = dome.y ?? 0;
  const springZ = yBase + (dome.springlineZ ?? 0);

  const heightMat = new THREE.LineDashedMaterial({
    color: 0xa85a3a,
    dashSize: 0.14,
    gapSize: 0.09,
    transparent: true,
    opacity: 0.85,
    depthTest: false,
  });

  const centerMat = new THREE.LineBasicMaterial({
    color: 0x1f1d1a,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
  });

  group.renderOrder = 10;

  if (dome.archType === 'pointed' || dome.archType === 'equilateral') {
    const dPrime = dome.archType === 'equilateral' ? 0 : dome.curvatureOffset ?? b;
    const Ra = phi + dPrime;
    const anchorOffset = r0 + dPrime;
    const apexAngle = Math.acos(Math.min(1, anchorOffset / Ra));

    for (const sign of [-1, 1]) {
      const anchorX = dome.x - sign * anchorOffset;
      const pts = [];
      for (let i = 0; i <= 48; i++) {
        const ang = (i / 48) * apexAngle;
        pts.push(new THREE.Vector3(anchorX + sign * Ra * Math.cos(ang), springZ + Ra * Math.sin(ang), dome.z));
      }
      const arcLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), heightMat);
      arcLine.computeLineDistances();
      group.add(arcLine);

      // Height Compass chain straight line to current top course (on right side)
      if (sign === 1 && topCourse) {
        const hRay = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(anchorX, springZ, dome.z),
            new THREE.Vector3(dome.x + topCourse.rIn, topCourse.zMid, dome.z),
          ]),
          heightMat
        );
        hRay.computeLineDistances();
        group.add(hRay);
      }
    }
  }

  // Center Compass chain ray from center stake (dome.x, springZ, dome.z) to topCourse inner midline
  if (topCourse) {
    const cRay = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(dome.x, springZ, dome.z),
        new THREE.Vector3(dome.x + topCourse.rIn, topCourse.zMid, dome.z),
      ]),
      centerMat
    );
    group.add(cRay);
  }

  // Springline horizontal reference & center vertical axis
  const axisLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(dome.x, Math.min(0, springZ), dome.z),
      new THREE.Vector3(dome.x, springZ + phi * 1.12, dome.z),
    ]),
    heightMat
  );
  axisLine.computeLineDistances();
  group.add(axisLine);

  return group;
}
