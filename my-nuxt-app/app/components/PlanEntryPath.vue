<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Coin, DataAnalysis, Tickets } from '@element-plus/icons-vue'

const props = defineProps<{ inputReady: boolean }>()
const steps = [
  { title: '接入数据', icon: Coin, detail: '录入个人指标或导入群体表格，核对字段与单位，准备本次分析数据。' },
  { title: '风险分析', icon: DataAnalysis, detail: '查看个人指标估计或群体分布，并核对本次分析的有效数据。' },
  { title: '方案推荐', icon: Tickets, detail: '结合分析结果、岗位与暴露因素，查阅防护措施、随访安排及方案报告。' },
]

const id = useId()
const preview = ref<number | null>(null)
const selected = computed(() => preview.value ?? (props.inputReady ? 1 : 0))

function selectByKey(event: KeyboardEvent, index: number) {
  const last = steps.length - 1
  const targets: Record<string, number> = {
    ArrowLeft: (index + last) % steps.length,
    ArrowRight: (index + 1) % steps.length,
    Home: 0,
    End: last,
  }
  const next = targets[event.key]
  if (next === undefined) return
  event.preventDefault()
  preview.value = next
  const tab = event.currentTarget as HTMLButtonElement
  tab.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus()
}
</script>

<template>
  <div class="path-preview">
    <div class="path-heading">
      <h3 :id="`${id}-title`">流程预览</h3>
      <span class="input-status" :class="{ ready: inputReady }">{{ inputReady ? '数据已就绪' : '待接入数据' }}</span>
    </div>

    <div class="path-tabs" role="tablist" :aria-labelledby="`${id}-title`">
      <button v-for="(step, index) in steps" :id="`${id}-tab-${index}`" :key="step.title"
        class="path-tab" type="button" role="tab" :aria-controls="`${id}-panel-${index}`"
        :aria-selected="selected === index" :tabindex="selected === index ? 0 : -1"
        @click="preview = index" @keydown="selectByKey($event, index)">
        <span class="path-node" aria-hidden="true"><component :is="step.icon" /></span>
        <span>{{ step.title }}</span>
      </button>
    </div>

    <div v-for="(step, index) in steps" v-show="selected === index" :id="`${id}-panel-${index}`" :key="step.title"
      class="path-detail" role="tabpanel" :aria-labelledby="`${id}-tab-${index}`" tabindex="0">
      {{ step.detail }}
    </div>
  </div>
</template>

<style scoped>
.path-preview {
  display: grid;
  align-content: center;
  min-width: 0;
  padding: 22px clamp(16px, 2.2vw, 30px);
  border-inline-start: 1px solid #dae5e9;
  background: linear-gradient(140deg, #f4f8fb, #eef5f3);
  color: #233e52;
}
.path-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px 10px; }
.path-heading h3 { margin: 0; color: inherit; font-size: var(--type-subheading); font-weight: var(--weight-bold); line-height: var(--leading-heading); }
.input-status { display: inline-flex; align-items: center; gap: 6px; color: #536a77; font-size: var(--type-caption); }
.input-status::before { content: ''; width: 7px; height: 7px; border: 1.5px solid currentColor; border-radius: 50%; }
.input-status.ready { color: #23665a; }
.input-status.ready::before { background: currentColor; }
.path-tabs { display: grid; position: relative; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 17px 0 12px; }
.path-tabs::before { content: ''; position: absolute; inset: 17px calc(100% / 6) auto; height: 1px; background: #b4c9ce; }
.path-tab { position: relative; display: grid; justify-items: center; align-content: start; gap: 6px; min-height: 54px; padding: 0 2px 3px; border: 0; border-radius: 7px; color: #506573; background: transparent; cursor: pointer; font: inherit; font-size: var(--type-control); font-weight: var(--weight-medium); line-height: 1.5; }
.path-node { display: grid; place-items: center; width: 35px; height: 35px; box-sizing: border-box; border: 1px solid #bdcfd9; border-radius: 11px; background: #fbfdfd; color: #526f81; }
.path-node svg { width: 19px; height: 19px; }
.path-tab[aria-selected='true'] { color: #203f62; font-weight: var(--weight-bold); }
.path-tab[aria-selected='true'] .path-node { color: white; border-color: #264f70; background: #264f70; box-shadow: 0 0 0 3px #f2f7f7, 0 0 0 4px #a5becb; }
.path-detail { margin: 0; min-height: 3.2em; padding: 9px 0 0; border-top: 1px solid #cddde1; color: #394f60; font-size: var(--type-body); line-height: var(--leading-body); }
.path-tab:focus-visible, .path-detail:focus-visible { outline: 2px solid #296da3; outline-offset: 3px; }
@media (hover: hover) { .path-tab[aria-selected='false']:hover .path-node { color: #1e5475; border-color: #799caf; background: #f3f8fa; } }
@media (max-width: 760px) { .path-preview { border-inline-start: none; border-top: 1px solid #dae5e9; padding: 16px; } }
</style>
