import { createPinia } from 'pinia'
import { createApp } from 'vue'
import './assets/fonts/display.css'
import './style.css'
import App from './App.vue'
import AppIcon from './components/common/AppIcon.vue'
import router from './router/index.js'
import { persistPlugin } from './stores/persist.js'

const pinia = createPinia()
pinia.use(persistPlugin)

createApp(App).component('AppIcon', AppIcon).use(pinia).use(router).mount('#app')
