<template>
  <article class="evidence" :class="path.kind" :data-evidence-id="path.id">
    <header>
      <span class="category"><i aria-hidden="true" />{{ relationKinds[path.kind] }}</span>
      <span>{{ path.studyType }}<template v-if="path.source.year"> · {{ path.source.year }}</template></span>
    </header>
    <p class="subject">{{ path.from }}</p>
    <h3>{{ path.to }}</h3>
    <p class="finding">{{ path.finding }}</p>
    <div class="boundary"><strong>适用范围</strong><p>{{ path.limit }}</p></div>
    <details v-if="path.detail" :key="path.id"><summary>查看研究数据</summary><p>{{ path.detail }}</p></details>
    <a :href="path.source.url" target="_blank" rel="noopener noreferrer" class="source-link">
      <span class="source-caption"><el-icon><Reading /></el-icon>{{ path.source.url.startsWith('https://pubmed.ncbi.nlm.nih.gov/') ? '查看论文摘要与出处' : '查看来源' }} <el-icon><TopRight /></el-icon></span>
      <strong>{{ path.source.title }}</strong>
      <small>{{ path.source.issuer }}<template v-if="path.source.year"> · {{ path.source.year }}</template><br>{{ path.source.locator }}</small>
    </a>
  </article>
</template>
<script setup lang="ts">
import { Reading, TopRight } from '@element-plus/icons-vue'
import { relationKinds, type KnowledgeRelation } from '~/utils/knowledgeTypes'
defineProps<{ path: KnowledgeRelation }>()
</script>
<style scoped>
.evidence { --accent:#257a75; --tint:#eef7f4; min-width:0; overflow-wrap:anywhere; padding:clamp(17px,2vw,30px); color:#243849; }
.mechanism { --accent:#92542d; --tint:#fbf4e9; }.control { --accent:#465c95; --tint:#eef2fa; }
header { display:flex; flex-wrap:wrap; align-items:center; gap:6px 11px; font-size:var(--type-caption); color:#536876; }
.category { display:inline-flex; align-items:center; gap:6px; padding:3px 8px; color:var(--accent); background:var(--tint); border-radius:5px; font-weight:var(--weight-semibold); }.category i { width:8px; height:8px; border-radius:50%; background:var(--accent); }
h3 { margin:3px 0 0; font-size:var(--type-section); font-weight:var(--weight-bold); line-height:var(--leading-heading); letter-spacing:normal; }
.subject { margin:18px 0 0; font-size:var(--type-caption); color:#596d75; }
.finding { margin:16px 0; font-size:var(--type-body); line-height:var(--leading-body); }
.boundary { border-left:2px solid var(--accent); border-radius:0 6px 6px 0; padding:9px 12px; background:var(--tint); }
.boundary strong { font-size:var(--type-caption); color:var(--accent); }.boundary p, details p { margin:3px 0 0; color:#50636c; font-size:var(--type-body); line-height:var(--leading-body); }
details { margin-top:12px; font-size:var(--type-control); }summary { cursor:pointer; color:#3c606d; }
.source-link { display:block; margin-top:20px; padding-top:14px; border-top:1px solid #dbe4e5; text-decoration:none; color:#305568; }
.source-caption { display:flex; align-items:center; gap:6px; font-size:var(--type-control); font-weight:var(--weight-semibold); }
.source-caption .el-icon:last-child { margin-left:auto; }.source-link strong,.source-link small { display:block; margin-top:5px; font-size:var(--type-caption); line-height:1.55; }.source-link strong { font-size:var(--type-control); }.source-link small { color:#5b707b; }
.source-link:hover strong { text-decoration:underline; text-underline-offset:2px; }.source-link:focus-visible,summary:focus-visible { outline:2px solid var(--accent); outline-offset:3px; }
</style>
