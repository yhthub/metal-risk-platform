<script setup lang="ts">
import { ArrowLeft, ArrowRight, Check, Plus, Refresh, Search, Tickets, Document, Clock, Warning, DataAnalysis } from '@element-plus/icons-vue'
import { actionName, beijingDay, findTasks, stateName, taskCounts, type CareUpdate, type TaskState } from '~/utils/careWorkflow'

definePageMeta({ middleware:'clinical' })
const route=useRoute()
const router=useRouter()
const archive=useCareBoard()
const {load,reset,update,cloud}=archive
const {draft,tracking,matches,writable,recordAction}=useClinicalDraft()
const linked=computed(()=>route.query.source==='analysis')
const board=computed(()=>linked.value?tracking.value?.board:archive.board.value)
const busy=computed(()=>!linked.value&&archive.busy.value)
const stale=computed(()=>linked.value?!writable.value:archive.stale.value)
const localError=ref('')
const error=computed(()=>linked.value?localError.value:archive.error.value)
const notice=ref('')
const tasks=computed(()=>board.value?.tasks||[])
const counts=computed(()=>taskCounts(tasks.value))
const search=ref('')
const filter=ref<TaskState|'all'>('all')
const priorityOnly=ref(false)
const view=ref<'tasks'|'quality'|'sheet'|'history'>('tasks')
const listed=computed(()=>findTasks(tasks.value,search.value,filter.value,priorityOnly.value))
const selectedId=ref('')
const invalidSource=computed(()=>route.query.source!==undefined&&!linked.value)
const invalidTask=computed(()=>invalidSource.value||(route.query.task!==undefined&&
  (linked.value||!tasks.value.some(t=>t.id===route.query.task))))
const selected=computed(()=>{
  if(invalidTask.value)return
  const id=linked.value?selectedId.value:route.query.task
  return id ? listed.value.find(t=>t.id===id):listed.value[0]
})
const panel=ref<HTMLElement>()
const tabs=ref<HTMLElement>()
const tabContent=ref<HTMLElement>()
const filtered=computed(()=>!!search.value||priorityOnly.value||filter.value!=='all')
const list=ref<HTMLElement>()
const resetPanel=ref<HTMLDialogElement>()
const cancelReset=ref<HTMLButtonElement>()
const snapshot=ref(0)
const narrow=ref(false)
const showDetail=ref(false)
const frame=ref()
const viewTabs=[
  {key:'tasks',name:'任务处理',icon:Tickets}, {key:'quality',name:'随访质控',icon:DataAnalysis}, {key:'sheet',name:'交接清单',icon:Document}, {key:'history',name:'操作记录',icon:Clock}
] as const
const tabIndex=computed(()=>viewTabs.findIndex(t=>t.key===view.value))
function activateTab(index:number,focus=false){
  const next=(index+viewTabs.length)%viewTabs.length
  view.value=viewTabs[next]!.key
  showDetail.value=false
  notice.value=''
  if(focus)tabs.value?.querySelectorAll('button')[next]?.focus()
}
watch(view,(_,prev)=>{
  const el=tabContent.value
  if(!el||!el.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const direction=tabIndex.value>viewTabs.findIndex(t=>t.key===prev)?1:-1
  el.animate([{opacity:.5,transform:'translateX('+direction*8+'px)'},{opacity:1,transform:'none'}],
    {duration:240,easing:'cubic-bezier(.2,.72,.2,1)'})
},{flush:'post'})
const outdatedExport=ref(false)
watch([view,linked],()=>{outdatedExport.value=false})
async function canExport() {
  if(linked.value)return !!tracking.value
  if(busy.value||stale.value||!board.value)return false
  const active=epoch, tab=view.value
  const snapshot=JSON.stringify(board.value)
  outdatedExport.value=false
  if(!await load()||!live||active!==epoch||view.value!==tab||linked.value)return false
  await nextTick()
  if(snapshot===JSON.stringify(board.value))return true
  outdatedExport.value=true
  return false
}
function stepFocus(ev:KeyboardEvent,step:number){
  const rows=Array.from(list.value?.querySelectorAll<HTMLButtonElement>('button.row')??[])
  const index=rows.indexOf(ev.currentTarget as HTMLButtonElement)
  if(index!==-1)rows[Math.max(0,Math.min(rows.length-1,index+step))]?.focus()
}
function stepFromSearch(ev:KeyboardEvent) {
  if(ev.isComposing||busy.value)return
  ev.preventDefault()
  if(ev.key==='ArrowDown'){
    list.value?.querySelector<HTMLButtonElement>('button.row')?.focus()
    return
  }
  const first=listed.value[0]
  if(first){
    select(first.id)
    nextTick(()=>panel.value?.focus({preventScroll:true}))
  }
}
function clearFilters() {
  search.value='';filter.value='all';priorityOnly.value=false
}
function back() {
  showDetail.value=false
  nextTick(()=>list.value?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus())
}
function select(id:string, all=false) {
  if (all) clearFilters()
  if(!linked.value&&id!==route.query.task)void router.replace({path:'/workbench',query:{task:id}})
  selectedId.value=id
  view.value='tasks'
  showDetail.value=true
  notice.value=''
  nextTick(()=>{
    if(!panel.value)return
    const rect=panel.value.getBoundingClientRect()
    if(narrow.value||rect.top<0||rect.top>window.innerHeight*.64){
      panel.value.focus({preventScroll:true})
      panel.value.scrollIntoView({block:'start'})
    }
  })
}
let epoch=0
watch(()=>route.fullPath,()=>{epoch++},{flush:'sync'})
async function act(cmd:CareUpdate) {
  const expected=epoch
  const row=selected.value
  if(!row||busy.value||stale.value)return
  let ok=false
  if(linked.value){
    localError.value=''
    try {
      recordAction(row,cmd)
      notice.value=row.id+' 已'+actionName[cmd.action]+'，当前状态为“'+stateName[board.value!.tasks.find(t=>t.id===row.id)!.state]+'”。'
      ok=true
    }catch(e){localError.value=e instanceof Error?e.message:'请核对当前登记结果。'}
  }else{
    ok=await update(row,cmd)
    if(!live||route.path!=='/workbench'||expected!==epoch||linked.value)return
    notice.value=archive.notice.value
  }
  if(ok) {
    if(!listed.value.some(t=>t.id===row.id))clearFilters()
    if(!linked.value&&route.query.task!==row.id)void router.replace({path:'/workbench',query:{task:row.id}})
    selectedId.value=row.id
    await nextTick()
    panel.value?.focus({preventScroll:true})
    if(cmd.action==='claim')panel.value?.querySelector('form')?.scrollIntoView({block:'nearest'})
    else if(panel.value && panel.value.getBoundingClientRect().top<0)panel.value.scrollIntoView({block:'start'})
  }
}
function nextTask(){
  clearFilters()
  const next=tasks.value.find(t=>t.state!=='done')
  if(next)select(next.id)
  else {view.value='sheet';frame.value?.top()}
}
function askReset(){
  if(!board.value)return
  snapshot.value=board.value.revision
  resetPanel.value?.showModal()
  cancelReset.value?.focus()
}
async function startOver(){
  resetPanel.value?.close()
  const expected=epoch
  if (await reset(snapshot.value)&&live&&route.path==='/workbench'&&expected===epoch){
    notice.value=archive.notice.value
    clearFilters();selectedId.value='';view.value='tasks';showDetail.value=false
    await router.replace('/workbench')
    frame.value?.top()
  }
}
function resize(){narrow.value=window.matchMedia('(max-width: 900px)').matches}
async function openLink(){
  if(route.path!=='/workbench'||linked.value)return
  const id=route.query.task
  if(typeof id==='string' && tasks.value.some(t=>t.id===id)) {
    if(id!==selectedId.value||!showDetail.value)select(id,true)
  }else if(id!==undefined){
    selectedId.value='';showDetail.value=false;notice.value=''
  }
}
watch(()=>route.query.task,id=>{
  if(route.path!=='/workbench'||!board.value)return
  if(id===undefined)clearView()
  else openLink()
})
function clearView(){
  clearFilters();selectedId.value='';view.value='tasks';showDetail.value=false;notice.value='';localError.value=''
  nextTick(()=>frame.value?.top())
}
watch([linked,()=>tracking.value?.code],()=>{if(route.path==='/workbench')clearView()})
watch(linked,async isCurrent=>{
  if(route.path==='/workbench'&&live&&!isCurrent){await load();await openLink()}
})
let live=false
const refreshing=ref(false)
const refreshed=ref(false)
let clearFeedback:ReturnType<typeof setTimeout>|undefined
function clearRefresh(){
  clearTimeout(clearFeedback)
  refreshed.value=false
}
async function refresh(){
  if(busy.value)return
  notice.value=''
  clearRefresh()
  refreshing.value=true
  try{
    if(await load()&&live&&!linked.value){
      await openLink()
      refreshed.value=true
      clearFeedback=setTimeout(clearRefresh,1800)
    }
  }finally{refreshing.value=false}
}
async function activate(){
  if(live)return
  live=true
  resize()
  window.addEventListener('resize',resize)
  if(linked.value){clearView();return}
  await load()
  if(live)await openLink()
}
function leave(){epoch++;live=false;clearRefresh();window.removeEventListener('resize',resize);resetPanel.value?.close()}
onMounted(activate);onActivated(activate);onDeactivated(leave);onUnmounted(leave)
</script>

<template>
  <CareFrame ref="frame" class="follow-desk" title="随访工作台">
    <template #header v-if="!linked">
      <button v-if="!cloud" class="text-link sync" type="button" :disabled="busy" :aria-busy="refreshing" @click="refresh">
        <el-icon v-if="refreshed" class="success"><Check/></el-icon><el-icon v-else :class="{turning:refreshing}"><Refresh/></el-icon>
        <span aria-live="polite">{{refreshing?'刷新中':refreshed?'已刷新':'刷新'}}</span>
      </button>
      <button class="restart" type="button" :disabled="busy||stale||!board" @click="askReset">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">
          <path d="M3.3 4v5.5h5.5M3.8 9.1a8.5 8.5 0 1 1 .2 6.3M12 7.8v4.6l2.8 1.5"/>
        </svg>
        重置演练
      </button>
    </template>
    <div class="care-title no-print">
      <div>
        <h1>随访工作台</h1>
        <p>{{linked?'按本次建议书逐项登记处置结果及复核意见':'铅镉复合暴露人群的复评与随访安排'}}<span v-if="cloud"> · 刷新或离开本站前请导出交接清单</span></p>
      </div>
      <div class="tools">
        <NuxtLink class="ui-btn" to="/reports"><el-icon><Document/></el-icon>报告中心</NuxtLink>
        <NuxtLink class="ui-btn primary" to="/datainput"><el-icon><Plus/></el-icon>新建分析</NuxtLink>
      </div>
    </div>
    <nav v-if="tracking||linked" aria-label="任务来源" class="source-choice no-print">
      <NuxtLink to="/workbench" :aria-current="!linked?'page':undefined">G01 专项演练</NuxtLink>
      <NuxtLink to="/workbench?source=analysis" :aria-current="linked?'page':undefined">本次分析任务</NuxtLink>
    </nav>
    <section v-if="linked&&tracking" class="cohort current no-print" aria-label="本次分析交接">
      <div class="scope">
        <div>{{matches?draft?.subject:'此前的交接清单'}} <span class="cohort-id">{{tracking.code}}</span></div>
        <p>{{matches?draft?.origin+'　'+draft?.sourceDate:'原分析或补充资料已变更'}}</p>
      </div>
      <div class="metrics"><span>待处理 <strong>{{counts.open+counts.active}}</strong></span><span>待复核 <strong>{{counts.review}}</strong></span><span>待追踪 <strong>{{counts.followup}}</strong></span></div>
      <NuxtLink to="/plan" class="target">核对方案 <el-icon><ArrowRight/></el-icon></NuxtLink>
    </section>
    <FollowOverview v-else-if="!linked"/>
    <p class="warn-note" v-if="linked&&tracking&&!writable">资料已经变更或尚未确认。此清单仅供回看和导出，请返回方案推荐重新核对。</p>
    <p class="empty-line surface" v-if="linked&&!tracking">当前标签页没有分析任务。<NuxtLink to="/plan" class="text-link">前往方案推荐</NuxtLink></p>
    <div v-if="board" class="view-bar no-print">
    <nav ref="tabs" class="tabs no-print" aria-label="工作视图" :style="{'--active-tab':tabIndex}">
      <button v-for="(tab,i) in viewTabs" :key="tab.key" type="button" :aria-pressed="view===tab.key"
        @click="activateTab(i)" @keydown.left.prevent="activateTab(i-1,true)" @keydown.right.prevent="activateTab(i+1,true)"
        @keydown.home.prevent="activateTab(0,true)" @keydown.end.prevent="activateTab(viewTabs.length-1,true)">
        <el-icon><component :is="tab.icon"/></el-icon>{{tab.name}}
      </button>
      <span aria-hidden="true" class="tab-line"/>
    </nav>
    <div class="completion">
      <div v-if="tasks.length<=10" class="shortcuts" role="group" aria-label="快速定位任务">
        <button v-for="task in tasks" :key="task.id" type="button" :data-state="task.state"
          :aria-label="'打开'+task.id+' '+task.title+'，'+stateName[task.state]" :disabled="busy"
          :class="{chosen:view==='tasks'&&selected?.id===task.id}"
          @click="select(task.id,true)">
          <span aria-hidden="true">{{task.id}}　{{task.title}} · {{stateName[task.state]}}</span>
        </button>
      </div>
      <span>已完成 <b>{{counts.done}}</b> / {{tasks.length}} 项</span>
    </div>
    </div>
    <div v-if="board&&invalidTask" class="warn-note" role="alert">任务编号或来源无效，请重新选择。<NuxtLink class="text-link" to="/workbench">返回任务列表</NuxtLink></div>
    <div v-if="outdatedExport&&!error" class="warn-note no-print" role="alert">清单已更新，已暂停本次输出。请核对最新内容后重新操作。</div>
    <div v-if="error" role="alert" class="warn-note"><span>{{error}}</span><button v-if="!linked&&!cloud" type="button" class="text-link" @click="refresh">刷新核对</button></div>
    <div v-if="!linked && !board && !error" class="surface empty-line" aria-live="polite">正在读取本轮任务…</div>
    <div v-if="board&&!invalidSource" ref="tabContent">
      <div v-if="view==='tasks'" :key="linked?tracking?.code:'G01'" class="desk" :class="{'focus-detail':showDetail}">
        <section ref="list" class="surface queue">
          <div class="queue-head">
            <div><h2>随访任务 <span :key="listed.length">{{listed.length}}</span></h2>
              <span class="v-hidden" role="status">共 {{listed.length}} 项任务</span>
              <button type="button" class="priority" :aria-pressed="priorityOnly" @click="priorityOnly=!priorityOnly">
                <el-icon v-if="priorityOnly"><Check/></el-icon><i v-else/>优先处理 {{counts.priority}}</button>
            </div>
            <div class="filters">
              <label class="finder"><el-icon><Search/></el-icon><input type="search" class="bare-input" v-model="search" placeholder="搜索编号、任务或岗位" aria-label="搜索编号、任务或岗位" maxlength="50"
                @keydown.esc="search=''" @keydown.enter="stepFromSearch" @keydown.down="stepFromSearch"/></label>
              <select class="bare-input" v-model="filter" aria-label="任务状态">
                <option value="all">全部状态</option><option v-for="(text,key) in stateName" :key="key" :value="key">{{text}} ({{counts[key]}})</option>
              </select>
            </div>
          </div>
          <p v-if="!listed.length" class="empty-line">没有符合条件的任务。<button class="text-link" type="button" @click="clearFilters">清除筛选</button></p>
          <TransitionGroup name="rank">
          <button v-for="t in listed" :key="t.id" type="button" class="row" :aria-pressed="selected?.id===t.id" :disabled="busy" @click="select(t.id)"
            @keydown.up.prevent="stepFocus($event,-1)" @keydown.down.prevent="stepFocus($event,1)">
            <span class="code" :class="{site:t.id==='G01'}">{{t.id}}</span>
            <span class="summary"><b>{{t.title}}</b><small>{{ t.state==='review'?'复核岗':t.role }} · {{t.due}}</small></span>
            <span class="status-label" :data-state="t.state">{{stateName[t.state]}}</span>
            <el-icon><ArrowRight/></el-icon>
          </button>
          </TransitionGroup>
          <button v-if="filtered&&listed.length" class="clear-choice text-link" type="button" @click="clearFilters">清除筛选</button>
        </section>
        <section ref="panel" class="surface task-panel" tabindex="-1" aria-label="任务详情">
          <button type="button" class="back text-link" @click="back"><el-icon><ArrowLeft/></el-icon>返回任务列表</button>
          <div v-if="notice&&!error" :key="notice" class="ok-note" role="status"><el-icon><Check/></el-icon>{{notice}}</div>
          <span class="v-hidden" role="status">{{selected?selected.id+' '+selected.title:''}}</span>
          <CareAction v-if="selected" :key="selected.id+'-'+selected.version" :task="selected" :outdated="linked&&!matches" :today="linked?beijingDay(new Date()):board.today" :locked="busy||stale" @act="act" @next="nextTask"/>
          <p v-else class="empty-line">请从任务列表选择一项，核对随访依据和处置要求。</p>
        </section>
      </div>
      <CareQuality v-else-if="view==='quality'" :tasks="tasks" :label="linked?(tracking?.code||'本次分析')+(matches?'':'（非当前交接）'):'G01 · 专项演练'" :today="linked?beijingDay(new Date()):board.today"
        :locked="!linked&&(busy||stale)" :can-export="canExport" @select="select($event,true)"/>
      <CareHandover v-else :can-export="canExport" :outdated="linked&&!matches" :locked="!linked&&(busy||stale)" :code="linked?tracking?.code:undefined" :history="view==='history'" :today="board.today" :tasks="tasks" @select="select($event,true)"/>
      <p v-if="linked" class="privacy no-print">当前为建议书的交接演练，仅保留在本标签页内存中。刷新或关闭前请导出交接清单。复核操作不产生医学签署。</p>
      <p v-else-if="cloud" class="privacy no-print">本次演练使用合成档案，与新建分析相互独立。操作记录仅在当前标签页内保留，刷新、关闭或切换版本后将清空。任务顺序仅供工作安排，不作临床分诊。</p>
      <p v-else class="privacy no-print">岗位操作为本地演练，同一浏览器会话可继续处理 12 小时。优先顺序用于工作安排，不作临床分诊。新建分析与此名单相互独立。</p>
    </div>
    <dialog ref="resetPanel" aria-labelledby="reset-title" @cancel="resetPanel?.close()">
      <h2 id="reset-title"><el-icon><Warning/></el-icon>重新开始随访演练？</h2>
      <p v-if="cloud">将清空当前标签页的专项演练记录，恢复初始任务。其他标签页和本次分析结果不受影响。请先导出需要保留的交接清单。</p>
      <p v-else>当前清单和操作记录将切换至新一轮，其他标签页也会受影响。需要保留处置结果时，请先导出交接清单。专项档案和分析结果不变。</p>
      <div class="tools"><button ref="cancelReset" class="ui-btn" type="button" @click="resetPanel?.close()">取消</button><button class="ui-btn primary" type="button" @click="startOver">确认重置</button></div>
    </dialog>
  </CareFrame>
</template>

<style scoped>
.source-choice{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
.source-choice a{color:var(--muted);padding:7px 14px;font-size:14px;font-weight:610;border-radius:7px}
.source-choice [aria-current]{color:#08645c;background:#dbeeea}
.current .scope p{color:#d6eff1;font-size:13px;margin:8px 0 0}
.current .scope>div{flex-wrap:wrap;overflow-wrap:anywhere}
.current .metrics{display:flex;gap:22px;font-size:14px;color:#d3e5ee}
.current strong{font-size:22px;margin-left:5px;color:white}
@media(max-width:1150px){.cohort.current{display:flex;flex-wrap:wrap}.current .metrics{gap:13px}}
@media(max-width:640px){.current .scope{display:block}.current .scope>div{justify-content:start}.current .metrics{gap:18px}.current strong{font-size:19px}.source-choice a{font-size:13px;padding:7px 10px}}
.restart{font-size:13px;color:#526b80;font-weight:500}
.restart:hover{color:var(--sea)}
.cohort{display:flex;align-items:center;justify-content:space-between;padding:21px clamp(20px,2.3vw,38px);color:#fff;gap:22px;border-radius:14px;background:linear-gradient(105deg,#13334e,#144659 60%,#0d5556)}
.scope>div,.scope a,.paired,.paired b,.key,.target,.tabs,.tabs button,.queue-head>div,.priority,.finder,.row,dialog h2{display:flex;align-items:center}
.scope>div{font-size:19px;font-weight:650;gap:11px}
.cohort-id{font-size:14px;font-weight:650;letter-spacing:.02em;border:1px solid #ffffff4d;padding:1px 7px;border-radius:5px}
.scope a{margin-top:7px;font-size:13px;color:#d2e8f1;gap:6px}
.scope a:hover{text-decoration:underline}
.target{font-size:14px;font-weight:560;color:white;border-radius:8px;padding:9px 14px;border:1px solid #ffffff65;gap:10px;white-space:nowrap}
.target:hover{background:#ffffff18}
.tabs{gap:30px;border-bottom:1px solid #d5e0e7;margin:16px 0 18px}
.tabs button{position:relative;gap:7px;color:#4f677b;padding:13px 1px;font-weight:610;font-size:15px}
.tabs button .el-icon{font-size:17px}
.tabs button[aria-pressed=true],.tabs button:hover{color:var(--sea)}
.tabs button[aria-pressed=true]::after{content:'';position:absolute;inset:auto 0 -1px;height:3px;background:var(--sea);border-radius:4px 4px 0 0}
.completion{margin-left:auto;color:var(--muted);font-size:13px}
.desk{display:grid;grid-template-columns:minmax(370px,.94fr) minmax(0,1.16fr);gap:20px;align-items:start}
.queue{overflow:hidden}
.queue-head{padding:19px 21px 17px}
.queue-head>div{justify-content:space-between;gap:10px}
.queue-head h2 span{font-size:14px;color:var(--muted);margin-left:4px}
.priority{gap:6px;font-size:12px;font-weight:600;color:#884817;border-radius:6px;padding:5px 9px;border:1px solid transparent;background:#fff3df}
.priority i{width:6px;height:6px;border-radius:50%;background:#c67421}
.priority[aria-pressed=true],.priority:hover{border-color:#d1964e}
.filters{margin-top:15px}
.finder{position:relative;min-width:0;flex:1}
.finder .el-icon{position:absolute;left:11px;color:#657b8c;font-size:17px}
.finder input{padding-left:35px;width:100%;min-width:0}
.row{width:100%;border-top:1px solid #e6edf1;text-align:left;padding:13px 21px;gap:14px;position:relative}
.row:hover{background:#f4f8fa}
.row[aria-pressed=true]{background:#eaf6f4}
.row[aria-pressed=true]::before{content:"";position:absolute;inset:0 auto 0 0;width:4px;background:var(--sea)}
.row[aria-pressed=true] .code,.row[aria-pressed=true] .el-icon{color:var(--sea)}
.row:focus-visible{outline-offset:-3px}
.code{font-size:14px;color:#395671;font-weight:650;width:49px}
.summary{flex:1;line-height:1.5;min-width:0}
.summary b{font-weight:620;font-size:15px}
.summary small{display:block;font-size:12px;color:#587083;margin-top:3px}
.row .el-icon{color:#7690a2}
.task-panel{scroll-margin-top:12px}
.task-panel:focus{outline:none}
.task-panel .ok-note{margin:14px 16px -4px}
.back{display:none}
.privacy{color:var(--muted);font-size:12px;line-height:1.8;margin-top:18px}
dialog{margin:auto;border:0;border-radius:14px;color:var(--ink);padding:25px;width:min(435px,92vw);box-shadow:0 22px 80px #17364d25}
dialog::backdrop{background:#10283f66}
dialog h2{gap:8px}
dialog p{font-size:14px;line-height:1.85;color:#456076;margin:13px 0 23px}
dialog .tools{justify-content:flex-end}
@media (max-width:1300px){.dots{display:none}.row{gap:9px;padding-inline:15px}.queue-head{padding-inline:15px}.cohort{gap:15px}.distribution{min-width:200px}.key{gap:9px}}
@media (min-width:1025px) and (max-width:1150px){.cohort{flex-wrap:wrap}.target{border:0;padding:0;font-size:13px}.desk{grid-template-columns:1fr 1.13fr;gap:14px}.row .el-icon{display:none}.filters input{font-size:13px}}
@media (max-width:900px){
 .desk{display:block}.task-panel{display:none}.focus-detail .queue{display:none}.focus-detail .task-panel{display:block}
 .task-panel .back{display:inline-flex;margin:14px 17px 0;min-height:32px}
 .cohort{display:grid;grid-template-columns:1fr 1fr;gap:17px}.distribution{padding:0;border:none;min-width:0}.paired{justify-content:space-between}
 .dots{display:block}.target{justify-self:end}.key{justify-content:start;gap:15px}
}
@media (max-width:640px){
 .cohort{padding:16px;grid-template-columns:1fr 1fr;gap:15px 12px}.dots{display:none}
 .scope{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.scope a{font-size:12px;margin:0}.scope>div{font-size:16px;gap:6px}
 .paired{border:none;padding:0}.distribution{font-size:12px}.paired b{font-size:22px;gap:6px}
 .key{justify-content:space-between;gap:3px;font-size:11px}.key span::before{display:none}
 .target{grid-column:1/-1;border:none;padding:8px 0 0;border-top:1px solid #ffffff30;border-radius:0;width:100%;justify-content:space-between;font-size:13px}
 .completion,.row .el-icon{display:none}.tabs{gap:0;justify-content:space-between;margin:9px 0 14px}.tabs button{font-size:14px;gap:5px}
 .queue-head{padding:14px 12px}.filters{margin-top:12px}.row{gap:6px;padding:13px 12px}.finder input{padding-left:30px}
 .filters .bare-input{font-size:14px}.filters select{padding-inline:6px}.queue-head>div{gap:7px}
}
@media (max-width:750px){.completion{display:none}.tabs{justify-content:space-between;gap:0}}
@media (max-width:410px){.tabs button .el-icon{display:none}}
@media (max-width:370px){.cohort{gap:12px;padding:13px}.tabs button .el-icon{display:none}.filters{flex-wrap:wrap}.finder{flex-basis:100%}.filters select{width:100%}.row .status-label{padding-inline:4px}.code{font-size:13px;width:44px}.summary b{font-size:14px}.summary small{font-size:11px}}
@media print{.privacy,.tabs,.cohort,.task-panel .back,dialog{display:none!important}}

@media screen{
  .tabs{margin:19px 0 17px;border-bottom:1px solid #dfe4ed;gap:28px}
  .tabs button{color:#646e80;gap:7px;font-size:14px;font-weight:550}
  .tabs button[aria-pressed=true],.tabs button:hover{color:var(--blue)}
  .tabs button[aria-pressed=true]::after{background:var(--blue);height:2.5px}
  .desk{grid-template-columns:minmax(360px,.86fr) minmax(0,1.14fr);gap:18px}
  .queue .queue-head{padding:21px 22px 15px}
  .queue-head h2{font-size:18px}
  .queue-head h2 span{font:600 13px/1.5 "Segoe UI",sans-serif;color:#5b6374;background:#eef1f6;display:inline-grid;place-items:center;width:23px;height:23px;border-radius:50%;vertical-align:2px}
  .priority{background:#fff4e6;color:#a7550e;border-radius:40px;padding:4px 10px;font-weight:500}
  .priority i{background:#ee8e36}
  .filters{margin-top:16px}
  .filters .bare-input{background:#f5f6fa;min-height:40px;border:1px solid transparent;border-radius:11px;font-size:13px;color:#3a4456}
  .filters .bare-input:focus{border-color:#508aff;background:white}
  .filters .bare-input::placeholder{color:#747f92}
  .queue{padding-bottom:9px}
  .queue .row{width:calc(100% - 20px);margin:1px 10px;gap:15px;padding:14px 12px;border-radius:12px;border:0;background:white;color:#242c3c;transition:background .18s}
  .queue .row:hover{background:#f6f7fb}
  .queue .row[aria-pressed=true]{background:#edf3ff}
  .queue .row[aria-pressed=true]::before{display:none}
  .queue .row .code{font:600 13px/1.3 "Segoe UI",sans-serif;min-width:57px;width:auto;white-space:nowrap;text-align:center;color:#485473;background:#f0f3f9;padding:9px 7px;border-radius:10px}
  .queue .row .code.site{color:#137764;background:#e1f6f0}
  .queue .row[aria-pressed=true] .code{color:white;background:var(--blue);box-shadow:0 4px 9px -4px #356ff38a}
  .summary b{letter-spacing:-.01em;color:#202636}
  .row[aria-pressed=true] .summary b{color:#164ab8}
  .summary small{font-size:12px;font-weight:420;line-height:1.6;color:#667085}
  .row[aria-pressed=true] .el-icon{color:var(--blue)}
  .row .el-icon{color:#acb4c4}
  .row .status-label{font-weight:450;font-size:12px;background:transparent;padding:0}
  .row .status-label::before{content:'';height:6px;width:6px;border-radius:50%;background:currentColor;opacity:.7}
  .row .status-label[data-state=open]::before{background:#aab5c6}
  .restart{color:#626d81;font-size:13px}
  .source-choice a[aria-current]{background:#e2ebfd;color:#1e54c4}
}
@media(max-width:1250px){.queue .row{gap:11px;padding-inline:10px}.queue .row .el-icon{display:none}.queue .queue-head{padding-inline:17px}}
@media(max-width:760px){.tabs{gap:0;justify-content:space-between;margin:10px 0 14px}.tabs button{gap:4px;font-size:13px}.tabs button .el-icon{font-size:15px}}
@media(max-width:520px){.queue .row{gap:10px;padding:12px 9px}.queue .row .code{min-width:51px;font-size:12px;padding:8px 5px}.summary small{font-size:11.5px}.filters{gap:8px}.tabs button .el-icon{display:none}.row .status-label{font-size:11.5px}.filters select{max-width:110px}.queue .queue-head{padding:16px 16px 12px}}
@media(max-width:360px){.row .status-label::before{display:none}.filters select{max-width:none}}
@media screen and (min-width:1025px){
  .desk{gap:20px;grid-template-columns:minmax(355px,.78fr) minmax(0,1.22fr)}
  .tabs{margin:clamp(16px,2.2vh,26px) 0 20px;gap:32px;border-color:#e4e4e9}
  .tabs button{padding-block:14px;font-size:15px;font-weight:490;color:#666774}
  .tabs button[aria-pressed=true]{color:var(--blue);font-weight:620}
  .tabs button[aria-pressed=true]::after{height:2px;background:#302f39}
  .queue .queue-head{padding:24px 24px 15px}
  .priority{background:#fff4eb;color:#9a5121;padding:5px 11px}
  .summary b{font-size:15px;color:#2b2b34;font-weight:580}
  .summary small{font-size:13px;color:#70727e}
  .queue .row{padding:14px 15px;margin:2px 12px;width:calc(100% - 24px);border-radius:15px;gap:14px}
  .queue .row[aria-pressed=true]{background:#edf5ff}
  .queue .row .code{font-size:13.5px;font-weight:550;background:#f6f6f9;color:#555764;padding:9px 7px}
  .queue .row[aria-pressed=true] .code{background:#215fc8;box-shadow:0 4px 12px -5px #266de578}
  .queue .row[aria-pressed=true] .summary b{color:#143e7b}
  .queue .row .status-label{font-size:12px;background:transparent}
  .filters .bare-input{font-size:14px;background:#f6f6f8}
}
@media screen and (min-width:1025px) and (max-width:1320px){
  .queue .row{gap:9px;padding-inline:9px}
  .summary small{font-size:12px}
  .queue .queue-head{padding-inline:18px}
  .tabs{gap:23px}
}
.sync .success{color:var(--sea)}
.tab-line{display:none}
.queue .clear-choice{margin:10px 24px}
.queue .priority[aria-pressed=true]{background:#ffeddc;color:#7b4216}
.task-panel .ok-note{justify-content:flex-start;border-radius:13px}
.finder:focus-within .el-icon{color:var(--blue)}
@media screen and (min-width:1025px){
  .tabs{position:relative;--tab-gap:32px;gap:var(--tab-gap);font-size:15px;--tab-width:calc(4em + 26px)}
  .tabs button{width:var(--tab-width);white-space:nowrap;justify-content:center}
  .tabs button[aria-pressed=true]::after{display:none}
  .tabs .tab-line{display:block;width:var(--tab-width);height:2px;border-radius:2px 2px 0 0;position:absolute;left:0;bottom:-1px;background:var(--blue);transform:translateX(calc(var(--active-tab) * (100% + var(--tab-gap))))}
  .view-bar{display:flex;align-items:center;gap:20px;margin:clamp(16px,2.2vh,26px) 0 18px;border-bottom:1px solid #e0e6f0}
  .view-bar .tabs{border:0;margin:0}
  .completion{display:flex;align-items:center;gap:13px;color:#57667d;font-variant-numeric:tabular-nums;white-space:nowrap}
  .completion b{font-weight:600;color:var(--ink)}
  .shortcuts{display:flex;position:relative}
  .shortcuts button{width:21px;height:37px;display:grid;place-items:center;border-radius:6px}
  .shortcuts button::before{content:"";width:16px;height:6px;border-radius:4px;background:#ced8e9}
  .shortcuts button[data-state=active]::before{background:#266ded}
  .shortcuts button[data-state=review]::before{background:#7871c9}
  .shortcuts button[data-state=followup]::before{background:#da9038}
  .shortcuts button[data-state=done]::before{background:#189788}
  .shortcuts button.chosen::before{height:12px;box-shadow:0 0 0 2px #fff,0 0 0 3px #739bd8}
  .shortcuts button span{position:absolute;bottom:100%;right:0;transform:translateY(4px);background:#122540;color:white;padding:8px 14px;border-radius:10px;opacity:0;visibility:hidden;pointer-events:none;box-shadow:0 6px 22px #09214716}
  .shortcuts button:is(:hover,:focus-visible)::before{transform:scaleY(1.5);background:#2475dd}
  .shortcuts button:is(:hover,:focus-visible) span{visibility:visible;opacity:1;transform:translateY(0)}
  .follow-desk{--blue:#1759bc;--ocean:#1353aa;--muted:#586780;--cloud:#f5f8fc}
  .follow-desk :deep(.main-content){background:linear-gradient(180deg,#eff6ff 0,#f6f8fc 450px)}
  .follow-desk :deep(.care-body .surface){border-color:#e0e8f4;box-shadow:0 6px 22px -15px #28549222}
  .follow-desk :deep(.action-detail .line h2 span){color:var(--blue)}
  .follow-desk :deep(.clinic-menu a.selected){background:#eaf3ff;color:#194f9d}
  .follow-desk :deep(.clinic-menu a.selected svg){color:#266ad5}
  .follow-desk :deep(.care-body .ui-btn.primary){background:#185eca;border-color:#185eca}
  .follow-desk :deep(.care-body .ui-btn.primary:hover:not(:disabled)){background:#124da8;border-color:#124da8;box-shadow:0 6px 14px -5px #185eca55}
  .queue .row[aria-pressed=true] .el-icon{color:var(--blue)}
  .queue .row:hover:not([aria-pressed=true]){background:#f5f9ff}
  .queue .row:hover:not([aria-pressed=true]) .code{background:#e8f0fa;color:#264d84}
}
@media(max-width:1024px){.shortcuts{display:none}.completion{display:none}}
@media screen and (min-width:1025px) and (max-width:1320px){.tabs{--tab-gap:23px}.shortcuts{display:none}}
@media screen and (prefers-reduced-motion:no-preference){
  .sync .turning{animation:rotate .8s linear infinite}
  .sync .success{animation:confirm-in .25s ease-out}
  @keyframes rotate{to{transform:rotate(1turn)}}
  .tab-line,.shortcuts button::before{transition:transform .32s cubic-bezier(.2,.78,.2,1),height .25s,background .25s}
  .shortcuts button span{transition:visibility .15s,opacity .15s,transform .15s}
  .queue .row .code,.queue .row .el-icon,.tabs button .el-icon,.priority,.ui-btn,.filters .bare-input{transition:transform .21s,color .18s,background-color .2s,border-color .18s,box-shadow .2s}
  .queue .row:is(:hover,:focus-visible) .el-icon{color:var(--blue);transform:translateX(3px)}
  .tabs button:is(:hover,:focus-visible) .el-icon{transform:translateY(-1px)}
  .queue .row:active .code,.priority:active,.ui-btn:active{transform:scale(.96)}
  .queue .rank-move{transition:transform .26s cubic-bezier(.2,.8,.2,1)}
  .queue .rank-enter-active{transition:opacity .2s,transform .24s}
  .queue .rank-enter-from{transform:translateY(5px);opacity:0}
  .task-panel .ok-note,dialog[open],.queue-head h2 span{animation:confirm-in .26s cubic-bezier(.18,.74,.24,1)}
  @keyframes confirm-in{from{opacity:.35;transform:translateY(4px) scale(.97)}}
}
</style>
