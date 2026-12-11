const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const xlsx = require('xlsx')

require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, file)

const { importResultsWorkbook } = require('../src/lib/resultsWorkbook.ts')
const { resultSheetLayouts } = require('../src/lib/resultsWorkbookLayout.ts')
const { scenarios } = require('../public/data/tasks.json')
const template = xlsx.readFile(path.join(__dirname, '../public/templates/results.xlsx'))

for (const [name, layout] of Object.entries(resultSheetLayouts)) {
  test(name, () => {
    const workbook = structuredClone(template)
    const sheet = workbook.Sheets[name]
    const textValues = {
      팀명: '예시팀', 완주: '예', 찾음: '예', '채점 일시 (KST)': '2026-12-11 14:30',
      '측정 상태': '확인', '재현 상태': '확인', '찾은 사람 (횟수/전체)': '3/4',
      '완주 (횟수/전체)': '14/15', '끝낸 회차 (횟수/전체)': '14/15',
    }
    const team = workbook.Sheets['팀목록']
    team.A8 = { t: 's', v: '예시팀' }
    let checkedCell, checkedHeader
    for (const [address, cell] of Object.entries(sheet)) {
      if (!/^[A-Z]+7$/.test(address) || !layout.headers.includes(cell.v)) continue
      const value = textValues[cell.v] ?? 1
      const target = address.replace(/7$/, '8')
      sheet[target] = { t: typeof value === 'string' ? 's' : 'n', v: value }
      if (cell.v !== '팀명' && !checkedCell) {
        checkedCell = target
        checkedHeader = cell.v
      }
    }
    const convert = () => importResultsWorkbook(xlsx.write(workbook, { type: 'array', bookType: 'xlsx' }), scenarios, [])
    const result = convert()
    assert.deepEqual(result.issues, [])
    const rows = name.startsWith('리더_') ? result.snapshot.leaderboard : result.snapshot.attempts
    assert.equal(rows.length, 1)
    if (name.startsWith('리더_')) assert.equal(rows[0].gradedAt, '2026-12-11T14:30:00+09:00')
    delete sheet[checkedCell]
    assert(convert().issues.some(issue => issue.sheet === name && issue.column === checkedHeader && issue.row === 8))
    delete sheet[checkedCell.replace(/8$/, '7')]
    assert(convert().issues.some(issue => issue.sheet === name && issue.column === checkedHeader && issue.row === 7))
  })
}
