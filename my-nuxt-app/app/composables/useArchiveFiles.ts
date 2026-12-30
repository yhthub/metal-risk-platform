import { archiveChecksum } from '~/utils/archiveChecksum'

// One integrity check for the library and the inline archive reader.
const reports=[
  {title:'个人高血压干预方案与随访评价',code:'P-017',type:'个人',pages:9,
    text:'核对基线与复评结果，查阅用药管理、膳食、测压与岗位复查安排。第 8 页提供复评记录表。',
    href:'/reports/htn-p017.docx',view:'/plan/hypertension',profile:'/assessment?id=P-017',
    hash:'0af05e023b7605cd75c9b46468376eb30d2c02eb6fd0809402b624b4e7de7fcf'},
  {title:'群体高血压干预方案与随访评价',code:'G01',type:'群体',pages:10,
    text:'查看 36 人筛查、配对随访、转诊追踪及作业防护安排。第 9 页提供内部核查表，含个人编号。',
    href:'/reports/htn-g01.docx',view:'/plan/hypertension?scope=group',profile:'/assessment?scope=group',
    hash:'6fb09f3e7a4bcfb3356ceea7dc1fbc8202aa09010226c8adf4252cdb7d126716'}
] as const
export function useArchiveFiles(){
  const base=useRuntimeConfig().app.baseURL.replace(/\/+$/,'')
  const route=useRoute()
  const verifying=ref('')
  const verified=ref('')
  const warning=ref('')
  let request:AbortController|undefined
  function cancelDownload(){
    request?.abort()
    request=undefined
    verifying.value='';warning.value='';verified.value=''
  }
  watch(()=>route.fullPath,cancelDownload,{flush:'sync'})
  onDeactivated(cancelDownload)
  onUnmounted(cancelDownload)
  async function download(report:typeof reports[number]){
    if(verifying.value)return
    const active=new AbortController()
    request=active
    verifying.value=report.code;verified.value='';warning.value=''
    try{
      const res=await fetch(base+report.href,{signal:active.signal,cache:'no-store',credentials:'omit'})
      if(!res.ok)throw Error()
      const file=await res.arrayBuffer()
      const digest=await archiveChecksum(file)
      if(active.signal.aborted)return
      if(digest!==report.hash)throw Error()
      const url=URL.createObjectURL(new Blob([file],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}))
      const link=document.createElement('a')
      link.href=url;link.download='铅镉复合暴露'+report.title+'报告.docx'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(url),30000)
      verified.value=report.code
    }catch{if(!active.signal.aborted)warning.value=report.code+' 报告未能通过完整性核验，已停止下载。请刷新页面后重试。'}
    finally{if(active===request)verifying.value=''}
  }
  return {reports,download,verifying,verified,warning}
}
