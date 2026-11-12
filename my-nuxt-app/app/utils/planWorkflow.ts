import { buildPredictionRequest, measurementErrors, participantCode, predictionHasValue } from './riskPrediction'
import type { PredictionDraft, PredictionResponse } from './riskPrediction'
import { cohortResponseError } from './riskCohort'
import type { CohortPredictionResponse } from './riskCohort'

export type AnalysisMode = 'individual' | 'batch'
export interface AnalysisInputSource {
  mode: AnalysisMode
  draft: PredictionDraft
  batchIntake: { file_id: string } | null
  inputRevision: number
}
export interface AnalysisTicket {
  mode: AnalysisMode
  inputRevision: number
  inputFingerprint: string
}
export interface AnalysisCompletion extends AnalysisTicket {
  sequence: number
  completedAt: string
  personId?: string
  fileId?: string
  /** Count of finite, eligible outcome estimates, not people. */
  estimatedCount: number
  /** People with at least one eligible outcome estimate. */
  participantCount: number
}
type AnalysisResult = PredictionResponse | CohortPredictionResponse | null | undefined

const stable = (value: unknown): string => {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']'
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + stable((value as Record<string, unknown>)[key])).join(',') + '}'
  return JSON.stringify(value) ?? 'null'
}

/** Memory-only comparison of the actual request, never an authorization claim from a URL. */
export function analysisInputFingerprint(source: AnalysisInputSource): string | null {
  try {
    if (source.mode === 'batch') {
      if (!source.batchIntake?.file_id || measurementErrors(source.draft.measurements).length) return null
      return stable({ mode: 'batch', file_id: source.batchIntake.file_id, measurements: source.draft.measurements })
    }
    if (source.mode !== 'individual' || !participantCode(source.draft.person.id)) return null
    const { payload, errors } = buildPredictionRequest(source.draft)
    return errors.length ? null : stable({ mode: 'individual', input: payload })
  } catch { return null }
}

export function createAnalysisTicket(source: AnalysisInputSource): AnalysisTicket | null {
  const inputFingerprint = analysisInputFingerprint(source)
  return inputFingerprint ? { mode: source.mode, inputRevision: source.inputRevision, inputFingerprint } : null
}

export function completeAnalysis(ticket: AnalysisTicket | null, source: AnalysisInputSource, result: AnalysisResult, sequence: number, completedAt: string): AnalysisCompletion | null {
  if (!ticket || !result || ticket.mode !== source.mode || ticket.inputRevision !== source.inputRevision
    || ticket.inputFingerprint !== analysisInputFingerprint(source) || !Number.isInteger(sequence) || sequence < 1) return null
  try {
    if (source.mode === 'batch') {
      const cohort = result as CohortPredictionResponse
      if (cohort.file_id !== source.batchIntake?.file_id || cohortResponseError(cohort)) return null
      const counts = cohort.records.map(row => (row.results || []).filter(predictionHasValue).length)
      const estimatedCount = counts.reduce((sum, count) => sum + count, 0)
      if (!estimatedCount) return null
      return { ...ticket, sequence, completedAt, fileId: cohort.file_id, estimatedCount, participantCount: counts.filter(Boolean).length }
    }
    const person = result as PredictionResponse
    if (person.status !== 'ESTIMATES_NOT_DIAGNOSES' || person.person_id !== source.draft.person.id
      || !Array.isArray(person.results) || person.results.length !== 12
      || person.results.some(row => !row || typeof row.target !== 'string' || !row.target)
      || new Set(person.results.map(row => row.target)).size !== 12) return null
    const estimatedCount = person.results.filter(predictionHasValue).length
    return estimatedCount ? { ...ticket, sequence, completedAt, personId: person.person_id, estimatedCount, participantCount: 1 } : null
  } catch { return null }
}

export function isAnalysisCompletionCurrent(receipt: AnalysisCompletion | null | undefined, source: AnalysisInputSource, result: AnalysisResult): boolean {
  if (!receipt) return false
  const checked = completeAnalysis(receipt, source, result, receipt.sequence, receipt.completedAt)
  return Boolean(checked && checked.personId === receipt.personId && checked.fileId === receipt.fileId
    && checked.estimatedCount === receipt.estimatedCount && checked.participantCount === receipt.participantCount)
}
