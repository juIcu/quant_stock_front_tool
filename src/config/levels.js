/**
 * 全局信号等级 / 趋势配色配置。
 * 前端所有"等级标签、趋势标签、图表标记"统一从这里取色，避免各处散落硬编码。
 */
export const LEVEL_CONFIG = {
  S: { label: '强烈关注', color: '#cf1322', bg: '#fff1f0', border: '#ffa39e' },
  A: { label: '关注', color: '#d46b08', bg: '#fff7e6', border: '#ffd591' },
  B: { label: '观察', color: '#096dd9', bg: '#e6f7ff', border: '#91d5ff' },
  C: { label: '排除', color: '#595959', bg: '#f5f5f5', border: '#d9d9d9' }
}

export const TREND_CONFIG = {
  上升趋势: { color: '#cf1322', bg: '#fff1f0', border: '#ffa39e' },
  震荡: { color: '#8c8c8c', bg: '#fafafa', border: '#d9d9d9' },
  下降趋势: { color: '#389e0d', bg: '#f6ffed', border: '#b7eb8f' }
}

export const LEVEL_ORDER = ['S', 'A', 'B', 'C']

export function levelInfo(level) {
  return LEVEL_CONFIG[level] || LEVEL_CONFIG.C
}

export function trendInfo(trend) {
  return TREND_CONFIG[trend] || TREND_CONFIG['震荡']
}

/** 分数 → 等级（仅用于前端兜底展示，正式等级一律以后端返回为准） */
export function scoreToLevel(score) {
  if (score >= 80) return 'S'
  if (score >= 60) return 'A'
  if (score >= 40) return 'B'
  return 'C'
}
