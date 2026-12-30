// Only public article/edge IDs live here. Nothing is sent to a service or
// persisted in storage, including search terms or the selected case.
export function useKnowledgeShelf() {
  const questionIds = useState<string[]>('knowledge:question-ids', () => [])
  const relationIds = useState<string[]>('knowledge:relation-ids', () => [])
  function toggle(list: string[], id: string) {
    const at = list.indexOf(id)
    if (at < 0) list.push(id)
    else list.splice(at, 1)
  }
  return {
    questionIds,
    relationIds,
    saveQuestion: (id: string) => toggle(questionIds.value, id),
    saveRelation: (id: string) => toggle(relationIds.value, id),
  }
}
