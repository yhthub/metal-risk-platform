import type { Board, CareTask, CareUpdate } from '~/utils/careWorkflow'
import { actionName, advanceDraft, beijingDay, stateName, validBoard } from '~/utils/careWorkflow'
import catalog from '~/data/careTasks.json'

// The public edition uses the same seven synthetic tasks as backend/app/care/catalog.py.
// Only the local preview has a server-side rehearsal session.
function newTabBoard(revision:number):Board {
  return {
    revision, today:beijingDay(new Date()),
    tasks:catalog.map(row=>({
      ...row, priority:row.priority as CareTask['priority'],
      state:'open', version:revision, events:[], result:null, date:null,
    })),
  }
}

// Never replay a failed action. A timeout can mean the original transaction committed.
export function useCareBoard() {
  const cloud = String(useRuntimeConfig().public.cloudEdition) === 'true'
  const board = useState<Board|null>('care:board', () => null)
  const busy = useState('care:busy', () => false)
  const error = useState('care:error', () => '')
  const notice = useState('care:notice', () => '')
  const stale = useState('care:stale', () => false)
  function inTab(action:()=>Board) {
    notice.value = ''
    error.value = ''
    try {
      const next = action()
      if (!validBoard(next)) throw Error('随访清单不完整，请重新载入页面。')
      board.value = next
      return true
    } catch (e) {
      error.value = e instanceof Error ? e.message : '请核对当前登记结果。'
      return false
    }
  }
  function current(expected?:number) {
    if (!board.value || (expected !== undefined && expected !== board.value.revision))
      throw Error('清单已更新，请核对后再操作。')
    return board.value
  }
  async function send(path:string, payload?:object) {
    if (busy.value || (payload && stale.value)) return false
    busy.value = true
    notice.value = ''
    error.value = ''
    try {
      const response = await $fetch<Board>('/api/care/'+path, {
        method:payload?'POST':'GET', body:payload, retry:0, timeout:12000,
        cache:'no-store', credentials:'same-origin',
      })
      if (!validBoard(response)) throw Error()
      board.value = response
      stale.value = false
      return true
    } catch (e:any) {
      const status = e.response?.status
      if(status===401)board.value=null
      stale.value = status !== 422
      error.value = status === 409 ? '其他窗口已更新任务，请刷新核对后再操作。'
        : status === 401 ? '本次演练已过期，刷新后将开始新一轮演练。'
        : status === 422 ? '请核对登记结果及预约日期。'
        : payload ? '未能确认操作结果，请刷新核对后再继续。' : '暂时无法读取随访任务，请确认本地服务正在运行。'
      return false
    } finally { busy.value = false }
  }
  async function update(task:CareTask, command:CareUpdate) {
    const ok = cloud
      ? inTab(()=>advanceDraft(current(),task,command,new Date()))
      : await send('tasks/'+encodeURIComponent(task.id), {version:task.version,...command})
    if (ok) {
      const updated = board.value?.tasks.find(t=>t.id===task.id)
      notice.value = task.id+' 已'+ actionName[command.action] + (updated ? '，当前状态为“'+stateName[updated.state]+'”。' : '。')
    }
    return ok
  }
  async function reset(revision:number) {
    const ok = cloud
      ? inTab(()=>newTabBoard(current(revision).revision+1))
      : await send('reset',{revision,confirm:true})
    if (ok) notice.value = '已开始新一轮演练。'
    return ok
  }
  const load = async () => cloud
    ? inTab(()=>board.value ? {...board.value,today:beijingDay(new Date())} : newTabBoard(1))
    : send('board')
  return { board, busy, stale, error, notice, load, reset, update, cloud }
}
