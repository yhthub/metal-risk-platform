import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { clinic, atGoal, pairedSummary, home, personal, review } from '../app/utils/hypertensionFollowup.ts'
import { individualMeasures, groupMeasures } from '../app/utils/hypertensionPlan.ts'
import { hypertensionEvidence } from '../app/utils/hypertensionEvidence.ts'

test('clinic goals are strict, and a missing visit cannot be a negative test', () => {
  assert.equal(atGoal([130,78]), false)
  assert.equal(atGoal([128,80]), false)
  assert.equal(atGoal([128,78]), true)
  assert.equal(atGoal(null), null)
  assert.equal(clinic['P-024'][4], null)
  assert.equal(Object.values(clinic).flatMap(v => v.slice(1)).filter(Boolean).length, 31)
})
test('12-week paired cohort excludes the missed visit and the two new diagnoses', () => {
  const p = pairedSummary()
  assert.deepEqual([p.n,p.start,p.end,p.sbp.toFixed(2),p.dbp.toFixed(2),p.points.toFixed(1)], [7,2,5,'-9.14','-5.71','42.9'])
  assert.deepEqual(Object.values(clinic).map(v => atGoal(v[4])).filter(Boolean).length, 5)
  assert.equal(review.length,5)
  assert.ok(!('P-014' in clinic) && !('P-025' in clinic))
})
test('individual profile distinguishes visit setting and the fourth-week missed dose', () => {
  assert.deepEqual(clinic['P-017'].map(atGoal), [false,false,false,true,true])
  assert.deepEqual(home[4],[125,76])
  assert.deepEqual(personal.map(a => a.days),[5,7,6,7,7])
})
test('every measure links to a sourced explanation and all 18 sources are used', () => {
  const all = [...individualMeasures,...groupMeasures]
  assert.deepEqual([individualMeasures.length, groupMeasures.length], [5,5])
  assert.ok(all.every(m => m.evidence.length && m.steps.length && m.reason && m.check))
  const ids = new Set(all.flatMap(m => m.evidence))
  assert.equal(ids.size,18)
  assert.deepEqual(ids,new Set(Object.keys(hypertensionEvidence)))
  for (const id of ids) {
    const e=hypertensionEvidence[id]
    assert.equal(new URL(e.url).protocol,'https:')
    assert.ok(e.title && e.note && e.source)
  }
})
test('both downloadable documents match the reviewed reports', () => {
  for(const [name,hash] of Object.entries({
    'htn-p017':'0af05e023b7605cd75c9b46468376eb30d2c02eb6fd0809402b624b4e7de7fcf',
    'htn-g01':'6fb09f3e7a4bcfb3356ceea7dc1fbc8202aa09010226c8adf4252cdb7d126716',
  })) {
    const doc=readFileSync(new URL('../public/reports/'+name+'.docx',import.meta.url))
    assert.equal(createHash('sha256').update(doc).digest('hex'),hash)
  }
})
