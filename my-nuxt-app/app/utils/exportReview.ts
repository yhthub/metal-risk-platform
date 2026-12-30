// Lazy-loaded. All report construction happens in the browser; no patient data is posted.
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Header, Footer, PageNumber,
  ExternalHyperlink, Table, TableCell, TableRow, WidthType, BorderStyle, TableLayoutType, AlignmentType, LineRuleType } from 'docx'
import type {ReviewDraft} from './clinicalDraft'
import {hypertensionEvidence} from './hypertensionEvidence'

const ink='143049', teal='096961', secondary='465E70'
const font={ascii:'Calibri',hAnsi:'Calibri',eastAsia:'微软雅黑',cs:'Calibri'}
const run=(text:string,bold=false,size=22,color=ink)=>new TextRun({text,font,bold,size,color})
const leading=(line:number,after=90)=>({line,lineRule:LineRuleType.EXACT,after})
const para=(text:string)=>new Paragraph({children:[run(text)],spacing:leading(348,98)})
const heading=(text:string)=>new Paragraph({heading:HeadingLevel.HEADING_1,keepNext:true,
  children:[run(text,true,28,teal)],spacing:{...leading(410,100),before:180}})
const full=9820
function rows(labels:string[][],columns:number[]){
  const border={style:BorderStyle.SINGLE,size:4,color:'D4DFE4'}
  return new Table({
    width:{size:full,type:WidthType.DXA},columnWidths:columns,layout:TableLayoutType.FIXED,
    borders:{top:border,left:border,bottom:border,right:border,insideHorizontal:border,insideVertical:border},
    margins:{top:81,bottom:81,left:140,right:140},
    rows:labels.map((items,i)=>new TableRow({tableHeader:i===0,cantSplit:true,
      children:items.map((value,j)=>new TableCell({width:{size:columns[j]!,type:WidthType.DXA},
        shading:{fill:i===0?'164659':i%2===0?'F3F7F8':'FFFFFF'},
        children:[new Paragraph({children:[run(value,!j||!i,21,i===0?'FFFFFF':ink)],spacing:leading(324,0)})]
      }))}))
  })
}
export async function renderReview(data:ReviewDraft,code:string){
  const summary=[
    ['核对项目','本次记录'],
    ['复核稿编号',code+'　仅供本轮资料核对'],
    ['分析对象',data.subject+'　'+data.origin],
    ['模型结果',data.estimates+'。'+data.analysis],
    ['解释范围',data.quality],
    ['原始测量',data.record?data.record.summary+'。'+data.record.detail:
      (data.mode==='batch'?'原表未取得可核对的血压汇总，须查阅原始资料。':'本次未补录实测血压，未使用估计值代填。')],
    ['血压管理',data.status],
    ['作业环境',data.exposure],
  ]
  const lead=data.actions[0]!
  const doc=new Document({
    creator:'智能干预决策系统',title:data.title,description:'模拟演练，未签署的专业复核稿',
    styles:{default:{document:{run:{font,size:22,color:ink},paragraph:{spacing:leading(348,100)}}}},
    sections:[{properties:{page:{size:{width:11906,height:16838},margin:{left:1043,right:1043,top:1290,bottom:1260,header:640,footer:620}}},
      headers:{default:new Header({children:[new Paragraph({children:[run('智能干预决策系统　　职业健康管理　　　'+code+'　　　演练资料　待专业复核',true,19,secondary)]})]})},
      footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[
        run('仅供演练，未经医学签署　　　　　　　　　　第 ',false,18,secondary),
        new TextRun({children:[PageNumber.CURRENT],font,size:18}),run(' 页，共 ',false,18,secondary),
        new TextRun({children:[PageNumber.TOTAL_PAGES],font,size:18}),run(' 页',false,18,secondary)
      ]})]})},
      children:[
        new Paragraph({heading:HeadingLevel.TITLE,children:[run(data.title,true,38)],spacing:{...leading(560,124),before:80}}),
        new Paragraph({children:[run('分析完成时间　'+data.sourceDate+'（北京时间）　　　模型　'+data.version,false,19,secondary)]}),
        heading('一、优先事项'),
        new Paragraph({children:[run(lead.title+'。',true),run(lead.reason)]}),
        para(lead.steps),
        heading('二、分析结果与补充资料'),
        rows(summary,[2000,7820]),
        para(data.mode==='batch'?'成人两项各至少两次有效读数才计算均值。单次明显升高独立去重，可与均值复核重叠。筛查与模型纳入范围不同。':'实测记录与作业信息由使用者补充。模型估计不用于推断病因、确定治疗用药或判定复工。'),
        heading('三、责任分工与复核时点'),
        rows([['工作事项','责任岗位','建议时点'],...data.actions.map(a=>[a.title,a.owner,a.when])],[3860,3440,2520]),
        new Paragraph({pageBreakBefore:true,heading:HeadingLevel.HEADING_1,children:[run('四、实施依据与验收要求',true,28,teal)],spacing:{...leading(424,108),before:0}}),
        ...data.actions.flatMap((a,i)=>[
          new Paragraph({heading:HeadingLevel.HEADING_2,keepNext:true,children:[run((i+1)+'．'+a.title,true,24),
            run('　'+a.refs.map(ref=>'〔'+(data.references.indexOf(ref)+1)+'〕').join(''),false,18,teal)],spacing:{...leading(348,46),before:96}}),
          para(a.reason+' '+a.steps),
          new Paragraph({children:[run('复核要点　',true,21,teal),run(a.check,false,21)],spacing:leading(314,62)})
        ]),
        heading('五、使用依据'),
        ...data.references.map((key,i)=>{
          const ref=hypertensionEvidence[key]
          return new Paragraph({children:[run('〔'+(i+1)+'〕',false,19,secondary),
            new ExternalHyperlink({link:ref.url,children:[new TextRun({text:ref.title,style:'Hyperlink',font,color:'1A5D95',size:19})]}),
            run('　'+ref.source,false,19,secondary)],spacing:leading(286,52)})
        }),
        heading('六、交接记录'),
        para('复核岗位________________　复核日期________________　下次核查日期________________'),
        ...(data.urgent?[
          heading('七、急救联络与转运交接'),
          para('仅在紧急救助已经启动后补记，不得因填写或核对表格延误救治。'),
          rows([['交接项目','现场补记'],['症状发现时间','　'],['急救呼叫时间','　'],['转运及接收机构','　'],['后续联系安排','　']],[2860,6960])
        ]:[]),
        para('待补资料及处理意见____________________________________________________________'),
      ]}]
  })
  return Packer.toBlob(doc)
}
