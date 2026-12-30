<template>
  <div class="system-layout causal-layout">
    <Sidebar default-active="4" />
    <main class="main-content" :class="{ 'local-atlas': clinicalPreview }">
      <WorkspaceHeader v-if="clinicalPreview" title="职业暴露图谱">
        <template #start>
          <NuxtLink :to="risk.mode ? riskBack : '/workbench'"><el-icon><ArrowLeft /></el-icon>{{ risk.mode ? '风险分析' : '工作台' }}</NuxtLink>
        </template>
        <NuxtLink to="/agent"><el-icon><Reading /></el-icon>医学知识问答</NuxtLink>
      </WorkspaceHeader>
      <header class="crumb">
        <NuxtLink v-if="clinicalPreview && !risk.mode" to="/workbench"><el-icon><ArrowLeft /></el-icon>工作台</NuxtLink>
        <NuxtLink v-else :to="riskBack"><el-icon><ArrowLeft /></el-icon>风险分析</NuxtLink>
        <span aria-hidden="true">/</span><strong>{{ clinicalPreview ? '职业暴露图谱' : '因果知识推理' }}</strong>
        <NuxtLink class="knowledge-link" to="/agent"><el-icon><Reading /></el-icon>医学知识问答</NuxtLink>
      </header>
      <div class="workspace">
        <header class="intro">
          <div><h1>职业暴露知识图谱</h1><p>点选节点，核查研究依据与岗位防护。连线表示资料关联，不能据此认定个人病因。</p></div>
          <button id="open-atlas" class="search-button" aria-haspopup="dialog" @click="openSearch"><el-icon><Search /></el-icon>查找资料<span>{{ knowledgeRelations.length }} 条关系</span></button>
        </header>
        <nav class="elements" lang="zh-CN" aria-label="选择暴露元素">
          <button v-for="(name, code) in elementNames" :key="code" :data-metal="code" :aria-pressed="focus === code" @click="changeMetal(code)">
            <span class="element-symbol" aria-hidden="true">{{ code }}</span><span>{{ name }}</span>
          </button>
          <button class="joint-tab" data-metal="Pb,Cd" :aria-pressed="focus === 'Pb,Cd'" @click="changeMetal('Pb,Cd')"><el-icon><Connection /></el-icon><span>铅镉联合</span></button>
        </nav>
        <div class="browse-context">
          <label class="person"><span>{{ clinicalPreview && !risk.mode ? '岗位案例' : '浏览对象' }}</span><select id="causal-person" :value="risk.mode ? 'risk' : selectedPlan?.id || ''" @change="choosePerson(($event.target as HTMLSelectElement).value)">
            <option v-if="risk.mode" value="risk">{{ risk.mode === 'batch' ? '本次群体分析' : '本次单人分析' }}</option>
            <option value="">自由浏览</option><option v-for="plan in interventionPlans" :key="plan.id" :value="plan.id">{{ plan.id }} · {{ plan.dept }}</option>
          </select></label>
          <span v-if="risk.mode">{{ risk.current ? '来自本次风险分析' : '来自风险页的指标选择' }}<template v-if="targetLabel"> · {{ targetLabel }}</template></span>
          <span v-else-if="selectedPlan">案例涉及{{ readElements(selectedPlan.factors).map(code => elementNames[code]).join('、') }}</span>
          <button v-if="topic !== 'all'" class="clear" @click="showAll">当前仅看{{ topicName }} · 查看全部</button>
          <nav v-if="visible.length" class="jump-links" aria-label="跳至本页资料">
            <button v-if="visible.some(p => p.study)" aria-controls="study-heading" @click="jumpToSheet('study-heading')">研究列表 <el-icon><Bottom /></el-icon></button>
            <button v-if="visible.some(p => p.field)" aria-controls="control-heading" @click="jumpToSheet('control-heading')">岗位核查 <el-icon><Bottom /></el-icon></button>
          </nav>
        </div>

        <section ref="explorer" class="explorer" aria-labelledby="graph-heading">
          <div class="graph-column" :class="{ 'night-map': nightMap && view === 'graph' && !!active }">
            <header class="graph-head">
              <div class="graph-title"><h2 id="graph-heading">{{ focusName ? focusName + '的' : '' }}{{ view === 'graph' ? '关系图' : '资料清单' }}</h2>
                <span>{{ visible.length }} 条关系</span></div>
              <div class="map-tools">
                <button v-if="view === 'graph' && active" class="map-light" type="button" :aria-pressed="nightMap" aria-label="星夜图谱"
                  :title="nightMap ? '切换至日间图谱' : '切换至星夜图谱'" @click="nightMap = !nightMap">
                  <el-icon><Sunny v-if="nightMap" /><Moon v-else /></el-icon>
                  <span>{{ nightMap ? '日间' : '星夜' }}</span>
                </button>
                <div class="switch" role="group" aria-label="浏览方式">
                  <button data-view="graph" :aria-pressed="view === 'graph'" @click="view = 'graph'"><el-icon><Connection /></el-icon>图谱</button>
                  <button data-view="list" :aria-pressed="view === 'list'" @click="view = 'list'"><el-icon><List /></el-icon>清单</button>
                </div>
              </div>
            </header>
            <template v-if="active">
              <button class="mobile-preview" aria-haspopup="dialog" @click="mobileEvidence = true"><span>查看依据 · {{ active.to }}</span><el-icon><ArrowRight /></el-icon></button>
              <CausalPathwayGraph v-if="view === 'graph'" :class="{ starlit: nightMap }" :paths="visible" :selected-id="active.id" :focus-metal="focus" @select="selectPath" />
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
              <footer v-if="active.study || active.field" class="selected-context" aria-live="polite">
                <div>
                  <strong>{{ active.field ? '现场核查' : '研究对象' }}</strong>
                  <p>{{ active.field?.verify || active.study?.population }}</p>
                </div>
                <button v-if="comparisons.length" type="button" aria-haspopup="dialog" class="compare-link" @click="compareOpen = true">
                  <el-icon><Switch /></el-icon>对照同一文献
                </button>
              </footer>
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

        <CausalEvidenceDossier v-if="focusName && (visible.length || hasPlan)" :paths="visible" :name="focusName" :selected-id="active?.id" @inspect="inspectDossier">
          <template v-if="topic !== 'all'" #reset><button class="clear" @click="showAll">查看{{ focusName }}的全部资料</button></template>
          <template v-if="hasPlan" #plan>
            <footer class="continue-row">
              <div><el-icon><FirstAidKit /></el-icon><span>{{ matchedPlan ? '对象 ' + matchedPlan.id : focusName + '相关岗位' }}</span></div>
              <NuxtLink id="causal-plan-link" :to="planRoute">查看干预方案 <el-icon><ArrowRight /></el-icon></NuxtLink>
            </footer>
          </template>
        </CausalEvidenceDossier>
      </div>
      <CausalStudyComparison v-if="active && comparisons.length" v-model="compareOpen" :active="active" :options="comparisons" />
      <el-dialog v-model="searchOpen" title="查找图谱资料" width="min(650px, 94vw)" align-center append-to-body destroy-on-close @opened="searchInput?.focus()" @closed="afterSearch">
        <label class="search-field"><el-icon><Search /></el-icon><input ref="searchInput" v-model="search" type="search" maxlength="100" autocomplete="off" spellcheck="false" aria-label="搜索金属、健康影响或防护措施" placeholder="多个关键词用空格分隔，如“镉 肾小管”" /></label>
        <div class="search-kinds" role="group" aria-label="资料类别">
          <button :aria-pressed="kind === 'all'" @click="kind = 'all'">全部</button>
          <button v-for="(label, key) in relationKinds" :key="key" :aria-pressed="kind === key" @click="kind = key">{{ label }}</button>
          <button v-if="clinicalPreview" :aria-pressed="savedOnly" @click="savedOnly = !savedOnly"><el-icon><Star /></el-icon>收藏</button>
        </div>
        <p class="match-count" role="status">匹配 {{ searchResults.length }} 条关系</p>
        <div class="search-results">
          <button v-for="path in searchResults" :key="path.id" :data-atlas-path="path.id" @click="openResult(path)">
            <span><strong>{{ path.to }}</strong><small>{{ path.metals.map(m => elementNames[m]).join('、') }} · {{ relationKinds[path.kind] }} · {{ path.studyType }}<template v-if="path.source.year"> · {{ path.source.year }}</template></small></span><el-icon><ArrowRight /></el-icon>
          </button>
          <p v-if="!searchResults.length">{{ savedOnly && !relationIds.length ? '在关系依据中选择收藏，可在本次访问中快速查阅。' : '没有匹配资料。请尝试元素名称、符号或其他关键词。' }}</p>
        </div>
      </el-dialog>
      <el-drawer v-model="mobileEvidence" class="mobile-evidence" title="关系依据" direction="btt" size="min(78dvh, 550px)" append-to-body destroy-on-close>
        <CausalEvidenceDetail v-if="active" :path="active" />
      </el-drawer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onDeactivated, ref } from 'vue'
import { ArrowLeft, ArrowRight, Bottom, Connection, FirstAidKit, List, Moon, Reading, Search, Star, Sunny, Switch } from '@element-plus/icons-vue'
import { knowledgeRelations } from '~/utils/knowledgeCatalog'
import { useKnowledgeShelf } from '~/utils/knowledgeShelf'
import { sameSourceStudies, searchRelations } from '~/utils/clinicalKnowledge'
import { elementNames, readElements, relationKinds, type KnowledgeRelation } from '~/utils/knowledgeTypes'
import { riskPathContext, riskTargetOptions } from '~/utils/causalNavigation'
import { interventionPlans, getInterventionPlan } from '~/utils/interventionPlans'
import { PRODUCT_SHORT_NAME } from '~/utils/product'

useHead({ title: '职业暴露知识图谱 · ' + PRODUCT_SHORT_NAME })
const route = useRoute()
const router = useRouter()
const clinicalPreview = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const { relationIds } = useKnowledgeShelf()
const state = usePredictionState()
const view = useState<'graph' | 'list'>('causal-reading-view', () => 'graph')
const nightMap = useState('causal-night-map', () => false)
const mobileEvidence = ref(false)
const searchOpen = ref(false)
const compareOpen = ref(false)
const savedOnly = ref(false)
const kind = ref<'all' | KnowledgeRelation['kind']>('all')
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
const focus = computed<string>(() => {
  const specified = readElements(route.query.metals)
  const [first = ''] = specified
  if (route.query.metals !== undefined && !first) return ''
  if (specified.length === 1) {
    const linked = explicitEdge.value?.metals
    if (linked?.length === 2 && linked.includes(first)) return linked.join(',')
    return first
  }
  if (specified.includes('Pb') && specified.includes('Cd') &&
    (!explicitEdge.value || explicitEdge.value.metals.length === 2)) return 'Pb,Cd'
  if (first) return explicitEdge.value?.metals.find(m => specified.includes(m)) || first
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
const comparisons = computed(() => active.value ? sameSourceStudies(active.value, knowledgeRelations) : [])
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
const searchResults = computed(() => searchRelations(knowledgeRelations, search.value).filter(path =>
  (kind.value === 'all' || path.kind === kind.value) && (!savedOnly.value || relationIds.value.includes(path.id)),
))
let pendingResult: KnowledgeRelation | null = null
function openSearch() {
  search.value = ''
  kind.value = 'all'
  savedOnly.value = false
  searchOpen.value = true
}
function openResult(path: KnowledgeRelation) {
  pendingResult = path
  searchOpen.value = false
}
async function afterSearch() {
  const path = pendingResult
  pendingResult = null
  search.value = ''
  if (!path) return
  await navigate(path.metals.join(','), 'all', path.id)
  await nextTick()
  if (onSmallScreen()) mobileEvidence.value = true
  else {
    explorer.value?.scrollIntoView({ block: 'nearest' })
    const selected = explorer.value?.querySelector<HTMLElement>('[data-graph-node][aria-pressed=true], [data-path-id][aria-pressed=true]')
    selected?.focus({ preventScroll: true })
  }
}
onDeactivated(() => {
  pendingResult = null
  search.value = ''
  searchOpen.value = mobileEvidence.value = compareOpen.value = false
})
</script>

<style scoped>
.causal-layout { height:100dvh; width:100%; display:flex; overflow:hidden; background:#f4f7fa; color:#122f47; }
.main-content { position:relative; min-width:0; flex:1; overflow:auto; }
.crumb { min-height:54px; padding:6px clamp(16px,2.2vw,36px); display:flex; align-items:center; gap:14px; background:#fff; border-bottom:1px solid #dce5eb; font-size:16px; }
.crumb a,.continue-row a { display:inline-flex; align-items:center; gap:6px; padding:6px 0; color:#546c7d; text-decoration:none; font-size:13px; }
.crumb > span { color:#a5b5c2; font-size:14px; }
.crumb .knowledge-link { color:#2057ac; font-weight:600; margin-left:auto; }
.crumb a:hover,.continue-row a:hover,.jump-links button:hover { text-decoration:underline; text-underline-offset:3px; }
.workspace { box-sizing:border-box; max-width:1560px; margin:auto; padding:clamp(18px,1.8vw,34px) clamp(16px,2vw,34px) 56px; }
.intro,.graph-head,.continue-row,.browse-context,.selected-context,.search-kinds { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.intro h1 { margin:0; font-size:clamp(25px,2vw,32px); line-height:1.35; font-weight:700; }
.intro p { margin:6px 0 0; font-size:14px; color:#516a7e; line-height:1.65; }
button,select,input { font:inherit; }
button,select { cursor:pointer; }
button:focus-visible,select:focus-visible,summary:focus-visible,a:focus-visible { outline:2px solid #2057ac; outline-offset:3px; }
.search-button,.switch button,.mobile-preview,.clear,.empty-state button,.compare-link,.search-kinds button {
  display:inline-flex; align-items:center; justify-content:center; gap:6px;
}
.search-button {
  flex:none; padding:8px 14px; min-height:40px; border-radius:8px; border:1px solid #becfdd; background:white;
  color:#27435a; font-size:14px; font-weight:600;
}
.search-button span { color:#526d81; font-size:13px; font-weight:400; padding-left:8px; margin-left:3px; border-left:1px solid #e0e6ef; }
.search-button:hover { background:#f9fcff; border-color:#6b91bc; }
.elements {
  display:flex; align-items:center; flex-wrap:wrap; gap:4px 6px; margin:16px 0 0; padding:0 0 12px; border-bottom:1px solid #dce5eb;
  font-family:"PingFang SC","Microsoft YaHei UI","Microsoft YaHei","Noto Sans CJK SC","Noto Sans SC",system-ui,sans-serif;
  font-size:14px; line-height:20px; font-weight:550;
}
.elements button {
  display:inline-flex; align-items:center; gap:7px; justify-content:center; border:1px solid #dce5eb;
  border-radius:8px; padding:8px 13px; background:white; color:#27435a; min-height:39px; white-space:nowrap;
}
.element-symbol { font-weight:500; color:#4a687f; }
.elements button:hover,.switch button:hover { background:#e7f1f0; }
.elements button[aria-pressed=true] { background:#096961; border-color:#096961; color:white; }
.elements button[aria-pressed=true] .element-symbol { color:#e6f6f3; }
.elements .joint-tab { color:#2057ac; }
.joint-tab .el-icon { font-size:16px; }
.browse-context { justify-content:flex-start; flex-wrap:wrap; column-gap:16px; row-gap:5px; margin:9px 0 12px; font-size:13px; color:#546c7d; }
.person { display:flex; align-items:center; gap:7px; position:relative; }
.person::after { content:''; position:absolute; width:7px; height:7px; border:solid #456982; border-width:0 1.5px 1.5px 0; transform:rotate(45deg); right:6px; top:calc(50% - 5px); pointer-events:none; }
.person select { appearance:none; -webkit-appearance:none; max-width:min(215px,60vw); padding:6px 22px 6px 4px; border:0; background:transparent; color:#284c61; font-weight:600; }
.jump-links { display:flex; align-items:center; gap:15px; margin-left:auto; }
.jump-links button { display:inline-flex; align-items:center; gap:4px; padding:6px 0; background:none; color:#2057ac; border:0; font-size:13px; }
.clear { font-size:13px; background:none; padding:4px 0; color:#096961; border:0; text-decoration:underline; text-underline-offset:3px; }
.explorer { display:grid; grid-template-columns:minmax(0,1.9fr) minmax(290px,1fr); gap:clamp(14px,1.35vw,22px); }
.graph-column { min-width:0; background:white; border:1px solid #dce5eb; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; }
.graph-head { align-items:center; padding:clamp(14px,1.25vw,22px) clamp(16px,1.5vw,24px) 9px; }
.graph-title { display:flex; align-items:baseline; flex-wrap:wrap; gap:2px 12px; }
.graph-head h2 { margin:0; font-size:clamp(18px,1.42vw,22px); font-weight:700; color:#122f47; line-height:1.4; }
.graph-title > span { color:#546c7d; font-size:13px; white-space:nowrap; }
.switch { display:inline-flex; gap:2px; flex:none; padding:3px; background:#eff3f6; border-radius:8px; }
.switch button { min-height:31px; border:0; border-radius:6px; padding:4px 10px; font-size:13px; color:#4a6276; background:transparent; }
.switch button[aria-pressed=true] { color:#096961; font-weight:650; background:white; box-shadow:0 1px 4px #233e5517; }
.desktop-evidence { min-width:0; align-self:start; }
.selected-context {
  background:#f8fafc; border-top:1px solid #e2eaf0; gap:10px; padding:14px clamp(14px,1.5vw,25px);
  color:#465f74; margin-top:auto; font-size:13px; line-height:1.65;
}
.selected-context strong { color:#173c52; }
.selected-context p { margin:2px 0 0; }
.compare-link { color:#2057ac; border:1px solid #c4d8ee; background:white; border-radius:7px; padding:7px 11px; flex:none; font-size:13px; font-weight:600; }
.compare-link:hover { background:#edf4fa; }
.mobile-preview { display:none; }
.list-view { padding:0 clamp(14px,1.6vw,25px) 16px; }
.list-view h3 { margin:13px 0 6px; color:#4a6276; font-size:13px; font-weight:650; }
.list-view button,.search-results button {
  display:flex; width:100%; align-items:center; justify-content:space-between; gap:10px; border:0; border-bottom:1px solid #e5ebef;
  text-align:left; padding:10px; background:transparent; color:#19364b; line-height:1.5; font-size:14px;
}
.list-view button[aria-pressed=true],.list-view button:hover,.search-results button:hover { background:#eff8f5; border-radius:7px; }
.list-view button[aria-pressed=true] { color:#096961; font-weight:650; box-shadow:inset 3px 0 #096961; }
.list-view small,.search-results small { display:block; color:#546c7d; font-size:12px; margin-top:3px; font-weight:400; }
.empty-state { text-align:center; padding:35px 16px 48px; }
.empty-state > .el-icon { font-size:28px; color:#637e93; }
.empty-state h3 { font-size:16px; }
.empty-state p { font-size:13px; color:#546c7d; }
.empty-state button { border:1px solid #c7d9d7; padding:8px 13px; border-radius:8px; background:white; color:#096961; }
.continue-row { margin:0; padding:12px 16px; border-top:1px solid #dce5eb; background:#f6f9fc; font-size:13px; flex-wrap:wrap; }
.continue-row > div { display:flex; align-items:center; gap:7px; color:#506573; }
.continue-row a { font-weight:600; color:#2057ac; padding:5px; }
.desktop-evidence:focus-visible { outline:2px solid #2057ac; outline-offset:3px; border-radius:12px; }
.search-field { display:flex; align-items:center; gap:9px; padding:8px 12px; border:1px solid #c4d3df; border-radius:9px; color:#546c7d; }
.search-field,.search-results,.search-kinds,.match-count { font-family:"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif; }
.search-field input { width:100%; min-width:0; outline:none; padding:4px 0; border:0; color:#19364b; }
.search-field:focus-within { border-color:#2057ac; box-shadow:0 0 0 2px #2057ac18; }
.search-kinds { margin-top:12px; gap:5px; justify-content:flex-start; flex-wrap:wrap; }
.search-kinds button { padding:6px 10px; font-size:13px; font-weight:600; background:#f1f4f7; color:#415e74; border:0; border-radius:6px; }
.search-kinds button[aria-pressed=true] { background:#096961; color:white; }
.match-count { margin:14px 0 4px; font-size:13px; color:#546c7d; }
.search-results { max-height:min(52dvh,490px); overflow:auto; padding:3px; }
.search-results p { font-size:14px; }
:global(.mobile-evidence.el-drawer) { border-radius:18px 18px 0 0; max-height:calc(100dvh - 20px); }
:global(.mobile-evidence .el-drawer__header) { margin:0; padding:14px 16px 5px; }
:global(.mobile-evidence .el-drawer__body) { padding:8px 12px max(16px,env(safe-area-inset-bottom)); }
@media(max-width:1190px) {
  .workspace { padding-inline:18px; }
  .explorer { grid-template-columns:minmax(0,1.65fr) minmax(260px,1fr); }
  .elements { gap:4px; }
  .elements button { padding-inline:10px; }
  .search-button span { display:none; }
}
@media(max-width:760px) {
  .workspace { padding:16px 12px 48px; }
  .crumb { min-height:42px; padding:4px 14px; gap:9px; font-size:15px; }
  .intro { align-items:flex-start; gap:7px; }
  .intro h1 { font-size:clamp(21px,5.4vw,25px); }
  .intro p { margin-top:5px; font-size:13px; }
  .search-button { padding:6px 9px; min-height:34px; font-size:13px; }
  .elements { gap:5px; margin-top:13px; padding:0 0 8px; }
  .elements button { min-height:36px; padding:6px 9px; gap:5px; }
  .browse-context { margin:5px 0 8px; gap:4px; font-size:12px; }
  .person { gap:4px; }
  .person select { max-width:135px; padding:6px 21px 6px 2px; }
  .jump-links { gap:10px; }
  .jump-links button { font-size:12px; }
  .explorer { display:block; }
  .desktop-evidence { display:none; }
  .graph-head { padding:12px 11px 7px; }
  .graph-title { gap:1px 8px; }
  .graph-title>span { font-size:12px; }
  .switch button { padding:4px 7px; font-size:12px; min-height:34px; }
  .selected-context { font-size:12px; padding:10px 12px; }
  .compare-link { padding:6px 8px; font-size:12px; }
  .mobile-preview { display:flex; width:100%; justify-content:space-between; padding:12px 14px; background:#eff8f5; color:#096961; border:0; font-size:13px; font-weight:600; }
  .search-kinds button { padding:7px; font-size:12px; }
  .search-results { max-height:44dvh; }
}
@media(max-width:369px) {
  .crumb { gap:7px; padding-inline:10px; font-size:14px; }
  .crumb a { gap:3px; font-size:12px; }
  .search-button { gap:3px; padding:4px 7px; }
  .elements button { padding-inline:6px; }
  .graph-head { gap:4px; }
  .switch button { padding:4px 5px; }
  .selected-context { align-items:start; flex-direction:column; gap:5px; }
}
.local-atlas { background:var(--cloud); color:var(--ink); font-variant-numeric:tabular-nums; }
@media screen and (min-width:1025px) {
  .local-atlas { scroll-padding-top:84px; }
  .local-atlas > .crumb { display:none; }
}
.local-atlas .crumb { box-sizing:border-box; min-height:60px; border-color:var(--line); }
.local-atlas .crumb a { color:#505c70; font-size:14px; font-weight:480; }
.local-atlas .crumb strong { font-weight:650; }
.local-atlas .workspace { max-width:1500px; padding:26px clamp(24px,3vw,48px) 52px; }
.local-atlas .intro h1 { font-size:clamp(25px,2.1vw,32px); font-weight:690; letter-spacing:-.034em; }
.local-atlas .intro p,.local-atlas .graph-title > span { color:var(--muted); }
.local-atlas .search-button { color:#344156; border-color:var(--line); border-radius:13px; gap:9px; padding:10px 15px; box-shadow:var(--paper-shadow); font-weight:540; }
.local-atlas .search-button .el-icon { font-size:17px; color:var(--ocean); }
.local-atlas .search-button:hover { border-color:#b7c8ec; color:var(--ocean); }
.local-atlas .elements {
  display:grid; grid-template-columns:repeat(8,minmax(0,1fr)) auto; gap:5px; margin-top:21px;
  background:white; padding:7px; border:0; border-radius:18px; box-shadow:var(--paper-shadow); font-family:inherit;
}
.local-atlas .elements button {
  min-width:0; min-height:44px; padding:6px 8px; gap:8px; color:#374153; border:0;
  font-size:15px; border-radius:12px; font-weight:580;
}
.local-atlas .element-symbol {
  display:grid; place-items:center; width:32px; height:30px; font:620 14px/1 "Segoe UI",Arial,sans-serif;
  color:#54647e; background:#f1f4f9; border-radius:9px;
}
.local-atlas .elements button:hover { background:#f6f8fb; }
.local-atlas .elements button[aria-pressed=true] { background:#edf3ff; color:#164ab8; }
.local-atlas .elements button[aria-pressed=true] .element-symbol { color:white; background:var(--blue); box-shadow:0 4px 9px -4px #356ff38a; }
.local-atlas .elements .joint-tab { color:#087468; background:#f0f9f6; padding-inline:16px; }
.local-atlas .joint-tab .el-icon { font-size:18px; }
.local-atlas .elements .joint-tab:hover { background:#e0f3ee; }
.local-atlas .elements .joint-tab[aria-pressed=true] { background:#087a6d; color:white; }
.local-atlas .browse-context { margin:14px 2px 18px; color:var(--muted); gap:8px 16px; }
.local-atlas .person { font-size:14px; gap:10px; }
.local-atlas .person select { box-sizing:border-box; min-height:38px; color:#2e394c; font-weight:540; border:1px solid var(--line); padding:7px 31px 7px 12px; border-radius:11px; background:#fff; }
.local-atlas .person::after { right:13px; border-color:#667085; }
.local-atlas .jump-links { gap:18px; }
.local-atlas .jump-links button { font-size:14px; color:var(--ocean); min-height:36px; }
.local-atlas .graph-column,.local-atlas :deep(.desktop-evidence .evidence),
.local-atlas :deep(.dossier .study-sheet),.local-atlas :deep(.dossier .control-sheet) {
  border:1px solid #222c4105; border-radius:19px; box-shadow:var(--paper-shadow);
}
.local-atlas .graph-head h2,.local-atlas :deep(.desktop-evidence .evidence h3),.local-atlas :deep(.dossier-heading h2) {
  font-size:18px; font-weight:680; letter-spacing:-.015em; color:var(--ink); line-height:1.5;
}
.local-atlas .switch { background:#f1f4f8; border-radius:12px; }
.local-atlas .switch button { border-radius:9px; color:#576378; }
.local-atlas .switch button[aria-pressed=true] { color:var(--ocean); box-shadow:0 1px 4px #283c6017; }
.local-atlas .selected-context { background:#f9fbfd; border-color:var(--line); color:#536174; }
.local-atlas .compare-link { border-color:#dce5f8; color:var(--ocean); border-radius:10px; }
.local-atlas :deep(.dossier) { margin-top:28px; color:#344054; }
.local-atlas :deep(.dossier-heading .index-art) { width:64px; }
.local-atlas :deep(.dossier-heading p),.local-atlas :deep(.dossier .population),.local-atlas :deep(.dossier .measure) { color:#596579; }
.local-atlas :deep(.dossier .source-count) { color:var(--muted); font-size:13px; }
.local-atlas :deep(.dossier .sheet-title) { background:white; border:0; border-bottom:1px solid var(--line); color:var(--ink); }
.local-atlas :deep(.dossier .sheet-title h3) { font-size:16px; font-weight:660; }
.local-atlas :deep(.dossier .sheet-title span) { background:var(--lagoon); color:#087062; padding:4px 10px; border-radius:20px; }
.local-atlas :deep(.dossier .control-sheet .sheet-title span) { background:#edf3ff; color:#1c55c2; }
.local-atlas :deep(.dossier .inspect) { color:#242c3c; font-weight:640; }
.local-atlas :deep(.dossier .study-sheet .chosen) { background:#f1faf7; box-shadow:inset 3px 0 var(--sea); }
.local-atlas .continue-row { background:#f7f9fc; border-color:var(--line); }
@media (max-width:1190px) {
  .local-atlas .workspace { padding:22px 20px 44px; }
  .local-atlas .elements { grid-template-columns:repeat(4,minmax(0,1fr)) 1.3fr; }
  .local-atlas .elements .joint-tab { grid-column:5; grid-row:1 / 3; align-self:stretch; flex-direction:column; gap:7px; padding-inline:4px; }
  .local-atlas .elements button { min-height:39px; padding:4px; font-size:14px; }
}
@media (max-width:760px) {
  .local-atlas .workspace { padding:18px 14px 40px; }
  .local-atlas .crumb { min-height:48px; }
  .local-atlas .crumb a { font-size:13px; }
  .local-atlas .intro { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:5px; }
  .local-atlas .intro > div { display:contents; }
  .local-atlas .intro h1 { font-size:clamp(20px,5.4vw,25px); }
  .local-atlas .intro p { grid-column:1/-1; margin-top:0; }
  .local-atlas .search-button { grid-area:1/2; padding:7px 10px; gap:5px; min-height:37px; border-radius:11px; }
  .local-atlas .elements { margin-top:14px; padding:5px; gap:4px; border-radius:15px; }
  .local-atlas .element-symbol { width:29px; height:28px; font-size:13px; }
  .local-atlas .browse-context { margin:10px 0 12px; gap:6px 10px; }
  .local-atlas .person { font-size:13px; gap:7px; }
  .local-atlas .person select { max-width:160px; font-size:13px; padding-inline:9px 25px; }
  .local-atlas .jump-links { gap:12px; }
  .local-atlas .jump-links button { font-size:13px; }
  .local-atlas .graph-head h2 { font-size:17px; }
  .local-atlas :deep(.dossier-heading .index-art) { width:54px; }
  .local-atlas :deep(.dossier .source-count) { font-size:12px; }
}
@media(max-width:520px) {
  .local-atlas .elements { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); }
  .local-atlas .elements button { min-height:39px; padding:4px; gap:7px; font-size:14px; }
  .local-atlas .elements .joint-tab { grid-area:auto; flex-direction:row; gap:4px; padding-inline:2px; }
  .local-atlas .joint-tab .el-icon { font-size:16px; }
  .local-atlas .person { flex:1; min-width:155px; }
  .local-atlas .person select { min-width:0; max-width:none; flex:1; }
  .local-atlas .person span { white-space:nowrap; }
}
@media(max-width:369px) {
  .local-atlas .crumb a { font-size:12px; }
  .local-atlas .jump-links { width:100%; margin:0; gap:20px; }
  .local-atlas .intro h1 { font-size:19px; }
  .local-atlas .elements .joint-tab { font-size:13px; }
}

.map-tools,.map-light { display:flex; align-items:center; gap:8px; }
.map-light {
  min-width:36px; min-height:36px; justify-content:center; gap:5px; padding:0 8px; border:0;
  color:#4c6385; background:none; font-size:13px; border-radius:12px;
}
.map-light .el-icon { font-size:17px; }
.map-light:hover { background:#eef4fe; color:#195cc8; }
.graph-column.night-map {
  background:radial-gradient(ellipse at 50% 52%,#102d55,#07182f 59%,#061224);
  background-clip:padding-box;
  --sky-text:#f1f7ff;
}
.night-map .graph-head h2, .night-map .map-light { color:var(--sky-text); }
.night-map .graph-title > span,.night-map .switch button { color:#b5c8e4; }
.night-map .switch,.night-map .map-light:hover { background:#c1d6ff15; }
.night-map .switch button[aria-pressed=true] { background:#344e75; color:#fff; }
.night-map .selected-context { background:#f9fbfd; }
.graph-column { container:atlas-panel / inline-size; }
@container atlas-panel (max-width:545px) {
  .map-light span,.graph-title > span { display:none; }
  .map-tools { gap:2px; }
  .local-atlas .graph-head h2,.graph-head h2 { font-size:16px; }
}
@container atlas-panel (max-width:350px) {
  .graph-head { flex-wrap:wrap; }
}
</style>
