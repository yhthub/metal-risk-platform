<script setup lang="ts">
import {ArrowRight, Check, CircleCheck, Clock, RefreshLeft} from '@element-plus/icons-vue'
import {actionName, actionTime, lastDay, resultText, stateName, type CareTask, type CareUpdate, type Outcome} from '~/utils/careWorkflow'
const props=defineProps<{task:CareTask;today:string;locked:boolean;outdated?:boolean}>()
const emit=defineEmits<{act:[value:CareUpdate];next:[]}>()
const result=ref<Outcome>()
const appointment=ref('')
const verified=ref(false)
const reviewTarget=computed(()=>props.task.result==='verified'?'已完成':'待追踪')
const record=()=>{
  if (!result.value || props.locked) return
  emit('act',{action:'record',result:result.value,...(result.value==='scheduled'? {date:appointment.value}:{})})
}
const link=computed(()=>props.task.id==='G01'?'/assessment?scope=group':'/assessment?id='+props.task.id)
const report=computed(()=>props.task.id==='P-017'?'/plan/hypertension':'/plan/hypertension?scope=group')
</script>
<template>
  <article class="action-detail">
    <header>
      <div class="line">
        <h2><span>{{ task.id }}</span>{{ task.title }}</h2>
        <div class="claim">
          <span class="status-label" :data-state="task.state">{{stateName[task.state]}}</span>
          <button v-if="task.state==='open'" type="button" :disabled="locked" class="ui-btn primary" @click="emit('act',{action:'claim'})">接收任务<el-icon><ArrowRight/></el-icon></button>
        </div>
      </div>
      <p class="owner">{{ task.role }}<i/>{{task.due}}<i/>{{task.source}}</p>
    </header>
    <p class="why">{{task.reason}}</p>
    <CareSignal v-if="!task.acceptance" :code="task.id"/>
    <p v-if="outdated" class="cue">本项依据来自此前的建议书。请按交接编号核对原稿。</p>
    <div class="links" v-else-if="task.acceptance"><NuxtLink to="/plan" class="text-link">查看当前方案与来源 <el-icon><ArrowRight/></el-icon></NuxtLink></div>
    <div class="links" v-else>
      <NuxtLink :to="link" class="text-link">查看专项档案 <el-icon><ArrowRight/></el-icon></NuxtLink>
      <NuxtLink :to="report" class="text-link">{{task.id==='P-017'?'个人':'群体'}}干预方案 <el-icon><ArrowRight/></el-icon></NuxtLink>
    </div>
    <section class="procedure">
      <h3>处置要求</h3>
      <p>{{ task.instruction }}</p>
      <p class="cue" v-if="task.acceptance"><b>核验要求　</b>{{task.acceptance}}</p>
      <small v-if="task.state==='open'">接收后登记处置结果</small>
      <form v-else-if="task.state==='active' || task.state==='followup'" @submit.prevent="record">
        <p v-if="task.state==='followup'" class="cue"><el-icon><Clock/></el-icon> 上次登记 {{resultText(task.result,task,task.date)}}</p>
        <p v-else-if="task.events.at(-1)?.action==='return'" class="cue">复核岗已退回，请重新核对处置结果。</p>
        <fieldset :disabled="locked">
          <legend>{{task.state==='followup'?'更新追踪结果':'登记处置结果'}}</legend>
          <label><input type="radio" v-model="result" value="verified" name="outcome" required>{{ task.verifyLabel }}</label>
          <label><input type="radio" v-model="result" value="scheduled" name="outcome">已预约后续核查</label>
          <label v-if="result==='scheduled'" class="date">演练预约日期{{ task.acceptance?'':'（按当前日期，与专项随访时间独立）' }}
            <input class="bare-input" type="date" v-model="appointment" :min="today" :max="lastDay(today)" required/>
          </label>
          <label><input type="radio" v-model="result" value="pending" name="outcome">资料尚未齐备，继续追踪</label>
        </fieldset>
        <div class="tools">
          <button type="submit" :disabled="locked || !result || (result==='scheduled' && !appointment)" class="ui-btn primary">提交复核</button>
          <small>仅供演练，不修改原始档案</small>
        </div>
      </form>
      <div v-else-if="task.state==='review'" class="confirm">
        <h3>复核岗确认</h3>
        <p>{{resultText(task.result,task,task.date)}}</p>
        <label><input type="checkbox" v-model="verified">已核对{{task.acceptance?'交接':'对象'}}编号、处置要求与登记结果</label>
        <div class="tools">
          <button type="button" class="ui-btn primary" :disabled="locked||!verified" @click="emit('act',{action:'approve'})"><el-icon><Check/></el-icon>通过复核</button>
          <button type="button" class="ui-btn" :disabled="locked" @click="emit('act',{action:'return'})"><el-icon><RefreshLeft/></el-icon>退回补充</button>
        </div>
        <small>通过后转为“{{reviewTarget}}”。该操作仅模拟复核，不产生医学签署。</small>
      </div>
      <div v-else class="checked">
        <p><el-icon><CircleCheck/></el-icon>{{task.verifyLabel}}</p>
        <button type="button" class="text-link" @click="emit('next')">查看其他任务 <el-icon><ArrowRight/></el-icon></button>
      </div>
    </section>
    <details v-if="task.events.length" class="events">
      <summary>本项操作记录（{{task.events.length}}）</summary>
      <ol>
        <li v-for="(event,i) in task.events" :key="i">
          <time :datetime="event.at">{{actionTime(event.at)}}</time><b>{{event.role}} · {{actionName[event.action]}}</b>
          <div v-if="event.result">{{resultText(event.result,task,event.date)}}</div>
        </li>
      </ol>
    </details>
  </article>
</template>
<style scoped>
.action-detail{padding:23px 25px;color:var(--ink)}
.line,.line h2,.owner,.links,.checked p,.cue{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.line{justify-content:space-between}
.claim{display:flex;align-items:center;gap:12px}
.claim .ui-btn{min-height:37px;padding:7px 15px}
@media screen and (min-width:1025px){
  .action-detail .line .claim .status-label[data-state=open]{background:none;padding:0}
}
.line h2{font-size:20px}
.line h2 span{color:#2059d5;font:620 20px/1.5 "Segoe UI",sans-serif;letter-spacing:-.02em}
.action-detail .links a{font-weight:520}
.action-detail .links .el-icon{transition:transform .18s;font-size:13px}
.action-detail .links a:hover .el-icon{transform:translateX(2px)}
.action-detail header .status-label{padding:4px 11px;font-weight:500}
.action-detail .procedure h3{font-size:16px;letter-spacing:-.01em}
.action-detail .tools small{font-weight:400;font-size:12px}
@media(min-width:1250px){.action-detail{padding:24px 28px}.action-detail .line h2,.line h2 span{font-size:21px}}

.owner{gap:9px;color:var(--muted);font-size:13px;margin-top:6px}
.owner i{height:12px;width:1px;background:#cedae2}
.why,.procedure p{font-size:14px;color:#374255;line-height:1.85;margin:14px 0}
.links{gap:19px;margin:15px 0 18px}
.procedure{padding-top:18px;border-top:1px solid var(--line)}
.procedure p{margin:6px 0 15px}
small,.events{font-size:13px;color:var(--muted)}
form,.confirm{border-top:1px solid var(--line);padding-top:14px}
fieldset{border:none;padding:0;margin:0;min-width:0}
legend{font-size:15px;font-weight:670;margin:0 0 6px;padding:0}
label{display:flex;gap:9px;padding:6px 0;line-height:1.6;align-items:flex-start;cursor:pointer}
input[type=radio],input[type=checkbox]{margin:3px 0 0;accent-color:var(--sea);width:16px;height:16px;flex:none}
label.date{flex-wrap:wrap;align-items:center;padding-left:24px;font-size:13px}
form .tools,.confirm .tools{margin-top:15px}
.confirm p,.procedure .cue{padding:9px 12px;border-radius:6px;background:#f0f5f9;margin:8px 0}
.confirm small{display:block;margin-top:9px}
.checked p{color:var(--sea)}
.events{border-top:1px solid var(--line);padding-top:14px;margin-top:18px}
.events ol{list-style:none;padding:0}
.events li{padding:9px 0;display:flex;gap:8px 12px;flex-wrap:wrap;border-bottom:1px solid #ecf0f4}
.events li div{flex-basis:100%}
@media(max-width:650px){.action-detail{padding:18px 15px}.owner{font-size:12px;gap:6px}.line h2{font-size:18px}}
@media screen and (min-width:1025px){
  .action-detail{padding:clamp(24px,2vw,34px) clamp(24px,2.2vw,36px)}
  .action-detail .line h2,.action-detail .line h2 span{font-size:22px;letter-spacing:-.025em;font-weight:640}
  .action-detail .line h2 span{color:#535295}
  .action-detail header .status-label{color:#686873;background:#f4f4f7}
  .owner{font-size:13px;color:#6c6c78;margin-top:7px}
  .why,.procedure p{color:#494952;line-height:1.8;font-size:15px}
  .why{margin:17px 0 16px}
  .links{gap:25px;margin-block:16px 20px}
  .procedure{padding-top:21px}
}
@media screen and (min-width:1025px){
  .procedure label:not(.date){margin:3px -10px;padding:9px 10px;border-radius:11px;border:1px solid transparent}
  .procedure label:not(.date):hover{background:#f7f7f9}
  .procedure label:has(:checked){color:#3d397c;border-color:#dfdff4;background:#f4f4fc}
  .procedure label:has(:focus-visible){border-color:var(--blue)}
  .procedure :is([type=radio],[type=checkbox]){accent-color:var(--blue)}
  .procedure label.date{padding-block:10px}
  .events summary{width:fit-content;color:var(--ocean)}
}
@media screen and (prefers-reduced-motion:no-preference){
  .action-detail{animation:changeRecord .27s cubic-bezier(.2,.78,.2,1)}
  .action-detail .ui-btn,.action-detail .ui-btn .el-icon,.procedure label{transition:opacity .18s,transform .2s,background-color .18s,color .18s,border-color .18s}
  .action-detail .ui-btn:not(:disabled):active{transform:scale(.97)}
  .claim .ui-btn:not(:disabled):is(:hover,:focus-visible) .el-icon{transform:translateX(3px)}
  .events[open] ol,.procedure form,.procedure .confirm,.procedure .checked,.date{animation:openStage .26s cubic-bezier(.2,.78,.2,1)}
  @keyframes openStage{from{opacity:.5;transform:translateY(-4px)}}
  @keyframes changeRecord{from{opacity:.58;transform:translateY(6px)}}
}
</style>
