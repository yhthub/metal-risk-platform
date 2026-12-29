<template>
  <div class="system-layout agent-chat-page">
    <Sidebar default-active="6" />
    <main class="main-content">
      <header class="page-header">
        <div class="page-heading">
          <NuxtLink to="/" class="home-link"><el-icon><ArrowLeft /></el-icon> 系统首页</NuxtLink>
          <h1>医学知识问答</h1>
        </div>
        <div class="header-actions">
          <button class="service-status" :class="{ available: serviceAvailable, checking: checkingStatus }" :disabled="isGenerating || checkingStatus" title="刷新服务状态" @click="refreshStatus">
            <span class="status-dot" />{{ checkingStatus ? '正在连接' : serviceAvailable ? '服务可用' : '暂不可用' }}<el-icon><RefreshRight /></el-icon>
          </button>
          <el-button class="new-chat" plain :disabled="isGenerating || !chatHistory.length" @click="newConversation"><el-icon><Plus /></el-icon><span>新对话</span></el-button>
        </div>
      </header>

      <details v-if="!publicDemo" class="access-settings">
        <summary>访问设置</summary>
        <div class="access-key-row">
          <label for="rag-access-key">访问密钥</label>
          <el-input id="rag-access-key" v-model="accessKey" type="password" autocomplete="off" placeholder="仅在本次访问中使用" :disabled="isGenerating || checkingStatus" @keydown.enter.prevent="applyAccessKey" />
          <el-button :disabled="isGenerating || checkingStatus" @click="applyAccessKey">应用</el-button>
          <el-button text :disabled="isGenerating || checkingStatus" @click="clearAccessKey">清除</el-button>
        </div>
      </details>

      <div v-if="!checkingStatus && !serviceAvailable && !isGenerating" class="service-notice" role="status">
        <el-icon><InfoFilled /></el-icon><span>{{ statusError ? friendlyError(statusError) : '问答服务暂时不可用，请稍后重试。' }}</span><button @click="refreshStatus">重新连接</button>
      </div>

      <div class="qa-workspace" :class="{ 'qa-welcome': !chatHistory.length }">
        <header v-if="!chatHistory.length" class="welcome-panel">
          <div>
            <h2>今天想了解什么？</h2>
            <p>提出职业暴露与健康问题，阅读解答并查阅文献。</p>
          </div>
          <img class="welcome-evidence-art" :src="evidenceIllustration" data-platform-art="medical-qa" width="180" height="120" alt="" decoding="async">
        </header>

        <div v-if="chatHistory.length" ref="messageListRef" class="conversation-scroll">
          <div class="conversation-content">
            <section class="message-list" aria-label="问答记录" aria-live="polite" aria-relevant="additions text">
              <article v-for="msg in chatHistory" :key="msg.id" :class="['message', msg.role]" :data-message-id="msg.id"
                :data-answer-state="msg.role === 'assistant' ? msg.error ? 'error' : msg.loading ? msg.partialContent ? 'streaming' : 'pending' : 'completed' : undefined">
                <div class="message-body" :class="{ 'pending-body': msg.loading && !msg.partialContent }">
                  <div v-if="msg.role === 'assistant' && (!msg.loading || msg.partialContent)" class="assistant-heading">
                    <RagAvatar role="assistant" class="assistant-avatar" />
                    <div class="message-label">医学知识助手</div>
                  </div>
                  <div v-else-if="msg.role === 'user'" class="message-label">你</div>
                  <RagPending v-if="msg.loading && !msg.partialContent" />
                  <template v-else-if="msg.loading">
                    <p class="stream-status" data-stream-status role="status"><span class="stream-status-dot" aria-hidden="true" />{{ msg.streamPhase === 'validating' ? '正在整理回答与引用' : '正在生成回答' }}<span>内容尚未完成，参考资料将在完成后显示</span></p>
                    <div class="streaming-answer" data-streaming-answer aria-live="off"><RagAnswer :content="msg.partialContent || ''" :citation-ids="[]" /></div>
                  </template>
                  <div v-else-if="msg.error" class="answer-error" role="alert">
                    <strong>这次回答未能完成</strong><p>{{ friendlyError(msg.error) }}</p><button @click="retryQuestion(msg)">重新提问 <span aria-hidden="true">↗</span></button>
                  </div>
                  <template v-else-if="msg.role === 'assistant'">
                    <p v-if="isGeneralKnowledgeAnswer(msg)" class="general-answer-notice" role="note"><el-icon><InfoFilled /></el-icon>{{ generalAnswerNotice }}</p>
                    <p v-for="notice in answerNotices(msg)" :key="notice" class="answer-notice" role="note"><el-icon><InfoFilled /></el-icon>{{ notice }}</p>
                    <RagAnswer :content="answerContent(msg)" :citation-ids="citationIds(msg)" @citation="openCitation(msg, $event)" />
                    <div class="answer-actions">
                      <button v-if="referenceCards(msg).length" class="references-button" @click="openEvidenceDrawer(msg)"><el-icon><Collection /></el-icon>参考资料 <span>{{ referenceCards(msg).length }}</span><el-icon><ArrowRight /></el-icon></button>
                      <button class="copy-answer" :disabled="!msg.content" @click="copyText(msg.content)"><el-icon><DocumentCopy /></el-icon>复制</button>
                    </div>
                  </template>
                  <div v-else class="user-text">{{ msg.content }}</div>
                </div>
                <RagAvatar v-if="msg.role === 'user'" role="user" class="user-avatar" />
              </article>
            </section>
          </div>
        </div>

        <footer class="composer-area">
          <div class="composer-wrap">
            <section class="composer" aria-label="输入问题">
              <textarea ref="inputRef" v-model="userInput" placeholder="例如：铅暴露与高血压" :disabled="isGenerating" :maxlength="2000" rows="2" aria-label="医学问题" @keydown="handleInputKeydown" />
              <div class="composer-actions">
                <small class="keyboard-hint">Enter 发送 · Shift + Enter 换行</small>
                <div class="send-actions"><small v-if="userInput.length">{{ userInput.length }}/2000</small><el-button type="primary" :loading="isGenerating" :disabled="!userInput.trim() || !canSend" @click="sendMessage"><el-icon v-if="!isGenerating"><Position /></el-icon>{{ isGenerating ? '回答中' : '发送' }}</el-button></div>
              </div>
            </section>
            <p class="privacy-note">回答仅供健康信息参考，不替代专业诊疗建议；请勿输入个人敏感信息</p>
          </div>
        </footer>

        <section v-if="!chatHistory.length" class="prompt-library" aria-labelledby="prompt-heading">
          <h3 id="prompt-heading">从这些问题开始</h3>
          <div class="quick-prompts">
            <button v-for="prompt in quickPrompts" :key="prompt.id" type="button" :class="prompt.id" :disabled="isGenerating" @click="sendQuickPrompt(prompt.question)">
              <img class="prompt-art" :src="prompt.art" :data-prompt-art="prompt.id" alt="" width="76" height="60">
              <span class="prompt-label">{{ prompt.label }}</span>
              <span class="prompt-question">{{ prompt.question }}</span>
              <el-icon class="prompt-arrow" aria-hidden="true"><ArrowRight /></el-icon>
            </button>
          </div>
        </section>
      </div>

      <el-drawer v-model="evidenceDrawerVisible" title="参考资料" size="min(600px, 100vw)" destroy-on-close @opened="scrollToReference">
        <div class="reference-drawer">
          <p class="drawer-note">{{ activeDrawerMsg?.answerMode === 'prepared_answer' ? '以下为回答引用的资料。要点为整理说明，可通过来源链接阅读全文。' : '以下为本次回答实际引用的资料。节选不代表完整文献，可通过来源链接进一步阅读。' }}</p>
          <el-empty v-if="!drawerCards.length" description="本次回答没有可展示的引用资料" />
          <article v-for="card in drawerCards" :id="referenceElementId(card)" :key="card.chunk_id" :class="['reference-card', { selected: selectedCitation === card.citation_id }]">
            <div class="reference-heading"><span class="citation-badge">{{ card.citation_id }}</span><span>{{ referenceSource(card) }}</span></div>
            <h3>{{ card.title || '资料标题未提供' }}</h3>
            <p v-if="referenceIdentifier(card)" class="reference-identifier">{{ referenceIdentifier(card) }}</p>
            <template v-if="card.content_type === 'editorial_summary'"><p class="reference-identifier">资料要点</p><div class="reference-excerpt">{{ card.summary }}</div></template>
            <div v-else class="reference-excerpt">{{ card.context_excerpt || card.text || '本次回答未提供资料节选。' }}</div>
            <a v-if="sourceUrl(card)" :href="sourceUrl(card)" target="_blank" rel="noopener noreferrer" class="source-link">查看来源 <span aria-hidden="true">↗</span></a>
          </article>
        </div>
      </el-drawer>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onDeactivated, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Collection, DocumentCopy, InfoFilled, Plus, Position, RefreshRight } from '@element-plus/icons-vue'
import { plainAnswer, sourceLabel, sourceUrl, retrievalPresentation, chatAvailability, isGeneralKnowledgeAnswer, generalKnowledgeNotice, responseEvidence } from '~/utils/ragPresentation'
import type { EvidenceCard, RagMessage } from '~/utils/ragPresentation'
import type { AgentStreamPhase } from '~/utils/agentStream'
import evidenceIllustration from '~/assets/illustrations/workflow/medical-evidence.svg?no-inline'
import bloodPressureArt from '~/assets/illustrations/prompts/blood-pressure.svg?no-inline'
import kidneyStudyArt from '~/assets/illustrations/prompts/kidney-study.svg?no-inline'
import mixedMetalsArt from '~/assets/illustrations/prompts/mixed-metals.svg?no-inline'
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import { createRiskPresentationCycle } from '~/utils/riskPresentation'

useHead({ title: `医学知识问答 · ${PRODUCT_SHORT_NAME}` })

type VisitorMessage = RagMessage & { generationTruncated?: boolean; partialContent?: string; streamPhase?: AgentStreamPhase; preparedRequested?: boolean }
const { agentChatStream, getAgentStatus, getModels, setApiKey } = useApi()
const publicDemo = String(useRuntimeConfig().public.publicDemo) === 'true'
const accessKey = ref('')
const runtimeStatus = ref<Record<string, any> | null>(null)
const statusError = ref('')
const checkingStatus = ref(false)
const localModels = ref<{ name: string; ready: boolean }[]>([])
const currentModel = ref('')
const userInput = ref('')
const enableDeepThink = ref(true)
const isGenerating = ref(false)
const chatHistory = ref<VisitorMessage[]>([])
const messageListRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)
const evidenceDrawerVisible = ref(false)
const activeDrawerMsg = ref<VisitorMessage | null>(null)
const selectedCitation = ref('')
let nextMessageId = 0
let activeGeneration: { controller: AbortController; messageId: number } | null = null
let streamScrollScheduled = false
const preparedPresentation = createRiskPresentationCycle({ minimumMs: 10000 })

const quickPrompts = [
  { id: 'blood-pressure', label: '暴露与健康', question: '铅暴露与高血压', art: bloodPressureArt },
  { id: 'kidney-study', label: '研究证据', question: '镉暴露与肾损伤', art: kidneyStudyArt },
  { id: 'mixed-metals', label: '复合暴露', question: '砷与镉复合暴露', art: mixedMetalsArt },
]
const modelReady = computed(() => runtimeStatus.value?.model?.ready === true && localModels.value.some(model => model.name === currentModel.value && model.ready))
const retrievalState = computed(() => retrievalPresentation(runtimeStatus.value?.retrieval))
const serviceAvailable = computed(() => chatAvailability(runtimeStatus.value, modelReady.value, retrievalState.value.ready))
const successfulHistory = () => {
  const history: { role: 'user' | 'assistant'; content: string }[] = []
  for (let index = 0; index < chatHistory.value.length - 1; index++) {
    const user = chatHistory.value[index]
    const assistant = chatHistory.value[index + 1]
    if (user?.role === 'user' && assistant?.role === 'assistant' && !assistant.error && !assistant.loading && assistant.content) history.push({ role: 'user', content: user.content }, { role: 'assistant', content: assistant.content })
  }
  return history.slice(-12)
}
const preparedEligible = computed(() => quickPrompts.some(prompt => prompt.question === userInput.value.trim()) && successfulHistory().length === 0 && ['', 'gpt-6.1-sol'].includes(currentModel.value))
const canSend = computed(() => !isGenerating.value && (preparedEligible.value || (serviceAvailable.value && !checkingStatus.value)))
const corpusName = computed(() => runtimeStatus.value?.corpus?.name || '')
const messageRetrieval = (msg: VisitorMessage) => retrievalPresentation(msg.retrieval, { bm25: msg.sparseHits.length, medcpt: msg.denseHits.length })
const generalAnswerNotice = '本次回答未获检索资料支持，仅供一般知识参考'
// Only remove exact known transport notices at the start; keep all substantive limitations in the answer.
const fallbackPrefixes = [
  generalAnswerNotice,
  generalAnswerNotice + '。',
  generalKnowledgeNotice,
  '检索信息不足。以下为模型一般知识回答，未获本次检索证据支持，不构成诊断或治疗建议。',
  '检索信息不足；以下为模型一般知识回答，未获本次检索证据支持。'
]
const answerContent = (msg: VisitorMessage) => {
  if (!isGeneralKnowledgeAnswer(msg)) return msg.content
  const content = msg.content.trimStart()
  const prefix = fallbackPrefixes.find(notice => content.startsWith(notice) && (!content.slice(notice.length) || /^\s/.test(content.slice(notice.length))))
  return prefix ? content.slice(prefix.length).trimStart() : msg.content
}
const referenceCards = (msg: VisitorMessage) => isGeneralKnowledgeAnswer(msg) ? [] : msg.evidenceCards.filter(card => card.is_cited && /^E[1-9]\d*$/.test(String(card.citation_id || '')))
const citationIds = (msg: VisitorMessage) => referenceCards(msg).map(card => String(card.citation_id))
const drawerCards = computed(() => activeDrawerMsg.value ? referenceCards(activeDrawerMsg.value) : [])
const referenceSource = (card: EvidenceCard) => {
  const labels: Record<string, string> = { pubmed: 'PubMed', textbooks: '医学教材', statpearls: 'StatPearls', normative: '规范资料', scientific: '科学文献', guidelines: '指南资料' }
  return labels[String(card.source)] || sourceLabel(card)
}
const referenceIdentifier = (card: EvidenceCard) => card.standard_no_or_doi || card.doi || (card.pmid ? `PMID ${card.pmid}` : '')
const referenceElementId = (card: EvidenceCard) => `reference-${String(card.citation_id || '').replace(/[^A-Za-z0-9_-]/g, '')}`
const answerNotices = (msg: VisitorMessage) => {
  const notices: string[] = []
  if (msg.generationTruncated) notices.push('回答可能未完整显示，可缩小问题范围后重新提问。')
  if (!isGeneralKnowledgeAnswer(msg)) {
    const diagnostics = msg.retrieval.diagnostics || {}
    if (msg.retrieval.degraded || diagnostics.partial || diagnostics.search_state === 'partial' || diagnostics.failed_sources?.length || msg.warnings.some(warning => /检索未完成|检索.*超时|分库.*(?:失败|未访问)/.test(warning))) notices.push('部分资料暂未检索完成，回答仅基于本次可用资料。')
    if (msg.status === 'insufficient_evidence') notices.push('暂未找到足够资料，请补充问题背景或换个问法。')
  }
  return notices
}
const friendlyError = (error: string) => {
  if (/已中断|离开页面|AbortError/i.test(error)) return '本次回答已中断。问题已保留，可重新提问。'
  if (/尚未收到完整结果|流式回答|增量格式/.test(error)) return '回答传输未能完成，请重新提问。'
  if (/401|403|访问密钥|unauthori[sz]ed|forbidden/i.test(error)) return publicDemo ? '服务访问暂时受限，请稍后重试。' : '访问验证未通过，请检查访问设置。'
  if (/429|busy|繁忙/i.test(error)) return '当前提问较多，请稍后重试。'
  if (/timeout|timed out|504|超时/i.test(error)) return '等待回答超时，请稍后重试或缩短问题。'
  if (/未返回回答内容|empty answer/i.test(error)) return '未收到有效回答，请重新提问。'
  if (/network|fetch|连接|503|unavailable/i.test(error)) return '暂时无法连接问答服务，请稍后重试。'
  return '暂时无法完成回答，请稍后重试。'
}
const refreshStatus = async () => {
  if (checkingStatus.value || isGenerating.value) return
  checkingStatus.value = true
  statusError.value = ''
  try {
    const [statusResult, modelResult] = await Promise.all([getAgentStatus(), getModels()])
    if (!statusResult.success || !statusResult.data) throw new Error(statusResult.error || '无法获取问答服务状态')
    runtimeStatus.value = statusResult.data as Record<string, any>
    if (!modelResult.success || !modelResult.data) throw new Error(modelResult.error || '无法获取模型列表')
    const payload = modelResult.data as Record<string, any>
    localModels.value = (Array.isArray(payload.models) ? payload.models : []).filter((model: any) => model && typeof model.name === 'string').map((model: any) => ({ name: model.name, ready: model.ready === true }))
    currentModel.value = localModels.value.some(model => model.name === payload.default) ? payload.default : localModels.value[0]?.name || ''
  } catch (error: any) {
    runtimeStatus.value = null
    localModels.value = []
    currentModel.value = ''
    statusError.value = error?.message || '获取服务状态失败'
  } finally { checkingStatus.value = false }
}
const applyAccessKey = () => { if (publicDemo) return; setApiKey(accessKey.value); accessKey.value = ''; refreshStatus() }
const clearAccessKey = () => { if (publicDemo) return; setApiKey(''); accessKey.value = ''; refreshStatus() }
const scrollToBottom = async () => { await nextTick(); messageListRef.value?.scrollTo({ top: messageListRef.value.scrollHeight, behavior: 'smooth' }) }
const scrollToAnswerStart = async (messageId: number) => {
  await nextTick()
  if (isGenerating.value) return
  const list = messageListRef.value
  const answer = list?.querySelector<HTMLElement>(`[data-message-id="${messageId}"]`)
  if (list && answer) list.scrollTo({ top: Math.max(0, list.scrollTop + answer.getBoundingClientRect().top - list.getBoundingClientRect().top - 12), behavior: 'auto' })
}
const scrollPartialAnswer = () => {
  if (streamScrollScheduled) return
  streamScrollScheduled = true
  void nextTick().then(() => {
    streamScrollScheduled = false
    messageListRef.value?.scrollTo({ top: messageListRef.value.scrollHeight, behavior: 'auto' })
  })
}
const usePrompt = (prompt: string) => { userInput.value = prompt; inputRef.value?.focus() }
const sendQuickPrompt = (prompt: string) => { if (!isGenerating.value) { userInput.value = prompt; return sendMessage() } }
const handleInputKeydown = (event: KeyboardEvent) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); sendMessage() } }
const newConversation = () => {
  if (isGenerating.value) return
  chatHistory.value = []; userInput.value = ''; activeDrawerMsg.value = null; evidenceDrawerVisible.value = false; selectedCitation.value = ''; inputRef.value?.focus()
}
const retryQuestion = (msg: VisitorMessage) => {
  if (isGenerating.value) return
  const index = chatHistory.value.findIndex(item => item.id === msg.id)
  const question = chatHistory.value[index - 1]
  if (question?.role === 'user') usePrompt(question.content)
}
const openEvidenceDrawer = (msg: VisitorMessage) => {
  if (!referenceCards(msg).length) return
  activeDrawerMsg.value = msg; selectedCitation.value = ''; evidenceDrawerVisible.value = true
}
const scrollToReference = async () => {
  if (!selectedCitation.value) return
  await nextTick()
  document.getElementById(`reference-${selectedCitation.value}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
}
const openCitation = (msg: VisitorMessage, citation: string) => {
  if (!citationIds(msg).includes(citation)) return
  activeDrawerMsg.value = msg; selectedCitation.value = citation; evidenceDrawerVisible.value = true; scrollToReference()
}
const copyWithSelection = (content: string) => {
  const focused = document.activeElement as HTMLElement | null
  const input = focused as HTMLInputElement | HTMLTextAreaElement | null
  const start = typeof input?.selectionStart === 'number' ? input.selectionStart : null
  const end = typeof input?.selectionEnd === 'number' ? input.selectionEnd : null
  const direction = input?.selectionDirection || undefined
  const selection = document.getSelection()
  const ranges = selection ? Array.from({ length: selection.rangeCount }, (_, index) => selection.getRangeAt(index).cloneRange()) : []
  const field = document.createElement('textarea')
  field.value = content; field.readOnly = true; field.tabIndex = -1
  field.setAttribute('aria-hidden', 'true')
  Object.assign(field.style, { position: 'fixed', left: '-9999px', top: '0', opacity: '0' })
  try {
    document.body.appendChild(field)
    field.select(); field.setSelectionRange(0, content.length)
    return document.execCommand('copy') === true
  } finally {
    field.remove()
    focused?.focus({ preventScroll: true })
    if (start !== null && end !== null) input?.setSelectionRange(start, end, direction)
    if (selection) { selection.removeAllRanges(); ranges.forEach(range => selection.addRange(range)) }
  }
}
const copyText = async (content: string) => {
  let copied = false
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(content); copied = true }
  } catch { /* HTTP and denied clipboard access use the user-triggered plain-text fallback. */ }
  if (!copied) { try { copied = copyWithSelection(content) } catch { copied = false } }
  if (copied) ElMessage.success('已复制到剪贴板')
  else ElMessage.error('复制未成功，请选择回答文字后手动复制。')
}
const makeMessage = (role: 'user' | 'assistant', content: string): VisitorMessage => ({ id: ++nextMessageId, role, content, loading: false, error: '', status: '', answerMode: '', evidenceSupport: '', evidenceCards: [], boundaries: [], sparseHits: [], denseHits: [], warnings: [], corpusName: corpusName.value, model: {}, retrieval: {}, dualPathSummary: {}, timings: {} })
const interruptGeneration = () => {
  const generation = activeGeneration
  if (!generation) return
  activeGeneration = null
  preparedPresentation.cancel()
  generation.controller.abort()
  const msg = chatHistory.value.find(item => item.id === generation.messageId)
  if (msg) { msg.content = ''; msg.partialContent = ''; msg.error = '回答已中断，请重新提问。'; msg.loading = false }
  isGenerating.value = false
}
const sendMessage = async () => {
  const question = userInput.value.trim()
  if (!question || isGenerating.value) return
  if (question.length > 2000) { ElMessage.warning('问题超过 2000 字符，请缩短后提交。'); return }
  if (!canSend.value) { ElMessage.warning('问答服务暂时不可用，请重新连接后再试。'); return }
  // Send only successful prior turns; interface notices and failed requests are not model context.
  const history = successfulHistory()
  const preparedRequested = preparedEligible.value
  chatHistory.value.push(makeMessage('user', question))
  const responseMessage = makeMessage('assistant', '')
  responseMessage.loading = true
  responseMessage.partialContent = ''
  responseMessage.streamPhase = 'preparing'
  responseMessage.preparedRequested = preparedRequested
  chatHistory.value.push(responseMessage)
  const presentationTicket = preparedRequested ? preparedPresentation.start() : null
  const generation = { controller: new AbortController(), messageId: responseMessage.id }
  activeGeneration = generation
  const currentMessage = () => activeGeneration === generation ? chatHistory.value.find(item => item.id === generation.messageId) : undefined
  userInput.value = ''; isGenerating.value = true; scrollToBottom()
  try {
    const result = await agentChatStream(question, {
      model: currentModel.value, history: history.slice(-12), enableDeepThink: enableDeepThink.value, signal: generation.controller.signal,
      onStatus: phase => { const msg = currentMessage(); if (msg) { msg.streamPhase = phase; msg.preparedRequested = false } },
      onDelta: text => {
        const msg = currentMessage()
        if (!msg) return
        const list = messageListRef.value
        const follow = !list || list.scrollHeight - list.scrollTop - list.clientHeight < 160
        msg.partialContent = (msg.partialContent || '') + text
        if (follow) scrollPartialAnswer()
      }
    })
    const msg = currentMessage()
    if (!msg) return
    if (!result.success || !result.data) throw new Error(result.error || '问答请求失败')
    const data = result.data as Record<string, any>
    const content = plainAnswer(data)
    if (!content && (data.status !== 'insufficient_evidence' || data.answer_mode === 'prepared_answer')) throw new Error('后端未返回回答内容，不能判定生成成功。')
    // Keep an already-complete fixed answer private until its display cycle ends.
    // Transport errors and all actual model/stream responses bypass this wait.
    if (presentationTicket && data.answer_mode === 'prepared_answer' && content) {
      if (!(await preparedPresentation.finish(presentationTicket)) || currentMessage() !== msg) return
    }
    msg.content = content || '检索结果不足以生成有依据的回答。'
    msg.partialContent = ''
    msg.status = String(data.status || 'answered'); msg.answerMode = String(data.answer_mode || ''); msg.evidenceSupport = String(data.evidence_support || '')
    Object.assign(msg, responseEvidence(data))
    msg.warnings = Array.isArray(data.warnings) ? data.warnings.map(String) : []
    msg.model = data.model && typeof data.model === 'object' ? data.model : {}
    msg.retrieval = data.retrieval && typeof data.retrieval === 'object' ? data.retrieval : {}
    msg.dualPathSummary = data.dual_path_summary && typeof data.dual_path_summary === 'object' ? data.dual_path_summary : {}
    msg.timings = data.timings && typeof data.timings === 'object' ? data.timings : {}
    msg.corpusName = data.corpus?.name || corpusName.value
    msg.generationTruncated = data.generation_truncated === true
  } catch (error: any) {
    const msg = currentMessage()
    if (msg) { msg.content = ''; msg.partialContent = ''; msg.error = error?.message || '问答请求失败' }
  } finally {
    const msg = currentMessage()
    if (msg) {
      preparedPresentation.cancel()
      msg.loading = false; activeGeneration = null; isGenerating.value = false
      if (!msg.error && msg.answerMode === 'prepared_answer') await scrollToAnswerStart(msg.id)
      else scrollToBottom()
    }
  }
}
onMounted(refreshStatus)
// Keep completed conversations cached; an unfinished streamed turn is interrupted on departure.
onDeactivated(interruptGeneration)
onBeforeUnmount(interruptGeneration)
</script>

<style scoped>
:global(.application-root > .agent-chat-page ~ .public-demo-note) { display: none; }
.system-layout { --chat-width: 1280px; --chat-gutter: clamp(20px, 2.5vw, 48px); display: flex; height: 100vh; height: 100dvh; overflow: hidden; background: #f7f9fc; color: #263c54; font-family: var(--font-ui); }
.system-layout :deep(.sidebar) { height: 100%; overflow-y: auto; }
.main-content { min-width: 0; flex: 1; display: flex; flex-direction: column; }
.page-header { flex-shrink: 0; display: flex; justify-content: space-between; gap: 24px; align-items: center; padding: 18px 32px 17px; border-bottom: 1px solid #e7edf4; background: #fff; }
.home-link { display: inline-flex; align-items: center; gap: 5px; color: #566b7f; text-decoration: none; font-size: var(--type-caption); margin-bottom: 9px; }
.home-link:hover { color: #2578b6; }
.page-heading h1 { margin: 0; color: #1e3045; font-size: var(--type-title); font-weight: var(--weight-bold); letter-spacing: -.015em; line-height: var(--leading-heading); }
.page-heading p { margin: 7px 0 0; font-size: var(--type-body); line-height: var(--leading-body); color: #586a7e; }
.header-actions { display: flex; align-items: center; gap: 20px; flex-shrink: 0; }
.service-status { display: inline-flex; align-items: center; gap: 7px; padding: 6px 0; border: 0; background: none; font: inherit; font-size: var(--type-caption); color: #667386; cursor: pointer; white-space: nowrap; }
.service-status:disabled { cursor: default; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: #a7b2bf; }
.service-status.available { color: #528075; }
.available .status-dot { background: #60a58e; }
.new-chat { border-radius: 9px; height: 36px; color: #397da9; border-color: #dce6ef; font-size: var(--type-control); font-weight: var(--weight-medium); }
.new-chat .el-icon { margin-right: 6px; }
.access-settings { flex-shrink: 0; background: #fff; padding: 8px 36px; border-bottom: 1px solid #e8eef5; color: #7c8ca0; font-size: var(--type-caption); }
.access-settings summary { width: fit-content; cursor: pointer; }
.access-key-row { display: flex; align-items: center; gap: 10px; max-width: 640px; padding: 12px 0 4px; }
.access-key-row label { white-space: nowrap; }
.service-notice { flex-shrink: 0; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 20px; font-size: var(--type-caption); line-height: var(--leading-body); background: #fff8ed; color: #815b2c; }
.service-notice button { padding: 0; border: 0; background: transparent; color: #967039; text-decoration: underline; white-space: nowrap; cursor: pointer; }
.conversation-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scroll-behavior: smooth; scrollbar-width: thin; scrollbar-color: #cfdae7 transparent; }
.conversation-content { box-sizing: border-box; width: 100%; max-width: calc(var(--chat-width) + var(--chat-gutter) + var(--chat-gutter)); margin: 0 auto; padding: 24px var(--chat-gutter) 28px; }
.qa-workspace { flex: 1; display: flex; flex-direction: column; min-height: 0; }
.qa-welcome {
  --start-width: 880px;
  overflow: auto;
  padding: clamp(28px, 8vh, 100px) var(--chat-gutter) 32px;
}
.qa-welcome > * { box-sizing: border-box; width: 100%; max-width: var(--start-width); margin-inline: auto; flex: none; }
.welcome-panel { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.welcome-panel h2 { margin: 0; color: #182c41; font-size: var(--type-section); font-weight: var(--weight-bold); letter-spacing: -.015em; line-height: var(--leading-heading); }
.welcome-panel p { margin: 12px 0 0; color: #506278; font-size: var(--type-body); line-height: var(--leading-body); }
.welcome-evidence-art { display: block; width: clamp(86px, 12vw, 135px); height: auto; }
.qa-welcome .composer-area { padding: 0; margin-top: 22px; background: none; }
.qa-welcome .composer { padding: 20px; border-radius: 16px; }
.qa-welcome .privacy-note { text-align: left; margin-top: 10px; color: #637184; }
.prompt-library { margin-top: clamp(26px, 4.8vh, 48px); }
.prompt-library h3 { margin: 0 0 12px; color: #33465a; font-size: var(--type-subheading); font-weight: var(--weight-semibold); line-height: var(--leading-heading); }
.quick-prompts { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 14px; }
.quick-prompts button {
  --prompt-color: #275e8e;
  --prompt-tint: #eaf2fa;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: 'art label' 'question arrow';
  align-items: center;
  gap: 14px 8px;
  min-width: 0;
  min-height: 132px;
  padding: 14px 17px 18px;
  border: 1px solid #d5dfe7;
  border-radius: 13px;
  background: linear-gradient(170deg, var(--prompt-tint) -22%, #fff 65%);
  color: #1d344c;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color .18s, box-shadow .18s, transform .18s;
}
.quick-prompts .kidney-study { --prompt-color: #23675d; --prompt-tint: #e7f4ed; }
.quick-prompts .mixed-metals { --prompt-color: #58598b; --prompt-tint: #eeedf8; }
.quick-prompts button:hover { transform: translateY(-2px); border-color: var(--prompt-color); box-shadow: 0 5px 16px #20374f0d; }
.prompt-art { grid-area: art; display: block; width: 68px; height: 54px; object-fit: contain; object-position: left center; }
.prompt-label { grid-area: label; align-self: start; color: var(--prompt-color); font-size: var(--type-caption); font-weight: var(--weight-medium); line-height: 1.5; }
.prompt-question { grid-area: question; font-size: var(--type-subheading); line-height: 1.5; font-weight: var(--weight-semibold); }
.prompt-arrow { grid-area: arrow; justify-self: end; color: var(--prompt-color); font-size: 16px; }
.message-list { display: flex; flex-direction: column; gap: 22px; padding: 0 0 4px; }
.message { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.assistant-heading { display: flex; align-items: center; gap: 11px; margin-bottom: 18px; }
.assistant-avatar { --rag-avatar-size: 34px; --rag-avatar-radius: 11px; }
.user-avatar { --rag-avatar-size: 34px; --rag-avatar-radius: 11px; margin-top: 23px; }
.message-body { min-width: 0; flex: 1; }
.message-label { font-size: var(--type-caption); font-weight: var(--weight-medium); color: #536a7b; }
.message.user { justify-content: flex-end; }
.user .message-body { max-width: min(78%, 880px); flex: 0 1 auto; }
.user .message-label { text-align: right; margin: 0 4px 8px; }
.user-text { background: #eaf2fb; color: #325574; padding: 12px 18px; border: 1px solid #deebf5; border-radius: 15px 4px 15px 15px; line-height: var(--leading-body); font-size: var(--type-body); white-space: pre-wrap; overflow-wrap: anywhere; }
.general-answer-notice, .answer-notice { display: flex; align-items: flex-start; gap: 7px; margin: 0 0 15px; color: #9a7747; background: #fbf4e9; border-radius: 8px; padding: 10px 12px; font-size: var(--type-caption); line-height: var(--leading-body); }
.general-answer-notice .el-icon, .answer-notice .el-icon { margin-top: 4px; flex-shrink: 0; }
.answer-notice { background: #edf3f9; color: #6e849c; }
.answer-error { padding: 17px 19px; border-radius: 12px; background: #fff4f1; color: #a56856; }
.answer-error strong { font-size: var(--type-subheading); font-weight: var(--weight-semibold); }
.answer-error p { font-size: var(--type-body); line-height: var(--leading-body); margin: 9px 0 12px; }
.answer-error button { border: 0; background: none; color: #a56856; font-size: var(--type-control); padding: 0; cursor: pointer; }
.streaming-answer { overflow-wrap: anywhere; line-height: 1.85; }
.stream-status { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; margin: 0 0 14px; color: #4d8198; font-size: var(--type-caption); line-height: var(--leading-body); }
.stream-status > span:last-child { color: #5d7483; font-size: var(--type-note); }
.stream-status-dot { width: 5px; height: 5px; flex: none; border-radius: 50%; background: #6b9ca9; }
.answer-actions { display: flex; align-items: center; gap: 18px; margin-top: 19px; }
.answer-actions button { display: inline-flex; align-items: center; gap: 6px; background: none; border: 0; font-size: var(--type-control); color: #516a7e; padding: 4px 0; cursor: pointer; }
.answer-actions .references-button { color: #5787af; font-weight: var(--weight-semibold); }
.references-button > span { background: #e9f1f9; border-radius: 4px; padding: 1px 5px; margin-left: 1px; font-size: var(--type-note); }
.composer-area { flex-shrink: 0; padding: 8px var(--chat-gutter) 12px; background: linear-gradient(0deg,#f7f9fc 80%,#f7f9fc00); }
.composer-wrap { width: 100%; max-width: var(--chat-width); margin: 0 auto; }
.composer { padding: 13px 17px 11px; border: 1px solid #dbe6f1; border-radius: 16px; background: #fff; box-shadow: 0 5px 24px #3e668d08; transition: border-color .18s, box-shadow .18s; }
.composer:focus-within { border-color: #99bfdc; box-shadow: 0 4px 22px #3e668d0e; }
.composer textarea { display: block; width: 100%; padding: 0; min-height: 46px; max-height: 180px; resize: vertical; box-sizing: border-box; border: 0; outline: none; background: transparent; color: #334d67; font: inherit; font-size: 1rem; line-height: var(--leading-body); }
.composer textarea::placeholder { color: #617588; }
.composer-actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 9px; }
.composer-actions small { color: #617184; font-size: var(--type-note); }
.send-actions { display: flex; align-items: center; justify-content: flex-end; gap: 12px; margin-left: auto; }
.send-actions .el-button { height: 34px; border-radius: 9px; padding: 0 18px; font-size: var(--type-control); }
.send-actions .el-icon { margin-right: 5px; }
.privacy-note { margin: 9px 0 0; text-align: center; font-size: var(--type-note); line-height: var(--leading-body); color: #566b7c; }
.reference-drawer { padding: 0 5px 24px; }
.drawer-note { margin: 0 0 22px; color: #536779; font-size: var(--type-caption); line-height: var(--leading-body); }
.reference-card { padding: 20px; margin-bottom: 16px; border: 1px solid #e4ebf2; border-radius: 13px; background: #fff; scroll-margin-top: 20px; }
.reference-card.selected { border-color: #94bede; background: #f8fbff; }
.reference-heading { display: flex; align-items: center; gap: 9px; color: #546b7d; font-size: var(--type-caption); }
.citation-badge { background: #e8f1fb; color: #4a82af; border-radius: 5px; padding: 3px 6px; font-size: var(--type-caption); font-weight: var(--weight-medium); }
.reference-card h3 { margin: 13px 0 9px; font-size: var(--type-subheading); line-height: var(--leading-heading); color: #385773; font-weight: var(--weight-semibold); overflow-wrap: anywhere; }
.reference-identifier { font-size: var(--type-note); line-height: var(--leading-body); color: #5d6e7d; overflow-wrap: anywhere; }
.reference-excerpt { margin: 14px 0; color: #42596d; line-height: 1.75; font-size: var(--type-body); white-space: pre-wrap; overflow-wrap: anywhere; }
.source-link { display: inline-flex; align-items: center; gap: 7px; text-decoration: none; color: #4882b0; font-size: var(--type-control); }
button:focus-visible, a:focus-visible, summary:focus-visible { outline: 2px solid #78a6cf; outline-offset: 4px; }
.assistant .message-body {
  padding: clamp(18px, 2.2vw, 32px);
  border: 1px solid #dce4eb;
  border-radius: 16px;
  background: white;
  color: #27384b;
  font-size: 1rem;
}
.assistant .message-body.pending-body {
  flex: 0 1 auto;
  max-width: 100%;
  box-sizing: border-box;
  padding: 12px 18px 12px 14px;
  border-radius: 15px;
}
.assistant .message-label { display: flex; align-items: center; gap: 12px; margin: 0; font-size: var(--type-caption); color: #537793; font-weight: var(--weight-semibold); }
.answer-actions { padding-top: 14px; border-top: 1px solid #e0e7ed; }
.answer-actions .references-button { min-height: 36px; color: #215d87; font-weight: var(--weight-semibold); }
.copy-answer { margin-left: auto; }
.composer { border-color: #cad8e3; box-shadow: 0 4px 18px #253d5310; }
.send-actions .el-button:not(.is-disabled) { background: #215e91; border-color: #215e91; }
.send-actions .el-button:not(.is-disabled):hover { background: #15466d; }
@media (max-width: 1024px) {
  .page-header { padding: 14px 20px; }
  .header-actions { gap: 12px; }
  .qa-welcome { padding-top: clamp(26px, 5vh, 58px); }
}
@media (max-width: 600px) {
  .system-layout { --chat-gutter: 14px; }
  .page-header { gap: 8px; padding: 12px var(--chat-gutter); }
  .page-heading { min-width: 0; }
  .home-link { margin-bottom: 5px; font-size: var(--type-caption); color: #566b7f; }
  .header-actions { gap: 9px; }
  .new-chat { padding-inline: 9px; }
  .service-status { min-height: 36px; }
  .access-settings { padding: 7px var(--chat-gutter); font-size: var(--type-caption); }
  .access-key-row { flex-wrap: wrap; }
  .access-key-row .el-input { width: calc(100% - 70px); }
  .welcome-panel { gap: 10px; }
  .welcome-panel p { margin-top: 7px; }
  .welcome-evidence-art { width: clamp(57px, 17vw, 86px); }
  .qa-welcome .composer { padding: 14px; }
  .quick-prompts { grid-template-columns: 1fr; gap: 8px; }
  .quick-prompts button {
    grid-template-columns: 58px minmax(0, 1fr) auto;
    grid-template-areas: 'art label arrow' 'art question arrow';
    gap: 2px 12px;
    min-height: 74px;
    padding: 10px 14px;
  }
  .prompt-art { width: 55px; height: 48px; }
  .prompt-label { align-self: end; }
  .prompt-question { align-self: start; }
  .conversation-content { padding: 16px var(--chat-gutter); }
  .message-list { gap: 16px; }
  .message { gap: 8px; }
  .assistant-avatar, .user-avatar { --rag-avatar-size: 29px; --rag-avatar-radius: 9px; }
  .assistant-heading { margin-bottom: 14px; }
  .assistant .message-body { padding: 16px; }
  .assistant .message-body.pending-body { padding: 10px 13px; }
  .user-text { padding: 10px 14px; font-size: var(--type-body); line-height: var(--leading-body); }
  .composer-area { padding: 7px var(--chat-gutter) max(10px, env(safe-area-inset-bottom)); }
  .composer { padding: 12px 14px; }
  .keyboard-hint { display: none; }
  .send-actions .el-button { min-height: 40px; font-size: var(--type-control); }
  .answer-actions { flex-wrap: wrap; }
  .reference-card { padding: 15px; }
}
@media (max-width: 400px) {
  .page-header { flex-wrap: wrap; }
  .header-actions { flex-wrap: wrap; margin-inline-start: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .conversation-scroll { scroll-behavior: auto; }
  .quick-prompts button { transition: none; }
  .quick-prompts button:hover { transform: none; }
}
</style>
