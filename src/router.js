import {createRouter,createWebHistory} from 'vue-router'
import HomePage from './components/HomePage.vue'
import CraftedRingsGuide from './components/CraftedRingsGuide.vue'
import RingSection from './components/RingSection.vue'
import AmuletSection from './components/AmuletSection.vue'
import AccountPage from './components/AccountPage.vue'
import TermsConditions from './components/TermsConditions.vue'
import PrivacyPolicy from './components/PrivacyPolicy.vue'
const routes=[
 {path:'/',name:'Home',component:HomePage},
 {path:'/home',redirect:'/' },
 {path:'/rings',component:RingSection},
 {path:'/amulets',component:AmuletSection},
 {path:'/guides/crafted-rings',component:CraftedRingsGuide},
 {path:'/login',component:AccountPage,props:{mode:'login'}},
 {path:'/register',component:AccountPage,props:{mode:'register'}},
 {path:'/reset-password',component:AccountPage,props:{mode:'reset'}},
 {path:'/terms-and-conditions',component:TermsConditions},
 {path:'/privacy-policy',component:PrivacyPolicy},
]
export default createRouter({history:createWebHistory(),routes,scrollBehavior(_to,_from,saved){return saved||{top:0}}})
