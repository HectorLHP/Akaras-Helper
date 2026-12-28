import {createApp} from 'vue'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import 'vuetify/styles'
import './theme.css'
import {capturePage} from './telemetry.js'
import {setDocumentMeta} from './seoContent.js'
router.afterEach((to,from,failure)=>{
 if(!failure){setDocumentMeta(to.path);if(to.path!==from.path)capturePage(to.path)}
})
const app=createApp(App)
app.use(router)
app.use(vuetify)
app.mount('#app')
