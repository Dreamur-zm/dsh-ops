/** OPS tool cards: model derivation from Native text and PTC JSON, plus bundle registration. */
import fs from 'node:fs'
import path from 'node:path'
import { assert, test, report, PACKAGE_ROOT } from './lib/harness.mjs'
import { buildRowModel, OPS_TOOLVIEW_KEYS } from '../lib/ui/tool/models/index.js'
import { en, zh as zhDict } from '../lib/ui/tool/locales.js'

const t = (key, params = {}) => String(en[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`))
const reader = value => ({
  has: key => Object.hasOwn(value, key),
  complete: key => Object.hasOwn(value, key),
  text: key => typeof value[key] === 'string' ? value[key] : undefined,
  value: key => value[key],
  keys: () => Object.keys(value),
})
const resultBlock = (tool, args, output, meta) => ({
  kind: 'tool-result', name: tool, callId: 'call-1', args: reader(args), call: { name: tool, argsRaw: JSON.stringify(args) },
  content: [{ type: 'text', text: typeof output === 'string' ? output : JSON.stringify(output) }], isError: false,
  ...(meta === undefined ? {} : { meta }),
})
const row = (tool, args, output, opts = {}) => buildRowModel(tool, resultBlock(tool, args, output, opts.meta), { cwd: opts.cwd, home: opts.home, t })

await test('every declared manifest tool has a registered keyed view and every key builds a model', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'dsh-plugin.json'), 'utf8'))
  const declared = new Set(manifest.contributes['x-components'].flatMap(component => component.tools))
  for (const tool of declared) assert.ok(OPS_TOOLVIEW_KEYS.includes(tool), `missing keyed view for ${tool}`)
  for (const tool of OPS_TOOLVIEW_KEYS) {
    const model = row(tool, {}, '{}')
    assert.equal(typeof model.titleKey, 'string', tool)
    assert.equal(typeof model.summary, 'string', tool)
  }
  assert.ok(OPS_TOOLVIEW_KEYS.includes('ops_status'))
  assert.ok(OPS_TOOLVIEW_KEYS.includes('ops_discover_tool'))
  assert.ok(OPS_TOOLVIEW_KEYS.includes('ops_tool_info'))
})

await test('all tool titles carry the ops- prefix in both shipped languages', () => {
  for (const [key, value] of Object.entries(en)) {
    if (key.startsWith('title.')) assert.ok(value.startsWith('ops-'), `${key}: ${value}`)
  }
  const zh = zhDict
  for (const [key, value] of Object.entries(zh)) {
    if (key.startsWith('title.')) assert.ok(value.startsWith('ops-'), `zh ${key}: ${value}`)
  }
  assert.equal(en['title.write'], 'ops-Write')
  assert.equal(zhDict['title.write'], 'ops-写入')
  const discovered = row('ops_discover_tools', { query: 'x' }, '{}')
  assert.equal(discovered.icon, 'discover')
  const sdk = row('ops_load_sdk', { tools: ['stat'] }, { status: 'completed', data: { status: 'completed', tools: ['stat'], nextTurn: true } })
  assert.equal(sdk.icon, 'loadSdk')
  assert.equal(row('ops_move', { path: 'a', to: 'b' }, 'move: completed').icon, 'move')
  assert.equal(row('ops_replace', { pattern: 'a', replacement: 'b' }, 'replace: completed; changed=0').icon, 'replace')
})

await test('built browser bundle carries every keyed registration and the card styles', () => {
  const bundle = fs.readFileSync(path.join(PACKAGE_ROOT, 'lib/client.js'), 'utf8')
  assert.match(bundle, /tool\.call\.toolview/)
  assert.match(bundle, /tool\.call\.toolview/)
  assert.match(bundle, /ops-tool-root/)
  assert.match(bundle, /ops-tool-details/)
  for (const key of OPS_TOOLVIEW_KEYS) assert.ok(bundle.includes(`'${key}'`) || bundle.includes(`"${key}"`), `bundle misses ${key}`)
})

await test('ops_bash uses the terminal card with exit status and strips the duplicated marker', () => {
  const ok = row('ops_bash', { command: 'echo hi', description: 'Say hi' }, 'hi\n', { meta: { opsShell: { exitCode: 0 } } })
  assert.equal(ok.titleKey, 'title.bash')
  assert.equal(ok.summary, 'Say hi')
  assert.equal(ok.state, 'ok')
  assert.equal(ok.card.kind, 'terminal')
  assert.equal(ok.card.terminal.exitCode, 0)
  assert.equal(ok.card.terminal.command, 'echo hi')

  const failed = row('ops_bash', { command: 'exit 3', description: 'Fail command' }, 'oops\n[exit code: 3]', { meta: { opsShell: { exitCode: 3 } } })
  assert.equal(failed.state, 'error')
  assert.equal(failed.card.terminal.exitCode, 3)
  assert.equal(failed.card.terminal.output, 'oops')
  assert.equal(failed.summary, 'Fail command')

  // A settled background launch has no process exit status: keep the generic IN/OUT body.
  const background = row('ops_bash', { command: 'sleep 10', description: 'Long task' }, 'started')
  assert.equal(background.card, null)
  assert.equal(background.bodyRaw, JSON.stringify({ command: 'sleep 10', description: 'Long task' }))
})

await test('host bash failures without an exit code keep the error tone and IN/OUT fallback; cancelled runs show the no-exit-code pill', () => {
  const denied = row('ops_bash', { command: 'rm locked.txt', description: 'Remove locked file' }, 'blocked\n[APPROVAL_DENIED; effects: none; retry: never] Ask the user.', { meta: { opsShell: {} } })
  assert.equal(denied.state, 'error')
  assert.equal(denied.card, null)
  assert.match(denied.errorSummary, /APPROVAL_DENIED/)
  assert.match(denied.output, /\[APPROVAL_DENIED; effects: none; retry: never\]/)

  const cancelled = row('ops_bash', { command: 'sleep 99', description: 'Wait forever' }, '(no output)\n[cancelled]', { meta: { opsShell: {} } })
  assert.equal(cancelled.state, 'error')
  assert.equal(cancelled.card.kind, 'terminal')
  assert.equal(cancelled.card.terminal.exitCode, null)
  assert.equal(cancelled.errorSummary, '[cancelled]')

  const killed = row('ops_bash', { command: 'sleep 99', description: 'Kill me' }, 'partial\n[killed by signal: SIGKILL]', { meta: { opsShell: { signal: 'SIGKILL' } } })
  assert.equal(killed.state, 'error')
  assert.equal(killed.card.kind, 'terminal')
  assert.equal(killed.card.terminal.signal, 'SIGKILL')
})

await test('ops_inspect_local_file and ops_read_files render official-style read cards', () => {
  const nativeText = [
    '[cwd: resolvedFrom="D:/x"; cwdSource="workingDirectory"]',
    '=== FILE: D:/x/a.ts (Lines 2-3 of 10) ===',
    '[Notice: revision=abc; bytes=100 .]',
    '2 | const a = 1',
    '3 | const b = 2',
    '[Notice: 2 items displayed; complete=false; TruncatedBy: row-limit; nextOffset=4 .]',
  ].join('\n')
  const model = row('ops_inspect_local_file', { path: 'D:/x/a.ts', offset: 2 }, nativeText, { cwd: 'D:/x' })
  assert.equal(model.summary, 'a.ts')
  assert.equal(model.filePath, 'D:/x/a.ts')
  assert.equal(model.filePathLine, 2)
  assert.equal(model.card.kind, 'read')
  assert.deepEqual(model.card.sections[0].lines, [{ number: 2, text: 'const a = 1' }, { number: 3, text: 'const b = 2' }])
  assert.equal(model.card.sections[0].totalLines, 10)
  assert.equal(model.card.sections[0].label, 'a.ts')

  const ptc = row('ops_inspect_local_file', { path: 'D:/x/a.ts' }, {
    status: 'completed',
    data: { status: 'completed', path: 'D:/x/a.ts', items: [{ path: 'D:/x/a.ts', line: 1, text: 'x' }], lineCount: 1, complete: true },
  }, { cwd: 'D:/x' })
  assert.equal(ptc.card.kind, 'read')
  assert.deepEqual(ptc.card.sections[0].lines, [{ number: 1, text: 'x' }])
  assert.equal(ptc.card.sections[0].totalLines, 1)

  const compact = [
    '[Base: "D:/x/src"]',
    '=== FILE: "a.ts" (Lines 1-1 of 1) ===',
    '1|const a = 1',
    '[revision=abc; end of file; complete=true]',
    '[Notice: 1/1 requested ranges returned.]',
  ].join('\n')
  const many = row('ops_read_files', { files: [{ path: 'D:/x/src/a.ts' }] }, compact, { cwd: 'D:/x' })
  assert.equal(many.summary, 'src/a.ts')
  assert.equal(many.card.kind, 'read')
  assert.equal(many.card.sections[0].path, 'D:/x/src/a.ts')
  assert.deepEqual(many.card.sections[0].lines, [{ number: 1, text: 'const a = 1' }])
})

await test('partial read_files keeps failed entries visible instead of reporting a clean success', () => {
  const native = [
    '[cwd: resolvedFrom="D:/x"; cwdSource="workingDirectory"]',
    '=== FILE: D:/x/a.ts (Lines 1-1 of 1) ===',
    '1 | ok',
    '=== FILE: D:/x/missing.ts ===',
    'error: NOT_FOUND',
    'Next: choose another path',
    '[Notice: 1/2 requested ranges returned.]',
  ].join('\n')
  const partial = row('ops_read_files', { files: [{ path: 'D:/x/a.ts' }, { path: 'D:/x/missing.ts' }] }, native, {
    cwd: 'D:/x', meta: { opsOutcome: { status: 'partial', failed: 1, done: 1, total: 2, complete: false } },
  })
  assert.equal(partial.state, 'error')
  assert.equal(partial.card.kind, 'read')
  assert.equal(partial.card.sections.length, 2)
  assert.equal(partial.card.sections[1].label, 'missing.ts')
  assert.match(partial.card.sections[1].lines[0].text, /error: NOT_FOUND/)
  assert.match(partial.errorSummary, /error: NOT_FOUND/)

  const json = row('ops_read_files', { files: [{ path: 'D:/x/a.ts' }, { path: 'D:/x/missing.ts' }] }, {
    status: 'partial', data: { status: 'partial', failed: 1, total: 2, complete: false, items: [
      { path: 'D:/x/a.ts', status: 'completed', items: [{ line: 1, text: 'ok' }], lineCount: 1, complete: true },
      { path: 'D:/x/missing.ts', status: 'error', error: { code: 'NOT_FOUND', message: 'no such file' } },
    ] },
  }, { cwd: 'D:/x' })
  assert.equal(json.state, 'error')
  assert.equal(json.card.kind, 'read')
  assert.equal(json.card.sections.length, 2)
  assert.equal(json.card.sections[1].lines[0].text, 'error: NOT_FOUND: no such file')
})

await test('ops_grep and ops_glob map Native and PTC results to search cards', () => {
  const grepText = [
    '[Notice: scanComplete=true; pageComplete=true; scannedFiles=1; skippedFiles=0; skipReasons={}; matchedObserved=2; matchedTotal=2 .]',
    'D:/x/a.ts:1 | first',
    'D:/x/a.ts:2 | second',
    '[Notice: 2 items displayed; complete=true; TruncatedBy: none; nextOffset=2; total=2 .]',
  ].join('\n')
  const grep = row('ops_grep', { pattern: 's', path: 'D:/x' }, grepText, { cwd: 'D:/x' })
  assert.equal(grep.titleKey, 'title.grep')
  assert.equal(grep.summary, 's')
  assert.equal(grep.card.kind, 'search')
  assert.deepEqual(grep.card.search.files, [{ path: 'a.ts', matches: [{ lineNumber: 1, line: 'first' }, { lineNumber: 2, line: 'second' }] }])
  assert.equal(grep.card.search.total, 2)
  assert.equal(grep.card.search.truncated, false)

  const counted = row('ops_grep', { pattern: 's', outputMode: 'count' }, {
    status: 'completed', data: { status: 'completed', complete: true, total: 1, items: [{ path: 'D:/x/a.ts', count: 2 }] },
  }, { cwd: 'D:/x' })
  assert.equal(counted.state, 'ok')
  assert.equal(counted.card.kind, 'details')
  assert.equal(counted.card.details.rows[0].text, 'a.ts')
  assert.match(counted.card.details.rows[0].meta, /count=2/)

  const globText = '[Notice: scanComplete=true; pageComplete=true; matchedTotal=2 .]\nD:/x/a.ts\nD:/x/b.ts\n[Notice: 2 items displayed; complete=true; TruncatedBy: none .]'
  const glob = row('ops_glob', { path: 'D:/x', pattern: ['**/*.ts'] }, globText, { cwd: 'D:/x' })
  assert.equal(glob.summary, '**/*.ts')
  assert.equal(glob.card.kind, 'search')
  assert.deepEqual(glob.card.search.paths, ['a.ts', 'b.ts'])
  assert.equal(glob.card.search.total, 2)

  const capped = row('ops_grep', { pattern: 's', path: 'D:/x' }, [
    '[Notice: scanComplete=true; pageComplete=false; scannedFiles=1; skippedFiles=0; matchedObserved=2; matchedTotal=10 .]',
    'D:/x/a.ts:1 | first',
    'Next: call ops_grep with continuation="cursor-1"',
    '[Notice: 1 item displayed; complete=false; TruncatedBy: row-limit; nextOffset=1 .]',
  ].join('\n'), { cwd: 'D:/x' })
  assert.equal(capped.card.kind, 'search')
  assert.equal(capped.card.search.truncated, true)
  assert.equal(capped.card.search.total, 10)
  assert.match(capped.card.search.recovery, /Next: call ops_grep with continuation="cursor-1"/)
  assert.match(capped.card.search.recovery, /nextOffset=1/)
})

await test('ops_write_file and ops_edit_file show the official diff card with size suffix', () => {
  const receipt = 'ops_write_file: completed; changed=1\nD:/x/a.txt: status=completed; changed=1; revision=abc; bytes=11'
  const write = row('ops_write_file', { path: 'D:/x/a.txt', content: 'hello\nworld', expectedRevision: 'absent' }, receipt, { cwd: 'D:/x' })
  assert.equal(write.titleKey, 'title.write')
  assert.equal(write.summary, 'a.txt')
  assert.equal(write.summarySuffix, '1KB')
  assert.equal(write.card.kind, 'diff')
  assert.deepEqual(write.card.diffs, [{ path: 'D:/x/a.txt', oldText: null, newText: 'hello\nworld' }])

  const failed = buildRowModel('ops_write_file', { ...resultBlock('ops_write_file', { path: 'D:/x/a.txt', content: 'x', expectedRevision: 'old' }, 'conflict: REVISION_MISMATCH\n[Notice: effectState=none; retry=never .]'), isError: true }, { cwd: 'D:/x', t })
  assert.equal(failed.state, 'error')
  assert.equal(failed.card, null)
  assert.match(failed.errorSummary, /^conflict: REVISION_MISMATCH/)

  const edit = row('ops_edit_file', {
    path: 'D:/x/a.ts', expectedRevision: 'rev',
    edits: [{ oldText: 'aaa', newText: 'bbbb' }, { oldText: 'c', newText: 'd' }],
  }, 'ops_edit_file: completed; changed=2')
  assert.equal(edit.titleKey, 'title.edit')
  assert.equal(edit.summarySuffix, '1KB')
  assert.equal(edit.card.kind, 'diff')
  assert.equal(edit.card.diffs.length, 2)
  assert.equal(edit.card.diffs[0].oldText, 'aaa')
  assert.equal(edit.card.diffs[1].newText, 'd')
})

await test('replacement, copy/move/remove, stat and diff previews have dedicated cards', () => {
  const replaced = row('ops_replace', { pattern: 'TODO', replacement: 'DONE', path: 'src' }, 'ops_replace: completed; changed=2; matched=3\nsrc/a.ts: status=completed; replacements=3; revisionBefore=old\n[Notice: 1 item displayed; complete=true; TruncatedBy: none; changed=2 .]')
  assert.equal(replaced.titleKey, 'title.replace')
  assert.equal(replaced.icon, 'replace')
  assert.equal(replaced.summary, 'TODO → DONE')
  assert.equal(replaced.card.kind, 'replace')
  assert.equal(replaced.card.replace.pattern, 'TODO')
  assert.equal(replaced.card.replace.replacement, 'DONE')
  assert.equal(replaced.card.replace.changed, 2)
  assert.equal(replaced.card.replace.matched, 3)
  assert.equal(replaced.card.replace.files[0].display, 'src/a.ts')
  assert.equal(replaced.card.replace.files[0].replacements, 3)

  const copied = row('ops_copy', { path: 'src/a.ts', to: 'src/b.ts' }, 'ops_copy: completed; changed=1\nsrc/b.ts: status=completed; changed=1; bytes=12')
  assert.equal(copied.titleKey, 'title.copy')
  assert.equal(copied.icon, 'copy')
  assert.equal(copied.summary, 'src/a.ts → src/b.ts')
  assert.equal(copied.card.kind, 'fileop')
  assert.equal(copied.card.fileop.op, 'copy')
  assert.equal(copied.card.fileop.status, 'completed')
  assert.equal(copied.card.fileop.fromDisplay, 'src/a.ts')
  assert.equal(copied.card.fileop.toDisplay, 'src/b.ts')
  assert.equal(copied.card.fileop.changed, 1)
  assert.equal(copied.card.fileop.items[0].display, 'src/b.ts')
  assert.equal(copied.card.fileop.items[0].bytes, 12)

  const removed = row('ops_remove', { path: 'src/a.ts' }, 'ops_remove: completed; changed=1\nsrc/a.ts: status=completed; removed=true')
  assert.equal(removed.titleKey, 'title.remove')
  assert.equal(removed.icon, 'remove')
  assert.equal(removed.card.kind, 'fileop')
  assert.equal(removed.card.fileop.op, 'remove')
  assert.equal(removed.card.fileop.items[0].removed, true)

  const moved = row('ops_move', { path: 'src/a.ts', to: 'src/c.ts' }, 'ops_move: completed; changed=1\nsrc/c.ts: revision=rev2; bytesAfter=5\nsrc/a.ts: removed=true')
  assert.equal(moved.icon, 'move')
  assert.equal(moved.card.kind, 'fileop')
  assert.equal(moved.card.fileop.op, 'move')
  assert.equal(moved.card.fileop.items.length, 2)
  assert.equal(moved.card.fileop.items[0].bytes, 5)

  const stat = row('ops_stat', { path: 'D:/x/a.ts' }, {
    status: 'completed', data: { status: 'completed', exists: true, revision: 'rev1', bytes: 12, lineCount: 1, readonly: false, modifiedMs: 0, mode: '644' },
  }, { cwd: 'D:/x' })
  assert.equal(stat.icon, 'stat')
  assert.equal(stat.card.kind, 'stat')
  assert.equal(stat.card.stat.revision, 'rev1')
  assert.equal(stat.card.stat.bytes, 12)
  assert.equal(stat.card.stat.lineCount, 1)
  assert.equal(stat.card.stat.exists, true)
  assert.equal(stat.card.stat.readonly, false)
  assert.equal(stat.card.stat.mode, '644')
  assert.equal(stat.summary, 'a.ts')

  const diffText = '=== DIFF: D:/x/a.ts ===\n[Notice: before: revision=old; lineCount=2 .]\n? 1 | same\n- 2 | old\n+ 2 | new\n[Notice: after: revision=new; lineCount=2 .]\n[Notice: 3 items displayed; complete=true; TruncatedBy: none .]'
  const diff = row('ops_diff', { path: 'D:/x/a.ts', content: 'same\nnew' }, diffText, { cwd: 'D:/x' })
  assert.equal(diff.titleKey, 'title.diff')
  assert.equal(diff.icon, 'compare')
  assert.equal(diff.card.kind, 'compare')
  assert.equal(diff.card.compare.added, 1)
  assert.equal(diff.card.compare.removed, 1)
  assert.equal(diff.card.compare.unchanged, 1)
  assert.equal(diff.card.compare.beforeLines, 2)
  assert.equal(diff.card.compare.afterLines, 2)
  assert.equal(diff.card.compare.diffs[0].oldText, 'same\nold')
  assert.equal(diff.card.compare.diffs[0].newText, 'same\nnew')
})

await test('document readers render purpose-specific grid, paragraph and page models', () => {
  const tableText = [
    '=== DOCUMENT: "D:/x/data.csv" ===',
    '[Observation: status=completed; format=csv; encoding=utf-8; header=true .]',
    'Columns: ["name","age"]',
    'Row 1 (LF lines 2-2) | ["alice","30"]',
    '[Notice: displayedRecords=1. .]',
  ].join('\n')
  const table = row('ops_read_table', { path: 'D:/x/data.csv' }, tableText, { cwd: 'D:/x' })
  assert.equal(table.titleKey, 'title.readTable')
  assert.equal(table.icon, 'table')
  assert.equal(table.card.kind, 'table')
  assert.deepEqual(table.card.table.columns, ['name', 'age'])
  assert.deepEqual(table.card.table.rows, [{ number: 1, cells: ['alice', '30'] }])

  const docx = row('ops_read_docx', { path: 'D:/x/a.docx' }, {
    status: 'completed', data: { status: 'completed', path: 'D:/x/a.docx', items: [{ block: 1, text: 'hello' }, { block: 2, text: 'world', table: 1, row: 2, cell: 3 }], total: 2, complete: true },
  }, { cwd: 'D:/x' })
  assert.equal(docx.icon, 'docx')
  assert.equal(docx.card.kind, 'docx')
  assert.equal(docx.card.docx.paragraphs[0].text, 'hello')
  assert.equal(docx.card.docx.paragraphs[1].table, 1)

  const pdf = row('ops_read_pdf', { path: 'D:/x/a.pdf' }, {
    status: 'completed', data: { status: 'completed', path: 'D:/x/a.pdf', items: [{ page: 2, text: 'line one\nline two', runs: ['line one', 'line two'] }], pagesObserved: 5, complete: true },
  }, { cwd: 'D:/x' })
  assert.equal(pdf.icon, 'pdf')
  assert.equal(pdf.card.kind, 'pdf')
  assert.deepEqual(pdf.card.pdf.pages, [{ page: 2, text: 'line one\nline two', runs: 2 }])
  assert.equal(pdf.card.pdf.totalPages, 5)
})

await test('result references, batch, discovery, SDK loader, tool info and status have purpose-built cards', () => {
  const page = row('ops_result', { action: 'page', id: 'ref://s/ops_grep/1' }, [
    '=== RESULT: "ref://s/ops_grep/1" ===',
    '[Notice: root="D:/x"; sourceTotal=2; filteredTotal=2; contentHash="abc" .]',
    '[Notice: producer="ops_grep"; createdAt=1; ttlMs=0; totalBytes=20 .]',
    '{"path":"a.ts","line":1}',
    '{"path":"b.ts","line":2}',
    '[Notice: displayedRows=2; displayComplete=true; pageComplete=true; omitted=0; nextOffset=2 .]',
  ].join('\n'))
  assert.equal(page.titleKey, 'title.result')
  assert.equal(page.icon, 'result')
  assert.equal(page.card.kind, 'result')
  assert.equal(page.card.result.id, 'ref://s/ops_grep/1')
  assert.equal(page.card.result.items.length, 2)
  assert.equal(page.card.result.pairs.find(pair => pair.label === 'sourceTotal').value, '2')

  const batch = row('ops_batch', { action: 'run', operations: [{ op: 'copy', path: 'a', to: 'b' }, { op: 'remove', path: 'c' }] }, {
    status: 'completed', data: { status: 'completed', id: 'batch-1', root: 'D:/x', done: 2, total: 2, failed: 0, unknown: 0, complete: true, detailsRef: 'ref://s/batch/1' },
  }, { cwd: 'D:/x' })
  assert.equal(batch.titleKey, 'title.batch')
  assert.equal(batch.icon, 'batch')
  assert.equal(batch.summary, 'run · 2 items')
  assert.equal(batch.card.kind, 'batch')
  assert.equal(batch.card.batch.done, 2)
  assert.equal(batch.card.batch.total, 2)
  assert.equal(batch.card.batch.percent, 100)
  assert.equal(batch.card.batch.detailsRef, 'ref://s/batch/1')
  assert.deepEqual(batch.card.batch.operations[0], { op: 'copy', fromDisplay: 'a', toDisplay: 'b' })
  assert.equal(batch.card.batch.operations[1].op, 'remove')

  const discovered = row('ops_discover_tool', { query: 'pdf' }, {
    status: 'completed', data: { status: 'completed', matches: [{ id: 'file/read_pdf', name: 'read_pdf', description: 'Read PDF pages', executor: 'native' }] },
  })
  assert.equal(discovered.icon, 'discover')
  assert.equal(discovered.card.kind, 'discovery')
  assert.equal(discovered.card.discovery.matches[0].name, 'read_pdf')
  assert.equal(discovered.card.discovery.matches[0].id, 'file/read_pdf')
  assert.equal(discovered.card.discovery.matches[0].executor, 'native')

  const info = row('ops_tool_info', { id: 'file/read_pdf' }, {
    status: 'completed', data: { status: 'completed', id: 'file/read_pdf', name: 'read_pdf', executor: 'native', description: 'Read PDF pages' },
  })
  assert.equal(info.icon, 'toolInfo')
  assert.equal(info.card.kind, 'toolInfo')
  assert.equal(info.card.toolInfo.description, 'Read PDF pages')
  assert.equal(info.card.toolInfo.name, 'read_pdf')

  const sdk = row('ops_load_sdk', { tools: ['read_pdf', 'stat'] }, { status: 'completed', data: { status: 'completed', tools: ['read_pdf', 'stat'], nextTurn: true } })
  assert.equal(sdk.titleKey, 'title.loadSdk')
  assert.equal(sdk.icon, 'loadSdk')
  assert.equal(sdk.card.kind, 'sdk')
  assert.deepEqual(sdk.card.sdk.tools, ['read_pdf', 'stat'])
  assert.equal(sdk.card.sdk.note, 'Applies on the next model step')

  const status = row('ops_status', {}, { state: 'ready', preset: 'standard', tools: ['ops_read'],
    issues: [], external: [{ name: 'acme_lookup', state: 'available' }] })
  assert.equal(status.titleKey, 'title.status')
  assert.equal(status.icon, 'status')
  assert.equal(status.summary, 'standard · ready')
  assert.equal(status.card.kind, 'status')
  assert.deepEqual(status.card.status.tools, ['ops_read'])
  assert.deepEqual(status.card.status.external, [{ name: 'acme_lookup', state: 'available' }])

  const nativeDiscovery = row('ops_discover_tools', { query: 'pdf' }, 'Selected ops_read_pdf. Newly selected tools become available on the next model step; no tool action was executed.')
  assert.equal(nativeDiscovery.card.kind, 'discovery')
  assert.match(nativeDiscovery.card.discovery.message, /Selected ops_read_pdf/)
  assert.equal(nativeDiscovery.icon, 'discover')
})

await test('failed results keep the official error tone and fall back to IN/OUT when no card fits', () => {
  const failed = row('ops_stat', { path: 'D:/x/a.ts' }, {
    status: 'rejected', error: { code: 'PATH_OUTSIDE_WORKSPACE', message: 'outside', effectState: 'none', retry: 'never' },
  }, { cwd: 'D:/x' })
  assert.equal(failed.state, 'error')
  assert.match(failed.errorSummary, /outside/)
  assert.equal(failed.card, null)
  assert.ok(failed.bodyRaw !== null && failed.output !== null)
})

report('tool-cards')
