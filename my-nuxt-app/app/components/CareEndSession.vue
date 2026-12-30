<script setup lang="ts">
const runtime=useRuntimeConfig()
const cloud=String(runtime.public.cloudEdition)==='true'
const modal=ref<HTMLDialogElement>()
const cancel=ref<HTMLButtonElement>()
const busy=ref(false)
const error=ref('')
const eventKey='metal-care-session-ended'
let channel:BroadcastChannel|undefined
function open(){
  error.value=''
  modal.value?.showModal()
  cancel.value?.focus()
}
function closeSession(){
  // Clear the entire SPA including cached pages, current data and active chart stores.
  document.getElementById('__nuxt')?.setAttribute('hidden','')
  window.location.replace(runtime.app.baseURL)
}
function notify(event:StorageEvent){if(event.key===eventKey&&event.newValue)closeSession()}
function onRestore(event:PageTransitionEvent){if(event.persisted)closeSession()}
async function end(){
  if(busy.value)return
  busy.value=true;error.value=''
  if(cloud){
    closeSession()
    return
  }
  try{
    const res=await $fetch<{ended:boolean}>('/api/care/end-session',{
      method:'POST',credentials:'same-origin',body:{confirm:true},retry:0,timeout:15000,
    })
    if(!res.ended)throw Error()
    try{channel?.postMessage('end')}catch{/* storage notification below */}
    try{localStorage.setItem(eventKey,String(Date.now()));localStorage.removeItem(eventKey)}catch{/* unavailable */}
    closeSession()
  }catch(e:any){
    busy.value=false
    error.value=e.response?.status===409?'仍有分析正在进行，请待处理结束后重试。':'未能确认清除结果，请检查本地连接再试。'
  }
}
onMounted(()=>{
  window.addEventListener('pageshow',onRestore)
  if(cloud)return
  window.addEventListener('storage',notify)
  try{
    channel=new BroadcastChannel(eventKey)
    channel.onmessage=e=>{if(e.data==='end')closeSession()}
  }catch{/* storage notification remains available */}
})
onUnmounted(()=>{
  window.removeEventListener('storage',notify)
  window.removeEventListener('pageshow',onRestore)
  channel?.close()
})
defineExpose({open})
</script>
<template>
  <dialog ref="modal" aria-labelledby="close-care-title" @cancel="busy && $event.preventDefault()">
    <h2 id="close-care-title">结束本次试用？</h2>
    <p v-if="cloud">将清空当前标签页的分析结果和演练记录，返回系统首页。此操作不会删除已上传到云端的文件，也不会退出其他标签页。</p>
    <p v-else>将清除本次导入的临时文件、分析结果和演练登记，返回系统首页。同一浏览器中的其他试用标签页也会退出。</p>
    <p>原始文件、固定案例和已下载的报告不受影响。请提前导出需要保留的交接清单。</p>
    <p v-if="error" role="alert">{{error}}</p>
    <div>
      <button type="button" ref="cancel" :disabled="busy" @click="modal?.close()">继续试用</button>
      <button type="button" :disabled="busy" @click="end">{{busy?'正在清除…':cloud?'结束本页试用':'结束并清除'}}</button>
    </div>
  </dialog>
</template>
<style scoped>
dialog{margin:auto;max-width:min(456px,92vw);border:1px solid #d8e2e7;padding:26px;color:#1c3448;border-radius:16px;box-shadow:0 18px 45px #1434492b}
dialog::backdrop{background:#0e2b3d77}
h2{font-size:20px;font-weight:670;margin:0 0 12px}
p{font-size:14px;color:#475f72;line-height:1.8;margin:8px 0}
p[role=alert]{color:#973c23}
div{display:flex;justify-content:flex-end;gap:12px;margin-top:21px}
button{font-size:14px;padding:9px 15px;min-height:42px;border:1px solid #c9d7e0;border-radius:8px;font-weight:610}
button:last-child{background:#933d30;color:white;border-color:#933d30}
button:disabled{opacity:.65}
@media print{dialog{display:none}}
</style>
