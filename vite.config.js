import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite"; // ← 加入這行

export default defineConfig({
  // 相對路徑：網站放在 GitHub Pages 的子目錄下也能載入資源
  base: "./",
  plugins: [
    vue(),
    tailwindcss(), // ← 加入這行
  ],
});
