/**
 * 課程組合包資料
 * 每個 bundle 對應一條學習路線，只存課程 id；課名與價格取自 courses.js
 */
import { getCourse } from "./courses.js";

function makeBundle(raw) {
  const courses = raw.courseIds.map((id) => {
    const { title, priceValue } = getCourse(id);
    return { id, title, price: priceValue };
  });
  const total = courses.reduce((s, c) => s + c.price, 0);
  return {
    ...raw,
    courses,
    totalOriginalPrice: total,
    discountedPrice: Math.round(total * 0.7),
    discountPercent: 30,
  };
}

export const bundles = [
  makeBundle({
    id: "fe-react",
    name: "前端工程師養成路線",
    subtitle: "React 技術棧",
    description: "14 週從 JS 基礎到電商實戰，建立完整前端技能樹。",
    tagline: "適合：轉職前端 ／ 已有 HTML/CSS 基礎",
    icon: "fa-solid fa-code",
    color: "#3672B5",
    courseIds: [2, 3, 5, 8],
  }),
  makeBundle({
    id: "fe-vue",
    name: "前端工程師養成路線",
    subtitle: "Vue 技術棧",
    description: "從 Vue 元件開發到 Nuxt 全端框架，進入生態系完整實戰。",
    tagline: "適合：偏好 Vue 生態 ／ 已有 JS 基礎",
    icon: "fa-solid fa-cubes",
    color: "#42B883",
    courseIds: [20, 23, 25, 27],
  }),
  makeBundle({
    id: "uiux",
    name: "UI/UX 設計師養成路線",
    subtitle: "從研究到落地",
    description: "掌握設計原則、Figma 工具與原型測試，建立完整設計作品集。",
    tagline: "適合：轉職設計 ／ 想提升介面設計能力",
    icon: "fa-solid fa-wand-magic-sparkles",
    color: "#8B5CF6",
    courseIds: [11, 12, 14, 17],
  }),
  makeBundle({
    id: "backend",
    name: "後端開發入門路線",
    subtitle: "Node.js 全端思維",
    description: "從伺服器基礎到 API 設計與容器化部署，拓展全端能力。",
    tagline: "適合：前端想補後端 ／ 想了解伺服器運作",
    icon: "fa-solid fa-server",
    color: "#059669",
    courseIds: [43, 44, 45, 49],
  }),
  makeBundle({
    id: "data",
    name: "資料科學入門路線",
    subtitle: "Python 數據分析",
    description: "從 Python 入門到機器學習，培養數據驅動決策能力。",
    tagline: "適合：想轉資料分析 ／ 對 AI 有興趣",
    icon: "fa-solid fa-chart-line",
    color: "#D97706",
    courseIds: [52, 53, 55, 58],
  }),
  makeBundle({
    id: "product",
    name: "產品經理能力提升路線",
    subtitle: "從洞察到落地",
    description: "學習市場研究、需求管理與數據決策，帶領產品從 0 到 1。",
    tagline: "適合：想轉 PM ／ 設計師想懂產品思維",
    icon: "fa-solid fa-rocket",
    color: "#E11D48",
    courseIds: [70, 71, 73, 76],
  }),
  makeBundle({
    id: "graphic",
    name: "平面設計師養成路線",
    subtitle: "從排版到品牌",
    description: "從排版原理、向量繪圖到品牌視覺，完成一套品牌識別作品。",
    tagline: "適合：想接設計案 ／ 想補視覺基礎",
    icon: "fa-solid fa-palette",
    color: "#EC4899",
    courseIds: [61, 62, 64, 67],
  }),
];
