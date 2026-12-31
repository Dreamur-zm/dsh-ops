/** Row and search-card models for `ops_grep` and `ops_glob`. */
import type { DetailsModel, RowModel, SearchCardModel, ToolBlock, ToolViewProps } from '../types.js'
import {
  argText, argsOf, displayPath, factNum, firstLine, isResult, linesOf, num, record, resultView, rowState, stripPreamble, text,
} from './shared.js'

interface SearchAnalysis {
  card: SearchCardModel | null
  details: DetailsModel | null
  truncated: boolean
  total: number
  recovery?: string | undefined
}

function uniquePaths(items: unknown[], cwd?: string, home?: string): string[] {
  const paths: string[] = []
  for (const item of items) {
    const raw = typeof item === 'string' ? item : record(item) ? text(item.path) : undefined
    if (raw !== undefined) paths.push(displayPath(raw, cwd, home))
  }
  return paths
}

function groupMatches(items: unknown[], beforeContext: number, cwd?: string, home?: string): { path: string; matches: { lineNumber: number; line: string }[] }[] | null {
  const groups = new Map<string, { lineNumber: number; line: string }[]>()
  for (const item of items) {
    if (!record(item)) return null
    const rawPath = text(item.path)
    const body = text(item.text)
    if (rawPath === undefined || body === undefined) return null
    const line = num(item.line)
    if (line === undefined || line <= 0) return null
    const path = displayPath(rawPath, cwd, home)
    const start = Math.max(1, line - beforeContext)
    const group = groups.get(path) ?? []
    for (const [index, value] of body.split('\n').entries()) {
      group.push({ lineNumber: start + index, line: value })
    }
    groups.set(path, group)
  }
  return [...groups].map(([path, matches]) => ({ path, matches }))
}

function jsonSearch(items: unknown[], outputMode: string, beforeContext: number, total: number, truncated: boolean, cwd?: string, home?: string, recovery?: string): SearchAnalysis | null {
  if (outputMode === 'files_with_matches' || (items.length > 0 && items.every(item => typeof item === 'string'))) {
    const paths = uniquePaths(items, cwd, home)
    return { card: { kind: 'paths', paths, total: Math.max(total, paths.length), truncated, recovery }, details: null, truncated, total }
  }
  const hasText = items.some(item => record(item) && typeof item.text === 'string')
  if (hasText) {
    const files = groupMatches(items, beforeContext, cwd, home)
    if (files === null) return null
    const count = files.reduce((sum, file) => sum + file.matches.length, 0)
    return { card: { kind: 'matches', files, total: Math.max(total, count), truncated, recovery }, details: null, truncated, total }
  }
  // count / summary rows: `{ path, ...facts }`
  const rows = items.filter(record).map(item => ({
    text: text(item.path) !== undefined ? displayPath(text(item.path)!, cwd, home) : JSON.stringify(item),
    meta: Object.entries(item).filter(([key]) => key !== 'path').map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`).join('; '),
    mono: true,
  }))
  return { card: null, details: rows.length > 0 ? { rows } : null, truncated, total }
}

function parseNoticeFacts(lines: string[]): Record<string, string> {
  const facts: Record<string, string> = {}
  for (const line of lines) {
    if (!line.startsWith('[Notice: ')) continue
    const pattern = /(?:^|[;\[ ])(scanComplete|pageComplete|complete|TruncatedBy|matchedTotal|matchedObserved|total|matched|omitted|skippedFiles)=("[^"]*"|\S+?)(?=[;\]. ]|$)/g
    for (const match of line.matchAll(pattern)) {
      const value = match[2]!
      facts[match[1]!] = value.startsWith('"') ? value.slice(1, -1) : value
    }
  }
  return facts
}

function numberedMatch(line: string): { path: string; number: number; text: string } | null {
  const match = /^(.*?):(\d+) \| (.*)$/.exec(line)
  if (match === null) return null
  return { path: match[1]!, number: Number(match[2]), text: match[3]! }
}

function nativeSearch(raw: string, tool: 'grep' | 'glob', outputMode: string, cwd?: string, home?: string): SearchAnalysis | null {
  const lines = stripPreamble(linesOf(raw))
  const facts = parseNoticeFacts(lines)
  const body = lines.filter(line => line !== '' && !line.startsWith('[Notice: ') && !line.startsWith('Next: ')
    && !/^[a-z][A-Za-z0-9]*=/.test(line))
  const truncated = facts.scanComplete === 'false' || facts.pageComplete === 'false' || facts.complete === 'false'
    || (facts.TruncatedBy !== undefined && facts.TruncatedBy !== 'none')
  const totalFact = factNum(facts.matchedTotal) ?? factNum(facts.matchedObserved) ?? factNum(facts.total) ?? factNum(facts.matched)
  // A capped search keeps its recovery locator: the Next line and the paging notice name the offset.
  const recovery = truncated
    ? [lines.find(line => line.startsWith('Next: ')), lines.find(line => line.startsWith('[Notice: ') && /\bnextOffset=/.test(line))]
      .filter((line): line is string => line !== undefined).join('\n') || undefined
    : undefined
  if (tool === 'glob') {
    const paths: string[] = []
    for (const line of body) {
      const details = /^(.+?): ([a-z][A-Za-z0-9]*=.*)$/.exec(line)
      const rawPath = details !== null ? details[1]! : line
      paths.push(displayPath(rawPath, cwd, home))
    }
    const total = Math.max(totalFact ?? 0, paths.length)
    return { card: { kind: 'paths', paths, total, truncated, recovery }, details: null, truncated, total }
  }
  if (outputMode === 'files_with_matches') {
    const paths = body.map(line => displayPath(line, cwd, home))
    const total = Math.max(totalFact ?? 0, paths.length)
    return { card: { kind: 'paths', paths, total, truncated, recovery }, details: null, truncated, total }
  }
  if (outputMode === 'count' || outputMode === 'summary') {
    const rows = body.map(line => {
      const fact = /^(.+?): ([a-z][A-Za-z0-9]*=.*)$/.exec(line)
      return fact !== null
        ? { text: displayPath(fact[1]!, cwd, home), meta: fact[2]!, mono: true }
        : { text: line, mono: true }
    })
    return { card: null, details: rows.length > 0 ? { rows } : null, truncated, total: totalFact ?? rows.length, recovery }
  }
  const groups = new Map<string, { lineNumber: number; line: string }[]>()
  let unnumbered = false
  for (const line of body) {
    const match = numberedMatch(line)
    if (match === null) { unnumbered = true; continue }
    const path = displayPath(match.path, cwd, home)
    const group = groups.get(path) ?? []
    group.push({ lineNumber: match.number, line: match.text })
    groups.set(path, group)
  }
  if (unnumbered && groups.size === 0) return null
  if (unnumbered) return null
  const files = [...groups].map(([path, matches]) => ({ path, matches }))
  const count = files.reduce((sum, file) => sum + file.matches.length, 0)
  const total = Math.max(totalFact ?? 0, count)
  return { card: { kind: 'matches', files, total, truncated, recovery }, details: null, truncated, total }
}

export function searchRow(block: ToolBlock, tool: 'grep' | 'glob', props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  let summary = ''
  if (tool === 'grep') {
    const pattern = argText(block, 'pattern')
    summary = pattern !== undefined ? firstLine(pattern) : ''
  } else {
    const pattern = args?.pattern
    if (Array.isArray(pattern) && pattern.length > 0) summary = pattern.filter((value): value is string => typeof value === 'string').map(firstLine).join(', ')
    const path = argText(block, 'path')
    if (summary === '' && path !== undefined && path !== '') summary = firstLine(path)
    if (summary === '') summary = '.'
  }
  const outputMode = text(args?.outputMode) ?? (tool === 'grep' ? 'content' : 'paths')
  const before = num(args?.beforeContext) ?? 0
  let analysis: SearchAnalysis | null = null
  const cardable = state === 'ok' && isResult(block)
  if (cardable && view.data !== null && Array.isArray(view.data.items)) {
    const data = view.data
    const items = data.items as unknown[]
    const truncated = data.complete === false || data.truncated === true || data.pageComplete === false || data.scanComplete === false
    const total = num(data.matchedTotal) ?? num(data.total) ?? num(data.matchedObserved) ?? num(data.matched)
    const recovery = truncated
      ? (text(view.json?.nextAction) ?? text(data.nextAction) ?? (data.nextOffset !== undefined ? `nextOffset=${String(data.nextOffset)}` : undefined))
      : undefined
    if (total === undefined && items.length === 0) analysis = { card: null, details: null, truncated, total: 0, recovery }
    else analysis = jsonSearch(items, outputMode, before, total ?? 0, truncated, props.cwd, props.home, recovery)
  } else if (cardable && view.text !== null) {
    analysis = nativeSearch(view.text, tool, outputMode, props.cwd, props.home)
  }
  const details = analysis?.details ?? null
  const card = analysis?.card != null ? { kind: 'search' as const, search: analysis.card } : details !== null ? { kind: 'details' as const, details } : null
  const output = view.text !== null && view.text !== '' ? view.text : null
  return {
    variant: 'search',
    icon: tool === 'grep' ? 'grep' : 'glob',
    titleKey: tool === 'grep' ? 'title.grep' : 'title.glob',
    summary,
    summarySuffix: null,
    bodyRaw: null,
    output,
    errorSummary: state === 'error' && output !== null ? firstLine(output) : null,
    state,
    card,
  }
}
