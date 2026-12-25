import * as THREE from 'three';

/**
 * Nader Khalili SuperAdobe Wooden Door & Window Structures (3D Builder).
 *
 * Strictly modeled after:
 * Nader Khalili (2008), "Emergency Sandbag Shelter and Eco-Village Manual":
 * - Ch. 1 p. 51–52: Door frame/guide tied into base courses & braced open
 * - Ch. 1 p. 65–67: Deep reusable plywood arch forms (supporting inward dome curve
 *   & outward eyebrow overhang), raised on removal wedges, with internal bracing & handle
 * - Model 4 p. 109–111: Wooden arch forms on wedges; permanent casement option
 * - Model 10 p. 181–183: Lightweight wooden-strip round window & arch drums
 */

/**
 * Build a Three.js Group containing all wooden door & window frames/formwork for one dome.
 * @param {object} dome - Dome config
 * @param {Array} openings - Opening descriptors from getDomeOpenings()
 * @param {object} options - { mode: 'formwork' | 'frame', maxBuiltZ: number|null, cutZ: number|null }
 */
export function buildDomeWoodFrames(dome, openings, { mode = 'formwork', maxBuiltZ = null, cutZ = null } = {}) {
  if (!openings || openings.length === 0) return null;

  const group = new THREE.Group();

  const plywoodMat = new THREE.MeshStandardMaterial({
    color: 0xd2ad7e,
    roughness: 0.8,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const ribWoodMat = new THREE.MeshStandardMaterial({
    color: 0xb18352,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const wedgeWoodMat = new THREE.MeshStandardMaterial({
    color: 0x895c34,
    roughness: 0.78,
    metalness: 0.02,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd4e4e8,
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });

  for (const op of openings) {
    // During step-by-step construction preview, show door form immediately,
    // and show window forms once courses reach the window sill height
    if (maxBuiltZ !== null && op.kind === 'window' && maxBuiltZ < op.zBottom - 0.1) {
      continue;
    }

    // Skip openings in front of the active 3D section cut plane
    const rMidCheck = (op.rInTop + op.rOutBottom) / 2;
    const opWorldZ = dome.z + rMidCheck * Math.sin(op.angle);
    if (cutZ !== null && opWorldZ > cutZ + 0.04) {
      continue;
    }

    // Local frame: X = radial outward from dome center, Y = elevation above dome.y, Z = tangent across width
    const opGroup = new THREE.Group();
    opGroup.position.set(dome.x, dome.y ?? 0, dome.z);
    opGroup.rotation.y = -op.angle;

    if (op.shape === 'round') {
      if (mode === 'formwork') {
        buildRoundWindowFormwork(opGroup, op, { plywoodMat, ribWoodMat, wedgeWoodMat });
      } else {
        buildRoundWindowFrame(opGroup, op, { plywoodMat, ribWoodMat, glassMat });
      }
    } else {
      if (mode === 'formwork') {
        buildArchFormwork(opGroup, op, { plywoodMat, ribWoodMat, wedgeWoodMat });
      } else {
        buildArchPermanentFrame(opGroup, op, { plywoodMat, ribWoodMat, glassMat });
      }
    }

    group.add(opGroup);
  }

  return group.children.length > 0 ? group : null;
}

/**
 * Sample arch profile points in local (u, y) from bottom-left -> spring-left -> crown -> spring-right -> bottom-right.
 */
function sampleArchCurve(op, archSteps = 18) {
  const halfW = op.width / 2;
  const springY = op.zBottom + op.height * (op.springFrac ?? 0.6);
  const archH = op.zTop - springY;
  const pts = [];

  // Left straight jamb (bottom -> spring)
  const jambSteps = 4;
  for (let i = 0; i <= jambSteps; i++) {
    const t = i / jambSteps;
    pts.push({ u: -halfW, y: op.zBottom + t * (springY - op.zBottom) });
  }

  // Curved arch head (left spring -> crown -> right spring)
  for (let i = 1; i < archSteps; i++) {
    const a = Math.PI - (i / archSteps) * Math.PI; // PI -> 0
    const u = Math.cos(a) * halfW;
    const y = springY + Math.sin(a) * archH;
    pts.push({ u, y });
  }

  // Right straight jamb (spring -> bottom)
  for (let i = 0; i <= jambSteps; i++) {
    const t = i / jambSteps;
    pts.push({ u: halfW, y: springY - t * (springY - op.zBottom) });
  }

  return pts;
}

/**
 * Helper to create an extruded flat arch rib (plywood cutout) placed at radial position x = rPos.
 */
function createPlywoodArchRib(op, ribBorder, ribThick, liftY, mat) {
  const halfW = op.width / 2;
  const springY = op.zBottom + op.height * (op.springFrac ?? 0.6);
  const archH = op.zTop - springY;
  const yBase = op.zBottom + liftY;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, yBase);
  shape.lineTo(-halfW, springY);
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    shape.lineTo(Math.cos(a) * halfW, springY + Math.sin(a) * archH);
  }
  shape.lineTo(halfW, yBase);

  // Inner cutout
  const inW = Math.max(0.08, halfW - ribBorder);
  const inArchH = Math.max(0.08, archH - ribBorder);
  shape.lineTo(inW, yBase);
  shape.lineTo(inW, springY);
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    shape.lineTo(Math.cos(a) * inW, springY + Math.sin(a) * inArchH);
  }
  shape.lineTo(-inW, yBase);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: ribThick,
    bevelEnabled: false,
  });
  // Shape is in XY (u, y), extruded along +Z; rotate +90° around Y so Z->X (radial) and X->-Z (tangent)
  geo.rotateY(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Khalili Reusable Wooden Arch Formwork (p. 65, 110, 181):
 * - Deep radial box supporting inward-curving upper courses + outward eyebrow
 * - Raised on removable wooden wedges at bottom
 * - Plywood arch ribs + spaced timber lath strips + internal cross-bracing + removal handle
 */
function buildArchFormwork(parent, op, { plywoodMat, ribWoodMat, wedgeWoodMat }) {
  const wedgeH = 0.045; // Raised 4.5cm on removal wedges (Khalili p. 110)
  const ribThick = 0.022;
  const ribBorder = op.kind === 'door' ? 0.072 : 0.056;
  const slatThick = 0.018;

  // Slight inset (-1.4cm per side) prevents curved dome bag ends from grazing inside the flat wooden slats
  const fitOp = { ...op, width: Math.max(0.28, op.width - 0.028) };

  // Deep form span: catches upper inward-sloping bags & projects outward for eyebrow (Khalili p. 65)
  const rIn = fitOp.rInTop - 0.04;
  const rOut =
    fitOp.kind === 'window'
      ? fitOp.rOutBottom + 0.085
      : Math.max(fitOp.rOutTop + 0.24, fitOp.rOutBottom - 0.14);
  const depth = Math.max(0.38, rOut - rIn);
  const rMid = (rIn + rOut) / 2;

  // 1. Plywood Arch Ribs (inner, outer, and center if deep)
  const ribPositions = depth > 0.62 ? [rIn, rMid - ribThick / 2, rOut - ribThick] : [rIn, rOut - ribThick];
  for (const rPos of ribPositions) {
    const rib = createPlywoodArchRib(fitOp, ribBorder, ribThick, wedgeH, plywoodMat);
    rib.position.x = rPos;
    parent.add(rib);
  }

  // 2. Tight Longitudinal Timber Lath Sheathing wrapping the arch perimeter (Khalili p. 181)
  const curvePts = sampleArchCurve({ ...fitOp, zBottom: fitOp.zBottom + wedgeH }, 18);

  for (let i = 0; i < curvePts.length - 1; i++) {
    const p0 = curvePts[i];
    const p1 = curvePts[i + 1];
    const du = p1.u - p0.u;
    const dy = p1.y - p0.y;
    const len = Math.hypot(du, dy) || 1;
    const nuIn = dy / len;
    const nyIn = -du / len;

    // Subdivide long straight jamb segments into multiple narrow wooden planks (~6 cm each)
    const planks = Math.max(1, Math.round(len / 0.068));
    const subLen = len / planks;
    const slatGeo = new THREE.BoxGeometry(depth, slatThick, subLen * 0.92);
    const rx = -Math.atan2(dy, du);

    for (let k = 0; k < planks; k++) {
      const frac = (k + 0.5) / planks;
      const pu = p0.u + du * frac;
      const py = p0.y + dy * frac;
      const slat = new THREE.Mesh(slatGeo, ribWoodMat);
      slat.position.set(rMid, py + nyIn * (slatThick * 0.5), pu + nuIn * (slatThick * 0.5));
      slat.rotation.x = rx;
      slat.castShadow = true;
      slat.receiveShadow = true;
      parent.add(slat);
    }
  }

  // 3. Base Sill Rails (left & right bottom runner beams resting on wedges)
  const railH = 0.036;
  const railW = 0.05;
  const railGeo = new THREE.BoxGeometry(depth, railH, railW);
  for (const sign of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, ribWoodMat);
    rail.position.set(rMid, fitOp.zBottom + wedgeH + railH / 2, sign * (fitOp.width / 2 - railW / 2 - 0.005));
    rail.castShadow = true;
    parent.add(rail);
  }

  // 4. Bottom Removal Wedges / Shims (2 pairs under each jamb runner — Khalili p. 110)
  const wedgeGeo = new THREE.BoxGeometry(0.11, wedgeH, 0.062);
  const wedgeXs = [rIn + 0.09, rOut - 0.09];
  for (const sign of [-1, 1]) {
    for (const wx of wedgeXs) {
      const wedge = new THREE.Mesh(wedgeGeo, wedgeWoodMat);
      wedge.position.set(wx, fitOp.zBottom + wedgeH / 2, sign * (fitOp.width / 2 - 0.036));
      wedge.castShadow = true;
      parent.add(wedge);
    }
  }

  // 5. Khalili Authentic Formwork Bracing (p. 52, p. 65):
  // - Doorway: single high spreader bar at springline so builders can walk through freely during construction
  // - Window: bottom tie + springline spreader (also serves as pull-out handle on outer face)
  const springY = fitOp.zBottom + fitOp.height * (fitOp.springFrac ?? 0.6);
  const braceW = Math.max(0.12, fitOp.width - ribBorder * 1.4);
  const braceGeo = new THREE.BoxGeometry(0.038, 0.04, braceW);

  if (fitOp.kind === 'door') {
    for (const bx of [rIn + 0.05, rOut - 0.05]) {
      const topSpreader = new THREE.Mesh(braceGeo, ribWoodMat);
      topSpreader.position.set(bx, springY - 0.02, 0);
      topSpreader.castShadow = true;
      parent.add(topSpreader);
    }
  } else {
    const braceYs = [fitOp.zBottom + wedgeH + 0.05, springY - 0.02];
    for (const by of braceYs) {
      for (const bx of [rIn + 0.05, rOut - 0.05]) {
        const brace = new THREE.Mesh(braceGeo, ribWoodMat);
        brace.position.set(bx, by, 0);
        brace.castShadow = true;
        parent.add(brace);
      }
    }
  }
}

/**
 * Permanent Architectural Timber Door / Window Frame (Khalili p. 65, 111):
 * - Follows the curved dome wall smoothly with subtle 5 cm timber rain-eyebrow overhang
 * - Thick solid timber jambs, arch soffit casing, sill board, and recessed sash/mullions
 */
function buildArchPermanentFrame(parent, op, { plywoodMat, ribWoodMat, glassMat }) {
  const frameThick = 0.042;
  const curvePts = sampleArchCurve(op, 20);
  const N = curvePts.length;

  // Build curved-wall-conforming timber arch casing directly as a BufferGeometry
  const positions = [];
  const indices = [];

  for (let i = 0; i < N; i++) {
    const p = curvePts[i];
    const frac = Math.max(0, Math.min(1, (p.y - op.zBottom) / Math.max(0.1, op.height)));
    // Conform smoothly to the dome wall's inward slope with a crisp 5 cm outward drip edge
    const rIn = op.rInBottom + (op.rInTop - op.rInBottom) * frac - 0.025;
    const rOut = op.rOutBottom + (op.rOutTop - op.rOutBottom) * frac + 0.052;

    // Compute inward normal in (u, y) plane
    const prev = curvePts[Math.max(0, i - 1)];
    const next = curvePts[Math.min(N - 1, i + 1)];
    const du = next.u - prev.u;
    const dy = next.y - prev.y;
    const len = Math.hypot(du, dy) || 1;
    // Outward normal is (-dy/len, du/len); inward normal is (dy/len, -du/len)
    const nu = dy / len;
    const ny = -du / len;

    const uOut = p.u;
    const yOut = p.y;
    const uIn = p.u + nu * frameThick;
    const yIn = p.y + ny * frameThick;

    // 4 cross-section corners: 0=(rIn, outer), 1=(rOut, outer), 2=(rOut, inner), 3=(rIn, inner)
    positions.push(
      rIn, yOut, uOut,
      rOut, yOut, uOut,
      rOut, yIn, uIn,
      rIn, yIn, uIn
    );
  }

  for (let i = 0; i < N - 1; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      indices.push(a + k, b + k, b + kn, a + k, b + kn, a + kn);
    }
  }

  const casingGeo = new THREE.BufferGeometry();
  casingGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  casingGeo.setIndex(indices);
  casingGeo.computeVertexNormals();
  const casingMesh = new THREE.Mesh(casingGeo, plywoodMat);
  casingMesh.castShadow = true;
  casingMesh.receiveShadow = true;
  parent.add(casingMesh);

  // Solid Timber Sill / Threshold Board
  const sillDepth = op.rOutBottom - op.rInBottom + 0.08;
  const sillR = (op.rInBottom + op.rOutBottom) / 2 + 0.015;
  const sillH = 0.042;
  const sillGeo = new THREE.BoxGeometry(sillDepth, sillH, op.width + 0.02);
  const sill = new THREE.Mesh(sillGeo, ribWoodMat);
  sill.position.set(sillR, op.zBottom + sillH / 2, 0);
  sill.castShadow = true;
  sill.receiveShadow = true;
  parent.add(sill);

  // Recessed Architectural Sash / Glazing / Transom
  const rSash = (op.rInTop + op.rOutBottom) / 2;
  const springY = op.zBottom + op.height * (op.springFrac ?? 0.6);

  if (op.kind === 'window') {
    // Minimalist timber transom bar at springline + vertical center mullion
    const innerW = Math.max(0.1, op.width - frameThick * 2);
    const trans = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, innerW), ribWoodMat);
    trans.position.set(rSash, springY, 0);
    parent.add(trans);

    const mullH = Math.max(0.1, op.height - frameThick * 1.5);
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.032, mullH, 0.026), ribWoodMat);
    mull.position.set(rSash, op.zBottom + frameThick + mullH / 2 - 0.01, 0);
    parent.add(mull);

    // Subtle arched low-iron glass pane
    const glassShape = new THREE.Shape();
    const gW = innerW / 2;
    const gArchH = op.zTop - springY - frameThick;
    glassShape.moveTo(-gW, op.zBottom + sillH);
    glassShape.lineTo(-gW, springY);
    for (let i = 1; i <= 16; i++) {
      const a = Math.PI - (i / 16) * Math.PI;
      glassShape.lineTo(Math.cos(a) * gW, springY + Math.sin(a) * Math.max(0.05, gArchH));
    }
    glassShape.lineTo(gW, op.zBottom + sillH);
    glassShape.closePath();

    const glassGeo = new THREE.ShapeGeometry(glassShape);
    glassGeo.rotateY(Math.PI / 2);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.x = rSash;
    parent.add(glass);
  } else {
    // Door: recessed arched transom beam at springline + subtle wooden jamb door-stops
    const innerW = Math.max(0.2, op.width - frameThick * 2);
    const transom = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.042, innerW), ribWoodMat);
    transom.position.set(rSash, springY, 0);
    transom.castShadow = true;
    parent.add(transom);

    // Subtle fanlight vertical bar inside arched head
    const fanH = Math.max(0.1, op.zTop - springY - frameThick * 1.2);
    const fanBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, fanH, 0.028), ribWoodMat);
    fanBar.position.set(rSash, springY + fanH / 2, 0);
    parent.add(fanBar);
  }
}

/**
 * Khalili Model 10 Coiled Round Window Wooden Drum Formwork (p. 181–183):
 * Two circular plywood rings + 16 wooden lath strips + internal X-bracing + bottom shims.
 */
function buildRoundWindowFormwork(parent, op, { plywoodMat, ribWoodMat, wedgeWoodMat }) {
  const R = op.radius;
  const ringBorder = 0.048;
  const ringThick = 0.022;
  const rIn = op.rInTop - 0.045;
  const rOut = op.rOutBottom + 0.075;
  const depth = Math.max(0.32, rOut - rIn);
  const rMid = (rIn + rOut) / 2;

  // Circular plywood end rings
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, R, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.06, R - ringBorder), 0, Math.PI * 2, true);
  ringShape.holes.push(hole);

  const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
    depth: ringThick,
    bevelEnabled: false,
    curveSegments: 28,
  });
  ringGeo.rotateY(Math.PI / 2);

  for (const rPos of [rIn, rOut - ringThick]) {
    const ring = new THREE.Mesh(ringGeo, plywoodMat);
    ring.position.set(rPos, op.zCenter, 0);
    ring.castShadow = true;
    ring.receiveShadow = true;
    parent.add(ring);
  }

  // 16 wooden lath strips around the drum perimeter
  const slatCount = 16;
  const slatGeo = new THREE.BoxGeometry(depth, 0.016, 0.048);
  for (let i = 0; i < slatCount; i++) {
    const a = (i / slatCount) * Math.PI * 2;
    const slat = new THREE.Mesh(slatGeo, ribWoodMat);
    const rSlat = R - 0.008;
    slat.position.set(rMid, op.zCenter + Math.sin(a) * rSlat, Math.cos(a) * rSlat);
    slat.rotation.x = -Math.atan2(Math.cos(a), -Math.sin(a));
    slat.castShadow = true;
    parent.add(slat);
  }

  // Internal cross-bracing timbers
  const braceLen = (R - ringBorder * 0.7) * 2;
  const braceGeo = new THREE.BoxGeometry(0.036, 0.032, braceLen);
  for (const rPos of [rIn + 0.04, rOut - 0.04]) {
    const hBar = new THREE.Mesh(braceGeo, ribWoodMat);
    hBar.position.set(rPos, op.zCenter, 0);
    parent.add(hBar);

    const vBar = new THREE.Mesh(braceGeo, ribWoodMat);
    vBar.position.set(rPos, op.zCenter, 0);
    vBar.rotation.x = Math.PI / 2;
    parent.add(vBar);
  }

  // Bottom wooden shims / wedges
  const shimGeo = new THREE.BoxGeometry(0.1, 0.032, 0.055);
  for (const sign of [-1, 1]) {
    const shim = new THREE.Mesh(shimGeo, wedgeWoodMat);
    shim.position.set(rMid, op.zCenter - R + 0.01, sign * 0.12);
    parent.add(shim);
  }
}

/**
 * Permanent Architectural Coiled Round Window Timber Frame:
 * Conforms to the sloped dome wall with recessed circular sash & glass.
 */
function buildRoundWindowFrame(parent, op, { plywoodMat, ribWoodMat, glassMat }) {
  const R = op.radius;
  const frameThick = 0.036;
  const segs = 32;

  const positions = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const sinA = Math.sin(a);
    const cosA = Math.cos(a);
    const frac = (sinA + 1) * 0.5; // 0 at bottom -> 1 at top
    const rIn = op.rInBottom + (op.rInTop - op.rInBottom) * frac - 0.025;
    const rOut = op.rOutBottom + (op.rOutTop - op.rOutBottom) * frac + 0.048;

    const yOut = op.zCenter + sinA * R;
    const uOut = cosA * R;
    const yIn = op.zCenter + sinA * (R - frameThick);
    const uIn = cosA * (R - frameThick);

    positions.push(
      rIn, yOut, uOut,
      rOut, yOut, uOut,
      rOut, yIn, uIn,
      rIn, yIn, uIn
    );
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      indices.push(a + k, b + k, b + kn, a + k, b + kn, a + kn);
    }
  }

  const sleeveGeo = new THREE.BufferGeometry();
  sleeveGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sleeveGeo.setIndex(indices);
  sleeveGeo.computeVertexNormals();
  const sleeveMesh = new THREE.Mesh(sleeveGeo, plywoodMat);
  sleeveMesh.castShadow = true;
  sleeveMesh.receiveShadow = true;
  parent.add(sleeveMesh);

  // Recessed minimalist cross muntin + glass disk
  const rSash = (op.rInTop + op.rOutBottom) / 2;
  const innerR = Math.max(0.08, R - frameThick);
  const barGeo = new THREE.BoxGeometry(0.028, 0.024, innerR * 2);
  const hBar = new THREE.Mesh(barGeo, ribWoodMat);
  hBar.position.set(rSash, op.zCenter, 0);
  parent.add(hBar);

  const vBar = new THREE.Mesh(barGeo, ribWoodMat);
  vBar.position.set(rSash, op.zCenter, 0);
  vBar.rotation.x = Math.PI / 2;
  parent.add(vBar);

  const glassGeo = new THREE.CircleGeometry(innerR, 28);
  glassGeo.rotateY(Math.PI / 2);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(rSash, op.zCenter, 0);
  parent.add(glass);
}
