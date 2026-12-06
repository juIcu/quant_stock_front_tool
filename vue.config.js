// 开发/生产配置。开发时把 /api 代理到 FastAPI（默认 127.0.0.1:8000）
module.exports = {
  publicPath: './',
  productionSourceMap: false,
  devServer: {
    port: 8080,
    open: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        // 选股 / 回测可能耗时较久，关闭代理层超时限制
        timeout: 600000,
        proxyTimeout: 600000
      }
    }
  }
}
