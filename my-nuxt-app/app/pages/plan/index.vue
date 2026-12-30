<template>
  <div class="system-layout" :class="{ 'plan-clinic': clinical }">
    <Sidebar default-active="5" />
    <main class="main-content">
      <WorkspaceHeader v-if="clinical" title="方案推荐">
        <template #start>
          <NuxtLink to="/workbench"><el-icon><ArrowLeft /></el-icon>工作台</NuxtLink>
        </template>
        <NuxtLink to="/reports" class="compact-action" aria-label="报告中心" title="报告中心"><el-icon><Document /></el-icon><span>报告中心</span></NuxtLink>
      </WorkspaceHeader>
      <header class="ep-header">
        <div class="nav-wrapper">
          <div class="nav-left">
            <NuxtLink :to="clinical?'/workbench':'/'" class="back-link"><el-icon><ArrowLeft /></el-icon>{{clinical?'工作台':'系统首页'}}</NuxtLink>
            <span class="divider" aria-hidden="true"></span>
            <span class="page-title-top">方案推荐</span>
          </div>
          <NuxtLink v-if="clinical" to="/reports" class="back-link">报告中心 <el-icon><ArrowRight/></el-icon></NuxtLink>
        </div>
      </header>

      <div class="page-container workflow-page-container">
        <PipelineSteps v-if="!staticPreview" :current="planReady ? 4 : inputReady ? 3 : 1" :completed="planReady ? 3 : inputReady ? 2 : 0" />
        <header v-if="!clinical || staticPreview || planReady" class="plan-heading">
          <div class="plan-intro">
            <img v-if="!clinical" class="plan-art" data-platform-art="intervention-plan" :src="interventionArt" alt="" width="108" height="72">
            <div><h1>干预方案推荐</h1><p>衔接数据与风险分析，规划岗位防护、健康随访与交接安排。</p></div>
          </div>
          <dl v-if="!clinical || !planReady" class="scope-counts" aria-label="方案库覆盖范围">
            <div><dt>典型方案</dt><dd>{{ interventionPlans.length }}</dd></div>
            <div><dt>措施安排</dt><dd>{{ totalSteps }}</dd></div>
            <div><dt>暴露因素</dt><dd>{{ metalCount }}</dd></div>
          </dl>
        </header>
        <PlanPreparationLoading v-if="preparing" :mode="analysisMode || 'individual'" :stage="preparationStage" />
        <div v-else data-plan-content class="plan-content">
        <ClinicalDraft v-if="clinical && planReady"/>
        <PlanAnalysisContext v-else-if="planReady" @browse="openLibrary" />
        <section v-else-if="!staticPreview" class="workflow-entry" aria-labelledby="workflow-entry-title">
          <div class="entry-copy">
            <h1 v-if="clinical" id="workflow-entry-title">干预方案推荐</h1>
            <span v-else class="entry-eyebrow">从分析到行动</span>
            <h2 v-if="!clinical" id="workflow-entry-title">{{ inputReady ? '完成风险分析，继续制定干预安排' : '先了解暴露与健康状况，再进入方案推荐' }}</h2>
            <p v-if="clinical" class="entry-lead">{{ inputReady ? '数据已就绪。完成风险分析后，结合岗位条件确定防护措施和随访安排。' : '结合风险分析与岗位暴露，制定防护措施、随访安排与复核清单。' }}</p>
            <p v-else>{{ inputReady ? '本次数据已准备好。完成分析后，这里将接入当前对象与结果摘要，供你结合岗位情况查阅适用措施。' : '从数据接入开始，完成风险分析后进入本次干预工作台。也可以使用准备好的公开数据，体验完整流程。' }}</p>
            <div class="entry-actions">
              <button type="button" class="experience-button" :disabled="startingExperience" @click="beginExperience"><el-icon><VideoPlay v-if="clinical"/><CircleCheck v-else /></el-icon>{{ startingExperience ? '正在进入体验…' : '一键体验完整流程' }}</button>
              <NuxtLink :to="inputReady ? { path: '/risk', query: { mode: inputMode } } : { path: '/datainput', query: { mode: inputMode } }">{{ inputReady ? '继续风险分析' : hasInput ? '继续完善数据' : '录入我的数据' }} →</NuxtLink>
            </div>
            <p class="entry-source">体验使用风险分析页同一批 20 人 NHANES 公开数据，实时完成导入与模型分析。</p>
            <p v-if="experienceError" class="entry-error" role="alert">{{ experienceError }}</p>
          </div>
          <PulseRibbon v-if="clinical" class="entry-heart" />
          <ol class="entry-path" aria-label="体验流程">
            <li :class="{ done: inputReady }"><span><el-icon v-if="clinical"><CircleCheck v-if="inputReady"/><Document v-else /></el-icon><template v-else>{{ inputReady ? '✓' : '01' }}</template></span><div><strong>接入数据</strong><small>核对字段、样本与单位</small></div></li>
            <li><span><el-icon v-if="clinical"><DataAnalysis/></el-icon><template v-else>02</template></span><div><strong>完成风险分析</strong><small>查看指标估计与分析依据</small></div></li>
            <li><span><el-icon v-if="clinical"><FirstAidKit/></el-icon><template v-else>03</template></span><div><strong>进入方案推荐</strong><small>结合结果安排防护与随访</small></div></li>
          </ol>
        </section>

        <section class="bp-entry" aria-labelledby="bp-heading">
          <div>
            <span class="bp-context"><svg v-if="clinical" viewBox="0 0 26 24" width="24" height="22" fill="none" aria-hidden="true"><path d="M1 13h5l3-9 5 16 4-12 2 5h5" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>铅镉复合暴露 · 12 周模拟随访</span>
            <h2 id="bp-heading">高血压专项干预方案</h2>
            <p>查看个人用药与血压变化，或对照群体分层管理和复评名单。案例使用独立的归档数据。</p>
          </div>
          <div class="bp-links">
            <NuxtLink v-if="clinical" to="/assessment?scope=group" class="bp-profile">专项档案<el-icon><ArrowRight/></el-icon></NuxtLink>
            <NuxtLink to="/plan/hypertension"><el-icon><User /></el-icon>个人方案</NuxtLink>
            <NuxtLink to="/plan/hypertension?scope=group"><el-icon><OfficeBuilding /></el-icon>群体方案</NuxtLink>
          </div>
        </section>
        <section v-if="!showLibrary" class="case-preview" aria-labelledby="case-preview-title">
          <header><div><h2 id="case-preview-title">典型干预案例</h2><p v-if="clinical && !planReady">{{ interventionPlans.length }} 个独立案例，涵盖 {{ metalCount }} 种暴露因素和 {{ totalSteps }} 项干预措施。</p><p v-else>这些职业案例独立于本次分析，供查阅相应岗位的防护措施及随访安排。</p></div><button type="button" @click="openLibrary">浏览全部 {{ interventionPlans.length }} 个案例 →</button></header>
          <div class="case-preview-grid">
            <button v-for="item in featuredPlans" :key="item.id" type="button" class="case-preview-card" :class="item.level" @click="selectPerson(item.id)">
              <span class="case-kicker">{{ item.level === 'level1' ? '一级预防' : '二级预防' }} · {{ item.factors }}</span>
              <strong>{{ item.dept }}</strong><p>{{ item.recommendationSummary }}</p>
              <span class="case-card-footer">{{ item.id }} · {{ item.workflow.length }} 项措施 <b>查看案例 →</b></span>
            </button>
          </div>
        </section>
        <div v-if="causalOrigin" class="handover">
          <span>当前查阅路径 · {{ causalOrigin.label }}</span>
          <NuxtLink :to="{ path: '/causal', query: causalOrigin.back }">返回路径与依据 →</NuxtLink>
        </div>
        <section v-if="showLibrary" id="plan-case-library" class="case-library" tabindex="-1">
        <header class="library-heading"><div><h2>典型干预方案库</h2><p><template v-if="clinical && !planReady">{{ interventionPlans.length }} 个独立案例，涵盖 {{ metalCount }} 种暴露因素和 {{ totalSteps }} 项干预措施。</template>请由专业人员结合分析结果与实际岗位情况确认适用措施。</p></div><NuxtLink v-if="!planReady && !causalOrigin" to="/plan">返回体验入口</NuxtLink></header>
        <nav class="workspace-views" aria-label="选择案例视图">
          <NuxtLink :to="{ path: '/plan', query: { ...originQuery, person: selectedPerson.id } }" :aria-current="coverage ? 'false' : 'page'"><el-icon><Document /></el-icon>案例方案详情</NuxtLink>
          <NuxtLink :to="{ path: '/plan', query: { ...originQuery, view: 'coverage' } }" :aria-current="coverage ? 'page' : 'false'"><el-icon><Grid /></el-icon>岗位案例总览</NuxtLink>
        </nav>
        <KeepAlive><InterventionCoverage v-if="coverage" :path-metals="causalOrigin?.metals" @select="selectPerson" /></KeepAlive>
        <div v-if="!coverage" class="plan-workspace">
          <aside class="person-picker" aria-label="选择干预对象">
            <h2>案例对象</h2>
            <div class="levels" role="group" aria-label="选择预防层级">
              <button type="button" class="level-secondary" :aria-pressed="selectedLevel === 'level2'" @click="selectPerson(lastPerson.level2)">
                <el-icon><FirstAidKit /></el-icon>二级预防
              </button>
              <button type="button" class="level-primary" :aria-pressed="selectedLevel === 'level1'" @click="selectPerson(lastPerson.level1)">
                <el-icon><Sunny /></el-icon>一级预防
              </button>
            </div>
            <div class="roster" role="group" aria-label="按编号选择干预对象">
              <button v-for="person in currentPersons" :key="person.id" type="button"
                :aria-pressed="selectedPerson.id === person.id" @click="selectPerson(person.id)">
                <span><strong>{{ person.id }}</strong><small>{{ person.dept }}</small></span>
                <el-icon v-if="selectedPerson.id === person.id"><CircleCheck /></el-icon>
              </button>
            </div>
            <label class="mobile-picker"><span>对象编号</span>
              <select :value="selectedPerson.id" @change="selectPerson($event.target.value)">
                <option v-for="person in currentPersons" :key="person.id" :value="person.id">{{ person.id }} · {{ person.dept }}</option>
              </select>
            </label>
          </aside>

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
import { ArrowLeft, ArrowRight, CircleCheck, VideoPlay, DataAnalysis, Collection, Document, FirstAidKit, Grid, List, Reading, Sunny, User, OfficeBuilding } from '@element-plus/icons-vue'
import { getInterventionPlan, interventionPlans, plansByLevel } from '~/utils/interventionPlans'
import { causalPlanOrigin } from '~/utils/causalNavigation'
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import { usePlanPreparation } from '~/composables/usePlanPreparation'
import interventionArt from '~/assets/illustrations/workflow/intervention-plan.svg?no-inline'

useHead({ title: `方案推荐 · ${PRODUCT_SHORT_NAME}` })
const router = useRouter()
const route = useRoute()
const clinical = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const staticPreview = String(useRuntimeConfig().public.staticPlanPreview) === 'true'
const causalOrigin = computed(() => causalPlanOrigin(route.query))
const coverage = computed(() => route.query.view === 'coverage' || Boolean(causalOrigin.value && !getInterventionPlan(route.query.person)))
const totalSteps = interventionPlans.reduce((sum, plan) => sum + plan.workflow.length, 0)
const metalCount = new Set(interventionPlans.flatMap(plan => plan.factors.split(',').map(f => f.trim()))).size
const { planReady, analysisCompletion, analysisMode, inputReady, inputMode, hasInput, startPlanExperience, cancelPlanExperience } = usePredictionState()
const { preparing, stage: preparationStage } = usePlanPreparation({ planReady, analysisCompletion, isPlanRoute: computed(() => route.path.replace(/\/+$/, '') === '/plan') })
const originQuery = computed(() => causalOrigin.value?.origin || (planReady.value ? { from: 'risk', mode: analysisMode.value } : {}))
const showLibrary = computed(() => (!clinical && planReady.value) || coverage.value || Boolean(getInterventionPlan(route.query.person)))
const featuredPlans = ['SZ-105', 'SZ-089', 'SZ-402'].map(getInterventionPlan).filter(Boolean)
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
const currentPersons = computed(() => plansByLevel[selectedLevel.value])
const selectedPerson = computed(() => getInterventionPlan(lastPerson[selectedLevel.value]))
const sections = [
  { id: 'plan-implementation', label: '实施与随访', icon: List },
  { id: 'plan-exposure', label: '现场核查与依据', icon: Reading },
  { id: 'plan-handover', label: '资料与下一步', icon: Collection },
]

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
  if (coverage.value || route.query.person !== id) router.replace({ path: '/plan', query: { ...originQuery.value, person: id } })
}
function goToSection(id) {
  const section = document.getElementById(id)
  if (!section) return
  section.focus({ preventScroll: true })
  section.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
</script>

<style scoped>
.clinical-preview .plan-heading { margin: 0 0 20px; }
.clinical-preview .plan-heading h1 { font-size:clamp(24px,2.1vw,30px); line-height:1.4; }
.clinical-preview .plan-heading p { font-size:14px; margin-top:5px; }




* { box-sizing: border-box; }
.system-layout { display: flex; height: 100vh; overflow: hidden; background: #f5f7fa; color: #202f47; }
.main-content { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100vh; overflow-y: auto; }
.ep-header { position: sticky; top: 0; z-index: 30; flex-shrink: 0; background: #fff; border-bottom: 1px solid #e5edf4; }
.nav-wrapper { min-height: 64px; padding: 16px 32px; display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.nav-left { display: flex; align-items: center; gap: 18px; min-width: 0; }
.back-link { display: inline-flex; align-items: center; gap: 8px; color: #647c92; font-size: 13px; text-decoration: none; }
.back-link:hover { color: #287cb9; }
.divider { width: 1px; height: 16px; background: #dfe8f0; }
.page-title-top { font-size: 15px; font-weight: 700; }
.header-caption { color: #8a9caf; font-size: 12px; }
.page-container { flex: 1 0 auto; width: 100%; max-width: 1400px; margin: 0 auto; padding: 30px 36px 48px; min-width: 0; box-sizing: border-box; }
.plan-content { display: contents; }
.bp-entry { display:flex; align-items:center; justify-content:space-between; gap:18px; flex-wrap:wrap; padding:clamp(18px,2vw,30px); margin:16px 0 28px; border-radius:16px; border:1px solid #cddff2; background:linear-gradient(110deg,#f8fbff,#eaf3ff); }
.bp-entry span { color:#235b9f; font-size:13px; font-weight:600; }
.bp-entry h2 { margin:7px 0; font-size:22px; font-weight:700; color:#173559; }
.bp-entry p { color:#526881; font-size:14px; line-height:1.75; max-width:46em; }
.bp-links { display:flex; flex-wrap:wrap; gap:10px; }
.bp-links a { display:flex; align-items:center; gap:8px; padding:11px 16px; font-size:14px; font-weight:600; background:white; color:#1c4d9b; border:1px solid #bdd2ee; border-radius:9px; text-decoration:none; }
.bp-links a:first-child { color:white; background:#2659ba; border-color:#2659ba; }
.bp-links a:hover { box-shadow:0 2px 10px #203e7321; }
.plan-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; }
.plan-intro { display: flex; align-items: center; gap: clamp(12px, 1.4vw, 22px); }
.plan-art { display: block; flex: none; width: clamp(74px, 7.5vw, 108px); height: auto; }
.plan-heading h1 { margin: 0; color: #172c46; font-size: 25px; font-weight: 750; }
.plan-heading p { margin: 0; color: #536578; font-size: 12px; line-height: 1.6; }
.scope-counts { display: flex; margin: 0; }
.scope-counts div { display: grid; padding: 0 14px; border-inline-start: 1px solid #d3dfe8; }
.scope-counts dt { color: #556b7c; font-size: 12px; }
.scope-counts dd { order: -1; margin: 0; font-size: 23px; line-height: 1.15; color: #274b66; font-weight: 700; font-variant-numeric: tabular-nums; }
.workspace-views { display: flex; gap: 20px; margin: 12px 0 16px; border-bottom: 1px solid #d4dee9; }
.workspace-views a { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; border-bottom: 3px solid transparent; padding: 9px 1px; color: #546677; font-size: 14px; font-weight: 600; }
.workspace-views a[aria-current="page"] { color: #253f75; border-color: #355892; }
.handover { display: flex; flex-wrap: wrap; gap: 6px 16px; margin: 12px 0 0; padding: 10px 14px; line-height: 1.6; background: #e9f4f0; color: #205f51; font-size: 13px; }
.handover a { font-weight: 650; color: inherit; }
.workflow-entry { display: grid; grid-template-columns: minmax(0,1.6fr) minmax(230px,1fr); gap: 34px; padding: 28px; margin: 0 0 28px; border: 1px solid #ccdce8; border-radius: 14px; background: linear-gradient(110deg,#fff 35%,#f0f6fb); }
.entry-eyebrow { color: #367295; font-size: 12px; font-weight: 700; }
.entry-copy h2 { color: #223c58; font-size: clamp(20px,1.65vw,25px); line-height: 1.45; margin: 9px 0 12px; }
.entry-copy p { margin: 0; color: #536b80; font-size: 13px; line-height: 1.8; max-width: 650px; }
.entry-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 15px; margin: 21px 0 13px; }
.experience-button { display: inline-flex; align-items: center; gap: 8px; padding: 11px 16px; border: 1px solid #254b7b; border-radius: 7px; background: #294f7e; color: #fff; font: inherit; font-size: 14px; font-weight: 650; cursor: pointer; box-shadow: 0 3px 8px #2b4c7014; }
.experience-button:hover { background: #1f406a; }
.experience-button:disabled { opacity: .65; cursor: wait; }
.entry-actions a { color: #365f83; text-decoration: none; font-size: 13px; font-weight: 650; }
.entry-copy .entry-source { color: #697d8e; font-size: 11px; }
.entry-copy .entry-error { color: #a63737; margin-top: 8px; }
.entry-path { display: grid; align-content: center; gap: 0; list-style: none; margin: 0; padding: 0 0 0 28px; border-left: 1px solid #dce6ee; }
.entry-path li { display: flex; gap: 12px; align-items: center; padding: 13px 0; }
.entry-path li > span { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid #d5e1ed; background: #fff; border-radius: 10px; color: #527592; font-size: 12px; font-weight: 700; }
.entry-path li.done > span { background: #e5f2ed; color: #27745f; border-color: #b1d5c8; }
.entry-path strong,.entry-path small { display: block; }
.entry-path strong { font-size: 13px; color: #324d66; }
.entry-path small { font-size: 12px; color: #687c90; margin-top: 4px; }
.case-preview > header,.library-heading { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin: 0 0 15px; }
.case-preview h2,.library-heading h2 { margin: 0 0 6px; font-size: 19px; color: #2d435a; }
.case-preview header p,.library-heading p { margin: 0; font-size: 12px; line-height: 1.7; color: #61758a; }
.case-preview header button,.library-heading a { font: inherit; font-size: 12px; color: #375d83; padding: 6px 0; border: 0; background: none; cursor: pointer; text-decoration: none; }
.case-preview-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 16px; }
.case-preview-card { display: flex; flex-direction: column; text-align: left; padding: 20px; border: 1px solid #d7e1e9; border-top: 3px solid #bc986e; border-radius: 11px; color: #2c435b; background: #fff; font: inherit; cursor: pointer; transition: border-color .15s,box-shadow .15s; }
.case-preview-card.level1 { border-top-color: #79a89c; }
.case-preview-card:hover { border-color: #9cb1c7; box-shadow: 0 5px 18px #2139510c; }
.case-kicker { font-size: 11px; color: #88633a; margin-bottom: 12px; }
.level1 .case-kicker { color: #277663; }
.case-preview-card > strong { font-size: 16px; margin-bottom: 8px; }
.case-preview-card p { font-size: 12px; line-height: 1.8; color: #5f7384; margin: 0 0 18px; }
.case-card-footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 13px; border-top: 1px solid #e4ebf0; font-size: 11px; color: #748697; }
.case-card-footer b { color: #365f80; font-weight: 600; }
.case-library { scroll-margin-top: 78px; }
.entry-actions a:hover,.library-heading a:hover { text-decoration: underline; }
.experience-button:focus-visible,.case-preview button:focus-visible { outline: 3px solid #85b8dc; outline-offset: 3px; }
.plan-workspace { display: grid; grid-template-columns: clamp(168px, 15vw, 218px) minmax(0, 1fr); align-items: start; gap: 18px; }
.person-picker { position: sticky; top: 78px; border: 1px solid #d8e1e9; background: #fff; border-radius: 12px; padding: 16px 10px 10px; }
.person-picker h2 { margin: 0 6px 13px; color: #263b55; font-size: 16px; font-weight: 700; }
.levels { display: grid; gap: 5px; padding-bottom: 12px; margin: 0 3px 6px; border-bottom: 1px solid #e0e6ed; }
.levels button { display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 5px 11px; border: 1px solid #e0e5e9; border-inline-start: 3px solid var(--accent); border-radius: 5px; background: #fff; color: var(--accent); font-size: 13px; font-weight: 650; cursor: pointer; }
.levels button[aria-pressed="true"] { background: var(--tint); border-color: var(--accent); }
.levels button[aria-pressed="true"]::after { content: '✓'; margin-left: auto; }
.level-primary { --accent: #14695c; --tint: #eaf6f1; }
.level-secondary { --accent: #975526; --tint: #fbf1e7; }
.roster { display: grid; gap: 3px; }
.roster button { display: flex; align-items: center; justify-content: space-between; text-align: left; min-height: 51px; background: transparent; color: #253a51; padding: 7px 12px; border: 1px solid transparent; border-inline-start: 3px solid transparent; border-radius: 5px; cursor: pointer; }
.roster strong,.roster small { display: block; }
.roster strong,.person-code { font-variant-numeric: tabular-nums; letter-spacing: .045em; }
.roster strong { font-size: 14px; }
.roster small { font-size: 12px; color: #586a7a; margin-top: 2px; }
.roster button[aria-pressed="true"] { background: #edf0fa; border-inline-start-color: #475b95; color: #283e77; }
.roster button:hover { background: #f1f5f9; }
.mobile-picker { display: none; }
.plan-body { min-width: 0; }
.overview { border: 1px solid #cdd9e4; border-radius: 12px; overflow: hidden; background: #fff; }
.decision-summary { padding: 20px 23px 15px; color: white; background: linear-gradient(110deg,#203453 15%,#304d71); }
.identification, .source-facts { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 14px; font-size: 13px; }
.identification { color: #e7eff8; }
.level-label { font-weight: 700; font-size: 12px; padding: 3px 8px; border-radius: 4px; }
.level-label.level2 { color: #6b3e16; background: #ffdfad; }
.level-label.level1 { color: #13564c; background: #c2eee0; }
.person-code { font-weight: 700; color: #fff; }
.priority { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin: 15px 0; }
.priority h2 { font-size: 12px; color: #bed4ee; font-weight: 650; margin: 0 0 5px; }
.priority p { margin: 0; font-size: clamp(18px,1.4vw,23px); line-height: 1.5; font-weight: 650; text-wrap: pretty; }
.report-link { color: #233b59; background: #fff; display: inline-flex; flex: none; align-items: center; gap: 6px; text-decoration: none; font-weight: 650; font-size: 13px; border-radius: 6px; padding: 9px 12px; }
.report-link:hover { background: #e7eff9; }
.source-facts { padding-top: 11px; border-top: 1px solid #ffffff38; }
.source-facts b { margin-right: 6px; color: #bdd2e6; font-size: 12px; font-weight: 500; }
.basis-section { padding: 15px 23px 18px; }
.basis-section h3 { margin: 0 0 10px; color: #233955; font-size: 15px; font-weight: 700; }
.basis-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(150px,1fr)); gap: 10px 18px; margin: 0; }
.basis-grid div { padding-inline-start: 10px; border-inline-start: 2px solid #9dbeb9; }
.basis-grid dt { color: #2e5755; font-size: 13px; font-weight: 650; }
.basis-grid dd { color: #42576c; font-size: 13px; line-height: 1.65; margin: 3px 0 0; overflow-wrap: anywhere; }
.section-jumps { display: flex; align-items: stretch; gap: 5px; flex-wrap: wrap; margin: 13px 0; }
.section-jumps button { display: inline-flex; align-items: center; gap: 6px; padding: 7px 11px; border-radius: 5px; font-size: 13px; color: #3a506a; background: #e9eff5; cursor: pointer; }
.section-jumps button:hover { background: #dbe6f2; }
.plan-section { scroll-margin-top: 78px; min-width: 0; margin-bottom: 18px; }
@media (max-width: 1100px) { .plan-workspace { grid-template-columns: 164px minmax(0,1fr); gap: 12px; } }
@media (max-width: 760px) {
  .workflow-entry { grid-template-columns: 1fr; padding: 20px 16px; gap: 16px; }
  .entry-path { border-left: 0; border-top: 1px solid #dce6ee; padding: 10px 0 0; }
  .entry-path li { padding: 8px 0; }
  .case-preview-grid { grid-template-columns: 1fr; gap: 12px; }
  .case-preview-card { padding: 18px; }
  .plan-workspace { display: block; }
  .plan-heading { margin-bottom: 12px; }
  .plan-art { width: 68px; }
  .scope-counts { gap: 12px; }
  .scope-counts div { display: flex; align-items: baseline; gap: 4px; padding: 0; border: 0; }
  .scope-counts dd { font-size: 17px; }
  .plan-heading h1 { font-size: 21px; }
  .person-picker { position: static; display: flex; flex-wrap: wrap; gap: 7px 12px; align-items: center; padding: 10px 12px; margin-bottom: 12px; }
  .person-picker h2, .roster { display: none; }
  .levels { grid-template-columns: repeat(2,minmax(0,1fr)); padding: 0; margin: 0; border: 0; flex: 1 1 210px; }
  .levels button { min-height: 38px; padding-inline: 8px; }
  .mobile-picker { display: flex; align-items: center; font-size: 12px; gap: 8px; flex: 1 1 210px; }
  .mobile-picker select { min-width: 0; min-height: 40px; flex: 1; border: 1px solid #afc0cd; border-radius: 5px; background: white; padding: 4px 7px; color: #263f5b; font: inherit; }
  .decision-summary { padding: 15px; }
  .priority { display: grid; gap: 10px; margin: 10px 0; }
  .report-link { justify-self: start; }
  .basis-section { padding: 13px 15px; }
  .basis-grid { grid-template-columns: 1fr; }
  .section-jumps { gap: 4px; }
  .section-jumps button { padding: 8px 6px; font-size: 12px; }
  .plan-section { scroll-margin-top: 72px; }
}
</style>

<style scoped src="../../assets/css/plan-clinic.css"></style>
