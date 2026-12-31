/** Row and card models for file mutations, copy/move/remove, stat and diff preview. */
import type { DetailPair, DetailRow, DetailsModel, DiffHunkModel, RowModel, ToolBlock, ToolViewProps, Translate } from '../types.js'
import {
  argText, argsOf, compactJson, displayPath, factNum, firstLine, isResult, kilobytes, linesOf, num, parseFacts, parseJson, rawArgsOf,
  record, resultView, rowState, stringChars, stripPreamble, summarizeList, text,
} from './shared.js'

type MutationTool = 'write_file' | 'edit_file'
type FileOpTool = 'copy' | 'move' | 'remove'

interface ReceiptItem {
  path: string
  facts: Record<string, string>
  factsRaw: string
}

interface Receipts {
  tool: string
  status: string
  facts: Record<string, string>
  items: ReceiptItem[]
  notice: Record<string, string>
}

const SUMMARY_RE = /^([a-z_]+): ([a-z-]+)(?:; (.*))?$/
const ITEM_RE = /^(.+?): ([a-z][A-Za-z0-9]*=.*)$/

function parseNativeReceipts(raw: string): Receipts | null {
  const lines = stripPreamble(linesOf(raw)).filter(line => line !== '')
  const receipts: Receipts = { tool: '', status: '', facts: {}, items: [], notice: {} }
  let seenSummary = false
  for (const line of lines) {
    if (line.startsWith('[Notice: ')) {
      Object.assign(receipts.notice, parseFacts(line.replace(/^\[Notice: /, '').replace(/\.\]$/, '').replace(/\]$/, '')))
      continue
    }
    if (line.startsWith('Next: ') || line.startsWith('[Observation: ') || line.startsWith('[Coverage: ')) continue
    if (!seenSummary) {
      const summary = SUMMARY_RE.exec(line)
      if (summary !== null) {
        receipts.tool = summary[1]!
        receipts.status = summary[2]!
        receipts.facts = parseFacts(summary[3] ?? '')
        seenSummary = true
        continue
      }
    }
    const item = ITEM_RE.exec(line)
    if (item !== null) {
      receipts.items.push({ path: item[1]!, facts: parseFacts(item[2]!), factsRaw: item[2]! })
    }
  }
  return seenSummary || receipts.items.length > 0 ? receipts : null
}

function wellFormedFact (value: unknown): string {
  return typeof value === 'string' ? value : compactJson(value)
}

const PAIR_KEYS = ['status', 'changed', 'matched', 'skipped', 'failed', 'dryRun', 'revision', 'revisionBefore', 'revisionAfter', 'bytes', 'lineCount', 'removed', 'replacements'] as const

function receiptsFromJson(tool: string, data: Record<string, unknown>): Receipts {
  const facts: Record<string, string> = {}
  for (const key of PAIR_KEYS) if (data[key] !== undefined) facts[key] = wellFormedFact(data[key])
  const items: ReceiptItem[] = []
  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      if (!record(item)) continue
      const factsMap: Record<string, string> = {}
      for (const [key, value] of Object.entries(item)) if (key !== 'path') factsMap[key] = wellFormedFact(value)
      items.push({ path: text(item.path) ?? '', facts: factsMap, factsRaw: Object.entries(factsMap).map(([key, value]) => `${key}=${value}`).join('; ') })
    }
  }
  return { tool, status: text(data.status) ?? (data.dryRun === true ? 'preview' : ''), facts, items, notice: {} }
}

function receiptsOf(block: ToolBlock, tool: string): Receipts | null {
  const view = resultView(block)
  if (view.data !== null && (view.data.items !== undefined || view.data.changed !== undefined || view.data.status !== undefined)) {
    return receiptsFromJson(tool, view.data)
  }
  return view.text === null ? null : parseNativeReceipts(view.text)
}

function receiptPairs(receipts: Receipts, t: Translate, muted = false): DetailPair[] {
  const pairs: DetailPair[] = []
  const status = receipts.facts.status ?? receipts.notice.status
  if (receipts.status !== '') pairs.push({ label: t('details.status'), value: receipts.status, mono: true, error: receipts.status === 'error' || receipts.status === 'rejected' })
  for (const key of PAIR_KEYS) {
    if (key === 'status') continue
    const value = receipts.facts[key]
    if (value === undefined || value === '') continue
    pairs.push({ label: key, value, mono: true })
  }
  if (status !== undefined && receipts.status === '') pairs.push({ label: t('details.status'), value: status, mono: true })
  if (muted && pairs.length === 0) return []
  return pairs
}

function receiptRows(receipts: Receipts, cwd?: string, home?: string): DetailRow[] {
  return receipts.items.map(item => ({
    text: item.path !== '' ? displayPath(item.path, cwd, home) : '(path unavailable)',
    meta: item.factsRaw,
    mono: true,
    openPath: item.path !== '' ? item.path : undefined,
    tone: item.facts.status === 'error' || item.facts.status === 'rejected' ? 'error' : item.facts.status === 'completed' ? 'ok' : undefined,
  }))
}

function receiptsDetails(receipts: Receipts, t: Translate, props: Pick<ToolViewProps, 'cwd' | 'home'>, opts: { error?: boolean; note?: string | undefined } = {}): DetailsModel {
  const failed = factNum(receipts.facts.failed) ?? factNum(receipts.notice.failed) ?? 0
  return {
    caption: receipts.status !== '' && receipts.status !== 'completed' ? receipts.status : undefined,
    pairs: receiptPairs(receipts, t),
    rows: receiptRows(receipts, props.cwd, props.home),
    note: opts.note,
    error: opts.error === true || failed > 0 || receipts.status === 'error' || receipts.status === 'rejected',
  }
}

/** Intended diffs derived from the call arguments; OPS mutations settle without applied-diff metadata. */
function intendedDiffs(tool: MutationTool, args: Record<string, unknown> | null, partialPath: string | undefined): DiffHunkModel[] | null {
  if (args === null) return null
  const path = text(args.path) ?? partialPath ?? ''
  if (tool === 'write_file') {
    const content = text(args.content)
    return content === undefined ? null : [{ path, oldText: null, newText: content }]
  }
  if (!Array.isArray(args.edits)) return null
  const diffs: DiffHunkModel[] = []
  for (const edit of args.edits) {
    if (!record(edit)) return null
    const oldText = text(edit.oldText)
    const newText = text(edit.newText)
    if (oldText === undefined || newText === undefined) return null
    diffs.push({ path, oldText: oldText === '' ? null : oldText, newText })
  }
  return diffs.length > 0 ? diffs : null
}

function mutationSize(tool: MutationTool, block: ToolBlock, args: Record<string, unknown> | null): string | null {
  if (tool === 'write_file') {
    const content = args !== null ? text(args.content) : undefined
    const chars = content !== undefined ? content.length : block.args.stringLength?.('content')
    return chars === undefined ? null : kilobytes(chars)
  }
  if (args !== null && Array.isArray(args.edits)) {
    let total = 0
    for (const edit of args.edits) if (record(edit)) total += stringChars(edit.oldText) + stringChars(edit.newText)
    return kilobytes(total)
  }
  return null
}

export function mutationRow(block: ToolBlock, tool: MutationTool, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  const rawPath = argText(block, 'path')
  const summary = rawPath !== undefined ? firstLine(displayPath(rawPath, props.cwd, props.home)) : (view.text !== null ? firstLine(view.text) : '')
  const output = view.text !== null && view.text !== '' ? view.text : null
  const dryRun = args?.dryRun === true
  const size = mutationSize(tool, block, args)
  const suffix = state !== 'error' && state !== 'stopped' ? (dryRun ? props.t('tool.preview') : size) : null
  let card: RowModel['card'] = null
  if (state === 'ok' || state === 'running') {
    const diffs = intendedDiffs(tool, args, rawPath)
    if (diffs !== null) card = { kind: 'diff', diffs }
  }
  // Successful write/edit results still carry receipts (revision/bytes); attach them as a caption note?
  let note: string | undefined
  if (state === 'ok' && view.data !== null) {
    const parts: string[] = []
    if (text(view.data.revision) !== undefined) parts.push(`revision=${text(view.data.revision)}`)
    if (num(view.data.bytes) !== undefined) parts.push(`bytes=${num(view.data.bytes)}`)
    if (num(view.data.lineCount) !== undefined) parts.push(`lineCount=${num(view.data.lineCount)}`)
    if (parts.length > 0) note = parts.join('; ')
  }
  return {
    variant: tool === 'write_file' ? 'write' : 'edit',
    icon: tool === 'write_file' ? 'write' : 'edit',
    titleKey: tool === 'write_file' ? 'title.write' : 'title.edit',
    summary,
    summarySuffix: suffix,
    filePath: rawPath,
    filePathLine: undefined,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
    description: note,
  }
}

export function replaceRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  const pattern = argText(block, 'pattern') ?? ''
  const replacement = argText(block, 'replacement') ?? ''
  const summary = `${firstLine(pattern)} → ${firstLine(replacement)}`
  const output = view.text !== null && view.text !== '' ? view.text : null
  const dryRun = args?.dryRun === true
  let card: RowModel['card'] = null
  let suffix: string | null = null
  if (state === 'ok') {
    const receipts = receiptsOf(block, 'ops_replace')
    if (receipts !== null) {
      const changed = factNum(receipts.facts.changed) ?? factNum(receipts.facts.matched) ?? factNum(receipts.notice.changed) ?? factNum(receipts.notice.matched)
      const matched = factNum(receipts.facts.matched) ?? factNum(receipts.notice.matched)
      const failed = factNum(receipts.facts.failed) ?? factNum(receipts.notice.failed)
      if (changed !== undefined && changed > 0) suffix = props.t('replace.changed', { count: changed })
      const files = receipts.items.map(item => ({
        path: item.path,
        display: displayPath(item.path, props.cwd, props.home),
        openPath: item.path !== '' ? item.path : undefined,
        replacements: factNum(item.facts.replacements) ?? factNum(item.facts.changed),
        status: item.facts.status,
      }))
      const status = receipts.status !== '' ? receipts.status : dryRun ? 'preview' : 'completed'
      card = { kind: 'replace', replace: {
        pattern, replacement, status, dryRun, changed, matched, failed, files,
        error: failed !== undefined && failed > 0 || status === 'error' || status === 'rejected',
      } }
    }
  }
  return {
    variant: 'edit',
    icon: 'replace',
    titleKey: 'title.replace',
    summary,
    summarySuffix: suffix,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
  }
}

export function fileOpRow(block: ToolBlock, tool: FileOpTool, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const from = argText(block, 'path') ?? ''
  const to = argText(block, 'to')
  const displayFrom = from !== '' ? firstLine(displayPath(from, props.cwd, props.home)) : ''
  const displayTo = to !== undefined ? firstLine(displayPath(to, props.cwd, props.home)) : undefined
  const summary = tool === 'remove' ? displayFrom : `${displayFrom} → ${displayTo ?? ''}`
  const output = view.text !== null && view.text !== '' ? view.text : null
  let card: RowModel['card'] = null
  if (state === 'ok') {
    const receipts = receiptsOf(block, `ops_${tool}`)
    if (receipts !== null) {
      const changed = factNum(receipts.facts.changed) ?? factNum(receipts.notice.changed)
      const failed = factNum(receipts.facts.failed) ?? factNum(receipts.notice.failed) ?? 0
      const items = receipts.items.map(item => ({
        path: item.path,
        display: item.path !== '' ? displayPath(item.path, props.cwd, props.home) : '(path unavailable)',
        openPath: item.path !== '' ? item.path : undefined,
        removed: item.facts.removed === 'true',
        bytes: factNum(item.facts.bytesAfter) ?? factNum(item.facts.bytes),
        status: item.facts.status ?? (item.facts.removed === 'true' ? 'removed' : undefined),
      }))
      const totalBytes = (factNum(receipts.facts.bytes) ?? items.reduce((sum, item) => sum + (item.bytes ?? 0), 0)) || undefined
      const status = receipts.status !== '' ? receipts.status : 'completed'
      card = { kind: 'fileop', fileop: {
        op: tool, from, fromDisplay: displayFrom, to, toDisplay: displayTo, status: failed > 0 ? 'error' : status,
        changed, bytes: totalBytes, items,
        error: failed > 0 || status === 'error' || status === 'rejected',
      } }
    }
  }
  return {
    variant: 'edit',
    icon: tool === 'copy' ? 'copy' : tool === 'remove' ? 'remove' : 'move',
    titleKey: tool === 'copy' ? 'title.copy' : tool === 'move' ? 'title.move' : 'title.remove',
    summary,
    summarySuffix: null,
    filePath: tool === 'copy' || tool === 'move' ? undefined : from,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
  }
}

function statModel(data: Record<string, unknown>, display: string | undefined): import('../types.js').StatModel {
  const known = new Set(['exists', 'revision', 'bytes', 'lineCount', 'readonly', 'modifiedMs', 'mode', 'path', 'status'])
  const extra: { label: string; value: string }[] = []
  for (const [key, value] of Object.entries(data)) {
    if (known.has(key) || value === undefined || value === null) continue
    extra.push({ label: key, value: wellFormedFact(value) })
  }
  return {
    displayPath: display,
    exists: data.exists === true,
    revision: text(data.revision),
    bytes: num(data.bytes),
    lineCount: typeof data.lineCount === 'number' ? data.lineCount : data.lineCount === null ? null : undefined,
    readonly: typeof data.readonly === 'boolean' ? data.readonly : undefined,
    modifiedMs: num(data.modifiedMs),
    mode: text(data.mode),
    extra,
  }
}

export function statRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const rawPath = argText(block, 'path')
  const output = view.text !== null && view.text !== '' ? view.text : null
  let data: Record<string, unknown> | null = view.data
  let summaryPath = rawPath
  if (state === 'ok' && data === null && view.text !== null) {
    for (const line of stripPreamble(linesOf(view.text))) {
      const match = /^(.+?): (exists=.*)$/.exec(line)
      if (match !== null) {
        summaryPath = summaryPath ?? match[1]!
        const facts = parseFacts(match[2]!)
        data = {}
        for (const [key, value] of Object.entries(facts)) {
          if (value === 'true') data[key] = true
          else if (value === 'false') data[key] = false
          else if (value === 'null') data[key] = null
          else if (/^-?\d+(?:\.\d+)?$/.test(value)) data[key] = Number(value)
          else data[key] = value
        }
        break
      }
    }
  }
  const summary = summaryPath !== undefined ? firstLine(displayPath(summaryPath, props.cwd, props.home)) : (view.text !== null ? firstLine(view.text) : '')
  const display = summaryPath !== undefined ? firstLine(displayPath(summaryPath, props.cwd, props.home)) : undefined
  const card: RowModel['card'] = data === null ? null : { kind: 'stat', stat: statModel(data, display) }
  return {
    variant: 'read',
    icon: 'stat',
    titleKey: 'title.stat',
    summary,
    summarySuffix: null,
    filePath: rawPath,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
  }
}

interface DiffItem { kind: string; text: string; line?: number }

function diffItems(block: ToolBlock): { path: string | undefined; items: DiffItem[] } | null {
  const view = resultView(block)
  if (view.data !== null && Array.isArray(view.data.items)) {
    const items: DiffItem[] = []
    for (const item of view.data.items) {
      if (!record(item)) continue
      const kind = text(item.kind) ?? 'equal'
      const value = text(item.text)
      if (value === undefined) continue
      items.push({ kind, text: value, line: num(item.line) })
    }
    return { path: text(view.data.path) ?? text(argsOf(block)?.path), items }
  }
  if (view.text === null) return null
  let path: string | undefined
  const items: DiffItem[] = []
  for (const line of stripPreamble(linesOf(view.text))) {
    const header = /^=== DIFF: (.*) ===$/.exec(line)
    if (header) { path = header[1]; continue }
    const row = /^([-+?]) (\d+|\?) \| (.*)$/.exec(line)
    if (row === null) continue
    const kind = row[1] === '-' ? 'remove' : row[1] === '+' ? 'add' : 'equal'
    items.push({ kind, text: row[3]!, line: row[2] !== '?' ? Number(row[2]) : undefined })
  }
  return { path, items }
}

export function diffRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const rawPath = argText(block, 'path') ?? text(argsOf(block)?.path)
  const output = view.text !== null && view.text !== '' ? view.text : null
  const summary = rawPath !== undefined ? firstLine(displayPath(rawPath, props.cwd, props.home)) : (view.text !== null ? firstLine(view.text) : '')
  let card: RowModel['card'] = null
  if (state === 'ok') {
    const parsed = diffItems(block)
    if (parsed !== null && parsed.items.length > 0) {
      const oldLines = parsed.items.filter(item => item.kind !== 'add').map(item => item.text)
      const newLines = parsed.items.filter(item => item.kind !== 'remove').map(item => item.text)
      const oldText = oldLines.join('\n')
      const newText = newLines.join('\n')
      let beforeLines: number | undefined
      let afterLines: number | undefined
      let beforeRevision: string | undefined
      let afterRevision: string | undefined
      if (view.data !== null) {
        const before = record(view.data.before) ? view.data.before : null
        const after = record(view.data.after) ? view.data.after : null
        beforeLines = before !== null ? num(before.lineCount) : undefined
        afterLines = after !== null ? num(after.lineCount) : undefined
        beforeRevision = before !== null ? text(before.revision) : undefined
        afterRevision = after !== null ? text(after.revision) : undefined
      } else if (view.text !== null) {
        for (const line of linesOf(view.text)) {
          const before = /^\[Notice: before: (.*?)\.?\]$/.exec(line)
          const after = /^\[Notice: after: (.*?)\.?\]$/.exec(line)
          if (before !== null) {
            const facts = parseFacts(before[1]!)
            beforeLines = factNum(facts.lineCount)
            beforeRevision = facts.revision
          } else if (after !== null) {
            const facts = parseFacts(after[1]!)
            afterLines = factNum(facts.lineCount)
            afterRevision = facts.revision
          }
        }
      }
      card = { kind: 'compare', compare: {
        path: rawPath ?? parsed.path ?? '',
        diffs: [{ path: rawPath ?? parsed.path ?? '', oldText: oldText === '' ? null : oldText, newText }],
        added: parsed.items.filter(item => item.kind === 'add').length,
        removed: parsed.items.filter(item => item.kind === 'remove').length,
        unchanged: parsed.items.filter(item => item.kind !== 'add' && item.kind !== 'remove').length,
        beforeLines, afterLines, beforeRevision, afterRevision,
      } }
    }
  }
  return {
    variant: 'edit',
    icon: 'compare',
    titleKey: 'title.diff',
    summary,
    summarySuffix: null,
    filePath: rawPath,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
  }
}

export { summarizeList, parseJson, isResult }
