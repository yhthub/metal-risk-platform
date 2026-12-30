<template>
  <main class="main-content reference-desk" aria-label="医学知识问答">
    <WorkspaceHeader title="医学知识问答">
      <template #start>
        <NuxtLink to="/workbench" aria-label="返回工作台"><el-icon><ArrowLeft /></el-icon>工作台</NuxtLink>
      </template>
      <NuxtLink to="/causal"><el-icon><Connection /></el-icon>知识图谱</NuxtLink>
    </WorkspaceHeader>
    <header class="desk-bar">
      <NuxtLink to="/workbench" aria-label="返回工作台"><el-icon><ArrowLeft /></el-icon><span>工作台</span></NuxtLink>
      <span aria-hidden="true">/</span>
      <h1>医学知识问答</h1>
      <NuxtLink class="to-atlas" to="/causal"><el-icon><Connection /></el-icon>知识图谱</NuxtLink>
    </header>

    <div v-if="!reading" class="desk-body" :class="{ filtering }">
      <section class="library" aria-labelledby="desk-question">
        <div class="introduction">
          <RagHealthMark />
          <h2 id="desk-question">{{ asking ? '关于职业健康，想了解什么？' : '查阅职业健康资料' }}</h2>
        </div>
        <nav class="desk-modes" aria-label="问答方式">
          <NuxtLink v-if="live" to="/agent" :aria-current="asking ? 'page' : undefined">
            <el-icon><ChatDotRound /></el-icon>{{ hasChat ? '返回对话' : '在线提问' }}
          </NuxtLink>
          <a v-else href="http://8.148.158.242/zhiwei/next/agent/" target="_blank" rel="noopener noreferrer"
             title="在新标签页打开在线问答，不传递本地检索内容">
            <el-icon><ChatDotRound /></el-icon>在线提问<el-icon><TopRight /></el-icon>
          </a>
          <NuxtLink to="/agent?view=library" :aria-current="!asking ? 'page' : undefined"><el-icon><Search /></el-icon>查找资料</NuxtLink>
        </nav>
        <slot v-if="asking" name="ask" />
        <form v-else class="library-search" role="search" aria-label="问答与图谱检索" @submit.prevent="submitSearch">
          <input ref="searchBox" v-model="query" type="search" maxlength="100" autocomplete="off" spellcheck="false"
            enterkeyhint="search" placeholder="输入关键词，例如「镉 肾小管」"
            aria-label="检索本地问答和图谱，可用空格分隔关键词" aria-describedby="search-scope"
            @keydown.esc="clearFilter" />
          <div class="search-tools">
            <button type="button" :aria-pressed="browseAll" @click="toggleLibrary">
              <el-icon><Reading /></el-icon>全部资料
            </button>
            <button type="button" class="shelf" :aria-pressed="savedOnly" title="收藏仅在本次访问内保留"
              aria-label="查看本次访问收藏" @click="toggleShelf">
              <el-icon><StarFilled v-if="savedOnly" /><Star v-else /></el-icon>
              收藏<b v-if="savedCount">{{ savedCount }}</b>
            </button>
            <button type="submit" class="find" aria-label="查找资料" title="查找资料">
              <el-icon><Search /></el-icon>
            </button>
          </div>
        </form>
        <nav v-if="!filtering" class="examples" aria-label="专题问答">
          <button v-for="match in matches" :key="match.item.id" :data-topic="match.item.id"
            type="button" @click="asking ? emit('askExample', match.item.question) : selectMatch(match)">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path v-if="match.item.id === 'blood-pressure'" d="M2 12h5l3-8 4 16 3-8h5" />
              <g v-else-if="match.item.id === 'kidney-study'">
                <path d="M8 4c-4 0-6 4-6 8s2 6 4.5 6C9 18 10 16 9 14l-1-2c-.5-1.5 2.5-2.5 2.5-5A2.9 2.9 0 0 0 8 4Zm8 0c4 0 6 4 6 8s-2 6-4.5 6C15 18 14 16 15 14l1-2c.5-1.5-2.5-2.5-2.5-5A2.9 2.9 0 0 1 16 4Z"/>
                <path d="M8 11c2 0 2.5 2 2.5 4v5m5.5-9c-2 0-2.5 2-2.5 4v5"/>
              </g>
              <g v-else>
                <circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/>
                <path d="m10.5 7.6-4 7.8m7-7.8 4 7.8M8 18h8"/>
              </g>
            </svg>
            {{ match.item.question }}
            <el-icon v-if="questionIds.includes(match.item.id)" aria-label="已收藏"><StarFilled /></el-icon>
          </button>
        </nav>
        <p v-if="asking" class="library-note">支持自由提问与连续追问。请勿输入姓名、证件号码或个人健康资料。</p>
        <p v-else id="search-scope" class="library-note">本地收录 {{ snapshot.cases.length }} 份问答和 {{ knowledgeRelations.length }} 条图谱关系。检索内容仅在当前浏览器处理。</p>

        <section v-if="filtering" class="results" aria-label="查找结果">
          <div class="result-status">
            <h3 ref="resultsTitle" role="status" tabindex="-1">{{ savedOnly ? '本次收藏' : browseAll && !query.trim() ? '全部资料' : '匹配资料' }} · {{ matches.length + paths.length }} 条</h3>
            <button type="button" @click="resetSearch">清除筛选</button>
          </div>
          <p v-if="!matches.length && !paths.length" class="empty">
            {{ savedOnly && !savedCount ? '在问答或图谱中点亮星标，即可在此查阅。本次访问结束后收藏清空。' : '没有找到匹配资料。可缩短关键词，或用空格分隔多个关键词。' }}
          </p>
          <nav v-if="matches.length" class="questions" aria-label="专题问答">
            <h4>专题问答 <span>{{ matches.length }}</span></h4>
            <button v-for="match in matches" :key="match.item.id" type="button" :data-topic="match.item.id" @click="selectMatch(match)">
              <img :src="art[match.item.id]" alt="" width="44" height="36">
              <span>
                <strong>{{ match.item.question }} <el-icon v-if="questionIds.includes(match.item.id)" aria-label="已收藏"><StarFilled /></el-icon></strong>
                <small v-if="match.reference">引用 {{ match.reference.citation_id }} · {{ match.reference.title }}</small>
                <small v-else-if="match.section">定位至{{ match.section.title }}</small>
                <small v-else>{{ match.item.references.length }} 条参考资料</small>
              </span>
              <el-icon><ArrowRight /></el-icon>
            </button>
          </nav>
          <nav v-if="paths.length" class="path-results" aria-label="图谱结果">
            <h4>图谱关系 <span>{{ paths.length }}</span></h4>
            <NuxtLink v-for="path in paths" :key="path.id" :to="atlasLink(path.metals.join(','), path.id)" :data-match-edge="path.id">
              <span>{{ path.to }}<small>{{ path.metals.map(m => elementNames[m]).join('、') }} · {{ path.studyType }}</small></span>
              <el-icon><ArrowRight /></el-icon>
            </NuxtLink>
          </nav>
        </section>
      </section>
    </div>

    <div v-else class="reader">
      <header class="reader-actions">
        <button type="button" class="return" @click="returnToDesk"><el-icon><ArrowLeft /></el-icon>返回资料</button>
        <label class="jump-menu" :title="sections[position]?.title">
          <el-icon><List /></el-icon>目录
          <select aria-label="跳转到本文章节" @change="jumpSelected">
            <option value="">选择章节</option>
            <option v-for="section in sections" :key="section.index" :value="section.index">{{ section.title }}</option>
          </select>
        </label>
        <button type="button" class="text-size" :aria-pressed="large" :aria-label="large ? '标准字号' : '放大字号'" @click="toggleSize">
          <span aria-hidden="true">Aa</span><span class="action-caption">{{ large ? '标准字号' : '放大字号' }}</span>
        </button>
        <button type="button" class="save" :aria-pressed="saved" :aria-label="saved ? '已收藏' : '收藏本文'" title="仅在本次访问内保留" @click="saveQuestion(current.id)">
          <el-icon><StarFilled v-if="saved" /><Star v-else /></el-icon><span class="action-caption">{{ saved ? '已收藏' : '收藏本文' }}</span>
        </button>
        <button type="button" class="source-button" @click="openSources()"><el-icon><Reading /></el-icon>参考资料 {{ current.references.length }}</button>
      </header>
      <div ref="viewport" class="paper" tabindex="0" aria-label="问答正文" @scroll.passive="trackPosition">
        <article ref="article" :class="{ large }" aria-labelledby="question-title">
          <p class="print-only print-title">职业暴露健康教育 · 医学知识问答　资料日期 {{ snapshot.updated_at }}</p>
          <h2 id="question-title" tabindex="-1">{{ current.question }}</h2>
          <div class="answer-credit">
            <RagHealthMark /><strong>医学知识助手</strong>
            <span>本地资料 <time :datetime="snapshot.updated_at">{{ snapshot.updated_at }}</time></span>
          </div>
          <div v-for="section in sections" :key="current.id + section.index" class="chapter" :data-chapter="section.index">
            <h3 v-if="section.index" tabindex="-1">{{ section.title }}</h3>
            <RagAnswer :content="section.body" :citation-ids="citationIds" @citation="openSources" />
          </div>
          <p class="scope-note">供健康教育与资料查阅，不能替代个人诊断或治疗。</p>
          <footer class="end-of-article">
            <button type="button" @click="openSources()"><el-icon><Reading /></el-icon>查看 {{ current.references.length }} 条参考资料</button>
            <button type="button" @click="printQuestion"><el-icon><Printer /></el-icon>打印问答</button>
            <button type="button" @click="jump(0)">返回开头 <el-icon><Top /></el-icon></button>
          </footer>
          <nav class="related" aria-label="相关图谱与干预方案">
            <NuxtLink v-for="link in relatedAtlas[current.id]" :key="link.metal" :to="atlasLink(link.metal, link.edge)">
              <el-icon><Connection /></el-icon>{{ link.label }}图谱
            </NuxtLink>
            <template v-if="current.id === 'blood-pressure'">
              <NuxtLink to="/plan/hypertension">高血压个人方案 <el-icon><TopRight /></el-icon></NuxtLink>
              <NuxtLink to="/plan/hypertension?scope=group">高血压群体方案 <el-icon><TopRight /></el-icon></NuxtLink>
            </template>
          </nav>
          <section class="print-only bibliography">
            <h3>参考资料</h3>
            <p v-for="entry in current.references" :key="entry.citation_id">
              <strong>[{{ entry.citation_id }}] {{ entry.title }}</strong>
              <span>{{ entry.summary }}</span>
              <a v-if="librarySource(entry.url)" :href="librarySource(entry.url)" rel="noopener noreferrer">{{ entry.url }}</a>
            </p>
          </section>
        </article>
      </div>
    </div>

    <el-drawer v-model="showSources" title="参考资料" size="min(530px, 100vw)" append-to-body
      destroy-on-close @opened="focusReference" @closed="onSourcesClosed">
      <div ref="sourceList" class="sources">
        <strong>{{ current.question }}</strong>
        <p>以下为 {{ snapshot.updated_at }} 版问答引用的公开资料与中文要点。原始来源需联网查看。</p>
        <article v-for="refItem in current.references" :key="refItem.citation_id" :data-source-id="refItem.citation_id"
          :class="{ selected: selectedId === refItem.citation_id }" tabindex="-1">
          <header><strong>{{ refItem.citation_id }}</strong>{{ refItem.source === 'pubmed' ? 'PubMed 摘要' : '机构资料' }}</header>
          <h3>{{ refItem.title }}</h3>
          <p>{{ refItem.summary }}</p>
          <a v-if="librarySource(refItem.url)" :href="librarySource(refItem.url)" rel="noopener noreferrer" target="_blank">
            查看原始来源 <el-icon><TopRight /></el-icon>
          </a>
          <div class="cited-by">
            <span>正文引用</span>
            <button v-for="part in sections.filter(item => item.citations.includes(refItem.citation_id))"
              :key="part.index" type="button" :aria-label="'返回' + part.title" @click="returnTo(part.index)">
              {{ part.index ? '第 ' + part.index + ' 节' : '要点' }}
            </button>
          </div>
        </article>
      </div>
    </el-drawer>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onDeactivated, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ChatDotRound, Connection, List, Printer, Reading, Search, Star, StarFilled, Top, TopRight } from '@element-plus/icons-vue'
import snapshot from '~/data/clinicalQuestions.json'
import bloodPressure from '~/assets/illustrations/prompts/blood-pressure.svg?no-inline'
import kidneyStudy from '~/assets/illustrations/prompts/kidney-study.svg?no-inline'
import mixedMetals from '~/assets/illustrations/prompts/mixed-metals.svg?no-inline'
import { knowledgeRelations } from '~/utils/knowledgeCatalog'
import { elementNames } from '~/utils/knowledgeTypes'
import { atlasLink, librarySource, questionSections, relatedAtlas, searchQuestions, searchRelations } from '~/utils/clinicalKnowledge'
import { useKnowledgeShelf } from '~/utils/knowledgeShelf'

const props = defineProps<{ live: boolean; asking: boolean; hasChat: boolean }>()
const emit = defineEmits<{ askExample: [question: string] }>()
const route = useRoute()
const router = useRouter()
const art: Record<string, string> = { 'blood-pressure': bloodPressure, 'kidney-study': kidneyStudy, 'mixed-metals': mixedMetals }
const query = ref('')
const savedOnly = ref(false)
const { questionIds, relationIds, saveQuestion } = useKnowledgeShelf()
const savedCount = computed(() => questionIds.value.length + relationIds.value.length)
const searchBox = ref<HTMLInputElement | null>(null)
const resultsTitle = ref<HTMLElement | null>(null)
const browseAll = ref(false)
const topic = computed(() => snapshot.cases.find(q => q.id === route.query.topic))
const reading = computed(() => !!topic.value)
const current = computed(() => topic.value ?? snapshot.cases[0]!)
const sections = computed(() => questionSections(current.value.answer))
const citationIds = computed(() => current.value.references.map(source => source.citation_id))
const saved = computed(() => questionIds.value.includes(current.value.id))
const keywords = computed(() => query.value.replace(/[？?！!。]+\s*$/, '').trim())
const filtering = computed(() => !props.asking && (!!keywords.value || browseAll.value || savedOnly.value))
const matches = computed(() => searchQuestions(snapshot.cases, props.asking ? '' : keywords.value)
  .filter(match => props.asking || !savedOnly.value || questionIds.value.includes(match.item.id)))
const paths = computed(() => filtering.value ? searchRelations(knowledgeRelations, keywords.value)
  .filter(p => !savedOnly.value || relationIds.value.includes(p.id)) : [])

const article = ref<HTMLElement | null>(null)
const viewport = ref<HTMLElement | null>(null)
const sourceList = ref<HTMLElement | null>(null)
const large = ref(false)
const position = ref(0)
const showSources = ref(false)
const selectedId = ref('')
let jumpAfterClose: number | null = null
let requestedTop: number | null = null

function printQuestion() {
  window.print()
}

function clearFilter() {
  query.value = ''
  savedOnly.value = false
  browseAll.value = false
}

function resetSearch() {
  clearFilter()
  searchBox.value?.focus()
}

function toggleLibrary() {
  const open = !browseAll.value || !!query.value.trim()
  clearFilter()
  browseAll.value = open
}

function toggleShelf() {
  const open = !savedOnly.value
  clearFilter()
  savedOnly.value = open
}

async function submitSearch() {
  if (!filtering.value) browseAll.value = true
  const exact = matches.value.find(match => match.item.question === keywords.value)
  if (exact) return selectMatch(exact)
  await nextTick()
  resultsTitle.value?.focus({ preventScroll: true })
  resultsTitle.value?.scrollIntoView({ block: 'nearest' })
}

function returnToDesk() {
  const previous = router.options.history.state.back
  if (previous === '/agent?view=library' || (!props.live && previous === '/agent')) router.back()
  else void router.replace('/agent?view=library')
}

function trackPosition() {
  if (!viewport.value || !article.value) return
  // More than one short chapter can sit at the bottom of the page. Keep
  // the exact section selected until a manual scroll moves the article.
  if (requestedTop !== null && Math.abs(requestedTop - viewport.value.scrollTop) < 1) return
  requestedTop = null
  if (viewport.value.scrollTop > 0 && viewport.value.scrollTop + viewport.value.clientHeight >= viewport.value.scrollHeight - 1) {
    position.value = sections.value.length - 1
    return
  }
  const boundary = viewport.value.getBoundingClientRect().top + 50
  let active = 0
  for (const chapter of article.value.querySelectorAll<HTMLElement>('[data-chapter]')) {
    if (chapter.getBoundingClientRect().top > boundary) break
    active = Number(chapter.dataset.chapter)
  }
  position.value = active
}

async function toggleSize() {
  const chapter = article.value?.querySelector<HTMLElement>('[data-chapter="' + position.value + '"]')
  const before = chapter?.getBoundingClientRect().top
  large.value = !large.value
  await nextTick()
  if (before !== undefined && chapter && viewport.value && viewport.value.scrollTop > 0) {
    viewport.value.scrollTop += chapter.getBoundingClientRect().top - before
  }
}

function jump(index: number) {
  const target = article.value?.querySelector<HTMLElement>(index ? '[data-chapter="' + index + '"] h3' : 'h2')
  if (!target || !viewport.value) return
  target.focus({ preventScroll: true })
  const y = target.getBoundingClientRect().top - viewport.value.getBoundingClientRect().top
  viewport.value.scrollTop = index ? viewport.value.scrollTop + y - 24 : 0
  requestedTop = viewport.value.scrollTop
  position.value = index
}

function jumpSelected(event: Event) {
  const select = event.target as HTMLSelectElement
  if (select.value) jump(Number(select.value))
  select.value = ''
}

async function selectMatch(match: ReturnType<typeof searchQuestions>[number]) {
  await router.push({ path: '/agent', query: { topic: match.item.id } })
  await nextTick()
  jump(match.section?.index ?? 0)
  if (match.reference) openSources(match.reference.citation_id)
}

function openSources(id = '') {
  if (id && !citationIds.value.includes(id)) return
  selectedId.value = id
  showSources.value = true
}

function focusReference() {
  if (!selectedId.value) return
  const reference = sourceList.value?.querySelector<HTMLElement>('[data-source-id="' + selectedId.value + '"]')
  reference?.focus({ preventScroll: true })
  reference?.scrollIntoView({ block: 'start' })
}

function returnTo(index: number) {
  jumpAfterClose = index
  showSources.value = false
}

function onSourcesClosed() {
  if (jumpAfterClose !== null) jump(jumpAfterClose)
  jumpAfterClose = null
  selectedId.value = ''
}

watch(() => topic.value?.id, (id, previous) => {
  if (!id) {
    jumpAfterClose = null
    showSources.value = false
    if (previous && route.path === '/agent') {
      const entry = searchBox.value?.closest('.library')?.querySelector<HTMLButtonElement>('[data-topic="' + previous + '"]')
      const destination = entry || searchBox.value
      destination?.focus({ preventScroll: true })
      destination?.scrollIntoView({ block: 'nearest' })
    }
  }
  requestedTop = null
  position.value = 0
  if (viewport.value) viewport.value.scrollTop = 0
}, { flush: 'post' })

onDeactivated(() => {
  clearFilter()
  jumpAfterClose = null
  showSources.value = false
})
</script>

<style scoped>
.reference-desk {
  --ink:#181d28; --muted:#667085; --line:#e0e5ee; --blue:#215fed;
  display:flex; flex-direction:column; min-width:0; flex:1; overflow:hidden;
  background:#f6f8fb; color:var(--ink); font-family:inherit;
}
.print-only { display:none; }
.reference-desk :where(button,a), .cited-by button, .sources a {
  cursor:pointer; font:inherit; border:0; background:transparent; color:inherit; text-decoration:none;
  padding:0; -webkit-tap-highlight-color:transparent;
}
.reference-desk :is(button,a):focus-visible, .sources :is(a,button):focus-visible, .jump-menu:focus-within {
  outline:2px solid #215fed; outline-offset:3px;
}
.desk-bar,.desk-bar a,.search-tools,.search-tools button,.examples,.examples button,.result-status,
.reader-actions,.reader-actions button,.jump-menu,.answer-credit,.related,.related a,.end-of-article,
.end-of-article button,.sources a,.sources header,.cited-by { display:flex; align-items:center; }
.desk-bar {
  flex-shrink:0; gap:14px; min-height:60px; padding:6px clamp(16px,2.2vw,36px);
  font-size:14px; background:#fff; border-bottom:1px solid #e8ecf2;
}
.desk-bar a { gap:7px; padding-block:8px; color:#505c70; }
.desk-bar > span { color:#b5bdc9; }
.desk-bar h1 { margin:0; font-size:16px; line-height:1.4; font-weight:650; }
.desk-bar .to-atlas { margin-left:auto; }
@media screen and (min-width:1025px) {
  .desk-bar { display:contents; }
  .desk-bar > :not(h1) { display:none; }
  .desk-bar h1 { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
}
.desk-bar a:hover,.end-of-article button:hover,.sources a:hover { color:#215fed; }
.desk-body { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; }
.library {
  --side:clamp(16px,3vw,32px);
  width:min(832px,100%); box-sizing:border-box; margin-inline:auto; padding:clamp(28px,12vh,158px) var(--side) 44px;
}
.introduction { text-align:center; }
.introduction svg { display:block; width:66px; height:auto; margin:0 auto 18px; }
.introduction h2 {
  margin:0 0 20px; font-size:clamp(26px,2.5vw,37px); font-weight:620; line-height:1.4;
  letter-spacing:-.025em; text-wrap:balance; padding-left:.5em;
}
.desk-modes { display:flex; gap:3px; width:fit-content; margin:0 auto 18px; padding:4px; background:#e9eef6; border-radius:24px; }
.desk-modes a { display:inline-flex; align-items:center; justify-content:center; gap:6px; font-size:14px; color:#455777; padding:8px 16px; font-weight:540; line-height:1.4; border-radius:21px; }
.desk-modes a:hover { color:#164ec3; }
.desk-modes a[aria-current=page] { color:#194fc3; background:white; box-shadow:0 1px 5px #122e5f15; }
.desk-modes .el-icon { font-size:16px; }
.library-search {
  box-sizing:border-box; width:100%; padding:20px 18px 14px; border:1px solid var(--line);
  background:white; border-radius:23px;
  box-shadow:0 3px 9px #182b4d04,0 11px 36px #182b4d0a;
  transition:border-color .16s,box-shadow .16s;
}
.library-search:focus-within { border-color:#a4bdf6; box-shadow:0 0 0 3px #215fed0a,0 10px 32px #24457d0e; }
.library-search input {
  display:block; box-sizing:border-box; min-width:0; width:100%; height:36px; border:0; outline:0;
  padding-inline:7px; font:inherit; color:var(--ink); font-size:17px; background:transparent;
}
.library-search input:focus-visible { outline:none; }
.library-search input::placeholder { color:#788193; }
.search-tools { gap:4px; margin-top:22px; }
.search-tools button {
  gap:7px; font-size:14px; color:#586377; min-height:38px; border-radius:18px; padding:6px 10px;
}
.search-tools .el-icon, .reader-actions .el-icon { font-size:17px; }
.search-tools b { font-weight:600; color:var(--blue); }
.search-tools button:hover, .search-tools button[aria-pressed=true],
.reader-actions button:hover,.jump-menu:hover,.reader-actions button[aria-pressed=true] { color:#1c52c2; background:#edf3ff; }
.search-tools .find {
  justify-content:center; margin-left:auto; height:40px; width:40px;
  border-radius:50%; color:white; background:var(--blue);
}
.search-tools .find:hover { background:#184cc4; color:white; }
.search-tools .find .el-icon { font-size:20px; }
.examples { justify-content:center; gap:10px; margin-top:24px; flex-wrap:wrap; }
.examples button {
  gap:8px; justify-content:center; padding:9px 16px; border:1px solid #dfe5ef;
  background:#fff; border-radius:22px; font-size:14px; line-height:1.55; color:#354054;
}
.examples button:hover { border-color:#b5c9ef; color:#1e56c8; box-shadow:0 3px 12px #253c6c08; }
.examples svg { display:block; width:18px; height:18px; color:#386cd9; }
.examples [data-topic="kidney-study"] svg { color:#257d78; }
.examples [data-topic="mixed-metals"] svg { color:#7163ab; }
.examples .el-icon,.questions strong .el-icon { color:var(--blue); }
.library-note { margin:23px 0 0; text-align:center; color:var(--muted); font-size:13px; line-height:1.7; }
.filtering .library { padding-top:clamp(26px,6vh,76px); }
.filtering .introduction { display:flex; align-items:center; gap:10px; margin-bottom:18px; }
.filtering .introduction svg { margin:0; width:36px; }
.filtering .introduction h2 { font-size:22px; margin:0; padding:0; }
.filtering .library-note { margin:14px 0 0; }
.results { margin-top:24px; }
.result-status { justify-content:space-between; gap:10px; }
.result-status h3 { font-size:16px; line-height:1.5; font-weight:630; margin:0; }
.result-status button { color:#2156bf; font-size:14px; padding:8px 2px; }
.empty { color:var(--muted); font-size:14px; line-height:1.8; margin-top:16px; }
.results nav {
  padding:10px 14px; margin-top:12px; border-radius:18px; border:1px solid #e7ebf1; background:#fff;
}
.results h4 { margin:6px 12px; font-weight:580; font-size:13px; color:var(--muted); }
.results h4 span { margin-left:6px; font-weight:450; }
.questions button,.path-results a {
  box-sizing:border-box; width:100%; display:grid; text-align:left; align-items:center;
  padding:12px; gap:14px; border-radius:12px; line-height:1.55; font-size:15px;
}
.questions button { grid-template-columns:44px minmax(0,1fr) auto; }
.path-results a { grid-template-columns:minmax(0,1fr) auto; }
.questions button:hover,.path-results a:hover { background:#f5f8fd; }
.questions button > .el-icon,.path-results a > .el-icon { color:#758399; }
.questions strong { font-weight:620; }
.questions small,.path-results small {
  margin-top:3px; display:block; color:var(--muted); font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.reader { display:flex; flex-direction:column; flex:1; min-width:0; min-height:0; }
.reader-actions {
  box-sizing:border-box; flex-shrink:0; width:min(888px,100%); margin:0 auto; gap:4px;
  padding:13px 18px; font-size:14px; color:#505c70;
}
.reader-actions button,.jump-menu {
  gap:6px; border-radius:12px; min-height:38px; padding:4px 11px; white-space:nowrap;
}
.reader-actions .return { margin-right:auto; }
.reader-actions .source-button { color:#1b51c4; background:#eaf0ff; }
.reader-actions .text-size span:first-child { font-size:16px; }
.jump-menu { position:relative; }
.jump-menu select { position:absolute; inset:0; height:100%; width:100%; opacity:0; cursor:pointer; }
.paper { flex:1; min-height:0; overflow:auto; scrollbar-width:thin; padding:0 18px 45px; overscroll-behavior:contain; }
.paper:focus-visible { outline:2px solid var(--blue); outline-offset:-3px; }
.paper article {
  box-sizing:border-box; width:min(852px,100%); margin:0 auto;
  padding:clamp(22px,3vw,42px) clamp(24px,3.8vw,52px); font-size:16px; line-height:1.85;
  color:#222936; background:white; border:1px solid #e7ebf1; border-radius:21px; box-shadow:0 5px 22px #142e5305;
}
.paper article.large { font-size:19px; }
.paper h2,.paper h3 { color:var(--ink); font-weight:680; line-height:1.55; }
.paper h2 { margin:0; font-size:clamp(23px,2vw,29px); }
.paper h3 { margin:1.6em 0 .58em; font-size:1.13em; }
.paper :is(h2,h3):focus-visible { outline:2px solid #b5c9ef; outline-offset:3px; border-radius:4px; }
.answer-credit { gap:8px; color:var(--muted); font-size:13px; margin:12px 0 23px; }
.answer-credit svg { width:25px; height:auto; }
.answer-credit strong { color:#404c60; font-size:14px; font-weight:570; }
.answer-credit span { margin-left:auto; }
.answer-credit time { margin-left:4px; }
.scope-note { color:var(--muted); font-size:13px; margin:24px 0 0; }
.chapter :deep(.rag-answer) { line-height:1.9; }
.chapter :deep(.rag-answer strong) { color:var(--ink); font-weight:660; }
.chapter :deep(.rag-citation) {
  background:#eef3fb; color:#2454ad; padding:.08em .38em; font-size:.8em; border-radius:6px;
  font-weight:600; vertical-align:.09em;
}
.chapter :deep(.rag-citation:hover) { background:#dfeaf8; }
.chapter :deep(.rag-answer table) { display:table; width:100%; }
.chapter :deep(.rag-answer td),.chapter :deep(.rag-answer th) { border-color:#e4e8f0; padding:.65em .85em; line-height:1.7; }
.chapter :deep(.rag-answer th) { background:#f6f8fb; color:var(--ink); }
.end-of-article {
  font-size:14px; gap:8px 16px; flex-wrap:wrap; padding-top:13px; color:#505c70;
  margin-top:18px; border-top:1px solid var(--line);
}
.end-of-article button { gap:6px; padding-block:8px; }
.end-of-article button:first-child { margin-right:auto; color:#1d53bf; }
.related { gap:8px; flex-wrap:wrap; margin-top:16px; font-size:14px; }
.related a { gap:6px; padding:6px 14px; border-radius:20px; color:#3e526f; background:#f4f7fb; }
.related a:hover { color:#1d53bf; background:#ecf2ff; }
.sources { font-family:inherit; color:#343d50; font-size:14px; line-height:1.8; overflow-wrap:anywhere; }
.sources > p { margin:5px 0 18px; color:#667085; }
.sources article { padding:18px 16px; border-top:1px solid #e4e8f0; scroll-margin-top:5px; }
.sources article:focus { outline:none; }
.sources article.selected { background:#f3f7ff; border:1px solid #ccddfa; border-radius:16px; }
.sources header { gap:9px; color:#667085; font-size:13px; }
.sources header strong { color:#215fed; font-size:14px; }
.sources h3 { line-height:1.55; color:#181d28; margin:8px 0; font-weight:650; font-size:16px; }
.sources a { width:fit-content; gap:6px; margin:6px 0; color:#2155c2; font-weight:560; }
.cited-by { flex-wrap:wrap; gap:5px 8px; font-size:13px; color:#667085; margin-top:10px; }
.cited-by button { color:#2155c2; background:#eaf0ff; padding:4px 9px; border-radius:8px; }
.cited-by button:hover { text-decoration:underline; }
@media (max-width:760px) {
  .desk-bar { min-height:48px; gap:9px; padding:4px 16px; font-size:13px; }
  .desk-bar h1 { font-size:15px; }
  .library { padding-top:clamp(42px,12vh,112px); }
  .introduction svg { width:54px; margin-bottom:14px; }
  .introduction h2 { font-size:clamp(20px,5.6vw,26px); margin-bottom:24px; }
  .library-search { border-radius:20px; padding:14px 12px 11px; }
  .library-search input { font-size:16px; }
  .search-tools { margin-top:16px; }
  .search-tools button { font-size:13px; padding-inline:8px; }
  .examples { gap:8px; margin-top:18px; }
  .examples button { font-size:13px; padding:9px 12px; gap:6px; }
  .library-note { margin-top:18px; font-size:12px; }
  .filtering .introduction h2 { font-size:17px; }
  .filtering .introduction svg { width:30px; }
  .reader-actions { padding:7px 12px; font-size:13px; }
  .reader-actions button,.jump-menu { padding-inline:7px; }
  .paper { padding:0 10px 26px; }
  .paper article { padding:21px 19px 25px; border-radius:17px; font-size:15px; }
  .paper h2 { font-size:22px; }
  .answer-credit { margin:8px 0 18px; font-size:12px; }
  .answer-credit strong { font-size:13px; }
  .chapter :deep(.rag-answer table) { table-layout:fixed; font-size:.92em; }
  .chapter :deep(.rag-answer td),.chapter :deep(.rag-answer th) { padding:.56em .42em; overflow-wrap:anywhere; }
  .chapter :deep(.rag-answer th:first-child) { width:26%; }
  .chapter :deep(.rag-answer th:nth-child(2)) { width:33%; }
  .related,.end-of-article { font-size:13px; }
}
@media (max-width:540px) {
  .reader-actions .action-caption { display:none; }
  .reader-actions { justify-content:space-between; gap:1px; padding-inline:7px; }
  .reader-actions .return { margin-right:0; }
  .reader-actions button,.jump-menu { padding-inline:6px; gap:4px; }
  .library-note { text-wrap:balance; }
  .results nav { padding:8px; }
  .questions button,.path-results a { padding:10px 8px; gap:10px; }
  .end-of-article button:first-child { flex-basis:100%; }
}
@media (max-width:375px) {
  .desk-bar a:first-child span,.desk-bar > span,.reader-actions .source-button .el-icon { display:none; }
  .reader-actions { font-size:12px; }
  .answer-credit { gap:4px; }
  .paper article { padding-inline:14px; }
  .introduction h2 { font-size:19px; }
  .library-search input { font-size:16px; padding-inline:2px; }
  .examples { flex-direction:column; }
}
@media (max-height:560px) {
  .library,.filtering .library { padding-top:20px; }
  .introduction { display:flex; align-items:center; justify-content:center; gap:10px; margin-bottom:16px; }
  .introduction svg { width:36px; margin:0; }
  .introduction h2 { font-size:19px; margin:0; padding:0; }
}
@media (prefers-reduced-motion:reduce) { .library-search { transition:none; } }
@media print {
  .desk-body,.desk-bar,.reader-actions,.related,.end-of-article,.answer-credit { display:none; }
  .print-only,.reference-desk,.reader,.paper {
    display:block; height:auto; width:auto; max-width:none; padding:0; border:0; border-radius:0; overflow:visible;
    background:#fff; color:#111;
  }
  .paper article,.paper article.large { padding:0; margin:0; font-size:10.5pt; color:#111; max-width:none; width:auto; border:0; box-shadow:none; }
  .paper h2 { font-size:18pt; }
  .paper h2,.paper h3 { break-after:avoid; color:#111; }
  .paper h3 { margin:1em 0 .4em; }
  .print-title { margin:0 0 .8em; padding-bottom:.4em; border-bottom:1px solid #b9c7cc; font-size:10pt; }
  .scope-note { color:#333; font-size:10pt; margin-bottom:10pt; }
  .chapter :deep(.rag-answer) { line-height:1.6; }
  .chapter :deep(.rag-answer p) { margin:.45em 0; orphans:2; widows:2; }
  .chapter :deep(.rag-answer table) { display:table; width:100%; break-inside:avoid; }
  .chapter :deep(.rag-citation) { color:#203d5b; }
  .bibliography p { font-size:9pt; line-height:1.46; margin:.55em 0; break-inside:avoid; overflow-wrap:anywhere; }
  .bibliography a,.bibliography span { display:block; }
  .bibliography a { font-size:8.5pt; }
}
</style>
