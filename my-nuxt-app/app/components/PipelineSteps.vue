<template>
  <nav class="workflow-steps" aria-label="功能流程">
    <ol>
      <li v-for="(label, index) in labels" :key="label"
        :class="{ 'is-current': current === index + 1, 'is-earlier': index + 1 < current, 'is-complete': completed >= index + 1 }"
        :aria-current="current === index + 1 ? 'step' : undefined">
        <span class="workflow-stage">
          <span class="workflow-number" aria-hidden="true">
            <svg v-if="completed >= index + 1" viewBox="0 0 20 20" fill="none"><path d="m5 10 3 3 7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="workflow-label">{{ label }}</span>
        </span>
        <span v-if="completed >= index + 1" class="sr-only">已完成</span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ current: number; completed?: number }>(), { completed: 0 })
const labels = ['数据接入', '数据分析', '风险分析', '方案推荐']
</script>

<style scoped>
.workflow-steps {
  box-sizing: border-box;
  width: 100%;
  margin: 0 0 28px;
  border: 1px solid rgba(15, 23, 42, 0.068);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  padding: 8px 10px;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.025),
    0 10px 28px -12px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}
ol { display: flex; align-items: center; margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; min-width: 0; color: #6e6e73; font-size: 0.86rem; font-weight: 550; }
li:not(:last-child) { flex: 1; }
li:not(:last-child)::after {
  content: '';
  flex: 1;
  height: 1.5px;
  margin: 0 clamp(8px, 1.4vw, 22px);
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.09);
  transition: background-color 0.25s ease;
}
.workflow-stage {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px 6px 8px;
  border-radius: 999px;
  transition: background-color 0.24s ease, box-shadow 0.24s ease, color 0.24s ease;
}
.workflow-number {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border: 1px solid rgba(15, 23, 42, 0.12);
  border-radius: 50%;
  background: #f5f5f7;
  color: #6e6e73;
  font-family: var(--font-mono, monospace);
  font-size: 0.74rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.workflow-number svg { width: 14px; height: 14px; }
.workflow-label { white-space: nowrap; }
.is-earlier .workflow-stage { color: #1d1d1f; }
.is-earlier .workflow-number { color: #0d9488; background: #eefbf7; border-color: rgba(13, 148, 136, 0.26); }
li.is-earlier::after { background: linear-gradient(90deg, #0d9488, rgba(0, 113, 227, 0.35)); }
.is-complete .workflow-number { color: #fff; background: #0d9488; border-color: #0d9488; }
.is-current .workflow-stage {
  color: #ffffff;
  background: linear-gradient(115deg, #0071e3 0%, #5e5ce6 100%);
  box-shadow:
    0 4px 14px -3px rgba(0, 113, 227, 0.38),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
.is-current .workflow-number { color: #0071e3; background: #ffffff; border-color: #ffffff; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 680px) {
  .workflow-steps { padding: 8px 6px; margin-bottom: 18px; border-radius: 18px; }
  ol { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  li { position: relative; justify-content: center; font-size: 0.74rem; }
  .workflow-stage { flex-direction: column; gap: 4px; min-width: 54px; padding: 6px 4px; border-radius: 12px; }
  li:not(:last-child)::after { position: absolute; left: calc(50% + 18px); right: calc(-50% + 18px); top: 18px; margin: 0; }
  .workflow-stage { position: relative; z-index: 1; }
}
</style>
