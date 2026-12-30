<script setup lang="ts">
import {ArrowRight, Tickets, Connection} from '@element-plus/icons-vue'
import {clinic, review} from '~/utils/hypertensionFollowup'
import {measures,statusText,pressure,outcomeText,type ArchivePerson} from '~/utils/clinicalArchive'
const props=defineProps<{person:ArchivePerson;scored:number}>()
const p=computed(()=>props.person)
const follow=computed(()=>review.find(row=>row[0]===p.value.id))
const hasTask=computed(()=>follow.value||p.value.id==='P-017')
const conclusion=computed(()=>{
  if(p.value.id==='P-017')return '第 8、12 周达到本例诊室目标。尿检复查及岗位现场复测仍需核实，不因血压达标取消职业健康复查。'
  if (follow.value)return follow.value[3]
  if (p.value.status==='excluded')return '经动态血压监测和专科复核排除高血压。本例保留后续复测安排。'
  if (p.value.status==='screen')return '仅记录基线筛查，未纳入本例确诊者随访评价。后续健康监测仍按岗位和专业意见安排。'
  return '本例末次诊室测量已达目标，保留常规随访。岗位防护和职业健康监护另行评估。'
})
const pct=(rank:number)=>100*(props.scored-rank)/(props.scored-1)
</script>
<template>
  <article class="surface identity">
    <div><h2>{{p.id}} <span>{{statusText[p.status]}}</span></h2>
      <p>{{p.sex}} · {{p.age}} 岁　{{p.station}}　BMI {{p.bmi.toFixed(1)}} kg/m²</p>
    </div>
    <div class="tools">
      <NuxtLink :to="'/reports?view=participant&id='+p.id" class="ui-btn">本人随访单</NuxtLink>
      <NuxtLink v-if="hasTask" :to="'/workbench?task='+p.id" class="ui-btn primary"><el-icon><Tickets/></el-icon>处理{{p.id==='P-017'?'尿检复核':follow?.[2]}}</NuxtLink>
      <NuxtLink :to="p.id==='P-017'?'/plan/hypertension':'/plan/hypertension?scope=group'" class="ui-btn">
        {{p.id==='P-017'?'个人':'群体'}}干预方案 <el-icon><ArrowRight/></el-icon>
      </NuxtLink>
    </div>
  </article>
  <div class="clinical-grid">
    <section class="surface visits">
      <div class="cap"><h2>诊室记录</h2><span>模拟随访 · mmHg</span></div>
      <div class="readouts">
        <div><span>基线</span><b>{{pressure(p.start)}}</b></div>
        <div v-if="p.grade!=='outside'"><span>第 12 周</span>
          <b>{{p.end?pressure(p.end):p.grade==='missing'?'缺测':'待核'}}</b>
        </div>
        <div><span>目标评价</span><strong :class="{secondary:p.grade==='outside'}">{{ outcomeText[p.grade] }}</strong></div>
      </div>
      <CareSignal v-if="clinic[p.id]" :code="p.id"/>
      <div v-else-if="p.screening?.length===3" class="diagnosis">
        <span>首次升高后的评估</span>
        <b>{{p.screening[1]?'家庭血压均值 '+pressure(p.screening[1]):'回执待核实'}}</b>
      </div>
      <p class="why">{{conclusion}}</p>
      <p v-if="['known','recent'].includes(p.status)" class="caption">模拟医师评估可耐受后，本例诊室治疗目标为收缩压＜130 且舒张压＜80 mmHg。</p>
    </section>
    <section class="surface exposure">
      <div class="cap"><h2>职业暴露资料</h2><span>全血 · μg/L</span></div>
      <div class="readouts">
        <div v-for="(item,i) in ['铅','镉','总汞']" :key="item"><span>{{item}}</span><b>{{p.metals[i]?.toFixed(i===0?0:2)??'缺失'}}</b></div>
      </div>
      <p v-if="p.score===null" class="attention">三项金属资料缺失，未进入模型估计。仍按诊室资料进行筛查或随访。</p>
      <p v-else class="caption">模型录入时，全血铅换算为 {{(p.metals[0]!/10).toFixed(1)}} μg/dL。镉与总汞保留 μg/L。</p>
      <h3>{{p.station}} · 岗位核查</h3>
      <p v-if="p.job==='A'">A01 采样时铅尘与镉已超限，之后发生排风故障。核对隔离、设施验收与现场复测，个人返岗由专业人员另行评估。</p>
      <p v-else-if="p.job==='B'">转运线与排风故障区相连。查验隔离、落料口密闭及清洁措施，确认各班次的执行记录。</p>
      <p v-else>核查非常规开盖作业的许可、监护及清洁方式，复核个人防护用品的适合性检验及培训记录。</p>
      <NuxtLink to="/causal?metals=Pb,Cd" class="text-link"><el-icon><Connection/></el-icon>查阅铅镉暴露依据 <el-icon><ArrowRight/></el-icon></NuxtLink>
    </section>
  </div>
  <section class="surface model">
    <div class="cap"><h2>系统分析结果</h2><span>NHANES-v5-basic · 归档估计</span></div>
    <div v-if="p.score!==null" class="model-grid">
      <div class="summary">
        <span>本批综合相对评分</span>
        <strong>{{p.score.toFixed(2)}}<small>分</small></strong>
        <b>批内排名 {{p.rank}} / {{scored}}　{{p.flag?'达到':'低于'}} 80 分预警线</b>
        <p>分数用于安排复核顺序。实际随访以诊室记录和诊断状态为依据。估计值不能替代测量或解释个体病因。</p>
        <details><summary>评分规则及未输出指标</summary><p>34 人同批比较，7 项指标按数值降序计算百分位，并列取平均名次，再按相同权重求平均。血清肌酐、尿素氮、尿白蛋白肌酐比、糖化血红蛋白及 HDL 胆固醇未达到模型输出条件。</p></details>
      </div>
      <div class="estimates">
        <div class="entry head"><span>指标</span><span>当次估计</span><span>批内百分位</span></div>
        <div v-for="(m,i) in measures" :key="m[0]" class="entry">
          <span>{{m[0]}}</span>
          <span><b>{{p.values[i]![0]!.toFixed(2)}}</b> <small>{{m[1]}}</small></span>
          <div class="bar"><i><u :style="{width:pct(p.values[i]![1]!)+'%'}"/></i>{{pct(p.values[i]![1]!).toFixed(1)}}</div>
        </div>
      </div>
    </div>
    <p class="caption" v-else>本例缺少金属测量，模型结果和相对评分留空。后续取得完整资料后再单独分析，不将缺失值替换为零。</p>
  </section>
</template>
<style scoped>
.identity,.visits,.exposure,.model{padding:22px clamp(18px,2vw,30px)}
.identity,.cap{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
.identity{background:linear-gradient(108deg,#effaf7,#fff 65%)}
.identity h2{display:flex;align-items:center;gap:15px;font-size:24px}
.identity h2 span{font-size:13px;color:var(--sea);padding:4px 9px;background:#dcefe9;border-radius:5px}
.identity p,.cap span,.caption,.model p,.summary>span,.readouts span,.diagnosis span,.entry small{font-size:13px;color:var(--muted);line-height:1.75}
.identity p{margin-top:4px;font-size:14px}
.clinical-grid{display:grid;grid-template-columns:1.1fr 1fr;gap:18px;margin:18px 0}
.readouts{display:grid;grid-template-columns:repeat(3,1fr);margin:18px 0;gap:8px}
.readouts div+div{border-left:1px solid var(--line);padding-left:18px}
.readouts b,.readouts strong{display:block;font-size:22px;font-weight:650;line-height:1.4;margin-top:4px}
.readouts strong{font-size:18px;color:var(--sea);line-height:1.7}
.readouts strong.secondary{color:var(--muted)}
.why,.attention,.exposure h3+p{font-size:14px;line-height:1.85;margin:13px 0 8px}
.attention{background:#fff5e7;color:#824915;padding:10px 13px;border-radius:7px}
.diagnosis{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;background:var(--cloud);border-radius:8px;padding:12px 15px}
.exposure h3{border-top:1px solid var(--line);margin-top:20px;padding-top:20px}
.exposure a{margin-top:10px}
.model-grid{display:grid;grid-template-columns:minmax(230px,.8fr) minmax(400px,1.3fr);gap:33px;margin-top:20px}
.summary{padding:18px;background:#f5f8fb;border-radius:9px}
.summary strong{display:block;font-size:34px;line-height:1.35;color:var(--ocean);margin:4px 0}
.summary small{font-size:13px;margin-left:6px}
.model p{margin-top:12px}
details{margin-top:16px;font-size:13px;color:var(--ocean)}
.entry{display:grid;grid-template-columns:1.4fr 1.1fr 1fr;align-items:center;gap:10px;border-bottom:1px solid #ecf1f4;min-height:37px;font-size:14px;padding:6px 0}
.entry.head{color:var(--muted);font-size:12px;min-height:26px}
.entry:last-child{border:none}
.bar{display:flex;align-items:center;gap:11px;font-size:13px;justify-content:space-between}
.bar i{width:calc(100% - 48px);height:6px;background:#e7eef4;border-radius:5px}
.bar u{height:100%;display:block;border-radius:5px;background:#5587b7}
@media(max-width:1100px){.clinical-grid{grid-template-columns:1fr 1fr}.readouts div+div{padding-left:10px}.readouts b{font-size:19px}}
@media(max-width:800px){.clinical-grid,.model-grid{grid-template-columns:1fr}.model-grid{gap:16px}.identity,.visits,.exposure,.model{padding:17px}.clinical-grid{margin:14px 0;gap:14px}}
@media(max-width:490px){.entry{grid-template-columns:1fr 97px 64px;gap:4px;font-size:13px}.entry small{font-size:11px}.entry .bar i{display:none}.entry .bar,.head span:last-child{justify-self:end}.readouts{gap:4px}.readouts div+div{padding-left:7px}.readouts b{font-size:17px}.readouts strong{font-size:15px}.cap{gap:6px}}
@media screen and (min-width:1025px){
  .identity{background:radial-gradient(ellipse 50% 120% at 0 60%,#f5f3fc,transparent),#fff}
  .identity h2{font-family:"Segoe UI","Microsoft YaHei",sans-serif;letter-spacing:-.02em}
  .identity h2 span{background:#eae8f5;color:#504b82;border-radius:18px;font-weight:540;letter-spacing:0}
  .clinical-grid{gap:20px;margin-block:21px}
  .readouts b{font-size:24px;letter-spacing:-.03em}
  .visits .why,.exposure h3+p{font-size:15px;color:#444451}
  .summary{background:#f7f7fa;border-radius:15px}
  .bar i{background:#ececf3}.bar u{background:linear-gradient(90deg,#b7b1e3,#776bba)}
}
</style>
