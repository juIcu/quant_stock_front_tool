<template>
  <div class="condition-builder">
    <div v-for="(row, index) in rows" :key="index" class="condition-row">
      <!-- 指标字段 -->
      <a-select
        style="width: 170px"
        size="small"
        :value="row.field"
        @change="(value) => onFieldChange(row, value)"
      >
        <a-select-opt-group v-for="group in fieldGroups" :key="group.label" :label="group.label">
          <a-select-option v-for="field in group.options" :key="field.value" :value="field.value">
            {{ field.label }}
          </a-select-option>
        </a-select-opt-group>
      </a-select>

      <!-- 收盘价可切换比较对象：数值 / 某条均线 -->
      <a-select
        v-if="row.field === 'close'"
        style="width: 96px"
        size="small"
        :value="row.target || 'num'"
        @change="(value) => onTargetChange(row, value)"
      >
        <a-select-option value="num">数值</a-select-option>
        <a-select-option v-for="target in maTargets" :key="target.value" :value="target.value">
          {{ target.label }}
        </a-select-option>
      </a-select>

      <!-- 操作符 -->
      <a-select style="width: 96px" size="small" :value="row.op" @change="(value) => onOpChange(row, value)">
        <a-select-option v-for="op in opOptions(row)" :key="op.value" :value="op.value">
          {{ op.label }}
        </a-select-option>
      </a-select>

      <!-- 阈值 -->
      <template v-if="needValue(row)">
        <a-input-number
          size="small"
          style="width: 110px"
          :value="row.value"
          :step="fieldMeta(row.field).step || 1"
          @change="(value) => onValueChange(row, 'value', value)"
        />
        <template v-if="row.op === 'between'">
          <span class="sep">~</span>
          <a-input-number
            size="small"
            style="width: 110px"
            :value="row.value2"
            :step="fieldMeta(row.field).step || 1"
            @change="(value) => onValueChange(row, 'value2', value)"
          />
        </template>
      </template>

      <!-- N 日窗口参数 -->
      <template v-if="fieldMeta(row.field).window">
        <span class="sep">周期</span>
        <a-input-number
          size="small"
          style="width: 80px"
          :min="1"
          :max="250"
          :value="(row.params && row.params.n) || 20"
          @change="(value) => onWindowChange(row, value)"
        />
        <span class="sep">日</span>
      </template>

      <a-button type="link" size="small" icon="delete" style="color: #ff4d4f" @click="removeRow(index)" />
    </div>

    <a-button type="dashed" size="small" icon="plus" @click="addRow">添加条件</a-button>
  </div>
</template>

<script>
import {
  FIELD_GROUPS, MA_TARGETS, OP_LABELS, createCondition, fieldMeta, normalizeCondition
} from '@/config/conditions'

export default {
  name: 'ConditionBuilder',
  props: {
    value: { type: Array, default: () => [] }
  },
  data() {
    return {
      fieldGroups: FIELD_GROUPS,
      maTargets: MA_TARGETS,
      rows: (this.value || []).map(normalizeCondition)
    }
  },
  watch: {
    value: {
      handler(newValue) {
        this.rows = (newValue || []).map(normalizeCondition)
      },
      deep: true
    }
  },
  methods: {
    fieldMeta,
    /** 当前字段可用的操作符 */
    opOptions(row) {
      const meta = fieldMeta(row.field)
      const isFieldCompare = row.field === 'close' && row.target && row.target !== 'num'
      const values = isFieldCompare ? ['above', 'below'] : meta.ops
      return values.map((value) => ({ value, label: OP_LABELS[value] || value }))
    },
    /** 是否需要填写数值（字段比较时不需要） */
    needValue(row) {
      return !(row.field === 'close' && row.target && row.target !== 'num')
    },
    emitChange() {
      // target='num' 是前端专用状态，提交前转成 null
      const payload = this.rows.map((row) => ({
        ...row,
        target: row.target && row.target !== 'num' ? row.target : null,
        params: row.params || { n: 20 }
      }))
      this.$emit('input', payload)
    },
    defaultThreshold(field) {
      const defaults = {
        rsi: 50, turnover_rate: 3, pe_ttm: 30, pb: 3,
        roe: 10, revenue_yoy: 10, amplitude: 3, pct_chg: 0, 'pct_chg_n': 0, momentum: 0
      }
      return Object.prototype.hasOwnProperty.call(defaults, field) ? defaults[field] : null
    },
    onFieldChange(row, field) {
      row.field = field
      row.value = this.defaultThreshold(field)
      row.value2 = null
      row.params = { n: 20 }
      if (field === 'close') {
        row.target = 'num'
        row.op = 'gt'
      } else {
        row.target = null
        row.op = fieldMeta(field).ops[0]
      }
      this.emitChange()
    },
    onTargetChange(row, target) {
      row.target = target
      row.op = target === 'num' ? 'gt' : 'above'
      this.emitChange()
    },
    onOpChange(row, op) {
      row.op = op
      if ((op === 'above' || op === 'below') && (!row.target || row.target === 'num')) {
        row.target = 'ma20'
      }
      if (op !== 'above' && op !== 'below' && row.field === 'close' && row.target !== 'num') {
        row.target = 'num'
      }
      this.emitChange()
    },
    onValueChange(row, key, value) {
      row[key] = value
      this.emitChange()
    },
    onWindowChange(row, value) {
      row.params = { ...(row.params || {}), n: value || 20 }
      this.emitChange()
    },
    addRow() {
      this.rows.push(createCondition())
      this.emitChange()
    },
    removeRow(index) {
      this.rows.splice(index, 1)
      this.emitChange()
    }
  }
}
</script>
