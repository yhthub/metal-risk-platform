import { elementNames, relationKinds, type KnowledgeRelation, type StudyComparison } from './knowledgeTypes'

export interface LibraryReference {
  citation_id: string
  title: string
  url: string
  source: string
  summary: string
}

export interface LibraryQuestion {
  id: string
  question: string
  answer: string
  references: LibraryReference[]
}

// This snapshot is editorial Markdown. A heading always begins a new section;
// keep the Markdown in each body intact for the existing safe RagAnswer parser.
export function questionSections(answer: string) {
  return answer.split(/(?=^### )/m).map((markdown, index) => {
    const match = /^### ([^\n]+)\n/.exec(markdown)
    const body = markdown.slice(match?.[0].length ?? 0).trim()
    return {
      index,
      title: match?.[1] || '要点',
      body,
      citations: [...new Set([...body.matchAll(/\[(E[1-9]\d*)\]/g)].map(item => item[1]!))],
    }
  })
}

const questionMetals: Record<string, string[]> = {
  'blood-pressure': ['Pb'],
  'kidney-study': ['Cd'],
  'mixed-metals': ['As', 'Cd'],
}

// These links open individual elements, never an invented arsenic + cadmium edge.
export const relatedAtlas: Record<string, { label: string; metal: string; edge?: string }[]> = {
  'blood-pressure': [{ label: '血铅与收缩压', metal: 'Pb', edge: 'pb-sbp' }],
  'kidney-study': [{ label: '血镉与肾小管功能', metal: 'Cd', edge: 'cd-proximal-tubule' }],
  'mixed-metals': [{ label: '砷', metal: 'As' }, { label: '镉', metal: 'Cd' }],
}

export function atlasLink(metals: string, edge?: string) {
  return { path: '/causal', query: { metals, outcome: 'all', ...(edge ? { edge } : {}) } }
}

export type IndexedStudy = KnowledgeRelation & { study: StudyComparison }

/** Pair only entries grounded in one publication. Prefer the same exposure
 * group, then the same endpoint. Do not pool estimates across endpoints. */
export function sameSourceStudies(active: KnowledgeRelation, catalog: KnowledgeRelation[]) {
  if (!active.study || active.kind === 'control') return []
  const documentUrl = active.source.url.split('#')[0]
  function priority(p: IndexedStudy) {
    if (p.metals.join(',') === active.metals.join(',')) return 0
    if (p.to !== active.to) return 3
    return p.metals.length === active.metals.length ? 1 : 2
  }
  return catalog.filter((p): p is IndexedStudy =>
    !!p.study && p.kind !== 'control' && p.id !== active.id && p.source.url.split('#')[0] === documentUrl,
  ).sort((a, b) => priority(a) - priority(b))
}

function normalizeText(input: string) {
  return input.normalize('NFKC').toLowerCase().replace(/[‐‑−–—-]/g, '').replace(/\s+/g, '')
}

const elementList = Object.entries(elementNames)
function queryTerms(value: string) {
  const terms = value.slice(0, 100).normalize('NFKC').trim().split(/[\s,、;+/]+/).map(normalizeText).filter(Boolean)
  const metals: string[] = []
  const text: string[] = []
  for (const term of terms) {
    const match = elementList.find(([code, name]) => term === code.toLowerCase() || term === name)
    if (match) metals.push(match[0])
    else if (['铅镉', '铅与镉', '铅镉联合', '铅镉复合暴露'].includes(term)) metals.push('Pb', 'Cd')
    else if (['砷镉', '砷与镉', '砷镉联合', '砷镉复合暴露'].includes(term)) metals.push('As', 'Cd')
    else text.push(term)
  }
  return { metals, text }
}

const hasAll = (haystack: string, needles: string[]) => needles.every(term => haystack.includes(term))

export function searchRelations(relations: KnowledgeRelation[], value: string) {
  const { metals, text } = queryTerms(value)
  return relations.filter(path => {
    // A secondary metal in a citation title is not a joint-exposure edge.
    if (!metals.every(symbol => path.metals.includes(symbol))) return false
    if (!text.length) return true
    return hasAll(normalizeText([
      path.from, path.to, path.title, path.finding, path.detail, path.limit, path.studyType,
      path.study?.population, path.study?.measure, path.study?.result, path.field?.verify,
      path.field?.record, path.source.title, path.source.issuer, path.source.locator,
      path.source.year, path.source.url, relationKinds[path.kind],
      ...path.metals, ...path.metals.map(m => elementNames[m]),
    ].join(' | ')), text)
  })
}

export function searchQuestions(questions: LibraryQuestion[], value: string) {
  const { metals, text } = queryTerms(value)
  return questions.flatMap(item => {
    if (!metals.every(symbol => questionMetals[item.id]?.includes(symbol))) return []
    const title = normalizeText(item.question)
    const answer = normalizeText(item.answer)
    const sources = item.references.map(r => normalizeText([r.title, r.summary, r.url].join(' | ')))
    if (!hasAll([title, answer, ...sources].join('|'), text)) return []
    const remaining = text.filter(term => !title.includes(term))
    const section = remaining.length
      ? questionSections(item.answer).find(s => hasAll(normalizeText(s.title + ' | ' + s.body), remaining))
      : undefined
    const sourceIndex = !section && remaining.length
      ? sources.findIndex(source => hasAll(source, remaining))
      : -1
    return [{ item, section, reference: item.references[sourceIndex] }]
  })
}

const sourceHosts = new Set([
  'www.who.int', 'www.gov.uk', 'pubmed.ncbi.nlm.nih.gov', 'www.cdc.gov', 'www.canada.ca',
  'archive.cdc.gov', 'www.niddk.nih.gov', 'www.publichealthontario.ca', 'www.atsdr.cdc.gov',
])

// Off-site navigation is explicit. A malformed, local or credentialed link
// must never replace the reference text with a clickable destination.
export function librarySource(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password
        && !parsed.port && sourceHosts.has(parsed.hostname)) return parsed.href
  } catch { /* Text and abstract remain readable offline. */ }
  return ''
}
