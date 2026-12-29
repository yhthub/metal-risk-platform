<template>
  <div class="application-root" :class="{ 'workspace-shell': pageMounted && route.path !== '/' }">
    <!-- 公开演示直接挂载；私有模式完成预检后才启动各页面请求。 -->
    <NuxtPage v-if="pageMounted" :keepalive="{}" />
    <main v-else class="access-bootstrap" aria-live="polite">
      <div class="access-bootstrap-card">
        <span class="access-eyebrow">ZHIWEI · SYSTEM ACCESS</span>
        <h1>{{ checkingAccess ? '正在连接系统' : `欢迎体验${PRODUCT_SHORT_NAME}` }}</h1>
        <p>{{ checkingAccess ? '先确认系统 API 连接，再加载各功能页面。' : '请完成访问检查后进入。密钥仅在本次浏览器运行内存中使用。' }}</p>
        <button v-if="!checkingAccess" class="access-action primary" type="button" @click="openAccessSettings">打开访问设置</button>
      </div>
    </main>

    <p v-if="publicDemo" class="public-demo-note" role="note">公开演示 · 仅使用公开或脱敏数据；HTTP 连接不加密，请勿上传真实个人健康资料。</p>

    <button v-if="!publicDemo" class="access-settings-trigger" type="button" aria-label="系统访问设置" @click="openAccessSettings">
      <span :class="['access-status-dot', { verified: accessVerified }]" aria-hidden="true" />
      访问设置
    </button>

    <el-dialog v-if="!publicDemo" v-model="dialogVisible" title="系统访问设置" width="440px" append-to-body
      :close-on-click-modal="false" :close-on-press-escape="accessVerified" :show-close="accessVerified"
      class="system-access-dialog" @closed="candidateKey = ''">
      <p class="access-description">数据接入、数据清洗与智能问答共用此访问密钥。本地未配置密钥时，系统会直接进入。</p>
      <p class="access-memory-note">公网演示请仅使用公开示例或已脱敏数据；HTTP 连接不加密，请勿上传真实个人健康资料。此处是网站体验密钥，不是模型 API Key。</p>
      <p class="access-current-state" role="status">{{ accessVerified ? '当前会话已通过访问检查' : needsAccessKey ? '此服务器需要访问密钥' : '当前会话尚未通过访问检查' }}</p>
      <form class="access-form" @submit.prevent="verifyCandidateKey">
        <label for="system-access-key">访问密钥</label>
        <input id="system-access-key" ref="keyInput" v-model="candidateKey" type="password" autocomplete="off"
          spellcheck="false" placeholder="填写管理员提供的体验密钥" :disabled="checkingAccess" />
        <p class="access-memory-note">不写入浏览器存储；刷新或关闭页面后需重新填写。请勿填写阿里云账号密码。</p>
        <p v-if="accessError" class="access-error" role="alert">{{ accessError }}</p>
        <div class="access-form-actions">
          <button class="access-action primary" type="submit" :disabled="checkingAccess">{{ checkingAccess ? '正在检查…' : '验证并进入' }}</button>
          <button class="access-action" type="button" :disabled="checkingAccess" @click="checkCurrentAccess">重新检查连接</button>
        </div>
      </form>
      <template #footer>
        <div class="access-dialog-footer">
          <button class="access-clear" type="button" :disabled="checkingAccess" @click="clearSessionAccess">清除本次密钥</button>
          <button v-if="accessVerified" class="access-action" type="button" :disabled="checkingAccess" @click="closeAccessSettings">返回页面</button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { verifySystemAccessResult } from '~/utils/systemAccess'

const { setApiKey, getApiInfo, onAccessRequired } = useApi()
const route = useRoute()
const publicDemoSetting = useRuntimeConfig().public.publicDemo
// 不使用 Boolean(value)：环境配置中的字符串 "false" 不应开启公开模式。
const publicDemo = String(publicDemoSetting) === 'true'
const pageMounted = ref(publicDemo)
const accessVerified = ref(false)
const checkingAccess = ref(false)
const needsAccessKey = ref(false)
const dialogVisible = ref(false)
const candidateKey = ref('')
const accessError = ref('')
const keyInput = ref<HTMLInputElement | null>(null)
let removeAccessListener: (() => void) | undefined

const openAccessSettings = async () => {
  if (publicDemo) return
  candidateKey.value = ''
  dialogVisible.value = true
  await nextTick()
  keyInput.value?.focus()
}
const closeAccessSettings = () => {
  candidateKey.value = ''
  if (accessVerified.value) dialogVisible.value = false
}
const applyProbeResult = (result: Parameters<typeof verifySystemAccessResult>[0], validatedKey?: string) => {
  const verified = verifySystemAccessResult(result)
  accessVerified.value = verified.accepted
  needsAccessKey.value = verified.needsKey
  accessError.value = verified.error
  if (verified.accepted) {
    // 先提交已验证的密钥，再允许任何页面的初始请求运行。
    if (validatedKey !== undefined) setApiKey(validatedKey)
    pageMounted.value = true
    dialogVisible.value = false
  } else dialogVisible.value = true
  // 后续鉴权/网络失败不卸载已经打开的页面，不丢弃用户的表单输入。
  return verified.accepted
}
const checkCurrentAccess = async () => {
  if (publicDemo || checkingAccess.value) return
  checkingAccess.value = true
  accessError.value = ''
  try { applyProbeResult(await getApiInfo()) }
  catch { applyProbeResult({ success: false, error: '访问检查失败，请检查系统连接后重试。' }) }
  finally { checkingAccess.value = false }
}
const verifyCandidateKey = async () => {
  if (publicDemo || checkingAccess.value) return
  const key = candidateKey.value.trim()
  if (!key) { accessError.value = '请填写访问密钥；本地无需密钥时可点击“重新检查连接”。'; return }
  checkingAccess.value = true
  accessError.value = ''
  try {
    const result = await getApiInfo(key)
    applyProbeResult(result, key)
  } catch { applyProbeResult({ success: false, error: '访问检查失败，请检查系统连接后重试。' }) }
  finally { candidateKey.value = ''; checkingAccess.value = false }
}
const clearSessionAccess = async () => {
  if (publicDemo || checkingAccess.value) return
  setApiKey('')
  candidateKey.value = ''
  accessVerified.value = false
  await checkCurrentAccess()
}

onMounted(() => {
  if (publicDemo) return
  removeAccessListener = onAccessRequired(() => {
    accessVerified.value = false
    needsAccessKey.value = true
    accessError.value = '当前请求未通过访问验证。请填写有效密钥；失败的操作不会自动重新提交。'
    candidateKey.value = ''
    dialogVisible.value = true
  })
  checkCurrentAccess()
})
onUnmounted(() => { removeAccessListener?.() })
</script>

<style scoped>
.public-demo-note { position: static; margin: 0; padding: 9px 24px; background: rgba(245, 245, 247, 0.92); border-top: 1px solid rgba(15, 23, 42, 0.065); color: #6e6e73; font-size: 0.74rem; line-height: 1.6; text-align: center; letter-spacing: 0.005em; }
.access-bootstrap {
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  place-items: center;
  background:
    radial-gradient(880px 460px at 22% 8%, rgba(66, 133, 244, 0.1), transparent 65%),
    radial-gradient(760px 420px at 82% 92%, rgba(139, 92, 246, 0.08), transparent 65%),
    #f5f5f7;
  padding: 32px;
}
.access-bootstrap-card {
  box-sizing: border-box;
  width: min(520px, 100%);
  padding: 44px 40px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(15, 23, 42, 0.07);
  border-radius: 26px;
  box-shadow:
    0 2px 6px rgba(0, 0, 0, 0.025),
    0 24px 60px -16px rgba(15, 23, 42, 0.11),
    inset 0 1px 0 rgba(255, 255, 255, 0.96);
}
.access-eyebrow {
  font-family: var(--font-sans);
  color: #0071e3;
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.access-bootstrap h1 {
  font-family: var(--font-display);
  margin: 12px 0 10px;
  color: #1d1d1f;
  font-size: 1.7rem;
  letter-spacing: -0.028em;
}
.access-bootstrap p {
  margin-bottom: 24px;
  font-size: 0.92rem;
  color: #6e6e73;
  line-height: 1.72;
}
.access-settings-trigger {
  position: fixed;
  right: 20px;
  bottom: 18px;
  z-index: 1900;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 9px 16px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(18px) saturate(180%);
  color: #1d1d1f;
  font-size: 0.78rem;
  font-weight: 600;
  box-shadow: 0 8px 24px -6px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.22s var(--ease-standard, ease), box-shadow 0.22s ease;
}
.access-settings-trigger:hover {
  border-color: rgba(0, 113, 227, 0.26);
  color: #0071e3;
  transform: translateY(-1px);
  box-shadow: 0 12px 28px -8px rgba(0, 113, 227, 0.2);
}
.access-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #d97706; }
.access-status-dot.verified { background: #0d9488; box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.16); }
.access-description { margin: 0 0 16px; color: #515154; line-height: 1.7; font-size: 0.85rem; }
.access-current-state { background: rgba(0, 113, 227, 0.07); border: 1px solid rgba(0, 113, 227, 0.16); border-radius: 12px; padding: 10px 14px; color: #0066cc; font-size: 0.84rem; font-weight: 600; }
.access-form { margin-top: 20px; }
.access-form label { display: block; margin-bottom: 8px; color: #1d1d1f; font-size: 0.84rem; font-weight: 600; }
.access-form input { box-sizing: border-box; width: 100%; border: 1px solid rgba(15, 23, 42, 0.14); border-radius: 12px; padding: 11px 14px; color: #1d1d1f; background: #fff; font: inherit; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.access-form input:focus { outline: none; border-color: #0071e3; box-shadow: 0 0 0 4px rgba(0, 113, 227, 0.12); }
.access-memory-note { margin: 9px 0 18px; color: #6e6e73; line-height: 1.65; font-size: 0.76rem; }
.access-error { color: #d92d20; font-size: 0.8rem; line-height: 1.65; font-weight: 500; }
.access-form-actions, .access-dialog-footer { display: flex; align-items: center; gap: 10px; }
.access-dialog-footer { justify-content: space-between; }
.access-action { border: 1px solid rgba(15, 23, 42, 0.14); border-radius: 999px; padding: 9px 18px; background: #fff; color: #1d1d1f; cursor: pointer; font-size: 0.82rem; font-weight: 600; transition: all 0.2s ease; }
.access-action:hover:not(:disabled) { border-color: rgba(15, 23, 42, 0.26); background: #f5f5f7; }
.access-action.primary { color: #fff; background: linear-gradient(180deg, #1a84ff 0%, #0071e3 100%); border-color: #0071e3; box-shadow: 0 4px 12px -2px rgba(0, 113, 227, 0.34); }
.access-action.primary:hover:not(:disabled) { background: linear-gradient(180deg, #1279f0 0%, #0062c8 100%); }
.access-action:disabled, .access-clear:disabled { cursor: wait; opacity: .65; }
.access-clear { padding: 5px 0; border: 0; background: none; color: #6e6e73; font-size: 0.78rem; cursor: pointer; }
.access-clear:hover:not(:disabled) { color: #1d1d1f; text-decoration: underline; }
</style>
