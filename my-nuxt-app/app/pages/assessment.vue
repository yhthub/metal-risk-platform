<script setup lang="ts">
import {ArrowRight, ArrowLeft, Document, User, OfficeBuilding, Search, RefreshLeft, Tickets} from '@element-plus/icons-vue'
import records from '~/data/g01Archive.json'
import {clinic,review} from '~/utils/hypertensionFollowup'
import {buildRegistry, cohortTotals, filterArchive, outcomeText, pressure, stations, statusText} from '~/utils/clinicalArchive'
definePageMeta({middleware:'clinical'})
const all=buildRegistry(records,clinic)
const total=cohortTotals(all)
const route=useRoute()
const frame=ref()
const search=ref('')
const station=ref('')
const group=ref('')
const order=ref('code')
const list=ref<HTMLElement>()
const isGroup=computed(()=>route.query.scope==='group'||(route.query.scope===undefined&&route.query.id===undefined))
const current=computed(()=>all.find(o=>o.id===route.query.id))
const subject=ref('P-017')
const filtered=computed(()=>filterArchive(all,search.value,station.value,group.value,order.value))
watch([search,station,group,order],()=>list.value?.querySelector('.table-wrap')?.scrollTo(0,0))
const departments=Object.entries(stations).map(([key,name])=>({key,name,...cohortTotals(all.filter(p=>p.job===key))}))
const exceptions=new Set(review.map(x=>x[0]))
const tabs=[['','全部档案'],['tracked','期末确诊'],['review','需要复评'],['flag','模型预警'],['unscored','未纳入模型']]
function clear() {search.value='';station.value='';group.value='';order.value='code'}
function toggle(key:string) {
  group.value=key
  list.value?.scrollIntoView({block:'start'})
}
let lastTop=0
let lastRosterTop=0
const selectedRow=ref('')
function remember(code:string){
  lastTop=list.value?.closest('.main-content')?.scrollTop||0
  lastRosterTop=list.value?.querySelector('.table-wrap')?.scrollTop||0
  selectedRow.value=code
}
watch(()=>route.fullPath,async()=>{
  if(route.path!=='/assessment')return
  if(!isGroup.value&&current.value)subject.value=current.value.id
  await nextTick()
  if(isGroup.value && selectedRow.value){
    const el=list.value?.closest('.main-content')
    if(el)el.scrollTop=lastTop
    const roster=list.value?.querySelector('.table-wrap')
    if(roster)roster.scrollTop=lastRosterTop
    list.value?.querySelector<HTMLElement>('[data-person="'+selectedRow.value+'"]')?.focus({preventScroll:true})
    selectedRow.value=''
  } else frame.value?.top()
},{immediate:true})
</script>

<template>
  <CareFrame ref="frame" title="专项档案">
    <template #header>
      <NuxtLink class="text-link" to="/workbench"><el-icon><Tickets/></el-icon>随访任务</NuxtLink>
      <NuxtLink class="text-link compact-report" to="/reports"><el-icon><Document/></el-icon>报告中心</NuxtLink>
    </template>
    <div class="care-title">
      <div><h1>高血压专项档案</h1><p>G01 · 铅镉复合暴露　合成登记与模拟随访，基线 2026 年 12 月 27 日</p></div>
      <nav class="scope-tabs" aria-label="档案范围">
        <NuxtLink to="/assessment?scope=group" :aria-current="isGroup?'page':undefined"><el-icon><OfficeBuilding/></el-icon>群体名册</NuxtLink>
        <NuxtLink :to="{path:'/assessment',query:{id:subject}}" :aria-current="!isGroup?'page':undefined"><el-icon><User/></el-icon>个人档案</NuxtLink>
      </nav>
    </div>
    <template v-if="isGroup">
      <section class="summary-panel surface">
        <div class="population">
          <h2>第 12 周管理情况</h2>
          <div class="focus-stat"><b>{{total.followup}}</b>人需要复评或追踪</div>
          <p>期末确诊 10 人，其中 {{total.uncontrolled}} 人未达标、{{total.missing}} 人缺测。另有 {{total.waiting}} 人诊断待核。</p>
          <div class="tools"><button type="button" class="ui-btn primary" @click="clear();toggle('review')">定位复评名单</button>
          <NuxtLink class="text-link" to="/plan/hypertension?scope=group">群体干预方案<el-icon><ArrowRight/></el-icon></NuxtLink></div>
        </div>
        <div class="jobs">
          <div class="cap"><h2>工序与资料覆盖</h2><span>基线筛查 {{total.n}} 人</span></div>
          <p class="legend"><i/>已纳入模型 {{total.scored}} 人<i/>缺少金属资料 {{total.n-total.scored}} 人</p>
          <button v-for="dept in departments" type="button" :key="dept.key" :aria-pressed="station===dept.key"
            @click="station=station===dept.key?'':dept.key;group='';search=''">
            <span>{{dept.name}}</span>
            <span class="meter"><i :style="{width:dept.scored/16*100+'%'}"/><i :style="{width:(dept.n-dept.scored)/16*100+'%'}"/></span>
            <b>{{dept.scored}} / {{dept.n}}</b>
          </button>
        </div>
      </section>
      <section ref="list" class="surface roster" aria-label="合成随访名册">
        <div class="controls">
          <div class="cap"><h2>随访名册 <small>{{filtered.length}} / {{total.n}} 人</small></h2>
            <button class="text-link" type="button" @click="clear"><el-icon><RefreshLeft/></el-icon>重置筛选</button></div>
          <div class="filters">
            <div class="modes"><button v-for="tab in tabs" type="button" :key="tab[0]" :aria-pressed="group===tab[0]" @click="group=tab[0]!">{{tab[1]}}</button></div>
            <div class="tools">
              <label><el-icon><Search/></el-icon><input type="search" v-model="search" class="bare-input" maxlength="12" aria-label="搜索人员编号" placeholder="编号"/></label>
              <select v-model="station" class="bare-input" aria-label="工序"><option value="">全部工序</option><option v-for="(name,key) in stations" :key="key" :value="key">{{name}}</option></select>
              <select v-model="order" class="bare-input" aria-label="排序"><option value="code">按编号</option><option value="score">综合分从高到低</option><option value="sbp">基线收缩压从高到低</option></select>
            </div>
          </div>
        </div>
        <div class="table-wrap" v-if="filtered.length">
          <table>
            <caption class="v-hidden">G01 合成登记与第 12 周模拟诊室复评</caption>
            <thead><tr><th>人员编号</th><th>工序</th><th>管理类别</th><th>基线诊室血压</th><th>第 12 周</th><th>目标评价</th><th>模型综合分</th><th>操作</th></tr></thead>
            <tbody>
              <tr v-for="r in filtered" :key="r.id">
                <th scope="row"><NuxtLink :data-person="r.id" :to="'/assessment?id='+r.id" @click="remember(r.id)">{{r.id}}</NuxtLink></th>
                <td data-label="工序">{{r.station}}</td><td data-label="管理类别">{{statusText[r.status]}}</td>
                <td data-label="基线诊室血压">{{pressure(r.start)}}</td>
                <td data-label="第 12 周">{{r.end?pressure(r.end):r.grade==='missing'?'缺测':'—'}}</td>
                <td data-label="目标评价"><span class="grade" :data-grade="r.grade">{{outcomeText[r.grade]}}</span></td>
                <td data-label="模型综合分"><span :class="{flag:r.flag}">{{r.score?.toFixed(2)??'未纳入'}}{{r.flag?' · 预警':''}}</span></td>
                <td data-label="操作"><NuxtLink v-if="exceptions.has(r.id)||r.id==='P-017'" class="text-link" :to="'/workbench?task='+r.id">处理任务<el-icon><ArrowRight/></el-icon></NuxtLink>
                  <NuxtLink v-else class="text-link" :to="'/assessment?id='+r.id" @click="remember(r.id)">查看档案<el-icon><ArrowRight/></el-icon></NuxtLink></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="empty-line" role="status">未找到相关编号。<button type="button" class="text-link" @click="clear">查看全部人员</button></p>
        <p class="explain">诊室血压单位为 mmHg。未纳入确诊随访的对象不评价治疗目标。模型综合分仅表示本批次的相对位置，80 分为演示预警线。</p>
      </section>
    </template>
    <template v-else>
      <nav class="individual-nav" aria-label="选择对象">
        <NuxtLink to="/assessment?scope=group" class="text-link"><el-icon><ArrowLeft/></el-icon>返回群体名册</NuxtLink>
        <label>切换编号
          <select class="bare-input" :value="current?.id||''" @change="navigateTo({path:'/assessment',query:{id:($event.target as HTMLSelectElement).value}})">
            <option v-if="!current" value="" disabled>请选择</option>
            <option v-for="r in all" :key="r.id" :value="r.id">{{r.id}} · {{r.station}}</option>
          </select>
        </label>
      </nav>
      <CarePerson v-if="current" :key="current.id" :person="current" :scored="total.scored"/>
      <section v-else class="surface empty-line">未找到该编号，请从群体名册重新选择。</section>
    </template>
  </CareFrame>
</template>

<style scoped>
@media screen and (min-width:1025px){.text-link.compact-report{display:none}}
.summary-panel{display:grid;grid-template-columns:1fr 1.1fr;overflow:hidden;margin-bottom:20px}
.population,.jobs{padding:23px clamp(20px,2.1vw,34px)}
.population{background:linear-gradient(106deg,#f4fbfa,#fff);border-right:1px solid var(--line)}
.population p,.legend,.cap span,.explain,.cap small{color:var(--muted);font-size:13px;font-weight:450}
.focus-stat{font-size:16px;font-weight:600;margin:11px 0 7px;display:flex;align-items:baseline;gap:10px}
.focus-stat b{font-size:40px;color:var(--sea);line-height:1.18}
.population .tools{margin-top:20px;gap:18px}
.cap,.filters,.legend,.jobs button,.modes,.individual-nav,.individual-nav label{display:flex;align-items:center;gap:10px}
.cap,.filters,.individual-nav{justify-content:space-between;flex-wrap:wrap}
.cap small{margin-left:6px}
.legend{margin:12px 0 8px;gap:6px}
.legend i{height:9px;width:9px;background:#268980;border-radius:2px}
.legend i+i{background:#e4a055;margin-left:12px}
.jobs button{width:100%;border-radius:6px;line-height:1.5;padding:8px 6px;gap:12px}
.jobs button span:first-child{width:76px;text-align:left}
.jobs button b{font-size:13px;width:53px;text-align:right}
.jobs button:hover,.jobs button[aria-pressed=true]{background:#edf6f5;color:var(--sea)}
.meter{flex:1;display:flex;border-radius:4px;height:11px;background:#eff3f6;overflow:hidden}
.meter i:first-child{background:#268980}.meter i+i{background:#e4a055}
.roster{scroll-margin-top:12px;overflow:hidden}
.controls{padding:19px 22px 15px}
.filters{margin-top:15px;gap:13px}
.modes{gap:4px;flex-wrap:wrap}
.modes button{font-size:13px;color:#476176;border-radius:6px;font-weight:550;padding:8px 10px}
.modes button[aria-pressed=true]{color:var(--sea);background:var(--lagoon);font-weight:670}
.modes button:hover{background:#edf3f6}
.filters label{position:relative;display:flex;align-items:center}
.filters .el-icon{position:absolute;left:9px;color:#607d92}
.filters .bare-input{font-size:13px;padding-inline:7px;max-width:127px}
.filters input.bare-input{width:99px;padding-left:29px}
.table-wrap{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:14px;color:#364d60;text-align:left;white-space:nowrap}
td,th{padding:13px 12px;border-bottom:1px solid #e8eef2}
th:first-child{padding-left:22px}
thead th{font-weight:600;color:#4d6478;background:#f4f7fa;font-size:13px}
tbody th a{color:var(--ocean);font-weight:630}
tbody th a:hover{text-decoration:underline}
tbody tr:hover{background:#f7fafa}
.grade{display:inline-flex;padding:3px 7px;background:#eff3f6;color:#4b6677;border-radius:5px;font-size:12px;font-weight:590}
.grade[data-grade=outside]{background:none;color:#6a7a86}
.grade[data-grade=controlled]{background:#e5f5ef;color:#096958}
.grade[data-grade=uncontrolled],.grade[data-grade=missing],.grade[data-grade=waiting]{background:#fff1dd;color:#86440a}
.flag{color:#a74720;font-weight:600}
.explain{padding:16px 22px}
.individual-nav{margin:-2px 0 14px;font-size:13px;color:var(--muted)}
@media(max-width:1180px){td,th{padding-inline:9px}table{font-size:13px}.controls{padding-inline:15px}.population .tools{gap:12px}}
@media(max-width:850px){.summary-panel{grid-template-columns:1fr}.population{border:0;border-bottom:1px solid var(--line)}.jobs,.population{padding:19px}.filters .tools{gap:6px;width:100%}.filters .tools select{max-width:100%;min-width:0;flex:1}
  table,tbody{display:block;white-space:normal}thead{display:none}tbody{padding:0 15px}
  tr{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line);gap:8px 12px;align-items:center;padding:14px 0}
  td,th,th:first-child{padding:0;border:0}td{font-size:14px}th a{font-size:16px}
  td::before{display:block;content:attr(data-label);font-size:12px;color:var(--muted);margin-bottom:3px}
  td:last-child{grid-area:1/2;text-align:right}td:last-child::before{display:none}
  .filters .tools label{flex-basis:100%}.filters input.bare-input{width:100%;max-width:100%}
  .explain{border-top:1px solid var(--line);padding:14px}.cap h2 small{font-size:12px}
}
@media(max-width:450px){.individual-nav{gap:12px}.individual-nav label{width:100%;justify-content:space-between}.jobs,.population{padding:16px}.legend{font-size:12px}.cap span{font-size:12px}.legend i+i{margin-left:4px}.jobs button{gap:6px}.filters{gap:8px}}
@media screen and (min-width:1025px){
  .population,.jobs{padding-block:clamp(25px,2.15vw,36px)}
  .population{background:radial-gradient(ellipse at 0% 80%,#f6f4fc,transparent 78%)}
  .population .focus-stat{font-weight:550;font-size:17px;margin:14px 0 11px}
  .focus-stat b{color:#24242a;font-size:46px}
  .legend i{background:#877cce;border-radius:50%}
  .legend i+i{background:#f08d85}
  .jobs button{border-radius:11px;padding:10px 8px;gap:16px}
  .jobs button:hover,.jobs button[aria-pressed=true]{background:#f5f3fa;color:#514795}
  .meter{height:10px;border-radius:10px;background:#f0eff4}
  .meter i:first-child{background:linear-gradient(90deg,#bcb5e7,#8076c4)}
  .meter i+i{background:#f29990}
  .controls{padding:25px 27px 18px}
  .modes button{color:#626370;border-radius:24px;padding:9px 14px;font-size:14px}
  .modes button[aria-pressed=true]{color:#443d82;background:#f0eef9;font-weight:620}
  .modes button:hover{background:#f6f5f9}
  .filters .bare-input,.individual-nav .bare-input{background:#f6f6f8;border:1px solid #ededf2;border-radius:12px;color:#383842;min-height:40px}
  table{color:#35353d}
  td,th{padding-block:16px;border-color:#efeff3}
  th:first-child{padding-left:27px}
  thead th{position:sticky;top:0;z-index:1;background:#f8f8fa;color:#696975;font-weight:550}
  .table-wrap{max-height:68vh;scroll-padding-top:62px}
  tbody tr:hover,tbody tr:focus-within{background:#fbfaff}
  .grade{border-radius:18px;padding-inline:10px}
  .grade[data-grade=outside]{color:#73737d}
}
</style>
