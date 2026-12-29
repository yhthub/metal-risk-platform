<template>
  <section ref="workspace" class="plan-work" :aria-labelledby="uid + '-title'">
    <header class="work-head">
      <div>
        <h2 :id="uid + '-title'">实施计划与随访</h2>
        <p>按措施核对执行安排，或查看随访时需要记录的指标。</p>
      </div>
      <div class="view-switch" role="tablist" aria-label="计划工作视图" @keydown="navigateTabs">
        <button v-for="item in views" :id="uid + '-tab-' + item.key" :key="item.key" type="button" role="tab"
          :aria-selected="view === item.key" :aria-controls="uid + '-panel-' + item.key" :tabindex="view === item.key ? 0 : -1"
          @click="view = item.key">
          <el-icon aria-hidden="true"><component :is="item.icon" /></el-icon>{{ item.label }}
        </button>
      </div>
    </header>

    <div v-show="view === 'implementation'" :id="uid + '-panel-implementation'" class="work-view" role="tabpanel" :aria-labelledby="uid + '-tab-implementation'">
      <div class="view-lead">
        <div><h3>措施安排</h3><p v-if="steps.length" class="check-note">阅读措施后可标记已核对，记录本次浏览进度。</p></div>
        <div v-if="steps.length" class="review-progress" role="status" aria-atomic="true">
          <span aria-hidden="true" class="progress-track"><i :style="{ width: reviewedCount / steps.length * 100 + '%' }"></i></span>
          <span>已核对 <b>{{ reviewedCount }} / {{ steps.length }}</b> 项</span>
        </div>
      </div>
      <ol v-if="steps.length" class="step-list">
        <li v-for="(step, i) in steps" :key="stepKey(step, i)" class="step-row" :data-row="i" :class="{ 'is-open': expanded === i }">
          <div class="step-summary">
            <h4 class="step-heading">
              <button :id="uid + '-step-' + i" type="button" class="step-trigger" :data-step="i"
                :aria-expanded="expanded === i" :aria-controls="uid + '-details-' + i"
                @click="expanded = expanded === i ? null : i" @keydown="navigateMeasures($event, i)">
                <span class="step-order" aria-hidden="true">{{ ordinal(i) }}</span>
                <span class="step-identity">
                  <span class="step-title">{{ step.title }}</span>
                  <span v-if="step.tag || step.period" class="step-meta">
                    <span v-if="step.tag" class="category" :class="categoryStyle(step)">{{ step.tag }}</span>
                    <span v-if="step.period" class="step-period"><el-icon aria-hidden="true"><Clock /></el-icon><span class="sr-only">计划时段</span>{{ step.period }}</span>
                  </span>
                </span>
                <span class="disclosure-mark" aria-hidden="true"></span>
              </button>
            </h4>
            <label class="check-item" :class="{ checked: isChecked(step, i) }">
              <input type="checkbox" :aria-label="'核对措施：' + step.title" :checked="isChecked(step, i)" @change="toggleCheck(step, i)">
              <span class="check-box" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false"><path d="m3.5 8 3 3 6-6" /></svg></span>
              <span class="check-text">{{ isChecked(step, i) ? '已核对' : '待核对' }}</span>
            </label>
          </div>
          <div v-show="expanded === i" :id="uid + '-details-' + i" class="step-body" role="region" :aria-labelledby="uid + '-step-' + i">
            <p v-if="step.desc" class="measure-desc">{{ step.desc }}</p>
            <dl v-if="step.detail || step.owner" class="execution">
              <div v-if="step.detail"><dt>实施说明</dt><dd>{{ step.detail }}</dd></div>
              <div v-if="step.owner"><dt>建议分工</dt><dd>{{ step.owner }}</dd></div>
            </dl>
            <div v-if="step.indicator" class="indicator">
              <div><strong>核查要点</strong><p>{{ step.indicator }}</p></div>
              <button type="button" class="jump" :aria-label="'查看随访核查：' + step.title" @click="openMonitoring(i)">查看随访核查<el-icon aria-hidden="true"><ArrowRight /></el-icon></button>
            </div>
          </div>
        </li>
      </ol>
      <p v-else class="empty">当前方案暂无实施措施。</p>
    </div>

    <div v-show="view === 'monitoring'" :id="uid + '-panel-monitoring'" class="work-view" role="tabpanel" :aria-labelledby="uid + '-tab-monitoring'">
      <div class="monitoring-heading">
        <img v-if="view === 'monitoring'" data-platform-art="follow-up" :src="followUpArt" alt="" width="69" height="46">
        <div><h3>随访记录要求</h3><p>以下为待采集项目，尚未录入随访结果。</p></div>
      </div>
      <div v-if="person.outcomes?.length" class="record-wrap">
        <table class="records">
          <caption class="sr-only">当前方案的随访指标、记录内容和资料来源</caption>
          <thead><tr><th scope="col">随访指标</th><th scope="col">记录内容</th><th scope="col">资料来源</th></tr></thead>
          <tbody><tr v-for="item in person.outcomes" :key="item.label">
            <th scope="row">{{ item.label }}</th>
            <td><span class="mobile-label" aria-hidden="true">记录内容</span>{{ item.record || '待补充' }}</td>
            <td class="record-source"><span class="mobile-label" aria-hidden="true">资料来源</span>{{ item.source || '待补充' }}</td>
          </tr></tbody>
        </table>
      </div>
      <p v-else class="empty">当前方案尚未列出随访指标。</p>
      <template v-if="steps.some(step => step.indicator)">
        <div class="view-lead review-lead"><h3>措施核查清单</h3></div>
        <ol class="review-list">
          <template v-for="(step, i) in steps" :key="stepKey(step, i)">
            <li v-if="step.indicator">
              <span class="review-number" aria-hidden="true">{{ ordinal(i) }}</span>
              <div><h4 :id="uid + '-review-' + i" tabindex="-1">{{ step.title }}</h4><p>{{ step.indicator }}</p></div>
              <button type="button" class="jump" :aria-label="'查看实施措施：' + step.title" @click="openStep(i)">查看措施<el-icon aria-hidden="true"><ArrowRight /></el-icon></button>
            </li>
          </template>
        </ol>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { planStepKey as stepKey, usePlanChecks } from '~/composables/usePlanChecks'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { ArrowRight, Calendar, Clock, List } from '@element-plus/icons-vue'
import followUpArt from '~/assets/illustrations/workflow/follow-up.svg?no-inline'

type Measure = { title: string; tag?: string; type?: string; desc?: string; detail?: string; indicator?: string; period?: string; owner?: string }
type PlanObject = { id: string; workflow?: Measure[]; outcomes?: { label: string; record?: string; source?: string }[] }
type View = 'implementation' | 'monitoring'
const props = defineProps<{ person: PlanObject }>()
const views = [{ key: 'implementation', label: '实施计划', icon: List }, { key: 'monitoring', label: '随访监测', icon: Calendar }] as const
const uid = useId()
const workspace = ref<HTMLElement>()
const view = useState<View>('intervention-work-view', () => 'implementation')
// Only anonymous plan IDs and measure keys remain in this Nuxt session. This is a review aid, not a clinical record.
const { isReviewed, toggleReviewed } = usePlanChecks()
const expanded = ref<number | null>(0)
const steps = computed(() => props.person.workflow || [])
watch(() => props.person.id, () => { expanded.value = 0 })
const ordinal = (i: number) => String(i + 1).padStart(2, '0')
const isChecked = (step: Measure, i: number) => isReviewed(props.person.id, stepKey(step, i))
const reviewedCount = computed(() => steps.value.filter(isChecked).length)
const toggleCheck = (step: Measure, i: number) => toggleReviewed(props.person.id, stepKey(step, i))
function categoryStyle(step: Measure) {
  if (step.type === 'danger' || step.type === 'warning') return 'category-amber'
  if (step.type === 'safe' || step.type === 'success') return 'category-teal'
  return 'category-indigo'
}
async function navigateTabs(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  view.value = event.key === 'Home' ? 'implementation' : event.key === 'End' ? 'monitoring' : view.value === 'implementation' ? 'monitoring' : 'implementation'
  await nextTick()
  workspace.value?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')?.focus()
}
async function openStep(i: number) {
  view.value = 'implementation'
  expanded.value = i
  await nextTick()
  focusItem('step', i)
}
async function openMonitoring(i: number) {
  view.value = 'monitoring'
  await nextTick()
  focusItem('review', i)
}
function focusItem(kind: 'step' | 'review', i: number) {
  const item = document.getElementById(uid + '-' + kind + '-' + i)
  item?.focus({ preventScroll: true })
  item?.scrollIntoView({ block: 'nearest' })
}
function navigateMeasures(event: KeyboardEvent, i: number) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const count = steps.value.length
  const positions: Record<string, number> = {
    Home: 0, End: count - 1, ArrowUp: (i + count - 1) % count, ArrowDown: (i + 1) % count,
  }
  const target = positions[event.key]
  if (typeof target !== 'number') return
  event.preventDefault()
  focusItem('step', target)
}
</script>

<style scoped>
.plan-work{container-type:inline-size;min-width:0;color:#172c48;font-size:var(--type-body);--work-line:#dce5ed;--work-muted:#4f6377;--work-ink:#243e71;--work-teal:#166254}
.work-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:8px 0 17px;border-bottom:2px solid #cddce8}
.work-head h2,.view-lead h3,.review-list h4{margin:0;color:#192f48;line-height:1.45;font-weight:var(--weight-bold)}
.work-head h2{font-size:var(--type-section);letter-spacing:normal}
.work-head p{margin:5px 0 0;color:var(--work-muted);font-size:var(--type-body);line-height:var(--leading-body)}
.view-switch{display:inline-flex;flex-shrink:0;gap:3px;align-items:center;background:#eaf0f6;padding:4px;border:1px solid #d5e0ea;border-radius:11px}
.view-switch button,.step-trigger,.jump{font:inherit;cursor:pointer;border:0}
.view-switch button{display:inline-flex;gap:6px;align-items:center;justify-content:center;min-height:36px;padding:5px 13px;font-size:var(--type-control);font-weight:var(--weight-semibold);background:transparent;color:#465e76;border-radius:7px}
.view-switch button[aria-selected="true"]{color:#fff;background:#294673;box-shadow:0 1px 4px #1b345329}
.view-switch button:not([aria-selected="true"]):hover{background:#f9fbfd}
.view-lead{display:flex;justify-content:space-between;align-items:center;gap:6px 16px;flex-wrap:wrap;margin:18px 0 12px}
.view-lead h3{font-size:var(--type-subheading)}
.check-note,.review-progress{margin:3px 0 0;color:var(--work-muted);font-size:var(--type-caption);line-height:1.65}
.review-progress{display:inline-flex;align-items:center;gap:9px;font-variant-numeric:tabular-nums}
.review-progress b{color:var(--work-teal)}
.progress-track{display:inline-block;width:68px;height:5px;border-radius:4px;background:#dbe6e4;overflow:hidden}
.progress-track i{display:block;height:100%;border-radius:inherit;background:#248372;transition:width .22s ease-out}
.monitoring-heading{display:flex;align-items:center;gap:13px;margin:16px 0 12px}
.monitoring-heading img{flex:none;display:block;width:clamp(54px,5vw,69px);height:auto}
.monitoring-heading h3{margin:0;color:#192f48;font-size:var(--type-subheading);line-height:var(--leading-heading)}
.monitoring-heading p{margin:2px 0 0;font-size:var(--type-caption);line-height:1.7;color:var(--work-muted)}
.view-lead>span,.empty{font-size:var(--type-caption);line-height:1.7;color:var(--work-muted)}
.step-list,.review-list{margin:0;padding:0;list-style:none}
.step-list,.record-wrap,.review-list{background:#fff;border:1px solid var(--work-line);border-radius:13px}
.step-row{position:relative}
.step-row+.step-row,.review-list li+li{border-top:1px solid var(--work-line)}
.step-row:first-child{border-radius:12px 12px 0 0}
.step-row:last-child{border-radius:0 0 12px 12px}
.step-row:only-child{border-radius:12px}
.step-row.is-open{background:#f5f8fb}
.step-summary{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:14px;padding-inline:15px}
.step-heading{margin:0;font:inherit;min-width:0}
.step-trigger{display:grid;grid-template-columns:32px minmax(0,1fr) 22px;align-items:center;gap:12px;width:100%;padding:13px 4px;text-align:start;color:#253f57;background:transparent;scroll-margin-block:80px}
.step-trigger:hover .step-title,.step-row.is-open .step-title{color:#174d70}
.step-order,.review-number{font-variant-numeric:tabular-nums;font-weight:var(--weight-bold);line-height:1}
.step-order{display:grid;width:30px;height:30px;place-items:center;font-size:var(--type-note);color:#54708a;border:1px solid #cfdae4;border-radius:50%}
.step-row.is-open .step-order{color:white;background:#2a5069;border-color:#2a5069}
.step-identity{display:grid;gap:4px;min-width:0}
.step-title{font-size:var(--type-subheading);font-weight:var(--weight-bold);line-height:var(--leading-heading);overflow-wrap:anywhere}
.step-meta,.step-period{display:flex;align-items:center}
.step-meta{flex-wrap:wrap;gap:3px 10px;font-size:var(--type-caption);font-weight:var(--weight-medium);line-height:1.55}
.step-period{gap:4px;color:var(--work-muted)}
.category{font-size:var(--type-note);line-height:1.55;font-weight:var(--weight-semibold);padding:1px 7px;border-radius:4px}
.category-indigo{color:#354e86;background:#eaf0fa}.category-teal{color:#12604f;background:#e4f3ed}.category-amber{color:#824411;background:#faecd9}
.disclosure-mark{position:relative;display:grid;place-items:center;width:22px;height:22px;color:#637a8e}
.disclosure-mark::before,.disclosure-mark::after{content:"";position:absolute;width:12px;height:1.5px;border-radius:2px;background:currentColor}
.disclosure-mark::after{transform:rotate(90deg);transition:transform .18s ease}
.step-trigger[aria-expanded="true"] .disclosure-mark::after{transform:rotate(0)}
.check-item{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:2px 3px;font-size:var(--type-caption);color:var(--work-muted);cursor:pointer;white-space:nowrap}
.check-item input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.check-box{display:grid;place-items:center;flex:none;width:17px;height:17px;border:1.5px solid #8296a7;border-radius:5px;background:#fff;pointer-events:none}
.check-box svg{width:15px;height:15px;fill:none;stroke:white;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.check-box path{stroke-dasharray:15;stroke-dashoffset:15;transition:stroke-dashoffset .16s ease-out}
.check-item.checked{color:var(--work-teal);font-weight:var(--weight-semibold)}
.check-item.checked .check-box{border-color:#1b6d5e;background:#1b6d5e}
.check-item.checked path{stroke-dashoffset:0}
.check-item input:focus-visible+.check-box{outline:2px solid #366db0;outline-offset:3px}
.step-body{padding:0 20px 17px 63px;overflow-wrap:anywhere}
.step-row.is-open .step-body{animation:reveal-measure .16s ease-out}
@keyframes reveal-measure{from{opacity:.3;transform:translateY(-3px)}to{opacity:1;transform:translateY(0)}}
.measure-desc,.indicator p,.review-list p,.execution dd{margin:0;color:#42586a;font-size:var(--type-body);line-height:var(--leading-body)}
.measure-desc{color:#2c485f}
.execution{display:grid;gap:6px;margin:10px 0}
.execution>div{display:grid;align-items:baseline;grid-template-columns:max-content minmax(0,1fr);gap:10px}
.execution dt,.indicator strong{font-size:var(--type-caption);font-weight:var(--weight-semibold);line-height:1.65}
.execution dt{color:#3e556b}
.indicator{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:2px 16px;border-top:1px solid #dce5eb;margin-top:10px;padding-top:8px}
.indicator>div{flex:1 1 230px}
.indicator strong{color:var(--work-teal)}
.indicator p{margin-top:2px}
.jump{display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:2px 0;font-size:var(--type-control);font-weight:var(--weight-semibold);background:transparent;color:var(--work-ink);line-height:1.5}
.jump .el-icon{font-size:12px}
.jump:hover{text-decoration:underline;text-underline-offset:3px}
.records{width:100%;border-collapse:separate;border-spacing:0;font-size:var(--type-table);line-height:var(--leading-body);overflow-wrap:anywhere}
.records th,.records td{vertical-align:top;text-align:start;padding:12px 14px}
.records thead th{font-size:var(--type-table);color:#466656;font-weight:var(--weight-semibold);background:#edf5f2}
.records thead th:first-child{border-start-start-radius:12px}
.records thead th:last-child{border-start-end-radius:12px}
.records tbody th{width:24%;font-weight:var(--weight-semibold);color:#25443d}
.records tbody td{color:#354b5e}.records tbody .record-source{width:26%;color:var(--work-muted);font-size:var(--type-caption)}
.records tbody tr+tr>*{border-top:1px solid var(--work-line)}
.review-lead{margin-top:23px}
.review-list li{display:grid;grid-template-columns:26px minmax(0,1fr) auto;align-items:baseline;gap:10px;padding:12px 17px}
.review-number{color:var(--work-teal);font-size:var(--type-note)}.review-list h4{font-size:var(--type-subheading);scroll-margin-block:80px}.review-list p{margin:3px 0 0}
.jump{white-space:nowrap}
.sr-only{position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.mobile-label{display:none}
.plan-work :where(button,input,[tabindex="-1"]):focus-visible{outline:2px solid #366db0;outline-offset:2px}
@container (max-width:690px){
  .work-head{align-items:flex-start;flex-direction:column;gap:12px}
}
@container (max-width:540px){
  .work-head{padding-bottom:12px}.view-switch{display:flex;align-self:stretch}.view-switch button{flex:1;min-height:40px}
  .view-lead{margin:14px 0 10px}
  .step-summary{column-gap:2px;padding-inline:9px}
  .step-trigger{grid-template-columns:24px minmax(0,1fr) 18px;gap:6px;padding:12px 0}
  .step-order{width:24px;height:24px}
  .disclosure-mark{width:18px}
  .check-item{flex-direction:column;justify-content:center;gap:3px;min-width:44px}
  .check-text{font-size:var(--type-note);line-height:1.25}
  .step-body{padding:0 12px 14px}
  .execution>div{gap:7px}
  .jump{min-height:44px}
  .records,.records tbody,.records tr,.records tbody th,.records tbody td{display:block}
  .records thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .records tbody tr{padding:10px 13px}.records tbody tr+tr{border-top:1px solid var(--work-line)}.records tbody tr+tr>*{border:0}
  .records tbody th,.records tbody td,.records tbody .record-source{width:auto;padding:2px 0}
  .mobile-label{display:inline-block;margin-right:7px;font-size:var(--type-note);font-weight:var(--weight-semibold);color:var(--work-teal)}
  .review-lead{margin-top:18px}.review-list li{grid-template-columns:18px minmax(0,1fr);gap:1px 6px;padding:10px 12px}
  .review-list .jump{grid-column:2;justify-self:start}
}
@media (prefers-reduced-motion:reduce){
  .progress-track i,.disclosure-mark::after,.check-box path{transition:none}
  .step-row.is-open .step-body{animation:none}
}
@media (forced-colors:active){
  .check-item.checked .check-box{background:Highlight}
  .check-box svg{stroke:HighlightText}
  .disclosure-mark::before,.disclosure-mark::after{background:ButtonText}
}
</style>
