/** Row and read-card models for `ops_inspect_local_file` and `ops_read_files`. */
import type { ReadSection, RowModel, ToolBlock, ToolViewProps } from '../types.js'
import {
  argText, argsOf, displayPath, firstLine, isResult, linesOf, num, parseJson, record, resultView, rowState, stripPreamble, text,
} from './shared.js'

const HEADER = /^=== FILE: (.*?)(?: \((Lines (\d+)-(\d+) of (\d+)|Hex)\))? ===$/
const LINE = /^(\d+)(?: )?\|(?: )?(.*)$/

interface ParsedRead {
  sections: ReadSection[]
  /** Raw (pre-display) paths parallel to sections, for opening files. */
  rawPaths: string[]
}

/** Parse the Native `=== FILE: … ===` read sections (inspect, compact ranges and readMany). */
function parseNativeRead(raw: string, cwd?: string, home?: string): ParsedRead {
  const sections: ReadSection[] = []
  const rawPaths: string[] = []
  let current: ReadSection | null = null
  let currentPath = ''
  let hex = false
  let errorMode = false
  for (const line of linesOf(raw)) {
    if (line.startsWith('[cwd: ') || line.startsWith('[Stored reference: ') || line.startsWith('[Storage: ')) continue
    const base = /^\[Base: (.*)\]$/.exec(line)
    if (base) {
      const decoded = parseJson(base[1]!)
      if (typeof decoded === 'string') currentPath = decoded
      continue
    }
    const header = HEADER.exec(line)
    if (header) {
      let label = header[1] ?? ''
      // compactRanges emits the path through JSON.stringify; the general renderer leaves it raw.
      if (label.startsWith('"')) {
        const decoded = parseJson(label)
        if (typeof decoded === 'string') label = decoded
      }
      const absolute = header[6] !== undefined || (currentPath !== '' && !label.includes('/') && !label.includes('\\'))
      const full = absolute && currentPath !== '' && !/^[A-Za-z]:[\\/]/.test(label) && !label.startsWith('/')
        ? `${currentPath.replace(/[\\/]+$/, '')}/${label}` : label
      hex = header[6] !== undefined
      errorMode = header[2] === undefined && !hex
      const total = header[5] !== undefined ? Number(header[5]) : 0
      current = { label: displayPath(full, cwd, home), lines: [], totalLines: total, path: full }
      sections.push(current)
      rawPaths.push(full)
      continue
    }
    if (current === null) continue
    if (errorMode) {
      // A failed read_many entry has no line range: keep its error lines as card content.
      if (line !== '' && !line.startsWith('[Notice: ') && !line.startsWith('Next: ')) {
        current.lines.push({ number: current.lines.length + 1, text: line })
      }
      continue
    }
    const row = LINE.exec(line)
    if (row && (hex || !line.startsWith('['))) {
      const number = Number(row[1])
      current.lines.push({ number, text: row[2] ?? '' })
    }
  }
  for (const section of sections) {
    if (section.totalLines < section.lines.length) section.totalLines = section.lines.length
    if (section.lines.length > 0) {
      const last = section.lines[section.lines.length - 1]!.number
      if (section.totalLines < last) section.totalLines = last
    }
  }
  return { sections: sections.filter(section => section.lines.length > 0 || section.totalLines > 0), rawPaths }
}

/** Parse one canonical read value (PTC JSON or one file entry of read_files). */
function sectionFromValue(value: Record<string, unknown>, fallbackPath: string, cwd?: string, home?: string): ReadSection | null {
  const rawPath = text(value.path) ?? fallbackPath
  const label = displayPath(rawPath, cwd, home)
  let lines: { number: number; text: string }[] = []
  if (Array.isArray(value.items)) {
    for (const item of value.items) {
      if (!record(item)) continue
      const line = num(item.line) ?? num(item.offset)
      const content = text(item.text)
      if (line === undefined || content === undefined) continue
      lines.push({ number: line, text: content })
    }
  } else if (typeof value.text === 'string') {
    const start = num(value.nextOffset) !== undefined && value.text !== '' ? Math.max(1, (num(value.nextOffset) ?? 1) - value.text.split('\n').length) : 1
    lines = value.text.split('\n').map((content, index) => ({ number: start + index, text: content }))
  }
  const total = num(value.lineCount) ?? num(value.total) ?? 0
  if (lines.length === 0 && total === 0 && text(value.error) === undefined) return { label, lines: [], totalLines: 0, path: rawPath }
  return { label, lines, totalLines: Math.max(total, lines.length), path: rawPath }
}

function readCard(block: ToolBlock, tool: 'inspect_local_file' | 'read_files', cwd?: string, home?: string): { sections: ReadSection[]; rawPaths: string[] } | null {
  const view = resultView(block)
  if (!isResult(block) || view.stopped) return null
  if (view.data !== null) {
    const data = view.data
    if (tool === 'read_files' && Array.isArray(data.items)) {
      const sections: ReadSection[] = []
      const rawPaths: string[] = []
      const requested = argsOf(block)?.files
      for (const [index, entry] of data.items.entries()) {
        if (!record(entry)) continue
        const requestedPath = Array.isArray(requested) && record(requested[index]) ? text(requested[index]!.path) : undefined
        const rawPath = text(entry.path) ?? requestedPath ?? ''
        if (record(entry.error)) {
          const error = entry.error
          const message = [text(error.code), text(error.message)].filter((part): part is string => part !== undefined && part !== '').join(': ') || 'error'
          sections.push({ label: displayPath(rawPath, cwd, home), lines: [{ number: 1, text: `error: ${message}` }], totalLines: 1, path: rawPath })
          rawPaths.push(rawPath)
          continue
        }
        const section = sectionFromValue(entry, rawPath, cwd, home)
        if (section === null) continue
        sections.push(section)
        rawPaths.push(rawPath)
      }
      return sections.length > 0 ? { sections, rawPaths } : null
    }
    if (tool === 'inspect_local_file') {
      const fallback = text(view.json?.path) ?? text(data.path) ?? argText(block, 'path') ?? ''
      const section = sectionFromValue(data, fallback, cwd, home)
      if (section !== null) {
        if (section.lines.length === 0 && section.totalLines === 0 && data.complete === false) return null
        return { sections: [section], rawPaths: [section.path ?? fallback] }
      }
    }
    return null
  }
  if (view.text === null) return null
  const parsed = parseNativeRead(view.text, cwd, home)
  return parsed.sections.length > 0 ? parsed : null
}

export function readRow(block: ToolBlock, tool: 'inspect_local_file' | 'read_files', props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  let summary = ''
  let singlePath: string | undefined
  const fileArg = argText(block, 'path')
  if (tool === 'inspect_local_file') {
    if (fileArg !== undefined) { summary = firstLine(displayPath(fileArg, props.cwd, props.home)); singlePath = fileArg }
  } else {
    const files = args !== null && Array.isArray(args.files) ? args.files : null
    if (files !== null) {
      const paths = files.map(entry => record(entry) ? text(entry.path) : undefined).filter((value): value is string => value !== undefined)
      summary = paths.map(path => displayPath(path, props.cwd, props.home)).join(', ')
      if (paths.length === 1) singlePath = paths[0]
    }
  }
  if (summary === '' && view.text !== null) summary = firstLine(view.text)
  const offset = num(argsOf(block)?.offset)
  const card = readCard(block, tool, props.cwd, props.home)
  const output = view.text !== null && view.text !== '' ? view.text : null
  const errorLine = view.errorMessage ?? (output !== null
    ? linesOf(output).find(line => /^(?:error|rejected|conflict|unknown|failed): [A-Z]/.test(line)) ?? firstLine(output)
    : null)
  return {
    variant: 'read',
    icon: tool === 'read_files' ? 'readFiles' : 'read',
    titleKey: 'title.read',
    summary,
    summarySuffix: null,
    filePath: singlePath,
    filePathLine: offset !== undefined && Number.isInteger(offset) && offset >= 1 ? offset : undefined,
    bodyRaw: null,
    output,
    errorSummary: state === 'error' ? errorLine : null,
    state,
    card: card === null ? null : { kind: 'read', sections: card.sections },
  }
}
