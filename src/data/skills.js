/**
 * 能力指標定義：技能維度、各路徑目標分數、每門課對技能的加分
 *
 * ── 技能維度設計說明 ──────────────────────────────────────────
 * 維度對齊平台課程大廳的「探索領域」分類，分成：
 *   工程技術 (Engineering)：前端開發、後端開發、資料科學
 *   設計創意 (Design)：UI/UX 設計、平面設計、產品策略
 * ──────────────────────────────────────────────────────────────
 */

/* ── 技能維度分組定義（對齊課程大廳側欄分類） ── */
export const skillGroups = [
  {
    label: "工程技術",
    sublabel: "Engineering",
    color: "#3672B5",
    icon: "fa-solid fa-code",
    dimensions: [
      { key: "frontendDev", label: "前端開發" },
      { key: "backendDev", label: "後端開發" },
      { key: "dataScience", label: "資料科學" },
    ],
  },
  {
    label: "設計創意",
    sublabel: "Design",
    color: "#8B5CF6",
    icon: "fa-solid fa-palette",
    dimensions: [
      { key: "uiuxDesign", label: "UI/UX 設計" },
      { key: "graphicDesign", label: "平面設計" },
      { key: "productStrategy", label: "產品策略" },
    ],
  },
];

/* ── 方便查表的 flat label map ── */
export const skillLabels = Object.fromEntries(
  skillGroups.flatMap((g) => g.dimensions.map((d) => [d.key, d.label])),
);

/* ── 路徑技能細項定義（每條路徑獨立的子技能維度） ── */
export const pathSkills = {
  frontendDev: {
    label: "前端開發",
    color: "#3672B5",
    icon: "fa-solid fa-code",
    dimensions: [
      { key: "htmlCss", label: "HTML / CSS 切版" },
      { key: "javascript", label: "JavaScript 語法與邏輯" },
      { key: "cssAdvanced", label: "CSS 動畫與進階設計" },
      { key: "framework", label: "前端框架 (React / Vue)" },
      { key: "responsive", label: "響應式設計與 Tailwind" },
      { key: "tooling", label: "TypeScript 與工程工具" },
    ],
  },
  backendDev: {
    label: "後端開發",
    color: "#3672B5",
    icon: "fa-solid fa-server",
    dimensions: [
      { key: "nodeBasic", label: "Node.js 伺服器基礎" },
      { key: "apiDesign", label: "RESTful API 設計" },
      { key: "database", label: "資料庫操作" },
      { key: "auth", label: "認證與授權機制" },
      { key: "cloud", label: "雲端服務與部署" },
    ],
  },
  dataScience: {
    label: "資料科學",
    color: "#3672B5",
    icon: "fa-solid fa-chart-line",
    dimensions: [
      { key: "python", label: "Python 程式設計" },
      { key: "statistics", label: "統計學與機率" },
      { key: "dataViz", label: "資料視覺化" },
      { key: "machineLearning", label: "機器學習" },
      { key: "nlp", label: "自然語言處理" },
    ],
  },
  uiuxDesign: {
    label: "UI/UX 設計",
    color: "#8B5CF6",
    icon: "fa-solid fa-pen-nib",
    dimensions: [
      { key: "figma", label: "Figma 工具操作" },
      { key: "uxResearch", label: "使用者研究與訪談" },
      { key: "wireframe", label: "線框圖與資訊架構" },
      { key: "prototype", label: "互動原型設計" },
      { key: "visualDesign", label: "視覺設計與色彩" },
      { key: "designSystem", label: "設計系統建構" },
    ],
  },
  graphicDesign: {
    label: "平面設計",
    color: "#8B5CF6",
    icon: "fa-solid fa-palette",
    dimensions: [
      { key: "typography", label: "排版與字體設計" },
      { key: "colorTheory", label: "色彩理論與應用" },
      { key: "illustration", label: "插畫與圖像處理" },
      { key: "branding", label: "品牌識別設計" },
      { key: "socialMedia", label: "社群視覺設計" },
    ],
  },
  productStrategy: {
    label: "產品策略",
    color: "#8B5CF6",
    icon: "fa-solid fa-bullseye",
    dimensions: [
      { key: "pmBasic", label: "產品管理基礎" },
      { key: "marketResearch", label: "市場研究與競品分析" },
      { key: "dataDecision", label: "數據驅動決策" },
      { key: "agile", label: "敏捷開發流程" },
      { key: "growthHack", label: "成長策略與實驗" },
    ],
  },
};

/* ── 路徑技能目標分數 ── */
export const pathTargets = {
  frontendDev: {
    htmlCss: 90,
    javascript: 85,
    cssAdvanced: 75,
    framework: 80,
    responsive: 70,
    tooling: 65,
  },
  backendDev: {
    nodeBasic: 80,
    apiDesign: 75,
    database: 70,
    auth: 65,
    cloud: 60,
  },
  dataScience: {
    python: 80,
    statistics: 75,
    dataViz: 70,
    machineLearning: 65,
    nlp: 55,
  },
  uiuxDesign: {
    figma: 85,
    uxResearch: 70,
    wireframe: 75,
    prototype: 80,
    visualDesign: 70,
    designSystem: 65,
  },
  graphicDesign: {
    typography: 70,
    colorTheory: 65,
    illustration: 60,
    branding: 55,
    socialMedia: 60,
  },
  productStrategy: {
    pmBasic: 70,
    marketResearch: 65,
    dataDecision: 60,
    agile: 55,
    growthHack: 50,
  },
};

/* ── 每門課在各路徑細項的貢獻分數（依課程 ID 索引） ── */
export const coursePathImpact = {
  1: {
    frontendDev: { htmlCss: 40, cssAdvanced: 5, responsive: 15 },
  },
  2: {
    frontendDev: { javascript: 45, framework: 5, tooling: 5 },
    backendDev: { nodeBasic: 10 },
  },
  4: {
    frontendDev: { htmlCss: 10, cssAdvanced: 35, responsive: 10 },
    uiuxDesign: { visualDesign: 10 },
    graphicDesign: { typography: 5, colorTheory: 5 },
  },
  5: {
    frontendDev: { javascript: 10, framework: 40, responsive: 5, tooling: 10 },
    backendDev: { apiDesign: 5 },
    productStrategy: { agile: 5 },
  },
  7: {
    frontendDev: { javascript: 10, framework: 5, tooling: 30 },
    backendDev: { nodeBasic: 5, apiDesign: 5 },
  },
  11: {
    uiuxDesign: {
      figma: 10,
      uxResearch: 20,
      wireframe: 15,
      prototype: 5,
      visualDesign: 10,
      designSystem: 5,
    },
    graphicDesign: { colorTheory: 5 },
    productStrategy: { pmBasic: 5 },
  },
  12: {
    uiuxDesign: {
      figma: 35,
      wireframe: 5,
      prototype: 10,
      visualDesign: 5,
      designSystem: 5,
    },
    graphicDesign: { illustration: 5, branding: 5 },
  },
  14: {
    uiuxDesign: {
      figma: 10,
      uxResearch: 5,
      wireframe: 5,
      prototype: 35,
      designSystem: 5,
    },
    productStrategy: { pmBasic: 5, dataDecision: 5 },
  },
  43: {
    backendDev: { nodeBasic: 35, apiDesign: 10, database: 10, cloud: 5 },
    frontendDev: { javascript: 5 },
    dataScience: { python: 5 },
  },
  15: {
    uiuxDesign: { figma: 5, visualDesign: 5, designSystem: 35 },
    graphicDesign: { branding: 10, typography: 5 },
    productStrategy: { pmBasic: 5, agile: 10 },
  },
  3: { frontendDev: { framework: 30, javascript: 10 } },
  6: { frontendDev: { tooling: 30, framework: 5 }, backendDev: { cloud: 10 } },
  8: { frontendDev: { framework: 30, javascript: 15, responsive: 10, tooling: 10 }, backendDev: { apiDesign: 10, database: 5 } },
  9: { frontendDev: { framework: 25, javascript: 20 }, backendDev: { apiDesign: 15, nodeBasic: 10 } },
  10: { frontendDev: { framework: 30, javascript: 15, tooling: 10 }, productStrategy: { agile: 10 } },
  13: { uiuxDesign: { visualDesign: 35, designSystem: 5 }, graphicDesign: { colorTheory: 20, typography: 10 } },
  16: { uiuxDesign: { figma: 35, designSystem: 20, prototype: 10 } },
  17: { uiuxDesign: { uxResearch: 20, wireframe: 15, prototype: 20, visualDesign: 15, figma: 10 } },
  18: { uiuxDesign: { visualDesign: 25, designSystem: 20, figma: 15 }, dataScience: { dataViz: 10 } },
  19: { uiuxDesign: { visualDesign: 30, wireframe: 10, figma: 10 }, graphicDesign: { branding: 15 } },
  20: { frontendDev: { framework: 30, javascript: 10 } },
  21: { frontendDev: { cssAdvanced: 20, responsive: 25, tooling: 5 } },
  22: { frontendDev: { responsive: 30, htmlCss: 10, cssAdvanced: 5 } },
  23: { frontendDev: { framework: 35, javascript: 10, tooling: 5 } },
  24: { frontendDev: { framework: 30, tooling: 15 }, backendDev: { apiDesign: 10, cloud: 5 } },
  25: { frontendDev: { framework: 30, tooling: 10 }, backendDev: { apiDesign: 10, nodeBasic: 5 } },
  26: { frontendDev: { framework: 30, responsive: 15, javascript: 10 }, backendDev: { apiDesign: 10 } },
  27: { frontendDev: { framework: 30, javascript: 15, responsive: 10, tooling: 10 } },
  28: { frontendDev: { framework: 25, tooling: 20 }, backendDev: { database: 10, apiDesign: 10 } },
  29: { frontendDev: { responsive: 25, framework: 20, javascript: 10 }, backendDev: { database: 10 } },
  30: { frontendDev: { cssAdvanced: 20, framework: 20, responsive: 15 }, uiuxDesign: { visualDesign: 10 } },
  31: { uiuxDesign: { uxResearch: 15, wireframe: 10, prototype: 5 }, productStrategy: { growthHack: 5 } },
  32: { uiuxDesign: { uxResearch: 40, wireframe: 5 }, productStrategy: { marketResearch: 15 } },
  33: { uiuxDesign: { wireframe: 40, uxResearch: 10 } },
  34: { uiuxDesign: { prototype: 30, visualDesign: 15, figma: 10 }, graphicDesign: { illustration: 5 } },
  35: { uiuxDesign: { designSystem: 15, visualDesign: 15, uxResearch: 10 }, frontendDev: { htmlCss: 10 } },
  36: { uiuxDesign: { uxResearch: 25, wireframe: 10 }, productStrategy: { pmBasic: 10, agile: 5 } },
  37: { uiuxDesign: { designSystem: 25, visualDesign: 15, figma: 5 } },
  38: { uiuxDesign: { prototype: 25, visualDesign: 20, wireframe: 15, uxResearch: 10 } },
  39: { uiuxDesign: { prototype: 25, uxResearch: 20, wireframe: 10 }, productStrategy: { agile: 15 } },
  40: { uiuxDesign: { uxResearch: 20, visualDesign: 20, prototype: 15, wireframe: 10 } },
  41: { uiuxDesign: { visualDesign: 20, prototype: 10, figma: 10 } },
  42: { uiuxDesign: { figma: 15, uxResearch: 20, prototype: 15 }, productStrategy: { dataDecision: 10 } },
  44: { backendDev: { database: 40 }, dataScience: { dataViz: 5 } },
  45: { backendDev: { apiDesign: 40, nodeBasic: 5 } },
  46: { backendDev: { auth: 45, apiDesign: 5 } },
  47: { backendDev: { cloud: 45 }, frontendDev: { tooling: 10 } },
  48: { backendDev: { database: 35, nodeBasic: 5 } },
  49: { backendDev: { apiDesign: 25, database: 20, auth: 15, nodeBasic: 15 } },
  50: { backendDev: { nodeBasic: 25, apiDesign: 20, cloud: 5 } },
  51: { backendDev: { cloud: 30, apiDesign: 20, nodeBasic: 10 } },
  52: { dataScience: { python: 45 }, backendDev: { nodeBasic: 5 } },
  53: { dataScience: { statistics: 35, dataViz: 20 } },
  54: { dataScience: { python: 30, dataViz: 5, statistics: 5 } },
  55: { dataScience: { machineLearning: 40, python: 10, statistics: 5 } },
  56: { dataScience: { machineLearning: 35, nlp: 10, python: 5 } },
  57: { dataScience: { dataViz: 10, statistics: 10 }, backendDev: { database: 25 } },
  58: { dataScience: { python: 20, statistics: 20, dataViz: 15 }, productStrategy: { dataDecision: 15 } },
  59: { dataScience: { nlp: 50, machineLearning: 15, python: 5 } },
  60: { dataScience: { dataViz: 40, python: 15 }, productStrategy: { dataDecision: 10 } },
  61: { graphicDesign: { typography: 30, colorTheory: 10 }, uiuxDesign: { visualDesign: 10 } },
  62: { graphicDesign: { illustration: 40, branding: 5 } },
  63: { graphicDesign: { illustration: 25, colorTheory: 15, socialMedia: 5 } },
  64: { graphicDesign: { typography: 45, branding: 5 } },
  65: { graphicDesign: { branding: 45, colorTheory: 10 }, uiuxDesign: { designSystem: 5 } },
  66: { graphicDesign: { typography: 30, branding: 5 } },
  67: { graphicDesign: { branding: 35, colorTheory: 20, typography: 15, illustration: 15 } },
  68: { graphicDesign: { socialMedia: 50, colorTheory: 10 }, productStrategy: { growthHack: 5 } },
  69: { graphicDesign: { typography: 25, illustration: 20, colorTheory: 10 } },
  70: { productStrategy: { pmBasic: 45, agile: 5 } },
  71: { productStrategy: { marketResearch: 45 } },
  72: { productStrategy: { pmBasic: 30, agile: 15 } },
  73: { productStrategy: { dataDecision: 45, growthHack: 5 }, dataScience: { statistics: 10 } },
  74: { productStrategy: { growthHack: 45, dataDecision: 10 } },
  75: { productStrategy: { agile: 50 } },
  76: { productStrategy: { pmBasic: 20, marketResearch: 20, agile: 15, growthHack: 10 } },
  77: { productStrategy: { growthHack: 25, marketResearch: 15, pmBasic: 15, dataDecision: 10 } },
  78: { productStrategy: { pmBasic: 30, agile: 15, marketResearch: 5 } },
};
