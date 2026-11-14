import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import { i18n } from '../i18n/index.ts'
import { router } from '../router/index.ts'
import 'element-plus/theme-chalk/base.css'
import '../styles/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(i18n)
app.use(router)
app.mount('#app')
