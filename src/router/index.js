import Vue from 'vue'
import Router from 'vue-router'

Vue.use(Router)

const routes = [
  { path: '/', redirect: '/screener' },
  {
    path: '/screener',
    name: 'screener',
    component: () => import('@/views/Screener.vue'),
    meta: { title: '选股' }
  },
  {
    path: '/detail',
    name: 'detail',
    component: () => import('@/views/StockDetail.vue'),
    meta: { title: '标的详情' }
  },
  {
    path: '/strategies',
    name: 'strategies',
    component: () => import('@/views/StrategyManage.vue'),
    meta: { title: '策略管理' }
  }
]

const router = new Router({ mode: 'hash', routes })

router.afterEach((to) => {
  document.title = `${to.meta.title || ''} - 量化选股工具`
})

export default router
