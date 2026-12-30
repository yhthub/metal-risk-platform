<template>
  <article class="evidence" :class="path.kind" :data-evidence-id="path.id">
    <header>
      <span class="category"><i aria-hidden="true" />{{ relationKinds[path.kind] }}</span>
      <span>{{ path.studyType }}</span>
      <button v-if="clinicalPreview" type="button" class="bookmark" :aria-pressed="relationIds.includes(path.id)"
        title="仅在本次访问内保留" @click="saveRelation(path.id)">
        <el-icon><StarFilled v-if="relationIds.includes(path.id)" /><Star v-else /></el-icon>
        {{ relationIds.includes(path.id) ? '已收藏' : '收藏' }}
      </button>
    </header>
    <h3>{{ path.to }}</h3>
    <p class="subject">{{ path.from }}</p>
    <p class="finding">{{ path.finding }}</p>
    <div class="boundary"><strong>适用范围与限制</strong><p>{{ path.limit }}</p></div>
    <details v-if="path.detail" :key="path.id"><summary>查看研究数据</summary><p>{{ path.detail }}</p></details>
    <a :href="path.source.url" target="_blank" rel="noopener noreferrer" class="source-link">
      <span class="source-caption"><el-icon><Reading /></el-icon>{{ path.source.url.startsWith('https://pubmed.ncbi.nlm.nih.gov/') ? '查看论文摘要与出处' : '查看来源' }} <el-icon><TopRight /></el-icon></span>
      <strong>{{ path.source.title }}</strong>
      <small>{{ path.source.issuer }}<template v-if="path.source.year"> · {{ path.source.year }}</template><br>{{ path.source.locator }}</small>
    </a>
    <NuxtLink v-if="clinicalPreview && related" class="related-question" :to="{ path:'/agent', query:{ topic:related.id } }">
      <el-icon><ChatDotRound /></el-icon>{{ related.label }} <el-icon><ArrowRight /></el-icon>
    </NuxtLink>
  </article>
</template>
<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, ChatDotRound, Reading, Star, StarFilled, TopRight } from '@element-plus/icons-vue'
import { useKnowledgeShelf } from '~/utils/knowledgeShelf'
import { relationKinds, type KnowledgeRelation } from '~/utils/knowledgeTypes'
const props = defineProps<{ path: KnowledgeRelation }>()
const clinicalPreview = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const { relationIds, saveRelation } = useKnowledgeShelf()
const related = computed(() => {
  if (props.path.id === 'pb-sbp') return { id:'blood-pressure', label:'铅暴露与高血压问答' }
  if (props.path.metals.length === 1 && props.path.metals[0] === 'Cd' && props.path.topic === 'renal')
    return { id:'kidney-study', label:'镉暴露与肾损伤问答' }
  return null
})
</script>
<style scoped>
.evidence { --accent:#096961; min-width:0; overflow-wrap:anywhere; background:white; border:1px solid #dce5eb; border-top:3px solid var(--accent); border-radius:12px; padding:clamp(15px,1.35vw,22px); color:#27435a; }
.mechanism { --accent:#8e5324; }.control { --accent:#2057ac; }
.evidence { font-family:"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif; }
header { display:flex; flex-wrap:wrap; align-items:center; gap:6px 11px; font-size:12px; color:#536876; }
.category { display:inline-flex; align-items:center; gap:6px; color:var(--accent); font-weight:650; }.category i { width:8px; height:8px; border-radius:50%; background:var(--accent); }
h3 { margin:11px 0 2px; color:#122f47; font-size:clamp(18px,1.4vw,22px); font-weight:700; line-height:1.4; }
.subject { margin:0; font-size:13px; color:#596d75; }
.finding { margin:13px 0; font-size:15px; line-height:1.75; }
.boundary { border-left:2px solid color-mix(in srgb, var(--accent) 46%, white); padding-left:11px; }
.boundary strong { font-size:12px; color:var(--accent); }.boundary p, details p { margin:3px 0 0; color:#50636c; font-size:13px; line-height:1.75; }
details { margin-top:12px; font-size:13px; }summary { cursor:pointer; color:#3c606d; }
.source-link { display:block; margin-top:14px; padding-top:12px; border-top:1px solid #dce5eb; text-decoration:none; color:#305568; }
.source-caption { display:flex; align-items:center; gap:6px; color:#2057ac; font-size:13px; font-weight:650; }
.source-caption .el-icon:last-child { margin-left:auto; }.source-link strong,.source-link small { display:block; margin-top:5px; font-size:12px; line-height:1.55; }.source-link small { color:#5b707b; }
.source-link:hover strong { text-decoration:underline; text-underline-offset:2px; }.source-link:focus-visible,summary:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
.bookmark,.related-question { display:flex; align-items:center; gap:5px; padding:4px; color:#415e70; background:transparent; border:0; border-radius:5px; font:inherit; cursor:pointer; text-decoration:none; }
.bookmark { margin-left:auto; }
.bookmark .el-icon { font-size:15px; }
.bookmark:hover,.bookmark[aria-pressed=true] { background:#e7f3f0; color:#096961; }
.related-question { padding:8px 9px; margin-top:12px; color:#2057ac; font-size:13px; font-weight:600; background:#f0f5fa; }
.related-question .el-icon:last-child { margin-left:auto; }
.related-question:hover { background:#e7eff8; }
.bookmark:focus-visible,.related-question:focus-visible { outline:2px solid #2057ac; outline-offset:3px; }
@media(max-width:760px) { .bookmark { padding:6px; min-height:36px; } }
</style>
