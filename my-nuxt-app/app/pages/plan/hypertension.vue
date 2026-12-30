<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Download, User, OfficeBuilding, Document, Reading, CircleCheck, DataAnalysis, FirstAidKit, Link } from '@element-plus/icons-vue'
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import { individualMeasures, groupMeasures } from '~/utils/hypertensionPlan'
import { hypertensionEvidence, type EvidenceId } from '~/utils/hypertensionEvidence'
import { clinic, home, personal, weeks, visitOffsets, atGoal, pairedSummary, review } from '~/utils/hypertensionFollowup'

const clinical = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const route = useRoute()
const {reports,download,verifying,warning}=useArchiveFiles()
const group = computed(() => route.query.scope === 'group')
const body = ref<HTMLElement>()
const active = ref(0)
// Carry only the selected time and measurement setting from the home demo.
const visit = ref(4)
const scene = ref<'clinic'|'home'>('clinic')
watch([()=>route.path,()=>route.query.week,()=>route.query.scene,group],()=>{
  if(route.path!=='/plan/hypertension')return
  const selected=group.value ? -1 : visitOffsets.findIndex(w=>String(w)===route.query.week)
  visit.value=selected<0?4:selected
  scene.value=!group.value&&route.query.scene==='home'?'home':'clinic'
},{immediate:true})
const paired = pairedSummary()
const measures = computed(() => group.value ? groupMeasures : individualMeasures)
const action = computed(() => measures.value[active.value]!)
const currentOnly = ref(false)
const opened = ref(new Set<EvidenceId>())
const profile = computed(() => group.value ? '群体' : '个人')
const downloadReport = () => download(group.value ? reports[1] : reports[0])
const evidenceKeys = computed(() => [...new Set(measures.value.flatMap(item => item.evidence))])
const sources = computed(() => currentOnly.value ? action.value.evidence : evidenceKeys.value)
const expanded = computed(() => sources.value.every(id => opened.value.has(id)))
function syncSource(id: EvidenceId, event: Event) {
  const panel = event.target as HTMLDetailsElement
  if (!panel.isConnected) return
  if (panel.open) opened.value.add(id)
  else opened.value.delete(id)
}
function toggleSources() {
  const collapse = expanded.value
  for (const id of sources.value) {
    if (collapse) opened.value.delete(id)
    else opened.value.add(id)
  }
}
async function readSources(current: boolean) {
  currentOnly.value = current
  await nextTick()
  jump('refs')
}
// Keep the native links and buttons, with optional arrow-key selection.
function choose(event: KeyboardEvent, vertical = false) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const box = event.currentTarget as HTMLElement
  const buttons = Array.from(box.querySelectorAll<HTMLElement>('a,button'))
  const index = buttons.indexOf(event.target as HTMLElement)
  if (index < 0) return
  const key = event.key
  const forward = key === 'ArrowRight' || (vertical && key === 'ArrowDown')
  const back = key === 'ArrowLeft' || (vertical && key === 'ArrowUp')
  if (!forward && !back && key !== 'Home' && key !== 'End') return
  const last = buttons.length - 1
  const next = key === 'Home' ? 0 : key === 'End' ? last : forward ? (index + 1) % buttons.length : (index || last + 1) - 1
  event.preventDefault()
  if (index !== next) {
    buttons[next]?.focus()
    buttons[next]?.click()
  }
}
useHead(() => ({ title: profile.value + '高血压干预方案 · ' + PRODUCT_SHORT_NAME }))
watch(group, () => {
  active.value = 0
  currentOnly.value = false
  opened.value.clear()
  if (body.value) body.value.scrollTop = 0
})
function jump(id: string) {
  const el = document.getElementById('htn-' + id)
  el?.focus({ preventScroll:true })
  el?.scrollIntoView({ block:'start', behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto':'smooth' })
}
</script>

<template>
  <div class="system-layout htn" :class="{ 'htn-clinic':clinical }">
    <Sidebar default-active="5" />
    <main class="main-content" ref="body">
      <WorkspaceHeader v-if="clinical" title="高血压专项">
        <template #start>
          <NuxtLink to="/plan"><el-icon><ArrowLeft /></el-icon>方案推荐</NuxtLink>
        </template>
        <button class="primary" type="button" :disabled="!!verifying" @click="downloadReport">
          <el-icon><Download /></el-icon>{{ verifying ? '正在核验…' : '下载' + profile + '报告 Word' }}
        </button>
      </WorkspaceHeader>
      <header class="report-bar">
        <NuxtLink to="/plan"><el-icon><ArrowLeft /></el-icon>方案推荐</NuxtLink>
        <span class="crumb">高血压专项</span>
        <button type="button" class="download" :disabled="!!verifying" @click="downloadReport">
          <el-icon><Download /></el-icon>{{verifying?'正在核验…':'下载'+profile+'报告'}}<span>Word</span>
        </button>
      </header>

      <div class="report">
        <p v-if="warning" role="alert" class="download-failed">{{warning}}</p>
        <div class="heading">
          <PulseRibbon v-if="clinical" class="report-symbol" />
          <div>
            <h1>高血压干预方案</h1>
            <div class="summary-line"><span>铅镉复合暴露</span>{{ group ? '作业单元 G01　36 人 · 3 个工序' : 'P-017　男 · 39 岁 · 卸灰与换袋 · 工龄 8 年' }}</div>
          </div>
          <nav class="switch" :class="{group}" aria-label="选择报告对象" @keydown="choose($event)">
            <NuxtLink to="/plan/hypertension" :aria-current="!group ? 'page' : undefined"><el-icon><User /></el-icon>个人方案</NuxtLink>
            <NuxtLink to="/plan/hypertension?scope=group" :aria-current="group ? 'page' : undefined"><el-icon><OfficeBuilding /></el-icon>群体方案</NuxtLink>
          </nav>
        </div>
        <div class="case-nav">
          <p class="note">合成案例 · 模型估计取自归档结果，诊室记录与随访为模拟数据，仅供演示。</p>
          <nav v-if="clinical" aria-label="关联档案">
            <NuxtLink :to="group?'/assessment?scope=group':'/assessment?id=P-017'">专项档案</NuxtLink>
            <NuxtLink :to="group?'/workbench':'/workbench?task=P-017'">{{ group ? '随访工作台' : '处理尿检复核' }} <el-icon><ArrowRight/></el-icon></NuxtLink>
          </nav>
        </div>

        <section class="overview panel" :key="profile" aria-label="第 12 周复评">
          <div class="verdict">
            <div class="kicker"><i></i>第 12 周复评<span>{{ group ? '基线确诊且有配对记录' : '诊室血压' }}</span></div>
            <template v-if="!group">
              <div class="number">128<span>/</span>78 <small>mmHg</small></div>
              <h2>连续两次达到治疗目标</h2>
              <p>基线为 146/90 mmHg。优先改善早班漏服和高盐工作餐，继续按医嘱随访。尿检复查与岗位复测结果仍待核实。</p>
            </template>
            <template v-else>
              <div class="number">{{ paired.end }}<span>/</span>{{ paired.n }} <small>人达标</small></div>
              <h2>较基线增加 {{ paired.end - paired.start }} 人达标</h2>
              <p>配对达标比例由 28.6% 升至 71.4%。计入新确诊者后，期末需管理 10 人，其中 3 人未达标、1 人缺测。</p>
            </template>
            <details v-if="clinical" class="target">
              <summary>
                <el-icon><CircleCheck/></el-icon>
                <span>本例诊室目标为收缩压＜130 且舒张压＜80 mmHg</span>
                <span class="target-hint">依据</span>
              </summary>
              <p>{{ hypertensionEvidence.guide.note }}</p>
              <a :href="hypertensionEvidence.guide.url" target="_blank" rel="noopener noreferrer">{{ hypertensionEvidence.guide.title }}<el-icon><Link/></el-icon></a>
            </details>
            <div v-else class="goal"><el-icon><CircleCheck /></el-icon>本例诊室目标为收缩压＜130 且舒张压＜80 mmHg</div>
            <div class="jumps">
              <button type="button" @click="jump('steps')">查看干预措施<el-icon><ArrowRight /></el-icon></button>
              <button type="button" @click="jump('visits')">{{ group ? '查看复评名单' : visit===4 ? '查看随访记录' : '查看'+weeks[visit]+'记录' }}</button>
            </div>
          </div>
          <BloodPressureTrend :group="group" :clinical="clinical" v-model:visit="visit" v-model:scene="scene" />
        </section>

        <section class="analysis panel" :key="profile+'-analysis'" aria-label="系统分析结果">
          <div class="section-head"><h2><el-icon><DataAnalysis /></el-icon>系统分析结果</h2><span>NHANES-v5-basic · 当次指标估计</span></div>
          <dl v-if="!group">
            <div><dt>收缩压 / 舒张压估计</dt><dd>126.05 / 74.37 <small>mmHg</small></dd></div>
            <div><dt>综合相对评分</dt><dd>66.23 <small>分 · 排名 8/34</small></dd></div>
            <div><dt>全血铅 / 全血镉</dt><dd>260 / 3.60 <small>μg/L</small></dd></div>
            <div><dt>基线诊室记录</dt><dd>146 / 90 <small>mmHg</small></dd></div>
          </dl>
          <dl v-else>
            <div><dt>模型有效人数</dt><dd>34 / 36 <small>人</small></dd></div>
            <div><dt>血压估计均值</dt><dd>127.14 / 73.64 <small>mmHg</small></dd></div>
            <div><dt>达到综合预警线</dt><dd>1 / 34 <small>人 · 80 分</small></dd></div>
            <div><dt>基线诊室筛查</dt><dd>36 / 36 <small>人</small></dd></div>
          </dl>
          <p v-if="group">仅 P-009 触发综合预警。另有 2 人缺少金属资料，仍需纳入测压和随访。分层管理依据诊断状态及诊室记录。</p>
          <p v-else>综合评分低于本批 80 分预警线，但既往已确诊高血压，基线诊室及家庭血压均偏高，仍需开展干预。</p>
          <details>
            <summary>查看{{ group ? '人群构成与统计范围' : '模型估计与判读依据' }}</summary>
            <p v-if="group">卸灰与换袋 16 人、转运 12 人、检修与清洁 8 人。34 人各有 7 项有效估计，合计 238 项。综合分按 7 项批内百分位等权平均，不能用于计算患病率。P-012、P-024 未纳入模型。</p>
            <p v-else>收缩压残差参考范围为 100.99～151.11 mmHg。对本次模型输出，全血铅和镉的局部贡献分别为 +5.15、+0.84 mmHg。这些数值不能推算减少接触后的血压降幅，也不能判定高血压病因。</p>
            <p>本例按医师评估可耐受的诊室治疗目标评价。模型估计、临床测量与岗位适应性分别判读。上述变化不代表真实干预疗效。</p>
          </details>
        </section>

        <section class="chapter" id="htn-steps" tabindex="-1">
          <div class="section-head"><h2>干预措施与推荐依据</h2><button type="button" class="quiet" @click="readSources(false)"><el-icon><Reading /></el-icon>全部依据（{{ evidenceKeys.length }}）</button></div>
          <div class="workbench panel">
            <div class="choices" role="group" aria-label="选择干预措施" @keydown="choose($event,true)">
              <button v-for="(item,i) in measures" :key="item.name" type="button" :aria-pressed="active===i" @click="active=i">
                <span>{{ item.name }}<small>{{ item.timing }}</small></span><el-icon><ArrowRight /></el-icon>
              </button>
            </div>
            <article class="prescription" :key="profile+active" aria-live="polite">
              <span v-if="clinical" class="when">{{ action.timing }}</span>
              <h3>{{ action.title }}</h3>
              <p>{{ action.reason }}</p>
              <ol class="tasks">
                <li v-for="step in action.steps" :key="step[0]"><b>{{ step[0] }}</b><span>{{ step[1] }}</span></li>
              </ol>
              <div class="check"><b>复核要点</b>{{ action.check }}</div>
              <div class="source-tools"><h4>推荐依据</h4><button v-if="clinical" class="quiet" type="button" @click="readSources(true)">集中查阅本项依据 <el-icon><ArrowRight/></el-icon></button></div>
              <details v-for="id in action.evidence" :key="id" class="source">
                <summary>{{ hypertensionEvidence[id].title }}</summary>
                <p>{{ hypertensionEvidence[id].note }}</p>
                <a :href="hypertensionEvidence[id].url" target="_blank" rel="noopener noreferrer">{{ hypertensionEvidence[id].source }} <el-icon><Link /></el-icon>查阅原文</a>
              </details>
            </article>
          </div>
        </section>

        <section class="chapter" id="htn-visits" tabindex="-1">
          <div class="section-head"><h2>{{ group ? '群体复评与待办事项' : '随访记录与处置' }}</h2><span>模拟基线　2026 年 12 月 27 日</span></div>
          <div v-if="!group" class="panel visits">
            <div class="visit-nav" role="group" aria-label="查看各次随访" @keydown="choose($event)">
              <button v-for="(week,i) in weeks" :key="week" :aria-pressed="visit===i" type="button" @click="visit=i">
                <span>{{ week }}</span><strong>{{ clinic['P-017']![i]?.join('/') }}</strong>
              </button>
            </div>
            <div class="visit-detail" aria-live="polite" :key="visit">
              <h3>{{ weeks[visit] }} · 诊室血压{{ atGoal(clinic['P-017']![visit]!) ? '达标' : '未达标' }}</h3>
              <p>{{ personal[visit]!.note }}</p>
              <dl>
                <div><dt>家庭血压均值</dt><dd>{{ home[visit]?.join('/') }} <small>mmHg</small></dd></div>
                <div><dt>服药记录</dt><dd>{{ personal[visit]!.days }} / 7 <small>天</small></dd></div>
                <div><dt>高盐工作餐</dt><dd>{{ personal[visit]!.salty }} <small>次/周</small></dd></div>
                <div><dt>步行时间</dt><dd>{{ personal[visit]!.walk }} <small>分钟/周</small></dd></div>
                <div><dt>体重</dt><dd>{{ personal[visit]!.weight.toFixed(1) }} <small>kg</small></dd></div>
              </dl>
              <p v-if="visit===4">诊室复测为 142/86、130/80、126/76 mmHg。前两次收缩压相差 12 mmHg，加测后取后两次均值。</p>
            </div>
          </div>
          <div v-else class="panel roster">
            <h3>需优先追踪的 5 人</h3>
            <p>期末 10 名确诊者中 6 人达标。下列 4 名确诊者仍需复评或补访，另有 1 人诊断待核。</p>
            <div v-for="row in review" :key="row[0]" class="follow-row">
              <NuxtLink v-if="clinical" class="follow-link" :to="'/workbench?task='+row[0]" :aria-label="'处理'+row[0]+'的任务'">{{ row[0] }} ↗</NuxtLink><b v-else>{{ row[0] }}</b><span>{{ row[1] }}</span><strong>{{ row[2] }}</strong><p>{{ row[3] }}</p>
            </div>
            <small>表内血压单位为 mmHg。记录仅用于模拟随访。</small>
            <details>
              <summary>查看 8 名基线确诊者各次测量</summary>
              <div class="table-container" tabindex="0" role="region" aria-label="确诊者随访明细">
                <table><caption>诊室血压（mmHg）</caption>
                  <thead><tr><th>对象</th><th v-for="week in weeks" :key="week">{{ week }}</th><th>末次评价</th></tr></thead>
                  <tbody><tr v-for="(readings,id) in clinic" :key="id">
                    <th scope="row">{{ id }}</th><td v-for="(bp,i) in readings" :key="i">{{ bp?.join('/') || '缺测' }}</td>
                    <td>{{ !readings[4] ? '待补访' : atGoal(readings[4]) ? '达标' : '未达标' }}</td>
                  </tr></tbody>
                </table>
              </div>
              <p>8 人共 32 次计划复评，取得 31 次血压记录。末次缺测者未纳入配对。7 人配对达标比例增加 {{ paired.points.toFixed(1) }} 个百分点。</p>
            </details>
          </div>
        </section>

        <aside class="safety"><el-icon><FirstAidKit /></el-icon><p><b>紧急处置</b>公卫随访实测收缩压≥180 或舒张压≥110 mmHg 时，应立即接受紧急评估与转诊。突发偏瘫、言语障碍、持续剧烈胸背痛或严重呼吸困难时，立即呼叫 120，无需等待测压。</p></aside>
        <section class="chapter" id="htn-refs" tabindex="-1">
          <div class="section-head"><h2>指南与研究依据</h2><span>按本方案引用顺序排列</span></div>
          <div v-if="clinical" class="evidence-tools">
            <div role="group" aria-label="筛选依据" @keydown="choose($event)">
              <button type="button" :aria-pressed="!currentOnly" @click="currentOnly=false">全部（{{ evidenceKeys.length }}）</button>
              <button type="button" :aria-pressed="currentOnly" @click="currentOnly=true">{{ action.name }}（{{ action.evidence.length }}）</button>
            </div>
            <button type="button" class="quiet" aria-controls="report-references" :aria-expanded="expanded" @click="toggleSources">{{ expanded ? '全部收起' : '全部展开' }}</button>
          </div>
          <div class="panel references" id="report-references" :key="profile+'-refs'">
            <details v-for="id in sources" :key="id" class="source" :open="opened.has(id)" @toggle="syncSource(id,$event)">
              <summary>{{ hypertensionEvidence[id].title }}</summary>
              <p>{{ hypertensionEvidence[id].note }}</p>
              <a :href="hypertensionEvidence[id].url" target="_blank" rel="noopener noreferrer">{{ hypertensionEvidence[id].source }} <el-icon><Link /></el-icon>查阅原文</a>
            </details>
          </div>
        </section>
        <button v-if="clinical" class="quiet return-item" type="button" @click="jump('steps')"><el-icon><ArrowLeft/></el-icon>返回{{ action.name }}</button>
        <footer><span><el-icon><Document /></el-icon>完整报告含{{ group ? '群体管理核验表' : '个人随访记录表' }}及参考文献</span>
          <NuxtLink :to="group ? '/plan/hypertension' : '/plan/hypertension?scope=group'">查看{{ group ? '个人' : '群体' }}方案<el-icon><ArrowRight /></el-icon></NuxtLink>
        </footer>
      </div>
    </main>
  </div>
</template>

<style scoped>
button.download{display:inline-flex;align-items:center;gap:8px;font-family:inherit;cursor:pointer}.download-failed{padding:14px;background:#fff3df;color:#8b3617}
.case-nav{display:flex;align-items:baseline;gap:4px 15px;justify-content:space-between;flex-wrap:wrap}
.case-nav nav,.case-nav a{display:flex;align-items:center;gap:16px}
.case-nav a,.follow-link{color:#096961;font-size:14px;font-weight:600;text-decoration:none;gap:4px}
.case-nav a:hover,.follow-link:hover{text-decoration:underline}
@media(max-width:980px){.case-nav nav{margin-bottom:12px}}
.htn {
  --navy:#162f50; --blue:#2556bd; --muted:#536982; --line:#dce5ee; --teal:#08766b;
  display:flex; height:100dvh; overflow:hidden; background:#f5f8fc; color:var(--navy);
  font-family:"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif; font-variant-numeric:tabular-nums;
}
.main-content { flex:1; overflow:auto; min-width:0; }
.report-bar,.heading,.section-head,.kicker,.summary-line,.jumps,footer,footer span,
h2,.quiet,.switch,.switch a,.report-bar a,.jumps button,.goal,footer a { display:flex; align-items:center; gap:9px; }
.report-bar { position:sticky; top:0; z-index:5; min-height:62px; padding:10px clamp(16px,3vw,42px); background:#fffffffa; border-bottom:1px solid var(--line); font-size:14px; }
.report-bar a { color:var(--muted); }
@media screen and (min-width:1025px) {
  .htn-clinic .report-bar { display:none; }
  .htn-clinic .chapter { scroll-margin-top:84px; }
}
.crumb { font-weight:650; padding-left:17px; border-left:1px solid var(--line); margin-left:9px; }
a,button,summary { cursor:pointer; }
a { text-decoration:none; }
a:hover,button.quiet:hover { color:var(--blue); }
.report-bar .download { color:#214a8c; background:#fff; border:1px solid #c9d8ec; border-radius:9px; margin-left:auto; padding:8px 15px; font-weight:600; font-size:13px; }
.download span { color:#617695; font-size:12px; font-weight:400; }
.report-bar .download:hover { background:#f1f7ff; border-color:#a9c6e9; }
.report { width:100%; max-width:1320px; padding:30px clamp(20px,3.1vw,50px) 50px; margin:auto; }
.heading,.section-head,footer { justify-content:space-between; flex-wrap:wrap; gap:10px 16px; }
h1 { font-size:clamp(25px,2.1vw,32px); font-weight:750; line-height:1.35; letter-spacing:-.035em; }
.summary-line { margin-top:8px; font-size:14px; color:var(--muted); flex-wrap:wrap; gap:4px 12px; }
.summary-line span { color:#174680; font-weight:600; border-right:1px solid #bfcede; padding-right:12px; }
.switch { gap:2px; background:#e6edf6; padding:4px; border-radius:12px; }
.switch a { color:#425c7b; border-radius:9px; font-weight:600; padding:10px 17px; font-size:14px; }
.switch a[aria-current] { color:#fff; background:#204588; box-shadow:0 2px 5px #1e37651f; }
.switch a:not([aria-current]):hover { background:#ffffffa6; }
.switch i,.download i,h2 i { font-size:17px; }
.note { margin:10px 0 18px; color:#61758b; font-size:13px; line-height:1.7; }
.panel { background:white; border:1px solid var(--line); border-radius:18px; overflow:hidden; box-shadow:0 4px 14px #14365a04; }
.overview { display:grid; grid-template-columns:0.88fr 1.12fr; }
.verdict { display:flex; flex-direction:column; align-items:flex-start; padding:clamp(24px,2.3vw,36px); background:linear-gradient(112deg,#eef5ff,#f5f9ff 70%,#f8fbff); border-right:1px solid var(--line); }
.kicker { font-size:14px; color:#235196; font-weight:650; }
.kicker i { width:8px; height:8px; border-radius:50%; background:#0e907d; }
.kicker span { font-size:13px; font-weight:400; color:var(--muted); padding-left:10px; border-left:1px solid #ccdae9; }
.number { display:flex; align-items:baseline; font-size:clamp(46px,4.1vw,62px); font-weight:650; line-height:1.1; color:#143d82; letter-spacing:-.05em; margin:14px 0 10px; }
.number span { font-weight:350; color:#7493be; margin:0 .09em; }
.number small { font-size:16px; font-weight:500; color:#496588; margin-left:12px; letter-spacing:0; }
h2 { font-size:20px; line-height:1.5; font-weight:700; letter-spacing:-.015em; }
h3 { font-size:19px; font-weight:700; }
h4 { margin:20px 0 4px; font-size:14px; font-weight:700; }
p { color:var(--muted); line-height:1.85; font-size:14px; margin:7px 0 0; }
.goal { font-size:13px; color:var(--teal); margin:12px 0 20px; line-height:1.7; }
.goal i,.safety i { flex:none; font-size:16px; }
.jumps { margin-top:auto; gap:12px 20px; flex-wrap:wrap; }
.jumps button { color:#214d8f; font-size:14px; font-weight:600; border-radius:9px; padding:10px 0; }
.jumps button:first-child { color:white; background:var(--blue); padding:11px 17px; }
.jumps button:first-child:hover { background:#1647aa; }
.jumps button+button:hover,footer a:hover,.source a:hover { text-decoration:underline; }
.analysis,.visits,.roster,.references { padding:22px 28px; }
.analysis { margin-top:17px; }
.analysis h2 { font-size:17px; }
.analysis h2 i { font-size:20px; color:var(--blue); }
.section-head>span,small { font-size:13px; font-weight:400; color:#61758b; }
dl { display:flex; margin:18px 0 14px; gap:16px; flex-wrap:wrap; }
dl div { flex:1 0 auto; padding-left:clamp(14px,2vw,36px); border-left:1px solid var(--line); }
dl div:first-child { padding-left:0; border:0; }
dt { font-size:13px; color:var(--muted); }
dd { font-size:clamp(17px,1.45vw,21px); line-height:1.5; margin-top:4px; font-weight:650; letter-spacing:-.025em; }
dd small { letter-spacing:0; }
details { margin-top:8px; }
summary { font-size:14px; color:#255695; font-weight:550; line-height:1.6; }
summary::marker { font-size:11px; }
.chapter { margin-top:28px; scroll-margin-top:78px; outline:none; }
.chapter .section-head { margin-bottom:14px; }
.quiet,footer a { color:#284f89; font-size:14px; font-weight:600; }
.workbench { display:grid; grid-template-columns:23% 1fr; }
.choices { background:#f9fbfe; border-right:1px solid var(--line); padding:12px; }
.choices button { width:100%; padding:14px 16px; text-align:left; display:flex; align-items:center; justify-content:space-between; font-size:15px; font-weight:650; border-radius:10px; }
.choices button[aria-pressed=true] { color:#17499e; background:#e6efff; }
.choices button:hover { background:#edf3fc; }
.choices small { display:block; margin-top:3px; }
.choices button[aria-pressed=false] i { visibility:hidden; }
.prescription { min-width:0; padding:24px 30px; }
.tasks { margin:16px 0; border-top:1px solid var(--line); }
.tasks li { padding:12px 0; border-bottom:1px solid #edf1f6; display:grid; grid-template-columns:125px 1fr; align-items:baseline; font-size:14px; line-height:1.85; gap:8px; }
.tasks span { color:#394f69; }
.check { background:#edf8f5; padding:13px 16px; border-radius:9px; color:#175f55; font-size:14px; line-height:1.8; }
.check b,.safety b { margin-right:12px; }
.source { border-top:1px solid #e5ebf2; margin:0; padding:12px 0; }
.source:first-child,h4+.source { border-top:0; }
.source a { color:#2355a9; font-size:13px; line-height:1.8; display:inline-block; margin:6px 0 2px; }
.source i { margin:0 5px; }
.source summary { color:#294a73; }
.source[open] summary { color:var(--blue); }
.references { padding-block:9px; }
.visit-nav { display:grid; grid-template-columns:repeat(5,1fr); padding-bottom:18px; border-bottom:1px solid var(--line); gap:6px; }
.visit-nav button { display:grid; gap:5px; padding:10px 0; font-size:14px; color:var(--muted); border-radius:9px; }
.visit-nav strong { font-size:19px; color:var(--navy); }
.visit-nav button:hover { background:#f3f7fd; }
.visit-nav button[aria-pressed=true] { background:#e5efff; color:#1d4992; }
.visit-nav button[aria-pressed=true] strong { color:inherit; }
.visit-detail { margin-top:18px; }
.visit-detail h3,.roster h3 { font-size:16px; }
.follow-row { display:grid; grid-template-columns:74px 80px 122px 1fr; gap:12px; font-size:14px; align-items:baseline; border-top:1px solid var(--line); padding:13px 0; }
.follow-row:first-of-type { margin-top:14px; }
.follow-row p,.safety p { margin:0; }
.follow-row strong { font-size:13px; color:#945119; }
.roster details { margin-top:15px; }
.table-container { overflow:auto; }
table { width:100%; min-width:580px; color:#36506c; font-size:14px; text-align:center; }
caption { text-align:left; padding:15px 0; }
th,td { padding:9px 6px; border-bottom:1px solid var(--line); }
thead { background:#f2f6fb; }
.safety { display:flex; gap:12px; padding:18px 22px; margin-top:18px; background:#fff8ed; border-radius:12px; }
.safety i,.safety p { color:#7c4c1e; }
.safety i { margin-top:4px; font-size:18px; }
footer { color:var(--muted); font-size:13px; margin-top:25px; }
@media(max-width:1190px) {
  .report { padding-inline:22px; }
  .overview { grid-template-columns:1fr 1fr; }
  .verdict { padding:22px; }
  .workbench { grid-template-columns:210px 1fr; }
  dl { display:grid; grid-template-columns:repeat(2,1fr); }
  dl div:nth-child(odd) { border:0; padding:0; }
}
@media(max-width:820px) {
  .heading { align-items:flex-start; }
  .overview,.workbench { grid-template-columns:minmax(0,1fr); }
  .verdict,.choices { border:0; border-bottom:1px solid var(--line); }
  .choices { display:flex; flex-wrap:wrap; gap:5px; }
  .choices button { width:auto; padding:9px 12px; font-size:14px; }
  .choices small,.choices i { display:none; }
  .prescription,.analysis,.roster,.visits,.references { padding:18px; }
  .follow-row { grid-template-columns:62px 68px 1fr; gap:4px; }
  .follow-row p { grid-column:1/-1; }
}
@media(max-width:620px) {
  .report { padding:20px 13px 38px; }
  .report-bar { font-size:13px; padding:8px 14px; min-height:54px; }
  .report-bar .download { padding:8px 10px; }
  .crumb,.download span { display:none; }
  .summary-line,.goal,.note,.section-head>span { font-size:12px; }
  .switch { width:100%; }
  .switch a { flex:1; justify-content:center; padding:9px 4px; }
  .heading { gap:15px; }
  .note { margin:10px 1px 14px; }
  .panel { border-radius:14px; }
  .verdict { padding:19px 16px; }
  h2,.prescription h3 { font-size:18px; }
  p,.tasks li { line-height:1.75; }
  .jumps { gap:12px; }
  .jumps button { font-size:13px; }
  .jumps button:first-child { padding:11px 12px; }
  .analysis,.visits,.roster,.references,.prescription { padding:16px; }
  dl { gap:12px 8px; margin:14px 0; }
  dd { font-size:16px; }
  dd small { font-size:12px; display:block; }
  dt,.kicker span { font-size:12px; }
  .tasks li { grid-template-columns:1fr; gap:3px; }
  .visit-nav { gap:2px; }
  .visit-nav strong,.visit-nav button { font-size:12px; }
  .safety { padding:14px; gap:7px; }
  .safety p { font-size:13px; }
  .chapter { scroll-margin-top:65px; }
}
@media(max-width:370px) {
  .visit-nav button,.visit-nav strong { font-size:11px; }
  .jumps { gap:4px 10px; }
  .jumps button:first-child { padding:10px; }
  .report-bar .download { gap:6px; }
}
</style>

<style scoped src="../../assets/css/plan-pressure.css"></style>
