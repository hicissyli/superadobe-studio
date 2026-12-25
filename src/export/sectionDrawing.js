/**
 * Architectural 2D Section Drawing & Floor Plan SVG/PNG Exporter.
 * Includes Khalili Two-Chain Compass annotations, Springline datum,
 * Key Plan, and Core Material Mix Summary.
 */

import { getDomeRadiiAtZ } from '../geometry/domeMath.js';

function computeSectionCuts(clusterData, cutZ) {
  const { h } = clusterData.bag;
  const wallRects = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = 0;
  let maxY = 0;

  for (let idxA = 0; idxA < clusterData.domes.length; idxA++) {
    const entry = clusterData.domes[idxA];
    const { dome, courses } = entry;
    const dz = cutZ - dome.z;

    for (const course of courses) {
      const rOut = course.rOut;
      if (Math.abs(dz) >= rOut) continue;

      const xOutHalf = Math.sqrt(Math.max(0, rOut * rOut - dz * dz));
      const hasInner = Math.abs(dz) < course.rIn;
      const xInHalf = hasInner ? Math.sqrt(Math.max(0, course.rIn * course.rIn - dz * dz)) : 0;

      const spans = hasInner
        ? [
            [dome.x - xOutHalf, dome.x - xInHalf],
            [dome.x + xInHalf, dome.x + xOutHalf],
          ]
        : [[dome.x - xOutHalf, dome.x + xOutHalf]];

      for (const [x0, x1] of spans) {
        if (x1 - x0 < 0.03) continue;
        const midX = (x0 + x1) / 2;
        let clipped = false;
        if (!course.isFoundation) {
          for (let idxB = 0; idxB < clusterData.domes.length; idxB++) {
            if (idxB === idxA) continue;
            const dB = clusterData.domes[idxB].dome;
            const rB = getDomeRadiiAtZ(dB, clusterData.bag, course.zMid);
            if (!rB) continue;
            const dist = Math.hypot(midX - dB.x, cutZ - dB.z);
            if (dist < rB.rIn + 0.02) {
              clipped = true;
              break;
            }
          }
        }
        if (clipped) continue;

        wallRects.push({
          x0,
          x1,
          y0: course.zBottom,
          y1: course.zBottom + h,
          isFoundation: course.isFoundation,
          domeId: dome.id,
        });
        minX = Math.min(minX, x0);
        maxX = Math.max(maxX, x1);
        minY = Math.min(minY, course.zBottom);
        maxY = Math.max(maxY, course.zBottom + h);
      }
    }
  }

  if (!Number.isFinite(minX)) {
    minX = -3;
    maxX = 3;
    minY = -0.5;
    maxY = 4;
  }

  return { wallRects, minX, maxX, minY, maxY };
}

/**
 * Compact live section preview SVG for the right sidebar.
 */
export function generatePreviewSectionSVG(clusterData, selectedDomeId) {
  const active = clusterData.domes.find((d) => d.dome.id === selectedDomeId) || clusterData.domes[0];
  const cutZ = active ? active.dome.z : 0;
  const { wallRects, minX, maxX, minY, maxY } = computeSectionCuts(clusterData, cutZ);

  const W = 240;
  const H = 165;
  const padLeft = 36;
  const padRight = 44;
  const padTop = 18;
  const padBot = 26;

  const spanX = Math.max(2, maxX - minX);
  const spanY = Math.max(2, maxY - minY);
  const scale = Math.min((W - padLeft - padRight) / spanX, (H - padTop - padBot) / spanY);

  const midX = (minX + maxX) / 2;
  const centerX = padLeft + (W - padLeft - padRight) / 2;
  const toSvgX = (x) => centerX + (x - midX) * scale;
  const toSvgY = (y) => H - padBot - (y - minY) * scale;
  const groundY = toSvgY(0);
  const springZ = active?.dome.springlineZ ?? 0;
  const springY = toSvgY(springZ);

  let rectsMarkup = '';
  for (const r of wallRects) {
    const sx = toSvgX(r.x0);
    const sw = Math.max(1.2, (r.x1 - r.x0) * scale);
    const sy = toSvgY(r.y1);
    const sh = Math.max(1.2, (r.y1 - r.y0) * scale);
    const fill = r.isFoundation ? '#C9BFAE' : '#DFCBB2';
    const stroke = r.isFoundation ? '#8C8172' : '#7C6855';
    rectsMarkup += `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" rx="${Math.min(2, sh * 0.35).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="0.65" />`;
  }

  const totalSpan = (maxX - minX).toFixed(2);
  const totalH = maxY.toFixed(2);
  const leftDimX = toSvgX(minX);
  const rightDimX = toSvgX(maxX);
  const topDimY = toSvgY(maxY);

  const springLineSvg =
    Math.abs(springZ) > 0.04
      ? `<line x1="${(leftDimX - 4).toFixed(1)}" y1="${springY.toFixed(1)}" x2="${(rightDimX + 4).toFixed(1)}" y2="${springY.toFixed(1)}" stroke="#A85A3A" stroke-width="0.65" stroke-dasharray="2.5,2" opacity="0.8"/>`
      : '';

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="display:block;">
  <rect width="${W}" height="${H}" fill="#F6F3EE" rx="4"/>
  <rect x="0" y="${groundY.toFixed(1)}" width="${W}" height="${(H - groundY).toFixed(1)}" fill="#EAE3D7"/>
  <line x1="8" y1="${groundY.toFixed(1)}" x2="${W - 8}" y2="${groundY.toFixed(1)}" stroke="#4A433B" stroke-width="1"/>
  ${springLineSvg}
  ${rectsMarkup}
  <line x1="${toSvgX(active?.dome.x ?? 0).toFixed(1)}" y1="${(topDimY - 6).toFixed(1)}" x2="${toSvgX(active?.dome.x ?? 0).toFixed(1)}" y2="${(groundY + 12).toFixed(1)}" stroke="#A85A3A" stroke-width="0.65" stroke-dasharray="3,2.5" opacity="0.7"/>
  <line x1="${leftDimX.toFixed(1)}" y1="${H - 9}" x2="${rightDimX.toFixed(1)}" y2="${H - 9}" stroke="#6E655A" stroke-width="0.7"/>
  <line x1="${leftDimX.toFixed(1)}" y1="${H - 12}" x2="${leftDimX.toFixed(1)}" y2="${H - 6}" stroke="#6E655A" stroke-width="0.7"/>
  <line x1="${rightDimX.toFixed(1)}" y1="${H - 12}" x2="${rightDimX.toFixed(1)}" y2="${H - 6}" stroke="#6E655A" stroke-width="0.7"/>
  <text x="${centerX.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#4A433B">${totalSpan} m</text>
  <line x1="${W - 14}" y1="${topDimY.toFixed(1)}" x2="${W - 14}" y2="${groundY.toFixed(1)}" stroke="#6E655A" stroke-width="0.7"/>
  <line x1="${W - 17}" y1="${topDimY.toFixed(1)}" x2="${W - 11}" y2="${topDimY.toFixed(1)}" stroke="#6E655A" stroke-width="0.7"/>
  <line x1="${W - 17}" y1="${groundY.toFixed(1)}" x2="${W - 11}" y2="${groundY.toFixed(1)}" stroke="#6E655A" stroke-width="0.7"/>
  <text x="${W - 18}" y="${((topDimY + groundY) / 2 + 3).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#4A433B">${totalH}m</text>
  <text x="8" y="${(groundY - 3).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="7.5" fill="#7A7267">±0.00</text>
</svg>`.trim();
}

/**
 * Publication-grade A3 architectural Section + Key Plan + Khalili Compass & Mix Ratio SVG Sheet.
 */
export function generateArchitecturalSheetSVG(clusterData, selectedDomeId) {
  const active = clusterData.domes.find((d) => d.dome.id === selectedDomeId) || clusterData.domes[0];
  const cutZ = active ? active.dome.z : 0;
  const { wallRects, minX, maxX, minY, maxY } = computeSectionCuts(clusterData, cutZ);
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const { B, b, h } = clusterData.bag;

  const W = 1400;
  const H = 960;

  const secLeft = 72;
  const secTop = 96;
  const secW = 860;
  const secH = 740;

  const spanX = Math.max(3, maxX - minX);
  const spanY = Math.max(3, maxY - minY);
  const scale = Math.min((secW - 150) / spanX, (secH - 160) / spanY);

  const midX = (minX + maxX) / 2;
  const toSvgX = (x) => secLeft + secW / 2 + (x - midX) * scale;
  const toSvgY = (y) => secTop + secH - 104 - (y - minY) * scale;
  const groundY = toSvgY(0);

  let courseSvg = '';
  for (const r of wallRects) {
    const sx = toSvgX(r.x0);
    const sw = Math.max(2, (r.x1 - r.x0) * scale);
    const sy = toSvgY(r.y1);
    const sh = Math.max(2, (r.y1 - r.y0) * scale);
    const fill = r.isFoundation ? '#D6CFC2' : '#E7D8C3';
    const stroke = r.isFoundation ? '#6F675B' : '#3B342D';
    courseSvg += `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${sw.toFixed(1)}" height="${sh.toFixed(1)}" rx="${Math.min(5, sh * 0.35).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="1.15"/>\n`;
  }

  // Khalili Double-Compass construction arcs + Springline line
  let compassSvg = '';
  let compassNote = 'PARABOLIC / ELLIPTIC COORDINATE PROFILE';
  if (active) {
    const springZ = active.dome.springlineZ ?? 0;
    const springY = toSvgY(springZ);
    if (Math.abs(springZ) > 0.03) {
      compassSvg += `<line x1="${secLeft + 36}" y1="${springY.toFixed(1)}" x2="${secLeft + secW - 36}" y2="${springY.toFixed(1)}" stroke="#A85A3A" stroke-width="1" stroke-dasharray="5,4" opacity="0.75"/>`;
      compassSvg += `<text x="${secLeft + 44}" y="${(springY - 6).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#A85A3A">SPRINGLINE ${springZ >= 0 ? '+' : ''}${springZ.toFixed(2)} m</text>`;
    }

    if (active.dome.archType === 'pointed' || active.dome.archType === 'equilateral') {
      const phi = active.dome.diameter;
      const dPrime = active.dome.archType === 'equilateral' ? 0 : active.dome.curvatureOffset ?? b;
      const Ra = phi + dPrime;
      const anchorOff = phi / 2 + dPrime;
      const apexAng = Math.acos(Math.min(1, anchorOff / Ra));
      compassNote = `HEIGHT COMPASS H = ${Ra.toFixed(2)} m · BASE C₀ = ${(phi / 2).toFixed(2)} m · SPRINGLINE ${springZ >= 0 ? '+' : ''}${springZ.toFixed(2)} m`;

      for (const sign of [-1, 1]) {
        const ax = active.dome.x - sign * anchorOff;
        let dPath = '';
        for (let i = 0; i <= 40; i++) {
          const ang = (i / 40) * apexAng;
          const px = toSvgX(ax + sign * Ra * Math.cos(ang));
          const py = toSvgY(springZ + Ra * Math.sin(ang));
          dPath += (i === 0 ? 'M' : 'L') + `${px.toFixed(1)},${py.toFixed(1)} `;
        }
        compassSvg += `<path d="${dPath}" fill="none" stroke="#A85A3A" stroke-width="1.15" stroke-dasharray="6,5" opacity="0.72"/>`;
      }
    }
  }

  // Key Plan
  const planX = 980;
  const planY = 96;
  const planW = 356;
  const planH = 310;

  let pMinX = Infinity,
    pMaxX = -Infinity,
    pMinZ = Infinity,
    pMaxZ = -Infinity;
  for (const d of clusterData.domes) {
    const r = d.dome.diameter / 2 + b;
    pMinX = Math.min(pMinX, d.dome.x - r);
    pMaxX = Math.max(pMaxX, d.dome.x + r);
    pMinZ = Math.min(pMinZ, d.dome.z - r);
    pMaxZ = Math.max(pMaxZ, d.dome.z + r);
  }
  const pSpan = Math.max(3, pMaxX - pMinX, pMaxZ - pMinZ);
  const pScale = (planW - 88) / pSpan;
  const pMidX = (pMinX + pMaxX) / 2;
  const pMidZ = (pMinZ + pMaxZ) / 2;
  const toPX = (x) => planX + planW / 2 + (x - pMidX) * pScale;
  const toPZ = (z) => planY + planH / 2 + (z - pMidZ) * pScale;

  let planRings = '';
  for (const d of clusterData.domes) {
    const cx = toPX(d.dome.x);
    const cy = toPZ(d.dome.z);
    const rOut = (d.dome.diameter / 2 + b) * pScale;
    const rIn = (d.dome.diameter / 2) * pScale;
    planRings += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rOut.toFixed(1)}" fill="#E7D8C3" stroke="#2D2823" stroke-width="1.2"/>`;
    planRings += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rIn.toFixed(1)}" fill="#FCFBF8" stroke="#2D2823" stroke-width="1.0"/>`;
  }
  for (const d of clusterData.domes) {
    const cx = toPX(d.dome.x);
    const cy = toPZ(d.dome.z);
    const rIn = (d.dome.diameter / 2) * pScale;
    planRings += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(rIn - 0.5).toFixed(1)}" fill="#FCFBF8" stroke="none"/>`;
  }

  const cutLineY = toPZ(cutZ);
  const dateStr = new Date().toISOString().slice(0, 10);
  const stabSummary =
    mix.stabilizerPct > 0
      ? `${mix.stabilizerPct}% ${mix.preset.stabilizerType === 'lime' ? 'Lime' : 'Cement'} (${mix.stabilizerBags} bags)`
      : '0% Raw Earth';

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <pattern id="earthHatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="12" stroke="#CFC6B8" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="${W}" height="${H}" fill="#FCFBF8"/>
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" fill="none" stroke="#231F1B" stroke-width="1.5"/>

  <line x1="28" y1="74" x2="${W - 28}" y2="74" stroke="#D8D0C4" stroke-width="1"/>
  <text x="52" y="57" font-family="Inter, -apple-system, sans-serif" font-size="16" font-weight="600" letter-spacing="2.5" fill="#1F1D1A">SUPERADOBE STUDIO — ARCHITECTURAL SECTION A–A</text>
  <text x="${W - 52}" y="57" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="12" fill="#766E63">UNIT: METERS · ${dateStr}</text>

  <rect x="${secLeft}" y="${secTop}" width="${secW}" height="${secH}" fill="#F8F5F0" stroke="#DDD6CA" stroke-width="1"/>
  <rect x="${secLeft}" y="${groundY.toFixed(1)}" width="${secW}" height="${(secTop + secH - groundY).toFixed(1)}" fill="url(#earthHatch)"/>
  <line x1="${secLeft}" y1="${groundY.toFixed(1)}" x2="${secLeft + secW}" y2="${groundY.toFixed(1)}" stroke="#231F1B" stroke-width="1.8"/>

  ${compassSvg}
  ${courseSvg}

  <g stroke="#4A433B" stroke-width="1" font-family="JetBrains Mono, monospace" font-size="12" fill="#231F1B">
    <line x1="${toSvgX(minX).toFixed(1)}" y1="${secTop + secH - 36}" x2="${toSvgX(maxX).toFixed(1)}" y2="${secTop + secH - 36}"/>
    <line x1="${toSvgX(minX).toFixed(1)}" y1="${secTop + secH - 44}" x2="${toSvgX(minX).toFixed(1)}" y2="${secTop + secH - 28}"/>
    <line x1="${toSvgX(maxX).toFixed(1)}" y1="${secTop + secH - 44}" x2="${toSvgX(maxX).toFixed(1)}" y2="${secTop + secH - 28}"/>
    <text x="${toSvgX(midX).toFixed(1)}" y="${secTop + secH - 43}" text-anchor="middle" stroke="none">TOTAL SPAN ${(maxX - minX).toFixed(2)} m</text>

    <line x1="${secLeft + secW - 46}" y1="${toSvgY(maxY).toFixed(1)}" x2="${secLeft + secW - 46}" y2="${groundY.toFixed(1)}"/>
    <line x1="${secLeft + secW - 54}" y1="${toSvgY(maxY).toFixed(1)}" x2="${secLeft + secW - 38}" y2="${toSvgY(maxY).toFixed(1)}"/>
    <line x1="${secLeft + secW - 54}" y1="${groundY.toFixed(1)}" x2="${secLeft + secW - 38}" y2="${groundY.toFixed(1)}"/>
    <text x="${secLeft + secW - 56}" y="${((toSvgY(maxY) + groundY) / 2 + 4).toFixed(1)}" text-anchor="end" stroke="none">H = ${maxY.toFixed(2)} m</text>

    <line x1="${secLeft + 46}" y1="${groundY.toFixed(1)}" x2="${secLeft + 46}" y2="${toSvgY(minY).toFixed(1)}"/>
    <text x="${secLeft + 54}" y="${(groundY - 8).toFixed(1)}" stroke="none">±0.000 GL</text>
    <text x="${secLeft + 54}" y="${(toSvgY(minY) + 4).toFixed(1)}" stroke="none">${minY.toFixed(2)} m (FND)</text>
  </g>

  <text x="${secLeft + 18}" y="${secTop + 28}" font-family="Inter, sans-serif" font-size="13" font-weight="600" letter-spacing="1.5" fill="#1F1D1A">SECTION A–A</text>
  <text x="${secLeft + 18}" y="${secTop + 46}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#766E63">BAG ${(B * 100).toFixed(0)}cm FLAT → ${(b * 100).toFixed(1)}×${(h * 100).toFixed(1)}cm COMPACTED</text>
  <text x="${secLeft + 18}" y="${secTop + 63}" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#A85A3A">${compassNote}</text>

  <!-- Key Floor Plan -->
  <rect x="${planX}" y="${planY}" width="${planW}" height="${planH}" fill="#F8F5F0" stroke="#DDD6CA" stroke-width="1"/>
  <text x="${planX + 16}" y="${planY + 26}" font-family="Inter, sans-serif" font-size="12" font-weight="600" letter-spacing="1.5" fill="#1F1D1A">KEY PLAN</text>
  ${planRings}
  <line x1="${planX + 20}" y1="${cutLineY.toFixed(1)}" x2="${planX + planW - 20}" y2="${cutLineY.toFixed(1)}" stroke="#A85A3A" stroke-width="1.5" stroke-dasharray="8,4"/>
  <text x="${planX + 24}" y="${(cutLineY - 6).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" fill="#A85A3A">A</text>
  <text x="${planX + planW - 32}" y="${(cutLineY - 6).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" fill="#A85A3A">A</text>

  <!-- Architectural Specification & Material Mix Summary -->
  <g transform="translate(${planX}, ${planY + planH + 22})">
    <rect x="0" y="0" width="${planW}" height="408" fill="#FCFBF8" stroke="#231F1B" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="${planW}" y2="40" stroke="#D8D0C4" stroke-width="1"/>
    <text x="18" y="26" font-family="Inter, sans-serif" font-size="12" font-weight="600" letter-spacing="1.8" fill="#1F1D1A">SPECIFICATION &amp; MIX SUMMARY</text>

    <g font-family="Inter, sans-serif" font-size="11.5" fill="#766E63">
      <text x="18" y="72">总高度 Max Height</text>
      <text x="18" y="106">室内面积 Interior Area</text>
      <text x="18" y="140">土袋层数 Courses</text>
      <text x="18" y="174">土袋总长 Sack (+8%)</text>
      <text x="18" y="208">土方估算 Fill (Comp/Loose)</text>
      <text x="18" y="242">配比稳定剂 Mix Ratio</text>
      <text x="18" y="276">刺铁丝 Barbed Wire</text>
      <text x="18" y="310">内外抹灰面积 Plaster Area</text>
      <text x="18" y="344">结构安全系数 Safety Factor</text>
    </g>

    <g font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" fill="#1F1D1A" text-anchor="end">
      <text x="${planW - 18}" y="72">${m.maxHeight.toFixed(2)} m</text>
      <text x="${planW - 18}" y="106">${m.interiorArea.toFixed(1)} m²</text>
      <text x="${planW - 18}" y="140">${m.maxAboveCourses} (+${m.foundationRows} fnd)</text>
      <text x="${planW - 18}" y="174">${Math.round(m.totalSackLength)} m (${mix.sackRolls100m} rolls)</text>
      <text x="${planW - 18}" y="208">${m.compactedFillM3.toFixed(1)} / ${m.looseFillM3.toFixed(1)} m³</text>
      <text x="${planW - 18}" y="242">${stabSummary}</text>
      <text x="${planW - 18}" y="276">${Math.round(m.barbedWireM)} m (${mix.wireRolls400m} rolls)</text>
      <text x="${planW - 18}" y="310">${mix.totalPlasterAreaM2.toFixed(1)} m²</text>
      <text x="${planW - 18}" y="344" fill="${m.safetyFactor >= 1.25 ? '#2E6F4E' : m.safetyFactor >= 1.0 ? '#9E6A22' : '#A83A3A'}">SF ${m.safetyFactor.toFixed(2)}</text>
    </g>

    <line x1="18" y1="366" x2="${planW - 18}" y2="366" stroke="#E5DED3" stroke-width="1"/>
    <text x="18" y="388" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#8A8176">REF: KHALILI (2008) CAL-EARTH · CANADELL ET AL. (2016)</text>
  </g>
</svg>`.trim();
}

export function downloadSectionSVG(clusterData, selectedDomeId) {
  const svg = generateArchitecturalSheetSVG(clusterData, selectedDomeId);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `superadobe-section-${Date.now()}.svg`);
}

export function downloadSectionPNG(clusterData, selectedDomeId) {
  const svg = generateArchitecturalSheetSVG(clusterData, selectedDomeId);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = 1400 * scale;
    canvas.height = 960 * scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob((pngBlob) => {
      if (pngBlob) triggerDownload(pngBlob, `superadobe-section-${Date.now()}.png`);
    }, 'image/png');
  };
  img.src = url;
}

function triggerDownload(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
