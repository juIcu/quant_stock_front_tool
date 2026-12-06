<template>
  <div>
    <a-spin :spinning="loading" tip="加载中...">
      <!-- 头部信息 -->
      <a-card v-if="detail" class="page-card">
        <div class="head">
          <div class="head-left">
            <router-link to="/screener" style="margin-right: 12px; color: #8c8c8c">← 返回选股</router-link>
            <span class="title">{{ detail.name }}</span>
            <span class="code mono">{{ detail.symbol }}</span>
            <a-tag color="blue">{{ detail.asset_type === 'etf' ? 'ETF' : '股票' }}</a-tag>
          </div>
          <div class="head-right">
            <span :class="['level-tag', 'level-' + detail.level]">
              {{ detail.level }} · {{ levelLabel(detail.level) }}
            </span>
            <span :class="['trend-tag', trendClass(detail.trend)]">{{ detail.trend }}</span>
            <span class="score mono">综合得分 {{ detail.score }}</span>
          </div>
        </div>

        <a-divider style="margin: 12px 0" />

        <a-row :gutter="16">
          <a-col :span="4" v-for="item in fundamentalItems" :key="item.label">
            <div class="metric-label">{{ item.label }}</div>
            <div class="metric-value">{{ item.value }}</div>
          </a-col>
        </a-row>
      </a-card>

      <!-- K线 + 均线 + MACD -->
      <a-card v-if="detail" class="page-card" title="K线 / 均线 / MACD（红 B = 买入信号，绿 S = 卖出信号）">
        <div ref="klineChart" style="width: 100%; height: 620px"></div>
      </a-card>

      <!-- 回测指标 -->
      <a-card v-if="detail" class="page-card" title="回测指标（信号 T 日收盘确认，T+1 开盘成交）">
        <a-alert
          v-if="backtest.error"
          type="warning"
          show-icon
          :message="'回测未完成：' + backtest.error"
          style="margin-bottom: 16px"
        />
        <template v-else>
          <a-row :gutter="16">
            <a-col :span="4" v-for="item in metricItems" :key="item.label">
              <a-card size="small" :bordered="false" class="metric-card">
                <div class="metric-label">{{ item.label }}</div>
                <div class="metric-value" :style="{ color: item.color }">{{ item.value }}</div>
              </a-card>
            </a-col>
          </a-row>

          <a-divider style="margin: 16px 0">回测参数</a-divider>
          <div class="form-row">
            <span class="sub-label">起始日</span>
            <a-date-picker v-model="btForm.start_date" size="small" placeholder="默认全区间" style="width: 130px" />
            <span class="sub-label">结束日</span>
            <a-date-picker v-model="btForm.end_date" size="small" placeholder="默认最新" style="width: 130px" />
            <span class="sub-label">快线</span>
            <a-input-number v-model="btForm.fast" size="small" :min="2" :max="120" style="width: 80px" />
            <span class="sub-label">慢线</span>
            <a-input-number v-model="btForm.slow" size="small" :min="3" :max="250" style="width: 80px" />
            <span class="sub-label">初始资金</span>
            <a-input-number v-model="btForm.init_cash" size="small" :min="10000" :step="10000" style="width: 120px" />
            <span class="sub-label">佣金</span>
            <a-input-number v-model="btForm.commission" size="small" :min="0" :step="0.0001" :precision="4" style="width: 100px" />
            <span class="sub-label">滑点</span>
            <a-input-number v-model="btForm.slippage" size="small" :min="0" :step="0.001" :precision="4" style="width: 100px" />
            <a-button type="primary" size="small" :loading="btLoading" @click="runBacktest">运行回测</a-button>
            <span v-if="detail.asset_type === 'etf'" style="color: #8c8c8c; font-size: 12px">ETF 回测不计印花税</span>
          </div>

          <a-divider style="margin: 16px 0">净值曲线 / 回撤曲线</a-divider>
          <div ref="equityChart" style="width: 100%; height: 300px"></div>

          <a-divider style="margin: 16px 0">交易记录</a-divider>
          <a-table
            :columns="tradeColumns"
            :data-source="backtest.trades || []"
            :pagination="{ pageSize: 8, size: 'small' }"
            size="small"
            row-key="entry_date"
          />
        </template>
      </a-card>

      <!-- 历史信号 -->
      <a-card v-if="detail" class="page-card" title="历史信号记录">
        <a-table
          :columns="signalColumns"
          :data-source="detail.signals || []"
          :pagination="{ pageSize: 10, size: 'small' }"
          size="small"
          row-key="date"
        >
          <span slot="type" slot-scope="type" :style="{ color: type === 'B' ? '#cf1322' : '#389e0d', fontWeight: 600 }">
            {{ type === 'B' ? '买入' : '卖出' }}
          </span>
        </a-table>
      </a-card>
    </a-spin>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import api from '@/api'
import { LEVEL_CONFIG, trendInfo } from '@/config/levels'

export default {
  name: 'StockDetail',
  data() {
    return {
      loading: false,
      btLoading: false,
      detail: null,
      backtest: {},
      klineChart: null,
      equityChart: null,
      btForm: {
        start_date: null,
        end_date: null,
        fast: 5,
        slow: 20,
        init_cash: 100000,
        commission: 0.0003,
        slippage: 0.001
      },
      tradeColumns: [
        { title: '买入日期', dataIndex: 'entry_date', width: 120 },
        { title: '卖出日期', dataIndex: 'exit_date', width: 120, customRender: (v) => v || '-' },
        { title: '买入价', dataIndex: 'entry_price', width: 100 },
        { title: '卖出价', dataIndex: 'exit_price', width: 100, customRender: (v) => (v === null ? '-' : v) },
        { title: '数量', dataIndex: 'size', width: 100 },
        { title: '盈亏(元)', dataIndex: 'pnl', width: 120, customRender: (v) => Number(v).toFixed(2) },
        {
          title: '收益率(%)', dataIndex: 'return', width: 110,
          customRender: (v) => (Number(v) > 0 ? `+${v}` : `${v}`)
        },
        { title: '状态', dataIndex: 'status', width: 100 }
      ],
      signalColumns: [
        { title: '日期', dataIndex: 'date', width: 140 },
        { title: '信号', dataIndex: 'type', width: 100, scopedSlots: { customRender: 'type' } },
        { title: '价格', dataIndex: 'price', width: 110 },
        { title: '触发原因', dataIndex: 'reason' }
      ]
    }
  },
  computed: {
    fundamentalItems() {
      const fund = (this.detail && this.detail.fundamental) || {}
      const metrics = (this.detail && this.detail.core_metrics) || {}
      const format = (value, suffix = '') => (value === null || value === undefined ? '-' : `${Number(value).toFixed(2)}${suffix}`)
      return [
        { label: 'PE(TTM)', value: format(fund.pe_ttm) },
        { label: 'PB', value: format(fund.pb) },
        { label: 'ROE(%)', value: format(fund.roe) },
        { label: '营收增速(%)', value: format(fund.revenue_yoy) },
        { label: 'RSI', value: format(metrics.rsi) },
        { label: '量比', value: format(metrics.volume_ratio) }
      ]
    },
    metricItems() {
      const bt = this.backtest || {}
      const signed = (value, suffix = '%') => {
        if (value === undefined || value === null) return '-'
        return `${Number(value) > 0 ? '+' : ''}${value}${suffix}`
      }
      return [
        { label: '年化收益', value: signed(bt.annualized_return), color: Number(bt.annualized_return) >= 0 ? '#cf1322' : '#389e0d' },
        { label: '最大回撤', value: `${bt.max_drawdown === undefined ? '-' : bt.max_drawdown}%`, color: '#389e0d' },
        { label: '夏普比率', value: bt.sharpe === undefined ? '-' : bt.sharpe, color: '' },
        { label: '胜率', value: `${bt.win_rate === undefined ? '-' : bt.win_rate}%`, color: '' },
        { label: '交易次数', value: bt.trade_count === undefined ? '-' : bt.trade_count, color: '' },
        { label: '期末净值(元)', value: bt.final_value === undefined ? '-' : bt.final_value, color: '' }
      ]
    }
  },
  mounted() {
    this.fetchDetail()
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    if (this.klineChart) this.klineChart.dispose()
    if (this.equityChart) this.equityChart.dispose()
  },
  methods: {
    levelLabel(level) {
      return (LEVEL_CONFIG[level] || {}).label || ''
    },
    trendClass(trend) {
      const info = trendInfo(trend)
      if (info === trendInfo('上升趋势')) return 'trend-up'
      if (info === trendInfo('下降趋势')) return 'trend-down'
      return 'trend-flat'
    },
    handleResize() {
      if (this.klineChart) this.klineChart.resize()
      if (this.equityChart) this.equityChart.resize()
    },

    async fetchDetail() {
      const symbol = this.$route.query.symbol
      const assetType = this.$route.query.asset_type || 'stock'
      if (!symbol) {
        this.$message.warning('缺少标的代码，请从选股列表进入')
        this.$router.replace('/screener')
        return
      }
      this.loading = true
      try {
        const data = await api.getStockDetail({
          symbol, asset_type: assetType, days: 300,
          fast: this.btForm.fast, slow: this.btForm.slow
        })
        this.detail = data
        this.backtest = data.backtest || {}
        this.$nextTick(() => {
          this.renderKline()
          this.renderEquity()
        })
      } catch (e) {
        // 拦截器已提示
      } finally {
        this.loading = false
      }
    },

    async runBacktest() {
      if (!this.detail) return
      this.btLoading = true
      try {
        const result = await api.runBacktest({
          symbol: this.detail.symbol,
          asset_type: this.detail.asset_type,
          start_date: this.btForm.start_date ? this.btForm.start_date.format('YYYY-MM-DD') : null,
          end_date: this.btForm.end_date ? this.btForm.end_date.format('YYYY-MM-DD') : null,
          init_cash: this.btForm.init_cash,
          commission: this.btForm.commission,
          slippage: this.btForm.slippage,
          strategy_type: 'ma_cross',
          params: { fast: this.btForm.fast, slow: this.btForm.slow }
        })
        this.backtest = result
        this.$message.success('回测完成')
        this.$nextTick(() => this.renderEquity())
      } catch (e) {
        // 拦截器已提示
      } finally {
        this.btLoading = false
      }
    },

    renderKline() {
      const d = this.detail
      if (!d || !this.$refs.klineChart) return
      if (!this.klineChart) {
        this.klineChart = echarts.init(this.$refs.klineChart)
      }

      const dates = d.dates
      const maNames = Object.keys(d.ma || {})
      const markPoints = (d.signals || []).map((signal) => ({
        name: signal.type,
        coord: [signal.date, signal.price],
        value: signal.type,
        symbol: 'pin',
        symbolSize: 42,
        itemStyle: { color: signal.type === 'B' ? '#cf1322' : '#389e0d' },
        label: { color: '#fff', fontSize: 11, formatter: signal.type }
      }))

      const volumeData = (d.volume || []).map((value, index) => {
        const bar = (d.kline || [])[index] || []
        return { value, itemStyle: { color: bar[1] >= bar[0] ? '#ef232a' : '#14b143' } }
      })
      const macdHist = ((d.macd && d.macd.hist) || []).map((value) => ({
        value,
        itemStyle: { color: Number(value) >= 0 ? '#ef232a' : '#14b143' }
      }))

      const option = {
        animation: false,
        legend: { top: 0, data: ['K线', ...maNames.map((name) => name.toUpperCase())] },
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
        axisPointer: { link: [{ xAxisIndex: 'all' }] },
        grid: [
          { left: 64, right: 24, top: 40, height: '42%' },
          { left: 64, right: 24, top: '56%', height: '14%' },
          { left: 64, right: 24, top: '74%', height: '14%' }
        ],
        xAxis: [0, 1, 2].map((index) => ({
          type: 'category',
          gridIndex: index,
          data: dates,
          boundaryGap: true,
          axisLine: { onZero: false },
          axisLabel: { show: index === 2 },
          splitLine: { show: false },
          min: 'dataMin',
          max: 'dataMax'
        })),
        yAxis: [
          { scale: true, gridIndex: 0, splitArea: { show: true } },
          { gridIndex: 1, splitNumber: 2, axisLabel: { show: false }, splitLine: { show: false } },
          { scale: true, gridIndex: 2, splitNumber: 2, axisLabel: { show: false }, splitLine: { show: false } }
        ],
        dataZoom: [
          { type: 'inside', xAxisIndex: [0, 1, 2], start: 55, end: 100 },
          { type: 'slider', xAxisIndex: [0, 1, 2], bottom: 4, height: 18, start: 55, end: 100 }
        ],
        series: [
          {
            name: 'K线', type: 'candlestick', data: d.kline,
            itemStyle: {
              color: '#ef232a', color0: '#14b143',
              borderColor: '#ef232a', borderColor0: '#14b143'
            },
            markPoint: { data: markPoints, symbolOffset: [0, -6] }
          },
          ...maNames.map((name) => ({
            name: name.toUpperCase(),
            type: 'line',
            data: d.ma[name],
            smooth: true,
            showSymbol: false,
            lineStyle: { width: 1 },
            emphasis: { focus: 'series' }
          })),
          { name: '成交量', type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: volumeData },
          {
            name: 'MACD柱', type: 'bar', xAxisIndex: 2, yAxisIndex: 2, data: macdHist,
            barWidth: '50%'
          },
          {
            name: 'DIF', type: 'line', xAxisIndex: 2, yAxisIndex: 2,
            data: (d.macd && d.macd.diff) || [], showSymbol: false, lineStyle: { width: 1 }
          },
          {
            name: 'DEA', type: 'line', xAxisIndex: 2, yAxisIndex: 2,
            data: (d.macd && d.macd.dea) || [], showSymbol: false, lineStyle: { width: 1 }
          }
        ]
      }
      this.klineChart.setOption(option, true)
    },

    renderEquity() {
      const bt = this.backtest || {}
      if (!this.$refs.equityChart || !bt.equity_curve) return
      if (!this.equityChart) {
        this.equityChart = echarts.init(this.$refs.equityChart)
      }
      const dates = bt.equity_curve.map((point) => point.date)
      const option = {
        animation: false,
        tooltip: { trigger: 'axis' },
        legend: { top: 0 },
        grid: { left: 72, right: 72, top: 40, bottom: 40 },
        xAxis: { type: 'category', data: dates, boundaryGap: false },
        yAxis: [
          { type: 'value', name: '净值(元)', scale: true },
          { type: 'value', name: '回撤(%)', max: 0 }
        ],
        dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 8 }],
        series: [
          {
            name: '净值', type: 'line', showSymbol: false, smooth: true,
            data: bt.equity_curve.map((point) => point.value),
            lineStyle: { color: '#1677ff' }, areaStyle: { opacity: 0.12, color: '#1677ff' }
          },
          {
            name: '回撤(%)', type: 'line', yAxisIndex: 1, showSymbol: false,
            data: (bt.drawdown_curve || []).map((point) => point.value),
            lineStyle: { color: '#fa541c' }, areaStyle: { opacity: 0.12, color: '#fa541c' }
          }
        ]
      }
      this.equityChart.setOption(option, true)
    }
  }
}
</script>

<style scoped>
.head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.head-left { display: flex; align-items: center; gap: 8px; }
.head-right { display: flex; align-items: center; gap: 12px; }
.title { font-size: 20px; font-weight: 600; }
.code { color: #8c8c8c; }
.score { font-weight: 600; color: #262626; }
.metric-card { background: #fafafa; }
.metric-label { color: #8c8c8c; font-size: 12px; }
.metric-value { font-size: 18px; font-weight: 600; color: #262626; margin-top: 2px; }
.form-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.sub-label { color: #595959; font-size: 12px; }
</style>
