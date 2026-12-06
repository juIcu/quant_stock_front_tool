<template>
  <div>
    <a-card class="page-card">
      <div slot="title">选股方案管理</div>
      <template slot="extra">
        <a-button size="small" icon="reload" :loading="loading" @click="loadStrategies">刷新</a-button>
        <a-button size="small" type="primary" icon="plus" style="margin-left: 8px" @click="$router.push('/screener')">
          新建方案
        </a-button>
      </template>

      <a-table
        :columns="columns"
        :data-source="strategies"
        :loading="loading"
        :pagination="{ pageSize: 15, size: 'small' }"
        row-key="id"
        size="middle"
      >
        <span slot="logic" slot-scope="logic">
          <a-tag :color="logic === 'AND' ? 'blue' : 'orange'">{{ logic === 'AND' ? '且 AND' : '或 OR' }}</a-tag>
        </span>
        <span slot="conditionCount" slot-scope="text, record">
          {{ (record.conditions || []).length }} 条
        </span>
        <span slot="actions" slot-scope="text, record">
          <a @click="viewStrategy(record)">查看条件</a>
          <a-divider type="vertical" />
          <a @click="applyStrategy(record)">载入选股</a>
        </span>
      </a-table>
    </a-card>

    <a-modal
      title="方案条件"
      :visible="viewVisible"
      :footer="null"
      width="720px"
      @cancel="viewVisible = false"
    >
      <template v-if="viewing">
        <p><strong>方案名称：</strong>{{ viewing.name }}</p>
        <p><strong>说明：</strong>{{ viewing.description || '-' }}</p>
        <p><strong>组合逻辑：</strong>{{ viewing.logic === 'AND' ? '且 AND（全部满足）' : '或 OR（任一满足）' }}</p>
        <p><strong>趋势参数：</strong>
          {{ viewing.trend_params && viewing.trend_params.short_ma ? viewing.trend_params.short_ma : 5 }} /
          {{ viewing.trend_params && viewing.trend_params.medium_ma ? viewing.trend_params.medium_ma : 20 }} /
          {{ viewing.trend_params && viewing.trend_params.long_ma ? viewing.trend_params.long_ma : 60 }}
        </p>
        <a-divider style="margin: 12px 0" />
        <a-list size="small" :data-source="viewing.conditions || []" bordered>
          <a-list-item slot="renderItem" slot-scope="item, index">
            {{ index + 1 }}. {{ describe(item) }}
          </a-list-item>
        </a-list>
      </template>
    </a-modal>
  </div>
</template>

<script>
import api from '@/api'
import { OP_LABELS, fieldMeta } from '@/config/conditions'

export default {
  name: 'StrategyManage',
  data() {
    return {
      loading: false,
      strategies: [],
      viewVisible: false,
      viewing: null,
      columns: [
        { title: '方案名称', dataIndex: 'name', width: 200 },
        { title: '说明', dataIndex: 'description', ellipsis: true },
        { title: '组合逻辑', dataIndex: 'logic', width: 120, scopedSlots: { customRender: 'logic' } },
        { title: '条件数量', dataIndex: 'conditions', width: 110, scopedSlots: { customRender: 'conditionCount' } },
        { title: '更新时间', dataIndex: 'updated_at', width: 180 },
        { title: '操作', width: 180, scopedSlots: { customRender: 'actions' } }
      ]
    }
  },
  mounted() {
    this.loadStrategies()
  },
  methods: {
    async loadStrategies() {
      this.loading = true
      try {
        this.strategies = await api.getStrategies()
      } catch (e) {
        this.strategies = []
      } finally {
        this.loading = false
      }
    },
    describe(condition) {
      const meta = fieldMeta(condition.field)
      const opText = OP_LABELS[condition.op] || condition.op
      const windowText = meta.window ? `（${(condition.params && condition.params.n) || 20} 日）` : ''
      if (condition.op === 'above' || condition.op === 'below') {
        return `${meta.label}${windowText} ${opText} ${(condition.target || '').toUpperCase()}`
      }
      if (condition.op === 'between') {
        return `${meta.label}${windowText} ${opText} ${condition.value} ~ ${condition.value2}`
      }
      return `${meta.label}${windowText} ${opText} ${condition.value}`
    },
    viewStrategy(record) {
      this.viewing = record
      this.viewVisible = true
    },
    applyStrategy(record) {
      this.$router.push({ path: '/screener', query: { strategyId: record.id } })
    }
  }
}
</script>
