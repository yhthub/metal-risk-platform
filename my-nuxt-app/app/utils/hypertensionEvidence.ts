// 与高血压专项个人、群体报告共用的依据。研究结果保留原人群及观察时限。
export const hypertensionEvidence = {
  guide: {
    title: '国家基层高血压防治管理指南（2025 版）',
    source: '中华心血管病杂志，2025 年 · 诊断及降压目标',
    note: '首次血压升高需规范复核。本例已确诊者均未满 80 岁，经医师评估，诊室目标为收缩压低于 130 且舒张压低于 80 mmHg。',
    url: 'https://cs.medjournals.cn/article/doi/full/10.3760/cma.j.cn112148-20250401-00234',
  },
  measure: {
    title: '基层医疗卫生机构高血压防治管理标准',
    source: 'WS/T 872—2025 · 第 5 章及 8.4.2',
    note: '基层诊室两次测量间隔约 1 分钟。读数相差超过 10 mmHg 时加测一次，取后两次均值。职业健康检查另按相应规范执行。',
    url: 'https://www.nhc.gov.cn/fzs/c100048/202509/2f3f7cce449145f8b361e70b3ed4ae9a/files/WS%20T%20872%E2%80%942025-20250930105429913.pdf',
  },
  publicHealth: {
    title: '国家基本公共卫生服务规范（第三版）',
    source: '高血压患者健康管理服务规范 · 第 56～58 页',
    note: '对纳入管理的原发性高血压患者，首次控制不满意时在 2 周内随访。连续两次控制不满意时建议转诊，2 周内追踪转诊情况。危急情况须及时处置并紧急转诊。',
    url: 'https://www.nhc.gov.cn/ewebeditor/uploadfile/2017/03/20170329103413888.pdf#page=59',
  },
  target: {
    title: '中国高血压防治指南（2024 年修订版）',
    source: '中国高血压防治指南修订委员会等 · 表 10、表 14',
    note: '诊室、家庭和动态血压各有相应参照值。制定活动计划时，需结合血压控制情况和运动耐受性。',
    url: 'https://jf2.hep.com.cn/1e34185432924b83b4cb75b6f7b61f3a.pdf#page=15',
  },
  home: {
    title: '家庭血压自测与专业随访支持',
    source: 'Tucker 等，PLoS Medicine，2017 年 · 个体数据荟萃分析',
    note: '单独自测的降压效果有限。将测量结果交给医护人员，配合用药复核或生活方式指导，更有助于改善血压控制。',
    url: 'https://journals.plos.org/plosmedicine/article?id=10.1371/journal.pmed.1002389',
  },
  adherence: {
    title: '高血压患者服药依从性干预',
    source: 'Conn 等，Current Hypertension Reports，2015 年 · 系统综述',
    note: '可将服药提醒与日常习惯结合，配合记录和反馈。多项措施应针对漏服原因安排，研究未单独证实某种提醒方式最优。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/26560139/',
  },
  salt: {
    title: '成人高血压食养指南（2023 年版）',
    source: '国家卫生健康委办公厅 · 食养原则',
    note: '减少烹调盐及高钠调味品，关注腌制食品等隐性钠来源。仅凭食用次数无法估算全天钠摄入量。',
    url: 'https://www.nhc.gov.cn/wjw/c100378/202301/7faed9993c9b45aea158c5335346f282/files/1732844468193_68545.pdf#page=6',
  },
  diet: {
    title: '中国心脏健康膳食随机对照供餐试验',
    source: 'Wang 等，Circulation，2022 年 · 265 人',
    note: '28 天后，干预组收缩压和舒张压较对照组分别多下降 10.0 和 3.8 mmHg。试验同时调整了多种膳食因素，无法据此预测个人减盐后的降幅。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35861850/',
  },
  canteen: {
    title: '营养健康食堂建设指南',
    source: '国家卫生健康委等 · 第四、七条',
    note: '按供餐份数追踪食盐和调味品用量，结合采购与烹调记录复核。提供少盐菜品与职工实际摄入量应分别评价。',
    url: 'https://www.nhc.gov.cn/cms-search/downFiles/30881d1a4cd2435196f2b518073b54a8.pdf#page=4',
  },
  activity: {
    title: '高血压营养和运动指导原则',
    source: '国家卫生健康委 · 表 2、附录二',
    note: '先评估血压控制、并发症和运动禁忌。缺少运动习惯者宜逐步增加活动时间，结合体力负荷与耐受性调整强度。',
    url: 'https://www.nhc.gov.cn/cms-search/downFiles/35d02ddbd7194c7dba3d2830a9c6843e.pdf#page=14',
  },
  exercise: {
    title: '有氧运动量与高血压患者血压变化',
    source: 'Jabbarzadeh Ganjeh 等，Hypertension Research，2024 年 · 荟萃分析',
    note: '34 项随机试验共纳入 1,787 人，支持在安全评估后逐步增加有氧运动。每周 150 分钟为本例的阶段目标，起始强度需个别确定。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/37872373/',
  },
  workplace: {
    title: '中国工作场所高血压综合干预试验',
    source: 'Wang 等，JAMA Cardiology，2020 年 · 整群随机试验',
    note: '60 家单位共 4,166 人接受评估。单位健康促进结合社区随访，24 个月时干预组控制率为 66.2%，对照组为 44.0%。研究标准和随访期限与本例不同。',
    url: 'https://pubmed.ncbi.nlm.nih.gov/32129791/',
  },
  occupational: {
    title: '职业健康监护技术规范',
    source: 'GBZ 188—2025 · 第 5.1、5.6 节及附录 A、B',
    note: '按铅、镉接触情况分别安排职业健康检查和异常复查。血压达标后，仍须核实职业健康检查机构的医学意见。',
    url: 'https://www.nhc.gov.cn/fzs/c100048/202509/93c5090f626f471b98dac5088824fc8a/files/GBZ%20188%E2%80%942025.pdf',
  },
  safety: {
    title: '使用有毒物品作业场所劳动保护条例',
    source: '国务院 · 第二十、二十四、二十六、三十二、三十四条',
    note: '防护设施异常或高毒作业场所危害因素超限时，应立即停止相关作业。恢复前须分别确认设施正常、危害治理达标和个人岗位适宜性。',
    url: 'https://rsj.gz.gov.cn/zcfg/flfg/content/post_10803305.html',
  },
  control: {
    title: '工作场所粉尘危害预防控制指南',
    source: 'GBZ/T 340—2025 · 第 6、7 章',
    note: '优先控制产尘源，检查密闭、局部排风及除尘设施。结合转运和清洁任务，落实防尘措施与个体防护。',
    url: 'https://www.nhc.gov.cn/fzs/c100048/202509/93c5090f626f471b98dac5088824fc8a/files/GBZT%20340%E2%80%942025.pdf#page=6',
  },
  renal: {
    title: 'KDIGO 慢性肾脏病评估与管理指南',
    source: 'KDIGO，2024 年 · 实践要点 1.1.1.1、1.1.1.2、1.1.3.2',
    note: '结合肾小球滤过率与尿白蛋白评估肾脏状况。发现异常需复核并确认持续时间，单次异常不足以确定慢性肾脏病。',
    url: 'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf#page=34',
  },
  lead: {
    title: '冶炼工人血铅、血镉水平与血压的关系',
    source: 'An 等，Annals of Occupational and Environmental Medicine，2017 年 · 横断面研究',
    note: '在 310 名男性冶炼工人中，血镉与较高血压相关，血铅未见同样关联。横断面资料无法确定个人病因或减少接触后的血压降幅。',
    url: 'https://aoemj.org/journal/view.php?doi=10.1186/s40557-017-0202-z',
  },
  monitoring: {
    title: 'HEARTS 基层心血管疾病管理技术包',
    source: '世界卫生组织 · 监测系统与指标',
    note: '先界定管理对象、观察期限和评价分母，再比较血压控制情况。本例分别统计基线确诊、配对复评和期末管理人群。',
    url: 'https://www.who.int/publications/i/item/WHO-NMH-NVI-18-5',
  },
} as const

export type EvidenceId = keyof typeof hypertensionEvidence
