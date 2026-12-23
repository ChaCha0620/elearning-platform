import { createApp } from "vue";
import { createPinia } from "pinia";
import "./style.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import App from "./App.vue";
import router from "./router/index.js";
import { persistPlugin } from "./stores/persist.js";

const pinia = createPinia();
pinia.use(persistPlugin);

createApp(App).use(pinia).use(router).mount("#app");
