/**
 * 选股条件字段 / 操作符定义。
 * 字段名必须与后端 app/services/indicators.py 中的字段保持一致。
 */
export const FIELD_GROUPS = [
  {
    label: '技术面',
    options: [
      { value: 'close', label: '收盘价', step: 0.01, ops: ['gt', 'lt', 'between', 'above', 'below'] },
      { value: 'ma5', label: 'MA5', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'ma10', label: 'MA10', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'ma20', label: 'MA20', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'ma60', label: 'MA60', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'macd_diff', label: 'MACD-DIF', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'macd_hist', label: 'MACD柱', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'rsi', label: 'RSI', step: 1, ops: ['gt', 'lt', 'between'] },
      { value: 'atr', label: 'ATR', step: 0.01, ops: ['gt', 'lt', 'between'] },
      { value: 'turnover_rate', label: '换手率(%)', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'amplitude', label: '振幅(%)', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'pct_chg', label: '当日涨跌幅(%)', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'pct_chg_n', label: 'N日涨跌幅(%)', step: 0.1, ops: ['gt', 'lt', 'between'], window: true },
      { value: 'momentum', label: 'N日动量', step: 0.01, ops: ['gt', 'lt', 'between'], window: true }
    ]
  },
  {
    label: '基本面（无数据自动跳过）',
    options: [
      { value: 'pe_ttm', label: 'PE(TTM)', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'pb', label: 'PB', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'roe', label: 'ROE(%)', step: 0.1, ops: ['gt', 'lt', 'between'] },
      { value: 'revenue_yoy', label: '营收增速(%)', step: 0.1, ops: ['gt', 'lt', 'between'] }
    ]
  }
]

export const OP_LABELS = {
  gt: '大于',
  gte: '大于等于',
  lt: '小于',
  lte: '小于等于',
  between: '介于',
  above: '高于',
  below: '低于'
}

export const MA_TARGETS = [
  { value: 'ma5', label: 'MA5' },
  { value: 'ma10', label: 'MA10' },
  { value: 'ma20', label: 'MA20' },
  { value: 'ma60', label: 'MA60' }
]

const FIELD_MAP = {}
FIELD_GROUPS.forEach((group) => {
  group.options.forEach((field) => {
    FIELD_MAP[field.value] = field
  })
})

export function fieldMeta(field) {
  return FIELD_MAP[field] || { value: field, label: field, ops: ['gt', 'lt'], step: 1 }
}

/** 生成一个默认条件 */
export function createCondition() {
  return { field: 'rsi', op: 'gt', value: 50, value2: null, target: null, params: { n: 20 } }
}

/** 把后端的条件整理成前端可编辑的格式（补齐缺省字段） */
export function normalizeCondition(condition) {
  return {
    field: condition.field,
    op: condition.op || 'gt',
    value: condition.value === undefined ? null : condition.value,
    value2: condition.value2 === undefined ? null : condition.value2,
    target: condition.target || null,
    params: condition.params || { n: 20 }
  }
}
