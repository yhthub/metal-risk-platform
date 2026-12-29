import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('../views/AboutView.vue')
  },
  {
    path:'/work',
    name:'work',
    component:() => import('../views/WorkbenchView.vue')
  },
  {
    path:'/data',
    name:'data',
    component:() => import('../views/DataInputView.vue')
  },
  {
    path:'/risk',
    name:'risk',
    component:() => import('../views/RiskAssView.vue')
  },
  {
    path:'/inter',
    name:'inter',
    component:() => import('../views/InterventionView.vue')
  },
  {
    path:'/report',
    name:'report',
    component:() => import('../views/SpecificInterventionPlanView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes
})

export default router
