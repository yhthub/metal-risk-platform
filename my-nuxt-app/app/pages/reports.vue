<script setup lang="ts">
import {ArrowRight, CircleCheck, Document, Download, OfficeBuilding, Printer, User, Link} from '@element-plus/icons-vue'
import {groupMeasures} from '~/utils/hypertensionPlan'
import {hypertensionEvidence} from '~/utils/hypertensionEvidence'
definePageMeta({middleware:'clinical'})
const route=useRoute()
const participant=computed(()=>route.query.view==='participant')
const invalid=computed(()=>route.query.view!==undefined&&route.query.view!=='workplace'&&!participant.value)
const unit=computed(()=>route.query.view==='workplace')
const frame=ref()
watch(()=>route.fullPath,()=>nextTick(()=>frame.value?.top()))
const {draft,tracking,matches,confirmed,exportPlan,exporting,failure}=useClinicalDraft()
const site=groupMeasures.find(item=>item.name==='作业环境控制')!
const {reports,download,verifying,verified,warning}=useArchiveFiles()
const print=()=>window.print()
</script>
<template>
  <CareFrame title="报告中心" ref="frame">
    <template #header><NuxtLink class="text-link" to="/workbench">随访工作台<el-icon><ArrowRight/></el-icon></NuxtLink></template>
    <div class="care-title no-print">
      <div><h1>报告中心</h1><p>按接收对象查阅、导出或打印报告。</p></div>
      <nav class="scope-tabs" aria-label="接收对象">
        <NuxtLink to="/reports" :aria-current="!unit&&!invalid&&!participant?'page':undefined">专业复核</NuxtLink>
        <NuxtLink :to="participant?route.fullPath:'/reports?view=participant&id=P-017'" :aria-current="participant?'page':undefined">本人随访</NuxtLink>
        <NuxtLink to="/reports?view=workplace" :aria-current="unit?'page':undefined">单位反馈</NuxtLink>
      </nav>
    </div>
    <div class="surface empty-line" role="alert" v-if="invalid">未识别报告接收对象，请从上方重新选择接收对象。</div>
    <CarePatientSheet v-else-if="participant" :id="route.query.id"/>
    <template v-else-if="!unit">
      <section class="surface active-report">
        <div>
          <span class="category">{{draft?'本次分析 · 待复核':'本次分析'}}</span>
          <h2>{{draft?draft.title:'生成本次干预建议书'}}</h2>
          <p>{{draft?draft.origin+'　'+draft.subject+'　'+draft.sourceDate:'先完成风险分析，再核对干预措施及适用条件。'}}</p>
          <p v-if="draft&&!confirmed">请先在方案推荐页核对对象和待补项目。</p>
          <p role="alert" v-if="failure">{{failure}}</p>
        </div>
        <div v-if="draft" class="tools">
          <NuxtLink v-if="tracking&&matches" class="ui-btn" to="/workbench?source=analysis">查看交接清单</NuxtLink>
          <NuxtLink class="ui-btn" to="/plan">核对建议</NuxtLink>
          <button type="button" class="ui-btn primary" :disabled="!confirmed||exporting" @click="exportPlan"><el-icon><Download/></el-icon>导出待复核稿</button>
        </div>
        <NuxtLink v-else class="ui-btn primary" to="/plan">进入方案推荐<el-icon><ArrowRight/></el-icon></NuxtLink>
      </section>
      <section class="library">
        <h2>高血压专项报告</h2>
        <p>2026 年 12 月 27 日归档 · 合成案例与模拟随访记录，独立于本次分析。</p>
        <div class="report-list">
          <article v-for="report in reports" :key="report.code" class="surface" :class="{team:report.type!=='个人'}">
            <ClinicalPaper :variant="report.type==='个人'?'person':'team'" />
            <div class="heading">
              <el-icon><User v-if="report.type==='个人'"/><OfficeBuilding v-else/></el-icon>
              <b>{{report.type}}档案　{{report.code}}</b>
              <span>Word　{{report.pages}} 页</span>
            </div>
            <h3>{{report.title}}</h3><p>{{report.text}}</p>
            <div class="tools">
              <NuxtLink class="ui-btn" :to="report.view"><el-icon><Document/></el-icon>在线查阅</NuxtLink>
              <button type="button" class="ui-btn primary" :disabled="!!verifying" @click="download(report)"><el-icon><Download/></el-icon>{{verifying===report.code?'正在核验…':'下载 Word'}}</button>
            </div>
            <footer>
              <NuxtLink class="text-link" :to="report.profile">核对原始记录<el-icon><ArrowRight/></el-icon></NuxtLink>
              <span v-if="verified===report.code" role="status"><el-icon><CircleCheck/></el-icon>与归档文件一致</span>
            </footer>
          </article>
        </div>
        <p class="warn-note" v-if="warning" role="alert">{{warning}}</p>
      </section>
      <aside>
        <h3>资料使用范围</h3>
        <p>个人资料和含编号明细的群体报告仅供专业复核。对单位反馈时，使用不含个人记录的作业环境与防护建议。导出文件由接收人另行妥善保管。</p>
        <NuxtLink class="text-link" to="/reports?view=workplace">查看单位反馈单<el-icon><ArrowRight/></el-icon></NuxtLink>
      </aside>
    </template>
    <template v-else>
      <div class="notice no-print">
        <p>打印内容仅含作业单元、现场问题和整改要求，不含个人编号、诊断或化验结果。</p>
        <button type="button" class="ui-btn primary" @click="print"><el-icon><Printer/></el-icon>打印反馈单</button>
      </div>
      <article class="surface feedback">
        <header><span>G01　铅锌冶炼厂收尘灰回收线</span><b>合成案例　供演练</b></header>
        <h2>作业环境与职业防护反馈单</h2>
        <p class="subline">接收岗位　职业卫生管理部门　　　　资料日期　2026 年 12 月 27 日</p>
        <h3>现场情况</h3>
        <p>{{site.reason}} 请由现场负责人核查整改实施情况，明确复测安排和接收岗位。</p>
        <h3>分工序整改事项</h3>
        <div class="item" v-for="step in site.steps" :key="step[0]"><strong>{{step[0]}}</strong><p>{{step[1]}}</p></div>
        <h3>交接与验收</h3>
        <p>核对受影响范围、隔离记录、设施验收情况及代表性工况复测报告。未取得必要验证资料前，相关任务继续追踪。本单不能作为恢复作业或个人返岗的批准文件。</p>
        <div class="fill"><span>责任岗位</span><span>复测日期</span><span>核验日期</span></div>
        <h3>核查依据</h3>
        <a v-for="id in site.evidence" :key="id" :href="hypertensionEvidence[id].url" target="_blank" rel="noopener noreferrer"><el-icon><Link/></el-icon>{{hypertensionEvidence[id].title}}　{{hypertensionEvidence[id].source}}</a>
        <footer>智能干预决策系统　　限作业环境管理使用，未经专业签署。</footer>
      </article>
    </template>
  </CareFrame>
</template>
<style scoped>
.active-report,.heading,.notice,footer,.feedback header,.feedback a,footer span{display:flex;align-items:center;gap:12px}
.active-report,.notice,.feedback header,footer{justify-content:space-between;flex-wrap:wrap}
.active-report,article,aside{padding:24px clamp(18px,2.2vw,33px)}
.active-report{background:linear-gradient(110deg,#edf8f5,#fff);border-color:#cde3df;gap:18px}
.category,.heading b,footer span{font-size:13px;font-weight:600;color:var(--sea)}
.active-report h2{font-size:21px;margin:6px 0}
.active-report p,aside p,.library p,.heading span,.notice p{color:var(--muted);font-size:14px;line-height:1.8;margin-top:5px}
.library{margin:27px 0 20px}
.report-list{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:16px 0}
.heading .el-icon{font-size:22px;color:var(--sea)}
.heading span{font-size:13px;margin:0 0 0 auto}
.library h3{margin:20px 0 9px;font-size:19px}
.report-list article{display:flex;flex-direction:column}
.report-list p{flex:1;margin:0 0 20px}
.report-list .tools{gap:12px}
footer{margin-top:19px;padding-top:15px;border-top:1px solid var(--line)}
footer span{gap:5px}
aside{background:#eaf0f5;border-radius:12px}
aside a{margin-top:8px}
.notice{margin-bottom:14px}
.feedback{max-width:960px;margin:0 auto;padding:clamp(20px,4vw,64px);color:#1a364c;line-height:1.9}
.feedback header,.feedback footer{font-size:13px;color:var(--muted)}
.feedback h2{font-size:clamp(22px,2vw,28px);margin-top:24px}
.feedback h3{font-size:17px;color:var(--sea);margin:24px 0 7px}
.feedback .subline,.feedback a{font-size:13px;color:#4d6376;margin:8px 0}
.feedback .item{display:grid;grid-template-columns:110px 1fr;padding:14px 4px;border-bottom:1px solid var(--line)}
.feedback a{color:var(--ocean);gap:6px}
.feedback a:hover{text-decoration:underline}
.feedback a .el-icon{flex-shrink:0}
.fill{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:24px}
.fill span{padding:8px 0;border-bottom:1px solid #9caebc}
@media(max-width:820px){.report-list{grid-template-columns:1fr}.heading{gap:7px}.feedback .item{grid-template-columns:1fr}.fill{grid-template-columns:1fr;gap:8px}.active-report p{overflow-wrap:anywhere}}
@media screen{
  .active-report{padding:22px 29px;background:linear-gradient(114deg,#edf3ff,#fff 82%);border-color:#dfe9fc}
  .category{color:#265bc2}
  .library h2{font-size:21px}
  .report-list article{position:relative;isolation:isolate;overflow:hidden;--accent:#245de4;--haze:#e5edff}
  .report-list article.team{--accent:#008574;--haze:#d5f6ef}
  .report-list article::after{content:"";position:absolute;top:0;right:0;width:58%;height:170px;z-index:-1;background:radial-gradient(ellipse at 78% 7%,var(--haze),transparent 70%);opacity:.84}
  .report-list .paper{position:absolute;right:3%;top:13px;width:21%;max-width:132px;transition:transform .3s;z-index:-1}
  article:hover .paper{transform:translateY(-3px) rotate(3deg)}
  .heading .el-icon,.heading b{color:var(--accent)}
  .heading span{margin-left:0;font-size:12px;white-space:nowrap}
  .report-list h3{font-size:clamp(18px,1.3vw,22px);margin-top:22px;letter-spacing:-.02em;max-width:82%}
  .report-list article p{max-width:80%;line-height:1.7;margin-bottom:23px}
  .report-list footer{margin-top:22px;padding-top:18px}
  .report-list .ui-btn{font-size:14px;min-height:40px}
  .report-list .ui-btn.primary{background:#edf3ff;color:#184fce;box-shadow:none;border-color:transparent}
  .report-list .ui-btn.primary:hover{color:white;background:#205be2}
  aside{background:transparent;padding:12px 2px 0;max-width:75em}
  aside h3{font-size:14px}
  aside p{font-size:13px}
}
@media(max-width:1160px){.report-list{gap:14px}.report-list article{padding:20px}.report-list .heading{gap:8px}.report-list .paper{right:2%;width:18%}.report-list .ui-btn{padding-inline:12px}.report-list article p{max-width:100%}.report-list h3{max-width:86%;font-size:18px}}
@media(max-width:870px){.report-list{grid-template-columns:1fr}.report-list article p{max-width:80%}.report-list .paper{max-width:100px}}
@media(max-width:560px){.report-list .paper{width:17%;right:3%;top:8px}.report-list h3{max-width:100%;margin-top:26px}.report-list article p{max-width:none}.report-list .tools{gap:8px}.active-report{padding:19px}.heading span{font-size:11px}.report-list .ui-btn{font-size:13px}}
@media print{
 .feedback{padding:0;border:0;font-size:11pt;line-height:1.7}
 .feedback a{color:inherit}
 .feedback h3{margin:14px 0 6px}
 .feedback .item{grid-template-columns:96px 1fr;padding:10px 0}
 .feedback .fill{grid-template-columns:repeat(3,1fr)}
}
</style>
