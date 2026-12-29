<template>
  <div class="system-layout">
    <Sidebar default-active="5" />
    <main class="main-content">
      <header class="ep-header">
        <div class="nav-wrapper">
          <div class="nav-left">
            <NuxtLink to="/" class="back-link"><el-icon><ArrowLeft /></el-icon> 系统首页</NuxtLink>
            <span class="divider" aria-hidden="true"></span>
            <span class="page-title-top">方案推荐</span>
          </div>
        </div>
      </header>

      <div class="page-container workflow-page-container">
        <PipelineSteps :current="planReady ? 4 : inputReady ? 3 : 1" :completed="planReady ? 3 : inputReady ? 2 : 0" />
        <header class="plan-heading">
          <div class="plan-intro">
            <img class="plan-art" data-platform-art="intervention-plan" :src="interventionArt" alt="" width="108" height="72">
            <div><h1>干预方案推荐</h1><p>衔接数据与风险分析，规划岗位防护、健康随访与交接安排。</p></div>
          </div>
          <dl class="scope-counts" aria-label="方案库覆盖范围">
            <div><dt>典型方案</dt><dd>{{ interventionPlans.length }}</dd></div>
            <div><dt>措施安排</dt><dd>{{ totalSteps }}</dd></div>
            <div><dt>暴露因素</dt><dd>{{ metalCount }}</dd></div>
          </dl>
        </header>
        <PlanPreparationLoading v-if="preparing" :mode="analysisMode || 'individual'" :stage="preparationStage" />
        <div v-else data-plan-content class="plan-content">
        <PlanAnalysisContext v-if="planReady" @browse="openLibrary" />
        <section v-else-if="!showLibrary" class="workflow-entry" aria-labelledby="workflow-entry-title">
          <div class="entry-copy">
            <h2 id="workflow-entry-title">{{ inputReady ? '继续本次干预分析' : '从风险分析开始' }}</h2>
            <p>{{ inputReady ? '数据已就绪。完成风险分析后，可结合本次结果和岗位情况查阅防护与随访措施。' : '录入个人或群体数据，完成风险分析，再结合岗位与暴露因素查阅干预措施。' }}</p>
            <div class="entry-actions">
              <button type="button" class="experience-button" :disabled="startingExperience" @click="beginExperience">{{ startingExperience ? '正在进入体验…' : '一键体验完整流程' }}<el-icon aria-hidden="true"><Right /></el-icon></button>
              <NuxtLink :to="inputReady ? { path: '/risk', query: { mode: inputMode } } : { path: '/datainput', query: { mode: inputMode } }">{{ inputReady ? '继续风险分析' : hasInput ? '继续完善数据' : '录入我的数据' }}</NuxtLink>
            </div>
            <p class="entry-source"><el-icon aria-hidden="true"><DataBoard /></el-icon>体验数据来自 NHANES 公开样本，共 20 人。</p>
            <p v-if="experienceError" class="entry-error" role="alert">{{ experienceError }}</p>
          </div>
          <PlanEntryPath :input-ready="inputReady" />
        </section>

        <section v-if="!showLibrary" class="case-preview" aria-labelledby="case-preview-title">
          <header><div><h2 id="case-preview-title">典型干预案例</h2><p>按岗位查看暴露因素、实施措施和随访安排。</p></div><button type="button" @click="openLibrary">浏览全部 {{ interventionPlans.length }} 个案例 <el-icon aria-hidden="true"><Right /></el-icon></button></header>
          <div class="case-preview-grid">
            <NuxtLink v-for="item in featuredPlans" :key="item.id" v-slot="{ href, navigate }" custom
              :to="{ path: '/plan', query: { ...originQuery, person: item.id } }">
              <a :href="href" class="case-preview-card" :class="item.level" @click="openFeaturedCase($event, navigate)">
                <span class="case-classification">
                  <span class="case-kicker"><span class="level-dot" aria-hidden="true"></span>{{ item.level === 'level1' ? '一级预防' : '二级预防' }}</span>
                  <el-icon class="case-site-icon" aria-hidden="true"><component :is="siteIcons[item.dept]" /></el-icon>
                </span>
                <strong>{{ item.dept }}</strong>
                <span class="site-factors"><span>暴露因素</span><b v-for="symbol in item.factors.split(', ')" :key="symbol">{{ symbol }}</b></span>
                <p>{{ item.recommendationSummary }}</p>
                <span class="case-card-footer">{{ item.id }} · {{ item.workflow.length }} 项措施 <b>查看案例 <el-icon aria-hidden="true"><Right /></el-icon></b></span>
              </a>
            </NuxtLink>
          </div>
        </section>
        <div v-if="causalOrigin" class="handover">
          <span>当前查阅路径 · {{ causalOrigin.label }}</span>
          <NuxtLink :to="{ path: '/causal', query: causalOrigin.back }">返回路径与依据 →</NuxtLink>
        </div>
        <section v-if="showLibrary" id="plan-case-library" class="case-library" tabindex="-1">
        <header class="library-heading"><div><h2>典型干预方案库</h2><p>案例来自独立的岗位档案。措施适用性由专业人员结合实际接触情况确认。</p></div><NuxtLink v-if="!planReady && !causalOrigin" to="/plan">返回体验入口</NuxtLink></header>
        <nav class="workspace-views" :class="{ 'is-coverage': coverage }" aria-label="选择案例视图" @keydown="focusViewLink">
          <NuxtLink :to="{ path: '/plan', query: { ...originQuery, person: selectedPerson.id } }" :aria-current="coverage ? 'false' : 'page'"><el-icon><Document /></el-icon>案例方案详情</NuxtLink>
          <NuxtLink :to="{ path: '/plan', query: { ...originQuery, view: 'coverage' } }" :aria-current="coverage ? 'page' : 'false'"><el-icon><Grid /></el-icon>岗位案例总览</NuxtLink>
        </nav>
        <KeepAlive><InterventionCoverage v-if="coverage" :path-metals="causalOrigin?.metals" @select="selectPerson" /></KeepAlive>
        <div v-if="!coverage" class="plan-workspace">
          <InterventionCasePicker :selected-person="selectedPerson" :last-person="lastPerson" @select="selectPerson" />

          <div class="plan-body" :key="selectedPerson.id">
            <section class="overview" aria-label="当前对象的推荐重点与依据">
              <div class="decision-summary">
                <div class="identification">
                  <span class="level-label" :class="selectedLevel">{{ selectedLevel === 'level2' ? '二级预防' : '一级预防' }}</span>
                  <span class="person-code">案例 {{ selectedPerson.id }}</span>
                  <span>{{ selectedPerson.dept }}</span>
                </div>
                <div class="priority">
                  <div><h2>方案重点</h2><p>{{ selectedPerson.recommendationSummary }}</p></div>
                  <NuxtLink class="report-link" :to="{ path: '/plan/specplan', query: { ...originQuery, person: selectedPerson.id } }">
                    <el-icon><Document /></el-icon>查看案例报告
                  </NuxtLink>
                </div>
                <div class="source-facts"><span><b>暴露因素</b>{{ selectedPerson.factors }}</span><span><b>接触工龄</b>{{ selectedPerson.years }} 年</span></div>
              </div>
              <div class="basis-section">
                <h3>推荐依据</h3>
                <dl class="basis-grid">
                  <div v-for="reason in selectedPerson.basis" :key="reason.label"><dt>{{ reason.label }}</dt><dd>{{ reason.detail }}</dd></div>
                </dl>
              </div>
            </section>

            <nav class="section-jumps" aria-label="本方案内容">
              <button v-for="item in sections" :key="item.id" type="button" @click="goToSection(item.id)">
                <el-icon><component :is="item.icon" /></el-icon>{{ item.label }}
              </button>
            </nav>
            <div id="plan-implementation" class="plan-section" tabindex="-1">
              <InterventionPlanDetails :person="selectedPerson" />
            </div>
            <div id="plan-exposure" class="plan-section" tabindex="-1">
              <ExposureControlReview :factors="selectedPerson.factors" />
            </div>
            <div id="plan-handover" class="plan-section" tabindex="-1">
              <PlanReviewFocus :person="selectedPerson" />
            </div>
          </div>
        </div>
        </section>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, nextTick, onActivated, reactive, ref, watch } from 'vue'
import { ArrowLeft, Collection, DataBoard, Document, Grid, List, OfficeBuilding, Reading, Right, Tools, WindPower } from '@element-plus/icons-vue'
import { getInterventionPlan, interventionPlans, plansByLevel } from '~/utils/interventionPlans'
import { causalPlanOrigin } from '~/utils/causalNavigation'
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import { usePlanPreparation } from '~/composables/usePlanPreparation'
import interventionArt from '~/assets/illustrations/workflow/intervention-plan.svg?no-inline'

useHead({ title: `方案推荐 · ${PRODUCT_SHORT_NAME}` })
const router = useRouter()
const route = useRoute()
const causalOrigin = computed(() => causalPlanOrigin(route.query))
const coverage = computed(() => route.query.view === 'coverage' || Boolean(causalOrigin.value && !getInterventionPlan(route.query.person)))
const totalSteps = interventionPlans.reduce((sum, plan) => sum + plan.workflow.length, 0)
const metalCount = new Set(interventionPlans.flatMap(plan => plan.factors.split(',').map(f => f.trim()))).size
const { planReady, analysisCompletion, analysisMode, inputReady, inputMode, hasInput, startPlanExperience, cancelPlanExperience } = usePredictionState()
const { preparing, stage: preparationStage } = usePlanPreparation({ planReady, analysisCompletion, isPlanRoute: computed(() => route.path.replace(/\/+$/, '') === '/plan') })
const originQuery = computed(() => causalOrigin.value?.origin || (planReady.value ? { from: 'risk', mode: analysisMode.value } : {}))
const showLibrary = computed(() => planReady.value || coverage.value || Boolean(getInterventionPlan(route.query.person)))
const featuredPlans = ['SZ-105', 'SZ-089', 'SZ-402'].map(getInterventionPlan).filter(Boolean)
const siteIcons = { '第一熔炼车间': OfficeBuilding, '原矿粉碎区': Tools, '尾气处理组': WindPower }
const startingExperience = ref(false)
const experienceError = ref('')
onActivated(() => { startingExperience.value = false })
async function beginExperience() {
  if (startingExperience.value) return
  startingExperience.value = true
  experienceError.value = ''
  startPlanExperience()
  try {
    const failure = await router.push({ path: '/risk', query: { mode: 'batch' } })
    if (failure) throw new Error('navigation')
  } catch {
    cancelPlanExperience()
    experienceError.value = '暂时无法进入体验，请重试。'
  } finally { startingExperience.value = false }
}
async function openLibrary() {
  await router.replace({ path: '/plan', query: { ...originQuery.value, view: 'coverage' } })
  await nextTick()
  goToSection('plan-case-library')
}
const selectedLevel = ref('level2')
const lastPerson = reactive({ level2: plansByLevel.level2[0].id, level1: plansByLevel.level1[0].id })
const selectedPerson = computed(() => getInterventionPlan(lastPerson[selectedLevel.value]))
const sections = [
  { id: 'plan-implementation', label: '实施与随访', icon: List },
  { id: 'plan-exposure', label: '现场核查与依据', icon: Reading },
  { id: 'plan-handover', label: '资料与下一步', icon: Collection },
]

function focusViewLink(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const links = Array.from(event.currentTarget.querySelectorAll('a'))
  const index = links.indexOf(event.target)
  if (index < 0) return
  const positions = { ArrowLeft: (index + links.length - 1) % links.length, ArrowRight: (index + 1) % links.length, Home: 0, End: links.length - 1 }
  if (!(event.key in positions)) return
  event.preventDefault()
  links[positions[event.key]].focus()
}
function restoreSelection(id) {
  if (typeof id !== 'string') return
  const person = getInterventionPlan(id)
  if (!person) return
  selectedLevel.value = person.level
  lastPerson[person.level] = person.id
}
watch(() => route.query.person, restoreSelection, { immediate: true })
function selectPerson(id) {
  restoreSelection(id)
  if (coverage.value || route.query.person !== id) return router.replace({ path: '/plan', query: { ...originQuery.value, person: id } })
}
async function openFeaturedCase(event, navigate) {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const failure = await navigate(event)
  if (failure) return
  await nextTick()
  goToSection('plan-case-library')
}
function goToSection(id) {
  const section = document.getElementById(id)
  if (!section) return
  section.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
</script>

<style scoped>
* { box-sizing: border-box; }
.system-layout { display: flex; height: 100vh; overflow: hidden; background: #f5f7fa; color: #202f47; }
.main-content { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100vh; overflow-y: auto; }
.ep-header { position: sticky; top: 0; z-index: 30; flex-shrink: 0; background: #fff; border-bottom: 1px solid #e5edf4; }
.nav-wrapper { min-height: 64px; padding: 16px 32px; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.nav-left { display: flex; align-items: center; gap: 18px; min-width: 0; }
.back-link { display: inline-flex; align-items: center; gap: 8px; color: #647c92; font-size: var(--type-control); text-decoration: none; }
.back-link:hover { color: #287cb9; }
.divider { width: 1px; height: 16px; background: #dfe8f0; }
.page-title-top { font-size: var(--type-subheading); font-weight: var(--weight-bold); }
.header-caption { color: #8a9caf; font-size: var(--type-note); }
.page-container { flex: 1 0 auto; width: 100%; max-width: 1400px; margin: 0 auto; padding: 30px 36px 48px; min-width: 0; box-sizing: border-box; }
.plan-content { display: contents; }
.plan-heading { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px 22px; margin:0 0 24px; }
.plan-intro { display:flex; align-items:center; gap:clamp(12px,1.4vw,22px); min-width:0; }
.plan-art { display:block; flex:none; width:clamp(68px,6vw,90px); height:auto; }
.plan-heading h1 { margin:0; font-size:var(--type-title); font-weight:var(--weight-bold); color:#17293f; letter-spacing:normal; line-height:var(--leading-heading); }
.plan-heading p { margin:5px 0 0; color:#566577; font-size:var(--type-body); line-height:var(--leading-body); }
.scope-counts { display:flex; margin:0; }
.scope-counts div { display:grid; padding:0 17px; border-inline-start:1px solid #d7e1e9; }
.scope-counts dt { margin-top:3px; color:#596a79; font-size:var(--type-caption); }
.scope-counts dd { order:-1; margin:0; font-size:26px; line-height:1.1; color:#223a50; font-weight:var(--weight-semibold); font-variant-numeric:tabular-nums; }
.workspace-views { position:relative; isolation:isolate; display:inline-grid; grid-template-columns:repeat(2,minmax(0,1fr)); max-width:100%; padding:4px; gap:0; margin:0 0 18px; border:1px solid #d7e1e8; border-radius:12px; background:#eaf0f4; }
.workspace-views::before { position:absolute; z-index:-1; content:''; inset:4px auto 4px 4px; width:calc((100% - 8px)/2); border-radius:8px; background:#fff; box-shadow:0 1px 4px #18394f24; transition:transform .2s ease; }
.workspace-views.is-coverage::before { transform:translateX(100%); }
.workspace-views a { display:flex; align-items:center; justify-content:center; gap:7px; min-height:38px; padding:4px 15px; color:#536876; border-radius:8px; font-weight:var(--weight-semibold); font-size:var(--type-control); text-decoration:none; }
.workspace-views a[aria-current="page"] { color:#174f68; }
@media (prefers-reduced-motion: reduce) { .workspace-views::before { transition:none; } }
.handover { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 12px 0 0; padding: 10px 14px; line-height: 1.6; background: #e9f4f0; color: #205f51; font-size: var(--type-caption); }
.handover a { font-weight: var(--weight-semibold); color: inherit; }
.workflow-entry { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(282px,.92fr); align-items:stretch; margin:0 0 clamp(26px,3vw,44px); overflow:hidden; border:1px solid #d4dee7; border-radius:18px; background:white; box-shadow:0 7px 25px #17364d07; }
.entry-copy { padding:clamp(24px,3vw,44px); align-self:center; min-width:0; }
.entry-copy h2 { margin:0 0 12px; color:#1a2f45; font-size:var(--type-section); font-weight:var(--weight-bold); line-height:var(--leading-heading); letter-spacing:normal; }
.entry-copy p { margin:0; max-width:46ch; color:#536475; font-size:var(--type-body); line-height:var(--leading-body); }
.entry-actions { display:flex; flex-wrap:wrap; align-items:center; gap:9px; margin:22px 0 13px; }
.experience-button,.entry-actions a { display:inline-flex; align-items:center; justify-content:center; gap:9px; min-height:44px; padding:9px 16px; border:1px solid transparent; border-radius:8px; font:inherit; font-size:var(--type-control); font-weight:var(--weight-semibold); line-height:1.5; text-decoration:none; cursor:pointer; }
.experience-button { color:white; background:#205d9a; }
.experience-button:hover { background:#174b80; }
.experience-button:disabled { opacity:.65; cursor:wait; }
.entry-actions a { background:#fff; border-color:#cfdae4; color:#274761; }
.entry-actions a:hover { border-color:#91abc1; background:#f4f8fb; }
.entry-copy .entry-source { display:flex; align-items:baseline; gap:6px; color:#5b6c7c; font-size:var(--type-caption); }
.entry-copy .entry-source .el-icon { align-self:center; }
.entry-copy .entry-error { color:#a63737; margin-top:8px; }
.case-preview > header,.library-heading { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px 18px; margin:0 0 16px; }
.case-preview h2,.library-heading h2 { margin:0 0 5px; font-size:var(--type-section); color:#1d3247; font-weight:var(--weight-bold); letter-spacing:normal; }
.case-preview header p,.library-heading p { margin:0; font-size:var(--type-body); line-height:var(--leading-body); color:#596c7f; }
.case-preview header button,.library-heading a { display:inline-flex; align-items:center; gap:6px; font:inherit; font-weight:var(--weight-semibold); font-size:var(--type-control); color:#275a86; padding:8px 0; border:0; background:none; cursor:pointer; text-decoration:none; }
.case-preview-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); border:1px solid #cfdae3; border-radius:15px; background:white; }
.case-preview-card { --case-ink:#83532a; --case-wash:#fbf1e4; --case-line:#decbb1; display:flex; flex-direction:column; position:relative; min-width:0; padding:clamp(18px,1.6vw,26px); color:#20374a; text-align:left; text-decoration:none; background:linear-gradient(172deg,var(--case-wash),white 48%); font:inherit; transition:box-shadow .18s; }
.case-preview-card:first-child { border-radius:14px 0 0 14px; }
.case-preview-card:last-child { border-radius:0 14px 14px 0; }
.case-preview-card + .case-preview-card { border-inline-start:1px solid #d1dfe5; }
.case-preview-card.level1 { --case-ink:#28665b; --case-wash:#eaf4ef; --case-line:#bfd4cb; }
.case-preview-card:focus-visible { z-index:1; }
.case-preview-card:hover { box-shadow:inset 0 -3px var(--case-ink); }
.case-classification { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; }
.case-kicker { display:flex; align-items:center; gap:6px; color:var(--case-ink); font-size:var(--type-caption); font-weight:var(--weight-semibold); }
.level-dot { width:7px; height:7px; border:1.5px solid currentColor; border-radius:50%; }
.level2 .level-dot { background:currentColor; }
.case-site-icon { width:30px; height:30px; color:var(--case-ink); font-size:22px; }
.case-preview-card > strong { font-size:var(--type-subheading); font-weight:var(--weight-bold); line-height:var(--leading-heading); letter-spacing:normal; }
.site-factors { display:flex; align-items:center; gap:5px; margin:10px 0; color:#506577; font-size:var(--type-caption); }
.site-factors b { min-width:26px; padding:1px 5px; color:var(--case-ink); border:1px solid var(--case-line); border-radius:5px; background:white; font-size:var(--type-caption); font-weight:var(--weight-semibold); text-align:center; }
.case-preview-card p { margin:0 0 16px; font-size:var(--type-body); line-height:var(--leading-body); color:#506477; }
.case-card-footer { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:5px; padding-top:13px; border-top:1px solid #e4ebf0; margin-top:auto; font-size:var(--type-caption); color:#607284; font-variant-numeric:tabular-nums; }
.case-card-footer b { display:inline-flex; align-items:center; gap:4px; font-size:var(--type-control); color:#2d628e; font-weight:var(--weight-semibold); }
.case-library { scroll-margin-top:78px; outline-offset:4px; }
.case-library:focus:not(:focus-visible) { outline:none; }
.library-heading a:hover,.case-preview header button:hover { text-decoration: underline; }
.page-container :is(button,a,select):focus-visible { outline: 3px solid #85b8dc; outline-offset: 3px; }
.plan-workspace { display: grid; grid-template-columns: clamp(216px, 20vw, 256px) minmax(0, 1fr); align-items: start; gap: 18px; }
.person-code { font-variant-numeric:tabular-nums; letter-spacing:.045em; }
.plan-body { min-width: 0; }
.overview { border: 1px solid #cdd9e4; border-radius: 12px; overflow: hidden; background: #fff; }
.decision-summary { padding: 20px 23px 15px; color: white; background: linear-gradient(110deg,#203453 15%,#304d71); }
.identification, .source-facts { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; font-size: var(--type-caption); }
.identification { color: #e7eff8; }
.level-label { font-weight: var(--weight-bold); font-size: var(--type-caption); padding: 3px 8px; border-radius: 4px; }
.level-label.level2 { color: #6b3e16; background: #ffdfad; }
.level-label.level1 { color: #13564c; background: #c2eee0; }
.person-code { font-weight: var(--weight-bold); color: #fff; }
.priority { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin: 15px 0; }
.priority h2 { font-size: var(--type-caption); color: #bed4ee; font-weight: var(--weight-semibold); margin: 0 0 5px; }
.priority p { margin: 0; font-size: var(--type-section); line-height: var(--leading-heading); font-weight: var(--weight-semibold); text-wrap: pretty; }
.report-link { color: #233b59; background: #fff; display: inline-flex; flex: none; align-items: center; gap: 6px; text-decoration: none; font-weight: var(--weight-semibold); font-size: var(--type-control); border-radius: 6px; padding: 9px 12px; }
.report-link:hover { background: #e7eff9; }
.source-facts { padding-top: 11px; border-top: 1px solid #ffffff38; }
.source-facts b { margin-right: 6px; color: #bdd2e6; font-size: var(--type-caption); font-weight: var(--weight-medium); }
.basis-section { padding: 15px 23px 18px; }
.basis-section h3 { margin: 0 0 10px; color: #233955; font-size: var(--type-subheading); font-weight: var(--weight-bold); }
.basis-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(150px,1fr)); gap: 10px 18px; margin: 0; }
.basis-grid div { padding-inline-start: 10px; border-inline-start: 2px solid #9dbeb9; }
.basis-grid dt { color: #2e5755; font-size: var(--type-caption); font-weight: var(--weight-semibold); }
.basis-grid dd { color: #42576c; font-size: var(--type-body); line-height: var(--leading-body); margin: 3px 0 0; overflow-wrap: anywhere; }
.section-jumps { display: flex; align-items: stretch; gap: 5px; flex-wrap: wrap; margin: 13px 0; }
.section-jumps button { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border-radius: 5px; font-size: var(--type-control); color: #3a506a; background: #e9eff5; cursor: pointer; }
.section-jumps button:hover { background: #dbe6f2; }
.plan-section { scroll-margin-top: 78px; min-width: 0; margin-bottom: 18px; }
@media (max-width: 1100px) { .plan-workspace { grid-template-columns: 204px minmax(0,1fr); gap: 12px; } }
@media (max-width: 760px) {
  .workflow-entry { grid-template-columns:1fr; }
  .entry-copy { padding:22px 20px; }
  .case-preview-grid { grid-template-columns:1fr; }
  .case-preview-card:first-child { border-radius:14px 14px 0 0; }
  .case-preview-card:last-child { border-radius:0 0 14px 14px; }
  .case-preview-card + .case-preview-card { border-inline-start:0; border-top:1px solid #d1dfe5; }
  .case-preview-card { padding:16px 18px; }
  .case-classification { margin-bottom:9px; }
  .case-preview-card p { margin-bottom:12px; }
  .plan-workspace { display: block; }
  .plan-heading { gap:12px; margin-bottom:18px; }
  .plan-art { width: 68px; }
  .scope-counts { gap: 12px; }
  .scope-counts div { display: flex; align-items: baseline; gap: 4px; padding: 0; border: 0; }
  .scope-counts dd { font-size: 17px; }
  .decision-summary { padding: 15px; }
  .priority { display: grid; gap: 10px; margin: 10px 0; }
  .report-link { justify-self: start; }
  .basis-section { padding: 13px 15px; }
  .basis-grid { grid-template-columns: 1fr; }
  .section-jumps { gap: 4px; }
  .section-jumps button { padding: 8px 6px; }
  .plan-section { scroll-margin-top: 72px; }
}
</style>
