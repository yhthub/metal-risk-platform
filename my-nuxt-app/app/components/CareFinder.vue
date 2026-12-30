<script setup lang="ts">
import { Search, Close, Right } from '@element-plus/icons-vue'
import records from '~/data/g01Archive.json'
import {stations} from '~/utils/clinicalArchive'
import {review} from '~/utils/hypertensionFollowup'
const options=[
  ['随访工作台','/workbench','接收、复核与交接','desk'],
  ['个人高血压干预方案','/plan/hypertension','P-017 · 12 周随访','plan'],
  ['群体干预方案','/plan/hypertension?scope=group','G01 · 铅镉复合暴露','plan'],
  ['高血压专项档案','/assessment?scope=group','按编号查阅','file'],
  ['报告中心','/reports','复核稿与归档文件','library'],
  ['单位反馈单','/reports?view=workplace','职业卫生管理','library'],
  ['本人随访单','/reports?view=participant&id=P-017','家庭血压记录','library'],
  ['群体数据接入','/datainput','公开样本或本地表格','intake'],
  ['单人数据录入','/datainput?mode=individual','检测指标','intake'],
  ['数据整理','/data-cleaning','清洗与格式转换','organize'],
  ['单人风险分析','/risk?mode=individual','当次指标估计','risk'],
  ['群体风险分析','/risk?mode=batch','分布与相对排序','risk'],
  ['方案推荐','/plan','核对风险结果与干预措施','plan'],
  ['职业暴露图谱','/causal','机制与依据','causal'],
  ['医学知识问答','/agent','专题及参考资料','qa'],
] as const
const dialog=ref<HTMLDialogElement>()
const field=ref<HTMLInputElement>()
const query=ref('')
const index=ref(0)
type Result=readonly [string,string,string,(typeof options)[number][3]]
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[\s-]/g,'')
const results=computed<Result[]>(()=>{
  const raw=normalize(query.value)
  // Only the numbered, built-in G01 examples are searchable. Never index uploaded records.
  const code=raw.match(/^p?(\d{1,3})$/)
  const term=code?'p'+code[1]!.padStart(3,'0'):raw
  const pages:Result[]=options.filter(([name,,detail])=>normalize(name+detail).includes(term))
  if(code){
    const r=records.find(row=>normalize(row.id)===term)
    if(r){
      const task=review.find(row=>row[0]===r.id)?.[2]||(r.id==='P-017'?'尿检复核':'')
      if(task) pages.unshift([r.id+' · '+task,'/workbench?task='+r.id,'随访任务','desk'])
      pages.unshift([r.id+' · 个人档案','/assessment?id='+r.id,stations[r.job as keyof typeof stations]+' · 合成档案','file'])
    }
  }
  return pages
})
function resetList(){
  index.value=0
  nextTick(()=>dialog.value?.querySelector('ul')?.scrollTo(0,0))
}
const currentRoute=useRoute()
function homeKey(event:KeyboardEvent){
  if(currentRoute.path!=='/'||event.defaultPrevented||event.isComposing||event.altKey||event.shiftKey)return
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
    event.preventDefault()
    open()
  }
}
onMounted(()=>document.addEventListener('keydown',homeKey))
onBeforeUnmount(()=>document.removeEventListener('keydown',homeKey))
function open(){
  query.value='';index.value=0
  dialog.value?.showModal()
  nextTick(()=>{field.value?.focus();dialog.value?.querySelector('ul')?.scrollTo(0,0)})
}
function move(direction:number){
  if(!results.value.length)return
  index.value=(index.value+direction+results.value.length)%results.value.length
  dialog.value?.querySelectorAll('li')[index.value]?.scrollIntoView({block:'nearest'})
}
function go(i:number){
  const item=results.value[i]
  if(!item)return
  dialog.value?.close()
  navigateTo(item[1])
}
defineExpose({open})
</script>
<template>
  <dialog ref="dialog" aria-label="查找功能" @click.self="dialog?.close()">
    <div class="window">
      <header>
        <el-icon><Search/></el-icon>
        <input ref="field" v-model="query" type="text" maxlength="40" autocomplete="off" aria-label="查找功能或页面" role="combobox"
          :aria-activedescendant="results.length?'target-'+index:undefined" aria-controls="features" aria-expanded="true"
          placeholder="查找功能，或输入档案编号 P-017" @input="resetList" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)" @keydown.enter="!$event.isComposing&&go(index)"/>
        <button type="button" aria-label="关闭" @click="dialog?.close()"><el-icon><Close/></el-icon></button>
      </header>
      <ul id="features" role="listbox" aria-label="功能">
        <li v-for="([label,to,desc,icon],i) in results" :id="'target-'+i" :key="to" role="option" :aria-selected="i===index" @mousemove="index=i" @click="go(i)">
          <SidebarIcon :name="icon"/><span>{{label}}</span><small>{{desc}}</small><el-icon><Right/></el-icon>
        </li>
      </ul>
      <p v-if="!results.length">未找到匹配项，可查找“随访”“干预”或合成档案 P-001 至 P-036。</p>
      <footer><span>↑ ↓ 选择　 Enter 打开　 Esc 关闭</span><span>{{results.length}} 项</span></footer>
    </div>
  </dialog>
</template>
<style scoped>
dialog{width:min(570px,92vw);margin:clamp(70px,14svh,190px) auto 0;border:0;border-radius:22px;padding:0;overflow:hidden;color:#20283a;box-shadow:0 22px 90px -18px #11244259}
dialog::backdrop{background:#0b1a3838;backdrop-filter:blur(6px)}
.window{display:flex;flex-direction:column;max-height:70dvh;background:#fffffff5}
header,li,button{display:flex;align-items:center;gap:14px}
header{padding:14px 18px 14px 23px;color:#636f82;border-bottom:1px solid var(--line);font-size:19px}
input{font:inherit;font-size:17px;flex:1;min-width:0;color:var(--ink);background:none;outline:none!important;border:none}
button{width:33px;height:33px;border:0;background:#f0f2f6;border-radius:50%;justify-content:center;color:#555f74;font-size:17px}
ul{overflow:auto;max-height:370px;margin:0;padding:9px;overscroll-behavior:contain}
li{font-size:15px;font-weight:550;border-radius:12px;padding:12px 14px;cursor:pointer}
li :deep(svg.sidebar-icon){width:21px;height:21px;padding:0}
li .el-icon{opacity:0;margin-left:auto}
li[aria-selected=true]{background:#edf3ff;color:#184fca}
li[aria-selected=true] .el-icon{opacity:1}
small,footer,p{font-size:13px;font-weight:400;color:var(--muted)}
footer{font-size:12px;border-top:1px solid var(--line);padding:13px 22px}
p{text-align:center;padding:36px 15px}
@media(max-width:520px){footer,small{display:none}header{padding-inline:16px}.window{max-height:66dvh}dialog{margin-top:10dvh}}
@media(min-width:521px){footer{display:flex;justify-content:space-between}}
@media(prefers-reduced-motion:no-preference){
  dialog[open]{animation:search-in .22s cubic-bezier(.16,.86,.3,1)}
  @keyframes search-in{from{opacity:0;transform:translateY(-9px) scale(.98)}}
}
@media print{dialog{display:none}}
</style>
