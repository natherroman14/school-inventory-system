import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { configureApi } from './services/api'
import './assets/styles.css'

configureApi().finally(() => {
  createApp(App).use(createPinia()).use(router).mount('#app')
})
