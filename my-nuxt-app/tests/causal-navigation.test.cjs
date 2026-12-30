const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '..')
const pnpm = path.join(root, 'node_modules/.pnpm')
const ts = require(path.join(pnpm, fs.readdirSync(pnpm).find(name => name.startsWith('typescript@')), 'node_modules/typescript'))
function load(name) {
  const source = fs.readFileSync(path.join(root, 'app/utils', name + '.ts'), 'utf8')
  const exports = {}
  const compilerOptions = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions }).outputText, { exports, require: load, URL })
  return exports
}
const { riskPathContext, causalPlanOrigin } = load('causalNavigation')
const { knowledgeRelations } = load('knowledgeCatalog')
const { elementNames } = load('knowledgeTypes')
const { questionSections, searchQuestions, searchRelations, sameSourceStudies, relatedAtlas, librarySource } = load('clinicalKnowledge')
const library = JSON.parse(fs.readFileSync(path.join(root, 'app/data/clinicalQuestions.json'), 'utf8'))
const single = { charts: { target: 'sbp' }, prediction: { person_id: 'SZ-105', results: [{ target: 'sbp' }] } }
const batch = { complete: true, summary: [{ target: 'sbp' }] }

test('only the corresponding completed single risk result identifies a person', () => {
  const query = { from: 'risk', mode: 'individual', target: 'sbp', person: 'SZ-284' }
  assert.equal(riskPathContext(query, single, batch).person, 'SZ-105')
  assert.equal(riskPathContext(query, null, batch).current, false)
  assert.equal(riskPathContext({ ...query, target: 'dbp' }, single, batch).person, '')
  assert.equal(riskPathContext({ ...query, from: 'unknown' }, single, batch).target, '')
  const cohort = riskPathContext({ ...query, mode: 'batch' }, single, batch)
  assert.equal(cohort.current, true)
  assert.equal(cohort.person, '')
})

test('plan and report round-trip retain the original source, even after switching objects', () => {
  const initial = { from: 'causal', metals: 'Pb,Cd', outcome: 'renal', edge: 'renal-pb',
    person: 'SZ-105', sourceMode: 'individual', sourceTarget: 'uacr_mg_g' }
  const intent = causalPlanOrigin(initial)
  const report = causalPlanOrigin({ ...intent.origin, person: 'SZ-032' })
  assert.equal(report.back.person, 'SZ-105')
  assert.equal(report.back.from, 'risk')
  assert.equal(report.back.target, 'uacr_mg_g')
  assert.equal(report.back.edge, 'renal-pb')
  assert.equal(report.back.metals, 'Pb,Cd')
})

test('a new visitor or cohort browsing the catalogue does not acquire its first preset object', () => {
  const first = causalPlanOrigin({ from: 'causal', metals: 'Pb,Cd', outcome: 'renal', view: 'coverage' })
  const next = causalPlanOrigin({ ...first.origin, person: 'SZ-105' })
  assert.equal(next.back.person, undefined)
  assert.equal(causalPlanOrigin({ from: 'risk', mode: 'batch' }), null)
  assert.equal(causalPlanOrigin({ from: 'causal', outcome: 'constructor' }), null)
  const hostile = causalPlanOrigin({ from: 'causal', metals: 'Pb,constructor,Cd,Pb',
    outcome: 'sbp', edge: '</script>', person: 'name', sourceMode: 'batch', sourceTarget: 'unknown' })
  assert.equal(hostile.back.metals, 'Pb,Cd')
  assert.equal(hostile.back.person, undefined)
  assert.equal(hostile.back.edge, undefined)
  assert.equal(hostile.back.from, undefined)
})

test('each element has sourced findings, mechanisms and controls; original deep links still resolve', () => {
  const { pathways, controlSources } = load('causalEvidence')
  const ids = new Set(knowledgeRelations.map(row => row.id))
  assert.equal(ids.size, knowledgeRelations.length)
  for (const record of [...pathways, ...controlSources]) assert.ok(ids.has(record.id))
  for (const [symbol, name] of Object.entries(elementNames)) {
    const rows = knowledgeRelations.filter(r => r.metals.includes(symbol))
    assert.deepEqual([...new Set(rows.map(r => r.kind))].sort(), ['control', 'health', 'mechanism'], name)
    const link = causalPlanOrigin({ from: 'causal', metals: symbol, outcome: 'all', edge: rows[0].id })
    assert.equal(link.back.metals, symbol)
    assert.equal(link.back.edge, rows[0].id)
  }
  for (const r of knowledgeRelations) {
    assert.ok(r.from && r.to && r.finding && r.limit && r.studyType, r.id)
    if (r.kind === 'control') {
      assert.ok(r.field?.verify.trim() && r.field?.record.trim(), r.id)
    }
    if (r.study || r.kind !== 'control') {
      assert.ok(r.study?.population.trim() && r.study?.measure.trim() && r.study?.result.trim(), r.id)
    }
    assert.ok(r.source.title && r.source.issuer && r.source.locator, r.id)
    assert.equal(new URL(r.source.url).protocol, 'https:', r.id)
    assert.ok(r.metals.every(metal => Object.hasOwn(elementNames, metal)), r.id)
  }
})

test('the clinical reader is an exact copy of the released public texts and links', () => {
  const original = JSON.parse(fs.readFileSync(path.join(root, '../backend/app/data/prepared_qa_answers.json'), 'utf8'))
  assert.deepEqual(library, original)
  assert.equal(library.cases.length, 3)
  assert.equal(library.cases.flatMap(q => q.references).length, 16)
  for (const question of library.cases) {
    const chapters = questionSections(question.answer)
    assert.ok(chapters.length >= 2)
    const reassembled = chapters.map(c => c.index ? '### ' + c.title + '\n\n' + c.body : c.body).join('\n\n')
    assert.equal(reassembled, question.answer)
    assert.deepEqual([...new Set(chapters.flatMap(c => c.citations))].sort(), question.references.map(r => r.citation_id).sort())
    for (const ref of question.references) {
      assert.equal(librarySource(ref.url), ref.url)
      assert.ok(ref.title && ref.summary)
    }
    for (const link of relatedAtlas[question.id]) {
      assert.ok(Object.hasOwn(elementNames, link.metal))
      if (link.edge) assert.ok(knowledgeRelations.some(p => p.metals.includes(link.metal) && p.id === link.edge))
    }
  }
  for (const invalid of ['javascript:void(0)', 'http://www.who.int', 'https://user@www.who.int', 'https://www.who.int.example', 'https://127.0.0.1:6140', 'not a url']) {
    assert.equal(librarySource(invalid), '')
  }
})

test('local search resolves section and source targets and respects metal combinations', () => {
  const questions = library.cases
  assert.equal(searchQuestions(questions, 'Ｐｂ　575')[0].section.index, 2)
  assert.equal(searchQuestions(questions, '16906055')[0].reference.citation_id, 'E3')
  assert.equal(searchQuestions(questions, '肾小管 Cd').length, 2)
  assert.equal(searchQuestions(questions, 'AS,Cd')[0].item.id, 'mixed-metals')
  assert.equal(searchQuestions(questions, '铅镉').length, 0)
  assert.equal(searchQuestions(questions, '血铅 不属于检索库的词').length, 0)
  assert.equal(searchRelations(knowledgeRelations, 'As Cd').length, 0)
  for (const word of ['铅镉', 'Pb,Cd', 'cd、Pb', '铅 镉', '血铅与血镉']) {
    const matching = searchRelations(knowledgeRelations, word)
    assert.ok(matching.length, word)
    assert.ok(matching.every(path => path.metals.length === 2 && path.metals.includes('Pb') && path.metals.includes('Cd')), word)
  }
  assert.ok(searchRelations(knowledgeRelations, '镉 β2微球蛋白').some(p => p.id === 'cd-proximal-tubule'))
  assert.ok(searchRelations(knowledgeRelations, '铅 16906055').some(p => p.id === 'pb-sbp'))
  assert.equal(searchRelations(knowledgeRelations, '未收录的问题42').length, 0)
})

test('same-source comparison does not mix studies or controls and preserves distinct outcomes', () => {
  for (const edge of knowledgeRelations) {
    const peers = sameSourceStudies(edge, knowledgeRelations)
    for (const peer of peers) {
      assert.notEqual(peer.id, edge.id)
      assert.equal(peer.source.url.split('#')[0], edge.source.url.split('#')[0])
      assert.ok(edge.study && peer.study)
    }
  }
  const first = id => sameSourceStudies(knowledgeRelations.find(path => path.id === id), knowledgeRelations)[0]
  assert.equal(first('pb-cd-albuminuria').id, 'pb-cd-egfr')
  assert.equal(first('pb-egfr').id, 'cd-egfr')
  assert.equal(first('pb-sbp'), undefined)
})
