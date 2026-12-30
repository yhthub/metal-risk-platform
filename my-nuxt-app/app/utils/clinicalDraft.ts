import type {RecordReview} from './clinicalPressure'
import type {EvidenceId} from './hypertensionEvidence'

export const individualStatus = {
  unknown:'诊断与随访情况尚未核实',
  first:'首次升高，医师安排复测',
  known:'已有诊断，需复核随访安排',
  referral:'医师已建议转诊，回执待查',
  urgent:'出现急症警示，需立即评估',
} as const
export const groupStatus = {
  unknown:'尚未核对诊室筛查台账',
  gaps:'部分对象缺少测量记录',
  review:'已有需复评或转诊名单',
  tracked:'已建立随访台账，需核对结局',
} as const
export const exposureStatus = {
  unknown:'未取得岗位调查资料',
  dust:'已确认有含铅或镉粉尘作业',
  failure:'已报告防护设施故障或作业超限',
  unrelated:'未核实到相关职业接触',
} as const
export type Context = {
  bp:keyof typeof individualStatus | keyof typeof groupStatus
  exposure:keyof typeof exposureStatus
}
export type ReviewInput = {
  mode:'individual'|'batch'
  subject:string
  origin:string
  version:string
  sourceDate:string
  estimates:string
  analysis:string
  quality:string
  skipped:number
  warnings:number|null
  record?:RecordReview|null
}
export type ActionLine = {
  title:string; reason:string; owner:string; when:string; steps:string; check:string; refs:EvidenceId[]
}
export type ReviewDraft = ReviewInput & {
  title:string; status:string; exposure:string; urgent:boolean; actions:ActionLine[]; references:EvidenceId[]
}

// No model estimate is a diagnostic threshold. Only confirmed context can select a clinical pathway.
// Keep the source, action, owner and re-check criterion together for both the UI and editable export.
export function createClinicalDraft(input:ReviewInput, context:Context):ReviewDraft {
  const group=input.mode==='batch'
  const status=(group?groupStatus:individualStatus) as Record<string,string>
  if(!Object.hasOwn(status,context.bp)||!Object.hasOwn(exposureStatus,context.exposure))
    throw new Error('核对项目与当前分析不匹配，请重新选择。')
  const actions:ActionLine[]=[]
  const reading=input.record
  if(reading && (group!==(reading.kind==='survey'))) throw Error('实测记录与分析范围不符。')
  const urgent=!group&&(context.bp==='urgent'||!!reading?.severe)
  const add=(a:ActionLine)=>actions.push(a)
  if(urgent)add({
    title:context.bp==='urgent'?'立即启动急症评估':'优先核实显著升高的读数',owner:'接诊医师与急救人员',when:'立即核对',
    reason:context.bp==='urgent'?'补充核对中报告了急症警示，系统估计值不能排除急性事件。':'至少一次收缩压 ≥180 或舒张压 ≥110 mmHg。单次读数不能判定急症，现时出现此情况应立即由医务人员评估。历史记录需追查当时处置。',
    steps:'停止常规随访流程。若有意识障碍、突发言语或肢体异常、持续剧烈胸背痛等情况，立即呼叫 120，按急救人员指引处置。不要等待系统结果。',
    check:'核实测量与评估记录。涉及急救时，记录联络、转运时间和接收机构。后续随访由医师安排。',refs:['guide','publicHealth',...(reading?.kind==='occupational'?['occupational' as const]:['measure' as const])]
  })
  if(group&&reading?.severeCount)add({
    title:'优先核查单次明显升高记录',owner:'主管医师与随访人员',when:'立即核对',
    reason:'原表有 '+reading.severeCount+' 名成人至少一次收缩压 ≥180 或舒张压 ≥110 mmHg。该项只用于核对原始记录，不能自动判定急症或转诊。',
    steps:'逐人核实测量时间、症状与后续评估，不因均值较低或缺少复测而遗漏。当前明显升高应立即由医务人员评估，出现急症警示时立即呼叫 120。',
    check:'核查复测与评估记录，追踪必要的转诊回执。历史数据查当时处置，另记未能核实者。',refs:['measure','publicHealth']
  })
  if(context.exposure==='failure')add({
    title:'核实现场隔离与整改',owner:'用人单位与职业卫生管理人员',when:'立即核查',
    reason:'据补充登记，存在防护设施故障或作业超限。血液测量无法替代现场评价。',
    steps:'通知现场负责人，按应急程序停止受影响作业、隔离危险区域，组织专业人员排查密闭和排风故障，评估受影响人员。',
    check:'核对整改、设施验收和代表性工况复测报告。复工审批与个人岗位适宜性分别核实。',refs:['safety','control']
  })
  if(!urgent){
    if(group){
      if(context.bp==='unknown'||context.bp==='gaps')add({
        title:context.bp==='gaps'||reading?.missing?'追补缺测与失访记录':reading?.raised?'复查原表中达到核对线的记录':'核对全员血压筛查台账',owner:'健康管理团队',when:'首次核对时',
        reason:(reading?'成人中 '+reading.missing+' 人读数不足，'+reading.raised+' 人达到均值复核界值。':'模型可分析人数与实测覆盖人数分属两个统计范围。')+(input.skipped?'本批有 '+input.skipped+' 人未进入模型，仍需保留筛查资格。':'均值不能说明每个人的血压情况。'),
        steps:(reading?.raised?'由医师核对这 '+reading.raised+' 人的测量方法、历次血压和复诊安排。':'按编号核对测量日期、原始读数及诊断状态。')+'区分未测、未回访及暂未取得资料，逐项指定联系人。',
        check:'分别统计应测、实测与缺测人数。补测另记实际日期，不用估计值填补原记录。',refs:['measure','guide','monitoring']
      })
      if(context.bp==='review')add({
        title:'逐项核查复评与转诊回执',owner:'主管医师与随访人员',when:'按既定转诊时限',
        reason:'补充核对已确认有复评或转诊对象。群体平均值不决定个人转诊。',
        steps:'将复评与转诊分开登记，逐人核查发起日期、到诊情况、接收意见和下一次安排。无法联系者交主管人员跟进。',
        check:'以到诊或复评资料判定落实情况。仅预约、未到诊、回执未到均列为待追踪。',refs:['publicHealth','guide']
      })
      add({
        title:'按随访人群分别评价',owner:'公共卫生与质量管理人员',when:'每次阶段复评',
        reason:context.bp==='tracked'?'现有台账需复核纳入范围和缺测情况。':'筛查、确诊和配对随访的分母不同。',
        steps:'分别列出基线已确诊、本期新确诊、未完成评估和末次缺测人数。仅用同一对象、同一测量口径比较前后变化。',
        check:'报告分子、分母、观察时间和缺失数。对无对照的变化仅作描述，不作因果归因。',refs:['monitoring','workplace']
      })
    }else if(context.bp==='referral'){
      add({
        title:'追踪转诊与后续复评',owner:'主管医师与随访人员',when:'按转诊要求及时核查',
        reason:'已登记医师转诊意见，接收结果尚待核实。',
        steps:'核对转诊原因、时间、接收机构及实际就诊情况。对符合基本公卫相应转诊情形者，在两周内追踪转诊结果。紧急情况立即处理。',
        check:'记录接诊意见和复诊安排。尚未取得回执时持续追踪。',refs:['publicHealth','guide']
      })
    }else if(context.bp==='known'){
      add({
        title:'核查既往诊断与治疗落实情况',owner:'主管医师与随访人员',when:'本次随访',
        reason:'补充资料提示既往已有诊断，不能用当次估计判断是否达到治疗目标。',
        steps:'核对诊断资料、现行处方、实际用药、近期测压及不适情况。结合班次核实漏服原因，治疗与复诊安排由医师确认。',
        check:'记录个体目标、测量来源、耐受性和下次复诊时间。未达标或出现不适时由医师重新评估。',refs:['guide','adherence']
      })
    }else if(reading){
      const clinic=reading.kind==='clinic'
      add({
        title:clinic?(reading.raised?'核实诊室血压升高与复测安排':'复核本次测量与既往血压'):'核查职业健康检查结论及复查意见',
        owner:clinic?'接诊医师与测量人员':'职业健康检查机构',when:'本次评估',
        reason:clinic?(reading.raised?'本次诊室血压均值达到收缩压 140 或舒张压 90 mmHg 的复核界值，不能单凭此次测量确诊。':'一次诊室测量不能排除既往高血压或其他时段的血压升高。'):'职业健康检查的读数和结论应按职业监护规范单独记录，不能作为完整的临床诊断资料。',
        steps:clinic?'核实既往诊断、用药及测量条件。对首次升高者，按医嘱完成非同日复测、家庭或动态血压监测。':'查阅职业健康检查机构出具的书面结论。需要临床评估时另行登记诊室血压与复查安排。',
        check:'核对测量日期、场景及原始读数。记录专业意见、复查时间和责任岗位。',
        refs:[clinic?'measure':'occupational','guide']
      })
    }else{
      add({
        title:context.bp==='first'?'完成首次升高后的诊断评估':'补充规范诊室血压记录',owner:'接诊医师与测量人员',when:context.bp==='first'?'按医嘱尽快复测':'首次评估时',
        reason:context.bp==='first'?'首次升高尚未形成诊断结论。':'未核实标准化诊室读数，无法评价实际控制情况。',
        steps:context.bp==='first'?'核实首诊原始读数和症状，遵医嘱完成非同日复测、家庭或动态血压监测。显著升高或伴急性症状时及时就医。':'核对既往诊断、测量日期、血压计和袖带。按规范休息及重复测量，分别记录诊室、家庭或动态监测结果。',
        check:'保留原始读数和医师结论。尚未完成评估时，记录复测安排和负责岗位。',refs:['measure','guide']
      })
    }
    if(context.exposure==='unknown')add({
      title:'补充职业接触史',owner:'职业健康管理人员',when:'制定岗位措施前',
      reason:'本次分析包含血液金属指标，尚无岗位接触证据。单次血液结果不能确定职业来源。',
      steps:'核对工种、工序、接触年限、物质形态、采样日期、作业场所检测和防护情况。记录非职业来源线索。',
      check:'对照原始报告标明已核实及缺失项目，交职业健康检查机构判断适用范围。',refs:['occupational','lead']
    })
    if(context.exposure==='dust')add({
      title:'优先核查产尘环节与职业监护',owner:'职业卫生与职业健康检查人员',when:'现场调查及复查时',
      reason:'已补充确认含铅或镉粉尘作业，需分别核对接触因素与接触途径。',
      steps:'核实产尘源、密闭与局部排风、保洁方式及个人防护适合性。按实际接触因素，核对职业健康检查通知和复查要求。',
      check:'查阅工况记录、检测报告及书面复查意见。血压随访完成不能代替职业健康复查。',refs:['control','occupational']
    })
    add({
      title:group?'核对分析覆盖范围':'复核模型输入与原始检验',owner:'数据核对人员',when:'交接前',
      reason:input.quality,
      steps:group?(input.warnings?'优先回看达到本批预警线的记录，同时保留其余对象的常规筛查。':'逐项核对分析覆盖人数、未纳入原因和各指标的有效样本数。'):'核对对象编号、全血样本、分析物及浓度单位。将模型输出和原始测量分栏保留。',
      check:group?'核对原始人数与纳入及未纳入人数之和。单位管理反馈只用汇总，不附个人明细。':'原始资料有误时，更正后重新分析。由专业人员判断是否需要进一步检查。',refs:group?['monitoring']:['occupational']
    })
  }
  if(reading){
    const key:EvidenceId=reading.kind==='occupational'?'occupational':'measure'
    if(!actions.some(a=>a.refs.includes(key)))actions[0]!.refs.push(key)
    if(group&&!actions.some(a=>a.refs.includes('guide')))actions[0]!.refs.push('guide')
  }
  return {...input,title:urgent?'个人优先评估交接提示':(group?'群体':'个人')+'职业健康干预建议书',
    status:status[context.bp]!,exposure:exposureStatus[context.exposure],urgent,actions,
    references:[...new Set(actions.flatMap(a=>a.refs))]}
}
