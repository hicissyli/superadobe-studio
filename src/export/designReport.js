/**
 * SuperAdobe Architectural Design, Material Mix Ratio & Khalili Two-Chain Compass Report Generator.
 * Supports:
 * 1. Rich HTML preview inside the Studio Report Modal
 * 2. Clean Printable PDF layout (via print window)
 * 3. Markdown (.md) report download
 */

const ARCH_LABELS = {
  pointed: '尖拱 (Lancet / Pointed)',
  equilateral: '等边尖拱 (Equilateral)',
  parabolic: '抛物线拱 (Parabolic)',
  elliptic: '椭圆拱 (Elliptic)',
};

const ENTRY_LABELS = {
  none: '无门廊',
  vault: '拱形门廊 (Entry Vault)',
  buttress: '阶梯扶壁 (Stepped Buttress)',
};

/**
 * Generate structured Markdown report for download.
 */
export function generateMarkdownReport(clusterData, state) {
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const { B, b, h } = clusterData.bag;
  const dateStr = new Date().toISOString().slice(0, 10);

  const lines = [];
  lines.push(`# SUPERADOBE STUDIO — 设计与用料配比报告`);
  lines.push(`> 生成日期：${dateStr} · 设计模式：${state.mode === 'single' ? '单穹顶' : `多穹顶组合（${clusterData.domes.length} 个单元）`}`);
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
  lines.push(`| 刺铁丝总长 | **${Math.round(m.barbedWireM)} m** | ${mix.wireStrandLabel}，含 10% 搭接（${mix.wireRolls400m} 卷 × 400m） |`);
  lines.push(`| 结构安全系数 | **SF ${m.safetyFactor.toFixed(2)}** | ${m.structuralNote} |`);
  lines.push('');

  lines.push(`## 2. 穹顶单元清单与开洞校核`);
  lines.push(`| 单元 | 室内直径 Ø | 拱形 | 起拱线 | 总高 | 铁丝道数 | 开口配置 | 开洞实墙间距 |`);
  lines.push(`|---|---|---|---|---|---|---|---|`);
  for (const entry of clusterData.domes) {
    const d = entry.dome;
    const sp = d.springlineZ ?? 0;
    const openStr = [
      d.hasDoor ? `门 ${(d.doorWidth ?? 0.95).toFixed(2)}m（${ENTRY_LABELS[d.entryStyle ?? 'none']}）` : '无外门',
      (d.windowCount ?? 0) > 0 ? `${d.windowCount}×${d.windowShape === 'round' ? '圆形窗' : '尖拱窗'}` : '无窗',
    ].join(' / ');
    const pierStr = Number.isFinite(entry.openingCheck.minPierM)
      ? `${entry.openingCheck.minPierM.toFixed(2)} m ${entry.openingCheck.ok ? '✓' : '⚠ <1.0m'}`
      : '—';
    lines.push(
      `| ${d.name} | ${d.diameter.toFixed(2)} m | ${ARCH_LABELS[d.archType] || d.archType} | ${sp >= 0 ? '+' : ''}${sp.toFixed(2)} m | ${entry.totalHeight.toFixed(2)} m | ${entry.wireStrands} 道/层 | ${openStr} | ${pierStr} |`
    );
  }
  lines.push('');

  lines.push(`## 3. 用料配比与采购清单（依据 Khalili 2008 & Canadell 2016）`);
  lines.push(`### 3.1 土袋填料配比：${mix.preset.label}`);
  lines.push(`- **体积配比**：原土/沙壤土 **${100 - mix.stabilizerPct}%** ：${mix.preset.stabilizerName} **${mix.stabilizerPct}%**`);
  lines.push(`- **理想原土级配参考**：粗/中砂砾约 **${Math.round(mix.preset.sandShare * 100)}%**（${mix.sandVolM3.toFixed(1)} m³）+ 黏土/粉土约 **${Math.round(mix.preset.claySiltShare * 100)}%**（${mix.clayVolM3.toFixed(1)} m³）`);
  lines.push(`- **原土总需求（松散）**：**${mix.earthVolM3.toFixed(1)} m³**`);
  if (mix.stabilizerPct > 0) {
    lines.push(
      `- **稳定剂用量（${mix.preset.stabilizerName}）**：**${mix.stabilizerVolM3.toFixed(2)} m³** ≈ **${Math.round(mix.stabilizerKg)} kg**（约 **${mix.stabilizerBags} 袋**，按 ${mix.preset.bagUnitKg} kg/袋计）`
    );
  } else {
    lines.push(`- **稳定剂用量**：0 kg（纯原土模式）`);
  }
  lines.push(`- **拌合用水估算**：约 **${Math.round(mix.mixWaterLiters)} L**（现场以手握成团、不滴水为准）`);
  lines.push(`- **施工要点**：${mix.preset.note}`);
  lines.push('');

  lines.push(`### 3.2 内外抹灰配比：${mix.plasterPreset.label}`);
  lines.push(`- **抹灰总面积**：**${mix.totalPlasterAreaM2.toFixed(1)} m²**（外墙 ${mix.outerPlasterAreaM2.toFixed(1)} m² + 内墙 ${mix.innerPlasterAreaM2.toFixed(1)} m²）`);
  if (mix.plasterPreset.thicknessM > 0) {
    lines.push(`- **抹灰砂浆总方量**（三层约 ${(mix.plasterPreset.thicknessM * 100).toFixed(1)} cm）：**${mix.plasterVolM3.toFixed(2)} m³**`);
    lines.push(
      `- **胶凝材料（${mix.plasterPreset.binderName}）**：约 **${Math.round(mix.plasterBinderKg)} kg**（约 **${mix.plasterBinderBags} 袋**，按 ${mix.plasterPreset.bagUnitKg} kg/袋计）`
    );
    lines.push(`- **过筛砂 / 过筛细土**：约 **${mix.plasterSandM3.toFixed(2)} m³**`);
  }
  lines.push(`- **饰面说明**：${mix.plasterPreset.note}`);
  lines.push('');

  lines.push(`### 3.3 土袋、铁丝与门窗木模采购汇总`);
  lines.push(`- **聚丙烯连续土袋（${(B * 100).toFixed(0)} cm 宽）**：${Math.round(mix.sackLengthWithAllowance)} m → 建议采购 **${mix.sackRolls100m} 卷**（100 m/卷）`);
  lines.push(`- **四股刺铁丝（Barbed Wire）**：${Math.round(m.barbedWireM)} m → 建议采购 **${mix.wireRolls400m} 卷**（400 m/卷）`);
  if (mix.timber) {
    lines.push(
      `- **门窗木框 / 拱形木模**（门 ${mix.timber.doorFrameCount} 套 · 窗 ${mix.timber.windowFrameCount} 套）：胶合板约 **${mix.timber.plywoodAreaM2.toFixed(1)} m²**（约 **${mix.timber.plywoodSheets} 张** 1.22×2.44m 标准板）+ 支撑木方/木条 **${Math.round(mix.timber.lumberMeters)} m**`
    );
    lines.push(
      `  - *Khalili 施工提示（p. 65, 110）*：木模底部须垫脱模木楔并加内部横撑；拱顶上方至少砌完 4 层土袋硬化后敲出木楔脱模复循环使用，或保留作永久木门窗框。`
    );
  }
  lines.push('');

  lines.push(`## 4. Khalili 双圆规施工放样表（Appendix IV · Two-Chain Compass）`);
  lines.push(`> 现场用法：高度圆规（Height Compass）固定于外墙外缘，长度恒定；每砌一层拉紧两根链条在当前层中线交汇，即可直接定出该层中心圆规（Center Compass）链长。`);
  lines.push('');

  for (const entry of clusterData.domes) {
    const d = entry.dome;
    const above = entry.courses.filter((c) => !c.isFoundation);
    const hLen = entry.heightCompassLen ? `${entry.heightCompassLen.toFixed(2)} m（恒定）` : '坐标放样（非单圆弧）';
    lines.push(`### ${d.name}（Ø${d.diameter.toFixed(2)} m · 高度圆规 H = ${hLen}）`);
    lines.push(`| 层号 | 层中标高 z | 室内半径 r_in | 中心圆规链长 C_i | 备注 |`);
    lines.push(`|---|---|---|---|---|`);
    // Sample every 2nd course plus first & last to keep report crisp and scannable
    above.forEach((c, idx) => {
      if (idx === 0 || idx === above.length - 1 || idx % 2 === 0) {
        lines.push(
          `| 第 ${c.index + 1} 层 | ${c.zMid.toFixed(2)} m | ${c.rIn.toFixed(2)} m | **${c.centerCompassLen.toFixed(2)} m** | ${c.isWall ? '直墙段' : '拱曲段'} |`
        );
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Render clean HTML content for the in-app Design Report Modal & Printable PDF view.
 */
export function generateReportHTML(clusterData, state) {
  const m = clusterData.metrics;
  const mix = clusterData.mix;
  const { B, b, h } = clusterData.bag;
  const dateStr = new Date().toISOString().slice(0, 10);

  const domeRows = clusterData.domes
    .map((entry) => {
      const d = entry.dome;
      const sp = d.springlineZ ?? 0;
      const hLen = entry.heightCompassLen ? `${entry.heightCompassLen.toFixed(2)} m` : '坐标放样';
      const pier = Number.isFinite(entry.openingCheck.minPierM)
        ? `<span class="${entry.openingCheck.ok ? 'tag-ok' : 'tag-warn'}">${entry.openingCheck.minPierM.toFixed(2)} m</span>`
        : '—';
      return `
      <tr>
        <td><strong>${d.name}</strong></td>
        <td class="mono">Ø ${d.diameter.toFixed(2)} m</td>
        <td>${ARCH_LABELS[d.archType] || d.archType}</td>
        <td class="mono">${sp >= 0 ? '+' : ''}${sp.toFixed(2)} m</td>
        <td class="mono">${entry.totalHeight.toFixed(2)} m</td>
        <td class="mono">${hLen}</td>
        <td class="mono">${entry.wireStrands} 道</td>
        <td>${pier}</td>
      </tr>`;
    })
    .join('');

  // Compass schedule for primary / selected dome (first dome in list or selected)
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
        <td>${c.isWall ? '直墙段' : '拱曲段'}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="report-doc">
      <div class="report-header">
        <div>
          <div class="report-kicker">SUPERADOBE STUDIO · ARCHITECTURAL &amp; MATERIAL SPECIFICATION</div>
          <h2>土袋穹顶设计与用料配比报告</h2>
        </div>
        <div class="report-meta mono">
          <div>DATE: ${dateStr}</div>
          <div>UNITS: ${clusterData.domes.length} DOME(S)</div>
        </div>
      </div>

      <div class="report-kpi-row">
        <div class="rkpi"><span>总高度</span><strong class="mono">${m.maxHeight.toFixed(2)} m</strong></div>
        <div class="rkpi"><span>室内净面积</span><strong class="mono">${m.interiorArea.toFixed(1)} m²</strong></div>
        <div class="rkpi"><span>土袋总长 (+8%)</span><strong class="mono">${Math.round(mix.sackLengthWithAllowance)} m</strong><small>${mix.sackRolls100m} 卷 (100m)</small></div>
        <div class="rkpi"><span>刺铁丝 (+10%)</span><strong class="mono">${Math.round(m.barbedWireM)} m</strong><small>${mix.wireRolls400m} 卷 (400m)</small></div>
        <div class="rkpi"><span>结构安全系数</span><strong class="mono ${m.safetyFactor >= 1.25 ? 'ok' : 'warn'}">SF ${m.safetyFactor.toFixed(2)}</strong><small>${m.structuralStatus === 'stable' ? '通过' : '需关注'}</small></div>
      </div>

      <section class="report-sec">
        <h3>01 · 填料与抹灰用料配比（Khalili Cal-Earth 施工规范）</h3>
        <div class="mix-two-col">
          <div class="mix-card">
            <div class="mix-card-head">
              <strong>土袋填料 · ${mix.preset.label}</strong>
              <span class="mono">夯实 ${m.compactedFillM3.toFixed(1)} m³ / 松散 ${m.looseFillM3.toFixed(1)} m³</span>
            </div>
            <table class="report-table compact">
              <tbody>
                <tr><td>原土 / 沙壤土（${100 - mix.stabilizerPct}%）</td><td class="mono right"><strong>${mix.earthVolM3.toFixed(1)} m³</strong></td></tr>
                <tr><td class="sub">↳ 建议级配：粗中砂砾（${Math.round(mix.preset.sandShare * 100)}%）</td><td class="mono right sub">${mix.sandVolM3.toFixed(1)} m³</td></tr>
                <tr><td class="sub">↳ 建议级配：黏土 / 粉土（${Math.round(mix.preset.claySiltShare * 100)}%）</td><td class="mono right sub">${mix.clayVolM3.toFixed(1)} m³</td></tr>
                <tr><td>稳定剂 · ${mix.preset.stabilizerName}（${mix.stabilizerPct}%）</td><td class="mono right"><strong>${mix.stabilizerPct > 0 ? `${Math.round(mix.stabilizerKg)} kg（${mix.stabilizerBags} 袋）` : '0 kg'}</strong></td></tr>
                <tr><td>拌合用水估算（湿润成团不滴水）</td><td class="mono right">${Math.round(mix.mixWaterLiters)} L</td></tr>
              </tbody>
            </table>
            <p class="mix-note">${mix.preset.note}</p>
          </div>

          <div class="mix-card">
            <div class="mix-card-head">
              <strong>内外抹灰 · ${mix.plasterPreset.label}</strong>
              <span class="mono">总面积 ${mix.totalPlasterAreaM2.toFixed(1)} m²</span>
            </div>
            <table class="report-table compact">
              <tbody>
                <tr><td>外墙抹灰面积 / 内墙抹灰面积</td><td class="mono right">${mix.outerPlasterAreaM2.toFixed(1)} / ${mix.innerPlasterAreaM2.toFixed(1)} m²</td></tr>
                <tr><td>三层抹灰砂浆方量（约 ${(mix.plasterPreset.thicknessM * 100).toFixed(1)} cm）</td><td class="mono right"><strong>${mix.plasterVolM3.toFixed(2)} m³</strong></td></tr>
                <tr><td>胶凝材料 · ${mix.plasterPreset.binderName}</td><td class="mono right"><strong>${mix.plasterBinderKg > 0 ? `${Math.round(mix.plasterBinderKg)} kg（${mix.plasterBinderBags} 袋）` : '0 kg'}</strong></td></tr>
                <tr><td>过筛砂 / 过筛细土</td><td class="mono right">${mix.plasterSandM3.toFixed(2)} m³</td></tr>
                <tr><td>门窗木框/木模（${mix.timber?.doorFrameCount ?? 0}门 ${mix.timber?.windowFrameCount ?? 0}窗）</td><td class="mono right"><strong>胶合板 ${mix.timber?.plywoodSheets ?? 0} 张 · 木方 ${Math.round(mix.timber?.lumberMeters ?? 0)} m</strong></td></tr>
                <tr><td>土袋平铺 / 夯实断面</td><td class="mono right">${(B * 100).toFixed(0)}cm → ${(b * 100).toFixed(1)}×${(h * 100).toFixed(1)}cm</td></tr>
              </tbody>
            </table>
            <p class="mix-note">${mix.plasterPreset.note} 木模底部垫脱模木楔，拱顶以上砌满 4 层后可脱模复用或留作永久木框（Khalili p. 65, 110）。</p>
          </div>
        </div>
      </section>

      <section class="report-sec">
        <h3>02 · 穹顶单元几何与开洞实墙校核</h3>
        <table class="report-table">
          <thead>
            <tr>
              <th>单元</th><th>直径 Ø</th><th>拱形</th><th>起拱线</th><th>高度</th><th>高度圆规 H</th><th>铁丝</th><th>开洞最小实墙</th>
            </tr>
          </thead>
          <tbody>${domeRows}</tbody>
        </table>
        <p class="mix-note">结构校核提示：${m.structuralNote}（Khalili 规范要求相邻主洞口间实墙 ≥ 1.0 m；Ø ≤ 3.0 m 用单道铁丝，Ø &gt; 3.0 m 用双道铁丝）。</p>
      </section>

      <section class="report-sec">
        <h3>03 · Khalili 双圆规放样表（当前选中：${activeEntry.dome.name} · 高度圆规 H = ${activeEntry.heightCompassLen ? activeEntry.heightCompassLen.toFixed(2) + ' m' : '坐标放样'}）</h3>
        <table class="report-table compact">
          <thead>
            <tr><th>层号</th><th>层中标高 z</th><th>室内半径 r_in</th><th>中心圆规链长 C_i</th><th>区段</th></tr>
          </thead>
          <tbody>${compassRows}</tbody>
        </table>
      </section>
    </div>
  `;
}

export function downloadMarkdownReport(clusterData, state) {
  const md = generateMarkdownReport(clusterData, state);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `superadobe-report-${Date.now()}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

export function printReportHTML(clusterData, state) {
  const html = generateReportHTML(clusterData, state);
  const win = window.open('', '_blank', 'width=980,height=800');
  if (!win) return;
  win.document.write(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<title>SUPERADOBE STUDIO — 设计与用料配比报告</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Noto Sans SC", "Inter", sans-serif; color: #1f1d1a; margin: 28px 36px; font-size: 12px; line-height: 1.5; }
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
