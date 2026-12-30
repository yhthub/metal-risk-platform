import {test} from 'node:test'
import assert from 'node:assert/strict'
import {screeningFromAnalysis} from '../app/utils/cloudScreening.ts'
import {reviewScreening} from '../app/utils/clinicalPressure.ts'

const id='FILE-af3e876c',total=20
const metadata={
  file_id:id,outcome_id:'blood_pressure',total_records:total,adult_records:18,
  analysis_records:15,excluded_records:5,
  generated_outcomes:['mean_sbp_mmHg','mean_dbp_mmHg'].map(key=>({key,unit:'mmHg'}))
}
const kpis={total_records:20,analysis_records:15,hypertension_count:4,mean_sbp:126,mean_dbp:80}
const review=data=>reviewScreening(screeningFromAnalysis(data,id,total),id,total)

test('v6.3 只读取同批原表汇总，年龄未知及单次明显升高人数保留待核',()=>{
  const result=review({metadata,kpis,summary:[{target:'sbp',statistics:{mean:187}}]})
  assert.match(result.summary,/15 \/ 18.*126.00\/80.00/)
  assert.deepEqual([result.raised,result.missing,result.severeCount],[4,3,null])
  assert.match(result.detail,/人数待核.*2 人未列入成人统计/)
  assert.doesNotMatch(result.detail,/未满 18/)
  const empty=review({metadata:{...metadata,analysis_records:0,excluded_records:20},
    kpis:{...kpis,analysis_records:0,hypertension_count:0,mean_sbp:null,mean_dbp:null}})
  assert.equal(empty.missing,18)
  assert.doesNotMatch(empty.summary,/均值/)
})

test('批次、单位、结局或人数不符时不接受汇总，拒绝用模型指标补齐',()=>{
  for(const change of [{file_id:'FILE-aaaaaaaa'},{outcome_id:'bmi'},{total_records:21},
    {analysis_records:14},{excluded_records:6},{generated_outcomes:[{key:'mean_sbp_mmHg',unit:'kPa'}]}]){
    assert.throws(()=>review({metadata:{...metadata,...change},kpis}))
  }
  for(const change of [{total_records:21},{analysis_records:16}]){
    assert.throws(()=>review({metadata,kpis:{...kpis,...change}}))
  }
  for(const change of [{mean_sbp:null},{mean_dbp:'80'},{hypertension_count:16},{hypertension_count:undefined}]){
    assert.equal(review({metadata,kpis:{...kpis,...change}}),null)
  }
  assert.throws(()=>review({file_id:id,total_records:20,summary:[{target:'sbp',statistics:{mean:121}}]}))
})
