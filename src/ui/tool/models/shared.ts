/** Shared parsers for OPS tool arguments, Native text output and PTC JSON outcomes. */
import type { ResultToolBlock, RowState, RunningToolBlock, ToolBlock } from '../types.js'

export type Row = Record<string, unknown>
export const record = (value: unknown): value is Row => value !== null && typeof value === 'object' && !Array.isArray(value)
export const text = (value: unknown): string | undefined => typeof value === 'string' ? value : undefined
export const num = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) ? value : undefined
export const bool = (value: unknown): boolean | undefined => typeof value === 'boolean' ? value : undefined
export const factNum = (value: string | undefined): number | undefined => value !== undefined && /^-?\d+$/.test(value) ? Number(value) : undefined
export const firstLine = (value: string): string => {
  const nl = value.indexOf('\n')
  return nl === -1 ? value : value.slice(0, nl)
}

export const isResult = (block: ToolBlock): block is ResultToolBlock => 'kind' in block && block.kind === 'tool-result'

/** Complete JSON arguments once the call has been dispatched; null while preparing or when unparsable. */
export function argsOf(block: ToolBlock): Row | null {
  const raw = isResult(block) ? block.call?.argsRaw : block.phase === 'start' ? block.argsRaw : undefined
  if (raw === undefined || raw === '') return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return record(parsed) ? parsed : null
  } catch { return null }
}

/** Complete raw argument text, formatted for the generic IN/OUT fallback. */
export function rawArgsOf(block: ToolBlock): string | null {
  const raw = isResult(block) ? block.call?.argsRaw : block.phase === 'start' ? block.argsRaw : undefined
  return raw === undefined || raw === '' ? null : raw
}

export function formatBody(raw: string | null): string | null {
  if (raw === null || raw === '') return null
  try { return JSON.stringify(JSON.parse(raw), null, 2) } catch { return raw }
}

/** Text read at any stage; a preparing view may return a partial string. */
export function argText(block: ToolBlock, key: string): string | undefined {
  const args = argsOf(block)
  const fromArgs = args === null ? undefined : text(args[key])
  if (fromArgs !== undefined) return fromArgs
  try { return block.args.text(key) } catch { return undefined }
}

export function argValue(block: ToolBlock, key: string): unknown {
  const args = argsOf(block)
  if (args !== null && key in args) return args[key]
  try { return block.args.value(key) } catch { return undefined }
}

/** Text content of a settled result, joined with newlines between text blocks. */
export function resultText(block: ResultToolBlock): string {
  const parts: string[] = []
  for (const content of block.content) {
    if (content.type === 'text' && typeof content.text === 'string') parts.push(content.text)
    else if (content.type !== 'text') parts.push(JSON.stringify(content))
  }
  if (parts.length === 0 && block.error !== undefined) parts.push(`${block.error.name ?? 'Error'}: ${block.error.code ?? ''}`)
  return parts.join('\n')
}

export function singleResultText(block: ResultToolBlock): string | undefined {
  if (block.content.length !== 1) return undefined
  const only = block.content[0]
  return only?.type === 'text' ? only.text : undefined
}

export interface ResultView {
  /** Raw flattened result text (native output or JSON envelope text). */
  text: string | null
  /** Parsed PTC/JSON envelope, when the whole text is one JSON object. */
  json: Row | null
  /** Canonical operation payload: `json.data` or a raw JSON value without a status wrapper. */
  data: Row | null
  /** Persisted `meta.opsOutcome` facts for Native calls. */
  outcome: Row | null
  status: string | undefined
  failed: boolean
  stopped: boolean
  errorCode: string | undefined
  errorMessage: string | undefined
}

const ERROR_STATUSES = new Set(['error', 'rejected', 'conflict', 'unknown', 'failed'])

/** Interpret one settled OPS result across the Native text and PTC JSON projections. */
export function resultView(block: ToolBlock): ResultView {
  const settled = isResult(block) ? block : null
  const raw = settled !== null ? resultText(settled) : null
  const meta = settled !== null && record(settled.meta) ? settled.meta : null
  const outcome = meta !== null && record(meta.opsOutcome) ? meta.opsOutcome : null
  let json: Row | null = null
  if (raw !== null && raw.trimStart().startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (record(parsed)) json = parsed
    } catch { json = null }
  }
  const data: Row | null = json === null ? null : record(json.data) ? json.data : (typeof json.status === 'string' ? null : json)
  let status: string | undefined = json === null ? undefined : text(json.status) ?? text((data ?? {}).status)
  if (status === undefined && outcome !== null) status = text(outcome.status)
  const jsonError = json !== null && record(json.error) ? json.error : null
  const outcomeError = outcome !== null && record(outcome.error) ? outcome.error : null
  const stopped = settled !== null && (settled.error?.code === 'interrupted' || (meta !== null && meta.stopped === true))
  let failed = settled !== null && (settled.isError || jsonError !== null || outcomeError !== null
    || (status !== undefined && ERROR_STATUSES.has(status)))
  if (!failed && raw !== null) {
    const line = firstLine(raw)
    if (/^(?:error|rejected|conflict|unknown|failed): [A-Z][A-Z0-9_]+/.test(line)) failed = true
  }
  // A partial observation with failed items (for example read_files with one missing path) is
  // not a clean success: surface the error tone while retaining the readable receipts.
  const failedCount = outcome !== null ? num(outcome.failed) : undefined
  const dataFailed = data !== null ? num(data.failed) : undefined
  if (!failed && ((failedCount !== undefined && failedCount > 0) || (dataFailed !== undefined && dataFailed > 0))) failed = true
  const errorCode = text(jsonError?.code) ?? text(outcomeError?.code)
  const errorMessage = text(jsonError?.message) ?? text(settled?.error?.reason) ?? text(settled?.error?.code)
    ?? text(outcomeError?.message)
  return { text: raw, json, data, outcome, status, failed, stopped, errorCode, errorMessage }
}

export function rowState(block: ToolBlock, view: ResultView): RowState {
  if (!isResult(block)) return block.phase === 'preparing' ? 'preparing' : 'running'
  if (view.stopped) return 'stopped'
  return view.failed ? 'error' : 'ok'
}

/** State marker persisted on a result block, if any. */
export function outcomeOf(block: ToolBlock): Row | null {
  if (!isResult(block) || !record(block.meta)) return null
  return record(block.meta.opsOutcome) ? block.meta.opsOutcome : null
}

/** Normalize path separators for display comparisons. */
const slashes = (value: string): string => value.replace(/\\/g, '/')
const trimmed = (value: string): string => value.length > 1 ? value.replace(/\/+$/, '') : value

export function isAbsolutePath(value: string): boolean {
  return /^[A-Za-z]:[\\/]/.test(value) || value.startsWith('/') || value.startsWith('\\\\')
}

/** Shorten a path against the session cwd, then the POSIX home, the way official tool rows do. */
export function displayPath(raw: string, cwd?: string, home?: string): string {
  if (raw === '') return raw
  const normalized = trimmed(slashes(raw))
  if (cwd !== undefined && cwd !== '' && isAbsolutePath(raw)) {
    const base = trimmed(slashes(cwd))
    if (normalized.toLowerCase() === base.toLowerCase()) return '.'
    if (normalized.toLowerCase().startsWith(base.toLowerCase() + '/')) return normalized.slice(base.length + 1)
  }
  if (home !== undefined && home !== '' && home.startsWith('/')) {
    const base = trimmed(slashes(home))
    if (normalized === base) return '~'
    if (normalized.startsWith(base + '/')) return '~' + normalized.slice(base.length)
  }
  return raw
}

/** Parse `key=value; key=value` facts as emitted by Native renderers. */
export function parseFacts(input: string): Record<string, string> {
  const parts: string[] = []
  let current = ''
  let quote: string | null = null
  let escaped = false
  let depth = 0
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!
    if (quote !== null) {
      current += ch
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === quote) quote = null
      continue
    }
    if (ch === '"' || ch === "'") { quote = ch; current += ch; continue }
    if (ch === '[' || ch === '{') depth++
    else if ((ch === ']' || ch === '}') && depth > 0) depth--
    if (ch === ';' && depth === 0) {
      parts.push(current)
      current = ''
      continue
    }
    current += ch
  }
  if (current !== '') parts.push(current)
  const facts: Record<string, string> = {}
  for (const part of parts) {
    const item = part.trim()
    if (item === '') continue
    const eq = item.indexOf('=')
    if (eq <= 0) continue
    facts[item.slice(0, eq).trim()] = item.slice(eq + 1).trim()
  }
  return facts
}

/** Strip the non-card preamble lines every Native renderer may prepend. */
export function stripPreamble(lines: string[]): string[] {
  const output: string[] = []
  for (const line of lines) {
    if (line.startsWith('[cwd: ') || line.startsWith('[Stored reference: ') || line.startsWith('[Storage: ')
      || line.startsWith('[Source execution: ') || line.startsWith('[Base: ')) continue
    output.push(line)
  }
  return output
}

/** Split text into lines without a trailing empty line. */
export const linesOf = (value: string): string[] => value.split(/\r?\n/)

/** Parse a JSON-encoded value at the tail of a Native line; undefined when malformed. */
export function parseJson(value: string): unknown {
  try { return JSON.parse(value) } catch { return undefined }
}

/** Join a short list with a locale-neutral separator and elide the tail. */
export function summarizeList(items: readonly string[], max = 3): string {
  if (items.length <= max) return items.join(', ')
  return `${items.slice(0, max).join(', ')} … +${items.length - max}`
}

/** Size suffix official write/edit rows show: decoded UTF-16 length rounded up to KB. */
export function kilobytes(chars: number): string {
  return `${Math.ceil(chars / 1024)}KB`
}

export function stringChars(value: unknown): number {
  return typeof value === 'string' ? value.length : 0
}

/** JSON-stringify compactly for a card row. */
export function compactJson(value: unknown): string {
  try { return JSON.stringify(value) } catch { return String(value) }
}

/** Description of a running block's identity for stable callbacks. */
export type BlockKind = RunningToolBlock | ResultToolBlock
