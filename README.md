# 量化选股工具 · 前端

基于 **Vue 2 + Ant Design Vue + ECharts** 的 A 股 / ETF 选股与回测界面：
条件组合选股、评分榜单、个股详情、K 线与 MACD、vectorbt 回测、行情刷新进度、代码/名称搜索、板块/赛道展示、Excel 导出。

> **本项目只做数据分析与回测，不包含任何自动实盘交易能力，不构成投资建议。**
>
> 配套后端仓库：[quant_stock_back_tool](https://github.com/juIcu/quant_stock_back_tool)

---

## 一、功能概览

### 选股页 `/screener`

- 条件构建器：技术面 + 基本面字段，支持 `>`、`>=`、`<`、`<=`、区间、字段比较（如收盘价 > MA20）。
- 组合逻辑：AND / OR，可添加多条条件。
- 标的类型：股票 / ETF 可多选。
- 趋势参数：短 / 中 / 长均线可调。
- 方案管理：保存当前条件为方案、加载已保存方案。
- 手动刷新：增量抓取全市场行情，展示抓取 / 重算进度百分比。
- 评分榜单：代码、名称、板块/赛道、当前价、趋势、信号等级、综合得分、核心指标、K 线日期、最近均线信号。
- 标的搜索：按代码或名称搜索个股 / ETF，按当前策略条件返回评分，结果直接在下方列表展示。
- 导出：一键导出当前榜单为 Excel。

### 标的详情页 `/detail`

- K 线图 + MA5 / MA10 / MA20 / MA60 + MACD。
- 金叉 / 死叉等均线信号标记。
- 核心指标卡片：RSI、量比、距 MA20、PE、ROE 等。
- vectorbt 回测：资金曲线、交易次数、收益率、最大回撤等。

### 策略管理页 `/strategies`

- 已保存方案列表：条件数量、AND/OR、更新时间。
- 支持刷新、加载方案、删除方案、跳转新建方案。

## 二、技术栈

| 用途 | 技术 |
| --- | --- |
| 框架 | Vue 2.6 |
| UI | Ant Design Vue 1.7 |
| 图表 | ECharts 5 |
| 请求 | axios |
| 路由 | vue-router 3（hash 模式） |
| Excel 导出 | xlsx（SheetJS） |
| 构建 | Vue CLI 5 |

Node.js 建议 **16+**。

## 三、目录结构

```text
tool-front/
├── public/
│   └── index.html
├── src/
│   ├── main.js                 # 应用入口（注册 Ant Design Vue / 路由 / 全局样式）
│   ├── App.vue                 # 布局与导航
│   ├── api/index.js            # axios 封装 + 统一响应处理 + 接口定义
│   ├── router/index.js         # 路由（选股 / 详情 / 策略管理）
│   ├── config/
│   │   ├── conditions.js       # 条件字段、操作符、默认参数
│   │   └── levels.js           # 信号等级 / 趋势配色
│   ├── styles/levels.css       # 等级标签样式
│   ├── components/
│   │   └── ConditionBuilder.vue
│   └── views/
│       ├── Screener.vue        # 选股主页面
│       ├── StockDetail.vue     # 标的详情 / 回测
│       └── StrategyManage.vue  # 策略管理
├── vue.config.js               # devServer / 代理配置
├── package.json
└── package-lock.json
```

## 四、快速开始

### 1. 安装依赖

```bash
cd tool-front
npm install
```

### 2. 启动开发服务

```bash
npm run serve
```

- 前端地址：<http://localhost:8080>
- 开发环境已把 `/api` 代理到后端 `http://127.0.0.1:8000`，请先启动后端。

### 3. 生产构建

```bash
npm run build
```

构建产物在 `dist/`，可放到任意静态服务器。`vue.config.js` 中 `publicPath: './'`，因此也可以直接相对路径部署。

> 生产环境没有开发代理，需要把 `/api` 反向代理到 FastAPI 服务，或修改 `src/api/index.js` 的 `baseURL`。

## 五、与后端联调

后端默认监听 `127.0.0.1:8000`，代理配置在 `vue.config.js`：

```js
devServer: {
  port: 8080,
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      changeOrigin: true,
      timeout: 600000,
      proxyTimeout: 600000
    }
  }
}
```

选股 / 刷新 / 回测可能耗时较久，因此 axios 与代理超时都放宽到 10 分钟。

修改后端端口时，需要同时修改：

1. 后端 `tool-back/config.yaml` 的 `app.port`；
2. 前端 `tool-front/vue.config.js` 的 `proxy.target`。

## 六、接口依赖

前端依赖以下后端接口（统一响应 `{ code, message, data }`）：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| POST | `/api/strategy/save` | 保存方案 |
| GET | `/api/strategy/list` | 方案列表 |
| POST | `/api/stock/filter` | 执行选股 |
| POST | `/api/stock/search` | 搜索个股 / ETF 评分 |
| GET | `/api/stock/detail` | 标的详情 / K 线 / 指标 |
| POST | `/api/backtest/run` | 回测 |
| POST | `/api/data/refresh` | 手动刷新行情 |
| GET | `/api/data/task-status` | 刷新进度 / 库统计 |

## 七、注意事项

- 本项目定位为**本机自用工具**，没有登录、权限、支付等模块，请勿直接暴露到公网；如需公网访问，请自行增加鉴权与 HTTPS。
- 行情、评分、板块数据均来自第三方公开接口，可能存在延迟、缺失或限流。
- 信号等级与综合得分只用于排序和辅助分析，不是买入指令。
- `node_modules/`、`dist/` 已加入 `.gitignore`，克隆后执行 `npm install` 即可。

## 八、免责声明

本项目仅用于个人学习、研究与数据分析，**不构成任何投资建议**，也不提供任何自动下单能力。
历史回测表现不代表未来收益，请自行承担使用风险。
