/**
 * Bilingual i18n dictionary (Chinese / English) for SUPERADOBE STUDIO.
 */

export const STRINGS = {
  zh: {
    pageTitle: 'SUPERADOBE STUDIO — 极简土袋穹顶参数化生成器',
    // Topbar
    modeSingle: '单穹顶',
    modeCluster: '多穹顶组合',
    presetEcodome: 'Eco-Dome',
    presetDoubleEcodome: '双 Eco-Dome',
    presetHoneycomb: '七圆蜂巢',
    presetSeashell: '海螺渐变',
    view3d: '3D',
    viewPlan: '平面',
    viewElev: '立面',
    viewSection: '剖面',
    btnReportTop: '用料报告',
    btnExportTop: '导出剖面图',

    // Left sidebar sections
    secCluster: '穹顶组合',
    btnAddDome: '+ 主穹顶',
    btnAddApse: '+ 扶壁龛',
    lblPosX: '位置 X',
    lblPosY: '标高 Y',
    lblPosZ: '位置 Z',
    lblHostDome: '依附主穹顶',
    lblOrbitDist: '圆心距离',
    lblOrbitAngle: '环绕角度 (360°)',
    badgeMain: '主穹顶',
    badgeApse: '扶壁龛',
    titleDeleteDome: '删除',

    secGeometry: '形态与几何',
    lblArchType: '拱形曲线',
    archPointed: '尖拱',
    archEquilateral: '等边尖拱',
    archParabolic: '抛物线',
    archElliptic: '椭圆拱',
    lblDiameter: '室内直径 Ø',
    lblCurvature: '尖拱曲率偏移 d′',
    lblHeightRatio: '穹顶高跨比 H/Ø',
    lblSpringline: '起拱线标高 Springline',
    springlineSunken: (v) => `${v.toFixed(2)} m（地下）`,
    lblClosedTop: '顶部封闭（螺旋封顶）',
    lblOculus: '天窗半径',

    secOpenings: '土袋与开口',
    lblBagWidth: '土袋平铺宽 B',
    lblFoundation: '基础埋深层数',
    unitRows: (n) => `${n} 层`,
    lblHasDoor: '开启门洞',
    lblDoorMeta: '门洞宽 / 朝向',
    lblEntryStyle: '入口构造',
    entryNone: '无门廊',
    entryVault: '拱形门廊',
    entryButtress: '阶梯扶壁',
    lblWindows: '窗洞数量与形态',
    unitPcs: (n) => `${n} 个`,
    winArched: '尖拱窗',
    winRound: '圆形窗',
    lblWinSizeArched: '窗宽 / 窗高',
    lblWinDiameter: '圆窗直径 Ø',

    secMix: '用料配比',
    lblMixScheme: '土体稳定方案',
    mixCementSandy: '沙土+水泥',
    mixLimeClay: '黏土+石灰',
    mixRawEarth: '纯原土',
    mixRawHint: '100:0 原土',
    lblStabPct: '稳定剂比例（按体积）',
    lblPlasterScheme: '内外抹灰体系',
    plasterLime: '石灰 1:3',
    plasterStabEarth: '稳定土 1:10',
    plasterNone: '暂不抹灰',

    secDisplay: '视图显示',
    pillCourses: '土袋层',
    pillWood: '门窗木框',
    pillWire: '铁丝网',
    pillPlaster: '抹灰壳',
    pillCompass: '双圆规',
    pillSection: '3D剖切',
    lblWoodMode: '木框构造样式 (Khalili)',
    woodFrame: '成品木门窗框',
    woodFormwork: '施工木模 (带楔撑)',
    lblCourseStepper: '逐层建造预览',
    stepperAll: '全部',
    stepperOf: (cur, max) => `${cur} / ${max} 层`,
    titlePlayBuild: '播放逐层建造动画',

    // Viewport HUD & Caption
    hudTitle: 'KHALILI 双圆规放样',
    hudHeightCompass: '高度圆规 H',
    hudCenterCompass: (courseNum) => `中心圆规 C (第${courseNum}层)`,
    coordLayout: '坐标放样',
    viewportCaption: '拖拽旋转 · 滚轮缩放 · 点击穹顶选中',

    // Right panel metrics
    secMetrics: '核心参数',
    mHeight: '总高度',
    mArea: '室内面积',
    mCourses: '土袋层数',
    mCoursesUnit: '层',
    mCoursesSub: (fnd) => `含基础 +${fnd} 层`,
    mSack: '土袋总长',
    mSackSub: (rolls) => `含余量约 ${rolls} 卷`,
    mFill: '土方与配比',
    mFillSubStab: (stabShort, pct, bags) => `${stabShort} ${pct}% · ${bags} 袋`,
    mFillSubRaw: (loose) => `纯原土 · 松散 ${loose.toFixed(1)} m³`,
    mWire: '铁丝估算',
    wireSingle: '层间单道 (Ø≤3m)',
    wireDouble: '层间双道 (Ø>3m)',
    wireMixed: '主双道/壁龛单道',

    // Structural notes
    noteStable: '结构稳定 · 满足叠合与抗滑验算',
    noteStableSunken: '结构稳定 · 地下起拱（土体自然扶壁增益）',
    noteCriticalOverlap: '顶部叠合不足 · 建议加宽土袋或增大尖拱曲率',
    noteCriticalSlip: '局部抗滑/倾覆偏低 · 建议加宽土袋或减小直径',
    noteCautionMargin: '安全裕度偏紧 · 建议适当加宽土袋或降低起拱线',
    noteCautionPier: (pier) => `洞口实墙间距 ${pier.toFixed(2)}m < 1.0m（Khalili 规范建议 ≥ 1.0m）`,
    noteCautionPierCluster: '开洞实墙间距 < 1.0m（Khalili 规范建议 ≥ 1.0m 实墙）',

    // Right panel section preview
    secSectionPreview: '剖面图纸 A–A',
    hintLiveCut: '实时剖切',
    btnExportSvg: '导出 SVG',
    btnExportPng: '导出 PNG',
    btnOpenReportFull: '查看完整用料配比与放样报告 →',

    // Modal toolbar
    modalTitle: '设计与用料配比报告',
    btnDlMd: '下载 Markdown',
    btnPrintPdf: '打印 / 存为 PDF',
    btnClose: '关闭',

    // Mix & Plaster full labels/notes
    stabShortCement: '水泥',
    stabShortLime: '石灰',
    mixDetails: {
      cement_sandy: {
        label: '水泥稳定沙壤土',
        stabilizerName: '硅酸盐水泥 (Portland)',
        note: 'Khalili 推荐永久建筑配比（约 70% 砂砾 + 30% 黏粉土，加水泥干拌后加水湿润成团不滴水）。',
      },
      lime_clay: {
        label: '石灰稳定黏土',
        stabilizerName: '熟石灰粉 (Hydrated Lime)',
        note: '适用于高黏土地区（Khalili p. 29–30：熟石灰需先兑水成浆再与土体拌合）。',
      },
      raw_earth: {
        label: '原土无添加（临时/干燥区）',
        stabilizerName: '无稳定剂',
        note: '适用于干旱区或应急庇护所（需保证原土含足量黏土，握紧可成团不散）。',
      },
    },
    plasterDetails: {
      lime: {
        label: '三层石灰抹灰 (1:3)',
        binderName: '熟石灰 (Lime)',
        note: '透气防水、与生土墙体变形协调，适合长期建筑内外墙饰面。',
      },
      stabilized_earth: {
        label: '稳定土抹灰 (1:10)',
        binderName: '硅酸盐水泥 (Cement)',
        note: 'Khalili 书中使用本地过筛土加约 10% 水泥的分层打底与面层抹灰。',
      },
      none: {
        label: '暂不抹灰（仅土袋）',
        binderName: '无',
        note: '聚丙烯袋不耐紫外线，长期使用需尽快覆盖防晒防水层或抹灰。',
      },
    },

    // Dome preset names
    domeNames: {
      main: '主穹顶',
      centralHall: '中央厅堂',
      apseN: '北侧卧龛',
      apseW: '西侧厨龛',
      apseE: '东侧卫龛',
      livingMain: '起居主穹顶',
      sleepMain: '寝居副穹顶',
      westWingApse: '西翼壁龛',
      northBathApse: '北侧厨卫龛',
      eastStudyApse: '东翼书房龛',
      honeyHub: '蜂巢中庭',
      petal1: '入口穹顶',
      petal2: '东南室',
      petal3: '东北室',
      petal4: '北静室',
      petal5: '西北室',
      petal6: '西南室',
      shell1: '主螺室',
      shell2: '次螺室',
      shell3: '卧龛螺室',
      shell4: '尾端小龛',
      newDome: (n) => `副穹顶 ${n}`,
      newApse: (n) => `壁龛 ${n}`,
    },

    // Report strings
    report: {
      docTitle: '土袋穹顶设计与用料配比报告',
      kicker: 'SUPERADOBE STUDIO · 建筑形态与用料配比规范',
      modeSingle: '单穹顶',
      modeCluster: (n) => `多穹顶组合（${n} 个单元）`,
      kpiHeight: '总高度',
      kpiArea: '室内净面积',
      kpiSack: '土袋总长 (+8%)',
      kpiSackRolls: (n) => `${n} 卷 (100m)`,
      kpiWire: '刺铁丝 (+10%)',
      kpiWireRolls: (n) => `${n} 卷 (400m)`,
      kpiSf: '结构安全系数',
      sfPass: '通过',
      sfCheck: '需关注',
      sec1: '01 · 填料与抹灰用料配比（Khalili Cal-Earth 施工规范）',
      cardFillTitle: (label) => `土袋填料 · ${label}`,
      cardFillVol: (comp, loose) => `夯实 ${comp.toFixed(1)} m³ / 松散 ${loose.toFixed(1)} m³`,
      rowRawEarth: (pct) => `原土 / 沙壤土（${pct}%）`,
      rowSandShare: (pct) => `↳ 建议级配：粗中砂砾（${pct}%）`,
      rowClayShare: (pct) => `↳ 建议级配：黏土 / 粉土（${pct}%）`,
      rowStab: (name, pct) => `稳定剂 · ${name}（${pct}%）`,
      bagsVal: (kg, bags) => `${Math.round(kg)} kg（${bags} 袋）`,
      rowWater: '拌合用水估算（湿润成团不滴水）',
      cardPlasterTitle: (label) => `内外抹灰 · ${label}`,
      cardPlasterArea: (area) => `总面积 ${area.toFixed(1)} m²`,
      rowPlasterSplit: '外墙抹灰面积 / 内墙抹灰面积',
      rowPlasterVol: (cm) => `三层抹灰砂浆方量（约 ${cm} cm）`,
      rowPlasterBinder: (name) => `胶凝材料 · ${name}`,
      rowPlasterSand: '过筛砂 / 过筛细土',
      rowTimber: (doors, wins) => `门窗木框/木模（${doors}门 ${wins}窗）`,
      valTimber: (sheets, meters) => `胶合板 ${sheets} 张 · 木方 ${Math.round(meters)} m`,
      rowBagSection: '土袋平铺 / 夯实断面',
      timberNote: '木模底部垫脱模木楔，拱顶以上砌满 4 层后可脱模复用或留作永久木框（Khalili p. 65, 110）。',
      sec2: '02 · 穹顶单元几何与开洞实墙校核',
      thUnit: '单元',
      thDia: '直径 Ø',
      thArch: '拱形',
      thSpring: '起拱线',
      thHeight: '高度',
      thHeightCompass: '高度圆规 H',
      thWire: '铁丝',
      thPier: '开洞最小实墙',
      strandUnit: (n) => `${n} 道`,
      sec2Note: (note) => `结构校核提示：${note}（Khalili 规范要求相邻主洞口间实墙 ≥ 1.0 m；Ø ≤ 3.0 m 用单道铁丝，Ø > 3.0 m 用双道铁丝）。`,
      sec3: (name, hLen) => `03 · Khalili 双圆规放样表（当前选中：${name} · 高度圆规 H = ${hLen}）`,
      thCourse: '层号',
      thElev: '层中标高 z',
      thInnerR: '室内半径 r_in',
      thCenterCompass: '中心圆规链长 C_i',
      thZone: '区段',
      zoneWall: '直墙段',
      zoneArch: '拱曲段',
      archFull: {
        pointed: '尖拱 (Lancet)',
        equilateral: '等边尖拱 (Equilateral)',
        parabolic: '抛物线拱 (Parabolic)',
        elliptic: '椭圆拱 (Elliptic)',
      },
      entryFull: {
        none: '无门廊',
        vault: '拱形门廊',
        buttress: '阶梯扶壁',
      },
      noDoor: '无外门',
      noWin: '无窗',
      doorDesc: (w, entry) => `门 ${w.toFixed(2)}m（${entry}）`,
      winDesc: (n, shape) => `${n}×${shape === 'round' ? '圆形窗' : '尖拱窗'}`,
    },

    // Section SVG Sheet labels
    svg: {
      title: 'SUPERADOBE STUDIO — 建筑剖面图纸 A–A',
      specTitle: '核心参数与配比汇总',
      rowHeight: '总高度 Max Height',
      rowArea: '室内面积 Interior Area',
      rowCourses: '土袋层数 Courses',
      rowSack: '土袋总长 Sack (+8%)',
      rowFill: '土方估算 Fill (夯实/松散)',
      rowMix: '配比稳定剂 Mix Ratio',
      rowWire: '刺铁丝 Barbed Wire',
      rowPlaster: '内外抹灰面积 Plaster Area',
      rowSf: '结构安全系数 Safety Factor',
      rawEarth: '0% 纯原土',
      bagsSuffix: '袋',
      rollsSuffix: '卷',
      fndSuffix: '基础',
    },
  },

  en: {
    pageTitle: 'SUPERADOBE STUDIO — Minimalist Earthbag Dome Generator',
    // Topbar
    modeSingle: 'Single Dome',
    modeCluster: 'Cluster',
    presetEcodome: 'Eco-Dome',
    presetDoubleEcodome: 'Double Eco-Dome',
    presetHoneycomb: 'Honeycomb 7',
    presetSeashell: 'Seashell',
    view3d: '3D',
    viewPlan: 'Plan',
    viewElev: 'Elev',
    viewSection: 'Section',
    btnReportTop: 'Mix Report',
    btnExportTop: 'Export Section',

    // Left sidebar sections
    secCluster: 'Cluster',
    btnAddDome: '+ Main',
    btnAddApse: '+ Buttress',
    lblPosX: 'Pos X',
    lblPosY: 'Elev Y',
    lblPosZ: 'Pos Z',
    lblHostDome: 'Host Main Dome',
    lblOrbitDist: 'Center Distance',
    lblOrbitAngle: 'Orbit Angle (360°)',
    badgeMain: 'Main',
    badgeApse: 'Apse',
    titleDeleteDome: 'Delete',

    secGeometry: 'Form & Geometry',
    lblArchType: 'Arch Profile',
    archPointed: 'Pointed',
    archEquilateral: 'Equilateral',
    archParabolic: 'Parabolic',
    archElliptic: 'Elliptic',
    lblDiameter: 'Inner Diameter Ø',
    lblCurvature: 'Curvature Offset d′',
    lblHeightRatio: 'Height Ratio H/Ø',
    lblSpringline: 'Springline Elevation',
    springlineSunken: (v) => `${v.toFixed(2)} m (sunken)`,
    lblClosedTop: 'Closed Top (Spiral Cap)',
    lblOculus: 'Oculus Radius',

    secOpenings: 'Earthbag & Openings',
    lblBagWidth: 'Flat Bag Width B',
    lblFoundation: 'Foundation Rows',
    unitRows: (n) => `${n} rows`,
    lblHasDoor: 'Door Opening',
    lblDoorMeta: 'Door Width / Angle',
    lblEntryStyle: 'Entry Structure',
    entryNone: 'None',
    entryVault: 'Entry Vault',
    entryButtress: 'Stepped Buttress',
    lblWindows: 'Windows & Shape',
    unitPcs: (n) => `${n} pcs`,
    winArched: 'Arched',
    winRound: 'Round',
    lblWinSizeArched: 'Window W / H',
    lblWinDiameter: 'Round Window Ø',

    secMix: 'Material Mix Ratio',
    lblMixScheme: 'Earth Stabilization',
    mixCementSandy: 'Sandy + Cement',
    mixLimeClay: 'Clay + Lime',
    mixRawEarth: 'Raw Earth',
    mixRawHint: '100:0 Raw',
    lblStabPct: 'Stabilizer Ratio (Vol.)',
    lblPlasterScheme: 'Plaster System',
    plasterLime: 'Lime 1:3',
    plasterStabEarth: 'Stab. Earth 1:10',
    plasterNone: 'No Plaster',

    secDisplay: 'Display Layers',
    pillCourses: 'Bags',
    pillWood: 'Timber Frames',
    pillWire: 'Barbed Wire',
    pillPlaster: 'Plaster Shell',
    pillCompass: 'Compass',
    pillSection: '3D Cut',
    lblWoodMode: 'Timber Style (Khalili)',
    woodFrame: 'Finished Frame',
    woodFormwork: 'Formwork (Wedges)',
    lblCourseStepper: 'Course Build Stepper',
    stepperAll: 'All',
    stepperOf: (cur, max) => `${cur} / ${max}`,
    titlePlayBuild: 'Play course-by-course build animation',

    // Viewport HUD & Caption
    hudTitle: 'KHALILI TWO-CHAIN COMPASS',
    hudHeightCompass: 'Height Compass H',
    hudCenterCompass: (courseNum) => `Center Compass C (#${courseNum})`,
    coordLayout: 'Coord. Layout',
    viewportCaption: 'Drag to orbit · Scroll to zoom · Click dome to select',

    // Right panel metrics
    secMetrics: 'Core Metrics',
    mHeight: 'Max Height',
    mArea: 'Interior Area',
    mCourses: 'Courses',
    mCoursesUnit: 'rows',
    mCoursesSub: (fnd) => `+${fnd} foundation rows`,
    mSack: 'Sack Length',
    mSackSub: (rolls) => `~${rolls} rolls (100m)`,
    mFill: 'Fill & Mix',
    mFillSubStab: (stabShort, pct, bags) => `${stabShort} ${pct}% · ${bags} bags`,
    mFillSubRaw: (loose) => `Raw · Loose ${loose.toFixed(1)} m³`,
    mWire: 'Barbed Wire',
    wireSingle: '1-strand (Ø≤3m)',
    wireDouble: '2-strand (Ø>3m)',
    wireMixed: 'Main 2× / Apse 1×',

    // Structural notes
    noteStable: 'Structurally stable · Passes overlap & slip checks',
    noteStableSunken: 'Structurally stable · Sunken springline earth buttress bonus',
    noteCriticalOverlap: 'Insufficient top overlap · Increase bag width or arch curvature',
    noteCriticalSlip: 'Low slip/roll-over margin · Widen bags or reduce diameter',
    noteCautionMargin: 'Tight safety margin · Consider wider bags or lower springline',
    noteCautionPier: (pier) => `Wall pier between openings ${pier.toFixed(2)}m < 1.0m (Khalili min ≥ 1.0m)`,
    noteCautionPierCluster: 'Solid pier between openings < 1.0m (Khalili rule: ≥ 1.0m)',

    // Right panel section preview
    secSectionPreview: 'Section A–A',
    hintLiveCut: 'Live Cut',
    btnExportSvg: 'Export SVG',
    btnExportPng: 'Export PNG',
    btnOpenReportFull: 'View Full Mix & Compass Report →',

    // Modal toolbar
    modalTitle: 'Design & Material Mix Report',
    btnDlMd: 'Download Markdown',
    btnPrintPdf: 'Print / Save PDF',
    btnClose: 'Close',

    // Mix & Plaster full labels/notes
    stabShortCement: 'Cement',
    stabShortLime: 'Lime',
    mixDetails: {
      cement_sandy: {
        label: 'Cement-Stabilized Sandy Loam',
        stabilizerName: 'Portland Cement',
        note: 'Khalili permanent shelter standard (~70% sand/gravel + 30% clay/silt; dry-mix with cement, then moisten to squeeze-ball consistency).',
      },
      lime_clay: {
        label: 'Lime-Stabilized Clay Soil',
        stabilizerName: 'Hydrated Lime',
        note: 'Recommended for clay-rich soils (Khalili p. 29–30: mix lime with water first, then blend thoroughly into the soil).',
      },
      raw_earth: {
        label: 'Unstabilized Raw Earth (Arid / Temp)',
        stabilizerName: 'No Stabilizer',
        note: 'Suitable for arid climates or emergency shelters (ensure sufficient clay content so damp soil holds together cleanly when squeezed).',
      },
    },
    plasterDetails: {
      lime: {
        label: '3-Coat Lime Plaster (1:3)',
        binderName: 'Hydrated Lime',
        note: 'Breathable, water-shedding finish compatible with earthen masonry movement.',
      },
      stabilized_earth: {
        label: 'Stabilized Earth Plaster (1:10)',
        binderName: 'Portland Cement',
        note: 'Cal-Earth scratch, brown, and finish coats using sieved local soil stabilized with ~10% cement.',
      },
      none: {
        label: 'Unplastered (Exposed Bags)',
        binderName: 'None',
        note: 'Polypropylene sacks degrade in UV sunlight; cover or plaster promptly for permanent structures.',
      },
    },

    // Dome preset names
    domeNames: {
      main: 'Main Dome',
      centralHall: 'Central Hall',
      apseN: 'North Apse',
      apseW: 'West Apse',
      apseE: 'East Apse',
      livingMain: 'Living Dome',
      sleepMain: 'Bedroom Dome',
      westWingApse: 'West Wing Apse',
      northBathApse: 'North Utility Apse',
      eastStudyApse: 'East Study Apse',
      honeyHub: 'Central Hub',
      petal1: 'Entry Dome',
      petal2: 'SE Chamber',
      petal3: 'NE Chamber',
      petal4: 'North Alcove',
      petal5: 'NW Chamber',
      petal6: 'SW Chamber',
      shell1: 'Primary Shell',
      shell2: 'Secondary Shell',
      shell3: 'Alcove Shell',
      shell4: 'Tail Niche',
      newDome: (n) => `Dome ${n}`,
      newApse: (n) => `Apse ${n}`,
    },

    // Report strings
    report: {
      docTitle: 'SuperAdobe Design & Material Mix Report',
      kicker: 'SUPERADOBE STUDIO · ARCHITECTURAL & MATERIAL SPECIFICATION',
      modeSingle: 'Single Dome',
      modeCluster: (n) => `Multi-Dome Cluster (${n} units)`,
      kpiHeight: 'Max Height',
      kpiArea: 'Interior Area',
      kpiSack: 'Sack Tubing (+8%)',
      kpiSackRolls: (n) => `${n} rolls (100m)`,
      kpiWire: 'Barbed Wire (+10%)',
      kpiWireRolls: (n) => `${n} rolls (400m)`,
      kpiSf: 'Safety Factor',
      sfPass: 'Pass',
      sfCheck: 'Review',
      sec1: '01 · Earth Fill, Plaster & Timber Mix Specification (Khalili Cal-Earth)',
      cardFillTitle: (label) => `Bag Fill · ${label}`,
      cardFillVol: (comp, loose) => `Comp. ${comp.toFixed(1)} m³ / Loose ${loose.toFixed(1)} m³`,
      rowRawEarth: (pct) => `Base Soil / Loam (${pct}%)`,
      rowSandShare: (pct) => `↳ Target Sand & Gravel (${pct}%)`,
      rowClayShare: (pct) => `↳ Target Clay & Silt (${pct}%)`,
      rowStab: (name, pct) => `Stabilizer · ${name} (${pct}%)`,
      bagsVal: (kg, bags) => `${Math.round(kg)} kg (${bags} bags)`,
      rowWater: 'Mixing Water Est. (squeeze-ball moist)',
      cardPlasterTitle: (label) => `Interior & Exterior Plaster · ${label}`,
      cardPlasterArea: (area) => `Total ${area.toFixed(1)} m²`,
      rowPlasterSplit: 'Outer / Inner Surface Area',
      rowPlasterVol: (cm) => `3-Coat Mortar Volume (~${cm} cm)`,
      rowPlasterBinder: (name) => `Binder · ${name}`,
      rowPlasterSand: 'Sieved Sand / Fine Soil',
      rowTimber: (doors, wins) => `Door/Window Frames (${doors}D ${wins}W)`,
      valTimber: (sheets, meters) => `${sheets} Plywood · ${Math.round(meters)} m Lumber`,
      rowBagSection: 'Flat / Compacted Bag Profile',
      timberNote: 'Raise forms on bottom removal wedges; remove after ≥4 cured courses above arch, or leave as permanent timber frames (Khalili p. 65, 110).',
      sec2: '02 · Dome Schedule & Opening Pier Verification',
      thUnit: 'Unit',
      thDia: 'Dia. Ø',
      thArch: 'Arch',
      thSpring: 'Springline',
      thHeight: 'Height',
      thHeightCompass: 'Height Compass H',
      thWire: 'Wire',
      thPier: 'Min Opening Pier',
      strandUnit: (n) => `${n}-str`,
      sec2Note: (note) => `Structural Note: ${note} (Khalili guidelines: ≥ 1.0 m solid wall between openings; 1 wire strand for Ø ≤ 3.0 m, 2 strands for Ø > 3.0 m).`,
      sec3: (name, hLen) => `03 · Khalili Two-Chain Compass Schedule (Selected: ${name} · Height Compass H = ${hLen})`,
      thCourse: 'Course',
      thElev: 'Mid Elev. z',
      thInnerR: 'Inner Radius r_in',
      thCenterCompass: 'Center Compass C_i',
      thZone: 'Zone',
      zoneWall: 'Stem Wall',
      zoneArch: 'Dome Arch',
      archFull: {
        pointed: 'Pointed / Lancet',
        equilateral: 'Equilateral Pointed',
        parabolic: 'Parabolic',
        elliptic: 'Elliptic',
      },
      entryFull: {
        none: 'None',
        vault: 'Entry Vault',
        buttress: 'Stepped Buttress',
      },
      noDoor: 'No Door',
      noWin: 'No Windows',
      doorDesc: (w, entry) => `Door ${w.toFixed(2)}m (${entry})`,
      winDesc: (n, shape) => `${n}× ${shape === 'round' ? 'Round' : 'Arched'} Win`,
    },

    // Section SVG Sheet labels
    svg: {
      title: 'SUPERADOBE STUDIO — ARCHITECTURAL SECTION A–A',
      specTitle: 'SPECIFICATION & MIX SUMMARY',
      rowHeight: 'Max Height',
      rowArea: 'Interior Area',
      rowCourses: 'Courses',
      rowSack: 'Sack Length (+8%)',
      rowFill: 'Fill (Comp / Loose)',
      rowMix: 'Stabilizer Mix',
      rowWire: 'Barbed Wire (+10%)',
      rowPlaster: 'Plaster Area (In+Out)',
      rowSf: 'Safety Factor',
      rawEarth: '0% Raw Earth',
      bagsSuffix: 'bags',
      rollsSuffix: 'rolls',
      fndSuffix: 'fnd',
    },
  },
};

export function getT(lang = 'zh') {
  return STRINGS[lang] || STRINGS.zh;
}

export function getDomeDisplayName(dome, lang = 'zh') {
  const t = getT(lang);
  if (dome.nameKey && t.domeNames[dome.nameKey]) {
    const val = t.domeNames[dome.nameKey];
    return typeof val === 'function' ? val(dome.nameNum ?? 1) : val;
  }
  return dome.name || t.domeNames.main;
}

export function formatStructuralNote(structural, lang = 'zh') {
  const t = getT(lang);
  switch (structural.noteKey) {
    case 'stable_sunken':
      return t.noteStableSunken;
    case 'critical_overlap':
      return t.noteCriticalOverlap;
    case 'critical_slip':
      return t.noteCriticalSlip;
    case 'caution_margin':
      return t.noteCautionMargin;
    case 'caution_pier':
      return t.noteCautionPier(structural.minPierM ?? 0.8);
    case 'caution_pier_cluster':
      return t.noteCautionPierCluster;
    default:
      return t.noteStable;
  }
}

export function formatWireStrandLabel(wireMode, lang = 'zh') {
  const t = getT(lang);
  if (wireMode === 'single') return t.wireSingle;
  if (wireMode === 'double') return t.wireDouble;
  return t.wireMixed;
}
