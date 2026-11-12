import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { AnalysisCompletion } from '~/utils/planWorkflow'

type PlanPreparationInput = {
  planReady: Readonly<Ref<boolean>>
  analysisCompletion: Readonly<Ref<AnalysisCompletion | null>>
  isPlanRoute: Readonly<Ref<boolean>>
}

/** An entry presentation for a completed analysis, never another model request. */
export function usePlanPreparation({ planReady, analysisCompletion, isPlanRoute }: PlanPreparationInput) {
  const preparedAnalysis = useState<string | null>('plan:prepared-analysis', () => null)
  const stage = ref<0 | 1 | 2>(0)
  const receiptKey = computed(() => {
    const receipt = analysisCompletion.value
    if (!planReady.value || !receipt || !Number.isInteger(receipt.sequence) || receipt.sequence < 1) return null
    return JSON.stringify([receipt.sequence, receipt.mode, receipt.inputRevision, receipt.completedAt])
  })
  // This is derived before mounting, so a cached page cannot flash its old results.
  const preparing = computed(() => receiptKey.value !== null && preparedAnalysis.value !== receiptKey.value)
  let active = false
  let generation = 0
  let pendingKey: string | null = null
  let timers: ReturnType<typeof setTimeout>[] = []

  function cancel() {
    generation++
    timers.forEach(clearTimeout)
    timers = []
    pendingKey = null
    stage.value = 0
  }

  function reconcile() {
    const key = receiptKey.value
    if (!active || !isPlanRoute.value || !key || !preparing.value) { cancel(); return }
    if (pendingKey === key) return
    cancel()
    pendingKey = key
    const cycle = generation
    const current = () => active && isPlanRoute.value && cycle === generation && receiptKey.value === key
    timers.push(setTimeout(() => { if (current()) stage.value = 1 }, 1200))
    timers.push(setTimeout(() => { if (current()) stage.value = 2 }, 2600))
    timers.push(setTimeout(() => {
      if (!current()) return
      preparedAnalysis.value = key
      timers = []
      pendingKey = null
    }, 4000))
  }

  function activate() {
    if (active) return
    active = true
    reconcile()
  }
  function deactivate() { active = false; cancel() }

  watch([receiptKey, isPlanRoute], reconcile, { flush: 'sync' })
  onMounted(activate)
  onActivated(activate)
  onDeactivated(deactivate)
  onBeforeUnmount(deactivate)
  return { preparing, stage }
}
