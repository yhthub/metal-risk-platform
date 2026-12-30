// 2026-12-27 专项报告的合成随访记录。模型估计不写入测量序列。
export type Pressure = readonly [number, number]
type Visits = readonly [Pressure, Pressure, Pressure, Pressure, Pressure | null]
export const visitOffsets = [0,2,4,8,12] as const
export const weeks = ['基线', '第 2 周', '第 4 周', '第 8 周', '第 12 周']
export const clinic: Record<string, Visits> = {
  'P-005': [[128,76],[126,78],[128,76],[124,76],[126,76]],
  'P-007': [[136,84],[132,82],[128,78],[130,80],[128,78]],
  'P-009': [[156,96],[150,94],[144,90],[138,86],[142,90]],
  'P-016': [[132,86],[134,84],[136,80],[130,78],[126,78]],
  'P-017': [[146,90],[138,86],[132,82],[128,78],[128,78]],
  'P-024': [[144,92],[136,86],[130,82],[134,84],null],
  'P-032': [[126,78],[128,78],[128,80],[128,78],[132,82]],
  'P-036': [[148,88],[138,86],[134,84],[130,78],[126,76]],
}
export const home: Pressure[] = [[139,87],[134,83],[131,81],[127,77],[125,76]]
export const personal = [
  { days:5, salty:5, walk:30, weight:76, note:'提前出勤时漏服 2 天。当天核对处方，约定出勤提醒，2 周内复评。' },
  { days:7, salty:3, walk:50, weight:75.7, note:'服药记录完整，诊室血压仍高于本例治疗目标。核查耐受性、肾功能及处方。' },
  { days:6, salty:2, walk:75, weight:75.2, note:'再次漏服 1 天。药师复核服药记录，主管医师评估治疗安排。' },
  { days:7, salty:2, walk:120, weight:74.8, note:'本轮首次达到诊室治疗目标。继续按医嘱用药，记录有无站立头晕等不适。' },
  { days:7, salty:1, walk:150, weight:74.3, note:'连续两次达到诊室治疗目标。维持随访，追踪尿检复查和工作场所复测结果。' },
]
// 本例确诊者均已由模拟医师评估可耐受。缺测单列，不以此前的测量补齐。
export function atGoal(p: Pressure | null) {
  return p === null ? null : p[0] < 130 && p[1] < 80
}
export function pairedSummary() {
  const pairs = Object.values(clinic).flatMap(v => v[4] ? [{ start:v[0], end:v[4] }] : [])
  const change = (i: 0 | 1) => pairs.reduce((sum, p) => sum + p.end[i] - p.start[i], 0) / pairs.length
  const start = pairs.filter(p => atGoal(p.start)).length
  const end = pairs.filter(p => atGoal(p.end)).length
  return { n:pairs.length, start, end, sbp:change(0), dbp:change(1), points:100 * (end - start) / pairs.length }
}
export const review = [
  ['P-009', '142/90', '转诊追踪', '第 2 周已连续两次控制不满意。核实转诊回执，2 周内复评。'],
  ['P-032', '132/82', '血压回升', '收缩压较基线上升 6 mmHg，复核测量条件、近期用药和生活变化。'],
  ['P-014', '134/82', '新确诊未达标', '核对建档及治疗落实情况，安排复诊。未纳入基线配对分析。'],
  ['P-024', '缺测', '补访', '当日联系，另记补测日期与结果，保留第 12 周缺测标记。'],
  ['P-012', '待核', '诊断回执逾期', '核实非同日复测情况和医师结论，不归入已确诊者。'],
]
