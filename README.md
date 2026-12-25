# SUPERADOBE STUDIO

极简建筑风 **SuperAdobe / Earthbag 土袋穹顶** 3D 参数化生成器，支持单穹顶与多穹顶组合设计、实时结构验算与建筑剖面图纸（SVG / PNG）导出。

## 核心特性

- **单穹顶 & 多穹顶组合**：内置 `经典单穹顶`、`Eco-Dome 生态穹顶`（主穹顶 + 3 对称壁龛）、`双穹顶连通`、`三叶聚落` 预设，并支持自由增减与拖动定位。
- **干净的多穹顶交接算法**：自动裁切侵入相邻穹顶内部净空的土袋层，形成通透的尖拱连通门洞，并在墙体交叠区采用交错缝合（sewn courses）处理。
- **基于工程文献的几何与结构验算**：
  - 4 种拱形曲线（尖拱 Pointed / 等边尖拱 Equilateral / 抛物线 Parabolic / 椭圆拱 Elliptic），源自 Canadell, Blanco & Cavalaro (2016) *Materials & Design* 96: 270–282 与 Nader Khalili 双圆规法。
  - 土袋平铺宽度自动换算夯实尺寸（$b \approx 0.71B,\; h \approx 0.29B$），实时计算叠合与抗滑安全系数（SF）。
- **极简核心参数与剖面图纸导出**：
  - 实时统计总高度、室内净面积（多穹顶去重并集面积）、土袋层数与总长、夯实/松散土方量、层间双道铁丝估算。
  - 一键导出包含 **Section A–A 剖面图 + Key Plan 平面定位 + 参数表** 的高清 PNG 或矢量 SVG 建筑图纸。

## 本地运行

```bash
npm install
npm run dev
```

## 构建与部署

```bash
npm run build
```

仓库已配置 `.github/workflows/deploy.yml`，在 GitHub 仓库的 **Settings → Pages → Source** 中选择 **GitHub Actions** 即可自动部署上线。
