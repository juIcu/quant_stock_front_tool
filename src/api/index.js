import axios from 'axios'
import { notification } from 'ant-design-vue'

// 选股 / 回测 / 刷新都可能耗时较久，统一放宽超时
const http = axios.create({ baseURL: '/api', timeout: 600000 })

http.interceptors.response.use(
  (response) => {
    const body = response.data
    // 后端统一响应体：{ code, message, data }
    if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'code')) {
      if (body.code === 0) return body.data
      notification.error({ message: '请求失败', description: body.message || '未知错误' })
      return Promise.reject(new Error(body.message || '请求失败'))
    }
    return body
  },
  (error) => {
    const resp = error.response
    const detail =
      (resp && resp.data && (resp.data.detail || resp.data.message)) || error.message || '网络异常'
    notification.error({ message: '接口异常', description: String(detail) })
    return Promise.reject(new Error(String(detail)))
  }
)

export default {
  // 选股方案
  saveStrategy: (data) => http.post('/strategy/save', data),
  getStrategies: () => http.get('/strategy/list'),
  // 选股
  filterStocks: (data) => http.post('/stock/filter', data),
  searchStocks: (data) => http.post('/stock/search', data),
  getStockDetail: (params) => http.get('/stock/detail', { params }),
  // 回测
  runBacktest: (data) => http.post('/backtest/run', data),
  // 数据
  refreshData: (data) => http.post('/data/refresh', data || {}),
  getTaskStatus: () => http.get('/data/task-status')
}
