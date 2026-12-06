<template>
  <div>
    <!-- 选股条件 -->
    <a-card class="page-card">
      <div slot="title">选股条件配置</div>
      <template slot="extra">
        <span class="mono" style="font-size: 12px; color: #8c8c8c">
          行情库：{{ dbInfo.total_symbols || 0 }} 只 / {{ dbInfo.total_bars || 0 }} 条 K线
          <template v-if="dbInfo.latest_trade_date">，最新交易日 {{ dbInfo.latest_trade_date }}</template>
        </span>
      </template>

      <div class="form-row">
        <span class="label">组合逻辑</span>
        <a-radio-group v-model="form.logic" size="small">
          <a-radio-button value="AND">且 AND</a-radio-button>
          <a-radio-button value="OR">或 OR</a-radio-button>
        </a-radio-group>

        <span class="label">标的类型</span>
        <a-checkbox-group v-model="form.assetTypes" :options="assetOptions" />

        <span class="label">周期</span>
        <a-select value="daily" size="small" style="width: 90px" disabled>
          <a-select-option value="daily">日线</a-select-option>
        </a-select>

        <span class="label">返回</span>
        <a-radio-group v-model="form.limit" size="small">
          <a-radio-button :value="10">TOP10</a-radio-button>
          <a-radio-button :value="20">TOP20</a-radio-button>
        </a-radio-group>

        <span class="label">已存方案</span>
        <a-select
          style="width: 200px"
          size="small"
          placeholder="选择后点击加载"
          :value="selectedStrategyId"
          @change="(value) => (selectedStrategyId = value)"
        >
          <a-select-option v-for="item in strategies" :key="item.id" :value="item.id">
            {{ item.name }}
          </a-select-option>
        </a-select>
        <a-button size="small" :disabled="!selectedStrategyId" @click="loadSelectedStrategy">加载</a-button>
      </div>

      <a-divider style="margin: 12px 0" />

      <condition-builder v-model="form.conditions" />

      <a-divider style="margin: 12px 0" />

      <div class="form-row">
        <span class="label">趋势参数</span>
        <span class="sub-label">短均线</span>
        <a-input-number v-model="form.trend.short_ma" size="small" :min="2" :max="60" style="width: 80px" />
        <span class="sub-label">中均线</span>
        <a-input-number v-model="form.trend.medium_ma" size="small" :min="3" :max="120" style="width: 80px" />
        <span class="sub-label">长均线</span>
        <a-input-number v-model="form.trend.long_ma" size="small" :min="5" :max="250" style="width: 80px" />
        <span style="color: #8c8c8c; font-size: 12px">短&gt;中&gt;长=上升趋势，均线缠绕=震荡，反之=下降趋势</span>
      </div>

      <div class="form-row" style="margin-top: 16px">
        <a-button type="primary" icon="search" :loading="loading" @click="runFilter">执行选股</a-button>
        <a-button icon="save" @click="openSaveModal">保存方案</a-button>
        <a-button type="danger" ghost icon="sync" :loading="refreshing" @click="handleRefresh">
          手动刷新行情数据
        </a-button>
        <span v-if="currentStrategyName" style="color: #8c8c8c">
          当前方案：{{ currentStrategyName }}
        </span>
      </div>
    </a-card>

    <!-- 刷新进度 -->
    <a-card v-if="refreshing || refreshState.phase === 'error'" class="page-card" size="small">
      <div style="display: flex; align-items: center; gap: 12px">
        <a-tag :color="refreshState.phase === 'error' ? 'red' : 'blue'">
          {{ phaseText(refreshState.phase) }}
        </a-tag>
        <span style="flex: 1; color: #595959">{{ refreshState.message || '准备中...' }}</span>
      </div>
      <a-progress
        style="margin-top: 8px"
        :percent="refreshState.progress || 0"
        :status="refreshState.phase === 'error' ? 'exception' : 'active'"
      />
      <div style="font-size: 12px; color: #8c8c8c">
        定时任务：{{ schedulerText }}；上次更新：{{ refreshState.last_update || '暂无' }}
      </div>
    </a-card>

    <!-- 选股结果 -->
    <a-card class="page-card">
      <div slot="title">
        选股结果
        <a-tag v-if="tradeDate" color="blue" style="margin-left: 8px">{{ tradeDate }}</a-tag>
        <a-tag v-if="searchMode" color="orange" style="margin-left: 8px">
          搜索结果：{{ searchInfo && searchInfo.keyword }}
        </a-tag>
      </div>
      <template slot="extra">
        <span style="margin-right: 12px; color: #8c8c8c; font-size: 12px">
          参与计算 {{ summary.total_evaluated }} 只，命中 {{ summary.total_matched }} 只
        </span>
        <a-input-search
          v-model="searchKeyword"
          placeholder="输入代码或名称搜索个股/ETF评分"
          enter-button="搜索"
          size="small"
          style="width: 260px; margin-right: 8px"
          :loading="searchLoading"
          @search="handleSearch"
        />
        <a-button v-if="searchMode" size="small" style="margin-right: 8px" @click="clearSearch">
          清除搜索
        </a-button>
        <a-button size="small" icon="download" :disabled="!results.length" @click="exportExcel">
          导出 Excel
        </a-button>
      </template>

      <a-table
        :columns="columns"
        :data-source="results"
        :loading="loading || searchLoading"
        :pagination="false"
        :custom-row="customRow"
        size="middle"
      >
        <span slot="trend" slot-scope="trend" :class="['trend-tag', trendClass(trend)]">{{ trend }}</span>
        <span slot="level" slot-scope="level" :class="['level-tag', 'level-' + level]">
          {{ level }} · {{ levelLabel(level) }}
        </span>
        <span slot="score" slot-scope="score" :class="['score-text', 'score-' + scoreLevel(score)]">
          {{ score }}
        </span>
      </a-table>
    </a-card>

    <!-- 保存方案弹窗 -->
    <a-modal
      title="保存选股方案"
      :visible="saveVisible"
      :confirm-loading="saving"
      ok-text="保存"
      @ok="confirmSave"
      @cancel="saveVisible = false"
    >
      <a-form layout="vertical">
        <a-form-item label="方案名称">
          <a-input v-model="saveForm.name" placeholder="例如：均线多头 + 放量突破" />
        </a-form-item>
        <a-form-item label="方案说明">
          <a-input v-model="saveForm.description" placeholder="选填" />
        </a-form-item>
      </a-form>
      <div style="color: #8c8c8c; font-size: 12px">
        同名方案会被覆盖；保存后可到「策略管理」查看。
      </div>
    </a-modal>
  </div>
</template>

<script>
import * as XLSX from 'xlsx'
import api from '@/api'
import ConditionBuilder from '@/components/ConditionBuilder.vue'
import { LEVEL_CONFIG, levelInfo, scoreToLevel, trendInfo } from '@/config/levels'
import { normalizeCondition } from '@/config/conditions'

const EMPTY_STATE = { phase: 'idle', progress: 0, message: '', last_update: null, last_error: null }

export default {
  name: 'Screener',
  components: { ConditionBuilder },
  data() {
    return {
      loading: false,
      saving: false,
      refreshing: false,
      saveVisible: false,
      pollTimer: null,
      idlePolls: 0,
      strategies: [],
      selectedStrategyId: undefined,
      currentStrategyName: '',
      assetOptions: [
        { label: '股票', value: 'stock' },
        { label: 'ETF', value: 'etf' }
      ],
      form: {
        strategyId: null,
        logic: 'AND',
        assetTypes: ['stock', 'etf'],
        limit: 20,
        // 默认一个常用条件：价格站上 MA20
        conditions: [
          normalizeCondition({ field: 'close', op: 'above', target: 'ma20' })
        ],
        trend: { short_ma: 5, medium_ma: 20, long_ma: 60 }
      },
      saveForm: { name: '', description: '' },
      results: [],
      tradeDate: '',
      summary: { total_evaluated: 0, total_matched: 0 },
      searchKeyword: '',
      searchLoading: false,
      searchMode: false,
      searchInfo: null,
      refreshState: { ...EMPTY_STATE },
      scheduler: { running: false, jobs: [] },
      dbInfo: {},
      columns: [
        { title: '代码', dataIndex: 'symbol', width: 90 },
        { title: '名称', dataIndex: 'name', width: 120 },
        {
          title: '板块/赛道', dataIndex: 'board_text', width: 190, ellipsis: true,
          customRender: (value) => value || '—'
        },
        {
          title: '当前价', dataIndex: 'close', width: 100,
          customRender: (value) => (value === null || value === undefined ? '-' : Number(value).toFixed(2))
        },
        { title: '趋势', dataIndex: 'trend', width: 110, scopedSlots: { customRender: 'trend' } },
        { title: '信号等级', dataIndex: 'level', width: 120, scopedSlots: { customRender: 'level' } },
        {
          title: '综合得分', dataIndex: 'score', width: 110,
          sorter: (a, b) => a.score - b.score,
          scopedSlots: { customRender: 'score' }
        },
        { title: '核心指标', dataIndex: 'core_text', ellipsis: true },
        { title: 'K线日期', dataIndex: 'trade_date', width: 110 },
        {
          title: '最近均线信号', dataIndex: 'signal_date', width: 130,
          customRender: (value) => value || '-'
        }
      ]
    }
  },
  computed: {
    schedulerText() {
      if (!this.scheduler || !this.scheduler.jobs || !this.scheduler.jobs.length) return '未启动'
      const job = this.scheduler.jobs[0]
      return `每交易日 ${this.scheduler.config.hour}:${String(this.scheduler.config.minute).padStart(2, '0')}，下次 ${job.next_run_time || '-'}`
    }
  },
  async mounted() {
    await Promise.all([this.loadStrategies(), this.loadStatus()])
    // 支持从策略管理页跳转并自动加载
    const strategyId = Number(this.$route.query.strategyId)
    if (strategyId) {
      this.selectedStrategyId = strategyId
      this.loadSelectedStrategy()
    }
  },
  beforeDestroy() {
    this.stopPolling()
  },
  methods: {
    levelLabel(level) {
      return (LEVEL_CONFIG[level] || {}).label || ''
    },
    scoreLevel(score) {
      return scoreToLevel(Number(score))
    },
    trendClass(trend) {
      const info = trendInfo(trend)
      if (info === trendInfo('上升趋势')) return 'trend-up'
      if (info === trendInfo('下降趋势')) return 'trend-down'
      return 'trend-flat'
    },
    phaseText(phase) {
      return { idle: '空闲', crawling: '抓取行情', screening: '重算信号', done: '已完成', error: '失败' }[phase] || phase
    },
    customRow(record) {
      return { on: { click: () => this.goDetail(record) } }
    },
    goDetail(record) {
      this.$router.push({
        path: '/detail',
        query: { symbol: record.symbol, asset_type: record.asset_type }
      })
    },

    async loadStrategies() {
      try {
        this.strategies = await api.getStrategies()
      } catch (e) {
        this.strategies = []
      }
    },
    async loadStatus() {
      try {
        const data = await api.getTaskStatus()
        this.refreshState = data.state || { ...EMPTY_STATE }
        this.scheduler = data.scheduler || { running: false, jobs: [] }
        this.dbInfo = data.database || {}
        // 页面加载时如果后台正在跑刷新，自动接上进度轮询
        if (this.refreshState.running) {
          this.refreshing = true
          this.startPolling()
        }
      } catch (e) {
        // 首次部署时后端可能尚未启动，静默处理
      }
    },

    loadSelectedStrategy() {
      const strategy = this.strategies.find((item) => item.id === this.selectedStrategyId)
      if (!strategy) return
      this.form.strategyId = strategy.id
      this.form.logic = strategy.logic || 'AND'
      this.form.conditions = (strategy.conditions || []).map(normalizeCondition)
      this.form.trend = { short_ma: 5, medium_ma: 20, long_ma: 60, ...(strategy.trend_params || {}) }
      this.currentStrategyName = strategy.name
      this.$message.success(`已加载方案：${strategy.name}`)
    },

    buildFilterPayload() {
      return {
        strategy_id: this.form.strategyId,
        logic: this.form.logic,
        conditions: this.form.conditions,
        trend_params: this.form.trend,
        asset_types: this.form.assetTypes,
        limit: this.form.limit,
        persist: true
      }
    },

    async runFilter() {
      if (!this.form.assetTypes.length) {
        this.$message.warning('请至少选择一种标的类型')
        return
      }
      this.loading = true
      try {
        const data = await api.filterStocks(this.buildFilterPayload())
        this.results = data.items || []
        this.tradeDate = data.trade_date || ''
        this.summary = {
          total_evaluated: data.total_evaluated || 0,
          total_matched: data.total_matched || 0
        }
        // 正式选股会覆盖搜索结果，退出搜索态
        this.searchMode = false
        this.searchInfo = null
        if (!this.results.length && data.message) {
          this.$message.warning(data.message)
        } else {
          this.$message.success(`选股完成，命中 ${this.summary.total_matched} 只`)
        }
        this.loadStatus()
      } catch (e) {
        // 错误已由拦截器提示
      } finally {
        this.loading = false
      }
    },

    /** 按代码或名称搜索个股/ETF，并把评分展示在下方列表 */
    async handleSearch(value) {
      const keyword = String(value || this.searchKeyword || '').trim()
      if (!keyword) {
        this.$message.warning('请输入股票/ETF 代码或名称')
        return
      }
      this.searchLoading = true
      try {
        // 带上当前策略条件 / 趋势参数，保证搜索评分与"执行选股"完全一致
        const data = await api.searchStocks({
          ...this.buildFilterPayload(),
          keyword,
          limit: 20,
          persist: false
        })
        this.results = data.items || []
        this.tradeDate = data.trade_date || ''
        this.summary = {
          total_evaluated: data.total || 0,
          total_matched: this.results.length
        }
        this.searchMode = true
        this.searchInfo = { keyword: data.keyword || keyword, total: data.total || 0 }
        if (!this.results.length) {
          this.$message.warning(data.message || `未找到“${keyword}”的行情数据，请先刷新行情`)
        }
      } catch (e) {
        // 错误已由拦截器提示
      } finally {
        this.searchLoading = false
      }
    },

    clearSearch() {
      this.searchMode = false
      this.searchInfo = null
      this.searchKeyword = ''
      this.runFilter()
    },

    openSaveModal() {
      this.saveForm = {
        name: this.currentStrategyName || '',
        description: ''
      }
      this.saveVisible = true
    },

    async confirmSave() {
      if (!this.saveForm.name.trim()) {
        this.$message.warning('请填写方案名称')
        return
      }
      this.saving = true
      try {
        const saved = await api.saveStrategy({
          id: this.form.strategyId || undefined,
          name: this.saveForm.name.trim(),
          description: this.saveForm.description,
          logic: this.form.logic,
          conditions: this.form.conditions,
          trend_params: this.form.trend,
          weights: {}
        })
        this.form.strategyId = saved.id
        this.currentStrategyName = saved.name
        this.saveVisible = false
        this.$message.success('方案已保存')
        this.loadStrategies()
      } catch (e) {
        // 忽略，拦截器已提示
      } finally {
        this.saving = false
      }
    },

    async handleRefresh() {
      try {
        const data = await api.refreshData({})
        if (data && data.accepted === false && data.state && data.state.running) {
          this.$message.info('已有刷新任务在后台执行，正在同步进度')
        } else {
          this.$message.info('刷新任务已启动：增量抓取行情 → 重算全市场信号')
        }
        this.refreshing = true
        this.startPolling()
      } catch (e) {
        this.refreshing = false
      }
    },

    startPolling() {
      this.stopPolling()
      this.idlePolls = 0
      this.pollStatus()
      this.pollTimer = setInterval(this.pollStatus, 3000)
    },
    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },
    async pollStatus() {
      try {
        const data = await api.getTaskStatus()
        this.refreshState = data.state || { ...EMPTY_STATE }
        this.scheduler = data.scheduler || { running: false, jobs: [] }
        this.dbInfo = data.database || {}
        if (this.refreshState.running) {
          this.idlePolls = 0
          return
        }
        const phase = this.refreshState.phase
        if (phase === 'done') {
          this.stopPolling()
          this.refreshing = false
          this.$message.success('行情更新完成，正在按当前条件重新选股')
          this.runFilter()
        } else if (phase === 'error') {
          this.stopPolling()
          this.refreshing = false
          this.$message.error(`刷新失败：${this.refreshState.last_error || '未知错误'}`)
        } else {
          // 后台线程可能尚未启动，继续等待；超过一定次数则停止，避免无限轮询
          this.idlePolls += 1
          if (this.idlePolls > 5) {
            this.stopPolling()
            this.refreshing = false
            this.$message.warning('未检测到刷新任务，请稍后重试')
          }
        }
      } catch (e) {
        // 网络抖动时继续轮询
      }
    },

    exportExcel() {
      const rows = this.results.map((item) => ({
        代码: item.symbol,
        名称: item.name,
        '板块/赛道': item.board_text || '',
        当前价: item.close,
        趋势: item.trend,
        信号等级: item.level,
        综合得分: item.score,
        核心指标: item.core_text,
        K线日期: item.trade_date,
        最近均线信号: item.signal_date || ''
      }))
      const sheet = XLSX.utils.json_to_sheet(rows)
      const book = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(book, sheet, '选股结果')
      XLSX.writeFile(book, `选股结果_${this.tradeDate || 'latest'}.xlsx`)
    }
  }
}
</script>

<style scoped>
.form-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.form-row .label {
  font-weight: 600;
  color: #262626;
}
.form-row .sub-label {
  color: #595959;
  font-size: 12px;
}
</style>
