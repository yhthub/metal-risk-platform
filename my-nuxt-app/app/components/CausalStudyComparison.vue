<template>
  <el-dialog v-model="visible" title="同一来源的研究结果对照" width="min(930px, 95vw)"
    align-center append-to-body destroy-on-close>
    <section v-if="active.study && peer" class="reading" aria-label="同源研究结果">
      <p class="source">
        <a :href="active.source.url" rel="noopener noreferrer" target="_blank">{{ active.source.title }} <el-icon><TopRight /></el-icon></a>
        <span>{{ active.source.issuer }}<template v-if="active.source.year"> · {{ active.source.year }}</template></span>
      </p>
      <p class="guidance">两列材料出自同一来源。请逐项核对研究对象和观察指标，避免重复计为两份独立证据。</p>
      <label v-if="options.length > 1" class="peer-choice">
        对照条目
        <select v-model="peerId" aria-label="选择同一来源的对照条目">
          <option v-for="entry in options" :key="entry.id" :value="entry.id">
            {{ entry.metals.map(code => elementNames[code]).join('、') }} · {{ entry.to }}
          </option>
        </select>
      </label>
      <div class="compare" role="region" tabindex="0" aria-label="对照明细">
        <table aria-live="polite">
          <thead>
            <tr>
              <th scope="col">核对项目</th>
              <th v-for="entry in paired" :key="entry.id" scope="col" :data-compare-id="entry.id">
                <small>{{ entry.metals.map(code => elementNames[code]).join('、') }} · {{ entry.studyType }}</small>
                {{ entry.to }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in fields" :key="row.key">
              <th scope="row">{{ row.label }}</th>
              <td v-for="entry in paired" :key="entry.id">{{ entry.study?.[row.key] }}</td>
            </tr>
            <tr>
              <th scope="row">解释限制</th>
              <td v-for="entry in paired" :key="entry.id">{{ entry.limit }}</td>
            </tr>
            <tr>
              <th scope="row">出处定位</th>
              <td v-for="entry in paired" :key="entry.id">{{ entry.source.locator }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { TopRight } from '@element-plus/icons-vue'
import { elementNames, type KnowledgeRelation } from '~/utils/knowledgeTypes'
import type { IndexedStudy } from '~/utils/clinicalKnowledge'

const visible = defineModel<boolean>({ required:true })
const props = defineProps<{ active:KnowledgeRelation; options:IndexedStudy[] }>()
const fields = [
  { key:'population', label:'研究对象' },
  { key:'measure', label:'观察指标' },
  { key:'result', label:'主要发现' },
] as const
const peerId = ref('')
const peer = computed(() => props.options.find(p => p.id === peerId.value) || props.options[0])
const paired = computed(() => peer.value ? [props.active, peer.value] : [])
watch(() => props.active.id, () => { peerId.value = props.options[0]?.id || '' }, { immediate:true })
</script>

<style scoped>
.reading { display:flex; flex-direction:column; gap:12px; max-height:min(70vh,780px); max-height:min(70dvh,780px); font-family:"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif; color:#27435a; line-height:1.65; }
.source,.guidance { margin:0; overflow-wrap:anywhere; }
.source a { color:#2057ac; font-size:15px; font-weight:650; text-decoration:none; }
.source a:hover { text-decoration:underline; }
.source span { display:block; color:#536a7d; font-size:13px; }
.guidance { border-left:3px solid #096961; background:#eff7f5; padding:8px 12px; color:#215952; }
.peer-choice { display:flex; align-items:center; gap:10px; color:#122f47; font-size:14px; font-weight:600; }
.peer-choice select { max-width:calc(100% - 80px); min-width:0; min-height:36px; padding:4px 10px; border:1px solid #becfd8; background:white; color:#122f47; font:inherit; border-radius:6px; }
.compare { overflow:auto; min-height:0; border-radius:8px; border:1px solid #dce5eb; }
:where(a,select,.compare):focus-visible { outline:2px solid #2057ac; outline-offset:3px; }
table { border-collapse:separate; border-spacing:0; table-layout:fixed; width:100%; text-align:left; }
th,td { padding:9px 14px; font-size:14px; overflow-wrap:anywhere; vertical-align:top; }
th { font-weight:650; }
th:first-child { width:94px; color:#47637a; }
th + th,th + td,td + td { border-left:1px solid #dce5eb; }
thead th { position:sticky; top:0; background:#edf4f9; color:#133852; }
thead small { display:block; font-weight:500; color:#516879; font-size:12px; }
tbody th,tbody td { border-top:1px solid #dce5eb; }
tbody tr:nth-child(3) td { color:#124f4f; background:#f3faf8; }
@media (max-width:650px), (max-height:580px) {
  .reading { max-height:66dvh; gap:8px; overflow:auto; }
  .source a,.guidance { font-size:12px; }
  .guidance { padding:7px 9px; }
  .compare { flex:none; overflow:visible; }
  th,td { padding:8px 5px; font-size:12px; }
  th:first-child { width:40px; }
  thead small { font-size:11px; }
}
</style>
