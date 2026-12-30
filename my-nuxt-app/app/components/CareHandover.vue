<script setup lang="ts">
import {Download, Printer} from '@element-plus/icons-vue'
import { actionName, actionTime, handoverCsv, resultText, stateName, type CareTask } from '~/utils/careWorkflow'
const props=defineProps<{tasks:CareTask[];history:boolean;today:string;code?:string;canExport:()=>Promise<boolean>;locked?:boolean;outdated?:boolean}>()
const label=computed(()=>props.code&&props.outdated?props.code+'（非当前交接）':props.code)
const emit=defineEmits<{select:[id:string]}>()
const openOnly=ref(true)
const rows=computed(()=>props.tasks.filter(t=>!openOnly.value||t.state!=='done'))
const events=computed(()=>props.tasks.flatMap(task=>task.events.map(event=>({task,event}))).reverse()
  .sort((a,b)=>b.event.at.localeCompare(a.event.at)))
async function download(){
  const filter=openOnly.value
  if(props.locked||!rows.value.length||!await props.canExport()||filter!==openOnly.value)return
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([handoverCsv(rows.value,label.value)],{type:'text/csv;charset=utf-8'}))
  a.href=url;a.download=(label.value||'G01')+'_随访交接清单_演练_'+props.today+'.csv'
  a.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),2000)
}
const printSheet=async()=>{if(!props.locked&&await props.canExport())window.print()}
</script>
<template>
  <section class="surface sheet" :class="{'no-print':locked,temporary:!!code}">
    <header>
      <div><h2>{{history?'本轮操作记录':'随访交接清单'}}</h2>
        <p>{{label||'G01'}} · {{today}}　{{history?'操作时间按北京时间显示，岗位仅用于演练。':'交接时核对编号、处置结果和未完成事项。'}}</p>
      </div>
      <div class="tools">
        <label v-if="!history"><input type="checkbox" v-model="openOnly">仅未完成</label>
        <button v-if="!history" type="button" class="ui-btn" :disabled="locked||!rows.length" @click="download"><el-icon><Download/></el-icon>导出 CSV</button>
        <button type="button" class="ui-btn" :disabled="locked" @click="printSheet"><el-icon><Printer/></el-icon>打印</button>
      </div>
    </header>
    <div v-if="history" class="records">
      <p v-if="!events.length" class="empty-line">尚无操作记录。接收任务后可在此核查各次登记和复核。</p>
      <ol v-else>
        <li v-for="({task,event},i) in events" :key="i">
          <time :datetime="event.at">{{actionTime(event.at)}}</time>
          <button type="button" class="text-link" @click="emit('select',task.id)">{{task.id}} · {{task.title}}</button>
          <b>{{event.role}}　{{actionName[event.action]}}</b>
          <span>{{resultText(event.result,task,event.date)}}</span>
          <span class="status-label" :data-state="event.state">{{stateName[event.state]}}</span>
        </li>
      </ol>
    </div>
    <template v-else>
      <p v-if="!rows.length" class="empty-line">本轮任务均已复核。取消“仅未完成”可查阅完整清单。</p>
      <table v-else>
        <caption class="v-hidden">模拟随访交接事项</caption>
        <thead><tr><th>编号与任务</th><th>责任岗位 / 建议时限</th><th>交接内容</th><th>进度</th></tr></thead>
        <tbody><tr v-for="task in rows" :key="task.id">
          <th scope="row"><button type="button" class="text-link" @click="emit('select',task.id)">{{task.id}} · {{task.title}}</button></th>
          <td>{{task.state==='review'?'复核岗':task.role}}<span>{{task.due}}</span></td>
          <td><b v-if="task.result">{{ resultText(task.result,task,task.date) }}</b>
            <span v-if="task.state!=='done'">{{task.instruction}}</span>
          </td>
          <td><span class="status-label" :data-state="task.state">{{stateName[task.state]}}</span></td>
        </tr></tbody>
      </table>
    </template>
    <footer>模拟工作记录 · {{code?'':'登记日期与专项随访时间独立。'}}本轮共 {{tasks.length}} 项任务。交接记录与专项报告分别保存，完成登记不代表获得诊疗或复工许可。</footer>
  </section>
</template>
<style scoped>
.sheet{padding:22px 25px}
.temporary table{table-layout:fixed;overflow-wrap:anywhere}
.temporary th,.temporary td{white-space:normal}
.temporary th:first-child{width:25%}
.temporary th:nth-child(2){width:22%}
.temporary th:last-child{width:90px}
@media screen and (max-width:900px){.temporary th:first-child{width:auto;padding-right:70px}.temporary td:nth-child(2) span{display:block;margin-left:0}}
@media print{.temporary th:last-child{width:15%}tbody tr{break-inside:avoid}}
header{display:flex;gap:15px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:15px}
header p, footer, td span:not(.status-label),time{display:block;font-size:13px;color:var(--muted);margin-top:4px}
label{display:flex;align-items:center;gap:6px;margin-right:8px}
input{accent-color:var(--sea);width:16px;height:16px}
table{width:100%;text-align:left;border-collapse:collapse}
td,th{padding:14px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th,td:nth-child(2),td:last-child{white-space:nowrap}
thead{background:var(--cloud);font-size:13px;color:var(--muted)}
footer{padding-top:16px}
ol{padding:0;list-style:none}
li{display:grid;grid-template-columns:126px 1fr 1.1fr 1.3fr auto;gap:12px;align-items:center;border-bottom:1px solid var(--line);padding-block:14px}
li time{margin:0}
@media screen and (max-width:900px){
  thead{display:none}tbody,tr,table{display:block}tr{position:relative;padding:12px 0;border-top:1px solid var(--line)}
  th,td{display:block;border:0;padding:2px 0}td:last-child{position:absolute;right:0;top:10px}td:nth-child(2) span{display:inline;margin-left:10px}
  li{grid-template-columns:1fr auto;gap:6px}li b,li span:first-of-type{grid-column:1/-1}
  li span.status-label{grid-area:2/2;justify-self:end}
  .sheet{padding:16px}
}
@media print{.sheet{padding:0!important;border:0}table{font-size:11px}td,th{padding:9px 5px}li{break-inside:avoid}}
</style>
