import { test } from 'node:test'
import assert from 'node:assert/strict'
import archive from '../app/data/g01Archive.json' with { type: 'json' }
import { buildRegistry, cohortTotals, filterArchive, pressure } from '../app/utils/clinicalArchive.ts'
import { atGoal, clinic, home, pairedSummary, review } from '../app/utils/hypertensionFollowup.ts'
import { blankVisit, checkVisit, reviewScreening, thirdRequired } from '../app/utils/clinicalPressure.ts'

const people = buildRegistry(archive, clinic)
const ids = rows => rows.map(r => r.id)
const person = id => people.find(r => r.id === id)
const subset = (category, job = '', query = '', order = 'code') =>
  filterArchive(people, query, job, category, order)

test('G01 的筛查、模型估计、期末确诊和待核记录各用自己的分母', () => {
  assert.equal(new Set(ids(people)).size, 36)
  assert.equal(people.filter(p => p.start).length, 36)
  const { sbp, dbp, ...counts } = cohortTotals(people)
  assert.deepEqual(counts, {
    n: 36, scored: 34, alerts: 1, followup: 5,
    controlled: 6, uncontrolled: 3, missing: 1, waiting: 1,
  })
  assert.deepEqual([sbp.toFixed(2), dbp.toFixed(2)], ['127.14', '73.64'])
  assert.equal(subset('tracked').length, 10)
  assert.deepEqual(ids(subset('recent')), ['P-014', 'P-025'])
  assert.deepEqual(ids(subset('waiting')), ['P-012'])
  assert.deepEqual(ids(subset('excluded')), ['P-020'])
  assert.deepEqual(ids(subset('unscored')), ['P-012', 'P-024'])
  assert.deepEqual(ids(subset('flag')), ['P-009'])
  assert.deepEqual(ids(subset('uncontrolled')), ['P-009', 'P-014', 'P-032'])
  assert.deepEqual(ids(subset('missing')), ['P-024'])
  assert.deepEqual(ids(subset('review')), review.map(([id]) => id).sort())
})

test('工序汇总保留缺失记录，模型均值只计入有估计者', () => {
  for (const [job, expected] of [
    ['A', [16, 15, 1, 3, '127.78', '74.01']],
    ['B', [12, 11, 0, 1, '125.02', '72.73']],
    ['C', [8, 8, 0, 1, '128.83', '74.19']],
  ]) {
    const s = cohortTotals(subset('', job))
    assert.deepEqual([s.n, s.scored, s.alerts, s.followup, s.sbp.toFixed(2), s.dbp.toFixed(2)], expected, job)
  }
  for (const rows of [[], subset('unscored')]) {
    const s = cohortTotals(rows)
    assert.deepEqual([s.n, s.scored, s.sbp, s.dbp], [rows.length, 0, null, null])
  }
})

test('逐项独立重算 34 人的并列平均名次、7 项百分位均值和综合排名', () => {
  const scored = people.filter(p => p.score !== null)
  const rank = (series, x) => 1 + series.filter(v => v > x).length + (series.filter(v => v === x).length - 1) / 2
  for (const p of scored) {
    assert.equal(p.values.length, 7)
    const ranks = p.values.map(([value], i) => rank(scored.map(r => r.values[i][0]), value))
    assert.deepEqual(p.values.map(pair => pair[1]), ranks, p.id)
    const score = 100 * (34 - ranks.reduce((a, b) => a + b, 0) / 7) / 33
    assert.ok(Math.abs(score - p.score) < 1e-10, p.id)
    assert.equal(p.rank, rank(scored.map(r => r.score), p.score), p.id)
  }
  assert.deepEqual([person('P-002').rank, person('P-016').rank], [23.5, 23.5])
})

test('名册按编号、工序和复评状态交叉筛选，排序不修改原名册', () => {
  const initial = ids(people)
  assert.deepEqual(ids(subset('review', 'A', ' p - 01 ')), ['P-012', 'P-014'])
  assert.deepEqual(ids(subset('review', 'B', 'P-014')), [])
  assert.deepEqual(ids(subset('', '', 'P-999')), [])
  const scores = ids(subset('', '', '', 'score'))
  assert.deepEqual(scores.slice(0, 4), ['P-009', 'P-014', 'P-032', 'P-036'])
  assert.deepEqual(scores.slice(-2), ['P-012', 'P-024'])
  assert.deepEqual(ids(subset('review', '', '', 'sbp')), ['P-009', 'P-014', 'P-024', 'P-012', 'P-032'])
  assert.deepEqual(ids(people), initial)
})

test('诊室、家庭与模型读数分开，缺测不能以前次读数或模型值补齐', () => {
  const p = person('P-017')
  assert.deepEqual([p.start, p.end, home[4]], [[146, 90], [128, 78], [125, 76]])
  assert.deepEqual(p.values.slice(0, 2).map(([value]) => value.toFixed(2)), ['126.05', '74.37'])
  assert.equal(pressure(person('P-014').end), '134/82')
  assert.equal(pressure(person('P-024').end), '缺测')
  assert.equal(person('P-012').grade, 'waiting')
  assert.equal(person('P-020').grade, 'outside')
  assert.equal(person('P-001').grade, 'outside')
})

test('已确诊者目标两项均严格低于界值，综合预警线含 80 分', () => {
  for (const [pair, expected] of [[[129, 79], true], [[130, 79], false], [[129, 80], false], [null, null]]) {
    assert.equal(atGoal(pair), expected)
    const row = { ...person('P-017'), score: 80 }
    const [entry] = buildRegistry([row], { [row.id]: [...clinic[row.id].slice(0, 4), pair] })
    assert.equal(entry.grade, expected === null ? 'missing' : expected ? 'controlled' : 'uncontrolled')
    assert.equal(entry.flag, true)
  }
})

test('基线确诊者 32 次计划复评有 31 次记录，7 人配对不混入新确诊者', () => {
  assert.equal(Object.keys(clinic).length, 8)
  assert.equal(Object.values(clinic).flatMap(v => v.slice(1)).filter(Boolean).length, 31)
  const pairs = people.filter(p => p.status === 'known' && p.start && p.end)
  assert.deepEqual(ids(pairs), ['P-005', 'P-007', 'P-009', 'P-016', 'P-017', 'P-032', 'P-036'])
  const s = pairedSummary()
  assert.deepEqual([s.n, s.start, s.end], [7, 2, 5])
  assert.deepEqual([s.sbp, s.dbp, s.points], [-64 / 7, -40 / 7, 300 / 7])
})

const today = '2026-12-29'
function visit(setting, ...pairs) {
  const v = blankVisit()
  v.day = today
  v.setting = setting
  pairs.forEach(([s, d], i) => { v.readings[i] = { s: String(s), d: String(d) } })
  return v
}

test('差值恰为 10 mmHg 时，诊室取两次均值，职业检查要求加测并取三次均值', () => {
  for (const [a, b] of [[[140, 80], [130, 80]], [[135, 75], [135, 85]]]) {
    const regular = visit('clinic', a, b, [185, 110])
    assert.equal(thirdRequired(regular), false)
    const normal = checkVisit(regular, today)
    assert.match(normal.record.summary, /135\/80 mmHg/)
    assert.match(normal.record.detail, /185\/110.+未计入均值/)
    assert.equal(normal.severe, true)
    const corrected = checkVisit(visit('clinic', a, b), today)
    assert.equal(corrected.severe, false)
    assert.equal(corrected.record.summary,normal.record.summary)
    const partial = checkVisit(visit('clinic',a,b,[185,'']),today)
    assert.equal(partial.severe,true)
    assert.ok(partial.error)
    const extra = visit('occupational', a, b)
    assert.equal(thirdRequired(extra), true)
    assert.equal(checkVisit(extra, today).record, null)
    const checked = checkVisit(visit('occupational', a, b, [120, 70]), today)
    assert.match(checked.record.summary, /130\/76\.7 mmHg/)
    assert.equal(checked.record.kind, 'occupational')
  }
})

test('低于 10 两场景都取两次，超过 10 时诊室取后两次、职业检查取三次', () => {
  for (const setting of ['clinic', 'occupational']) {
    const pair = checkVisit(visit(setting, [125, 80], [134, 71]), today)
    assert.equal(pair.third, false)
    assert.match(pair.record.summary, /129\.5\/75\.5 mmHg/)
    const extra = checkVisit(visit(setting, [142, 86], [130, 80], [126, 76]), today)
    assert.equal(extra.third, true)
    assert.match(extra.record.summary, setting === 'clinic' ? /128\/78 mmHg/ : /132\.7\/80\.7 mmHg/)
    assert.match(extra.record.detail, /142\/86.*130\/80.*126\/76/)
  }
})

test('诊室筛查标志与单次警示分开，复测缺失或首次读数未计入均值时仍保留警示', () => {
  for (const [setting, pair, raised] of [
    ['clinic', [140, 80], 1], ['clinic', [130, 90], 1], ['clinic', [139, 89], 0],
    ['occupational', [140, 90], 0],
  ]) assert.equal(checkVisit(visit(setting, pair, pair), today).record.raised, raised)
  for (const first of [[180, 80], [158, 110]]) {
    const incomplete = checkVisit(visit('clinic', first), today)
    assert.equal(incomplete.record, null)
    assert.equal(incomplete.severe, true)
    const repeat = checkVisit(visit('clinic', first, [122, 78], [124, 80]), today)
    assert.deepEqual([repeat.severe, repeat.record.severe, repeat.record.raised], [true, true, 0])
  }
})

test('未登记、缺项、非法数字、无效日期与未来日期不得产生有效记录', () => {
  assert.deepEqual(checkVisit(blankVisit(), today), { third: false, error: '', record: null, severe: false })
  const normal = visit('clinic', [120, 80], [124, 82])
  for (const invalid of [
    { ...normal, setting: 'other' },
    ...['', '2026-02-29', '2026-12-30', '2026-1-02'].map(day => ({ ...normal, day })),
    ...[['', 82], [120, ''], [0, 80], [-1, 70], [120, 120], [80, 90], [120.5, 81], ['1e2', 78], ['0120', 81], [1024, 80]]
      .map(pair => visit('clinic', [122, 82], pair)),
    visit('clinic', [150, 99], [134, 86], [100, 110]),
  ]) {
    const checked = checkVisit(invalid, today)
    assert.equal(checked.record, null)
    assert.ok(checked.error)
  }
})

const survey = { file_id: 'sample-a', available: true, total: 25, adult: 21,
  measured: 18, insufficient: 3, raised: 4, mean_sbp: 129.5, mean_dbp: 79.25 }
const inspect = changes => reviewScreening({ ...survey, ...changes }, survey.file_id, survey.total)

test('台账仅在可评估成人中报告升高人数，未成年人与成人缺测分开', () => {
  const result = inspect({})
  assert.equal(result.kind, 'survey')
  assert.match(result.summary, /18\s*\/\s*21.*129\.50\/79\.25 mmHg/)
  assert.deepEqual([result.raised, result.missing, result.severe], [4, 3, false])
  const empty = inspect({ measured: 0, insufficient: 21, raised: 0, mean_sbp: null, mean_dbp: null })
  assert.equal(empty.missing, 21)
  assert.doesNotMatch(empty.summary, /mmHg|NaN|null|均值/)
})

test('单次提示独立于均值，年龄未知不算未成年；未取得原始计数不可写成零',()=>{
  const a=inspect({age_unknown:3,severe_count:2,raised:0})
  assert.equal(a.severe,true)
  assert.equal(a.severeCount,2)
  assert.match(a.detail,/未满 18 岁 1 人，年龄未知 3 人/)
  assert.match(a.detail,/单次.*共 2 人/)
  assert.match(inspect({severe_count:null}).detail,/人数待核/)
  assert.equal(inspect({severe_count:0}).severe,false)
  for(const invalid of [{severe_count:22},{severe_count:-1},{age_unknown:5},{age_unknown:1.5}]){
    assert.equal(inspect(invalid),null)
  }
})

test('台账拒绝批次错配、分母冲突、非法计数和与有效人数不符的均值', () => {
  for (const bad of [
    { file_id: 'sample-b' }, { available: false }, { total: 26 }, { adult: 26, insufficient: 8 },
    { measured: 17 }, { insufficient: -1, measured: 22 }, { raised: 19 }, { raised: -1 }, { raised: 1.2 },
    { mean_sbp: null }, { mean_dbp: '79' }, { mean_sbp: Infinity }, { mean_dbp: NaN },
    { mean_sbp: 301 }, { mean_dbp: 29 }, { measured: 0, insufficient: 21, raised: 0 },
  ]) assert.equal(inspect(bad), null, JSON.stringify(bad))
  assert.equal(reviewScreening(null, survey.file_id, survey.total), null)
  assert.equal(reviewScreening({ ...survey, total: 0 }, survey.file_id, 0), null)
})
