# SUPERADOBE STUDIO

极简建筑风 **SuperAdobe / Earthbag 土袋穹顶** 3D 参数化生成器，融合 **Nader Khalili《Emergency Sandbag Shelter and Eco-Village Manual》(2008)** 与 **Canadell et al. (2016)** 构造和力学规范，支持单穹顶与多穹顶聚落设计、Khalili 双圆规放样、用料配比报告与建筑剖面图纸（SVG / PNG）导出。

- **在线访问**：https://hicissyli.github.io/superadobe-studio/

## 核心特性

- **单穹顶 & Khalili 经典多穹顶聚落**：
  - 内置 `经典单穹顶`、`Eco-Dome 生态穹顶`（四叶草型）、`双 Eco-Dome`、`七圆蜂巢（Honeycomb in Sevens）`、`海螺渐变（Seashell Spiral）` 预设，支持自由增删与 X/Z 定位。
  - **实体封口 3D 剖切与无隙交接算法**：自动裁切侵入相邻穹顶净空的土袋形成通透尖拱门洞，3D 剖切面实体封口无空心锯齿与阴影伪影。
- **Khalili 双圆规放样与地下起拱线**：
  - 支持将 **起拱线标高（Springline）** 设在地下（土体自然扶壁增益）或地上直墙。
  - 开启 **双圆规** 或拖动 **逐层建造预览** 时，实时渲染高度圆规（Height Compass $H$）与中心圆规（Center Compass $C_i$）链长并输出逐层放样表。
- **开洞与构造硬规则校核**：
  - 支持 **拱形门廊（Entry Vault）** 与 **阶梯扶壁（Stepped Buttress）** 入口构造，以及 **尖拱窗 / 圆形窗（Coiled Round Window）**。
  - 自动校核 Canadell 叠合/抗滑安全系数（SF）、Khalili **开洞实墙间距 $\ge 1.0\text{ m}$** 规则，并按直径分档计算刺铁丝道数（$\varnothing \le 3.0\text{ m}$ 单道，$> 3.0\text{ m}$ 双道）。
- **用料配比与一键报告 / 图纸导出**：
  - 支持 **水泥稳定沙壤土 / 石灰稳定黏土 / 纯原土** 与 **三层石灰抹灰 (1:3) / 稳定土抹灰 (1:10)** 配比计算（精确到原土砂/黏土级配、水泥/石灰袋数、拌合水量、土袋与铁丝卷数）。
  - 一键导出 **SVG / 高清 PNG 建筑剖面图纸**，以及支持打印存 PDF / 下载 Markdown 的 **完整设计与用料配比报告**。

## 本地运行

```bash
npm install
npm run dev
```
