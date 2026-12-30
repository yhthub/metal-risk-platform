<script setup lang="ts">
import {Printer, ArrowRight} from '@element-plus/icons-vue'
import records from '~/data/g01Archive.json'
import {clinic,review} from '~/utils/hypertensionFollowup'
import {buildRegistry,pressure} from '~/utils/clinicalArchive'
import {hypertensionEvidence} from '~/utils/hypertensionEvidence'
const props=defineProps<{id:unknown}>()
const people=buildRegistry(records,clinic)
const person=computed(()=>people.find(row=>row.id===props.id))
const print=()=>window.print()
const nextStep=computed(()=>{
  const row=person.value
  if(!row)return ''
  const task=review.find(item=>item[0]===row.id)
  if(row.id==='P-017')return '请按原医嘱随访，早班出勤前核对服药记录。按职业健康检查通知复查尿检，携带复查结果及岗位防护资料。'
  if(row.id==='P-009')return '请及时核实转诊是否完成，复诊时带上接诊意见及复评安排。若尚未就诊，请联系负责随访的医护人员。'
  if(row.id==='P-012')return '还需核对复测与诊断资料，请联系随访人员，携带非同日测压记录或相关检查报告。'
  if(row.id==='P-024')return '本次缺少第 12 周测量记录，请联系随访人员安排补测，并按实际日期记录结果。'
  if(task)return '请携带既往记录和用药清单复诊，核对近期血压、用药情况与生活变化。复评时间请与医师确认。'
  return row.grade==='outside'?'请保留筛查记录，按职业健康检查机构或医师安排监测和复查。':'请按原医嘱随访。即使近期血压平稳，也要核实下次复诊和岗位健康检查的安排。'
})
</script>
<template>
  <div class="recipient no-print">
    <label>选择合成档案
      <select class="bare-input" :value="person?.id||''" @change="navigateTo({path:'/reports',query:{view:'participant',id:($event.target as HTMLSelectElement).value}})">
        <option value="" disabled>请选择编号</option>
        <option v-for="row in people" :key="row.id" :value="row.id">{{row.id}}</option>
      </select>
    </label>
    <NuxtLink v-if="person" :to="'/assessment?id='+person.id" class="text-link">查阅个人档案 <el-icon><ArrowRight/></el-icon></NuxtLink>
    <button type="button" class="ui-btn primary" :disabled="!person" @click="print"><el-icon><Printer/></el-icon>打印本人随访单</button>
  </div>
  <article v-if="person" class="surface follow">
    <header>
      <b>职业健康随访</b><span>合成档案 · 仅供本人查阅</span>
    </header>
    <div class="title"><h2>血压随访与复诊记录单</h2><strong>{{person.id}}</strong></div>
    <dl>
      <div><dt>基线诊室血压</dt><dd>{{pressure(person.start)}} <small v-if="person.start">mmHg</small></dd></div>
      <div v-if="person.grade!=='outside'"><dt>第 12 周诊室血压</dt>
        <dd>{{person.grade==='waiting'?'待核实':pressure(person.end)}} <small v-if="person.end">mmHg</small></dd>
      </div>
      <div v-else><dt>随访状态</dt><dd>未纳入本期评价</dd></div>
    </dl>
    <h3>复诊前请准备</h3>
    <p>{{nextStep}}</p>
    <p>记录实际服药情况和不适，不自行停药或调整剂量。血压随访和职业健康复查应分别落实。</p>
    <h3>家庭血压记录 <small>单位为 mmHg，每格填写收缩压 / 舒张压</small></h3>
    <p>下表供医师安排家庭监测时使用。静坐休息至少 5 分钟，早晨排尿后、早餐和服药前测量，晚上睡前再测量。每次间隔约 1 分钟，保留所有原始读数，未测请留空。</p>
    <div class="scroll-table">
      <table>
        <thead>
          <tr><th rowspan="2">日期</th><th colspan="2">早晨</th><th colspan="2">晚上</th><th rowspan="2">补测、服药及不适</th></tr>
          <tr><th>第 1 次</th><th>第 2 次</th><th>第 1 次</th><th>第 2 次</th></tr>
        </thead>
        <tbody><tr v-for="day in 7" :key="day"><td>　月　日</td><td v-for="n in 4" :key="n">／</td><td/></tr></tbody>
      </table>
    </div>
    <p class="urgent">如出现意识障碍、突发言语障碍或肢体无力、持续剧烈胸背痛等，请立即呼叫 120，不要等待复诊。</p>
    <div class="sign"><span>下次复诊日期</span><span>接诊科室</span><span>随访联系方式</span></div>
    <footer>依据　<a :href="hypertensionEvidence.measure.url+'#page=3'" target="_blank" rel="noopener noreferrer">WS/T 872—2025</a> ·
      <a :href="hypertensionEvidence.guide.url" target="_blank" rel="noopener noreferrer">国家基层高血压防治管理指南（2025 版）</a>
      <p>本单使用模拟随访资料，仅供演练，未经医学签署。实际复诊时间以接诊医师意见为准。</p>
    </footer>
  </article>
  <p v-else class="surface empty-line" role="alert">请先从合成档案中选择一个有效编号。</p>
</template>
<style scoped>
.recipient,header,.title,.sign,label{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.recipient{margin-bottom:16px}
.recipient button{margin-left:auto}
header,.title{justify-content:space-between}
header{font-size:13px;color:var(--muted);padding-bottom:13px;border-bottom:1px solid #bed2d9}
header b,h3{color:var(--sea)}
.follow{font-size:15px;line-height:1.8;padding:clamp(18px,4vw,54px);margin:0 auto;max-width:940px}
.title{margin-block:18px}
.title strong{font-size:20px}
h2{font-size:clamp(21px,2vw,28px)}
dl{display:grid;grid-template-columns:1fr 1fr;padding-block:12px;background:#f0f6f8;border-radius:9px;text-align:center}
dl div+div{border-left:1px solid #cedfe4}
dt,small{font-size:13px;font-weight:460;color:var(--muted)}
dd{font-size:20px;font-weight:670}
h3{margin:20px 0 6px;font-size:17px}
.scroll-table{overflow-x:auto}
table{width:100%;margin:14px 0;border-collapse:collapse;text-align:center;font-size:13px}
td,th{border:1px solid #bbced8;padding:7px 5px;white-space:nowrap}
th{background:#f4f7fa}
td{color:#6a7f90}
.urgent{border-left:3px solid #c18042;padding:8px 14px;color:#87411c;background:#fff6eb}
.sign{margin-block:22px;gap:18px}
.sign span{flex:1;min-width:130px;border-bottom:1px solid #99aebc;padding:8px 0}
footer{font-size:13px;line-height:1.7;color:var(--muted)}
@media screen and (max-width:640px){.recipient button{margin-left:0}.follow{font-size:14px}.sign{display:grid}.title{gap:6px;margin-block:13px}dd{font-size:16px}h3 small{display:block}}
@media print{.follow{color:#162630;border:0;padding:0;font-size:11pt;line-height:1.65}.scroll-table{overflow:visible}h3{margin:12px 0 3px}.title{margin-block:10px}dl{padding-block:7px}td{height:9mm;padding:4px}th{padding:2px 4px}td,th{border-color:#748b99}.sign{margin:14px 0}.sign span{font-size:10pt}footer{font-size:9pt}footer a{color:inherit}}
</style>
