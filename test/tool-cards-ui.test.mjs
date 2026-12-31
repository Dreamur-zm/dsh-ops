/** Render registered OPS toolviews in jsdom against React-only primitive stand-ins. */
import { register } from 'node:module'
import { JSDOM } from 'jsdom'
import { assert, test, report } from './lib/harness.mjs'

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'MouseEvent', 'navigator']) {
  Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true
register('./lib/primitives-loader.mjs', import.meta.url)

const { createElement: h, act, useState } = await import('react')
const { createRoot } = await import('react-dom/client')
const { OpsToolView, applyToolViews } = await import('../lib/ui/tool/index.js')
const { en } = await import('../lib/ui/tool/locales.js')
const { OPS_TOOLVIEW_KEYS } = await import('../lib/ui/tool/models/index.js')

const t = (key, params = {}) => String(en[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`))
const reader = value => ({
  has: key => Object.hasOwn(value, key), complete: key => Object.hasOwn(value, key),
  text: key => typeof value[key] === 'string' ? value[key] : undefined, value: key => value[key],
})
const resultBlock = (tool, args, output, meta) => ({
  kind: 'tool-result', name: tool, callId: 'call-1', args: reader(args), call: { name: tool, argsRaw: JSON.stringify(args) },
  content: [{ type: 'text', text: typeof output === 'string' ? output : JSON.stringify(output) }], isError: false,
  ...(meta === undefined ? {} : { meta }),
})
function useDisclosure() {
  const [expanded, setExpanded] = useState(false)
  return { expanded, toggle: () => setExpanded(value => !value) }
}
async function mount(props) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(h(OpsToolView, { t, cwd: 'D:/x', home: '/home/u', openFile: () => {}, useDisclosure, ...props })))
  return {
    container,
    text: () => container.textContent,
    toggle: async () => {
      const button = container.querySelector('[aria-expanded]')
      assert.ok(button, 'row exposes a disclosure control')
      await act(async () => button.click())
    },
    close: async () => { await act(async () => root.unmount()); container.remove() },
  }
}

await test('applyToolViews registers one keyed view per OPS tool under the tool card locale', () => {
  let injected = ''
  const registered = []
  const ctx = {
    slots: {
      inject: (name, callback) => { injected = name; for (const _ of callback()) { /* collect disposers */ } },
      register: (options, component) => { registered.push([options, component]); return () => {} },
    },
  }
  applyToolViews(ctx)
  assert.equal(injected, 'tool.call.toolview')
  assert.deepEqual(registered.map(([options]) => options.key), [...OPS_TOOLVIEW_KEYS])
  for (const [options, component] of registered) {
    assert.equal(options.name, 'tool.call.toolview')
    assert.equal(options.locale, 'dshOps')
    assert.equal(component, OpsToolView)
  }
})

await test('bash row renders title, description and expands into the terminal card', async () => {
  const view = await mount({
    toolName: 'ops_bash', block: resultBlock('ops_bash', { command: 'echo hi', description: 'Say hi' }, 'hi\n', { opsShell: { exitCode: 0 } }),
  })
  assert.match(view.text(), /Bash/)
  assert.match(view.text(), /Say hi/)
  assert.equal(view.container.querySelector('[data-terminal]'), null)
  await view.toggle()
  const terminal = view.container.querySelector('[data-terminal]')
  assert.ok(terminal, 'terminal card appears after expanding')
  assert.equal(terminal.dataset.running, undefined)
  assert.equal(view.container.querySelector('[data-command]').textContent, 'echo hi')
  assert.match(view.container.querySelector('[data-output]').textContent, /hi/)
  await view.close()
})

await test('failed bash row shows the exit code capsule and keeps the description', async () => {
  const view = await mount({
    toolName: 'ops_bash', block: resultBlock('ops_bash', { command: 'exit 3', description: 'Fail command' }, 'oops\n', { opsShell: { exitCode: 3 } }),
  })
  assert.equal(view.container.querySelector('[data-tag]').textContent, 'exit code 3')
  assert.match(view.text(), /Fail command/)
  await view.toggle()
  assert.ok(view.container.querySelector('[data-output]').textContent.includes('oops'))
  await view.close()
})

await test('read, search and diff rows expand into the official card primitives', async () => {
  const read = await mount({
    toolName: 'ops_inspect_local_file',
    block: resultBlock('ops_inspect_local_file', { path: 'D:/x/a.ts' }, '=== FILE: D:/x/a.ts (Lines 1-1 of 1) ===\n1 | const a = 1\n[Notice: 1 item displayed; complete=true; TruncatedBy: none .]'),
  })
  assert.match(read.text(), /a\.ts/)
  await read.toggle()
  assert.ok(read.container.querySelector('[data-read]').textContent.includes('1 | const a = 1'))
  await read.close()

  const search = await mount({
    toolName: 'ops_grep',
    block: resultBlock('ops_grep', { pattern: 'needle' }, 'D:/x/a.ts:2 | needle here\n[Notice: 1 item displayed; complete=true; TruncatedBy: none .]'),
  })
  assert.match(search.text(), /Grep/)
  assert.match(search.text(), /needle/)
  await search.toggle()
  assert.equal(search.container.querySelector('[data-search]').dataset.search, 'matches')
  assert.match(search.container.querySelector('[data-search]').textContent, /a\.ts: 2:needle here/)
  await search.close()

  const write = await mount({
    toolName: 'ops_write_file',
    block: resultBlock('ops_write_file', { path: 'D:/x/a.txt', content: 'hello', expectedRevision: 'absent' }, 'ops_write_file: completed; changed=1'),
  })
  assert.match(write.text(), /Write/)
  assert.match(write.text(), /a\.txt/)
  assert.match(write.text(), /1KB/)
  await write.toggle()
  assert.equal(write.container.querySelector('[data-diff]').dataset.path, 'D:/x/a.txt')
  await write.close()
})

await test('stat, batch and tool info rows expand into purpose-built content cards', async () => {
  const stat = await mount({
    toolName: 'ops_stat',
    block: resultBlock('ops_stat', { path: 'D:/x/a.ts' }, { status: 'completed', data: { status: 'completed', exists: true, revision: 'rev1', bytes: 12, lineCount: 3, readonly: false, mode: '644' } }),
  })
  assert.match(stat.text(), /ops-Stat/)
  await stat.toggle()
  const card = stat.container.querySelector('.ops-stat-card')
  assert.ok(card, 'stat dashboard card exists')
  assert.match(card.textContent, /revision/)
  assert.match(card.textContent, /rev1/)
  assert.equal(card.querySelectorAll('.ops-stat-tile').length, 4)
  assert.match(card.textContent, /read-only|writable/i)
  assert.ok(stat.container.querySelector('svg'), 'custom icon is rendered')
  await stat.close()

  const batch = await mount({
    toolName: 'ops_batch',
    block: resultBlock('ops_batch', { action: 'run', operations: [{ op: 'copy', path: 'a', to: 'b' }] }, {
      status: 'completed', data: { status: 'completed', done: 1, total: 1, failed: 0, unknown: 0 },
    }),
  })
  await batch.toggle()
  const batchCard = batch.container.querySelector('.ops-batch-card')
  assert.ok(batchCard, 'batch card exists')
  assert.ok(batchCard.querySelector('.ops-batch-bar'), 'progress bar exists')
  assert.equal(batchCard.querySelectorAll('.ops-batch-op').length, 1)
  assert.match(batchCard.querySelector('.ops-batch-op').textContent, /copy/)
  assert.match(batchCard.querySelector('.ops-batch-op').textContent, /→/)
  assert.equal(batchCard.querySelector('.ops-batch-op').textContent.includes('b'), true)
  await batch.close()

  const info = await mount({
    toolName: 'ops_tool_info',
    block: resultBlock('ops_tool_info', { id: 'file/read_pdf' }, {
      status: 'completed', data: { status: 'completed', id: 'file/read_pdf', name: 'read_pdf', executor: 'native', description: 'Read PDF pages' },
    }),
  })
  await info.toggle()
  const infoCard = info.container.querySelector('.ops-toolinfo-card')
  assert.ok(infoCard, 'tool info card exists')
  assert.match(infoCard.querySelector('.ops-toolinfo-desc').textContent, /Read PDF pages/)
  assert.match(infoCard.textContent, /file\/read_pdf/)
  await info.close()
})

await test('table, document, PDF and comparison rows render their own content views', async () => {
  const table = await mount({
    toolName: 'ops_read_table',
    block: resultBlock('ops_read_table', { path: 'D:/x/data.csv' }, [
      '=== DOCUMENT: "D:/x/data.csv" ===',
      'Columns: ["name","age"]',
      'Row 1 (LF lines 2-2) | ["alice","30"]',
      'Row 2 (LF lines 3-3) | ["bob","25"]',
    ].join('\n')),
  })
  await table.toggle()
  const tableEl = table.container.querySelector('.ops-table')
  assert.ok(tableEl, 'real table grid is rendered')
  assert.equal(tableEl.querySelectorAll('thead th').length, 3)
  assert.equal(tableEl.querySelectorAll('tbody tr').length, 2)
  assert.match(tableEl.textContent, /alice/)
  assert.match(tableEl.textContent, /30/)
  await table.close()

  const docx = await mount({
    toolName: 'ops_read_docx',
    block: resultBlock('ops_read_docx', { path: 'D:/x/a.docx' }, {
      status: 'completed', data: { status: 'completed', path: 'D:/x/a.docx', items: [{ block: 1, text: 'Hello OPS DOCX card' }, { block: 2, text: 'Second paragraph' }], total: 2 },
    }),
  })
  await docx.toggle()
  const docxCard = docx.container.querySelector('.ops-docx-card')
  assert.ok(docxCard, 'DOCX paragraph card exists')
  assert.equal(docxCard.querySelectorAll('.ops-docx-para').length, 2)
  assert.match(docxCard.textContent, /Hello OPS DOCX card/)
  await docx.close()

  const pdf = await mount({
    toolName: 'ops_read_pdf',
    block: resultBlock('ops_read_pdf', { path: 'D:/x/a.pdf' }, {
      status: 'completed', data: { status: 'completed', path: 'D:/x/a.pdf', items: [{ page: 1, text: 'Hello OPS PDF card', runs: ['Hello OPS PDF card'] }], pagesObserved: 1 },
    }),
  })
  await pdf.toggle()
  const pdfCard = pdf.container.querySelector('.ops-pdf-card')
  assert.ok(pdfCard, 'PDF page card exists')
  assert.equal(pdfCard.querySelectorAll('.ops-pdf-page').length, 1)
  assert.match(pdfCard.textContent, /Page 1/)
  assert.match(pdfCard.textContent, /Hello OPS PDF card/)
  await pdf.close()

  const diff = await mount({
    toolName: 'ops_diff',
    block: resultBlock('ops_diff', { path: 'D:/x/a.ts', content: 'same\nnew' }, '=== DIFF: D:/x/a.ts ===\n? 1 | same\n- 2 | old\n+ 2 | new\n[Notice: 3 items displayed; complete=true .]'),
  })
  await diff.toggle()
  const compare = diff.container.querySelector('.ops-compare-card')
  assert.ok(compare, 'comparison card exists')
  assert.match(compare.querySelector('.ops-card-head').textContent, /Current → Proposed/)
  assert.match(compare.querySelector('.ops-card-foot').textContent, /Read-only comparison/)
  assert.ok(compare.querySelector('[data-diff]'), 'diff body is embedded in the comparison view')
  await diff.close()
})

await test('failed rows keep the error summary and offer the IN/OUT fallback', async () => {
  const view = await mount({
    toolName: 'ops_stat',
    block: resultBlock('ops_stat', { path: 'D:/x/a.ts' }, {
      status: 'rejected', error: { code: 'PATH_OUTSIDE_WORKSPACE', message: 'outside workspace', effectState: 'none', retry: 'never' },
    }),
  })
  assert.match(view.text(), /outside workspace/)
  await view.toggle()
  const card = view.container.querySelector('.ops-tool-io-card')
  assert.ok(card, 'IN/OUT fallback card appears')
  assert.match(card.textContent, /IN/)
  assert.match(card.textContent, /OUT/)
  assert.match(card.textContent, /PATH_OUTSIDE_WORKSPACE/)
  await view.close()
})

await test('details receipt rows open their file through the host openFile callback', async () => {
  const opened = []
  const view = await mount({
    toolName: 'ops_replace',
    block: resultBlock('ops_replace', { pattern: 'TODO', replacement: 'DONE' }, 'ops_replace: completed; changed=1\nsrc/a.ts: status=completed; replacements=2; revisionBefore=old'),
    openFile: path => { opened.push(path) },
  })
  await view.toggle()
  const replace = view.container.querySelector('.ops-replace-card')
  assert.ok(replace, 'replace card exists')
  assert.match(replace.textContent, /TODO/)
  assert.match(replace.textContent, /DONE/)
  const link = replace.querySelector('button.ops-card-path')
  assert.ok(link, 'receipt path renders as a button')
  await act(async () => link.click())
  assert.deepEqual(opened, ['src/a.ts'])
  await view.close()
})

await test('truncated search rows render the recovery locator under the search card', async () => {
  const view = await mount({
    toolName: 'ops_grep',
    block: resultBlock('ops_grep', { pattern: 's' }, [
      '[Notice: scanComplete=true; pageComplete=false; scannedFiles=1; matchedObserved=1; matchedTotal=9 .]',
      'D:/x/a.ts:1 | first',
      'Next: call ops_grep with continuation="cursor-1"',
      '[Notice: 1 item displayed; complete=false; TruncatedBy: row-limit; nextOffset=1 .]',
    ].join('\n')),
  })
  await view.toggle()
  const recovery = view.container.querySelector('.ops-tool-search-recovery')
  assert.ok(recovery, 'recovery locator is rendered')
  assert.match(recovery.textContent, /continuation="cursor-1"/)
  await view.close()
})

report('tool-cards-ui')
