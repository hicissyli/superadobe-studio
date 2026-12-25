/**
 * Bilingual (ZH / EN) SuperAdobe Architectural Design, Material Mix Ratio
 * & Khalili Two-Chain Compass Report Generator (Modal HTML, Printable PDF, Markdown).
 */

import {
  getT,
  getDomeDisplayName,
  formatStructuralNote,
  formatWireStrandLabel,
} from '../i18n.js';

export function generateMarkdownReport(clusterData, state, lang = 'zh') {
  const t = getT(lang);
  const r = t.report;
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const { B, b, h } = clusterData.bag;
  const dateStr = new Date().toISOString().slice(0, 10);

  const mixInfo = t.mixDetails[mix.preset.id] || t.mixDetails.cement_sandy;
  const plasterInfo = t.plasterDetails[mix.plasterPreset.id] || t.plasterDetails.lime;
  const noteText = formatStructuralNote(
    { noteKey: m.structuralNoteKey, minPierM: m.structuralMinPierM },
    lang
  );
  const wireLabel = formatWireStrandLabel(m.wireMode, lang);

  const lines = [];
  if (lang === 'en') {
    lines.push(`# SUPERADOBE STUDIO — ${r.docTitle}`);
    lines.push(`> Date: ${dateStr} · Mode: ${state.mode === 'single' ? r.modeSingle : r.modeCluster(clusterData.domes.length)}`);
    lines.push('');
    lines.push(`## 1. Core Architectural Parameters`);
    lines.push(`| Metric | Value | Notes |`);
    lines.push(`|---|---|---|`);
    lines.push(`| ${r.kpiHeight} | **${m.maxHeight.toFixed(2)} m** | Above finished grade (±0.00) |`);
    lines.push(`| ${r.kpiArea} | **${m.interiorArea.toFixed(1)} m²** | Exact cluster union floor area |`);
    lines.push(`| Above-Grade Courses | **${m.maxAboveCourses} rows** | Plus +${m.foundationRows} foundation rows |`);
    lines.push(`| Bag Profile | **${(B * 100).toFixed(0)} cm flat** | Compacted ${(b * 100).toFixed(1)} × ${(h * 100).toFixed(1)} cm |`);
    lines.push(`| Continuous Sack Tubing | **${Math.round(m.totalSackLength)} m** | With 8% tuck allowance: ${Math.round(mix.sackLengthWithAllowance)} m (${mix.sackRolls100m} × 100m rolls) |`);
    lines.push(`| Earth Fill Volume | **${m.compactedFillM3.toFixed(1)} m³ (compacted)** | Loose ~${m.looseFillM3.toFixed(1)} m³ (1.30× compaction factor) |`);
    lines.push(`| Barbed Wire | **${Math.round(m.barbedWireM)} m** | ${wireLabel}, incl. 10% overlap (${mix.wireRolls400m} × 400m rolls) |`);
    lines.push(`| Structural Safety Factor | **SF ${m.safetyFactor.toFixed(2)}** | ${noteText} |`);
    lines.push('');

    lines.push(`## 2. Dome Schedule & Opening Verification`);
    lines.push(`| Unit | Inner Ø | Arch | Springline | Height | Wire | Openings | Min Wall Pier |`);
    lines.push(`|---|---|---|---|---|---|---|---|`);
    for (const entry of clusterData.domes) {
      const d = entry.dome;
      const sp = d.springlineZ ?? 0;
      const openStr = [
        d.hasDoor ? r.doorDesc(d.doorWidth ?? 0.95, r.entryFull[d.entryStyle ?? 'none']) : r.noDoor,
        (d.windowCount ?? 0) > 0 ? r.winDesc(d.windowCount, d.windowShape) : r.noWin,
      ].join(' / ');
      const pierStr = Number.isFinite(entry.openingCheck.minPierM)
        ? `${entry.openingCheck.minPierM.toFixed(2)} m ${entry.openingCheck.ok ? '✓' : '⚠ <1.0m'}`
        : '—';
      lines.push(
        `| ${getDomeDisplayName(d, lang)} | ${d.diameter.toFixed(2)} m | ${r.archFull[d.archType] || d.archType} | ${sp >= 0 ? '+' : ''}${sp.toFixed(2)} m | ${entry.totalHeight.toFixed(2)} m | ${r.strandUnit(entry.wireStrands)} | ${openStr} | ${pierStr} |`
      );
    }
    lines.push('');

    lines.push(`## 3. Material Mix Ratios & Procurement (Khalili 2008 & Canadell 2016)`);
    lines.push(`### 3.1 Bag Fill Mix: ${mixInfo.label}`);
    lines.push(`- **Volume Ratio**: Base Soil **${100 - mix.stabilizerPct}%** : ${mixInfo.stabilizerName} **${mix.stabilizerPct}%**`);
    lines.push(`- **Target Soil Gradation**: Sand & Gravel **${Math.round(mix.preset.sandShare * 100)}%** (${mix.sandVolM3.toFixed(1)} m³) + Clay & Silt **${Math.round(mix.preset.claySiltShare * 100)}%** (${mix.clayVolM3.toFixed(1)} m³)`);
    lines.push(`- **Total Loose Soil Required**: **${mix.earthVolM3.toFixed(1)} m³**`);
    lines.push(
      mix.stabilizerPct > 0
        ? `- **Stabilizer (${mixInfo.stabilizerName})**: **${mix.stabilizerVolM3.toFixed(2)} m³** ≈ **${Math.round(mix.stabilizerKg)} kg** (**${mix.stabilizerBags} bags** @ ${mix.preset.bagUnitKg} kg/bag)`
        : `- **Stabilizer**: 0 kg (unstabilized raw earth)`
    );
    lines.push(`- **Mixing Water Estimate**: ~**${Math.round(mix.mixWaterLiters)} L** (moisten to squeeze-ball test, never dripping)`);
    lines.push(`- **Field Note**: ${mixInfo.note}`);
    lines.push('');

    lines.push(`### 3.2 Interior & Exterior Plaster: ${plasterInfo.label}`);
    lines.push(`- **Total Plaster Surface**: **${mix.totalPlasterAreaM2.toFixed(1)} m²** (Outer ${mix.outerPlasterAreaM2.toFixed(1)} m² + Inner ${mix.innerPlasterAreaM2.toFixed(1)} m²)`);
    if (mix.plasterPreset.thicknessM > 0) {
      lines.push(`- **3-Coat Mortar Volume** (~${(mix.plasterPreset.thicknessM * 100).toFixed(1)} cm): **${mix.plasterVolM3.toFixed(2)} m³**`);
      lines.push(`- **Binder (${plasterInfo.binderName})**: ~**${Math.round(mix.plasterBinderKg)} kg** (**${mix.plasterBinderBags} bags** @ ${mix.plasterPreset.bagUnitKg} kg/bag)`);
      lines.push(`- **Sieved Sand / Fine Soil**: ~**${mix.plasterSandM3.toFixed(2)} m³**`);
    }
    lines.push(`- **Finish Note**: ${plasterInfo.note}`);
    lines.push('');

    lines.push(`### 3.3 Tubing, Wire & Wooden Formwork Procurement`);
    lines.push(`- **Polypropylene Tubing (${(B * 100).toFixed(0)} cm flat)**: ${Math.round(mix.sackLengthWithAllowance)} m → **${mix.sackRolls100m} rolls** (100 m/roll)`);
    lines.push(`- **4-Point Barbed Wire**: ${Math.round(m.barbedWireM)} m → **${mix.wireRolls400m} rolls** (400 m/roll)`);
    if (mix.timber) {
      lines.push(`- **Door & Window Timber Frames / Forms** (${mix.timber.doorFrameCount} Doors, ${mix.timber.windowFrameCount} Windows): ~**${mix.timber.plywoodAreaM2.toFixed(1)} m²** plywood (**${mix.timber.plywoodSheets} sheets**, 1.22×2.44 m) + **${Math.round(mix.timber.lumberMeters)} m** framing lumber`);
      lines.push(`  - *Khalili Formwork Tip (p. 65, 110)*: ${r.timberNote}`);
    }
    lines.push('');

    lines.push(`## 4. Khalili Two-Chain Compass Schedule (Appendix IV)`);
    lines.push(`> Anchor the fixed Height Compass (H) at the outer perimeter; at each course, pull Center Compass (C) to meet H at the bag midline.`);
    lines.push('');
    for (const entry of clusterData.domes) {
      const d = entry.dome;
      const above = entry.courses.filter((c) => !c.isFoundation);
      const hLen = entry.heightCompassLen ? `${entry.heightCompassLen.toFixed(2)} m (fixed)` : t.coordLayout;
      lines.push(`### ${getDomeDisplayName(d, lang)} (Ø${d.diameter.toFixed(2)} m · Height Compass H = ${hLen})`);
      lines.push(`| Course | Mid Elev. z | Inner Radius r_in | Center Compass C_i | Zone |`);
      lines.push(`|---|---|---|---|---|`);
      above.forEach((c, idx) => {
        if (idx === 0 || idx === above.length - 1 || idx % 2 === 0) {
          lines.push(`| #${c.index + 1} | ${c.zMid.toFixed(2)} m | ${c.rIn.toFixed(2)} m | **${c.centerCompassLen.toFixed(2)} m** | ${c.isWall ? r.zoneWall : r.zoneArch} |`);
        }
      });
      lines.push('');
    }
    return lines.join('\n');
  }

  // Chinese Markdown
  lines.push(`# SUPERADOBE STUDIO — ${r.docTitle}`);
  lines.push(`> 生成日期：${dateStr} · 设计模式：${state.mode === 'single' ? r.modeSingle : r.modeCluster(clusterData.domes.length)}`);
  lines.push('');
  lines.push(`## 1. 核心设计参数概览`);
  lines.push(`| 指标 | 数值 | 说明 |`);
  lines.push(`|---|---|---|`);
  lines.push(`| 总高度 | **${m.maxHeight.toFixed(2)} m** | 室外地坪 ±0.00 至最高点 |`);
  lines.push(`| 室内净面积 | **${m.interiorArea.toFixed(1)} m²** | 多穹顶并集去重净面积 |`);
  lines.push(`| 地上土袋层数 | **${m.maxAboveCourses} 层** | 含地下基础 +${m.foundationRows} 层 |`);
  lines.push(`| 土袋规格 | **${(B * 100).toFixed(0)} cm 平铺** | 夯实宽 ${(b * 100).toFixed(1)} cm × 层高 ${(h * 100).toFixed(1)} cm |`);
  lines.push(`| 连续土袋总长 | **${Math.round(m.totalSackLength)} m** | 含 8% 折口余量约 ${Math.round(mix.sackLengthWithAllowance)} m（${mix.sackRolls100m} 卷 × 100m） |`);
  lines.push(`| 填土方量 | **${m.compactedFillM3.toFixed(1)} m³（夯实）** | 松散虚方约 ${m.looseFillM3.toFixed(1)} m³（压实系数 1.30） |`);
  lines.push(`| 刺铁丝总长 | **${Math.round(m.barbedWireM)} m** | ${wireLabel}，含 10% 搭接（${mix.wireRolls400m} 卷 × 400m） |`);
  lines.push(`| 结构安全系数 | **SF ${m.safetyFactor.toFixed(2)}** | ${noteText} |`);
  lines.push('');

  lines.push(`## 2. 穹顶单元清单与开洞校核`);
  lines.push(`| 单元 | 室内直径 Ø | 拱形 | 起拱线 | 总高 | 铁丝道数 | 开口配置 | 开洞实墙间距 |`);
  lines.push(`|---|---|---|---|---|---|---|---|`);
  for (const entry of clusterData.domes) {
    const d = entry.dome;
    const sp = d.springlineZ ?? 0;
    const openStr = [
      d.hasDoor ? r.doorDesc(d.doorWidth ?? 0.95, r.entryFull[d.entryStyle ?? 'none']) : r.noDoor,
      (d.windowCount ?? 0) > 0 ? r.winDesc(d.windowCount, d.windowShape) : r.noWin,
    ].join(' / ');
    const pierStr = Number.isFinite(entry.openingCheck.minPierM)
      ? `${entry.openingCheck.minPierM.toFixed(2)} m ${entry.openingCheck.ok ? '✓' : '⚠ <1.0m'}`
      : '—';
    lines.push(
      `| ${getDomeDisplayName(d, lang)} | ${d.diameter.toFixed(2)} m | ${r.archFull[d.archType] || d.archType} | ${sp >= 0 ? '+' : ''}${sp.toFixed(2)} m | ${entry.totalHeight.toFixed(2)} m | ${entry.wireStrands} 道/层 | ${openStr} | ${pierStr} |`
    );
  }
  lines.push('');

  lines.push(`## 3. 用料配比与采购清单（依据 Khalili 2008 & Canadell 2016）`);
  lines.push(`### 3.1 土袋填料配比：${mixInfo.label}`);
  lines.push(`- **体积配比**：原土/沙壤土 **${100 - mix.stabilizerPct}%** ：${mixInfo.stabilizerName} **${mix.stabilizerPct}%**`);
  lines.push(`- **理想原土级配参考**：粗/中砂砾约 **${Math.round(mix.preset.sandShare * 100)}%**（${mix.sandVolM3.toFixed(1)} m³）+ 黏土/粉土约 **${Math.round(mix.preset.claySiltShare * 100)}%**（${mix.clayVolM3.toFixed(1)} m³）`);
  lines.push(`- **原土总需求（松散）**：**${mix.earthVolM3.toFixed(1)} m³**`);
  lines.push(
    mix.stabilizerPct > 0
      ? `- **稳定剂用量（${mixInfo.stabilizerName}）**：**${mix.stabilizerVolM3.toFixed(2)} m³** ≈ **${Math.round(mix.stabilizerKg)} kg**（约 **${mix.stabilizerBags} 袋**，按 ${mix.preset.bagUnitKg} kg/袋计）`
      : `- **稳定剂用量**：0 kg（纯原土模式）`
  );
  lines.push(`- **拌合用水估算**：约 **${Math.round(mix.mixWaterLiters)} L**（现场以手握成团、不滴水为准）`);
  lines.push(`- **施工要点**：${mixInfo.note}`);
  lines.push('');

  lines.push(`### 3.2 内外抹灰配比：${plasterInfo.label}`);
  lines.push(`- **抹灰总面积**：**${mix.totalPlasterAreaM2.toFixed(1)} m²**（外墙 ${mix.outerPlasterAreaM2.toFixed(1)} m² + 内墙 ${mix.innerPlasterAreaM2.toFixed(1)} m²）`);
  if (mix.plasterPreset.thicknessM > 0) {
    lines.push(`- **抹灰砂浆总方量**（三层约 ${(mix.plasterPreset.thicknessM * 100).toFixed(1)} cm）：**${mix.plasterVolM3.toFixed(2)} m³**`);
    lines.push(`- **胶凝材料（${plasterInfo.binderName}）**：约 **${Math.round(mix.plasterBinderKg)} kg**（约 **${mix.plasterBinderBags} 袋**，按 ${mix.plasterPreset.bagUnitKg} kg/袋计）`);
    lines.push(`- **过筛砂 / 过筛细土**：约 **${mix.plasterSandM3.toFixed(2)} m³**`);
  }
  lines.push(`- **饰面说明**：${plasterInfo.note}`);
  lines.push('');

  lines.push(`### 3.3 土袋、铁丝与门窗木模采购汇总`);
  lines.push(`- **聚丙烯连续土袋（${(B * 100).toFixed(0)} cm 宽）**：${Math.round(mix.sackLengthWithAllowance)} m → 建议采购 **${mix.sackRolls100m} 卷**（100 m/卷）`);
  lines.push(`- **四股刺铁丝（Barbed Wire）**：${Math.round(m.barbedWireM)} m → 建议采购 **${mix.wireRolls400m} 卷**（400 m/卷）`);
  if (mix.timber) {
    lines.push(`- **门窗木框 / 拱形木模**（门 ${mix.timber.doorFrameCount} 套 · 窗 ${mix.timber.windowFrameCount} 套）：胶合板约 **${mix.timber.plywoodAreaM2.toFixed(1)} m²**（约 **${mix.timber.plywoodSheets} 张** 1.22×2.44m 标准板）+ 支撑木方/木条 **${Math.round(mix.timber.lumberMeters)} m**`);
    lines.push(`  - *Khalili 施工提示（p. 65, 110）*：${r.timberNote}`);
  }
  lines.push('');

  lines.push(`## 4. Khalili 双圆规施工放样表（Appendix IV · Two-Chain Compass）`);
  lines.push(`> 现场用法：高度圆规（Height Compass）固定于外墙外缘，长度恒定；每砌一层拉紧两根链条在当前层中线交汇，即可直接定出该层中心圆规（Center Compass）链长。`);
  lines.push('');
  for (const entry of clusterData.domes) {
    const d = entry.dome;
    const above = entry.courses.filter((c) => !c.isFoundation);
    const hLen = entry.heightCompassLen ? `${entry.heightCompassLen.toFixed(2)} m（恒定）` : t.coordLayout;
    lines.push(`### ${getDomeDisplayName(d, lang)}（Ø${d.diameter.toFixed(2)} m · 高度圆规 H = ${hLen}）`);
    lines.push(`| 层号 | 层中标高 z | 室内半径 r_in | 中心圆规链长 C_i | 备注 |`);
    lines.push(`|---|---|---|---|---|`);
    above.forEach((c, idx) => {
      if (idx === 0 || idx === above.length - 1 || idx % 2 === 0) {
        lines.push(`| 第 ${c.index + 1} 层 | ${c.zMid.toFixed(2)} m | ${c.rIn.toFixed(2)} m | **${c.centerCompassLen.toFixed(2)} m** | ${c.isWall ? r.zoneWall : r.zoneArch} |`);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function generateReportHTML(clusterData, state, lang = 'zh') {
  const t = getT(lang);
  const r = t.report;
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const { B, b, h } = clusterData.bag;
  const dateStr = new Date().toISOString().slice(0, 10);

  const mixInfo = t.mixDetails[mix.preset.id] || t.mixDetails.cement_sandy;
  const plasterInfo = t.plasterDetails[mix.plasterPreset.id] || t.plasterDetails.lime;
  const noteText = formatStructuralNote(
    { noteKey: m.structuralNoteKey, minPierM: m.structuralMinPierM },
    lang
  );

  const domeRows = clusterData.domes
    .map((entry) => {
      const d = entry.dome;
      const sp = d.springlineZ ?? 0;
      const hLen = entry.heightCompassLen ? `${entry.heightCompassLen.toFixed(2)} m` : t.coordLayout;
      const pier = Number.isFinite(entry.openingCheck.minPierM)
        ? `<span class="${entry.openingCheck.ok ? 'tag-ok' : 'tag-warn'}">${entry.openingCheck.minPierM.toFixed(2)} m</span>`
        : '—';
      return `
      <tr>
        <td><strong>${getDomeDisplayName(d, lang)}</strong></td>
        <td class="mono">Ø ${d.diameter.toFixed(2)} m</td>
        <td>${r.archFull[d.archType] || d.archType}</td>
        <td class="mono">${sp >= 0 ? '+' : ''}${sp.toFixed(2)} m</td>
        <td class="mono">${entry.totalHeight.toFixed(2)} m</td>
        <td class="mono">${hLen}</td>
        <td class="mono">${r.strandUnit(entry.wireStrands)}</td>
        <td>${pier}</td>
      </tr>`;
    })
    .join('');

  const activeEntry =
    clusterData.domes.find((d) => d.dome.id === state.selectedDomeId) || clusterData.domes[0];
  const above = activeEntry.courses.filter((c) => !c.isFoundation);
  const compassRows = above
    .filter((_, idx) => idx === 0 || idx === above.length - 1 || idx % 2 === 0)
    .map(
      (c) => `
      <tr>
        <td class="mono">#${c.index + 1}</td>
        <td class="mono">${c.zMid.toFixed(2)} m</td>
        <td class="mono">${c.rIn.toFixed(2)} m</td>
        <td class="mono"><strong>${c.centerCompassLen.toFixed(2)} m</strong></td>
        <td>${c.isWall ? r.zoneWall : r.zoneArch}</td>
      </tr>`
    )
    .join('');

  const activeName = getDomeDisplayName(activeEntry.dome, lang);
  const activeHLen = activeEntry.heightCompassLen
    ? `${activeEntry.heightCompassLen.toFixed(2)} m`
    : t.coordLayout;

  return `
    <div class="report-doc">
      <div class="report-header">
        <div>
          <div class="report-kicker">${r.kicker}</div>
          <h2>${r.docTitle}</h2>
        </div>
        <div class="report-meta mono">
          <div>DATE: ${dateStr}</div>
          <div>UNITS: ${clusterData.domes.length} DOME(S)</div>
        </div>
      </div>

      <div class="report-kpi-row">
        <div class="rkpi"><span>${r.kpiHeight}</span><strong class="mono">${m.maxHeight.toFixed(2)} m</strong></div>
        <div class="rkpi"><span>${r.kpiArea}</span><strong class="mono">${m.interiorArea.toFixed(1)} m²</strong></div>
        <div class="rkpi"><span>${r.kpiSack}</span><strong class="mono">${Math.round(mix.sackLengthWithAllowance)} m</strong><small>${r.kpiSackRolls(mix.sackRolls100m)}</small></div>
        <div class="rkpi"><span>${r.kpiWire}</span><strong class="mono">${Math.round(m.barbedWireM)} m</strong><small>${r.kpiWireRolls(mix.wireRolls400m)}</small></div>
        <div class="rkpi"><span>${r.kpiSf}</span><strong class="mono ${m.safetyFactor >= 1.25 ? 'ok' : 'warn'}">SF ${m.safetyFactor.toFixed(2)}</strong><small>${m.structuralStatus === 'stable' ? r.sfPass : r.sfCheck}</small></div>
      </div>

      <section class="report-sec">
        <h3>${r.sec1}</h3>
        <div class="mix-two-col">
          <div class="mix-card">
            <div class="mix-card-head">
              <strong>${r.cardFillTitle(mixInfo.label)}</strong>
              <span class="mono">${r.cardFillVol(m.compactedFillM3, m.looseFillM3)}</span>
            </div>
            <table class="report-table compact">
              <tbody>
                <tr><td>${r.rowRawEarth(100 - mix.stabilizerPct)}</td><td class="mono right"><strong>${mix.earthVolM3.toFixed(1)} m³</strong></td></tr>
                <tr><td class="sub">${r.rowSandShare(Math.round(mix.preset.sandShare * 100))}</td><td class="mono right sub">${mix.sandVolM3.toFixed(1)} m³</td></tr>
                <tr><td class="sub">${r.rowClayShare(Math.round(mix.preset.claySiltShare * 100))}</td><td class="mono right sub">${mix.clayVolM3.toFixed(1)} m³</td></tr>
                <tr><td>${r.rowStab(mixInfo.stabilizerName, mix.stabilizerPct)}</td><td class="mono right"><strong>${mix.stabilizerPct > 0 ? r.bagsVal(mix.stabilizerKg, mix.stabilizerBags) : '0 kg'}</strong></td></tr>
                <tr><td>${r.rowWater}</td><td class="mono right">${Math.round(mix.mixWaterLiters)} L</td></tr>
              </tbody>
            </table>
            <p class="mix-note">${mixInfo.note}</p>
          </div>

          <div class="mix-card">
            <div class="mix-card-head">
              <strong>${r.cardPlasterTitle(plasterInfo.label)}</strong>
              <span class="mono">${r.cardPlasterArea(mix.totalPlasterAreaM2)}</span>
            </div>
            <table class="report-table compact">
              <tbody>
                <tr><td>${r.rowPlasterSplit}</td><td class="mono right">${mix.outerPlasterAreaM2.toFixed(1)} / ${mix.innerPlasterAreaM2.toFixed(1)} m²</td></tr>
                <tr><td>${r.rowPlasterVol((mix.plasterPreset.thicknessM * 100).toFixed(1))}</td><td class="mono right"><strong>${mix.plasterVolM3.toFixed(2)} m³</strong></td></tr>
                <tr><td>${r.rowPlasterBinder(plasterInfo.binderName)}</td><td class="mono right"><strong>${mix.plasterBinderKg > 0 ? r.bagsVal(mix.plasterBinderKg, mix.plasterBinderBags) : '0 kg'}</strong></td></tr>
                <tr><td>${r.rowPlasterSand}</td><td class="mono right">${mix.plasterSandM3.toFixed(2)} m³</td></tr>
                <tr><td>${r.rowTimber(mix.timber?.doorFrameCount ?? 0, mix.timber?.windowFrameCount ?? 0)}</td><td class="mono right"><strong>${r.valTimber(mix.timber?.plywoodSheets ?? 0, mix.timber?.lumberMeters ?? 0)}</strong></td></tr>
                <tr><td>${r.rowBagSection}</td><td class="mono right">${(B * 100).toFixed(0)}cm → ${(b * 100).toFixed(1)}×${(h * 100).toFixed(1)}cm</td></tr>
              </tbody>
            </table>
            <p class="mix-note">${plasterInfo.note} ${r.timberNote}</p>
          </div>
        </div>
      </section>

      <section class="report-sec">
        <h3>${r.sec2}</h3>
        <table class="report-table">
          <thead>
            <tr>
              <th>${r.thUnit}</th><th>${r.thDia}</th><th>${r.thArch}</th><th>${r.thSpring}</th><th>${r.thHeight}</th><th>${r.thHeightCompass}</th><th>${r.thWire}</th><th>${r.thPier}</th>
            </tr>
          </thead>
          <tbody>${domeRows}</tbody>
        </table>
        <p class="mix-note">${r.sec2Note(noteText)}</p>
      </section>

      <section class="report-sec">
        <h3>${r.sec3(activeName, activeHLen)}</h3>
        <table class="report-table compact">
          <thead>
            <tr><th>${r.thCourse}</th><th>${r.thElev}</th><th>${r.thInnerR}</th><th>${r.thCenterCompass}</th><th>${r.thZone}</th></tr>
          </thead>
          <tbody>${compassRows}</tbody>
        </table>
      </section>
    </div>
  `;
}

export function downloadMarkdownReport(clusterData, state, lang = 'zh') {
  const md = generateMarkdownReport(clusterData, state, lang);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `superadobe-report-${lang}-${Date.now()}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function printReportHTML(clusterData, state, lang = 'zh') {
  const t = getT(lang);
  const html = generateReportHTML(clusterData, state, lang);
  const win = window.open('', '_blank', 'width=980,height=800');
  if (!win) return;
  win.document.write(`<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'zh-CN'}">
<head>
<meta charset="UTF-8" />
<title>SUPERADOBE STUDIO — ${t.report.docTitle}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter", "Noto Sans SC", sans-serif; color: #1f1d1a; margin: 28px 36px; font-size: 12px; line-height: 1.5; }
  .mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
  .report-header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid #1f1d1a; padding-bottom: 12px; margin-bottom: 18px; }
  .report-kicker { font-size: 10px; letter-spacing: 0.14em; color: #8a8176; margin-bottom: 4px; }
  .report-header h2 { margin: 0; font-size: 18px; font-weight: 600; }
  .report-meta { text-align: right; font-size: 10.5px; color: #5c554c; }
  .report-kpi-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 20px; }
  .rkpi { border: 1px solid #d8d0c4; padding: 10px; border-radius: 4px; }
  .rkpi span { display: block; font-size: 10px; color: #766e63; }
  .rkpi strong { display: block; font-size: 15px; margin-top: 2px; }
  .rkpi small { font-size: 10px; color: #8a8176; }
  .report-sec { margin-bottom: 20px; }
  .report-sec h3 { font-size: 12px; letter-spacing: 0.06em; color: #5c554c; border-bottom: 1px solid #e4ddd2; padding-bottom: 6px; margin: 0 0 10px; }
  .mix-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .mix-card { border: 1px solid #dfd8cd; border-radius: 4px; padding: 12px; }
  .mix-card-head { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 11.5px; }
  .report-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  .report-table th, .report-table td { border-bottom: 1px solid #ece6dc; padding: 6px 8px; text-align: left; }
  .report-table th { font-size: 10.5px; color: #766e63; background: #f8f5f0; }
  .report-table .right { text-align: right; }
  .report-table .sub { color: #766e63; font-size: 10.5px; }
  .mix-note { font-size: 10.5px; color: #766e63; margin: 8px 0 0; }
  .ok { color: #2e6f4e; } .warn { color: #9e6a22; }
  @media print { body { margin: 14mm; } }
</style>
</head>
<body>${html}<script>window.onload = () => setTimeout(() => window.print(), 200);</script></body>
</html>`);
  win.document.close();
}
