/**
 * SuperAdobe & Earthbag Geometry, Multi-Dome Cluster Intersection,
 * Khalili Two-Chain Compass, Material Mix Ratios, and Structural Verification Engine.
 *
 * References:
 * - Nader Khalili (2008), "Emergency Sandbag Shelter and Eco-Village Manual" (Cal-Earth Press)
 * - Canadell, Blanco & Cavalaro (2016), "Comprehensive design method for earthbag
 *   and superadobe structures", Materials and Design 96, 270–282.
 */

export const MATERIAL_DEFAULTS = {
  density: 19.0, // kN/m³ (Canadell Table 7)
  kp: 2.4,
  eAdobe: 10000, // kN/m²
  fAdobe: 2000, // kN/m²
  fGround: 200, // kN/m²
  cBw: 5.5, // kN/m² barbed wire cohesion
  muBags: 0.67, // Static friction coefficient with barbed wire
  tBag: 10.0, // kN/m
  tTear: 0.14, // kN
};

export const MIX_PRESETS = {
  cement_sandy: {
    id: 'cement_sandy',
    label: '水泥稳定沙壤土',
    shortLabel: '沙壤土 + 水泥',
    stabilizerType: 'cement',
    stabilizerName: '硅酸盐水泥 (Portland)',
    defaultPct: 10, // Khalili p. 29: 10 parts earth : 1 part cement (~9–10%)
    sandShare: 0.72,
    claySiltShare: 0.28,
    waterRatio: 0.11, // ~11% moisture by loose volume (squeeze-ball test)
    stabilizerDensityKgM3: 1440,
    bagUnitKg: 50,
    note: 'Khalili 推荐永久建筑配比（约 70% 砂砾 + 30% 黏粉土，加水泥干拌后加水湿润成团不滴水）。',
  },
  lime_clay: {
    id: 'lime_clay',
    label: '石灰稳定黏土',
    shortLabel: '黏土 + 熟石灰',
    stabilizerType: 'lime',
    stabilizerName: '熟石灰粉 (Hydrated Lime)',
    defaultPct: 10,
    sandShare: 0.52,
    claySiltShare: 0.48,
    waterRatio: 0.13,
    stabilizerDensityKgM3: 650,
    bagUnitKg: 25,
    note: '适用于高黏土地区（Khalili p. 29–30：熟石灰需先兑水成浆再与土体拌合）。',
  },
  raw_earth: {
    id: 'raw_earth',
    label: '原土无添加（临时/干燥区）',
    shortLabel: '黏沙原土',
    stabilizerType: 'none',
    stabilizerName: '无稳定剂',
    defaultPct: 0,
    sandShare: 0.68,
    claySiltShare: 0.32,
    waterRatio: 0.10,
    stabilizerDensityKgM3: 0,
    bagUnitKg: 50,
    note: '适用于干旱区或应急庇护所（需保证原土含足量黏土，握紧可成团不散）。',
  },
};

export const PLASTER_PRESETS = {
  lime: {
    id: 'lime',
    label: '三层石灰抹灰 (1:3)',
    thicknessM: 0.028, // ~2.8 cm total (scratch + brown + finish)
    binderName: '熟石灰 (Lime)',
    binderVolumeRatio: 0.25, // 1 part lime : 3 parts sand
    binderDensityKgM3: 650,
    bagUnitKg: 25,
    sandVolumeRatio: 0.75,
    note: '透气防水、与生土墙体变形协调，适合长期建筑内外墙饰面。',
  },
  stabilized_earth: {
    id: 'stabilized_earth',
    label: '稳定土抹灰 (1:10)',
    thicknessM: 0.032,
    binderName: '硅酸盐水泥 (Cement)',
    binderVolumeRatio: 0.10,
    binderDensityKgM3: 1440,
    bagUnitKg: 50,
    sandVolumeRatio: 0.90, // sieved earth/sand
    note: 'Khalili 书中使用本地过筛土加约 10% 水泥的分层打底与面层抹灰。',
  },
  none: {
    id: 'none',
    label: '暂不抹灰（仅土袋）',
    thicknessM: 0,
    binderName: '无',
    binderVolumeRatio: 0,
    binderDensityKgM3: 0,
    bagUnitKg: 50,
    sandVolumeRatio: 0,
    note: '聚丙烯袋不耐紫外线，长期使用需尽快覆盖防晒防水层或抹灰。',
  },
};

/**
 * Derive compacted bag width (b) and course height (h) from flat bag width (B).
 * Matches Canadell Table 7: B = 0.50 m -> b = 0.355 m, h = 0.145 m (b + h = B).
 */
export function getBagDimensions(flatWidthCm) {
  const B = flatWidthCm / 100;
  const b = +(B * 0.71).toFixed(4);
  const h = +(B * 0.29).toFixed(4);
  const crossSectionArea = b * h * 0.915;
  return { B, b, h, crossSectionArea };
}

/**
 * Khalili Chapter 1 (p. 43, 97) barbed wire strand rule:
 * Domes <= 3.0 m (10 ft) require 1 strand per course; larger domes require 2 strands.
 */
export function getWireStrandsForDome(dome) {
  return dome.diameter <= 3.05 ? 1 : 2;
}

/**
 * Compute dome arch apex height above its springline.
 */
export function getDomeArchHeight(dome, b) {
  const phi = dome.diameter;
  const r0 = phi / 2;

  switch (dome.archType) {
    case 'equilateral':
      return Math.sqrt(Math.max(0.01, phi * phi - r0 * r0));
    case 'pointed': {
      const dPrime = dome.curvatureOffset ?? b;
      const Ra = phi + dPrime;
      const offset = r0 + dPrime;
      return Math.sqrt(Math.max(0.01, Ra * Ra - offset * offset));
    }
    case 'parabolic':
    case 'elliptic':
      return phi * (dome.heightRatio ?? 0.95);
    default:
      return Math.sqrt(Math.max(0.01, phi * phi - r0 * r0));
  }
}

/**
 * Compute Khalili Height Compass fixed chain length (Appendix IV, p. 281-283).
 * Standard Lancet dome: anchored at outer wall edge -(r0 + d'), length = phi + d'.
 */
export function getHeightCompassLength(dome, b) {
  const phi = dome.diameter;
  if (dome.archType === 'equilateral') return phi;
  if (dome.archType === 'pointed') {
    const dPrime = dome.curvatureOffset ?? b;
    return phi + dPrime;
  }
  return null; // parabolic/elliptic use coordinate offsets rather than single fixed radius
}

/**
 * Evaluate inner radius x(z) at height z above springline (z >= 0).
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
      const ratio = 1 - zAboveSpring / H;
      if (ratio <= 0) return 0;
      return r0 * Math.sqrt(ratio);
    }
    case 'elliptic': {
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
 * Resolve polar coordinates (orbitDist, orbitAngle around parentId host dome)
 * into world Cartesian (x, y, z) for all buttressing apses (role === 'apse').
 */
export function syncAttachedApses(domes) {
  if (!Array.isArray(domes) || domes.length === 0) return;
  const firstMain = domes.find((d) => d.role !== 'apse') || domes[0];

  for (const dome of domes) {
    if (dome.role !== 'apse') continue;
    let host = domes.find((d) => d.id === dome.parentId && d.id !== dome.id);
    if (!host) {
      host = firstMain && firstMain.id !== dome.id ? firstMain : null;
      if (host) dome.parentId = host.id;
    }
    if (!host) continue;

    const rad = ((dome.orbitAngle ?? 0) * Math.PI) / 180;
    const dist = dome.orbitDist ?? (host.diameter / 2 + dome.diameter * 0.28);
    dome.x = +(host.x + Math.cos(rad) * dist).toFixed(3);
    dome.z = +(host.z + Math.sin(rad) * dist).toFixed(3);
    dome.y = host.y ?? 0;

    // Keep apse windows oriented radially outward away from the host dome unless apse has its own door
    if (!dome.hasDoor) {
      dome.doorAngle = Math.round(((dome.orbitAngle ?? 0) + 180) % 360);
    }
  }
}

/**
 * Evaluate a dome's inner and outer radii at any world elevation z (z=0 is ground level).
 * Supports base elevation offset dome.y (for terraced/split-level main domes),
 * above-grade stem walls (springlineZ > 0), and Khalili sunken springlines (springlineZ < 0).
 */
export function getDomeRadiiAtZ(dome, bag, z) {
  const { b, h } = bag;
  const yBase = dome.y ?? 0;
  const zLocal = z - yBase;
  const foundationRows = dome.foundationRows ?? (dome.diameter <= 3.05 ? 2 : 3);
  const springlineZ = dome.springlineZ ?? dome.wallHeight ?? 0;
  const minFoundationZ = Math.min(-foundationRows * h, springlineZ - h);

  if (zLocal < minFoundationZ - 1e-4) return null;

  const isFoundation = zLocal < 0;

  if (zLocal <= springlineZ) {
    const rIn = dome.diameter / 2;
    return {
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      isFoundation,
      isWall: !isFoundation,
    };
  }

  const zAbove = zLocal - springlineZ;
  const rIn = evalArchInnerRadius(dome, b, zAbove);
  if (rIn === null) return null;

  const minRadius = dome.closedTop ? 0.04 : Math.max(0.12, dome.oculusRadius ?? 0.35);
  if (rIn < minRadius - 1e-4) return null;

  return {
    rIn,
    rCenter: rIn + b / 2,
    rOut: rIn + b,
    isFoundation,
    isWall: false,
  };
}

/**
 * Generate raw courses for a single dome, including Khalili Center Compass chain length C_i.
 */
export function generateDomeCourses(dome, bag) {
  const { b, h } = bag;
  const yBase = dome.y ?? 0;
  const foundationRows = dome.foundationRows ?? (dome.diameter <= 3.05 ? 2 : 3);
  const springlineZ = dome.springlineZ ?? dome.wallHeight ?? 0;
  const archH = getDomeArchHeight(dome, b);
  const minRadius = dome.closedTop ? 0.04 : Math.max(0.12, dome.oculusRadius ?? 0.35);
  const maxTopZ = springlineZ + archH;

  const courses = [];

  // Foundation courses (below dome's own base yBase)
  for (let i = -foundationRows; i < 0; i++) {
    const zLocalBottom = i * h;
    const zLocalMid = zLocalBottom + h / 2;
    const rIn =
      zLocalMid <= springlineZ
        ? dome.diameter / 2
        : evalArchInnerRadius(dome, b, zLocalMid - springlineZ);
    if (rIn === null || rIn < minRadius) continue;
    const dzCompass = Math.max(0, zLocalMid - springlineZ);
    courses.push({
      index: i,
      zBottom: yBase + zLocalBottom,
      zMid: yBase + zLocalMid,
      zLocalMid,
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      centerCompassLen: Math.hypot(rIn, dzCompass),
      isFoundation: true,
      isWall: zLocalMid <= springlineZ,
    });
  }

  // Above-base courses (indices 0, 1, 2, ...)
  const maxCourses = Math.ceil(Math.max(0.5, maxTopZ) / h) + 2;
  for (let i = 0; i < maxCourses; i++) {
    const zLocalBottom = i * h;
    const zLocalMid = zLocalBottom + h / 2;
    let rIn;
    let isWall = false;
    if (zLocalMid <= springlineZ) {
      rIn = dome.diameter / 2;
      isWall = true;
    } else {
      rIn = evalArchInnerRadius(dome, b, zLocalMid - springlineZ);
      if (rIn === null || rIn < minRadius) break;
    }
    const dzCompass = Math.max(0, zLocalMid - springlineZ);
    courses.push({
      index: i,
      zBottom: yBase + zLocalBottom,
      zMid: yBase + zLocalMid,
      zLocalMid,
      rIn,
      rCenter: rIn + b / 2,
      rOut: rIn + b,
      centerCompassLen: Math.hypot(rIn, dzCompass),
      isFoundation: false,
      isWall,
    });
  }

  return courses;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Check if angle theta on course is inside a door or window opening.
 * Supports Arched windows and Khalili Coiled Round Pipe windows.
 */
function isInsideOpening(dome, course, theta) {
  if (course.isFoundation) return false;
  const z = course.zLocalMid ?? (course.zMid - (dome.y ?? 0));

  // Primary door opening (pointed arch head)
  if (dome.hasDoor) {
    const doorAngleRad = ((dome.doorAngle ?? 90) * Math.PI) / 180;
    const doorW = dome.doorWidth ?? 0.95;
    const doorH = dome.doorHeight ?? 1.95;
    if (z >= 0 && z < doorH) {
      const springZ = doorH * 0.62;
      let halfW = doorW / 2;
      if (z > springZ) {
        const t = (z - springZ) / (doorH - springZ);
        halfW = (doorW / 2) * Math.sqrt(Math.max(0, 1 - t * t));
      }
      const angularHalfW = (halfW + 0.025) / Math.max(0.3, course.rIn);
      if (Math.abs(angleDiff(theta, doorAngleRad)) < angularHalfW) {
        return true;
      }
    }
  }

  // Windows: Adjustable Arched or Khalili Round Coiled Window
  const winCount = dome.windowCount ?? 0;
  if (winCount > 0) {
    const winShape = dome.windowShape ?? 'arched';
    const doorAngleRad = ((dome.doorAngle ?? 90) * Math.PI) / 180;

    if (winShape === 'round') {
      const winD = dome.windowDiameter ?? 0.60;
      const winR = winD / 2;
      const winCenterZ = Math.max(winR + 0.45, 1.25);
      const dz = z - winCenterZ;
      if (Math.abs(dz) < winR) {
        const halfW = Math.sqrt(Math.max(0, winR * winR - dz * dz));
        const angularHalfW = (halfW + 0.022) / Math.max(0.3, course.rIn);
        for (let w = 0; w < winCount; w++) {
          const step = (Math.PI * 2) / (winCount + 1);
          const winAngle = doorAngleRad + step * (w + 1);
          if (Math.abs(angleDiff(theta, winAngle)) < angularHalfW) {
            return true;
          }
        }
      }
    } else {
      const winSill = 0.92;
      const winH = dome.windowHeight ?? 0.72;
      const winW = dome.windowWidth ?? 0.56;
      if (z > winSill && z < winSill + winH) {
        const t = (z - winSill) / winH;
        let halfW = winW / 2;
        if (t > 0.55) {
          const u = (t - 0.55) / 0.45;
          halfW = (winW / 2) * Math.sqrt(Math.max(0, 1 - u * u));
        }
        const angularHalfW = (halfW + 0.025) / Math.max(0.3, course.rIn);
        for (let w = 0; w < winCount; w++) {
          const step = (Math.PI * 2) / (winCount + 1);
          const winAngle = doorAngleRad + step * (w + 1);
          if (Math.abs(angleDiff(theta, winAngle)) < angularHalfW) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Khalili Chapter 1 (p. 67, 79) hard rule:
 * Minimum 3-4 ft (~1.0 m) of solid wall mass must exist between major openings.
 */
function checkOpeningSpacing(dome, b) {
  const openings = [];
  const doorAngleRad = ((dome.doorAngle ?? 90) * Math.PI) / 180;
  const rMid = dome.diameter / 2 + b / 2;

  if (dome.hasDoor) {
    openings.push({
      angle: ((doorAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2),
      halfWidth: (dome.doorWidth ?? 0.95) / 2,
      kind: 'door',
    });
  }

  const winCount = dome.windowCount ?? 0;
  const winHalfW =
    dome.windowShape === 'round'
      ? (dome.windowDiameter ?? 0.60) / 2
      : (dome.windowWidth ?? 0.56) / 2;
  for (let w = 0; w < winCount; w++) {
    const step = (Math.PI * 2) / (winCount + 1);
    const a = (((doorAngleRad + step * (w + 1)) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    openings.push({ angle: a, halfWidth: winHalfW, kind: 'window' });
  }

  if (openings.length < 2) {
    return { minPierM: Infinity, ok: true };
  }

  openings.sort((a, b) => a.angle - b.angle);
  let minPier = Infinity;
  for (let i = 0; i < openings.length; i++) {
    const cur = openings[i];
    const next = openings[(i + 1) % openings.length];
    let dAng = next.angle - cur.angle;
    if (dAng <= 0) dAng += Math.PI * 2;
    const centerArc = rMid * dAng;
    const clearPier = centerArc - cur.halfWidth - next.halfWidth;
    minPier = Math.min(minPier, clearPier);
  }

  return { minPierM: minPier, ok: minPier >= 1.0 };
}

/**
 * Compute exact 3D opening descriptors (doors & windows) for a dome,
 * using adjustable window sizes & dome base elevation dome.y.
 */
export function getDomeOpenings(dome, bag, allDomes = [], selfIdx = -1) {
  const openings = [];
  const yBase = dome.y ?? 0;
  const doorAngleRad = ((dome.doorAngle ?? 90) * Math.PI) / 180;

  const isOccludedByNeighbor = (angle, zWorldTest, rTest) => {
    const px = dome.x + rTest * Math.cos(angle);
    const pz = dome.z + rTest * Math.sin(angle);
    for (let i = 0; i < allDomes.length; i++) {
      if (i === selfIdx) continue;
      const other = allDomes[i];
      const radB = getDomeRadiiAtZ(other, bag, zWorldTest);
      if (!radB) continue;
      if (Math.hypot(px - other.x, pz - other.z) < radB.rIn + bag.b * 0.35) {
        return true;
      }
    }
    return false;
  };

  // 1. Primary Door Opening
  if (dome.hasDoor) {
    const doorW = dome.doorWidth ?? 0.95;
    const doorH = dome.doorHeight ?? 1.95;
    const rBot = getDomeRadiiAtZ(dome, bag, yBase + 0.05);
    const rTop = getDomeRadiiAtZ(dome, bag, yBase + Math.max(0.2, doorH - 0.05));
    if (rBot && rTop && !isOccludedByNeighbor(doorAngleRad, yBase + doorH * 0.5, rBot.rCenter)) {
      const formDepth = Math.max(bag.b + 0.14, rBot.rOut - rTop.rIn + 0.14);
      openings.push({
        kind: 'door',
        shape: 'pointed_arch',
        angle: doorAngleRad,
        width: doorW,
        height: doorH,
        zBottom: 0,
        zTop: doorH,
        springFrac: 0.62,
        rInBottom: rBot.rIn,
        rOutBottom: rBot.rOut,
        rInTop: rTop.rIn,
        rOutTop: rTop.rOut,
        formDepth,
      });
    }
  }

  // 2. Adjustable Window Openings (Arched or Khalili Coiled Round Window)
  const winCount = dome.windowCount ?? 0;
  const winShape = dome.windowShape ?? 'arched';
  for (let w = 0; w < winCount; w++) {
    const step = (Math.PI * 2) / (winCount + 1);
    const winAngle = doorAngleRad + step * (w + 1);

    if (winShape === 'round') {
      const winD = dome.windowDiameter ?? 0.60;
      const winR = winD / 2;
      const winCenterZ = Math.max(winR + 0.45, 1.25);
      const zBot = winCenterZ - winR;
      const zTop = winCenterZ + winR;
      const rBot = getDomeRadiiAtZ(dome, bag, yBase + zBot);
      const rMid = getDomeRadiiAtZ(dome, bag, yBase + winCenterZ);
      const rTop = getDomeRadiiAtZ(dome, bag, yBase + zTop);
      if (rBot && rMid && rTop && !isOccludedByNeighbor(winAngle, yBase + winCenterZ, rMid.rCenter)) {
        const formDepth = Math.max(bag.b + 0.14, rBot.rOut - rTop.rIn + 0.16);
        openings.push({
          kind: 'window',
          shape: 'round',
          angle: winAngle,
          width: winD,
          height: winD,
          radius: winR,
          zBottom: zBot,
          zTop,
          zCenter: winCenterZ,
          rInBottom: rBot.rIn,
          rOutBottom: rBot.rOut,
          rInTop: rTop.rIn,
          rOutTop: rTop.rOut,
          formDepth,
        });
      }
    } else {
      const zBot = 0.92;
      const winH = dome.windowHeight ?? 0.72;
      const winW = dome.windowWidth ?? 0.56;
      const zTop = zBot + winH;
      const rBot = getDomeRadiiAtZ(dome, bag, yBase + zBot);
      const rMid = getDomeRadiiAtZ(dome, bag, yBase + zBot + winH * 0.5);
      const rTop = getDomeRadiiAtZ(dome, bag, yBase + zTop);
      if (rBot && rMid && rTop && !isOccludedByNeighbor(winAngle, yBase + zBot + winH * 0.5, rMid.rCenter)) {
        const formDepth = Math.max(bag.b + 0.14, rBot.rOut - rTop.rIn + 0.16);
        openings.push({
          kind: 'window',
          shape: 'arched',
          angle: winAngle,
          width: winW,
          height: winH,
          zBottom: zBot,
          zTop,
          springFrac: 0.55,
          rInBottom: rBot.rIn,
          rOutBottom: rBot.rOut,
          rInTop: rTop.rIn,
          rOutTop: rTop.rOut,
          formDepth,
        });
      }
    }
  }

  return openings;
}

/**
 * Compute full cluster geometry with watertight multi-dome intersections,
 * Khalili compass schedules, structural & opening checks, and full material mix ratios.
 */
export function computeClusterGeometry(state) {
  // Always resolve attached buttress apses from polar (distance + angle) -> world (x, y, z)
  syncAttachedApses(state.domes);

  const bag = getBagDimensions(state.bagWidthCm);
  const { b, h, crossSectionArea } = bag;
  const SAMPLES = 180;
  const dTheta = (Math.PI * 2) / SAMPLES;

  // Step 1: Generate raw courses for all domes
  const rawDomes = state.domes.map((dome, idx) => {
    const courses = generateDomeCourses(dome, bag);
    const aboveCourses = courses.filter((c) => !c.isFoundation);
    const totalHeight =
      aboveCourses.length > 0
        ? aboveCourses[aboveCourses.length - 1].zBottom + h
        : 0;
    const heightCompassLen = getHeightCompassLength(dome, b);
    const wireStrands = getWireStrandsForDome(dome);
    return {
      dome,
      domeIndex: idx,
      courses,
      totalHeight,
      aboveCourseCount: aboveCourses.length,
      heightCompassLen,
      wireStrands,
    };
  });

  // Step 2: Watertight multi-dome clipping
  // Rule: Never protrude into another dome's interior void (clean open arch portal),
  // while stopping slightly inside the neighboring wall thickness (rIn + 0.18*b) so
  // intersecting courses interlock solidly with ZERO gaps or horizontal slits!
  let totalSackLength = 0;
  let totalAboveSackLength = 0;
  let totalWireLength = 0;
  let totalOuterPlasterArea = 0;
  let totalInnerPlasterArea = 0;
  let maxClusterHeight = 0;
  let maxAboveCourses = 0;

  const processedDomes = rawDomes.map((entry, idxA) => {
    const { dome: domeA, courses, wireStrands } = entry;
    maxClusterHeight = Math.max(maxClusterHeight, entry.totalHeight);
    maxAboveCourses = Math.max(maxAboveCourses, entry.aboveCourseCount);

    let domeSackLen = 0;
    let domeAboveSackLen = 0;
    let domeOuterArea = 0;
    let domeInnerArea = 0;

    const clippedCourses = courses.map((course) => {
      const keep = new Array(SAMPLES).fill(true);

      for (let s = 0; s < SAMPLES; s++) {
        const theta = s * dTheta;

        // 1. Own openings
        if (isInsideOpening(domeA, course, theta)) {
          keep[s] = false;
          continue;
        }

        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const cx = domeA.x + course.rCenter * cosT;
        const cz = domeA.z + course.rCenter * sinT;
        const ix = domeA.x + course.rIn * cosT;
        const iz = domeA.z + course.rIn * sinT;

        // 2. Neighboring domes: clip strictly inside neighbor's interior room
        for (let idxB = 0; idxB < rawDomes.length; idxB++) {
          if (idxB === idxA) continue;
          const domeB = rawDomes[idxB].dome;
          const radiiB = getDomeRadiiAtZ(domeB, bag, course.zMid);
          if (!radiiB) continue;

          const distC = Math.hypot(cx - domeB.x, cz - domeB.z);
          const distI = Math.hypot(ix - domeB.x, iz - domeB.z);

          if (!course.isFoundation) {
            // Clip anything intruding into neighbor's interior cavity so portals are completely clean,
            // while allowing the wall mass itself to key solidly into the neighbor wall (zero gap!)
            if (distC < radiiB.rIn + b * 0.22 || distI < radiiB.rIn - 0.01) {
              keep[s] = false;
              break;
            }
          } else {
            // Foundation below grade: clip inner overlap so foundation trench doesn't double-count
            if (idxA > idxB && distC < radiiB.rCenter) {
              keep[s] = false;
              break;
            }
          }
        }
      }

      const segments = extractKeptSegments(keep, SAMPLES, dTheta);

      let courseLen = 0;
      let outerArc = 0;
      let innerArc = 0;
      for (const seg of segments) {
        const span = seg.endAngle - seg.startAngle;
        courseLen += course.rCenter * span;
        if (!course.isFoundation) {
          outerArc += course.rOut * span;
          innerArc += course.rIn * span;
        }
      }

      domeSackLen += courseLen;
      if (!course.isFoundation) {
        domeAboveSackLen += courseLen;
        domeOuterArea += outerArc * h * 1.08; // ~8% slope factor on curved shell
        domeInnerArea += innerArc * h * 1.08;
      }

      return {
        ...course,
        segments,
        arcLength: courseLen,
      };
    });

    // Optional doorway extension: Entry Vault or Stepped Buttress Walls (Khalili p. 68, 80)
    const entryStyle = domeA.entryStyle ?? (domeA.hasPorch ? 'vault' : 'none');
    let porch = null;
    if (domeA.hasDoor && entryStyle !== 'none') {
      porch = computeEntryGeometry(domeA, bag, entryStyle);
      domeSackLen += porch.sackLength;
      domeAboveSackLen += porch.sackLength;
      domeOuterArea += porch.plasterArea;
      domeInnerArea += porch.plasterArea * 0.6;
    }

    totalSackLength += domeSackLen;
    totalAboveSackLength += domeAboveSackLen;
    // Barbed wire: per Khalili diameter rule (1 strand <= 3m, 2 strands > 3m) + 10% overlap/tie allowance
    totalWireLength += domeAboveSackLen * wireStrands * 1.10;
    totalOuterPlasterArea += domeOuterArea;
    totalInnerPlasterArea += domeInnerArea;

    const openings = getDomeOpenings(domeA, bag, state.domes, idxA);
    const openingCheck = checkOpeningSpacing(domeA, b);
    const structural = verifyDomeStructure(domeA, bag, clippedCourses, openingCheck);

    return {
      ...entry,
      courses: clippedCourses,
      openings,
      porch,
      sackLength: domeSackLen,
      aboveSackLength: domeAboveSackLen,
      outerPlasterArea: domeOuterArea,
      innerPlasterArea: domeInnerArea,
      openingCheck,
      structural,
    };
  });

  // Step 3: Exact Union Interior Floor Area (no double counting)
  const interiorArea = computeClusterUnionArea(state.domes);

  // Step 4: Material Mix & Procurement Calculations
  const mixKey = state.mixPreset ?? 'cement_sandy';
  const mixSpec = MIX_PRESETS[mixKey] || MIX_PRESETS.cement_sandy;
  const stabilizerPct = state.stabilizerPct ?? mixSpec.defaultPct;
  const plasterKey = state.plasterPreset ?? 'lime';
  const plasterSpec = PLASTER_PRESETS[plasterKey] || PLASTER_PRESETS.lime;

  const compactedFillM3 = totalSackLength * crossSectionArea;
  const looseFillM3 = compactedFillM3 * 1.30; // ~30% compaction factor

  const stabFrac = mixSpec.stabilizerType === 'none' ? 0 : stabilizerPct / 100;
  const earthVolM3 = looseFillM3 * (1 - stabFrac);
  const sandVolM3 = earthVolM3 * mixSpec.sandShare;
  const clayVolM3 = earthVolM3 * mixSpec.claySiltShare;
  const stabilizerVolM3 = looseFillM3 * stabFrac;
  const stabilizerKg = stabilizerVolM3 * mixSpec.stabilizerDensityKgM3;
  const stabilizerBags = mixSpec.bagUnitKg > 0 && stabilizerKg > 0 ? Math.ceil(stabilizerKg / mixSpec.bagUnitKg) : 0;
  const mixWaterLiters = looseFillM3 * mixSpec.waterRatio * 1000;

  // Plaster volumes (Outer + Inner)
  const totalPlasterAreaM2 = totalOuterPlasterArea + totalInnerPlasterArea;
  const plasterVolM3 = totalPlasterAreaM2 * plasterSpec.thicknessM;
  const plasterBinderKg = plasterVolM3 * plasterSpec.binderVolumeRatio * plasterSpec.binderDensityKgM3;
  const plasterBinderBags =
    plasterSpec.bagUnitKg > 0 && plasterBinderKg > 0 ? Math.ceil(plasterBinderKg / plasterSpec.bagUnitKg) : 0;
  const plasterSandM3 = plasterVolM3 * plasterSpec.sandVolumeRatio;

  // Sack tubing & barbed wire procurement rolls
  const sackLengthWithAllowance = totalSackLength * 1.08; // 8% fold/tuck allowance
  const sackRolls100m = Math.ceil(sackLengthWithAllowance / 100);
  const wireRolls400m = Math.ceil(totalWireLength / 400);

  // Wooden door/window frames & reusable formwork timber (Khalili p. 51, 65, 110, 181)
  let doorFrameCount = 0;
  let windowFrameCount = 0;
  let plywoodAreaM2 = 0;
  let lumberMeters = 0;
  for (const pd of processedDomes) {
    for (const op of pd.openings) {
      if (op.kind === 'door') {
        doorFrameCount++;
        const perim = op.height * 2 + op.width * 1.35;
        // Two plywood arch ribs + plywood skin/slats along radial depth
        plywoodAreaM2 += perim * op.formDepth + op.width * op.height * 0.45;
        // Internal braces, battens, sill, and bottom removal wedges
        lumberMeters += op.height * 3.5 + op.width * 4.5 + op.formDepth * 6;
      } else {
        windowFrameCount++;
        const perim = op.shape === 'round' ? Math.PI * op.width : op.height * 2 + op.width * 1.3;
        plywoodAreaM2 += perim * op.formDepth + op.width * op.height * 0.4;
        lumberMeters += perim * 1.4 + op.formDepth * 6 + op.width * 2.5;
      }
    }
  }
  const plywoodSheets = plywoodAreaM2 > 0 ? Math.ceil((plywoodAreaM2 * 1.15) / 2.976) : 0; // Standard 1.22×2.44m (4×8ft) sheet

  // Overall cluster safety factor & notes
  let minSF = Infinity;
  let worstStructural = null;
  let anyOpeningWarning = false;
  for (const pd of processedDomes) {
    if (!pd.openingCheck.ok) anyOpeningWarning = true;
    if (pd.structural.safetyFactor < minSF) {
      minSF = pd.structural.safetyFactor;
      worstStructural = pd.structural;
    }
  }

  let structuralStatus = worstStructural?.status ?? 'stable';
  let structuralNote = worstStructural?.note ?? '结构稳定 · 满足叠合与抗滑验算';
  let structuralNoteKey = worstStructural?.noteKey ?? 'stable';
  let structuralMinPierM = worstStructural?.minPierM ?? Infinity;
  if (anyOpeningWarning && structuralStatus === 'stable') {
    structuralStatus = 'caution';
    structuralNote = '开洞实墙间距 < 1.0m（Khalili 规范建议 ≥ 1.0m 实墙）';
    structuralNoteKey = 'caution_pier_cluster';
  }

  // Summarize wire strand rule across cluster
  const strandsSet = new Set(processedDomes.map((d) => d.wireStrands));
  const wireMode =
    strandsSet.size === 1 ? (strandsSet.has(1) ? 'single' : 'double') : 'mixed';
  const wireStrandLabel =
    wireMode === 'single'
      ? '层间单道 (Ø≤3m)'
      : wireMode === 'double'
        ? '层间双道 (Ø>3m)'
        : '主双道/壁龛单道';

  return {
    bag,
    domes: processedDomes,
    mix: {
      preset: mixSpec,
      stabilizerPct: mixSpec.stabilizerType === 'none' ? 0 : stabilizerPct,
      earthVolM3,
      sandVolM3,
      clayVolM3,
      stabilizerVolM3,
      stabilizerKg,
      stabilizerBags,
      mixWaterLiters,
      plasterPreset: plasterSpec,
      outerPlasterAreaM2: totalOuterPlasterArea,
      innerPlasterAreaM2: totalInnerPlasterArea,
      totalPlasterAreaM2,
      plasterVolM3,
      plasterBinderKg,
      plasterBinderBags,
      plasterSandM3,
      sackLengthWithAllowance,
      sackRolls100m,
      wireRolls400m,
      wireMode,
      wireStrandLabel,
      timber: {
        doorFrameCount,
        windowFrameCount,
        plywoodAreaM2,
        plywoodSheets,
        lumberMeters,
      },
    },
    metrics: {
      maxHeight: maxClusterHeight,
      interiorArea,
      maxAboveCourses,
      foundationRows: state.domes[0]?.foundationRows ?? 3,
      totalCoursesSum: processedDomes.reduce((acc, d) => acc + d.aboveCourseCount, 0),
      totalSackLength,
      compactedFillM3,
      looseFillM3,
      barbedWireM: totalWireLength,
      wireMode,
      wireStrandLabel,
      safetyFactor: Number.isFinite(minSF) ? minSF : 1.5,
      structuralStatus,
      structuralNote,
      structuralNoteKey,
      structuralMinPierM,
    },
  };
}

function extractKeptSegments(keep, SAMPLES, dTheta) {
  const segments = [];
  let allKept = true;
  for (let s = 0; s < SAMPLES; s++) {
    if (!keep[s]) {
      allKept = false;
      break;
    }
  }
  if (allKept) {
    return [{ startAngle: 0, endAngle: Math.PI * 2, isFullRing: true }];
  }

  const firstFalse = keep.indexOf(false);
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
      if (segEnd - segStart >= 2) {
        segments.push({
          startAngle: segStart * dTheta,
          endAngle: segEnd * dTheta,
          isFullRing: false,
        });
      }
    }
  }
  return segments;
}

/**
 * Compute Entry Vault or Stepped Buttress Walls (Khalili Ch. 1, p. 68 & p. 80).
 */
function computeEntryGeometry(dome, bag, style) {
  const { b, h } = bag;
  const yBase = dome.y ?? 0;
  const baseDepth = dome.porchDepth ?? 1.15;
  const doorW = dome.doorWidth ?? 0.95;
  const doorH = dome.doorHeight ?? 1.95;
  const doorAngleRad = ((dome.doorAngle ?? 90) * Math.PI) / 180;
  const rBaseOut = dome.diameter / 2 + b;

  const courses = [];
  let sackLength = 0;
  let plasterArea = 0;

  if (style === 'buttress') {
    const maxButtressH = doorH * 0.85;
    const numCourses = Math.ceil(maxButtressH / h);
    const halfClear = doorW / 2 + b * 0.55;

    for (let i = 0; i < numCourses; i++) {
      const zBottom = yBase + i * h;
      const zMid = zBottom + h / 2;
      const progress = i / Math.max(1, numCourses - 1);
      const stepDepth = Math.max(0.35, baseDepth * (1 - progress * 0.68));
      courses.push({
        index: i,
        zBottom,
        zMid,
        type: 'walls',
        halfSpan: halfClear,
        depth: stepDepth,
      });
      sackLength += stepDepth * 2;
      plasterArea += stepDepth * h * 4;
    }
  } else {
    const numCourses = Math.ceil((doorH + b * 0.6) / h);
    let closedRidge = false;
    for (let i = 0; i < numCourses + 2; i++) {
      const zLocalBottom = i * h;
      const zLocalMid = zLocalBottom + h / 2;
      const zBottom = yBase + zLocalBottom;
      const zMid = yBase + zLocalMid;
      const springZ = doorH * 0.62;

      if (zLocalMid <= springZ) {
        const halfClear = doorW / 2 + b / 2;
        courses.push({
          index: i,
          zBottom,
          zMid,
          type: 'walls',
          halfSpan: halfClear,
          depth: baseDepth,
        });
        sackLength += baseDepth * 2;
        plasterArea += baseDepth * h * 2;
      } else {
        const t = Math.min(1, (zLocalMid - springZ) / Math.max(0.2, doorH - springZ));
        const halfClear = (doorW / 2) * Math.sqrt(Math.max(0, 1 - t * t)) + b * 0.35;
        if (t >= 0.96 || halfClear <= b * 0.55) {
          courses.push({
            index: i,
            zBottom,
            zMid,
            type: 'ridge',
            halfSpan: 0,
            depth: baseDepth,
          });
          sackLength += baseDepth;
          plasterArea += baseDepth * b;
          closedRidge = true;
          break;
        } else {
          courses.push({
            index: i,
            zBottom,
            zMid,
            type: 'walls',
            halfSpan: halfClear,
            depth: baseDepth,
          });
          sackLength += baseDepth * 2;
          plasterArea += baseDepth * h * 2.2;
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
        depth: baseDepth,
      });
      sackLength += baseDepth;
      plasterArea += baseDepth * b;
    }
  }

  return {
    style,
    doorAngleRad,
    rStart: rBaseOut - b * 0.38,
    depth: baseDepth,
    doorW,
    doorH,
    courses,
    sackLength,
    plasterArea,
  };
}

/**
 * Exact union interior floor area of all domes (m²) via deterministic grid integration.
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
 * Structural verification (Canadell et al. 2016 + Khalili springline & opening rules).
 */
export function verifyDomeStructure(dome, bag, courses, openingCheck) {
  const { b, h } = bag;
  const { density, cBw, muBags, fAdobe, tBag, kp } = MATERIAL_DEFAULTS;

  const above = courses.filter((c) => !c.isFoundation);
  if (above.length < 2) {
    return { safetyFactor: 2.0, status: 'stable', note: '结构稳定', minOverlapRatio: 1 };
  }

  const n = above.length;
  const W = above.map((c) => density * 2 * Math.PI * c.rCenter * b * h);

  // Sunken springline bonus: earth acts as continuous natural buttress (Khalili p. 284)
  const springlineZ = dome.springlineZ ?? dome.wallHeight ?? 0;
  const earthButtressFactor = springlineZ < -0.05 ? 1.12 : springlineZ > 1.2 ? 0.90 : 1.0;

  let minSF = Infinity;
  let governingMode = 'stable';
  let minOverlapRatio = 1.0;

  for (let i = 0; i < n - 1; i++) {
    const c = above[i];
    const cAbove = above[i + 1];

    const overlap = Math.max(0.01, c.rOut - cAbove.rIn);
    const overlapRatio = Math.min(1, overlap / b);
    minOverlapRatio = Math.min(minOverlapRatio, overlapRatio);

    const AzEf = 2 * Math.PI * c.rCenter * Math.min(b, overlap);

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
    const RklExt = c.rCenter + b / 6;
    const FhMax = Math.max(0, (Wt * Math.max(0, RklExt - Xg)) / dZ);

    const isContinuous = c.segments.length === 1 && c.segments[0].isFullRing;
    const sigmaV = Wt / Math.max(0.05, AzEf);

    const sfAdobe = fAdobe / Math.max(1, sigmaV * 1.35);
    const sfBag = ((2 * kp * tBag) / h) / Math.max(1, sigmaV * 1.35);
    const slipResist = cBw * AzEf + Wt * muBags;
    const slipDemand = Math.max(0.01, FhMax * (isContinuous ? 0.45 : 1.0));
    const sfSlip = (slipResist / slipDemand) * earthButtressFactor;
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

  const sf = Math.max(0.3, Math.min(3.5, minSF));
  let status = 'stable';
  let noteKey = springlineZ < -0.05 ? 'stable_sunken' : 'stable';
  let note =
    springlineZ < -0.05
      ? '结构稳定 · 地下起拱（土体自然扶壁增益）'
      : '结构稳定 · 满足叠合与抗滑验算';

  if (sf < 1.0) {
    status = 'critical';
    noteKey = governingMode === 'overlap' ? 'critical_overlap' : 'critical_slip';
    note =
      governingMode === 'overlap'
        ? '顶部叠合不足 · 建议加宽土袋或增大尖拱曲率'
        : '局部抗滑/倾覆偏低 · 建议加宽土袋或减小直径';
  } else if (sf < 1.25) {
    status = 'caution';
    noteKey = 'caution_margin';
    note = '安全裕度偏紧 · 建议适当加宽土袋或降低起拱线';
  } else if (openingCheck && !openingCheck.ok) {
    status = 'caution';
    noteKey = 'caution_pier';
    note = `洞口实墙间距 ${openingCheck.minPierM.toFixed(2)}m < 1.0m（Khalili 规范建议 ≥ 1.0m）`;
  }

  return {
    safetyFactor: sf,
    status,
    note,
    noteKey,
    minPierM: openingCheck?.minPierM ?? Infinity,
    minOverlapRatio,
  };
}
