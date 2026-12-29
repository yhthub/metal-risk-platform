/** Pure ECharts builders for the original risk dashboard and report. */
import { formatPredictionNumber, predictionHasValue } from './riskPrediction'
import type { BatchPredictionResponse, PredictionOutcome, PredictionRequest, PredictionResponse } from './riskPrediction'
export interface ChartBlock { status: string; reason?: string | null; note?: string }
export interface ShapItem { feature: string; label_zh: string; value: number }
export interface DashboardCharts extends ChartBlock {
  target: string; label_zh: string; unit: string; model_family: string[]
  explanation: ChartBlock & { scale_label?: string; base_value?: number; raw_prediction?: number; additivity_error?: number; items?: ShapItem[] }
  dose_response: ChartBlock & { feature?: string; unit?: string; values?: Array<{ x: number; prediction: number }>; current_value?: number }
  joint_response: ChartBlock & { x_feature?: string; y_feature?: string; x_unit?: string; y_unit?: string; x_values?: number[]; y_values?: number[]; values?: Array<[number, number, number]> }
}
export interface DashboardResponse { input: PredictionRequest; prediction: PredictionResponse; charts: DashboardCharts }
export interface DashboardBatchResponse extends Omit<BatchPredictionResponse, 'records'> {
  records: Array<BatchPredictionResponse['records'][number] & { input?: PredictionRequest }>
}
export type ChartOption = Record<string, unknown>
const blue = '#3B82F6'
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const html = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
export function chartReason(block: ChartBlock | undefined | null, fallback = '尚无本次真实计算结果'): string { return block?.reason || fallback }
export function selectedOutcome(prediction: PredictionResponse | null | undefined, target: string): PredictionOutcome | undefined { return prediction?.results.find(row => row.target === target) }
export function availableShapItems(charts: DashboardCharts | null | undefined): ShapItem[] {
  if (charts?.explanation.status !== 'AVAILABLE') return []
  return (charts.explanation.items || []).filter(item => finite(item.value))
}
export function buildRankOption(prediction: PredictionResponse, target: string, batch?: DashboardBatchResponse | null): ChartOption | null {
  const current = selectedOutcome(prediction, target)
  const rows = batch ? batch.records.map(record => ({ id: record.person_id, row: selectedOutcome({ ...prediction, results: record.results || [] }, target) })) : [{ id: prediction.person_id || '本次对象', row: current }]
  const valid = rows.filter(item => item.row && predictionHasValue(item.row)).sort((a, b) => (b.row!.prediction as number) - (a.row!.prediction as number)).slice(0, 10)
  if (!valid.length || !current) return null
  return { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (params: any[]) => params.map(item => html(item.name) + '：' + formatPredictionNumber(item.value) + ' ' + html(current.unit)).join('<br/>') }, grid: { left: '3%', right: '12%', top: '8%', bottom: '15%', containLabel: true }, xAxis: { type: 'value', name: current.unit, splitLine: { lineStyle: { type: 'dashed' } } }, yAxis: { type: 'category', inverse: true, data: valid.map(item => item.id), axisTick: { show: false }, axisLabel: { width: 100, overflow: 'truncate' } }, series: [{ type: 'bar', name: current.label_zh, barMaxWidth: 34, data: valid.map(item => item.row!.prediction), itemStyle: { color: blue, borderRadius: [0, 4, 4, 0] }, label: { show: true, position: 'right', formatter: (item: any) => formatPredictionNumber(item.value), color: '#2563EB' } }] }
}
export function buildGaugeOption(prediction: PredictionResponse, batch?: DashboardBatchResponse | null): ChartOption {
  const numerator = batch ? batch.processed_records : prediction.results.filter(predictionHasValue).length
  const denominator = batch ? batch.records.length : prediction.results.length
  const percentage = denominator > 0 ? numerator / denominator * 100 : 0
  return { tooltip: { formatter: html(batch ? '本页有效记录' : '可估计结局') + '：' + numerator + ' / ' + denominator }, series: [{ type: 'gauge', startAngle: 180, endAngle: 0, center: ['50%', '75%'], radius: '100%', min: 0, max: 100, splitNumber: 4, progress: { show: true, width: 15, itemStyle: { color: blue } }, axisLine: { lineStyle: { width: 15, color: [[1, '#E5EDF7']] } }, pointer: { show: true, itemStyle: { color: '#3B82F6' }, length: '60%', width: 4 }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { distance: -24, color: '#94A3B8', fontSize: 10, formatter: '{value}%' }, detail: { offsetCenter: [0, '-10%'], fontSize: 30, color: '#2563EB', formatter: (value: number) => formatPredictionNumber(value, 1) + '%' }, data: [{ value: percentage, name: numerator + ' / ' + denominator + (batch ? ' 条有效记录' : ' 项可估计'), title: { offsetCenter: [0, '23%'], fontSize: 11, color: '#64748B' } }] }] }
}
export function buildImportanceOption(charts: DashboardCharts): ChartOption | null {
  const items = availableShapItems(charts)
  if (!items.length || !items.some(item => item.value !== 0)) return null
  return { tooltip: { trigger: 'item', formatter: (item: any) => html(item.name) + '<br/>绝对贡献份额：' + formatPredictionNumber(item.percent, 1) + '%<br/>原生尺度：' + html(charts.explanation.scale_label) }, series: [{ name: '绝对 SHAP 份额（不是 PIP）', type: 'pie', radius: ['20%', '78%'], center: ['50%', '50%'], roseType: 'radius', itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 }, label: { formatter: '{b}\n{d}%', fontSize: 10, width: 85, overflow: 'truncate' }, data: items.map(item => ({ name: item.label_zh || item.feature, value: Math.abs(item.value) })) }], color: ['#3B82F6', '#60A5FA', '#93C5FD', '#6366F1', '#A5B4FC', '#38BDF8', '#94A3B8', '#CBD5E1'] }
}
export function buildDoseOption(charts: DashboardCharts): ChartOption | null {
  const block = charts.dose_response
  if (block.status !== 'AVAILABLE') return null
  const values = (block.values || []).filter(item => finite(item.x) && finite(item.prediction))
  if (values.length < 2) return null
  return { tooltip: { trigger: 'axis', formatter: (params: any[]) => params.map(item => '全血铅：' + formatPredictionNumber(item.value[0], 3) + ' ' + html(block.unit) + '<br/>' + html(charts.label_zh) + '估计：' + formatPredictionNumber(item.value[1]) + ' ' + html(charts.unit)).join('<br/>') }, grid: { left: '6%', right: '6%', top: '13%', bottom: '22%', containLabel: true }, xAxis: { type: 'value', name: '全血铅 / ' + block.unit, nameLocation: 'middle', nameGap: 29, splitLine: { show: false } }, yAxis: { type: 'value', name: charts.unit, scale: true, splitLine: { lineStyle: { type: 'dashed' } } }, series: [{ type: 'line', name: charts.label_zh + '模型响应', data: values.map(item => [item.x, item.prediction]), smooth: false, symbol: 'circle', symbolSize: 4, lineStyle: { color: blue, width: 2 }, itemStyle: { color: blue }, areaStyle: { color: '#EFF6FF' }, markLine: finite(block.current_value) ? { silent: true, symbol: 'none', label: { formatter: '本次输入', fontSize: 10 }, lineStyle: { color: '#94A3B8', type: 'dashed' }, data: [{ xAxis: block.current_value }] } : undefined }] }
}
export function buildJointOption(charts: DashboardCharts): ChartOption | null {
  const block = charts.joint_response
  if (block.status !== 'AVAILABLE' || !block.x_values?.length || !block.y_values?.length) return null
  const values = (block.values || []).filter(item => item.length === 3 && item.every(finite) && Number.isInteger(item[0]) && Number.isInteger(item[1]) && item[0] >= 0 && item[1] >= 0 && item[0] < block.x_values!.length && item[1] < block.y_values!.length)
  if (!values.length) return null
  const numbers = values.map(item => item[2]); const min = Math.min(...numbers); const max = Math.max(...numbers)
  return { tooltip: { position: 'top', formatter: (item: any) => '全血铅：' + formatPredictionNumber(block.x_values![item.value[0]], 3) + ' ' + html(block.x_unit) + '<br/>全血镉：' + formatPredictionNumber(block.y_values![item.value[1]], 3) + ' ' + html(block.y_unit) + '<br/>' + html(charts.label_zh) + '估计：' + formatPredictionNumber(item.value[2]) + ' ' + html(charts.unit) }, grid: { left: '4%', right: '4%', top: '7%', bottom: '26%', containLabel: true }, xAxis: { type: 'category', data: block.x_values.map(value => formatPredictionNumber(value, 3)), name: '全血铅 / ' + block.x_unit, nameLocation: 'middle', nameGap: 28, axisTick: { show: false } }, yAxis: { type: 'category', data: block.y_values.map(value => formatPredictionNumber(value, 3)), name: '全血镉 / ' + block.y_unit, axisTick: { show: false } }, visualMap: { min, max: max === min ? min + 1 : max, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 100, precision: 1, text: ['估计值高', '估计值低'], inRange: { color: ['#EFF6FF', '#93C5FD', '#3B82F6', '#1E40AF'] } }, series: [{ type: 'heatmap', name: charts.label_zh + '模型响应', data: values, label: { show: true, formatter: (item: any) => formatPredictionNumber(item.value[2], 1), fontSize: 10 }, itemStyle: { borderWidth: 2, borderColor: '#fff' } }] }
}
export function buildShapOption(charts: DashboardCharts): ChartOption | null {
  const items = availableShapItems(charts)
  if (!items.length) return null
  return { tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (params: any[]) => params.map(item => html(item.name) + '<br/>带符号贡献：' + formatPredictionNumber(item.value, 4) + '<br/>尺度：' + html(charts.explanation.scale_label)).join('<br/>') }, grid: { left: '3%', right: '12%', top: '4%', bottom: '19%', containLabel: true }, xAxis: { type: 'value', name: charts.explanation.scale_label, nameLocation: 'middle', nameGap: 28, nameTextStyle: { fontSize: 10 }, splitLine: { lineStyle: { type: 'dashed' } } }, yAxis: { type: 'category', inverse: true, data: items.map(item => item.label_zh || item.feature), axisLabel: { width: 115, overflow: 'truncate', fontSize: 10 }, axisTick: { show: false } }, series: [{ type: 'bar', barMaxWidth: 17, data: items.map(item => ({ value: item.value, itemStyle: { color: item.value >= 0 ? '#EF4444' : '#10B981' } })), label: { show: true, position: 'right', fontSize: 10, formatter: (item: any) => (item.value > 0 ? '+' : '') + formatPredictionNumber(item.value, 3) }, markLine: { silent: true, symbol: 'none', lineStyle: { color: '#94A3B8', type: 'dashed' }, label: { show: false }, data: [{ xAxis: 0 }] } }] }
}
export function buildRadarOption(charts: DashboardCharts): ChartOption | null {
  const items = availableShapItems(charts)
  const total = items.reduce((sum, item) => sum + Math.abs(item.value), 0)
  if (!items.length || total === 0) return null
  return { tooltip: { formatter: '本次对象绝对 SHAP 份额；不是暴露浓度、患病概率或因果重要性' }, radar: { indicator: items.map(item => ({ name: item.label_zh || item.feature, max: 100 })), axisName: { color: '#64748B', fontSize: 10, width: 90, overflow: 'truncate' }, radius: '65%' }, series: [{ type: 'radar', data: [{ value: items.map(item => Math.abs(item.value) / total * 100), name: '绝对贡献份额（%）', areaStyle: { color: '#3B82F633' }, lineStyle: { color: blue }, itemStyle: { color: blue } }] }] }
}
