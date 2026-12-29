<template>
  <nav class="workflow-steps" aria-label="功能流程">
    <ol>
      <li v-for="(label, index) in labels" :key="label"
        :class="{ 'is-current': current === index + 1, 'is-complete': completed >= index + 1 }"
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
  --marker-size: 28px;
  width: 100%;
  margin: 0 0 24px;
}
.workflow-steps ol {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  width: 100%;
  max-width: 37rem;
  margin: 0 auto;
  padding: 0;
  list-style: none;
}
.workflow-steps li {
  position: relative;
  min-width: 0;
  color: #586b7b;
}
.workflow-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}
.workflow-number {
  display: grid;
  place-items: center;
  width: var(--marker-size);
  height: var(--marker-size);
  box-sizing: border-box;
  border: 1px solid #b8c8d4;
  border-radius: 50%;
  background: #fff;
  color: #52687b;
  font-size: var(--type-note);
  line-height: 1;
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}
.workflow-number svg { width: 16px; height: 16px; }
.workflow-label { font-size: var(--type-control); font-weight: var(--weight-medium); line-height: 1.5; white-space: nowrap; }
.workflow-steps li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: calc(var(--marker-size) / 2 - 1px);
  left: 100%;
  width: clamp(14px, 32%, 46px);
  height: 2px;
  transform: translateX(-50%);
  background: #cedae2;
  border-radius: 2px;
}
.is-complete .workflow-number { background: #e4f2ed; border-color: #afd5c9; color: #246759; }
.is-complete .workflow-label { color: #256655; }
.workflow-steps li.is-complete:not(:last-child)::after { background: #78b3a4; }
.is-current .workflow-number {
  background: #205b88;
  border-color: #205b88;
  color: white;
  box-shadow: 0 0 0 3px #e3edf4;
}
.is-current .workflow-label { color: #184e78; font-weight: var(--weight-bold); }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 600px) {
  .workflow-steps { --marker-size: 24px; margin-bottom: 18px; }
  .workflow-stage { gap: 5px; }
  .workflow-label { font-size: var(--type-caption); }
}
</style>
