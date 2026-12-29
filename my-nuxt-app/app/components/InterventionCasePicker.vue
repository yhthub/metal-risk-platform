<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { Check, FirstAidKit, Search, Umbrella } from '@element-plus/icons-vue'
import { interventionPlans, plansByLevel, type InterventionPlan, type PreventionLevel } from '~/utils/interventionPlans'

const props = defineProps<{
  selectedPerson: Pick<InterventionPlan, 'id' | 'level' | 'dept'>
  lastPerson: Record<PreventionLevel, string>
}>()
const emit = defineEmits<{ select: [id: string] }>()
const levels = [
  { key: 'level2', label: '二级预防', description: '筛查与健康随访', icon: FirstAidKit },
  { key: 'level1', label: '一级预防', description: '岗位暴露防护', icon: Umbrella },
] as const
const pickerId = useId()
const popupOpen = ref(false)
const query = ref('')
const options = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return plansByLevel[props.selectedPerson.level]
  return interventionPlans.filter(plan => plan.id.toLowerCase().includes(keyword) || plan.dept.includes(keyword))
})

function changeLevel(level: PreventionLevel) {
  query.value = ''
  emit('select', props.lastPerson[level])
}
function updateSearch(value: string) {
  // Register the new options after ElSelect resets the active item for the old list.
  // Its native default-first selection then also runs when the old list was empty.
  queueMicrotask(() => {
    if (popupOpen.value) query.value = value
  })
}
function handlePopup(open: boolean) {
  popupOpen.value = open
  if (!open) query.value = ''
}
</script>

<template>
  <aside class="case-picker" aria-label="选择干预案例">
    <fieldset class="prevention-field">
      <legend>预防层级</legend>
      <div class="level-options">
        <label v-for="level in levels" :key="level.key" class="level-choice" :class="level.key">
          <input type="radio" :name="pickerId" :value="level.key"
            :checked="selectedPerson.level === level.key" @change="changeLevel(level.key)">
          <span class="choice-face">
            <component :is="level.icon" class="level-icon" aria-hidden="true" />
            <span class="choice-copy"><strong>{{ level.label }}</strong><small>{{ level.description }}</small></span>
            <span class="choice-mark" aria-hidden="true"><Check /></span>
          </span>
        </label>
      </div>
    </fieldset>

    <div class="case-field">
      <label :for="pickerId + '-search'">案例编号</label>
      <el-select :id="pickerId + '-search'" :model-value="selectedPerson.id" filterable default-first-option
        :filter-method="updateSearch" :debounce="0" :fit-input-width="false"
        aria-label="通过编号或岗位搜索案例" placeholder="搜索编号或岗位"
        no-data-text="未找到匹配案例" no-match-text="未找到匹配案例"
        @change="emit('select', $event)" @visible-change="handlePopup">
        <template #prefix><Search class="search-icon" aria-hidden="true" /></template>
        <template #label>
          <span v-if="popupOpen" class="search-hint">搜索编号或岗位</span>
          <strong v-else class="selected-code">{{ selectedPerson.id }}</strong>
        </template>
        <el-option v-for="plan in options" :key="plan.id" :value="plan.id" :label="plan.id + ' · ' + plan.dept">
          <span class="case-option"><strong>{{ plan.id }}</strong><span>{{ plan.dept }}</span></span>
        </el-option>
        <template #empty><div class="no-matches">未找到匹配案例<br><small>可尝试部分编号或岗位名称</small></div></template>
      </el-select>
      <span class="current-dept"><span v-if="popupOpen">{{ selectedPerson.id }} · </span>{{ selectedPerson.dept }}</span>
    </div>
  </aside>
</template>

<style scoped>
.case-picker {
  position: sticky;
  top: 78px;
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: 15px 12px;
  color: #253b50;
  background: white;
  border: 1px solid #d6e1e8;
  border-radius: 12px;
}
.prevention-field { min-width: 0; margin: 0; padding: 0; border: none; }
.prevention-field legend, .case-field > label { display: block; padding: 0; margin-bottom: 8px; font-size: var(--type-control); font-weight: var(--weight-bold); }
.level-options { display: grid; gap: 5px; }
.level-choice { position: relative; display: block; min-width: 0; cursor: pointer; }
.level1 { --accent: #23665c; --tint: #ecf5f1; --edge: #b4d0c5; }
.level2 { --accent: #89502a; --tint: #fbf2e8; --edge: #ddc5ac; }
.level-choice input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.choice-face { display: grid; grid-template-columns: 17px minmax(0, 1fr) 13px; align-items: center; gap: 6px; min-height: 54px; padding: 5px 7px; border: 1px solid #dce4ea; border-radius: 7px; box-sizing: border-box; }
.choice-copy strong, .choice-copy small { display: block; line-height: 1.45; }
.choice-copy strong { font-size: var(--type-control); font-weight: var(--weight-semibold); }
.choice-copy small { margin-top: 2px; color: #546471; font-size: var(--type-caption); }
.level-icon { width: 17px; height: 17px; color: var(--accent); }
.choice-mark { display: grid; place-items: center; width: 13px; height: 13px; box-sizing: border-box; border: 1px solid #8b9ba6; border-radius: 50%; }
.choice-mark svg { width: 10px; height: 10px; visibility: hidden; }
.level-choice:hover .choice-face { border-color: var(--edge); }
.level-choice input:checked + .choice-face { color: var(--accent); border-color: var(--edge); background: var(--tint); }
.level-choice input:checked + .choice-face .choice-mark { color: white; border-color: var(--accent); background: var(--accent); }
.level-choice input:checked + .choice-face .choice-mark svg { visibility: visible; }
.level-choice input:focus-visible + .choice-face { outline: 2px solid #2d67a2; outline-offset: 2px; }
.case-field { min-width: 0; padding-top: 13px; border-top: 1px solid #e4ebef; }
.case-field :deep(.el-select) { width: 100%; }
.case-field :deep(.el-select__wrapper) { min-height: 42px; padding: 5px 9px; gap: 6px; border-radius: 7px; }
.case-field :deep(.el-select__wrapper.is-focused) { box-shadow: 0 0 0 2px #2d67a2 inset; }
.search-icon { display: block; width: 15px; height: 15px; color: #516d82; }
.selected-code, .case-option strong { font-size: var(--type-control); font-weight: var(--weight-semibold); font-variant-numeric: tabular-nums; }
.selected-code { color: #2b445c; }
.search-hint { color: #596b79; font-size: var(--type-caption); }
.current-dept { display: block; margin-top: 6px; font-size: var(--type-caption); line-height: 1.55; color: #556979; }
.case-option { display: flex; gap: 18px; align-items: baseline; justify-content: space-between; }
.case-option span { font-weight: 400; font-size: var(--type-caption); color: #526574; }
.no-matches { padding: 12px 16px; color: #364b5a; text-align: center; font-size: var(--type-caption); line-height: 1.7; }
.no-matches small { font-size: var(--type-caption); color: #586b79; }
@media (max-width: 760px) {
  .case-picker { position: static; margin-bottom: 14px; gap: 12px; padding: 14px; }
  .level-options { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .choice-face { padding-inline: 8px; }
  .case-field { padding-top: 12px; }
  .case-field :deep(.el-select__wrapper) { min-height: 44px; }
}
@media (max-width: 370px) {
  .choice-face { grid-template-columns: minmax(0, 1fr) 13px; }
  .level-icon { display: none; }
}
</style>
