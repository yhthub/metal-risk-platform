<script setup lang="ts">
import {ArrowRight, Printer} from '@element-plus/icons-vue'
import {summarizeCare} from '~/utils/careQuality'
import {stateName,type CareTask} from '~/utils/careWorkflow'
const props=defineProps<{tasks:CareTask[];today:string;label:string;locked:boolean;canExport:()=>Promise<boolean>}>()
const emit=defineEmits<{select:[id:string]}>()
const quality=computed(()=>summarizeCare(props.tasks,props.today))
const printSummary=async()=>{if(!props.locked&&await props.canExport())window.print()}
</script>
<template>
  <section class="surface quality" :class="{'no-print':locked}">
    <header>
      <div><h2>随访执行情况</h2><p>{{label}} · {{ today }}　按本轮任务计数</p></div>
      <button type="button" class="ui-btn no-print" :disabled="locked" @click="printSummary"><el-icon><Printer/></el-icon>打印质控单</button>
    </header>
    <div class="overview">
      <div class="stages">
        <h3>执行进度 <small>共 {{quality.total}} 项</small></h3>
        <div v-for="(stage,i) in quality.stages" :key="stage.label" class="bar-row">
          <span>{{stage.label}}</span>
          <div class="bar" aria-hidden="true"><i :style="{width:100*stage.value/(quality.total||1)+'%'}" :class="'step-'+i"/></div>
          <b>{{stage.value}} 项</b>
        </div>
      </div>
      <div class="review">
        <h3>待跟进 <small>优先处理 {{quality.pendingPriority}} 项</small></h3>
        <dl>
          <div v-for="state in (['open','active','review','followup'] as const)" :key="state">
            <dt>{{stateName[state]}}</dt><dd>{{quality.counts[state]}}</dd>
          </div>
        </dl>
        <p>本轮有 {{quality.returned}} 项曾退回补充。多次退回只计一次。</p>
      </div>
    </div>
    <div class="list-head">
      <h3>接续事项 <small>{{quality.remaining}} 项未完成</small></h3>
      <span>预约经复核后按日期归类</span>
    </div>
    <p v-if="!quality.remaining" class="all-clear" role="status">本轮任务均已复核完成，请核对交接记录。</p>
    <section v-for="q in quality.queues" :key="q.key" class="bucket" :data-kind="q.key">
      <h4>{{q.label}} <span>{{q.items.length}}</span></h4>
      <div class="items">
        <button v-for="item in q.items" :key="item.id" type="button" :disabled="locked" @click="emit('select',item.id)">
          <span class="line"><b>{{item.id}}</b> {{ item.title }}</span>
          <span>{{item.state==='review'?'复核岗':item.role}}</span>
          <span class="due">{{item.date?(item.state==='review'?'拟预约 ':'预约 ')+item.date:item.due}}</span>
          <el-icon class="no-print"><ArrowRight/></el-icon>
        </button>
      </div>
    </section>
    <footer>接收、提交和完成为累计进度。已预约或资料待补齐的任务继续追踪。任务完成仅表示本轮操作已复核，不能据此判断血压达标、转诊效果或复工条件。</footer>
  </section>
</template>
<style scoped>
.quality{padding:clamp(16px,2vw,28px);margin:0}
header,.list-head,.bar-row,dl,.bucket button{display:flex;align-items:center;gap:12px}
header,.list-head{justify-content:space-between;flex-wrap:wrap}
p,small,footer,.list-head span{color:var(--muted);font-size:13px;font-weight:400}
small{margin-left:8px}
header p{margin-top:4px}
.overview{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,4vw,60px);margin:20px 0 25px;padding:20px 24px;background:#f4f8fa;border-radius:10px}
.bar-row{margin-top:11px;font-size:14px}
.bar-row>span{width:86px}
.bar-row b{min-width:40px;text-align:right}
.bar{flex:1;height:10px;background:#dfe8ef;border-radius:3px;overflow:hidden}
.bar i{display:block;height:100%;background:#75a8c2}
.bar .step-1{background:#30659b}
.bar .step-2{background:var(--sea)}
dl{margin:13px 0 10px;gap:0}
dl div{flex:1;border-left:1px solid #d8e3e9;text-align:center}
dl div:first-child{border:none;text-align:left}
dt{font-size:13px;color:var(--muted)}
dd{font-size:23px;font-weight:700;line-height:1.4}
.list-head{padding-bottom:10px;border-bottom:1px solid var(--line)}
.bucket{display:grid;grid-template-columns:150px 1fr;border-bottom:1px solid var(--line)}
.bucket h4{margin:0;padding:16px 0;font-size:14px;color:var(--sea)}
.bucket[data-kind=overdue] h4,.bucket[data-kind=today] h4,.bucket[data-kind=returned] h4{color:#9b490d}
.bucket h4 span{margin-left:4px;font-weight:500}
.items{min-width:0}
.bucket button{border-top:1px solid #eaf0f4;padding:13px 8px;width:100%;text-align:left;line-height:1.6;font-size:13px;color:var(--muted);break-inside:avoid}
.bucket button:first-child{border:0}
.bucket button:not(:disabled):hover{background:#f3f9f9}
.line{flex:1.3;color:var(--ink);font-size:14px;font-weight:600}
.line b{display:inline-block;min-width:57px;color:var(--sea);font-weight:600}
.line+span{flex:1}
.due{flex:.8}
.all-clear{padding:20px 0;color:var(--sea)}
footer{margin-top:16px;line-height:1.7}
@media screen and (max-width:980px){
 .overview{grid-template-columns:1fr;padding:15px}
 .bucket{display:block}
 .bucket h4{padding:12px 0 0}
 .bucket button{display:grid;grid-template-columns:1fr auto;gap:4px;padding:12px 0}
 .bucket .line{grid-column:1/-1}
 .bucket .el-icon{display:none}
}
@media screen and (max-width:460px){
 .quality{padding:14px}.overview{padding:13px;margin:15px 0}
 .bar-row{gap:6px;font-size:13px}.bar-row>span{width:80px}
 small,footer,p,.list-head span,dt{font-size:12px}
 .review dd{font-size:20px}
 .bucket button{font-size:12px}
 .bucket .due{max-width:130px}
}
@media print{
 .quality{border:none;padding:0;box-shadow:none}
 .overview{print-color-adjust:exact;gap:24px;padding:14px 12px;margin:12px 0}
 .bucket{grid-template-columns:105px 1fr}
 .bucket button{padding:8px 0;gap:6px}
 .bucket h4{font-size:13px;padding:8px 0}
 .line,.bucket button,footer{font-size:12px}
 .bar-row{font-size:12px;gap:6px;margin-top:8px}
 .line b{min-width:45px}
}
</style>
