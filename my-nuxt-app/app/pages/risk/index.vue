<template>
  <div class="system-layout risk-workspace" :class="{ 'analysis-preview': clinicalPreview }">
    <Sidebar :default-active="mode === 'batch' ? '3-2' : '3-1'" />
    <main class="main-content">
      <WorkspaceHeader v-if="clinicalPreview" title="风险分析">
        <template #start>
          <button type="button" @click="goToDatainput"><el-icon><ArrowLeft /></el-icon>返回数据接入</button>
        </template>
        <button class="service-state" type="button" :class="{ online: serviceStatus?.ready }" :disabled="statusLoading || isReasoning" @click="refreshStatus" title="重新检查分析服务">
          <span aria-hidden="true"></span>{{ serviceStateLabel }}<el-icon><Refresh /></el-icon>
        </button>
      </WorkspaceHeader>
      <header class="ep-header">
        <div class="nav-wrapper">
          <div class="workspace-heading"><button type="button" class="back-link" @click="goToDatainput"><el-icon class="back-icon"><ArrowLeft /></el-icon><span class="back-text">返回数据接入</span></button><span class="divider">/</span><span class="page-title-top">风险分析</span></div>
          <div class="ep-right-zone">
            <button class="service-state" type="button" :class="{ online: serviceStatus?.ready }" :disabled="statusLoading || isReasoning" @click="refreshStatus" title="重新检查分析服务">
              <span aria-hidden="true"></span>{{ serviceStateLabel }}
              <svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 1 1-2.3-5.7L20 9M20 3v6h-6"/></svg>
            </button>
          </div>
        </div>
      </header>
      <div class="page-container workflow-page-container">
        <PipelineSteps :current="3" :completed="completedStages" />
        <section v-if="planExperienceId !== null" class="plan-experience" :class="{ 'has-error': planExperienceStage === 'failed' }" aria-live="polite" aria-atomic="true">
          <div><strong>{{ planExperienceTitle }}</strong><p>{{ planExperienceStage === 'failed' ? planExperienceError : '使用已核验的公开样本完成真实风险分析，成功后进入方案推荐。' }}</p></div>
          <div class="plan-experience-actions">
            <el-button v-if="planExperienceStage === 'failed'" type="primary" :disabled="groupDemoLoading || isReasoning" @click="runPlanExperience">重新体验</el-button>
            <el-button plain @click="cancelPlanFlow">取消体验</el-button>
          </div>
        </section>
        <div class="assessment-heading">
          <div><h1>{{ mode === 'batch' ? '群体风险分析' : '单人风险分析' }}</h1>
            <p v-if="clinicalPreview">根据本次输入估计健康指标。结果供研究与专业复核，不代表患病概率或诊断。</p>
            <p v-else>按当次数据估计健康指标，供研究与专业复核。结果不代表患病概率或诊断。</p>
          </div>
          <div class="analysis-modes" role="group" aria-label="分析范围">
            <button type="button" v-for="option in analysisModes" :key="option.id" :aria-pressed="mode === option.id"
              :disabled="controlsBusy || planExperienceId !== null" @click="selectMode(option.id)">
              <svg v-if="clinicalPreview && option.id === 'individual'" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.7" r="4"/><path d="M4.7 20c0-3.7 3.1-6 7.3-6s7.3 2.3 7.3 6"/></svg>
              <svg v-else-if="clinicalPreview" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.6"/><path d="M2.5 19.7c0-3.4 2.7-5.6 6.5-5.6s6.5 2.2 6.5 5.6M15 4.6a3.6 3.6 0 0 1 0 6.9m2 2.7c2.8.6 4.5 2.4 4.5 5.4"/></svg>
              {{ option.label }}
            </button>
          </div>
        </div>

        <section class="assessment-settings" :class="{ 'awaiting-source': !hasSource && !intakeNeedsTransfer }" aria-label="本次输入与分析设置">
          <div class="source-line">
            <div class="source-title">
              <svg v-if="clinicalPreview" class="pulse-figure" viewBox="0 0 156 124" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="risk-glass" x1="0" y1=".1" x2=".6" y2="1">
                    <stop stop-color="#8ee1ff"/><stop offset=".42" stop-color="#448cf9"/><stop offset="1" stop-color="#1a54eb"/>
                  </linearGradient>
                  <linearGradient id="risk-light" x1=".3" y1=".1" x2=".75" y2="1">
                    <stop stop-color="#fff" stop-opacity=".83"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/>
                  </linearGradient>
                </defs>
                <g stroke="url(#risk-glass)" stroke-linecap="round">
                  <circle cx="78" cy="62" r="54" opacity=".16" stroke-width="5"/>
                  <circle cx="78" cy="62" r="45" opacity=".35" stroke-width="10"/>
                  <path d="M30 88a54 54 0 0 1 89-61" stroke-width="5"/>
                  <path d="M119 43a45 45 0 1 1-57-23" stroke-width="10"/>
                </g>
                <circle cx="78" cy="62" r="37" fill="url(#risk-glass)"/>
                <circle cx="78" cy="62" r="36" stroke="url(#risk-light)" stroke-width="1.8"/>
                <path d="M51 64h12l6-11 8 27 9-37 7 21h12" stroke="white" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>
                <circle cx="119" cy="27" r="6" fill="#2a78fc" stroke="#fff" stroke-width="2.5"/>
                <circle cx="129" cy="86" r="4" fill="#6ee0d2"/>
              </svg>
              <img v-else data-platform-art="risk-assessment" :src="riskArt" alt="" width="82" height="56">
              <div>
                <span class="source-kind">{{ sourceKind }}</span>
                <h2>{{ clinicalPreview && !hasSource && !intakeNeedsTransfer ? (mode === 'batch' ? '选择群体数据' : '添加单人记录') : sourceName }}</h2>
                <p v-if="clinicalPreview && !hasSource && !intakeNeedsTransfer" class="input-prompt">{{ mode === 'batch' ? '请准备编号、年龄、性别、BMI 和全血铅、镉、总汞数据。' : '填写年龄、性别、BMI 和全血铅、镉、总汞的实测值。' }}</p>
              </div>
            </div>
            <div class="source-actions">
              <button v-if="hasSource && !intakeNeedsTransfer" type="button" class="quiet-link" :disabled="controlsBusy" @click="confirmInputRemoval">清除本次输入</button>
              <el-button plain :class="{ 'source-primary': clinicalPreview && (intakeNeedsTransfer || (mode === 'batch' && !hasSource)) }" :disabled="controlsBusy" @click="goToDatainput">{{ intakeNeedsTransfer ? '返回提交最新数据' : mode === 'batch' ? '导入群体文件' : '单人数据录入' }}</el-button>
              <el-button v-if="!intakeNeedsTransfer && (mode === 'individual' || hasSource)" plain type="primary" :disabled="controlsBusy" @click="inputDialog = true">
                {{ hasSource ? '核对本次输入' : '直接填写指标' }}
              </el-button>
            </div>
          </div>
          <p v-if="intakeNeedsTransfer" class="source-warning">数据接入页有尚未提交的更改。请返回生成分析结果，再点击“进入风险分析”。</p>
          <div v-else-if="hasSource" class="review-grid">
            <div v-if="mode === 'individual'" class="review-cell">
              <span>基本信息</span>
              <strong>{{ profileBrief }}</strong>
            </div>
            <div v-for="item in reviewedMetals" :key="item.key" class="review-cell">
              <span>{{ item.label }}</span><strong :class="{ pending: !item.confirmed }">{{ item.readout }}</strong>
            </div>
            <div class="review-cell"><span>输入状态</span>
              <strong :class="inputsReady ? 'ready' : 'pending'">{{ inputsReady ? '已核对' : '需要核对' }}</strong>
            </div>
          </div>
          <p v-else-if="!clinicalPreview" class="source-hint">{{ mode === 'batch' ? '导入包含编号、年龄、性别、BMI、全血铅、镉和总汞的标准表格，或使用下方公开样本。' : '录入年龄、性别、BMI 与全血铅、镉、总汞实测值，也可先使用下方合成示例。' }}</p>
          <div class="run-settings">
            <div class="model-range">
              <span>分析范围</span><strong>{{ serviceStatus?.ready ? serviceStatus.estimate_target_count + ' 项可估计 / 共 ' + serviceStatus.target_count + ' 项' : '服务待核对' }}</strong>
              <small v-if="serviceStatus?.model_version && !clinicalPreview">{{ serviceStatus.model_version }}</small>
            </div>
            <label class="analysis-target">重点查看
              <el-select v-model="selectedTarget" :disabled="controlsBusy" aria-label="重点查看的指标" size="large">
                <el-option v-for="target in targetOptions" :key="target.value" :label="target.label" :value="target.value" />
              </el-select>
            </label>
            <el-button type="primary" size="large" :loading="isReasoning" :disabled="!serviceStatus?.ready || controlsBusy || intakeNeedsTransfer || (mode === 'batch' && !hasSource)" class="run-btn" @click="startReasoning">
              {{ isReasoning ? '正在分析…' : hasSource && !inputsReady ? '核对输入后分析' : mode === 'batch' ? '运行全群体分析' : clinicalPreview && !hasSource ? '填写并分析' : '运行单人分析' }}
              <svg v-if="clinicalPreview && !isReasoning" aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h13m-5-5 5 5-5 5"/></svg>
            </el-button>
          </div>
          <details class="scope-details">
            <summary>指标范围与结果解读</summary>
            <p v-if="clinicalPreview && serviceStatus?.model_version">模型版本　{{ serviceStatus.model_version }}</p>
            <p>{{ PREDICTION_SCOPE_NOTE }}</p>
            <p>{{ INTERVAL_NOTE }}</p>
          </details>
        </section>

        <section v-if="!isReasoning && !cohortResult && !dashboard" class="sample-paths">
          <div class="sample-option">
            <svg v-if="clinicalPreview" class="route-art" viewBox="0 0 100 90" fill="none" aria-hidden="true">
              <defs><linearGradient id="risk-folder" x1=".3" y1="0" x2=".8" y2="1"><stop stop-color="#9dcaff"/><stop offset="1" stop-color="#3c79f4"/></linearGradient></defs>
              <rect x="20" y="15" width="54" height="64" rx="10" transform="rotate(-15 47 47)" fill="url(#risk-folder)"/>
              <rect x="29" y="11" width="54" height="64" rx="10" transform="rotate(9 56 43)" fill="#e9f2ff" stroke="white" stroke-width="2"/>
              <g transform="rotate(9 56 43)" stroke-linecap="round">
                <path d="M41 25h27m-27 7h14" stroke="#93bcff" stroke-width="3.5"/>
                <path d="M43 60v-8m9 8V44m9 16v-9m9 9V40" stroke="url(#risk-folder)" stroke-width="5.5"/>
              </g>
            </svg>
            <h3>{{ mode === 'batch' ? '使用公开调查样本' : '使用合成示例' }}</h3>
            <p v-if="clinicalPreview">{{ mode === 'batch' ? '两种体验均使用 20 人 NHANES 样本。批内预警线分别为 80 分和 75 分，可在结果中调整，不作诊断。' : '载入一份合成记录，核对后运行分析，了解各项指标的估计值和影响因素。' }}</p>
            <p v-else-if="mode === 'batch'">20 人 NHANES 公开样本。两种演示使用同一数据，分别预设 80 分、75 分的相对预警阈值，可在结果中调整。阈值不具临床诊断含义。</p>
            <p v-else>将合成测量记录填入本页。核对后点击“运行单人分析”，查看指标估计、输入响应与局部贡献。</p>
            <div class="demo-actions">
              <el-button v-if="mode === 'individual'" plain :loading="demoLoading" :disabled="controlsBusy" @click="fillDemo">载入合成示例</el-button>
              <template v-else>
                <el-button type="primary" plain :loading="groupDemoLoading && groupDemoVariant === 'standard'" :disabled="controlsBusy" @click="runPublicDemo">一键公开数据演示</el-button>
                <el-button plain :loading="groupDemoLoading && groupDemoVariant === 'warning'" :disabled="controlsBusy" @click="importGroupDemo('warning')">一键预警案例演示</el-button>
              </template>
            </div>
          </div>
          <div v-if="clinicalPreview" class="sample-option archive-entry">
            <svg class="route-art" viewBox="0 0 100 90" fill="none" aria-hidden="true">
              <defs><linearGradient id="risk-report" x1=".2" y1="0" x2=".75" y2="1"><stop stop-color="#75dece"/><stop offset="1" stop-color="#139881"/></linearGradient></defs>
              <g transform="rotate(8 49 46)">
                <rect x="21" y="10" width="56" height="70" rx="11" fill="url(#risk-report)"/>
                <rect x="26" y="16" width="46" height="58" rx="7" fill="#f0fdfa" stroke="#fff"/>
                <rect x="36" y="6" width="26" height="14" rx="7" fill="#55cdb9" stroke="#ddfff8" stroke-width="2"/>
                <path d="M33 42h7l4-7 5 12 5-17 5 12h6" stroke="#1ba991" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M34 55h28m-28 7h17" stroke="#a2e3d8" stroke-width="3.5" stroke-linecap="round"/>
              </g>
            </svg>
            <h3>铅镉复合暴露 · 血压专项档案</h3>
            <p>查看{{ mode === 'batch' ? '群体' : '单人' }}档案中的血压评估、干预依据和随访安排。档案独立保存，不使用本次输入。</p>
            <NuxtLink :to="mode === 'batch' ? '/assessment?scope=group' : '/assessment'">查阅专项档案 <span aria-hidden="true">→</span></NuxtLink>
          </div>
        </section>
        <section v-if="!isReasoning && (mode === 'batch' ? !!cohortResult : reasoningComplete)" ref="completionAnchor" class="result-next-step" aria-label="分析完成后的下一步">
          <div class="result-next-step-copy">
            <h3>{{ mode === 'batch' ? '群体分析完成' : '单人分析完成' }}</h3>
            <div v-if="clinicalPreview && mode === 'batch' && cohortResult" class="outcome-brief" aria-live="polite">
              <div><span>原表总人数</span><strong>{{ cohortResult.total_records }}<small> 人</small></strong></div>
              <div><span>纳入模型</span><strong>{{ cohortResult.processed_records }}<small> 人</small></strong></div>
              <div :class="{ attention: cohortResult.skipped_records > 0 }"><span>未进入模型</span><strong>{{ cohortResult.skipped_records }}<small> 人</small></strong></div>
            </div>
            <div v-else-if="clinicalPreview && mode === 'individual' && selectedEstimate && predictionHasValue(selectedEstimate)" class="outcome-brief" aria-live="polite">
              <div><span>{{ selectedEstimate.label_zh }} · 模型估计</span><strong>{{ formatPredictionNumber(selectedEstimate.prediction) }}<small> {{ selectedEstimate.unit }}</small></strong></div>
              <div><span>可估计指标</span><strong>{{ availableCount }}<small> / {{ dashboard?.prediction.results.length }} 项</small></strong></div>
            </div>
            <p v-else>{{ resultSummary }}</p>
          </div>
          <div class="result-links">
            <el-button plain size="large" @click="goToReportPage">查看分析报告</el-button>
            <el-button plain size="large" @click="goToCausal">查看暴露路径与依据</el-button>
            <el-button type="primary" size="large" :disabled="!planReady" @click="goToPlan">进入方案推荐 <span aria-hidden="true">→</span></el-button>
          </div>
        </section>
        <el-alert v-if="serviceError || predictionError" class="scope-alert" type="error" :closable="false" :title="serviceError || predictionError" show-icon />
        <el-alert v-if="intakeNotice || demoNotice" class="scope-alert" type="info" :closable="false" :title="demoNotice || intakeNotice" />
        <details v-if="mode === 'batch' && batchIntake?.provenance?.id" class="demo-source-details">
          <summary>公开演示来源：{{ batchIntake.provenance.title }} · 查看适用范围</summary>
          <p>调查周期：{{ batchIntake.provenance.cycle }}。BMI 按同周期参与者编号关联原始身体测量数据；模型结果均在点击后计算。</p>
          <ul><li v-for="note in batchIntake.provenance.limitations" :key="note">{{ note }}</li></ul>
        </details>
        <div ref="progressAnchor" class="risk-anchor"></div>
        <RiskAnalysisProgress v-if="isReasoning || requestLogs.length || reasoningComplete"
          class="gemini-thinking-container" :status="analysisProgressState" :entries="requestLogs"
          :scope="mode === 'batch' && !showIndividualDetail ? 'batch' : 'individual'" :error="predictionError"
          :request-duration-ms="requestDurationMs" />
        <section v-if="mode === 'batch' && cohortResult" ref="cohortAnchor" class="cohort-results">
          <RiskCohortDashboard :result="cohortResult" :target="selectedTarget" :target-options="targetOptions" :warning-threshold="cohortWarningThreshold" @update:warning-threshold="cohortWarningThreshold = $event" @select-target="selectedTarget = $event" @inspect-person="inspectCohortPerson" />
          <div class="bottom-action-bar cohort-action-bar"><el-button type="primary" :disabled="!planReady" @click="goToPlan">进入方案推荐</el-button><el-button type="success" plain :icon="Document" @click="goToReportPage">群体分析报告</el-button><el-button @click="downloadCompositeWarning">下载综合预警排序</el-button><el-button @click="downloadCohortSummary">下载全群汇总</el-button><el-button @click="downloadCohortRanking">下载所选结局排序</el-button><el-button @click="downloadAllCohortRecords">下载全部对象结果</el-button></div>
        </section>
        <div ref="detailAnchor" class="results-dashboard" v-if="(mode === 'individual' || showIndividualDetail) && reasoningComplete && !isReasoning">
          <div v-if="mode === 'batch'" class="detail-top"><h2>{{ selectedPersonCode }} · 个人明细</h2><el-button plain @click="closeIndividualDetail">关闭个人明细 · 返回群体概览</el-button></div>
          <el-alert v-if="mode === 'batch'" class="scope-alert" type="warning" :closable="false" :title="'原始编号 ' + dashboard?.prediction.person_id + ' · 以下曲线与指标贡献仅对应 ' + selectedPersonCode + '，不能替代上方的全群体统计。'" />
          <div class="alert-conclusion-banner research-banner"><div class="a-icon"><el-icon><WarningFilled /></el-icon></div><div class="a-content"><h4>本次指标估计 · <span>{{ charts?.label_zh }} · {{ selectedPersonCode }}</span></h4><p>共 {{ dashboard!.prediction.results.length }} 项结局，{{ availableCount }} 项提供探索性估计，其余暂不出值。下方图表反映指标估计、模型输入响应与局部贡献，不代表因果效应、安全阈值或职业病风险等级。</p></div></div>
          <section><div class="analysis-section-heading"><h3>单人健康指标分析</h3><p>基于本次输入展示指标估计、可估计结局覆盖和模型输入响应。</p></div>
          <div class="results-grid">
            <div class="result-card col-span-4">
              <div class="r-head"><div class="title-group"><h4>当前对象指标估计 <el-tag size="small" type="primary" effect="plain" round>{{ charts?.label_zh }}</el-tag></h4><span class="sub-desc">仅根据当前单人实际输入计算；保留原单位，不转为患病概率，也不作为全群体分析。</span></div></div>
              <div class="chart-frame"><div class="chart-box" ref="warningRankRef" style="height: 320px;"></div><div v-if="!rankOption" class="chart-empty">{{ selectedTargetReason }}</div></div>
            </div>
            <div class="result-card col-span-2">
              <div class="r-head"><div class="title-group"><h4>当前对象可估计结局占比</h4><span class="sub-desc">反映此人的模型可用性，不是高危人群比例或全群体覆盖率</span></div></div>
              <div class="chart-box" ref="dashGaugeRef" style="height: 320px;"></div>
            </div>
            <div class="result-card col-span-2">
              <div class="r-head"><div class="title-group"><h4>局部特征贡献份额</h4><span class="sub-desc">绝对 SHAP 份额，含协变量和缺失分支；不是 PIP 或因果重要性。</span></div></div>
              <div class="chart-frame"><div class="chart-box" ref="toxinWeightRef"></div><div v-if="!importanceOption" class="chart-empty">{{ chartReason(charts?.explanation) }}</div></div>
            </div>
            <div class="result-card col-span-2">
              <div class="r-head"><div class="title-group"><h4>全血铅输入敏感性</h4><span class="sub-desc">仅改变铅、其余输入固定的实际模型响应；非因果剂量反应。</span></div></div>
              <div class="chart-frame"><div class="chart-box" ref="doseResponseRef"></div><div v-if="!doseOption" class="chart-empty">{{ chartReason(charts?.dose_response) }}</div></div>
            </div>
            <div class="result-card col-span-2">
              <div class="r-head"><div class="title-group"><h4>多结局指标估计</h4><span class="sub-desc">点击切换目标；12项保留原单位与不足提示，不混为一个风险分数。</span></div></div>
              <div class="disease-list actual-outcomes"><button class="d-item" :aria-pressed="row.target === selectedTarget" :class="{ chosen: row.target === selectedTarget }" v-for="row in dashboard!.prediction.results" :key="row.target" @click="selectedTarget = row.target"><div class="d-info"><span class="d-name">{{ row.label_zh }}</span><span class="d-val">{{ predictionHasValue(row) ? formatPredictionNumber(row.prediction) + ' ' + row.unit : '暂不出值' }}</span></div><small>{{ predictionHasValue(row) ? '测试集MAE ' + formatPredictionNumber(row.test_metrics.MAE) + ' ' + row.unit : predictionReason(row) }}</small></button></div>
            </div>
            <div class="result-card col-span-3">
              <div class="r-head"><div class="title-group"><h4>双金属联合输入响应</h4><span class="sub-desc">全血铅 × 全血镉的实际模型网格；颜色仅表示估计值大小，不证明协同致病。</span></div></div>
              <div class="chart-frame"><div class="chart-box" ref="jointEffectRef"></div><div v-if="!jointOption" class="chart-empty">{{ chartReason(charts?.joint_response) }}</div></div>
            </div>
            <div class="result-card col-span-3">
              <div class="r-head"><div class="title-group"><h4>本次对象的局部贡献拆解</h4><span class="sub-desc">带符号 SHAP · {{ charts?.explanation.scale_label || '未取得尺度' }}；不解释为致病或保护作用。</span></div></div>
              <div v-if="shapItems.length" class="shap-chart native-scale"><div class="shap-row" v-for="item in shapItems" :key="item.feature"><span class="s-label" :title="item.label_zh">{{ item.label_zh }}</span><div class="s-track"><div class="zero-line"></div><div class="s-bar" :class="item.value >= 0 ? 'pos' : 'neg'" :style="{ width: contributionWidth(item.value) + '%' }"><span class="s-val">{{ item.value > 0 ? '+' : '' }}{{ formatPredictionNumber(item.value, 3) }}</span></div></div></div></div><div v-else class="chart-empty standalone">{{ chartReason(charts?.explanation) }}</div>
              <p class="chart-note" v-if="shapItems.length">基准 {{ formatPredictionNumber(charts?.explanation.base_value, 3) }} + 全部贡献 ≈ 原生输出 {{ formatPredictionNumber(charts?.explanation.raw_prediction, 3) }}。{{ charts?.explanation.note }}</p>
            </div>
          </div>
          </section>
          <RiskAnalysisNotes v-if="dashboard?.prediction.warnings?.length" :warnings="dashboard.prediction.warnings" />
          <p class="chart-note">{{ INTERVAL_NOTE }}</p>
          <div class="bottom-action-bar"><el-button type="success" size="large" plain :icon="Document" @click="goToReportPage">{{ mode === 'batch' ? '查看群体分析报告' : '查看分析报告' }}</el-button><el-button type="primary" size="large" class="final-run-btn" :disabled="!planReady" @click="goToPlan">{{ mode === 'batch' ? '进入群体方案推荐' : '进入方案推荐' }}</el-button></div>
        </div>
      </div>
    </main>
    <el-dialog v-model="inputDialog" title="核对本次模型输入" width="min(850px, calc(100vw - 24px))" class="risk-input-dialog" :class="{ 'analysis-sheet': clinicalPreview }" destroy-on-close :close-on-click-modal="false">
      <p class="dialog-note">{{ mode === 'batch' ? '请逐项核对本批次的血液样本、原始单位与分析物。标准格式为全血铅 μg/dL，镉与总汞 μg/L（等价 ng/mL）。' : '年龄、性别、BMI和三种全血金属为必填。未知保持空，数值0仅用于实际测得为0的情况。' }}</p>
      <nav v-if="clinicalPreview" class="metal-shortcuts" aria-label="定位到金属核对项">
        <button type="button" v-for="metal in METAL_FIELDS" :key="metal.key" :class="{ marked: reviewDraft.measurements[metal.key].confirmed }" @click="focusMetalReview(metal.key)">
          <span>{{ metal.label }}</span>
          <small>{{ reviewDraft.measurements[metal.key].confirmed ? '已勾选' : '待核对' }}</small>
        </button>
      </nav>
      <div v-if="mode === 'batch'" class="batch-spec">
        <button type="button" @click="prepareBatchSpec">按标准列填写待核对项</button>
        <span>仅填入待核对的全血口径，请与原始记录比对后逐项确认。</span>
      </div>
      <div v-if="mode === 'individual'" class="input-grid"><label>对象编号<el-input :model-value="reviewDraft.person.id" readonly aria-description="由系统分配" /></label><label>年龄 / 岁<el-input v-model.number="reviewDraft.person.age" type="number" placeholder="18–80岁整数" /></label><label>生理性别<el-select v-model="reviewDraft.person.gender" placeholder="未确认" clearable @clear="reviewDraft.person.gender = null" @change="reviewDraft.person.gender_confirmed = false"><el-option label="女性" value="female" /><el-option label="男性" value="male" /></el-select></label><label>BMI / kg·m⁻²<el-input v-model.number="reviewDraft.person.bmi" type="number" /></label></div>
      <el-checkbox class="input-confirmation" v-if="mode === 'individual'" v-model="reviewDraft.person.gender_confirmed" :disabled="!reviewDraft.person.gender">已明确核对性别，未沿用未经确认的默认值</el-checkbox>
      <div class="dialog-metals"><section v-for="metal in METAL_FIELDS" :key="metal.key" :class="{ marked: reviewDraft.measurements[metal.key].confirmed }"><h4 :id="'metal-review-' + metal.key" tabindex="-1">{{ metal.label }}</h4><label v-if="mode === 'individual'">实测浓度<el-input v-model.number="reviewDraft.person[metal.key]" type="number" inputmode="decimal" @input="reviewDraft.measurements[metal.key].confirmed = false" placeholder="缺测留空" /></label><label>样本<el-select v-model="reviewDraft.measurements[metal.key].sample" @change="reviewDraft.measurements[metal.key].confirmed = false"><el-option label="未确认" value="" /><el-option label="全血" value="whole_blood" /><el-option label="血清（不适用）" value="serum" /><el-option label="尿样（不适用）" value="urine" /><el-option label="随机尿（不适用）" value="random_urine" /></el-select></label><label>原始单位<el-select v-model="reviewDraft.measurements[metal.key].unit" @change="reviewDraft.measurements[metal.key].confirmed = false"><el-option label="未确认" value="" /><el-option v-for="unit in unitsFor(metal.key)" :key="unit" :value="unit" :label="unit.replace('ug', 'μg')" /></el-select></label><label>分析物<el-select v-model="reviewDraft.measurements[metal.key].analyte" @change="reviewDraft.measurements[metal.key].confirmed = false"><el-option label="未确认" value="" /><el-option :label="metal.key === 'hg' ? '总汞（非甲基汞/无机汞）' : metal.key === 'pb' ? '铅' : '镉'" :value="metal.analyte" /><el-option label="其他（不适用）" value="other" /></el-select></label><el-checkbox v-model="reviewDraft.measurements[metal.key].confirmed" :aria-label="metal.label + ' 已核对样本、单位和分析物'">已核对样本、单位和分析物</el-checkbox></section></div>
      <details v-if="mode === 'individual'" class="dialog-optional"><summary>可选个人因素（NHANES训练口径；不匹配则未知）</summary><div class="input-grid"><label>教育程度<el-select v-model="reviewDraft.covariates.education" placeholder="未知" clearable @clear="reviewDraft.covariates.education = null"><el-option v-for="item in EDUCATION_OPTIONS" :key="item.value" :label="item.label" :value="item.value" /></el-select></label><label>婚姻<el-select v-model="reviewDraft.covariates.marital" placeholder="未知" clearable @clear="reviewDraft.covariates.marital = null"><el-option v-for="item in MARITAL_OPTIONS" :key="item.value" :label="item.label" :value="item.value" /></el-select></label><label>终生100支口径吸烟<el-select v-model="reviewDraft.covariates.smoking" placeholder="未知" clearable @clear="reviewDraft.covariates.smoking = null"><el-option v-for="item in SMOKING_OPTIONS" :key="item.value" :label="item.label" :value="item.value" /></el-select></label><label>过去一年饮酒<el-select v-model="reviewDraft.covariates.alcohol_any_past_year" placeholder="未知" clearable @clear="reviewDraft.covariates.alcohol_any_past_year = null"><el-option label="是" :value="true" /><el-option label="否" :value="false" /></el-select></label></div></details>
      <el-alert v-if="inputErrors.length" type="error" :closable="false" :title="inputErrors.join('；')" />
      <p class="dialog-note">适用年龄 18–80 岁，80 岁为 NHANES 顶码。缺测不得补零。改变口径后请重新核对。</p>
      <template #footer><div class="input-dialog-actions"><el-button @click="inputDialog = false">取消</el-button><el-button type="primary" @click="confirmInputs">{{ runAfterReview ? '核对并开始分析' : '完成核对' }}</el-button></div></template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { PRODUCT_SHORT_NAME } from '~/utils/product'
import riskArt from '~/assets/illustrations/workflow/risk-assessment.svg?no-inline'
import { riskTargetOptions as targetOptions } from '~/utils/causalNavigation'
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { ArrowLeft, Document, WarningFilled, Download, Refresh } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import { EDUCATION_OPTIONS, INTERVAL_NOTE, MARITAL_OPTIONS, METAL_FIELDS, PREDICTION_SCOPE_NOTE, SMOKING_OPTIONS, batchPredictionCsv, buildPredictionRequest, clonePrediction, createParticipantCode, createPredictionDraft, participantCode, downloadPrediction, formatPredictionNumber, measurementErrors, predictionHasValue, predictionReason } from '~/utils/riskPrediction'
import { availableShapItems, buildDoseOption, buildGaugeOption, buildImportanceOption, buildJointOption, buildRankOption, chartReason, selectedOutcome } from '~/utils/riskDashboard'
import { cohortRankingCsv, cohortResponseError, cohortSummaryCsv } from '~/utils/riskCohort'
import { buildCohortWarning, cohortDisplayId, warningRankingCsv } from '~/utils/cohortWarning'
import { createRiskPresentationCycle } from '~/utils/riskPresentation'
import { analysisInputFingerprint } from '~/utils/planWorkflow'
import type { MetalKey, PredictionRequest, PredictionStatus } from '~/utils/riskPrediction'
import type { DashboardResponse } from '~/utils/riskDashboard'

useHead({ title: `风险分析 · ${PRODUCT_SHORT_NAME}` })
const router = useRouter()
const route = useRoute()
const api = useApi()
const { draft, intake, batchIntake, lastRequest, lastResult, dashboard, batchResult, cohortResult, cohortWarningThreshold, cohortWarningDemoPreset, selectedTarget, selectedRow, lastDashboardRequest, invalidate, setResult,
  analysisCompletion, planReady, inputMode, inputRevision, intakeNeedsTransfer, markInputChanged, acceptInputSource, captureAnalysis, markAnalysisComplete,
  pendingPlanExperience, takePlanExperience, cancelPlanExperience, isPlanExperienceCurrent } = usePredictionState()
const showIndividualDetail = ref(false)
function modeFromQuery(value: unknown): 'individual' | 'batch' {
  return value === 'batch' ? 'batch' : 'individual'
}
const mode = ref<'individual' | 'batch'>(modeFromQuery(route.query.mode))
const selectMode = async (next: 'individual' | 'batch') => {
  await router.push({ path: '/risk', query: { ...route.query, mode: next } })
}
const clinicalPreview = String(useRuntimeConfig().public.clinicalPreview) === 'true'
const analysisModes = [{ id: 'individual', label: '单人分析' }, { id: 'batch', label: '群体分析' }] as const
const detailAnchor = ref<HTMLElement | null>(null)
const cohortAnchor = ref<HTMLElement | null>(null)
const progressAnchor = ref<HTMLElement | null>(null)
const completionAnchor = ref<HTMLElement | null>(null)
function jumpTo(area: HTMLElement | null) {
  area?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
}
const serviceStatus = ref<PredictionStatus | null>(null)
const serviceError = ref('')
const statusLoading = ref(false)
const serviceStateLabel = computed(() => statusLoading.value ? '正在检查服务' : serviceStatus.value?.ready ? '分析服务可用' : '分析服务未就绪')
const inputDialog = ref(false)
const reviewDraft = ref(clonePrediction(draft.value))
const runAfterReview = ref(false)
let reviewEpoch = 0
const inputErrors = ref<string[]>([])
const predictionError = ref('')
const demoLoading = ref(false)
const groupDemoLoading = ref(false)
const groupDemoVariant = ref<'standard' | 'warning'>('standard')
const planExperienceId = ref<number | null>(null)
const planExperienceStage = ref<'checking' | 'importing' | 'analyzing' | 'failed'>('checking')
const planExperienceError = ref('')
const planExperienceTitle = computed(() => planExperienceStage.value === 'analyzing' && analysisProgressState.value === 'finishing' ? '正在整理分析结果' : ({ checking: '正在检查分析服务', importing: '正在载入公开数据', analyzing: '正在运行风险分析', failed: '本次体验尚未完成' })[planExperienceStage.value])
let planExperienceRunning = false
const demoNotice = ref('')
const intakeNotice = ref('')
const isReasoning = ref(false)
// RISK_PROGRESS_STATE_START
const analysisProgressState = ref<'idle' | 'running' | 'finishing' | 'success' | 'error' | 'interrupted'>('idle')
const requestDurationMs = ref<number | null>(null)
const analysisPresentation = createRiskPresentationCycle()
watch(analysisProgressState, status => { if (status === 'idle') requestDurationMs.value = null }, { flush: 'sync' })
watch(isReasoning, pending => {
  if (pending) return
  analysisPresentation.cancel()
  if (analysisProgressState.value === 'running' || analysisProgressState.value === 'finishing') analysisProgressState.value = 'interrupted'
}, { flush: 'sync' })
// RISK_PROGRESS_STATE_END
const requestLogs = ref<string[]>([])
const reasoningComplete = computed(() => !!dashboard.value)
const controlsBusy = computed(() => demoLoading.value || groupDemoLoading.value || isReasoning.value)
watch(inputDialog, open => {
  if (open) {
    reviewDraft.value = clonePrediction(draft.value)
    inputErrors.value = []
    reviewEpoch = epoch
  } else runAfterReview.value = false
}, { flush: 'sync' })
watch(isReasoning, async pending => {
  await nextTick()
  if (!active || pending !== isReasoning.value || typeof window === 'undefined') return
  const progress = progressAnchor.value?.getBoundingClientRect()
  if (pending) {
    if (showIndividualDetail.value || (progress && (progress.top < 70 || progress.top > window.innerHeight - 210))) {
      jumpTo(progressAnchor.value)
    }
    return
  }
  if (showIndividualDetail.value || analysisProgressState.value !== 'success') return
  // Keep the handoff visible on small screens without pulling readers back from the results.
  const result = completionAnchor.value?.getBoundingClientRect()
  if (result && result.bottom > 0 && (result.top < 70 || result.bottom > window.innerHeight - 16)) {
    jumpTo(completionAnchor.value)
  }
})
watch(showIndividualDetail, async (show, previous) => {
  if (!show && previous && active && cohortResult.value) {
    await nextTick()
    jumpTo(cohortAnchor.value)
  }
})
const charts = computed(() => dashboard.value?.charts)
const availableCount = computed(() => dashboard.value?.prediction.results.filter(predictionHasValue).length || 0)
const selectedEstimate = computed(() => selectedOutcome(dashboard.value?.prediction, selectedTarget.value))
function focusMetalReview(key: string) {
  const title = document.getElementById('metal-review-' + key)
  if (!title) return
  title.focus({ preventScroll: true })
  title.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
const selectedPersonCode = computed(() => mode.value === 'batch' && selectedRow.value
  ? cohortDisplayId(selectedRow.value) : dashboard.value?.prediction.person_id || draft.value.person.id || '本次对象')
const hasSource = computed(() => mode.value === 'batch' ? !!batchIntake.value?.file_id : Object.entries(draft.value.person).some(([field, value]) => field !== 'id' && value !== null && value !== '' && value !== false))
// A source can also be opened directly here. Only mark descriptive analysis
// complete when this input came from that step or has a matching result.
const dataAnalysisRevision = useState<number | null>('risk:data-analysis-revision', () => null)
const completedStages = computed(() => {
  if (!hasSource.value || intakeNeedsTransfer.value) return 0
  if (planReady.value || (mode.value === 'batch' && cohortResult.value?.complete)) return 3
  return dataAnalysisRevision.value === inputRevision.value ? 2 : 1
})
const sourceName = computed(() => {
  if (intakeNeedsTransfer.value) return '请提交最新输入'
  if (mode.value === 'batch') return batchIntake.value?.file_id || '尚未导入群体文件'
  return hasSource.value ? (draft.value.person.id || '本次录入对象') : '尚未载入单人数据'
})
const sourceKind = computed(() => {
  if (intakeNeedsTransfer.value) return '输入已变更'
  if (!hasSource.value) return '准备分析'
  if (mode.value === 'individual') {
    if (/^DEMO-\d{12}$/.test(draft.value.person.id || '')) return '合成示例（已编辑）'
    return draft.value.person.id?.startsWith('DEMO-') ? '合成示例 · 单人' : '单人记录'
  }
  const source = batchIntake.value?.provenance
  const type = source?.kind === 'synthetic-cleaned' ? '清洗合成示例' :
    source?.id === 'nhanes_2017_2018_risk_demo_20' ? 'NHANES 公开样本' : '群体上传批次'
  return source?.rows ? type + ' · ' + source.rows + ' 人' : type
})
const profileBrief = computed(() => {
  const { age, gender, gender_confirmed, bmi } = draft.value.person
  return [age ? age + ' 岁' : '年龄待核', gender_confirmed && gender ? (gender === 'male' ? '男' : '女') : '性别待核',
    bmi ? 'BMI ' + bmi : 'BMI 待核'].join(' · ')
})
function batchReviewErrors(measurements: PredictionRequest['measurements']) {
  const errors = measurementErrors(measurements)
  for (const metal of METAL_FIELDS) {
    const unit = measurements[metal.key].unit.replace(/[μµ]/g, 'u')
    if (unit && unit !== metal.unit && !(metal.key !== 'pb' && unit === 'ng/mL')) {
      errors.push(metal.label + '的批次单位应为 ' + metal.unit.replace('ug', 'μg') + '，请核对原表，勿直接改写单位。')
    }
  }
  return errors
}
const reviewErrors = computed(() => mode.value === 'batch' ?
  batchReviewErrors(draft.value.measurements) : buildPredictionRequest(draft.value).errors)
const inputsReady = computed(() => hasSource.value && !intakeNeedsTransfer.value && !reviewErrors.value.length)
const reviewedMetals = computed(() => METAL_FIELDS.map(metal => {
  const meta = draft.value.measurements[metal.key]
  const confirmed = !reviewErrors.value.some(message => message.includes(metal.label))
  const unit = meta.unit.replace('ug', 'μg')
  const readout = !confirmed ? '待核对' : mode.value === 'batch' ? '全血 · ' + unit : String(draft.value.person[metal.key]) + ' ' + unit
  return { key: metal.key, label: metal.label, confirmed, readout }
}))
const resultSummary = computed(() => {
  if (mode.value === 'batch' && cohortResult.value) {
    const result = cohortResult.value
    return '共 ' + result.total_records + ' 人，纳入模型 ' + result.processed_records + ' 人，跳过 ' + result.skipped_records + ' 人。'
  }
  const outcome = selectedOutcome(dashboard.value?.prediction, selectedTarget.value)
  if (outcome && predictionHasValue(outcome)) {
    return outcome.label_zh + '估计值 ' + formatPredictionNumber(outcome.prediction) + ' ' + outcome.unit + ' · 共 ' + availableCount.value + ' 项可估计'
  }
  return '当前指标未提供估计值。可查看其他指标及不出值原因。'
})
const rankOption = computed(() => dashboard.value ? buildRankOption(dashboard.value.prediction, selectedTarget.value) : null)
const importanceOption = computed(() => charts.value ? buildImportanceOption(charts.value) : null)
const doseOption = computed(() => charts.value ? buildDoseOption(charts.value) : null)
const jointOption = computed(() => charts.value ? buildJointOption(charts.value) : null)
const shapItems = computed(() => availableShapItems(charts.value))
const contributionWidth = (value: number) => Math.abs(value) / Math.max(...shapItems.value.map(item => Math.abs(item.value)), 1e-12) * 43
const selectedTargetReason = computed(() => { const outcome = selectedOutcome(dashboard.value?.prediction, selectedTarget.value); return outcome && !predictionHasValue(outcome) ? predictionReason(outcome) : chartReason(charts.value) })
const unitsFor = (key: MetalKey) => {
  const current = reviewDraft.value.measurements[key].unit
  return current ? [current, ...['ug/L', 'ug/dL', 'ng/mL'].filter(value => value !== current.replace(/[μµ]/g, 'u'))] : ['ug/L', 'ug/dL', 'ng/mL']
}
const goToDatainput = async () => { await router.push({ path: '/datainput', query: { mode: mode.value } }) }
const goToPlan = async () => { if (planReady.value) await router.push({ path: '/plan', query: { ...(clinicalPreview ? {} : {view:'coverage'}), from: 'risk', mode: mode.value } }) }
const goToCausal = () => router.push({ path: '/causal', query: { from: 'risk', mode: mode.value, target: selectedTarget.value } })
const goToReportPage = async () => { if (dashboard.value || cohortResult.value) await router.push({ path: '/risk/report', query: { mode: mode.value } }) }
const downloadCohortCsv = (content: string, label: string) => {
  if (typeof document === 'undefined') return
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'NHANES_cohort_' + label + '_' + new Date().toISOString().slice(0, 10) + '.csv'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const downloadCohortSummary = () => { if (cohortResult.value) downloadCohortCsv(cohortSummaryCsv(cohortResult.value), 'summary') }
const downloadCohortRanking = () => { if (cohortResult.value) downloadCohortCsv(cohortRankingCsv(cohortResult.value, selectedTarget.value), selectedTarget.value + '_ranking') }
const downloadCompositeWarning = () => { if (cohortResult.value) downloadCohortCsv(warningRankingCsv(buildCohortWarning(cohortResult.value, cohortWarningThreshold.value)), 'composite_warning') }
const downloadAllCohortRecords = () => { if (cohortResult.value) downloadCohortCsv(batchPredictionCsv(cohortResult.value), 'all_records') }
const handleFileRemove = () => {
  epoch++
  draft.value = createPredictionDraft(createParticipantCode())
  intake.value = null
  batchIntake.value = null
  invalidate()
  clearCharts()
  analysisProgressState.value = 'idle'
  requestLogs.value = []
  isReasoning.value = false
}
async function confirmInputRemoval() {
  if (controlsBusy.value) return
  const current = epoch
  try {
    await ElMessageBox.confirm('清除后，本页的输入、分析结果和待查看的报告将失效。原始文件不受影响。', '清除本次分析', {
      confirmButtonText: '确认清除', cancelButtonText: '保留本次分析', type: 'warning', closeOnClickModal: false
    })
  } catch { return }
  if (!active || controlsBusy.value || current !== epoch) return
  handleFileRemove()
  intakeNotice.value = ''
  demoNotice.value = ''
  inputErrors.value = []
  predictionError.value = ''
}
const prepareBatchSpec = () => {
  if (mode.value !== 'batch') return
  for (const { key, unit, analyte } of METAL_FIELDS) {
    reviewDraft.value.measurements[key] = { sample: 'whole_blood', unit, analyte, confirmed: false }
  }
  inputErrors.value = []
}
const confirmInputs = async () => {
  if (!inputDialog.value || controlsBusy.value) return
  if (reviewEpoch !== epoch || intakeNeedsTransfer.value) {
    inputErrors.value = ['当前输入已变化，请取消并重新打开核对窗口。']
    return
  }
  const edits = clonePrediction(reviewDraft.value)
  inputErrors.value = mode.value === 'batch' ? batchReviewErrors(edits.measurements) : buildPredictionRequest(edits).errors
  if (inputErrors.value.length) return
  const run = runAfterReview.value
  inputDialog.value = false
  if (JSON.stringify(edits) !== JSON.stringify(draft.value)) {
    if (mode.value === 'individual' && edits.person.id?.startsWith('DEMO-') && !/^DEMO-\d{12}$/.test(edits.person.id)) {
      edits.person.id = createParticipantCode().replace(/^P-/, 'DEMO-')
    }
    draft.value = edits
    acceptInputSource(mode.value)
  }
  if (run) await startReasoning()
}

const warningRankRef = ref<HTMLElement | null>(null)
const dashGaugeRef = ref<HTMLElement | null>(null)
const toxinWeightRef = ref<HTMLElement | null>(null)
const doseResponseRef = ref<HTMLElement | null>(null)
const jointEffectRef = ref<HTMLElement | null>(null)
let chartInstances: echarts.ECharts[] = []
let resizeObserver: ResizeObserver | null = null
let active = false
let epoch = 0
let suppressSelection = false
let applyingGroupDemo = false
const clearCharts = () => { resizeObserver?.disconnect(); resizeObserver = null; chartInstances.forEach(chart => chart.dispose()); chartInstances = [] }
const resizeCharts = () => chartInstances.forEach(chart => chart.resize())
async function initDashboardCharts() {
  await nextTick()
  if (!active || !dashboard.value || isReasoning.value) return
  clearCharts()
  const options = [
    [warningRankRef.value, rankOption.value], [dashGaugeRef.value, buildGaugeOption(dashboard.value.prediction)],
    [toxinWeightRef.value, importanceOption.value], [doseResponseRef.value, doseOption.value], [jointEffectRef.value, jointOption.value]
  ] as const
  if (typeof ResizeObserver !== 'undefined') resizeObserver = new ResizeObserver(resizeCharts)
  for (const [element, option] of options) {
    if (!element || !option) continue
    const chart = echarts.init(element)
    chart.setOption(option)
    chartInstances.push(chart)
    resizeObserver?.observe(element)
  }
}
function clearCurrentExplanation() {
  dashboard.value = null
  lastResult.value = null
  lastRequest.value = null
  lastDashboardRequest.value = null
  clearCharts()
}
watch(draft, () => {
  if (!applyingGroupDemo && planExperienceId.value !== null) cancelPlanFlow()
  epoch++; markInputChanged(mode.value); clearCharts(); showIndividualDetail.value = false; analysisProgressState.value = 'idle'; isReasoning.value = false; requestLogs.value = []; inputErrors.value = []; predictionError.value = ''; demoNotice.value = ''
}, { deep: true, flush: 'sync' })
watch(mode, () => {
  // The intake page already replaced the entire draft, including confirmations,
  // before reactivating this kept-alive route. Never reset that reviewed transfer.
  if (!active && inputMode.value === mode.value && !intakeNeedsTransfer.value) return
  if (planExperienceId.value !== null) cancelPlanFlow()
  epoch++; markInputChanged(mode.value); clearCharts(); showIndividualDetail.value = false; analysisProgressState.value = 'idle'; isReasoning.value = false; requestLogs.value = []; predictionError.value = ''; inputErrors.value = []
  for (const metal of METAL_FIELDS) draft.value.measurements[metal.key].confirmed = false
}, { flush: 'sync' })
watch(() => route.query.mode, value => { if (route.path === '/risk') mode.value = modeFromQuery(value) }, { flush: 'sync' })
watch(batchIntake, () => {
  resetStaleGroupDemoThreshold()
  if (!active || mode.value !== 'batch' || applyingGroupDemo) return
  if (planExperienceId.value !== null) cancelPlanFlow()
  epoch++; markInputChanged('batch'); clearCharts(); showIndividualDetail.value = false; analysisProgressState.value = 'idle'; isReasoning.value = false; requestLogs.value = []
  for (const metal of METAL_FIELDS) draft.value.measurements[metal.key].confirmed = false
}, { deep: true, flush: 'sync' })
watch([selectedTarget, selectedRow], () => {
  if (!active || suppressSelection) return
  if (mode.value === 'batch' && !showIndividualDetail.value) return
  const input = mode.value === 'batch'
    ? batchResult.value?.records.find(record => record.row_number === selectedRow.value)?.input
    : lastDashboardRequest.value?.input || lastRequest.value
  if (input) refreshSelectedDashboard(clonePrediction(input))
})
watch(dashboard, () => { if (dashboard.value) initDashboardCharts(); else clearCharts() })
async function refreshStatus() {
  if (statusLoading.value) return
  statusLoading.value = true; serviceError.value = ''
  try {
    const response: any = await api.getPredictionStatus()
    if (response.success && response.data?.ready === true && Number.isInteger(response.data.target_count)
      && Number.isInteger(response.data.estimate_target_count) && response.data.target_count >= response.data.estimate_target_count) {
      serviceStatus.value = response.data
    } else {
      serviceStatus.value = null
      serviceError.value = response.error || response.data?.reason || '分析服务暂不可用，请稍后重新检查。'
    }
  } catch {
    serviceStatus.value = null
    serviceError.value = '无法连接分析服务，请稍后重新检查。'
  } finally { statusLoading.value = false }
}
async function fillDemo() {
  if (mode.value !== 'individual' || controlsBusy.value) return
  if (hasSource.value || intakeNeedsTransfer.value) {
    try {
      await ElMessageBox.confirm('载入合成示例会替换本次输入和分析结果。', '切换输入', {
        confirmButtonText: '载入示例', cancelButtonText: '保留本次输入', closeOnClickModal: false
      })
    } catch { return }
  }
  if (!active || mode.value !== 'individual' || controlsBusy.value) return
  demoLoading.value = true
  const current = epoch
  const response: any = await api.getPredictionDemo()
  if (current !== epoch || !active) { demoLoading.value = false; return }
  if (response.success && response.data?.payload?.person?.id?.startsWith('DEMO-') && response.data.payload.measurements && !buildPredictionRequest(response.data.payload).errors.length) {
    batchResult.value = null; selectedRow.value = null; batchIntake.value = null
    draft.value = clonePrediction(response.data.payload)
    draft.value.person.id = participantCode(draft.value.person.id) || createParticipantCode()
    demoNotice.value = response.data.notice || '显式合成填表示例；运行后由真实模型计算。'
    intake.value = null
    acceptInputSource('individual')
  } else predictionError.value = response.error || '未获取到合成示例，请稍后重试。'
  demoLoading.value = false
}
// RISK_GROUP_DEMO_START
function resetStaleGroupDemoThreshold() {
  const preset = cohortWarningDemoPreset.value
  if (!preset || applyingGroupDemo || batchIntake.value?.file_id === preset.file_id) return
  if (cohortWarningThreshold.value === preset.threshold) cohortWarningThreshold.value = 80
  cohortWarningDemoPreset.value = null
}
async function importGroupDemo(variant: 'standard' | 'warning' = 'standard', onPhase?: (phase: 'importing' | 'analyzing') => void) {
  if (groupDemoLoading.value || isReasoning.value || mode.value !== 'batch') return
  groupDemoLoading.value = true
  groupDemoVariant.value = variant
  try {
    if (!active || !serviceStatus.value?.ready) { predictionError.value = '模型尚未就绪，未替换当前数据，也未执行群体演示。'; return }
    const confirmationEpoch = epoch
    if (batchIntake.value?.file_id || batchResult.value) {
      try {
        await ElMessageBox.confirm('将切换到已核验测量口径的真实公开 NHANES 演示数据，并替换当前页面的群体记录与图表。原上传文件不会删除。是否继续？', '替换当前群体数据', { confirmButtonText: '载入公开演示并计算', cancelButtonText: '保留当前数据', type: 'warning' })
      } catch { return 'cancelled' }
    }
    if (!active || mode.value !== 'batch' || confirmationEpoch !== epoch) return
    const current = ++epoch
    predictionError.value = ''
    onPhase?.('importing')
    const response: any = await api.importPredictionBatchDemo()
    if (current !== epoch || !active || mode.value !== 'batch') return
    if (!response.success || !/^FILE-[0-9a-f]{8}$/.test(response.data?.import_result?.file_id || '')
      || response.data.import_result.total_records !== 20 || !response.data.import_result.columns?.includes('BMX_J__BMXBMI')
      || response.data?.provenance?.id !== 'nhanes_2017_2018_risk_demo_20' || response.data?.provenance?.rows !== 20
      || !response.data?.measurements || METAL_FIELDS.some(metal => !response.data.measurements[metal.key])) {
      predictionError.value = response.error || '公开演示数据导入失败；保留原群体数据，不显示模拟结果。'
      return
    }
    const verifiedMeasurements = clonePrediction(response.data.measurements)
    const errors = batchReviewErrors(verifiedMeasurements)
    if (errors.length) { predictionError.value = '演示测量口径未通过校验，未替换当前数据：' + errors.join('；'); return }
    applyingGroupDemo = true
    suppressSelection = true
    batchIntake.value = { file_id: response.data.import_result.file_id, filename: response.data.import_result.filename, provenance: clonePrediction(response.data.provenance || {}) }
    draft.value = { ...createPredictionDraft(createParticipantCode()), measurements: verifiedMeasurements }
    intake.value = null
    acceptInputSource('batch')
    inputErrors.value = []; inputDialog.value = false; intakeNotice.value = ''
    demoNotice.value = variant === 'warning'
      ? '预警案例演示：复用同一批真实公开 NHANES 数据与真实模型，初始综合阈值设为 75 分，用于体验红色预警界面，不是临床高危判定。只有模型计算成功才显示结果；你仍可调整阈值。'
      : '已载入真实公开 NHANES 演示数据，初始综合阈值设为 80 分；样本与单位来自已核验的演示文件，只有真实模型计算成功后才展示图表。不会把这些确认用于其他上传文件。'
    const stagedEpoch = epoch
    await nextTick()
    applyingGroupDemo = false
    suppressSelection = false
    if (!active || mode.value !== 'batch' || stagedEpoch !== epoch) return
    cohortWarningThreshold.value = variant === 'warning' ? 75 : 80
    cohortWarningDemoPreset.value = variant === 'warning' ? { file_id: batchIntake.value!.file_id, threshold: 75 } : null
    onPhase?.('analyzing')
    await runBatch()
  } catch (error: any) {
    predictionError.value = error?.message || '公开数据演示未完成；没有生成模拟模型结果。'
  } finally {
    applyingGroupDemo = false
    suppressSelection = false
    groupDemoLoading.value = false
  }
}
// RISK_GROUP_DEMO_END
// Only an explicit in-memory action from the plan page starts this journey.
// URL parameters select a page; they cannot create or replay an experience.
function cancelPlanFlow() {
  cancelPlanExperience()
  planExperienceId.value = null
  planExperienceError.value = ''
  epoch++
  isReasoning.value = false
}
async function runPlanExperience() {
  const id = planExperienceId.value
  if (id === null || planExperienceRunning || groupDemoLoading.value || isReasoning.value || !active || mode.value !== 'batch' || !isPlanExperienceCurrent(id)) return
  planExperienceRunning = true
  planExperienceStage.value = 'checking'
  planExperienceError.value = ''
  const sequenceBefore = analysisCompletion.value?.sequence || 0
  try {
    await refreshStatus()
    if (!active || mode.value !== 'batch' || !isPlanExperienceCurrent(id)) return
    if (!serviceStatus.value?.ready) throw new Error(serviceError.value || '分析服务暂未就绪，请稍后重试。')
    const result = await importGroupDemo('standard', phase => { if (isPlanExperienceCurrent(id)) planExperienceStage.value = phase })
    if (!active || mode.value !== 'batch' || !isPlanExperienceCurrent(id)) return
    if (result === 'cancelled') { cancelPlanFlow(); return }
    if (planReady.value && analysisCompletion.value?.mode === 'batch' && analysisCompletion.value.sequence > sequenceBefore) {
      await router.replace('/plan')
      return
    }
    throw new Error(predictionError.value || '尚未取得本次公开数据的有效估计结果，请重试或取消体验。')
  } catch (error: any) {
    if (active && isPlanExperienceCurrent(id)) {
      planExperienceStage.value = 'failed'
      planExperienceError.value = error?.message || '公开数据体验未完成，请重试。'
    }
  } finally { planExperienceRunning = false }
}
function consumePlanExperience() {
  if (!active || mode.value !== 'batch' || statusLoading.value || groupDemoLoading.value || isReasoning.value || planExperienceRunning) return
  const pending = takePlanExperience()
  if (!pending) return
  planExperienceId.value = pending.id
  void runPlanExperience()
}
const runPublicDemo = () => planExperienceId.value !== null ? runPlanExperience() : importGroupDemo('standard')
watch([pendingPlanExperience, statusLoading, groupDemoLoading], consumePlanExperience)
function dashboardMatchesRequest(reply: DashboardResponse | null | undefined, input: PredictionRequest, target: string) {
  if (!reply?.input || reply.input.person?.id !== input.person.id ||
    reply.prediction?.person_id !== input.person.id || reply.prediction.status !== 'ESTIMATES_NOT_DIAGNOSES' ||
    reply.charts?.target !== target || !reply.charts.explanation || !reply.charts.dose_response || !reply.charts.joint_response) return false
  const rows = reply.prediction.results
  if (!Array.isArray(rows) || rows.length !== targetOptions.length ||
    !targetOptions.every(option => rows.some(row => row?.target === option.value))) return false
  if (rows.some(row => (row.target === 'sbp' || row.target === 'dbp') && row.unit !== 'mmHg')) return false
  const fingerprint = (entry: PredictionRequest) => analysisInputFingerprint({
    mode: 'individual', inputRevision: 0, batchIntake: null, draft: entry
  })
  const expected = fingerprint(input)
  return !!expected && expected === fingerprint(reply.input)
}
async function refreshSelectedDashboard(source: PredictionRequest) {
  const input = clonePrediction(source)
  const code = participantCode(input.person.id) || createParticipantCode()
  input.person.id = code
  const target = selectedTarget.value
  const completionTicket = mode.value === 'individual' ? captureAnalysis('individual') : null
  const current = ++epoch
  clearCurrentExplanation()
  const presentation = analysisPresentation.start()
  requestDurationMs.value = null
  predictionError.value = ''; analysisProgressState.value = 'running'; isReasoning.value = true
  lastDashboardRequest.value = { input: clonePrediction(input), target }
  requestLogs.value = ['已核对本次对象与测量口径：' + (input.person.id || '未提供编号'), '已发送真实模型请求：' + (targetOptions.find(item => item.value === target)?.label || target)]
  let response: any
  try {
    response = await api.getPredictionDashboard({ input, target })
  } catch {
    response = { success: false, error: '分析请求未完成，请检查连接后重试。' }
  }
  if (current !== epoch || !active || target !== selectedTarget.value) return
  requestDurationMs.value = analysisPresentation.elapsed(presentation)
  if (!response?.success || !dashboardMatchesRequest(response.data, input, target)) {
    predictionError.value = response?.error || '返回的对象、测量信息或分析指标与本次请求不一致。结果未采用，请重新核对并分析。'
    requestLogs.value.push('请求未完成：' + predictionError.value)
    analysisProgressState.value = 'error'; isReasoning.value = false
    return
  }
  const received = response.data as DashboardResponse
  requestLogs.value.push('共收到 ' + received.prediction.results.length + ' 项指标，' + received.prediction.results.filter(predictionHasValue).length + ' 项提供探索性估计。')
  requestLogs.value.push('局部解释：' + (received.charts.explanation.status === 'AVAILABLE' ? '已由原生模型计算 SHAP' : chartReason(received.charts.explanation)))
  requestLogs.value.push('敏感性曲线与双金属网格：' + (received.charts.dose_response.status === 'AVAILABLE' && received.charts.joint_response.status === 'AVAILABLE' ? '真实输入扰动计算完成' : '部分图表不足，保留原因'))
  if (analysisPresentation.remaining(presentation) > 0) analysisProgressState.value = 'finishing'
  if (!await analysisPresentation.finish(presentation) || current !== epoch || !active || target !== selectedTarget.value) return
  dashboard.value = received
  setResult(input, received.prediction)
  if (mode.value === 'individual') markAnalysisComplete(completionTicket, received.prediction)
  analysisProgressState.value = 'success'; isReasoning.value = false
  await initDashboardCharts()
}
async function startReasoning() {
  if (isReasoning.value || groupDemoLoading.value) return
  predictionError.value = ''
  if (intakeNeedsTransfer.value) { predictionError.value = '数据接入资料已有更新，请返回数据接入并点击进入风险分析，提交当前输入。'; return }
  if (!serviceStatus.value?.ready) { predictionError.value = '模型尚未就绪，请重新检查分析服务。'; return }
  if (!inputsReady.value && (mode.value === 'individual' || hasSource.value)) {
    runAfterReview.value = true
    inputDialog.value = true
    return
  }
  if (mode.value === 'batch') { await runBatch(); return }
  const { payload, errors } = buildPredictionRequest(draft.value)
  inputErrors.value = errors
  if (errors.length) { inputDialog.value = true; return }
  suppressSelection = true
  batchResult.value = null; selectedRow.value = null
  await nextTick()
  suppressSelection = false
  await refreshSelectedDashboard(payload)
}
// RISK_COHORT_RUN_START
async function runBatch() {
  if (isReasoning.value) return
  if (intakeNeedsTransfer.value) { predictionError.value = '数据接入资料已有更新，请重新提交当前群体数据后分析。'; return }
  inputErrors.value = measurementErrors(draft.value.measurements)
  predictionError.value = ''
  if (!batchIntake.value?.file_id) { predictionError.value = '请先在数据工作台导入含真实BMI、年龄、性别和三种全血金属的NHANES文件；缺少BMI不能补造。'; return }
  if (inputErrors.value.length) { inputDialog.value = true; return }
  if (!serviceStatus.value?.ready) { predictionError.value = '模型尚未就绪。'; return }
  const current = ++epoch
  const fileId = batchIntake.value.file_id
  const completionTicket = captureAnalysis('batch')
  suppressSelection = true
  const presentation = analysisPresentation.start()
  requestDurationMs.value = null
  invalidate(); clearCharts(); showIndividualDetail.value = false; analysisProgressState.value = 'running'; isReasoning.value = true
  requestLogs.value = ['已核对全文件样本、单位和分析物。', '已提交整份文件分析请求，覆盖全部对象的12项指标。']
  let response: any
  try {
    response = await api.predictCohort({ file_id: fileId, measurements: clonePrediction(draft.value.measurements) })
  } catch {
    response = { success: false, error: '群体分析请求未完成，请检查连接后重试。' }
  }
  if (current !== epoch || !active || mode.value !== 'batch' || batchIntake.value?.file_id !== fileId) { suppressSelection = false; return }
  requestDurationMs.value = analysisPresentation.elapsed(presentation)
  const completenessError = response?.success ? cohortResponseError(response.data) : null
  if (!response?.success || completenessError || response.data?.file_id !== fileId) {
    analysisProgressState.value = 'error'; isReasoning.value = false; suppressSelection = false
    predictionError.value = response?.error || completenessError || '返回结果不属于当前全群文件，未显示群体结论。'
    requestLogs.value.push('整份文件分析未完成：' + predictionError.value)
    return
  }
  requestLogs.value.push('整份文件 ' + response.data.total_records + ' 条已全部处理；有效输入 ' + response.data.processed_records + ' 人，跳过 ' + response.data.skipped_records + ' 人（保留原因）。')
  requestLogs.value.push('已整理全群综合相对预警、各结局分布与统计。')
  if (analysisPresentation.remaining(presentation) > 0) analysisProgressState.value = 'finishing'
  if (!await analysisPresentation.finish(presentation) || current !== epoch || !active || mode.value !== 'batch' || batchIntake.value?.file_id !== fileId) {
    if (current === epoch) suppressSelection = false
    return
  }
  batchResult.value = response.data
  cohortResult.value = response.data
  markAnalysisComplete(completionTicket, response.data)
  selectedRow.value = null
  analysisProgressState.value = 'success'; isReasoning.value = false
  await nextTick()
  suppressSelection = false
}
// RISK_COHORT_RUN_END
async function inspectCohortPerson(rowNumber: number) {
  const record = cohortResult.value?.records.find(item => item.row_number === rowNumber)
  if (!record?.input || isReasoning.value) return
  const fileId = cohortResult.value!.file_id
  suppressSelection = true
  showIndividualDetail.value = true
  selectedRow.value = rowNumber
  await nextTick()
  suppressSelection = false
  if (!active || mode.value !== 'batch' || !showIndividualDetail.value || cohortResult.value?.file_id !== fileId || selectedRow.value !== rowNumber) return
  await refreshSelectedDashboard(clonePrediction(record.input))
  await nextTick()
  if (active && showIndividualDetail.value && selectedRow.value === rowNumber) jumpTo(detailAnchor.value)
}
function closeIndividualDetail() {
  epoch++; showIndividualDetail.value = false; selectedRow.value = null; requestDurationMs.value = null; analysisProgressState.value = cohortResult.value ? 'success' : 'idle'; isReasoning.value = false; clearCurrentExplanation()
  requestLogs.value = cohortResult.value ? ['整份文件分析已完成，当前展示全部对象的群体视角。'] : []
}
function applyIntakeContext() {
  mode.value = modeFromQuery(route.query.mode)
  intakeNotice.value = ''
  if (mode.value === 'individual' && intake.value) {
    intakeNotice.value = '已读取数据工作台本次单人记录；请核对性别、全血测量口径与总汞定义。不匹配的学历和生活方式类别未自动映射。'
    intake.value = null
  }
}
function activateDashboard() {
  if (active) { consumePlanExperience(); return }
  resetStaleGroupDemoThreshold()
  applyIntakeContext(); active = true
  if (inputMode.value !== mode.value && !intakeNeedsTransfer.value) markInputChanged(mode.value)
  if (mode.value === 'batch' && showIndividualDetail.value && dashboard.value?.charts.target !== selectedTarget.value) closeIndividualDetail()
  void refreshStatus().then(consumePlanExperience); window.addEventListener('resize', resizeCharts); initDashboardCharts()
}
onMounted(activateDashboard)
onActivated(activateDashboard)
onDeactivated(() => { active = false; inputDialog.value = false; cancelPlanFlow(); isReasoning.value = false; demoLoading.value = false; window.removeEventListener('resize', resizeCharts); clearCharts() })
onBeforeUnmount(() => { active = false; cancelPlanFlow(); window.removeEventListener('resize', resizeCharts); clearCharts() })
</script>

<style lang="scss" scoped>
@use "sass:color";
.plan-experience { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:14px; padding:18px 20px; margin-bottom:20px; border:1px solid #bddbd9; border-radius:12px; background:#f0f8f6; color:#225a56; }
.plan-experience strong { font-size:15px; }.plan-experience p { margin:5px 0 0; font-size:13px; line-height:1.65; }.plan-experience-actions { display:flex; flex-wrap:wrap; gap:8px; }.plan-experience-actions :deep(.el-button + .el-button) { margin-left:0; }
.plan-experience.has-error { background:#fff8ed; border-color:#e7d3af; color:#825a28; }

:deep(.el-icon svg) {
  max-width: 1em;
  max-height: 1em;
  width: 1em;
  height: 1em;
}

$color-primary: #2057ac;
$color-primary-light: #EFF6FF;
$color-bg: #f4f7fa;
$text-main: #122f47;
$text-muted: #51687b;
$border-color: #dce5eb;
$color-safe: #10B981;
$color-warn: #F59E0B;
$color-danger: #EF4444;

* {
  box-sizing: border-box;
}

.system-layout {
  display: flex;
  height: 100vh;
  background-color: $color-bg;
  font-family: inherit;
  overflow: hidden;
}

.main-content {
  flex: 1; display: flex; flex-direction: column; height: 100vh; overflow-y: auto; scroll-behavior: smooth;
}

.ep-header {
  height: 64px; background: #fff; border-bottom: 1px solid $border-color; position: sticky; top: 0; z-index: 50; display: flex !important; justify-content: center; flex-shrink: 0;
}

.nav-wrapper {
  width: 100%; padding: 0 32px; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; justify-content: space-between !important; align-items: center !important; height: 100%; max-width: none;
}

.back-link {
  display: flex; flex-direction: row; align-items: center; gap: 12px; cursor: pointer; color: $text-main; transition: color 0.2s;
  &:hover { color: $color-primary; }
  .back-icon { font-size: 1.2rem; font-weight: bold; }
  .back-text { font-size: 1.05rem; font-weight: 700; letter-spacing: 1px; }
  .divider { color: #D1D5DB; font-weight: 300; margin: 0 8px; }
  .page-title-top { font-size: 1.1rem; font-weight: 800; color: $text-main; }
}

.ep-right-zone { display: flex; align-items: center; flex-direction: row; }

.page-container {
  flex: 1 0 auto; padding: 40px; max-width: 1400px; margin: 0 auto; width: 100%; display: flex; flex-direction: column; padding-bottom: 80px;
}

.results-dashboard { animation: fadeIn 0.6s ease-out forwards; }

@keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

.alert-conclusion-banner {
  display: flex; gap: 20px; background: #FEF2F2; border: 1px solid #FCA5A5; padding: 24px; border-radius: 12px; margin-bottom: 30px;
  .a-icon { font-size: 2rem; color: $color-danger; }
  .a-content {
    h4 { margin: 0 0 10px 0; font-size: 1.2rem; color: #991B1B; .level-danger { font-weight: 900; color: #DC2626; } }
    p { margin: 0; font-size: 0.95rem; color: #7F1D1D; line-height: 1.6; strong { background: #FEE2E2; padding: 2px 6px; border-radius: 4px; border: 1px solid #FCA5A5; } }
  }
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 24px;
  margin-bottom: 30px;
}

.col-span-1 { grid-column: span 1; }
.col-span-2 { grid-column: span 2; }
.col-span-3 { grid-column: span 3; }
.col-span-4 { grid-column: span 4; }
.col-span-6 { grid-column: span 6; }

.result-card {
  background: #fff; border: 1px solid $border-color; border-radius: 12px; padding: 24px; box-shadow: 0 4px 10px rgba(0, 0, 0, 0.02);
  &.border-danger { border-color: #FCA5A5; border-top: 4px solid #EF4444; }
}

.r-head {
  margin-bottom: 16px; border-bottom: 1px solid #F8FAFC; padding-bottom: 12px; display: flex; justify-content: space-between; align-items: center;
  .title-group { display: flex; flex-direction: column; gap: 6px; }
  h4 { margin: 0; font-size: 1.05rem; font-weight: 800; color: $text-main; display: flex; align-items: center; gap: 8px;}
  .sub-desc { font-size: 0.85rem; color: $text-muted; }
}

.chart-box { width: 100%; height: 260px; }

.disease-list { display: flex; flex-direction: column; gap: 12px; }
.d-item { display: flex; flex-direction: column; gap: 6px; }
.d-info { display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 600; color: $text-main;
  .danger { color: $color-danger; } .warn { color: $color-warn; } .safe { color: $color-safe; }
}
:deep(.custom-progress .el-progress-bar__outer) { background-color: #F1F5F9 !important; }

/* SHAP Chart */
.shap-chart { display: flex; flex-direction: column; gap: 12px; padding: 10px 0; }
.shap-row { display: flex; align-items: center; height: 22px; }
.s-label { width: 85px; text-align: right; padding-right: 12px; font-size: 0.8rem; font-weight: 700; color: $text-main; flex-shrink: 0; white-space: nowrap; z-index: 2; }
.s-track { flex: 1; position: relative; height: 100%; display: flex; align-items: center; }
.zero-line { position: absolute; left: 25%; top: -10px; bottom: -10px; width: 1px; border-left: 2px dashed #9CA3AF; z-index: 0; }
.s-bar { position: absolute; height: 18px; border-radius: 3px; z-index: 1; animation: expandBar 1s ease-out forwards; display: flex; align-items: center; }
.s-bar.pos { left: 25%; background: #EF4444; transform-origin: left; }
.s-bar.neg { right: 75%; background: #10B981; transform-origin: right; }
.s-val { position: absolute; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
.s-bar.pos .s-val { left: 100%; padding-left: 8px; color: #EF4444; }
.s-bar.neg .s-val { right: 100%; padding-right: 8px; color: #10B981; }

@keyframes expandBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }

.bottom-action-bar { display: flex; justify-content: flex-end; margin-top: 10px; padding-bottom: 20px;
  .final-run-btn { font-weight: 700; padding: 0 32px; }
}

@media (max-width: 1200px) {
  .results-grid { grid-template-columns: repeat(2, 1fr); }
  .col-span-2, .col-span-3, .col-span-4, .col-span-6 { grid-column: span 2; }
  .meta-grid { grid-template-columns: repeat(2, 1fr); }
}

/* Data bindings below retain the original dashboard grid and chart placements. */
.ep-right-zone { gap: 16px; }
.demo-source-details { margin: -4px 0 20px; padding: 12px 16px; border: 1px solid #DBEAFE; border-radius: 8px; color: #64748B; background: #F8FBFF; font-size: 12px; line-height: 1.7; summary { cursor: pointer; color: #315E93; } p, ul { margin: 8px 0 0; } ul { padding-left: 20px; } }
.scope-alert { margin-bottom:18px; }
.data-source-banner .file-chips { max-width:600px; overflow-wrap:anywhere; }
.research-banner { background:#EFF6FF; border-color:#BFDBFE; .a-icon { color:#3B82F6; } .a-content h4 { color:#1E40AF; } .a-content p { color:#475569; } }
.result-card.border-danger { border-color:#BFDBFE; border-top-color:#3B82F6; min-width:0; }
.result-card { min-width:0; }
.chart-frame { position:relative; }
.chart-empty { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; padding:25px; text-align:center; font-size:13px; line-height:1.9; color:#94A3B8; background:#F8FAFC; border:1px dashed #E2E8F0; border-radius:8px; }
.chart-empty.standalone { position:static; min-height:260px; }
.chart-note { font-size:11px; line-height:1.9; color:#94A3B8; margin-top:16px; overflow-wrap:anywhere; }
.actual-outcomes { max-height:260px; overflow-y:auto; .d-item { border:0; background:#F8FAFC; padding:10px; border-radius:6px; cursor:pointer; text-align:left; font:inherit; .d-info { gap:10px; font-size:12px; } .d-val { white-space:nowrap; color:#2563EB; font-weight:600; } small { font-size:10px; color:#94A3B8; line-height:1.8; } &.chosen { background:#EFF6FF; } } }
.native-scale { min-height:260px; justify-content:center; gap:14px; .s-label { width:130px; overflow:hidden; text-overflow:ellipsis; font-size:11px; } .zero-line { left:50%; border-left-width:1px; } .s-bar.pos { left:50%; } .s-bar.neg { right:50%; } .s-val { font-size:10px; } .s-bar { animation:none; } }
.batch-page-bar { display:flex; align-items:center; flex-wrap:wrap; gap:14px; margin:15px 0 24px; span { color:#64748B; font-size:12px; } }
.meta-item small { font-weight:400; color:#94A3B8; }
.dialog-note { font-size:12px; line-height:1.9; color:#8191A5; }
.input-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:14px; margin:15px 0; label { display:flex; flex-direction:column; gap:7px; font-size:12px; color:#475569; } }
.dialog-metals { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; margin:20px 0; section { min-width:0; padding:16px; border:1px solid #E2E8F0; border-radius:9px; background:#F8FAFC; h4 { margin:0 0 14px; font-size:14px; color:#334155; } label { display:flex; flex-direction:column; gap:6px; margin:12px 0; font-size:12px; color:#64748B; } :deep(.el-checkbox__label) { font-size:11px; white-space:normal; } } }
.dialog-optional { margin:20px 0; summary { font-size:12px; color:#64748B; cursor:pointer; } .input-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
.analysis-section-heading { margin:24px 0 18px; h3 { font-size:18px; color:#334155; margin:0 0 9px; } p { margin:0; font-size:12px; line-height:1.9; color:#8191A5; } }
.cohort-action-bar { justify-content:flex-end; flex-wrap:wrap; gap:12px; margin:22px 0 30px; }
@media (max-width:1400px) { .data-source-banner { align-items:flex-start; gap:16px; } .data-source-banner .file-chips { max-width:420px; } .native-scale .s-label { width:110px; } }


/* Screen layouts keep the same analysis and allow narrow cards to reflow. */
@media screen {
  .main-content, .page-container, .results-dashboard, .cohort-results { min-width: 0; }
  .page-container > *, .data-source-banner .ds-left, .data-source-banner .file-chips, .r-head .title-group { min-width: 0; }
  .results-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .data-source-banner .custom-tag { max-width: 100%; white-space: normal; line-height: 1.7; }
  .data-source-banner .custom-tag :deep(.el-tag__content) { min-width: 0; white-space: normal; overflow-wrap: anywhere; }
  .r-head h4 { flex-wrap: wrap; }
  .input-dialog-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 10px; }
  .input-dialog-actions :deep(.el-button + .el-button) { margin-left: 0; }
}
@media screen and (max-width: 1200px) {
  .results-grid { grid-template-columns: minmax(0, 1fr); }
  .results-grid > [class*="col-span-"] { grid-column: 1 / -1; }
  .model-meta-footer .meta-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .data-source-banner { flex-wrap: wrap; }
}
@media screen and (max-width: 1024px) {
  .page-container { padding: 28px 24px 40px; }
  .ep-header { height: auto; min-height: 64px; }
  .nav-wrapper { padding: 12px 24px; flex-wrap: wrap !important; gap: 10px 16px; }
  .back-link { min-width: 0; flex-wrap: wrap; gap: 8px; }
  .back-link .back-text, .back-link .page-title-top { font-size: 14px; }
  .ep-right-zone { flex-wrap: wrap; gap: 10px; }
  .user-profile { font-size: 12px; }
  .model-selector-card .selector-actions { margin-left: 0; }
  .model-meta-footer { padding: 28px 24px; margin-top: 40px; }
  .input-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dialog-metals { grid-template-columns: 1fr; }
  .input-confirmation { height: auto; align-items: flex-start; }
  .input-confirmation :deep(.el-checkbox__label) { white-space: normal; line-height: 1.8; }
}
@media screen and (max-width: 600px) {
  .page-container { padding: 20px 14px 28px; }
  .nav-wrapper { padding: 10px 14px; align-items: flex-start !important; }
  .back-link { gap: 6px; }
  .back-link .back-text { font-size: 12px; letter-spacing: 0; }
  .back-link .divider { margin: 0 3px; }
  .back-link .page-title-top { font-size: 14px; }
  .user-profile { display: none; }
  .ep-right-zone :deep(.el-tag) { font-size: 11px; }
  .pipeline-steps { margin-bottom: 20px; gap: 5px; align-items: flex-start; }
  .pipeline-steps .step { flex: 1; min-width: 0; flex-direction: column; text-align: center; gap: 6px; font-size: 11px; line-height: 1.6; }
  .pipeline-steps .step-num { flex-shrink: 0; }
  .pipeline-steps .step-line { flex: 0 0 15px; margin: 12px 0 0; }
  .data-source-banner, .model-selector-card { padding: 16px; margin-bottom: 18px; }
  .data-source-banner { flex-direction: column; align-items: stretch; gap: 12px; }
  .data-source-banner .ds-left { flex-direction: column; align-items: flex-start; gap: 9px; }
  .data-source-banner .ds-label { font-size: 12px; }
  .data-source-banner .file-chips { width: 100%; max-width: 100%; }
  .data-source-banner .custom-tag { font-size: 12px; padding: 7px 10px; }
  .data-source-banner .ds-right { flex-wrap: wrap; gap: 8px; }
  .data-source-banner .ds-right :deep(.el-button + .el-button) { margin-left: 0; }
  .model-selector-card .selector-content { gap: 12px; }
  .model-selector-card .s-label { font-size: 13px; white-space: normal; width: auto; text-align: left; }
  .model-selector-card .selector-actions { width: 100%; gap: 10px; }
  .selector-actions :deep(.el-select), .model-selector-card .run-btn { width: 100% !important; }
  .dashboard-controls { gap: 10px; margin: 0 0 18px; }
  .dashboard-controls > label { flex: 1 1 100%; min-width: 0; flex-wrap: wrap; font-size: 12px; }
  .dashboard-controls > label :deep(.el-select) { flex: 1; width: auto !important; min-width: 0; }
  .dashboard-controls > .el-button-group { display: flex; width: 100%; }
  .dashboard-controls > .el-button-group :deep(.el-button) { flex: 1; }
  .dashboard-controls > :deep(.el-button) { margin-left: 0; max-width: 100%; height: auto; min-height: 40px; white-space: normal; line-height: 1.6; }
  .dashboard-controls .version-note { width: 100%; margin-left: 0; overflow-wrap: anywhere; }
  .alert-conclusion-banner { padding: 16px; gap: 10px; }
  .alert-conclusion-banner .a-icon { font-size: 22px; flex-shrink: 0; }
  .alert-conclusion-banner .a-content { min-width: 0; }
  .alert-conclusion-banner .a-content h4 { font-size: 15px; line-height: 1.7; }
  .alert-conclusion-banner .a-content p { font-size: 12px; line-height: 1.8; }
  .results-grid { gap: 16px; }
  .result-card { padding: 16px; overflow-x: auto; }
  .r-head h4 { font-size: 14px; line-height: 1.7; }
  .r-head .sub-desc { font-size: 12px; line-height: 1.8; }
  .chart-box, .chart-frame { min-width: 300px; }
  .chart-empty.standalone { min-width: 0; }
  .native-scale { min-width: 350px; padding-right: 24px; }
  .actual-outcomes .d-item .d-info { flex-wrap: wrap; gap: 4px; }
  .actual-outcomes .d-item .d-val { white-space: normal; }
  .analysis-section-heading h3 { font-size: 16px; }
  .bottom-action-bar { flex-direction: column; align-items: stretch; gap: 10px; }
  .bottom-action-bar :deep(.el-button) { width: 100%; height: auto; min-height: 42px; padding: 10px 12px; margin: 0 !important; white-space: normal; line-height: 1.6; }
  .bottom-action-bar :deep(.el-button > span) { white-space: normal; }
  .model-meta-footer { padding: 24px 18px; margin-top: 24px; }
  .model-meta-footer h4 { font-size: 15px; line-height: 1.8; }
  .model-meta-footer .meta-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .input-grid, .dialog-optional .input-grid { grid-template-columns: minmax(0, 1fr); }
  .input-dialog-actions { justify-content: stretch; }
  .input-dialog-actions :deep(.el-button) { flex: 1; min-height: 40px; }
}


/* Keep the next page visible for both individual and cohort results. */
.result-next-step { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin: 0 0 24px; padding: 20px 24px; border: 1px solid #BFDBFE; border-radius: 14px; background: linear-gradient(110deg, #EFF6FF, #F0FDFA); }
.result-next-step-copy { min-width: 0; }
.result-next-step h3 { margin: 0 0 7px; color: #1E3A5F; font-size: 16px; line-height: 1.6; }
.result-next-step p { margin: 0; color: #64748B; font-size: 12px; line-height: 1.7; }
.result-links { display: flex; flex-wrap: wrap; gap: 8px; }
.result-links .el-button { min-height: 44px; margin: 0; }
@media screen and (max-width: 600px) {
  .result-next-step { flex-direction: column; align-items: stretch; gap: 14px; padding: 16px; }
  .result-links { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); }
}

/* Keep the indication, source, and decision controls readable together. */
.risk-workspace {
  --el-color-primary: #2057ac;
  --el-color-primary-light-9:#eff5fb;
  --el-color-primary-light-7:#c4d7ed;
}
.assessment-heading,.source-line,.run-settings,.detail-top { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:15px; }
.assessment-heading { margin-bottom:18px; }
.assessment-heading h1,.source-title h2,.detail-top h2 { font-size:clamp(22px,1.8vw,27px); font-weight:700; color:#122f47; margin:0 0 4px; line-height:1.45; }
.assessment-heading p,.source-hint,.sample-option p,.scope-details p,.result-next-step p,.batch-spec span { font-size:14px; line-height:1.7; color:#50687b; margin:0; }
.analysis-modes { border-radius:10px; border:1px solid #d8e3ea; display:flex; background:white; padding:4px; gap:3px; }
.analysis-modes button { background:none; border:none; border-radius:7px; padding:10px 22px; color:#4b6176; font-weight:600; font-size:14px; cursor:pointer; }
.analysis-modes button[aria-pressed="true"] { background:#153d5b; color:white; }
.service-state,.quiet-link { display:inline-flex; gap:8px; align-items:center; border:0; cursor:pointer; font-size:13px; background:transparent; color:#526779; padding:7px 3px; }
.service-state.online { color:#096961; }
.service-state span { width:7px; height:7px; border-radius:50%; background:currentColor; }
.assessment-settings,.sample-option,.result-card { background:#fff; border:1px solid #dce5eb; border-radius:13px; padding:22px 24px; box-shadow:0 2px 7px rgba(18,47,71,.035); }
.assessment-settings { margin-bottom:18px; }
.source-title,.source-actions,.demo-actions,.batch-spec { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.source-title { gap:15px; min-width:0; }
.source-title h2,.detail-top h2 { font-size:19px; overflow-wrap:anywhere; margin:0; }
.source-kind,.review-cell>span,.model-range>span { display:block; font-size:13px; color:#50677a; margin-bottom:4px; }
.source-hint,.source-warning { padding:15px 0 0; }
.source-warning { color:#885018; margin:0; font-size:14px; line-height:1.7; }
.source-actions .el-button,.demo-actions .el-button { min-height:40px; margin:0; }
.review-grid { display:flex; flex-wrap:wrap; align-items:flex-start; padding:16px 18px; background:#f5f8fb; gap:12px 24px; margin-top:18px; border-radius:9px; }
.review-cell { flex:1 1 auto; }
.review-cell strong,.model-range strong { font-size:15px; font-variant-numeric:tabular-nums; font-weight:650; color:#122f47; }
.review-cell .pending { color:#855214; }
.review-cell .ready { color:#096961; }
.run-settings { margin-top:18px; border-top:1px solid #e2ebf1; padding:18px 0; gap:18px; }
.model-range { margin-right:auto; }
.model-range small { font-size:12px; color:#65778a; margin-left:12px; }
.analysis-target { display:flex; align-items:center; gap:10px; white-space:nowrap; color:#50687b; font-size:14px; }
.analysis-target .el-select { width:230px; }
.run-btn { min-width:144px; font-size:14px; font-weight:650; border-radius:8px; }
.scope-details { border-top:1px solid #e2ebf1; padding-top:14px; }
.scope-details summary,.archive-entry a,.batch-spec button { color:#2057ac; cursor:pointer; font-size:14px; text-decoration:none; font-weight:600; }
.scope-details p { margin:8px 0 0; }
.sample-paths { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr)); gap:18px; margin-bottom:18px; }
.sample-option { display:flex; flex-direction:column; min-width:0; align-items:flex-start; }
.sample-option h3 { margin:0 0 8px; color:#122f47; font-size:17px; line-height:1.4; }
.sample-option p { margin:0 0 15px; }
.demo-actions,.archive-entry a { margin-top:auto; }
.archive-entry { background:#f0f8f6; border-color:#c7e1dc; }
.archive-entry a { display:inline-flex; gap:8px; align-items:center; color:#096961; min-height:40px; }
.archive-entry a:hover,.quiet-link:hover { text-decoration:underline; text-underline-offset:4px; }
.service-state:disabled, .analysis-modes button:disabled,.quiet-link:disabled { cursor:not-allowed; opacity:.65; }
.batch-spec { margin:12px 0; }
.batch-spec button { background:#eff5fb; border:1px solid #c8dcee; border-radius:8px; padding:9px 12px; }
.batch-spec span,.dialog-note,.dialog-optional summary { color:#50687b; font-size:13px; }
.dialog-metals section { background:#f5f8fb; border-color:#dce5eb; }
.dialog-metals section :deep(.el-checkbox) { white-space:normal; height:auto; align-items:flex-start; }
.dialog-metals section :deep(.el-checkbox__label) { line-height:1.45; }
.dialog-metals section :deep(.el-checkbox__input) { margin-top:3px; }
.risk-anchor,.result-next-step,.cohort-results,.results-dashboard { scroll-margin-top:88px; }
.risk-anchor { height:0; }
.detail-top { margin-bottom:16px; }
.result-next-step { background:#eff8f5; border:1px solid #c7e1dc; padding:19px 22px; border-radius:12px; flex-wrap:wrap; gap:15px; }
.result-next-step h3 { color:#096961; font-size:18px; margin-bottom:4px; }
.result-links .el-button--primary { background:#096961; border-color:#096961; }
.result-links .el-button--primary:hover { background:#075950; }
.research-banner { background:#f0f5fb; padding:16px 18px; border:1px solid #dbe6f2; }
.research-banner .a-content h4 { font-size:16px; color:#122f47; }
.research-banner .a-content p,.r-head .title-group .sub-desc,.chart-note,.analysis-section-heading p,.demo-source-details { color:#50687b; font-size:13px; line-height:1.75; }
.actual-outcomes .d-item { border-radius:6px; gap:4px; }
.actual-outcomes .d-item small { color:#546a7d; }
.risk-workspace :is(button, input, a, summary):focus-visible { outline:3px solid #286ac0; outline-offset:3px; }
@media (min-width:1201px) and (max-width:1380px) {
  .results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .results-grid > [class*="col-span-"] { grid-column:span 1; }
  .results-grid > .col-span-4 { grid-column:span 2; }
}
@media(max-width:720px) {
  .assessment-heading { gap:12px; margin-bottom:14px; }
  .analysis-modes,.analysis-target,.analysis-target .el-select,.run-btn,.source-actions { width:100%; }
  .analysis-modes button { flex:1; }
  .service-state { font-size:12px; padding:3px 0; }
  .assessment-settings,.sample-option,.result-next-step,.result-card { padding:16px; }
  .source-title img { width:58px; height:42px; }
  .source-title h2,.detail-top h2 { font-size:17px; }
  .source-actions,.demo-actions,.result-links { display:flex; width:100%; gap:8px; flex-wrap:wrap; }
  .source-actions .el-button,.demo-actions .el-button,.result-links .el-button { min-height:42px; flex:1 0 auto; margin:0; }
  .source-actions .quiet-link { width:100%; justify-content:flex-start; }
  .review-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); padding:14px; gap:14px 10px; }
  .review-cell:first-child:nth-last-child(5) { grid-column:span 2; }
  .review-cell strong,.model-range strong { font-size:14px; }
  .sample-paths { grid-template-columns:minmax(0,1fr); gap:14px; }
  .run-settings { gap:12px; }
  .assessment-heading p,.source-hint,.sample-option p,.scope-details p,.result-next-step p,.batch-spec span { font-size:13px; }
  .risk-anchor,.result-next-step,.cohort-results,.results-dashboard { scroll-margin-top:130px; }
  .dialog-metals section { padding:14px; }
}
@media(prefers-reduced-motion:reduce) {
  .results-dashboard,.native-scale .s-bar { animation:none; }
  .main-content { scroll-behavior:auto; }
}
</style>
<style lang="scss" scoped src="../../assets/css/risk-preview.scss"></style>
