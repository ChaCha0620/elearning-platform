import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite"; // ← 加入這行
import { devServer, DEV_FEATURES } from "./server/dev.js";
import { featuresOf } from "./server/features.js";

export default defineConfig(({ command, mode, isPreview }) => {
  // 本機的設定寫在 .env（不會進版本控制）；名稱與說明見 .env.example
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };

  // 開發時連後端一起跑；BACKEND=off 可以看 GitHub Pages 那一版
  const withBackend = command === "serve" && !isPreview && !process.env.VITEST && env.BACKEND !== "off";

  return {
    // 相對路徑：網站放在 GitHub Pages 的子目錄下也能載入資源
    base: "./",
    plugins: [
      vue(),
      tailwindcss(), // ← 加入這行
      withBackend && devServer(env),
    ],
    define: {
      __FEATURES__: JSON.stringify(withBackend ? DEV_FEATURES(env) : featuresOf(env)),
    },
  };
});
