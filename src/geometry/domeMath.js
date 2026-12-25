/**
 * SuperAdobe & Earthbag Geometry, Multi-Dome Cluster Intersection,
 * and Structural Verification Engine.
 *
 * Mathematical basis:
 * - Canadell, Blanco & Cavalaro (2016), "Comprehensive design method for
 *   earthbag and superadobe structures", Materials and Design 96, 270-282.
 * - Nader Khalili / CalEarth double-compass pointed arch & sewn Eco-Dome rules.
 */

export const MATERIAL_DEFAULTS = {
  density: 19.0, // kN/m³ (Table 7: D = 19 kN/m³)
  kp: 2.4, // Lateral earth pressure coefficient (Table 7)
  eAdobe: 10000, // kN/m²
  fAdobe: 2000, // kN/m² (Table 1)
  fGround: 200, // kN/m² (Table 3)
  cBw: 5.5, // kN/m² barbed wire cohesion (Table 1)
  muBags: 0.67, // Static friction coefficient with barbed wire (Table 1)
  tBag: 10.0, // kN/m tensile strength of bag (Table 1)
  tTear: 0.14, // kN tear strength (Table 1)
};

/**
 * Derive compacted bag width (b) and course height (h) from flat bag width (B).
 * Matches Canadell Table 7: B = 0.50 m -> b = 0.355 m, h = 0.145 m (b + h = B).
 */
export function getBagDimensions(flatWidthCm) {
  const B = flatWidthCm / 100; // meters
  const b = +(B * 0.71).toFixed(4);
  const h = +(B * 0.29).toFixed(4);
  // Cross-sectional area of a compacted pillow-shaped bag (elliptical edges)
  const crossSectionArea = b * h * 0.915;
  return { B, b, h, crossSectionArea };
}

/**
 * Compute dome apex height above springline (wall top) for a given arch profile.
 */
export function getDomeArchHeight(dome, b) {
  const phi = dome.diameter;
  const r0 = phi / 2;

  switch (dome.archType) {
    case 'equilateral': {
      // Special case of pointed arch with d' = 0: Ra = phi
      return Math.sqrt(Math.max(0.01, phi * phi - r0 * r0));
    }
    case 'pointed': {
      // Canadell Eq. (11)-(12): Ra = phi + d', center at -(phi/2 + d')
      // When d' = b (Khalili standard), Ra = phi + b
      const dPrime = dome.curvatureOffset ?? b;
      const Ra = phi + dPrime;
      const offset = r0 + dPrime;
      return Math.sqrt(Math.max(0.01, Ra * Ra - offset * offset));
    }
    case 'parabolic':
    case 'elliptic': {
      // User controls height ratio relative to diameter (default ~0.95)
      return phi * (dome.heightRatio ?? 0.95);
    }
    default:
      return Math.sqrt(Math.max(0.01, phi * phi - r0 * r0));
  }
}

/**
 * Evaluate inner radius x(z) at height z above springline (z >= 0).
 * Returns null if z is above the apex.
 */
export function evalArchInnerRadius(dome, b, zAboveSpring) {
  const phi = dome.diameter;
  const r0 = phi / 2;
  const H = getDomeArchHeight(dome, b);

  if (zAboveSpring < 0) return r0;
  if (zAboveSpring > H) return null;

  switch (dome.archType) {
    case 'equilateral': {
      const val = phi * phi - zAboveSpring * zAboveSpring;
      if (val <= 0) return null;
      return Math.max(0, Math.sqrt(val) - r0);
    }
    case 'pointed': {
      const dPrime = dome.curvatureOffset ?? b;
      const Ra = phi + dPrime;
      const offset = r0 + dPrime;
      const val = Ra * Ra - zAboveSpring * zAboveSpring;
      if (val <= 0) return null;
      return Math.max(0, Math.sqrt(val) - offset);
    }
    case 'parabolic': {
      // Canadell Eq. (13): x = (phi / 2) * sqrt(1 - z / H)
      const ratio = 1 - zAboveSpring / H;
      if (ratio <= 0) return 0;
      return r0 * Math.sqrt(ratio);
    }
    case 'elliptic': {
      // Canadell Eq. (14): x = (phi / 2) * sqrt(1 - (z / H)^2)
      const t = zAboveSpring / H;
      const ratio = 1 - t * t;
      if (ratio <= 0) return 0;
      return r0 * Math.sqrt(ratio);
    }
    default:
      return r0;
  }
}

/**
 * Evaluate a dome's inner and outer radii at any world elevation z (z=0 is ground level).
 * Returns { rIn, rCenter, rOut, isFoundation, isWall } or null if outside vertical bounds.
 */
export function getDomeRadiiAtZ(dome, bag, z) {
  const { b, h } = bag;
  const foundationDepth = (dome.foundationRows ?? 3) * h;
  const wallHeight = dome.wallHeight ?? 0;

  if (z < -foundationDepth - 1e-4) return null;

  // Foundation courses (below ground, slightly wider buttress footing optional)
  if (z < 0) {
    const rIn = dome.diameter / 2;
    return {
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      isFoundation: true,
      isWall: false,
    };
  }

  // Straight cylindrical stem wall
  if (z <= wallHeight) {
    const rIn = dome.diameter / 2;
    return {
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      isFoundation: false,
      isWall: true,
    };
  }

  // Dome arch section
  const zAbove = z - wallHeight;
  const rIn = evalArchInnerRadius(dome, b, zAbove);
  if (rIn === null) return null;

  const minRadius = dome.closedTop ? 0.04 : Math.max(0.12, dome.oculusRadius ?? 0.35);
  if (rIn < minRadius - 1e-4) return null;

  return {
    rIn,
    rCenter: rIn + b / 2,
    rOut: rIn + b,
    isFoundation: false,
    isWall: false,
  };
}

/**
 * Generate the raw courses for a single dome (before multi-dome & opening clipping).
 */
export function generateDomeCourses(dome, bag) {
  const { b, h } = bag;
  const foundationRows = dome.foundationRows ?? 3;
  const wallHeight = dome.wallHeight ?? 0;
  const archH = getDomeArchHeight(dome, b);
  const minRadius = dome.closedTop ? 0.04 : Math.max(0.12, dome.oculusRadius ?? 0.35);

  const courses = [];

  // Foundation courses (negative indices: -foundationRows .. -1)
  for (let i = -foundationRows; i < 0; i++) {
    const zBottom = i * h;
    const zMid = zBottom + h / 2;
    const rIn = dome.diameter / 2;
    courses.push({
      index: i,
      zBottom,
      zMid,
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      isFoundation: true,
      isWall: false,
    });
  }

  // Above-grade courses (indices 0, 1, 2, ...)
  const maxCourses = Math.ceil((wallHeight + archH) / h) + 2;
  for (let i = 0; i < maxCourses; i++) {
    const zBottom = i * h;
    const zMid = zBottom + h / 2;
    if (zBottom < wallHeight) {
      const rIn = dome.diameter / 2;
      courses.push({
        index: i,
        zBottom,
        zMid,
        rIn,
        rCenter: rIn + b / 2,
        rOut: rIn + b,
        isFoundation: false,
        isWall: true,
      });
    } else {
      const zAbove = zMid - wallHeight;
      const rIn = evalArchInnerRadius(dome, b, zAbove);
      if (rIn === null || rIn < minRadius) break;
      courses.push({
        index: i,
        zBottom,
        zMid,
        rIn,
        rCenter: rIn + b / 2,
        rOut: rIn + b,
        isFoundation: false,
        isWall: false,
      });
    }
  }

  return courses;
}

/**
 * Normalize angle to [-PI, PI]
 */
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Check if a point (angle theta on course) is inside a door or window opening of this dome.
 */
function isInsideOpening(dome, course, theta) {
  if (course.isFoundation) return false;
  const z = course.zMid;

  // Primary door opening (pointed arch head matching SuperAdobe construction)
  if (dome.hasDoor) {
    const doorAngleRad = ((dome.doorAngle ?? 0) * Math.PI) / 180;
    const doorW = dome.doorWidth ?? 0.95;
    const doorH = dome.doorHeight ?? 1.95;
    if (z >= 0 && z < doorH) {
      // Pointed/arched door profile: straight jambs up to 62% of doorH, then arch narrowing to apex
      const springZ = doorH * 0.62;
      let halfW = doorW / 2;
      if (z > springZ) {
        const t = (z - springZ) / (doorH - springZ);
        // Smooth pointed arch taper
        halfW = (doorW / 2) * Math.sqrt(Math.max(0, 1 - t * t));
      }
      const angularHalfW = halfW / Math.max(0.3, course.rCenter);
      if (Math.abs(angleDiff(theta, doorAngleRad)) < angularHalfW) {
        return true;
      }
    }
  }

  // Optional arched windows
  const winCount = dome.windowCount ?? 0;
  if (winCount > 0) {
    const winSill = 0.95;
    const winH = 0.72;
    const winW = 0.56;
    if (z > winSill && z < winSill + winH) {
      const doorAngleRad = ((dome.doorAngle ?? 0) * Math.PI) / 180;
      const t = (z - winSill) / winH;
      // Arched window top
      let halfW = winW / 2;
      if (t > 0.55) {
        const u = (t - 0.55) / 0.45;
        halfW = (winW / 2) * Math.sqrt(Math.max(0, 1 - u * u));
      }
      const angularHalfW = halfW / Math.max(0.3, course.rCenter);

      for (let w = 0; w < winCount; w++) {
        // Distribute windows evenly opposite/around the door
        const step = (Math.PI * 2) / (winCount + 1);
        const winAngle = doorAngleRad + step * (w + 1);
        if (Math.abs(angleDiff(theta, winAngle)) < angularHalfW) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Compute full cluster geometry with clean multi-dome interlocking intersections.
 *
 * Solves the common multi-dome problem:
 * 1. Any course segment falling inside ANOTHER dome's interior void is completely removed,
 *    creating a clean, unobstructed pointed-arch portal between connected domes.
 * 2. Where two walls overlap, courses cleanly interlock along the radical axis (power seam)
 *    with alternating course parity (sewn courses), preventing Z-fighting and awkward stubs.
 */
export function computeClusterGeometry(state) {
  const bag = getBagDimensions(state.bagWidthCm);
  const { b, h, crossSectionArea } = bag;
  const SAMPLES = 160;
  const dTheta = (Math.PI * 2) / SAMPLES;

  // Step 1: Generate raw courses for all domes
  const rawDomes = state.domes.map((dome, idx) => {
    const courses = generateDomeCourses(dome, bag);
    const aboveCourses = courses.filter((c) => !c.isFoundation);
    const totalHeight =
      aboveCourses.length > 0
        ? aboveCourses[aboveCourses.length - 1].zBottom + h
        : 0;
    return {
      dome,
      domeIndex: idx,
      courses,
      totalHeight,
      aboveCourseCount: aboveCourses.length,
    };
  });

  // Step 2: Clip each dome's courses against openings & neighboring domes
  let totalSackLength = 0;
  let totalAboveSackLength = 0;
  let maxClusterHeight = 0;
  let maxAboveCourses = 0;

  const processedDomes = rawDomes.map((entry, idxA) => {
    const { dome: domeA, courses } = entry;
    maxClusterHeight = Math.max(maxClusterHeight, entry.totalHeight);
    maxAboveCourses = Math.max(maxAboveCourses, entry.aboveCourseCount);

    let domeSackLen = 0;
    let domeAboveSackLen = 0;

    const clippedCourses = courses.map((course) => {
      const keep = new Array(SAMPLES).fill(true);

      for (let s = 0; s < SAMPLES; s++) {
        const theta = s * dTheta;

        // 1. Check own openings
        if (isInsideOpening(domeA, course, theta)) {
          keep[s] = false;
          continue;
        }

        // World coordinates of inner, center, and outer points of this bag segment
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const cx = domeA.x + course.rCenter * cosT;
        const cz = domeA.z + course.rCenter * sinT;
        const ix = domeA.x + course.rIn * cosT;
        const iz = domeA.z + course.rIn * sinT;

        // 2. Check against every other dome B
        for (let idxB = 0; idxB < rawDomes.length; idxB++) {
          if (idxB === idxA) continue;
          const domeB = rawDomes[idxB].dome;
          const radiiB = getDomeRadiiAtZ(domeB, bag, course.zMid);
          if (!radiiB) continue;

          const dxC = cx - domeB.x;
          const dzC = cz - domeB.z;
          const distC = Math.hypot(dxC, dzC);

          const dxI = ix - domeB.x;
          const dzI = iz - domeB.z;
          const distI = Math.hypot(dxI, dzI);

          // Rule A: Never protrude into another dome's interior void (clean open portal!)
          // Only apply above foundation so foundation rings remain continuous underground
          if (!course.isFoundation) {
            if (distC < radiiB.rIn + b * 0.08 || distI < radiiB.rIn - 0.02) {
              keep[s] = false;
              break;
            }
          }

          // Rule B: Wall-to-wall overlap zone -> watertight alternating sewn seam
          // Compare signed distance to each dome's wall centerline so exactly one dome owns the overlap
          if (distC < radiiB.rOut - 0.015) {
            const sign = idxA < idxB ? 1 : -1;
            const parityBias = (course.index % 2 === 0 ? 1 : -1) * sign * (b * 0.06);
            if (distC < radiiB.rCenter + parityBias) {
              keep[s] = false;
              break;
            }
          }
        }
      }

      // Extract contiguous kept arcs
      const segments = [];
      let allKept = true;
      for (let s = 0; s < SAMPLES; s++) {
        if (!keep[s]) {
          allKept = false;
          break;
        }
      }

      if (allKept) {
        segments.push({ startAngle: 0, endAngle: Math.PI * 2, isFullRing: true });
      } else {
        // Find first false index to avoid splitting a wrap-around arc
        let firstFalse = keep.indexOf(false);
        let inSeg = false;
        let segStart = 0;

        for (let offset = 0; offset <= SAMPLES; offset++) {
          const s = (firstFalse + offset) % SAMPLES;
          const isKept = offset < SAMPLES ? keep[s] : false;

          if (isKept && !inSeg) {
            inSeg = true;
            segStart = firstFalse + offset;
          } else if (!isKept && inSeg) {
            inSeg = false;
            const segEnd = firstFalse + offset;
            // Filter tiny slivers (< 2 samples)
            if (segEnd - segStart >= 2) {
              segments.push({
                startAngle: segStart * dTheta,
                endAngle: segEnd * dTheta,
                isFullRing: false,
              });
            }
          }
        }
      }

      // Sum arc length for this course
      let courseLen = 0;
      for (const seg of segments) {
        courseLen += course.rCenter * (seg.endAngle - seg.startAngle);
      }
      domeSackLen += courseLen;
      if (!course.isFoundation) domeAboveSackLen += courseLen;

      return {
        ...course,
        segments,
        arcLength: courseLen,
      };
    });

    // Optional arched doorway porch on this dome
    let porch = null;
    if (domeA.hasDoor && domeA.hasPorch) {
      porch = computePorchGeometry(domeA, bag);
      domeSackLen += porch.sackLength;
      domeAboveSackLen += porch.sackLength;
    }

    totalSackLength += domeSackLen;
    totalAboveSackLength += domeAboveSackLen;

    // Structural verification (Canadell et al. 2016)
    const structural = verifyDomeStructure(domeA, bag, clippedCourses);

    return {
      ...entry,
      courses: clippedCourses,
      porch,
      sackLength: domeSackLen,
      aboveSackLength: domeAboveSackLen,
      structural,
    };
  });

  // Step 3: Exact Union Interior Floor Area via 2D grid integration (no double counting!)
  const interiorArea = computeClusterUnionArea(state.domes);

  // Step 4: Material quantities
  const compactedFillM3 = totalSackLength * crossSectionArea;
  const looseFillM3 = compactedFillM3 * 1.3; // ~30% compaction factor
  const barbedWireM = totalAboveSackLength * 2; // Double strand between courses

  // Overall cluster safety factor = minimum across all domes
  let minSF = Infinity;
  let worstStructural = null;
  for (const pd of processedDomes) {
    if (pd.structural.safetyFactor < minSF) {
      minSF = pd.structural.safetyFactor;
      worstStructural = pd.structural;
    }
  }

  return {
    bag,
    domes: processedDomes,
    metrics: {
      maxHeight: maxClusterHeight,
      interiorArea,
      maxAboveCourses,
      foundationRows: state.domes[0]?.foundationRows ?? 3,
      totalCoursesSum: processedDomes.reduce((acc, d) => acc + d.aboveCourseCount, 0),
      totalSackLength,
      compactedFillM3,
      looseFillM3,
      barbedWireM,
      safetyFactor: Number.isFinite(minSF) ? minSF : 1.5,
      structuralStatus: worstStructural?.status ?? 'stable',
      structuralNote: worstStructural?.note ?? '结构稳定',
    },
  };
}

/**
 * Compute an arched SuperAdobe entry porch extending from a dome's doorway.
 */
function computePorchGeometry(dome, bag) {
  const { b, h } = bag;
  const depth = dome.porchDepth ?? 1.1;
  const doorW = dome.doorWidth ?? 0.95;
  const doorH = dome.doorHeight ?? 1.95;
  const doorAngleRad = ((dome.doorAngle ?? 0) * Math.PI) / 180;
  const rBaseOut = dome.diameter / 2 + b;

  const courses = [];
  const numCourses = Math.ceil((doorH + b * 0.6) / h);
  let sackLength = 0;

  let closedRidge = false;
  for (let i = 0; i < numCourses + 2; i++) {
    const zBottom = i * h;
    const zMid = zBottom + h / 2;
    const springZ = doorH * 0.62;

    if (zMid <= springZ) {
      const halfClear = doorW / 2 + b / 2;
      courses.push({
        index: i,
        zBottom,
        zMid,
        type: 'walls',
        halfSpan: halfClear,
        depth,
      });
      sackLength += depth * 2;
    } else {
      const t = Math.min(1, (zMid - springZ) / Math.max(0.2, doorH - springZ));
      const halfClear = (doorW / 2) * Math.sqrt(Math.max(0, 1 - t * t)) + b * 0.35;
      if (t >= 0.96 || halfClear <= b * 0.55) {
        courses.push({
          index: i,
          zBottom,
          zMid,
          type: 'ridge',
          halfSpan: 0,
          depth,
        });
        sackLength += depth;
        closedRidge = true;
        break;
      } else {
        courses.push({
          index: i,
          zBottom,
          zMid,
          type: 'walls',
          halfSpan: halfClear,
          depth,
        });
        sackLength += depth * 2;
      }
    }
  }
  if (!closedRidge && courses.length > 0) {
    const last = courses[courses.length - 1];
    courses.push({
      index: last.index + 1,
      zBottom: last.zBottom + h,
      zMid: last.zMid + h,
      type: 'ridge',
      halfSpan: 0,
      depth,
    });
    sackLength += depth;
  }

  return {
    doorAngleRad,
    rStart: rBaseOut - b * 0.35,
    depth,
    doorW,
    doorH,
    courses,
    sackLength,
  };
}

/**
 * Compute exact union floor area of all domes (in m²) using deterministic grid sampling.
 */
function computeClusterUnionArea(domes) {
  if (!domes.length) return 0;
  if (domes.length === 1) {
    const r = domes[0].diameter / 2;
    return Math.PI * r * r;
  }

  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const d of domes) {
    const r = d.diameter / 2;
    minX = Math.min(minX, d.x - r);
    maxX = Math.max(maxX, d.x + r);
    minZ = Math.min(minZ, d.z - r);
    maxZ = Math.max(maxZ, d.z + r);
  }

  const N = 160;
  const dx = (maxX - minX) / N;
  const dz = (maxZ - minZ) / N;
  const cellArea = dx * dz;
  let inside = 0;

  for (let ix = 0; ix < N; ix++) {
    const x = minX + (ix + 0.5) * dx;
    for (let iz = 0; iz < N; iz++) {
      const z = minZ + (iz + 0.5) * dz;
      for (let k = 0; k < domes.length; k++) {
        const d = domes[k];
        const r = d.diameter / 2;
        const ddx = x - d.x;
        const ddz = z - d.z;
        if (ddx * ddx + ddz * ddz <= r * r) {
          inside++;
          break;
        }
      }
    }
  }

  return inside * cellArea;
}

/**
 * Structural verification for a SuperAdobe dome based on
 * Canadell, Blanco & Cavalaro (2016), Section 4.2 & 4.3 (Tables 5 & 6, Eqs. 15-51).
 */
export function verifyDomeStructure(dome, bag, courses) {
  const { b, h } = bag;
  const { density, cBw, muBags, fAdobe, tBag, kp } = MATERIAL_DEFAULTS;

  const above = courses.filter((c) => !c.isFoundation);
  if (above.length < 2) {
    return { safetyFactor: 2.0, status: 'stable', note: '结构稳定', minOverlapRatio: 1 };
  }

  const n = above.length;
  // Eq. (23): Weight of each row W_i = gamma_N * 2 * pi * RC_i * b * h
  const W = above.map((c) => density * 2 * Math.PI * c.rCenter * b * h);

  let minSF = Infinity;
  let governingMode = 'stable';
  let minOverlapRatio = 1.0;

  // Evaluate from bottom row to near-top row
  for (let i = 0; i < n - 1; i++) {
    const c = above[i];
    const cAbove = above[i + 1];

    // Effective contact width between consecutive courses (Eqs. 18-19)
    // Inner limit of upper course vs outer limit of lower course
    const overlap = Math.max(0.01, c.rOut - cAbove.rIn);
    const overlapRatio = Math.min(1, overlap / b);
    minOverlapRatio = Math.min(minOverlapRatio, overlapRatio);

    // Effective contact area Eq. (22)
    const AzEf = 2 * Math.PI * c.rCenter * Math.min(b, overlap);

    // Accumulated weight above row i (Eq. 24) & center of gravity (Eqs. 25-26)
    let Wt = 0;
    let sumWR = 0;
    let sumWZ = 0;
    for (let j = i + 1; j < n; j++) {
      Wt += W[j];
      sumWR += W[j] * above[j].rCenter;
      sumWZ += W[j] * above[j].zMid;
    }
    if (Wt <= 0) continue;

    const Xg = sumWR / Wt;
    const Zg = sumWZ / Wt;
    const dZ = Math.max(h * 0.5, Zg - c.zMid);

    // Kern limits (Eqs. 20-21)
    const RklExt = c.rCenter + b / 6;

    // Horizontal radial force required to keep resultant within kern (Eq. 28)
    const FhMax = Math.max(0, (Wt * Math.max(0, RklExt - Xg)) / dZ);

    // Discontinuous vs Continuous row classification (Section 4.3)
    const isContinuous = c.segments.length === 1 && c.segments[0].isFullRing;

    // Vertical axial stress Eq. (34)
    const sigmaV = Wt / Math.max(0.05, AzEf);

    // 1. Adobe compression check (Eq. 47)
    const sfAdobe = fAdobe / Math.max(1, sigmaV * 1.35);

    // 2. Bag burst check (Eq. 50)
    const sfBag = ((2 * kp * tBag) / h) / Math.max(1, sigmaV * 1.35);

    // 3. Slipping check (Eq. 45) — critical for discontinuous rows & upper courses
    const slipResist = cBw * AzEf + Wt * muBags;
    const slipDemand = Math.max(0.01, FhMax * (isContinuous ? 0.45 : 1.0));
    const sfSlip = slipResist / slipDemand;

    // 4. Local roll-over & corbelling geometric coherence (Eq. 43 + overlap stability)
    const sfOverlap = overlapRatio / 0.52;

    const rowSF = Math.min(sfAdobe, sfBag, sfSlip, sfOverlap);
    if (rowSF < minSF) {
      minSF = rowSF;
      if (rowSF === sfOverlap) governingMode = 'overlap';
      else if (rowSF === sfSlip) governingMode = 'slip';
      else if (rowSF === sfAdobe) governingMode = 'adobe';
      else governingMode = 'bag';
    }
  }

  // Clamp display SF to reasonable architectural range
  const sf = Math.max(0.3, Math.min(3.5, minSF));
  let status = 'stable';
  let note = '结构稳定 · 满足叠合与抗滑验算';

  if (sf < 1.0) {
    status = 'critical';
    note =
      governingMode === 'overlap'
        ? '顶部叠合不足 · 建议加宽土袋或增大尖拱曲率'
        : '局部抗滑/倾覆偏低 · 建议加宽土袋或减小直径';
  } else if (sf < 1.25) {
    status = 'caution';
    note = '安全裕度偏紧 · 建议适当加宽土袋或提高尖拱比';
  }

  return {
    safetyFactor: sf,
    status,
    note,
    minOverlapRatio,
  };
}
