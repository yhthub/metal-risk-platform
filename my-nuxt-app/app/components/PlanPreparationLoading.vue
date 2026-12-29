<template>
  <section class="plan-preparation" data-plan-loading :data-stage="currentStage" aria-busy="true" aria-label="正在载入干预方案">
    <div class="preparation-heading">
      <span class="preparation-emblem" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none" focusable="false">
          <rect x="12" y="7" width="25" height="34" rx="4" />
          <path d="M20 7V5h10v2M20 17h10M20 24h10M20 31h6" />
          <path class="emblem-accent" d="m8 22 3 3 5-6M30 34l3 3 6-7" />
        </svg>
        <span class="emblem-orbit" />
      </span>
      <div>
        <span class="preparation-eyebrow">从分析到行动</span>
        <h2>正在载入干预方案</h2>
        <p>衔接本次{{ mode === 'batch' ? '群体' : '单人' }}风险分析，准备防护、随访与方案资料。</p>
      </div>
    </div>

    <ol class="preparation-stages" aria-label="方案载入过程">
      <li v-for="(item, index) in stages" :key="item.title"
        :class="{ 'is-current': index === currentStage, 'is-complete': index < currentStage }"
        :aria-current="index === currentStage ? 'step' : undefined">
        <span class="stage-number" aria-hidden="true">
          <svg v-if="index < currentStage" viewBox="0 0 20 20" fill="none"><path d="m5 10 3 3 7-7" /></svg>
          <span v-else>{{ String(index + 1).padStart(2, '0') }}</span>
        </span>
        <div class="stage-copy"><h3>{{ item.title }}</h3><p>{{ item.description }}</p></div>
        <span class="stage-track" aria-hidden="true" />
      </li>
    </ol>

    <div class="preparation-footer">
      <span class="preparation-status" role="status" aria-live="polite">
        <span class="status-dots" aria-hidden="true"><i /><i /><i /></span>
        {{ stages[currentStage].status }}
      </span>
      <span class="preparation-note">准备完成后自动展开</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ mode: 'individual' | 'batch'; stage: number }>()
const currentStage = computed(() => Math.max(0, Math.min(2, props.stage)))
const stages = [
  { title: '分析结果', description: '衔接本次对象与指标摘要', status: '正在载入本次分析摘要' },
  { title: '干预内容', description: '整理岗位防护与随访资料', status: '正在整理干预相关内容' },
  { title: '方案工作台', description: '准备方案浏览与后续安排', status: '即将展开方案工作台' },
]
</script>

<style scoped>
.plan-preparation { --preparation-ink: #263f63; --preparation-accent: #3c827f; position: relative; overflow: hidden; margin: 6px 0 28px; padding: clamp(22px, 3.6vw, 44px); border: 1px solid #d6e4e9; border-radius: 18px; background: linear-gradient(125deg, #f8fbfe, #fff 55%, #f4faf8); color: var(--preparation-ink); box-shadow: 0 10px 32px #294c6b04; }
.plan-preparation::before { content: ''; position: absolute; top: 0; left: 10%; right: 10%; height: 1px; background: linear-gradient(90deg, transparent, #85b6b5, transparent); }
.preparation-heading { display: flex; align-items: center; gap: 24px; }
.preparation-emblem { position: relative; flex: none; display: grid; place-items: center; width: 72px; height: 72px; color: #456886; }
.preparation-emblem > svg { width: 48px; height: 48px; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; animation: preparation-breathe 3.6s ease-in-out infinite; }
.emblem-accent { stroke: var(--preparation-accent); }
.emblem-orbit { position: absolute; inset: 0; border: 1px solid #e1eaf0; border-top-color: #7caba9; border-right-color: #aac2cf; border-radius: 50%; animation: preparation-orbit 4s linear infinite; }
.preparation-eyebrow { display: block; margin-bottom: 7px; font-size: var(--type-note); color: #67888c; letter-spacing: .08em; }
.preparation-heading h2 { margin: 0; font-size: var(--type-section); font-weight: var(--weight-semibold); line-height: var(--leading-heading); }
.preparation-heading p { margin: 9px 0 0; color: #718397; font-size: var(--type-body); line-height: var(--leading-body); }
.preparation-stages { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; margin: 32px 0 26px; padding: 0; list-style: none; }
.preparation-stages li { position: relative; display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 22px 18px 26px; border: 1px solid #e2e9ef; border-radius: 12px; background: #ffffffa8; transition: border-color .35s ease, background-color .35s ease, box-shadow .35s ease; }
.stage-number { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid #dae3eb; border-radius: 50%; color: #92a3b2; font-size: var(--type-note); font-weight: var(--weight-semibold); font-variant-numeric: tabular-nums; transition: color .3s ease, border-color .3s ease, background-color .3s ease; }
.stage-number svg { width: 17px; height: 17px; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.stage-copy { min-width: 0; }
.stage-copy h3 { margin: 2px 0 7px; color: #8495a6; font-size: var(--type-subheading); font-weight: var(--weight-semibold); line-height: var(--leading-heading); transition: color .3s ease; }
.stage-copy p { margin: 0; color: #8e9dac; font-size: var(--type-caption); line-height: 1.8; }
.stage-track { position: absolute; height: 2px; left: 18px; right: 18px; bottom: 13px; overflow: hidden; border-radius: 2px; background: #edf2f5; }
.stage-track::after { content: ''; position: absolute; inset: 0; background: #a5c4c0; opacity: 0; transition: opacity .35s ease; }
.preparation-stages .is-current { border-color: #adccce; background: #f7fbfb; box-shadow: 0 4px 16px #427a8008; }
.is-current .stage-number { border-color: #527e94; background: #527e94; color: #fff; }
.is-current h3, .is-complete h3 { color: var(--preparation-ink); }
.is-current .stage-copy p, .is-complete .stage-copy p { color: #718797; }
.is-current .stage-track::after { opacity: 1; background: linear-gradient(90deg, transparent, #6ca3a0, transparent); animation: preparation-sweep 1.8s ease-in-out infinite; }
.is-complete .stage-number { color: var(--preparation-accent); border-color: #d1e5df; background: #ecf5f1; }
.is-complete .stage-track::after { opacity: 1; }
.preparation-footer { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-width: 0; font-size: var(--type-caption); line-height: 1.6; }
.preparation-status { display: flex; align-items: center; gap: 10px; color: #587e8e; }
.status-dots { display: inline-flex; gap: 4px; }
.status-dots i { width: 3px; height: 3px; border-radius: 50%; background: #709b9c; animation: preparation-dot 1.5s ease-in-out infinite; }
.status-dots i:nth-child(2) { animation-delay: .18s; }
.status-dots i:nth-child(3) { animation-delay: .36s; }
.preparation-note { color: #93a1af; }
@keyframes preparation-orbit { to { transform: rotate(360deg); } }
@keyframes preparation-breathe { 0%,100% { opacity: .7; } 50% { opacity: 1; } }
@keyframes preparation-sweep { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
@keyframes preparation-dot { 0%,100% { opacity: .35; } 50% { opacity: 1; } }
@media (max-width: 680px) {
  .preparation-heading { align-items: flex-start; gap: 15px; }
  .preparation-emblem { width: 48px; height: 48px; margin-top: 3px; }
  .preparation-emblem > svg { width: 32px; height: 32px; }
  .preparation-stages { grid-template-columns: minmax(0, 1fr); gap: 10px; margin: 24px 0 20px; }
  .preparation-stages li { padding: 14px 16px 22px; gap: 12px; }
  .stage-copy h3 { margin: 0 0 3px; }
  .stage-track { left: 16px; right: 16px; bottom: 9px; }
  .preparation-footer { flex-wrap: wrap; row-gap: 5px; }
}
@media (prefers-reduced-motion: reduce) {
  .preparation-emblem > svg,.emblem-orbit,.is-current .stage-track::after,.status-dots i { animation: none; }
  .preparation-stages li,.stage-number,.stage-copy h3,.stage-track::after { transition: none; }
}
</style>
