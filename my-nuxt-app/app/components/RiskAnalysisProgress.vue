<template>
  <section class="risk-progress" :class="['is-' + status, { 'is-expanded': expanded, 'is-active': running }]"
    data-risk-progress :data-progress-state="status" aria-label="风险分析过程">
    <button type="button" class="progress-header" :aria-expanded="expanded" :aria-controls="bodyId" @click="expanded = !expanded">
      <span class="progress-mark" aria-hidden="true">
        <span class="progress-orbit" />
        <svg class="progress-symbol" viewBox="0 0 28 28" fill="none" focusable="false">
          <path v-if="status === 'success'" d="m8 14 4 4 8-9" />
          <g v-else-if="status === 'error' || status === 'interrupted'"><path d="M14 7v8" /><circle cx="14" cy="20" r="1" fill="currentColor" stroke="none" /></g>
          <path v-else d="M14 3c1.6 6.3 4.7 9.4 11 11-6.3 1.6-9.4 4.7-11 11C12.4 18.7 9.3 15.6 3 14c6.3-1.6 9.4-4.7 11-11Z" />
        </svg>
      </span>
      <span class="progress-heading">
        <span class="progress-title">{{ title }}<span v-if="running" class="activity-dots" aria-hidden="true"><i /><i /><i /></span></span>
        <span class="progress-caption">{{ caption }}</span>
      </span>
      <span class="progress-toggle">{{ expanded ? '收起过程' : '查看过程' }}</span>
      <svg class="progress-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m6 8 4 4 4-4" /></svg>
    </button>
    <span class="screen-reader-only" role="status" aria-live="polite">{{ title }}</span>
    <div :id="bodyId" class="progress-reveal" :aria-hidden="!expanded">
      <div class="progress-clip">
        <div class="progress-content">
          <ol :key="cycle" class="progress-timeline" aria-label="本次分析记录">
            <li v-for="(entry, index) in entries" :key="index + ':' + entry" class="progress-step" data-progress-step
              :style="{ '--step-delay': Math.min(index * 120, 480) + 'ms' }">
              <span class="step-dot" aria-hidden="true" /><p>{{ entry }}</p>
            </li>
            <li v-if="running" class="progress-step progress-active" data-progress-step style="--step-delay: 100ms">
              <span class="step-dot" aria-hidden="true" />
              <div><p>{{ status === 'finishing' ? '正在整理分析结果' : `正在等待模型返回${scope === 'batch' ? '整批分析结果' : '分析结果'}` }}</p><span class="step-detail">{{ status === 'finishing' ? '正在准备本次分析的指标、图表与结果说明。' : scope === 'batch' ? '按本次导入的全部对象进行分析。' : '根据当前输入计算指标，并整理分析结果。' }}</span><span class="waiting-trace" aria-hidden="true" /></div>
            </li>
            <li v-else-if="status === 'error' && error && !entries.some(entry => entry.includes(error))" class="progress-step progress-notice" data-progress-step>
              <span class="step-dot" aria-hidden="true" /><p>{{ error }}</p>
            </li>
            <li v-else-if="status === 'interrupted'" class="progress-step progress-notice" data-progress-step>
              <span class="step-dot" aria-hidden="true" /><p>本次流程已中断，请重新运行分析后查看结果。</p>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'

const props = defineProps<{
  status: 'idle' | 'running' | 'finishing' | 'success' | 'error' | 'interrupted'
  entries: string[]
  scope: 'individual' | 'batch'
  error?: string
  requestDurationMs?: number | null
}>()
const bodyId = `risk-progress-${useId()}`
const expanded = ref(false)
const cycle = ref(0)
const running = computed(() => props.status === 'running' || props.status === 'finishing')
const title = computed(() => ({
  idle: '分析过程',
  running: props.scope === 'batch' ? '正在分析群体数据' : '正在分析当前对象',
  finishing: '正在整理分析结果',
  success: '分析已完成',
  error: '分析暂未完成',
  interrupted: '本次分析已中断',
})[props.status])
const caption = computed(() => {
  if (props.status === 'finishing') return '模型计算已完成，正在准备结果展示'
  if (props.status === 'running') return '正在处理本次请求，请稍候'
  if (props.status === 'error') return '查看原因后，可重新运行分析'
  if (props.status === 'interrupted') return '重新运行后，可继续查看分析过程'
  const duration = props.requestDurationMs == null ? '' : ` · 请求耗时 ${(props.requestDurationMs / 1000).toFixed(1)} 秒`
  return `${props.entries.length} 条分析记录${duration}`
})

// An entry-array replacement marks a new request even when the status remains
// running (for example, switching targets before the previous response arrives).
// The page owns the cancellable presentation period. Request duration comes from
// the transport timing and never includes the finishing presentation.
watch([() => props.status, () => props.entries], ([status, entries], previous) => {
  const [before, beforeEntries] = previous || []
  if (status === 'running' && (before !== 'running' || entries !== beforeEntries)) {
    cycle.value++
    expanded.value = true
  } else if (status === 'finishing' && before !== 'running' && before !== 'finishing') {
    expanded.value = true
  } else if (status !== 'running' && status !== 'finishing') {
    if (status === 'success') expanded.value = false
    if (status === 'error' || status === 'interrupted') expanded.value = true
    if (status === 'idle') expanded.value = false
  }
}, { immediate: true })
</script>

<style scoped>
.risk-progress { --progress-ink: #365b7c; --progress-accent: #42799a; margin-bottom: 24px; overflow: hidden; border: 1px solid #d1e1ec; border-radius: 12px; background: linear-gradient(110deg,#f5f9fe,#f9fbfd); color: #314b64; }
.progress-header { display: flex; align-items: center; width: 100%; gap: 13px; padding: 16px 21px; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.progress-header:focus-visible { outline: 2px solid #4e8eb6; outline-offset: -4px; border-radius: 12px; }
.progress-mark { position: relative; display: grid; place-items: center; flex: none; width: 36px; height: 36px; color: var(--progress-accent); }
.progress-orbit { position: absolute; inset: 0; border: 1px solid #dce8f0; border-radius: 50%; }
.progress-symbol { width: 23px; height: 23px; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.progress-heading { flex: 1; min-width: 0; }
.progress-title { display: flex; align-items: center; gap: 8px; color: var(--progress-ink); font-size: var(--type-subheading); font-weight: var(--weight-semibold); line-height: var(--leading-heading); }
.progress-caption { display: block; color: #738698; font-size: var(--type-caption); line-height: 1.6; margin-top: 2px; }
.progress-toggle { color: #59778e; font-size: var(--type-control); white-space: nowrap; }
.progress-chevron { flex: none; width: 16px; height: 16px; stroke: #6b8da4; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; transition: transform .24s ease; }
.is-expanded .progress-chevron { transform: rotate(180deg); }
.progress-reveal { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .28s ease, opacity .2s ease; opacity: 0; }
.is-expanded .progress-reveal { grid-template-rows: 1fr; opacity: 1; }
.progress-clip { min-height: 0; overflow: hidden; visibility: hidden; }
.is-expanded .progress-clip { visibility: visible; }
.progress-content { padding: 0 24px 21px 38px; }
.progress-timeline { padding: 0; margin: 0; list-style: none; }
.progress-step { position: relative; padding: 0 0 15px 31px; font-size: var(--type-subheading); color: #567084; line-height: var(--leading-heading); overflow-wrap: anywhere; }
.progress-step:last-child { padding-bottom: 0; }
.progress-step:not(:last-child)::after { content: ''; position: absolute; left: 0; top: 12px; bottom: -12px; width: 1px; background: #cddfea; }
.step-dot { position: absolute; z-index: 1; left: -3px; top: 9px; width: 7px; height: 7px; box-sizing: border-box; border: 1.5px solid #7da3bb; border-radius: 50%; background: #f7fafd; }
.progress-step p { margin: 0; }
.is-expanded .progress-step { animation: record-arrive .38s ease-out both; animation-delay: var(--step-delay, 0ms); }
.progress-active { color: #315d7e; }
.progress-active .step-dot { background: #568ba8; border-color: #568ba8; }
.step-detail { display: block; margin-top: 3px; color: #728a9b; font-size: var(--type-body); }
.waiting-trace { display: block; position: relative; width: min(220px,80%); height: 3px; margin-top: 10px; overflow: hidden; border-radius: 4px; background: #e3edf3; }
.waiting-trace::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg,transparent,#6c9eb5, #8eb7b7,transparent); transform: translateX(-100%); animation: request-trace 2.2s ease-in-out infinite; }
.activity-dots { display: inline-flex; gap: 3px; flex: none; }
.activity-dots i { width: 3px; height: 3px; border-radius: 50%; background: #6d9cb5; animation: request-dot 1.8s ease-in-out infinite; }
.activity-dots i:nth-child(2) { animation-delay: .2s; }
.activity-dots i:nth-child(3) { animation-delay: .4s; }
.is-active .progress-orbit { border-top-color: #5a8eb1; border-right-color: #84adae; animation: request-orbit 3.6s linear infinite; }
.is-active .progress-symbol { animation: request-breathe 2.6s ease-in-out infinite; }
.is-active .progress-active .step-dot { animation: request-beacon 2s ease-in-out infinite; }
.is-success { --progress-accent: #4c827e; }
.is-success .progress-orbit { background: #e8f2f0; border-color: #d5e7e2; }
.is-success .progress-symbol { position: relative; }
.is-error,.is-interrupted { --progress-ink: #7a5b34; --progress-accent: #9b7b4e; border-color: #e3d8c8; background: #fdfbf7; }
.progress-notice { color: #85613c; }
.progress-notice .step-dot { border-color: #aa895a; background: #fff9ef; }
.screen-reader-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@keyframes record-arrive { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes request-orbit { to { transform: rotate(360deg); } }
@keyframes request-breathe { 0%,100% { opacity: .7; transform: scale(.9); } 50% { opacity: 1; transform: scale(1); } }
@keyframes request-dot { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
@keyframes request-trace { 50% { transform: translateX(0); } 100% { transform: translateX(100%); } }
@keyframes request-beacon { 0%,100% { box-shadow: 0 0 0 0 #6d9eb52e; } 50% { box-shadow: 0 0 0 4px #6d9eb50a; } }
@media (max-width: 600px) {
  .progress-header { padding: 13px 14px; gap: 9px; }
  .progress-mark { width: 30px; height: 30px; }
  .progress-symbol { width: 20px; height: 20px; }
  .progress-title { font-size: var(--type-subheading); }
  .progress-toggle { font-size: var(--type-control); }
  .progress-caption { font-size: var(--type-caption); }
  .progress-content { padding: 0 18px 18px 29px; }
  .progress-step { font-size: var(--type-subheading); padding-left: 24px; }
  .step-detail { font-size: var(--type-body); }
}
@media (max-width: 360px) { .progress-toggle { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .progress-reveal,.progress-chevron { transition: none; }
  .is-expanded .progress-step,.is-active .progress-orbit,.is-active .progress-symbol,.is-active .progress-active .step-dot,.activity-dots i,.waiting-trace::after { animation: none; }
  .waiting-trace::after { transform: none; opacity: .55; }
}
</style>
