<template>
  <div class="system-layout causal-layout">
    <Sidebar default-active="4" />
    <main class="main-content">
      <header class="crumb">
        <NuxtLink :to="riskBack"><el-icon><ArrowLeft /></el-icon>风险分析</NuxtLink>
        <span aria-hidden="true">/</span><strong>因果知识推理</strong>
      </header>
      <div class="workspace">
        <header class="intro">
          <div><h1>职业暴露知识图谱</h1><p>选择暴露元素，查阅健康影响、作用机制与岗位防护的研究依据。</p></div>
          <button id="open-atlas" class="search-button" @click="openSearch"><el-icon><Search /></el-icon>查找资料</button>
        </header>
        <nav class="elements" lang="zh-CN" aria-label="选择暴露元素">
          <button v-for="(name, code) in elementNames" :key="code" :data-metal="code" :aria-pressed="focus === code" @click="changeMetal(code)">
            <span class="element-symbol" aria-hidden="true">{{ code }}</span><span>{{ name }}</span>
          </button>
          <button class="joint-tab" data-metal="Pb,Cd" :aria-pressed="focus === 'Pb,Cd'" @click="changeMetal('Pb,Cd')"><el-icon><Connection /></el-icon><span>铅镉联合</span></button>
        </nav>
        <div class="browse-context">
          <label class="person"><span>浏览对象</span><select id="causal-person" :value="risk.mode ? 'risk' : selectedPlan?.id || ''" @change="choosePerson(($event.target as HTMLSelectElement).value)">
            <option v-if="risk.mode" value="risk">{{ risk.mode === 'batch' ? '本次群体分析' : '本次单人分析' }}</option>
            <option value="">自由浏览</option><option v-for="plan in interventionPlans" :key="plan.id" :value="plan.id">{{ plan.id }} · {{ plan.dept }}</option>
          </select></label>
          <span v-if="risk.mode">{{ risk.current ? '来自本次风险分析' : '来自风险页的指标选择' }}<template v-if="targetLabel"> · {{ targetLabel }}</template></span>
          <span v-else-if="selectedPlan">档案涉及{{ readElements(selectedPlan.factors).map(code => elementNames[code]).join('、') }}</span>
          <button v-if="topic !== 'all'" class="clear" @click="showAll">当前仅看{{ topicName }} · 查看全部</button>
          <nav v-if="visible.length" class="jump-links" aria-label="跳至本页资料">
            <button v-if="visible.some(p => p.study)" aria-controls="study-heading" @click="jumpToSheet('study-heading')">研究对照 <el-icon><Bottom /></el-icon></button>
            <button v-if="visible.some(p => p.field)" aria-controls="control-heading" @click="jumpToSheet('control-heading')">岗位核查 <el-icon><Bottom /></el-icon></button>
          </nav>
        </div>

        <section ref="explorer" class="explorer" aria-labelledby="graph-heading">
          <div class="graph-column">
            <header class="graph-head">
              <div class="graph-title"><h2 id="graph-heading">{{ focusName ? focusName + '的' : '' }}{{ view === 'graph' ? '关系图' : '资料清单' }}</h2>
                <span>{{ visible.length }} 条关系</span></div>
              <div class="switch" role="group" aria-label="浏览方式">
                <button data-view="graph" :aria-pressed="view === 'graph'" @click="view = 'graph'"><el-icon><Connection /></el-icon>图谱</button>
                <button data-view="list" :aria-pressed="view === 'list'" @click="view = 'list'"><el-icon><List /></el-icon>清单</button>
              </div>
            </header>
            <template v-if="active">
              <CausalPathwayGraph v-if="view === 'graph'" :paths="visible" :selected-id="active.id" :focus-metal="focus" @select="selectPath" />
              <div v-else class="list-view">
                <template v-for="(label, kind) in relationKinds" :key="kind">
                  <section v-if="visible.some(path => path.kind === kind)">
                    <h3>{{ label }}</h3>
                    <button v-for="path in visible.filter(p => p.kind === kind)" :key="path.id" :data-path-id="path.id" :aria-pressed="active.id === path.id" @click="selectPath(path.id)">
                      <span>{{ path.to }}<small>{{ path.from }}</small></span><el-icon><ArrowRight /></el-icon>
                    </button>
                  </section>
                </template>
              </div>
              <button class="mobile-preview" @click="mobileEvidence = true"><span>查看依据 · {{ active.to }}</span><el-icon><ArrowRight /></el-icon></button>
            </template>
            <div v-else class="empty-state" role="status">
              <el-icon><Reading /></el-icon><h3>{{ focusName ? '暂未收录这个组合的资料' : '请选择想了解的元素' }}</h3>
              <p>从上方选择元素，即可查看相应的研究和岗位防护措施。</p>
              <button v-if="focusName && topic !== 'all'" @click="showAll">查看{{ focusName }}的全部资料</button>
            </div>
          </div>
          <aside v-if="active" ref="evidencePanel" class="desktop-evidence" tabindex="-1" aria-label="所选关系的依据" aria-live="polite">
            <CausalEvidenceDetail :path="active" />
          </aside>
        </section>

        <CausalEvidenceDossier v-if="focusName && (visible.length || hasPlan)" :paths="visible" :name="focusName" @inspect="inspectDossier">
          <template v-if="topic !== 'all'" #reset><button class="clear" @click="showAll">查看{{ focusName }}的全部资料</button></template>
          <template v-if="hasPlan" #plan>
            <footer class="continue-row">
              <div><el-icon><FirstAidKit /></el-icon><span>{{ matchedPlan ? '对象 ' + matchedPlan.id : focusName + '相关岗位' }}</span></div>
              <NuxtLink id="causal-plan-link" :to="planRoute">查看干预方案 <el-icon><ArrowRight /></el-icon></NuxtLink>
            </footer>
          </template>
        </CausalEvidenceDossier>
      </div>
      <el-dialog v-model="searchOpen" title="查找图谱资料" width="min(600px, 94vw)" align-center append-to-body destroy-on-close @opened="searchInput?.focus()">
        <label class="search-field"><el-icon><Search /></el-icon><input ref="searchInput" v-model="search" type="search" aria-label="搜索金属、健康影响或防护措施" placeholder="搜索金属、健康影响或防护措施" /></label>
        <div class="search-results">
          <button v-for="path in searchResults" :key="path.id" :data-atlas-path="path.id" @click="openResult(path)">
            <span><strong>{{ path.to }}</strong><small>{{ path.metals.map(m => elementNames[m]).join('、') }} · {{ relationKinds[path.kind] }} · {{ path.studyType }}</small></span><el-icon><ArrowRight /></el-icon>
          </button>
          <p v-if="!searchResults.length">没有找到匹配资料，试试元素名或“排风”等关键词。</p>
        </div>
      </el-dialog>
      <el-drawer v-model="mobileEvidence" class="mobile-evidence" title="关系依据" direction="btt" size="min(78dvh, 550px)" append-to-body destroy-on-close>
        <CausalEvidenceDetail v-if="active" :path="active" />
      </el-drawer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowLeft, ArrowRight, Bottom, Connection, FirstAidKit, List, Reading, Search } from '@element-plus/icons-vue'
import { knowledgeRelations } from '~/utils/knowledgeCatalog'
import { elementNames, readElements, relationKinds, type KnowledgeRelation } from '~/utils/knowledgeTypes'
import { riskPathContext, riskTargetOptions } from '~/utils/causalNavigation'
import { interventionPlans, getInterventionPlan } from '~/utils/interventionPlans'
import { PRODUCT_SHORT_NAME } from '~/utils/product'

useHead({ title: '职业暴露知识图谱 · ' + PRODUCT_SHORT_NAME })
const route = useRoute()
const router = useRouter()
const state = usePredictionState()
const view = useState<'graph' | 'list'>('causal-reading-view', () => 'graph')
const mobileEvidence = ref(false)
const searchOpen = ref(false)
const search = ref('')
const searchInput = ref<HTMLInputElement | null>(null)
const explorer = ref<HTMLElement | null>(null)
const evidencePanel = ref<HTMLElement | null>(null)
const risk = computed(() => riskPathContext(route.query, state.dashboard.value, state.cohortResult.value))
const riskBack = computed(() => risk.value.mode ? { path: '/risk', query: { mode: risk.value.mode } } : '/risk')
const selectedPlan = computed(() => getInterventionPlan(risk.value.mode ? risk.value.person : route.query.person))
const targetLabel = computed(() => riskTargetOptions.find(item => item.value === risk.value.target)?.label || '')
const explicitEdge = computed(() => knowledgeRelations.find(path => path.id === route.query.edge))
const topic = computed(() => {
  const requested = route.query.outcome
  if (requested === 'all' || requested === 'renal' || requested === 'sbp' || requested === 'other' || requested === 'unsupported') return requested
  if (!risk.value.mode) return 'all'
  if (risk.value.target === 'sbp') return 'sbp'
  return ['uacr_mg_g', 'serum_creatinine_mg_dl'].includes(risk.value.target) ? 'renal' : 'unsupported'
})
const topicName = computed(() => ({ all: '全部资料', renal: '肾脏指标', sbp: '收缩压', other: '其他健康指标', unsupported: '本次风险指标' })[topic.value])
const focus = computed(() => {
  const specified = readElements(route.query.metals)
  if (typeof route.query.metals === 'string' && !specified.length) return ''
  if (specified.length === 1) {
    const linked = explicitEdge.value?.metals
    if (linked?.length === 2 && linked.includes(specified[0])) return linked.join(',')
    return specified[0]
  }
  if (specified.includes('Pb') && specified.includes('Cd') &&
    (!explicitEdge.value || explicitEdge.value.metals.length === 2)) return 'Pb,Cd'
  if (specified.length) return explicitEdge.value?.metals.find(m => specified.includes(m)) || specified[0]
  if (risk.value.mode === 'individual' && risk.value.current) {
    const person = state.dashboard.value?.input?.person
    if (person) return (['Pb', 'Cd', 'Hg'] as const).find(m => typeof person[m.toLowerCase() as 'pb'|'cd'|'hg'] === 'number') || ''
  }
  if (selectedPlan.value) return readElements(selectedPlan.value.factors)[0] || ''
  return 'Pb'
})
const focusName = computed(() => focus.value === 'Pb,Cd' ? '铅镉联合暴露' : elementNames[focus.value] || '')
const visible = computed(() => knowledgeRelations.filter(path => {
  const matches = focus.value === 'Pb,Cd' ? path.metals.includes('Pb') && path.metals.includes('Cd') : path.metals.length === 1 && path.metals[0] === focus.value
  return matches && (topic.value === 'all' || topic.value === path.topic)
}))
const active = computed(() => visible.value.find(path => path.id === route.query.edge)
  || visible.value.find(path => path.metals.length === 1 && path.kind === 'health') || visible.value[0])
const scopeMetals = computed(() => readElements(focus.value))
const planMatches = (factors: string) => scopeMetals.value.length > 0 && scopeMetals.value.every(code => readElements(factors).includes(code))
const hasPlan = computed(() => interventionPlans.some(plan => planMatches(plan.factors)))
const matchedPlan = computed(() => selectedPlan.value && planMatches(selectedPlan.value.factors) ? selectedPlan.value : null)
const planRoute = computed(() => {
  const query: Record<string, string> = { from: 'causal', outcome: topic.value, metals: focus.value }
  if (active.value) query.edge = active.value.id
  if (matchedPlan.value) query.person = matchedPlan.value.id
  else {
    query.view = 'coverage'
    if (selectedPlan.value) query.pathPerson = selectedPlan.value.id
  }
  if (risk.value.mode) { query.sourceMode = risk.value.mode; query.sourceTarget = risk.value.target }
  return { path: '/plan', query }
})
function navigate(metals: string, outcome: string, edge?: string) {
  const query: Record<string, string> = { metals, outcome }
  if (edge) query.edge = edge
  if (risk.value.mode) {
    query.from = 'risk'
    query.mode = risk.value.mode
    if (risk.value.target) query.target = risk.value.target
  } else if (selectedPlan.value) query.person = selectedPlan.value.id
  return router.replace({ path: '/causal', query })
}
const changeMetal = (code: string) => navigate(code, 'all')
const showAll = () => changeMetal(focus.value)
function choosePerson(id: string) {
  const plan = getInterventionPlan(id)
  const query = plan ? { person: plan.id } : { metals: focus.value, outcome: 'all' }
  return router.replace({ path: '/causal', query })
}
function onSmallScreen() { return window.matchMedia('(max-width: 760px)').matches }
function jumpToSheet(id: string) {
  const heading = document.getElementById(id)
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
}
async function selectPath(id: string) {
  await navigate(focus.value, topic.value, id)
  if (onSmallScreen()) mobileEvidence.value = true
}
async function inspectDossier(id: string) {
  await selectPath(id)
  if (onSmallScreen()) return
  await nextTick()
  evidencePanel.value?.focus({ preventScroll: true })
  explorer.value?.scrollIntoView({ block: 'start' })
}
const searchResults = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return knowledgeRelations
  return knowledgeRelations.filter(p => [p.from, p.to, p.title, p.finding, p.study?.population, p.study?.measure, p.study?.result, p.field?.verify, p.field?.record, p.source.title, p.source.issuer, relationKinds[p.kind], ...p.metals, ...p.metals.map(m => elementNames[m])].join(' ').toLowerCase().includes(term))
})
function openSearch() { search.value = ''; searchOpen.value = true }
async function openResult(path: KnowledgeRelation) {
  searchOpen.value = false
  await navigate(path.metals.join(','), 'all', path.id)
  await nextTick()
  if (onSmallScreen()) mobileEvidence.value = true
}
</script>

<style scoped>
.causal-layout { height:100dvh; width:100%; display:flex; overflow:hidden; background:#f6f9fa; color:#203a44; }
.main-content { position:relative; min-width:0; flex:1; overflow:auto; background:radial-gradient(ellipse 65% 490px at 94% 5%,#e8f3ef 0%,#eef5f238 63%,transparent 96%),linear-gradient(120deg,#f8fafc,#f7f9f8 60%,#f5f7fa); }
.crumb { min-height:49px; padding:0 clamp(16px,3vw,42px); display:flex; align-items:center; gap:14px; background:#fff; border-bottom:1px solid #e2e9ec; font-size:13px; }
.crumb a,.continue-row a { display:inline-flex; align-items:center; gap:5px; color:#46676d; text-decoration:none; }.crumb > span { color:#9dadb3; }
.workspace { box-sizing:border-box; max-width:1750px; margin:auto; padding:clamp(20px,2.15vw,38px) clamp(16px,2.5vw,42px) 58px; }
.intro,.graph-head,.continue-row,.browse-context { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.intro h1 { margin:0; font-size:clamp(26px,3vw,42px); line-height:1.2; letter-spacing:-.045em; color:#183940; font-weight:720; }
.intro p,.graph-head p { margin:9px 0 0; font-size:14px; color:#506874; line-height:1.7; }
button,select,input { font:inherit; }button,select { cursor:pointer; }
button:focus-visible,select:focus-visible,summary:focus-visible,a:focus-visible { outline:2px solid #297d83; outline-offset:3px; }
.search-button,.switch button,.mobile-preview,.clear,.empty-state button { display:inline-flex; align-items:center; justify-content:center; gap:6px; }
.search-button { flex:none; padding:8px 14px; min-height:39px; border-radius:24px; border:1px solid #bdcfce; background:#ffffffc9; color:#375f65; font-size:13px; }.search-button:hover { background:#fff; border-color:#70a098; }
.elements {
  display:flex; align-items:center; flex-wrap:wrap; gap:5px 8px;
  margin:24px 0 0; padding:6px 0 10px; border-bottom:1px solid #dce6e4;
  font-family:"PingFang SC","Microsoft YaHei UI","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC",system-ui,sans-serif;
  font-size:14px; line-height:20px; font-weight:500;
}
.elements button { display:inline-flex; align-items:center; gap:6px; justify-content:center; border:1px solid transparent; border-radius:22px; padding:8px 12px; background:transparent; color:#344f57; min-height:39px; white-space:nowrap; }
.element-symbol { font-weight:400; color:#506a71; }
.elements button:hover,.switch button:hover { background:#e5efed; }.elements button[aria-pressed=true] { background:#255d62; color:white; box-shadow:0 3px 9px #285d661b; }.elements button[aria-pressed=true] .element-symbol { color:#e0efef; }
.elements .joint-tab { background:#eef1f7; color:#52627b; }.joint-tab .el-icon { font-size:16px; }
.browse-context { justify-content:flex-start; flex-wrap:wrap; column-gap:16px; row-gap:5px; margin:10px 0 18px; font-size:12px; color:#5a6d75; }
.person { display:flex; align-items:center; gap:7px; }.person select { max-width:min(215px,60vw); padding:5px 18px 5px 4px; border:0; background:transparent; color:#36535b; font-weight:600; }
.jump-links { display:flex; align-items:center; gap:12px; margin-left:auto; }.jump-links button { display:inline-flex; align-items:center; gap:4px; padding:5px 0; background:none; color:#355f65; border:0; font-size:12px; }.jump-links button:hover { text-decoration:underline; text-underline-offset:3px; }
.clear { font-size:12px; background:none; padding:4px 0; color:#27656d; border:0; text-decoration:underline; text-underline-offset:3px; }
.explorer { display:grid; grid-template-columns:minmax(0,1.9fr) minmax(260px,.93fr); align-items:start; gap:clamp(12px,1.4vw,22px); }
.graph-column { min-width:0; background:#fafafa; border:1px solid #d8dfe0; border-radius:18px; overflow:hidden; }
.graph-head { align-items:center; padding:clamp(16px,1.6vw,24px) clamp(16px,1.8vw,28px) 8px; }
.graph-title { display:flex; align-items:baseline; flex-wrap:wrap; gap:2px 12px; }
.graph-head h2 { margin:0; font-size:clamp(19px,1.7vw,25px); font-weight:650; color:#202d2e; line-height:1.35; letter-spacing:-.035em; }
.graph-title > span { color:#5d686c; font-size:12px; white-space:nowrap; }
.switch { display:inline-flex; gap:2px; flex:none; padding:3px; background:#e9edec; border-radius:20px; }
.switch button { min-height:31px; border:0; border-radius:17px; padding:4px 10px; font-size:12px; color:#526064; background:transparent; }
.switch button[aria-pressed=true] { color:#fff; background:#344449; }
.desktop-evidence { position:sticky; top:14px; min-width:0; }
.mobile-preview { display:none; }.list-view { padding:0 clamp(14px,1.6vw,25px) 12px; }
.list-view h3 { margin:13px 0 5px; color:#46696c; font-size:13px; }
.list-view button,.search-results button { display:flex; width:100%; align-items:center; justify-content:space-between; gap:10px; border:0; border-bottom:1px solid #e3ebeb; text-align:left; padding:9px 10px; background:transparent; color:#294b57; line-height:1.5; font-size:14px; }
.list-view button[aria-pressed=true],.list-view button:hover,.search-results button:hover { background:#edf5f1; border-radius:9px; }
.list-view small,.search-results small { display:block; color:#60767b; font-size:12px; }
.empty-state { text-align:center; padding:35px 16px 48px; }.empty-state > .el-icon { font-size:28px; color:#748e99; }.empty-state h3 { font-size:16px; }.empty-state p { font-size:13px; color:#536e74; }.empty-state button { border:1px solid #c7d9d7; padding:7px 13px; border-radius:20px; background:white; color:#305f63; }
.continue-row { margin:0; padding:12px 16px; border-top:1px solid #dde5e2; background:#f6f9f6; font-size:13px; flex-wrap:wrap; }.continue-row > div { display:flex; align-items:center; gap:7px; color:#506573; }.continue-row a { font-weight:600; color:#285e6a; padding:5px; }.desktop-evidence:focus-visible { outline:2px solid #387a79; outline-offset:3px; border-radius:12px; }
.search-field { display:flex; align-items:center; gap:9px; padding:8px 12px; border:1px solid #c9d9d9; border-radius:10px; }.search-field input { width:100%; min-width:0; outline:none; padding:4px 0; border:0; color:#2a4851; }.search-field:focus-within { border-color:#44837e; }
.search-results { max-height:min(55dvh,490px); margin-top:10px; overflow:auto; }.search-results p { font-size:14px; }
:global(.mobile-evidence.el-drawer) { border-radius:22px 22px 0 0; max-height:calc(100dvh - 20px); }
:global(.mobile-evidence .el-drawer__header) { margin:0; padding:14px 16px 5px; }
:global(.mobile-evidence .el-drawer__body) { padding:8px 12px max(16px,env(safe-area-inset-bottom)); }
@media(max-width:1190px) and (min-width:1025px) { .workspace { padding-inline:18px; }.explorer { grid-template-columns:minmax(0,1.55fr) minmax(246px,.95fr); } }
@media(max-width:760px) {
  .workspace { padding:20px 12px 48px; }.crumb { min-height:40px; padding-inline:13px; }
  .intro { align-items:flex-start; gap:7px; }.intro h1 { font-size:clamp(22px,5.9vw,32px); }.intro p { margin-top:6px; font-size:13px; }.search-button { padding:5px 9px; min-height:32px; font-size:12px; }
  .elements { gap:2px 4px; margin-top:13px; padding:4px 0 8px; }.elements button { min-height:36px; padding:7px 8px; gap:5px; }
  .browse-context { margin:6px 0 12px; }.explorer { display:block; }.desktop-evidence { display:none; }.graph-column { border-radius:16px; }
  .graph-head { padding:13px 10px 8px; }.graph-head p { font-size:11px; }.switch button { padding:4px 7px; }
  .mobile-preview { display:flex; width:100%; justify-content:space-between; padding:12px 15px; background:#eef6f2; color:#315e60; border:0; border-top:1px solid #dae8e3; font-size:13px; }
}
@media(max-width:359px) { .search-button { gap:3px; padding:4px 7px; }.elements button { padding:5px 6px; }.graph-head { gap:4px; }.switch button { padding:4px 5px; } }

/* ==========================================================================
   Apple Porcelain × Gemini Unified Atlas Overrides (Causal Knowledge Graph)
   ========================================================================== */
.causal-layout {
  background: var(--surface-canvas, #f5f5f7);
  color: #1d1d1f;
  font-family: var(--font-sans);
}

.main-content {
  background:
    radial-gradient(ellipse 64% 420px at 88% 0%, rgba(66, 133, 244, 0.065) 0%, transparent 72%),
    radial-gradient(ellipse 52% 360px at 14% 4%, rgba(139, 92, 246, 0.045) 0%, transparent 72%),
    #f5f5f7;
}

.crumb {
  min-height: 58px;
  background: rgba(255, 255, 255, 0.84);
  backdrop-filter: blur(22px) saturate(190%);
  -webkit-backdrop-filter: blur(22px) saturate(190%);
  border-bottom: 1px solid rgba(15, 23, 42, 0.068);
  color: #1d1d1f;
}

.crumb a {
  color: #6e6e73;
  font-weight: 550;
  transition: color 0.18s ease;
}

.crumb a:hover {
  color: #0071e3;
}

.intro h1,
.graph-head h2 {
  font-family: var(--font-display);
  color: #1d1d1f;
  font-weight: 700;
  letter-spacing: -0.028em;
}

.intro p {
  color: #6e6e73;
}

button:focus-visible,
select:focus-visible,
summary:focus-visible,
a:focus-visible {
  outline: 2px solid #0071e3;
  outline-offset: 3px;
}

.search-button {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(15, 23, 42, 0.09);
  color: #1d1d1f;
  font-weight: 550;
  padding: 9px 18px;
  border-radius: 999px;
  box-shadow: 0 2px 10px -4px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease, color 0.2s ease;
}

.search-button:hover {
  background: #ffffff;
  border-color: rgba(0, 113, 227, 0.3);
  color: #0071e3;
  transform: translateY(-1px);
  box-shadow: 0 8px 20px -8px rgba(0, 113, 227, 0.2);
}

.elements {
  border-bottom: 1px solid rgba(15, 23, 42, 0.075);
  padding: 8px 0 14px;
  gap: 6px 8px;
}

.elements button {
  border-radius: 999px;
  font-weight: 550;
  color: #424245;
  padding: 8px 14px;
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}

.elements button:hover {
  background: rgba(15, 23, 42, 0.05);
  color: #1d1d1f;
}

.element-symbol {
  color: #86868b;
  font-family: var(--font-mono);
  font-size: 0.82rem;
}

.elements button[aria-pressed=true] {
  background: linear-gradient(115deg, #0071e3 0%, #5e5ce6 100%);
  color: #ffffff;
  box-shadow: 0 6px 16px -4px rgba(0, 113, 227, 0.36);
}

.elements button[aria-pressed=true] .element-symbol {
  color: rgba(255, 255, 255, 0.86);
}

.elements .joint-tab {
  background: rgba(94, 92, 230, 0.09);
  color: #5e5ce6;
}

.browse-context {
  color: #6e6e73;
}

.person select {
  color: #1d1d1f;
}

.jump-links button,
.clear {
  color: #0071e3;
  font-weight: 550;
}

.graph-column {
  background: #ffffff;
  border: 1px solid rgba(15, 23, 42, 0.068);
  border-radius: 24px;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.025),
    0 14px 36px -14px rgba(15, 23, 42, 0.075),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}

.switch {
  background: rgba(15, 23, 42, 0.05);
  padding: 3px;
  border-radius: 999px;
}

.switch button {
  color: #6e6e73;
  font-weight: 550;
  border-radius: 999px;
  padding: 5px 12px;
}

.switch button:hover {
  background: transparent;
  color: #1d1d1f;
}

.switch button[aria-pressed=true] {
  background: #ffffff;
  color: #1d1d1f;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.list-view h3 {
  color: #6e6e73;
}

.list-view button,
.search-results button {
  color: #1d1d1f;
  border-bottom-color: rgba(15, 23, 42, 0.06);
}

.list-view button[aria-pressed=true],
.list-view button:hover,
.search-results button:hover {
  background: rgba(0, 113, 227, 0.07);
  border-radius: 12px;
}

.continue-row {
  background: linear-gradient(90deg, rgba(0, 113, 227, 0.06) 0%, rgba(94, 92, 230, 0.04) 100%);
  border-top: 1px solid rgba(0, 113, 227, 0.12);
}

.continue-row a {
  color: #0071e3;
}
</style>
