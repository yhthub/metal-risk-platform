import { clonePrediction, createParticipantCode, createPredictionDraft, participantCode } from '~/utils/riskPrediction'
import type { BatchPredictionResponse, PredictionDraft, PredictionRequest, PredictionResponse } from '~/utils/riskPrediction'
import type { DashboardResponse } from '~/utils/riskDashboard'
import type { CohortPredictionResponse } from '~/utils/riskCohort'
import { computed } from 'vue'
import { analysisInputFingerprint, completeAnalysis, createAnalysisTicket, isAnalysisCompletionCurrent } from '~/utils/planWorkflow'
import type { AnalysisCompletion, AnalysisInputSource, AnalysisMode, AnalysisTicket } from '~/utils/planWorkflow'

/** Health input stays in this browser session; never localStorage, URLs or cookies. */
export const usePredictionState = () => {
  const intake = useState<PredictionRequest | null>('prediction:intake', () => null)
  const batchIntake = useState<{ file_id: string; filename?: string; provenance?: Record<string, any> } | null>('prediction:batch-intake', () => null)
  const draft = useState<PredictionDraft>('prediction:draft', createPredictionDraft)
  const lastRequest = useState<PredictionRequest | null>('prediction:last-request', () => null)
  const lastResult = useState<PredictionResponse | null>('prediction:last-result', () => null)
  const dashboard = useState<DashboardResponse | null>('prediction:dashboard', () => null)
  const batchResult = useState<BatchPredictionResponse | null>('prediction:batch-result', () => null)
  const cohortResult = useState<CohortPredictionResponse | null>('prediction:cohort-result', () => null)
  const cohortWarningThreshold = useState<number>('prediction:cohort-warning-threshold', () => 80)
  const cohortWarningDemoPreset = useState<{ file_id: string; threshold: number } | null>('prediction:cohort-warning-demo-preset', () => null)
  const selectedTarget = useState<string>('prediction:target', () => 'sbp')
  const selectedRow = useState<number | null>('prediction:row', () => null)
  const lastDashboardRequest = useState<{ input: PredictionRequest; target: string } | null>('prediction:dashboard-request', () => null)
  const activeInputMode = useState<AnalysisMode>('prediction:input-mode', () => 'individual')
  const inputRevision = useState<number>('prediction:input-revision', () => 0)
  const intakeNeedsTransfer = useState<boolean>('prediction:intake-needs-transfer', () => false)
  const analysisSequence = useState<number>('prediction:analysis-sequence', () => 0)
  const analysisCompletion = useState<AnalysisCompletion | null>('prediction:analysis-completion', () => null)
  const experienceSequence = useState<number>('prediction:plan-experience-sequence', () => 0)
  const pendingPlanExperience = useState<{ id: number } | null>('prediction:pending-plan-experience', () => null)
  // Older in-memory drafts may contain a free-text identifier. Assign one replacement
  // for the whole active record, including the report and the selected model response.
  const code = participantCode(draft.value.person.id) || createParticipantCode()
  if (draft.value.person.id !== code) draft.value.person.id = code
  for (const input of [intake.value, lastRequest.value, lastDashboardRequest.value?.input, dashboard.value?.input]) {
    if (input && !participantCode(input.person.id)) input.person.id = code
  }
  for (const output of [lastResult.value, dashboard.value?.prediction]) {
    if (output && !participantCode(output.person_id)) output.person_id = code
  }
  const invalidate = () => {
    analysisCompletion.value = null
    lastResult.value = null
    lastRequest.value = null
    dashboard.value = null
    batchResult.value = null
    cohortResult.value = null
    selectedRow.value = null
    lastDashboardRequest.value = null
  }
  const markInputChanged = (mode: AnalysisMode = activeInputMode.value) => {
    activeInputMode.value = mode
    inputRevision.value++
    invalidate()
  }
  const acceptInputSource = (mode: AnalysisMode) => {
    markInputChanged(mode)
    intakeNeedsTransfer.value = false
  }
  // The intake form is a separate editable workspace. Its changes must revoke
  // the previous result before the user transfers the replacement request.
  const markIntakeChanged = (mode: AnalysisMode) => {
    markInputChanged(mode)
    intakeNeedsTransfer.value = true
  }
  const setIntake = (payload: PredictionRequest) => {
    const copy = clonePrediction(payload)
    copy.person.id = participantCode(copy.person.id) || createParticipantCode()
    intake.value = copy
    batchIntake.value = null
    draft.value = clonePrediction(copy)
    acceptInputSource('individual')
  }
  const setResult = (payload: PredictionRequest, result: PredictionResponse) => { lastRequest.value = clonePrediction(payload); lastResult.value = clonePrediction(result) }
  const inputMode = computed(() => activeInputMode.value)
  const source = computed<AnalysisInputSource>(() => ({ mode: inputMode.value, draft: draft.value, batchIntake: batchIntake.value, inputRevision: inputRevision.value }))
  const hasInput = computed(() => intakeNeedsTransfer.value || (inputMode.value === 'batch' ? Boolean(batchIntake.value?.file_id)
    : Object.entries(draft.value.person).some(([key, value]) => key !== 'id' && value !== null && value !== '' && value !== false)))
  const inputReady = computed(() => !intakeNeedsTransfer.value && Boolean(analysisInputFingerprint(source.value)))
  const currentResult = computed(() => inputMode.value === 'batch' ? cohortResult.value : lastResult.value)
  const planReady = computed(() => inputReady.value && isAnalysisCompletionCurrent(analysisCompletion.value, source.value, currentResult.value))
  const analysisMode = computed(() => planReady.value ? analysisCompletion.value!.mode : null)
  const captureAnalysis = (mode: AnalysisMode): AnalysisTicket | null => mode === inputMode.value && !intakeNeedsTransfer.value ? createAnalysisTicket(source.value) : null
  const markAnalysisComplete = (ticket: AnalysisTicket | null, result: PredictionResponse | CohortPredictionResponse) => {
    const receipt = !intakeNeedsTransfer.value ? completeAnalysis(ticket, source.value, result, analysisSequence.value + 1, new Date().toISOString()) : null
    if (receipt) { analysisSequence.value = receipt.sequence; analysisCompletion.value = receipt }
    return receipt
  }
  const startPlanExperience = () => {
    const id = ++experienceSequence.value
    pendingPlanExperience.value = { id }
    return id
  }
  const takePlanExperience = () => {
    const pending = pendingPlanExperience.value
    pendingPlanExperience.value = null
    return pending && pending.id === experienceSequence.value ? pending : null
  }
  const cancelPlanExperience = () => { pendingPlanExperience.value = null; experienceSequence.value++ }
  const isPlanExperienceCurrent = (id: number) => Number.isInteger(id) && id > 0 && id === experienceSequence.value
  return { intake, batchIntake, draft, lastRequest, lastResult, dashboard, batchResult, cohortResult, cohortWarningThreshold, cohortWarningDemoPreset,
    selectedTarget, selectedRow, lastDashboardRequest, invalidate, setIntake, setResult,
    analysisCompletion, planReady, analysisMode, inputMode, hasInput, inputReady, inputRevision, intakeNeedsTransfer,
    markInputChanged, markIntakeChanged, acceptInputSource, captureAnalysis, markAnalysisComplete,
    pendingPlanExperience, startPlanExperience, takePlanExperience, cancelPlanExperience, isPlanExperienceCurrent }
}
