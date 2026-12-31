/** Row and content-card models for result references, batch, discovery, SDK, status and tool info. */
import type {
  BatchCardModel, DetailPair, DetailRow, DetailsModel, DiscoveryCardModel, ResultCardModel, RowModel, ToolBlock,
  ToolViewProps,
} from '../types.js'
import {
  argText, argsOf, compactJson, displayPath, firstLine, linesOf, num, parseFacts, parseJson, rawArgsOf, record,
  resultView, rowState, stripPreamble, summarizeList, text,
} from './shared.js'

function valuePairs(data: Record<string, unknown>, keys: readonly string[]): DetailPair[] {
  const pairs: DetailPair[] = []
  for (const key of keys) {
    const value = data[key]
    if (value === undefined || value === null || value === '') continue
    pairs.push({ label: key, value: typeof value === 'string' ? value : compactJson(value), mono: typeof value !== 'string' })
  }
  return pairs
}

// ---------------------------------------------------------------------------------------------
// ops_result
// ---------------------------------------------------------------------------------------------

function resultCard(block: ToolBlock, view: ReturnType<typeof resultView>): ResultCardModel | null {
  const action = text(argsOf(block)?.action) ?? 'page'
  if (view.data !== null) {
    const data = view.data
    const reference = record(data.reference) ? data.reference : {}
    const source = record(data.source) ? data.source : {}
    const pairs = valuePairs({
      id: data.id ?? reference.refId, producer: reference.producerTool, total: data.total, sourceTotal: data.sourceTotal,
      totalBytes: reference.totalBytes, complete: data.complete, omitted: data.omitted, nextOffset: data.nextOffset,
      contentHash: data.contentHash, ttlMs: reference.ttlMs, expires: data.expires, root: source.root,
    }, ['id', 'producer', 'total', 'sourceTotal', 'totalBytes', 'complete', 'omitted', 'nextOffset', 'contentHash', 'ttlMs', 'expires', 'root'])
    const items: string[] = []
    if (Array.isArray(data.items)) for (const item of data.items) items.push(compactJson(item))
    return {
      action, id: text(data.id) ?? text(reference.refId), status: text(data.status) ?? text(view.json?.status),
      pairs: pairs.map(pair => ({ label: pair.label, value: pair.value })), items,
      note: text(view.json?.nextAction) ?? text(data.nextAction), error: view.failed,
    }
  }
  if (view.text === null) return null
  const lines = linesOf(view.text)
  const released = /^Released cached reference (".*")\./.exec(lines[0] ?? '')
  if (released !== null) {
    return { action, id: parseJson(released[1]!) as string, status: 'released', pairs: [], items: [] }
  }
  const facts: Record<string, string> = {}
  const items: string[] = []
  let id: string | undefined
  const next: string[] = []
  for (const line of lines) {
    const header = /^=== RESULT: (.*) ===$/.exec(line)
    if (header !== null) { const parsed = parseJson(header[1]!); id = typeof parsed === 'string' ? parsed : header[1]; continue }
    if (line.startsWith('[Notice: ')) {
      Object.assign(facts, parseFacts(line.replace(/^\[Notice: /, '').replace(/\.\]$/, '').replace(/\]$/, '')))
      continue
    }
    if (line.startsWith('Next: ')) { next.push(line.slice(6)); continue }
    if (line.startsWith('[Source execution: ') || line.startsWith('[Storage: ') || line.startsWith('[cwd: ') || line.startsWith('[Stored reference: ')) continue
    if (line.startsWith('{') || line.startsWith('[')) { try { JSON.parse(line); items.push(line) } catch { /* not a stored row */ } }
  }
  if (id === undefined && Object.keys(facts).length === 0 && items.length === 0) return null
  const pairs: { label: string; value: string }[] = []
  if (id !== undefined) pairs.push({ label: 'id', value: id })
  for (const key of ['root', 'sourceTotal', 'filteredTotal', 'contentHash', 'producer', 'createdAt', 'ttlMs', 'totalBytes', 'displayedRows', 'displayComplete', 'pageComplete', 'omitted', 'nextOffset']) {
    if (facts[key] !== undefined) pairs.push({ label: key, value: facts[key]! })
  }
  return { action, id, status: facts.status, pairs, items, note: next.length > 0 ? next.join('\n') : undefined, error: view.failed }
}

export function resultRow(block: ToolBlock, props: Pick<ToolViewProps, 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  const action = text(args?.action) ?? 'page'
  const id = argText(block, 'id') ?? text(view.data?.id) ?? text(record(view.data?.reference) ? view.data!.reference.refId : undefined) ?? text(view.json?.id)
  const putItems = args !== null && Array.isArray(args.items) ? args.items.length : undefined
  const summary = id ?? (putItems !== undefined ? props.t('count.items', { count: putItems }) : action)
  const output = view.text !== null && view.text !== '' ? view.text : null
  const model = state === 'ok' || state === 'error' ? resultCard(block, view) : null
  return {
    variant: 'others',
    icon: 'result',
    titleKey: 'title.result',
    summary,
    summarySuffix: null,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' ? (view.errorMessage ?? (output !== null ? firstLine(output) : null)) : null,
    state,
    card: model === null ? null : { kind: 'result', result: model },
  }
}

// ---------------------------------------------------------------------------------------------
// ops_batch
// ---------------------------------------------------------------------------------------------

function batchOperations(args: Record<string, unknown> | null, cwd?: string, home?: string): BatchCardModel['operations'] {
  if (args === null || !Array.isArray(args.operations)) return []
  const operations: BatchCardModel['operations'] = []
  for (const operation of args.operations) {
    if (!record(operation)) continue
    const from = text(operation.path) ?? ''
    const to = text(operation.to)
    operations.push({
      op: text(operation.op) ?? '?',
      fromDisplay: displayPath(from, cwd, home),
      toDisplay: to !== undefined ? displayPath(to, cwd, home) : undefined,
    })
  }
  return operations
}

export function batchRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  const action = argText(block, 'action') ?? 'run'
  const operations = batchOperations(args, props.cwd, props.home)
  const id = argText(block, 'id') ?? text(view.data?.id)
  const summary = `${action}${args !== null && Array.isArray(args.operations) ? ` · ${props.t('count.items', { count: args.operations.length })}` : id !== undefined ? ` · ${id}` : ''}`
  const output = view.text !== null && view.text !== '' ? view.text : null
  let model: BatchCardModel | null = null
  if (view.data !== null) {
    const data = view.data
    const sandbox = record(data.sandbox) ? data.sandbox : {}
    const done = num(data.done)
    const total = num(data.total)
    model = {
      action, status: text(data.status), phase: text(data.phase), done, total,
      failed: num(data.failed), unknown: num(data.unknown),
      percent: total !== undefined && total > 0 ? Math.round((done ?? 0) / total * 100) : undefined,
      id: text(data.id), root: text(data.root) !== undefined ? displayPath(text(data.root)!, props.cwd, props.home) : undefined,
      detailsRef: text(data.detailsRef), bytes: num(data.logicalBytes), operations,
      note: text(data.nextAction) ?? (text(sandbox.mode) !== undefined ? `${text(sandbox.mode)}${text(sandbox.enforcement) !== undefined ? ' / ' + text(sandbox.enforcement) : ''}` : undefined),
      error: view.failed,
    }
  } else if (operations.length > 0) {
    model = { action, operations }
  }
  return {
    variant: 'others',
    icon: 'batch',
    titleKey: 'title.batch',
    summary,
    summarySuffix: null,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' ? (view.errorMessage ?? (output !== null ? firstLine(output) : null)) : null,
    state,
    card: model === null ? null : { kind: 'batch', batch: model },
  }
}

// ---------------------------------------------------------------------------------------------
// discovery / SDK / tool info / status
// ---------------------------------------------------------------------------------------------

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(item => typeof item === 'string' ? item : compactJson(item))
}

function rowModel(block: ToolBlock, partial: Partial<RowModel> & Pick<RowModel, 'titleKey' | 'icon' | 'summary' | 'card'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const output = view.text !== null && view.text !== '' ? view.text : null
  return {
    variant: 'others',
    summarySuffix: null,
    bodyRaw: rawArgsOf(block),
    output,
    errorSummary: state === 'error' ? (view.errorMessage ?? (output !== null ? firstLine(output) : null)) : null,
    state,
    ...partial,
  }
}

export function discoverToolsRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const query = argText(block, 'query') ?? ''
  const value = record(view.json) ? view.json : null
  let model: DiscoveryCardModel | null = null
  if (value !== null) {
    model = {
      query, status: text(value.status), message: text(value.message),
      activated: stringList(value.activated), alreadyActive: stringList(value.alreadyActive),
      matches: [], error: view.failed,
    }
  } else if (view.text !== null && view.text !== '') {
    model = { query, message: view.text, activated: [], alreadyActive: [], matches: [], error: view.failed }
  }
  return rowModel(block, {
    variant: 'search', icon: 'discover', titleKey: 'title.discoverTools', summary: firstLine(query),
    card: model === null ? null : { kind: 'discovery', discovery: model },
  })
}

export function discoverToolRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const query = argText(block, 'query') ?? ''
  let model: DiscoveryCardModel | null = null
  if (view.data !== null) {
    const data = view.data
    const matches: DiscoveryCardModel['matches'] = []
    if (Array.isArray(data.matches)) {
      for (const match of data.matches) {
        if (!record(match)) continue
        matches.push({ id: text(match.id), name: text(match.name), description: text(match.description), executor: text(match.executor) })
      }
    }
    const selected = text(data.id) !== undefined || text(data.tool) !== undefined
      ? { id: text(data.id), tool: text(data.tool), name: text(data.name), description: text(data.description), executor: text(data.executor), nextTurn: data.nextTurn === true }
      : undefined
    model = {
      query, status: text(data.status), activated: [], alreadyActive: [], matches, selected,
      note: data.nextTurn === true ? props.t('note.nextTurn') : undefined, error: view.failed,
    }
  } else if (view.text !== null && view.text !== '') {
    model = { query, message: view.text, activated: [], alreadyActive: [], matches: [], error: view.failed }
  }
  return rowModel(block, {
    variant: 'search', icon: 'discover', titleKey: 'title.discoverTool', summary: firstLine(query),
    card: model === null ? null : { kind: 'discovery', discovery: model },
  })
}

export function toolInfoRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const id = argText(block, 'id') ?? text(view.data?.id) ?? ''
  let model: import('../types.js').ToolInfoCardModel | null = null
  if (view.data !== null) {
    const data = view.data
    model = {
      id: text(data.id) ?? (id !== '' ? id : undefined), name: text(data.name), executor: text(data.executor),
      description: text(data.description), error: view.failed,
    }
  } else if (view.text !== null && view.text !== '') {
    model = { id: id !== '' ? id : undefined, description: view.text, error: view.failed }
  }
  return rowModel(block, {
    icon: 'toolInfo', titleKey: 'title.toolInfo', summary: firstLine(id),
    card: model === null ? null : { kind: 'toolInfo', toolInfo: model },
  })
}

export function loadSdkRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const args = argsOf(block)
  const requested = Array.isArray(args?.tools) ? args!.tools.filter((item): item is string => typeof item === 'string') : []
  const loaded = view.data !== null && Array.isArray(view.data.tools) ? stringList(view.data.tools) : requested
  const summary = summarizeList(loaded, 3)
  let model: import('../types.js').SdkCardModel | null = null
  if (view.data !== null || requested.length > 0 || view.text !== null) {
    model = {
      tools: loaded, status: view.data !== null ? text(view.data.status) : undefined,
      nextTurn: view.data?.nextTurn === true, note: view.data?.nextTurn === true ? props.t('note.nextTurn') : undefined,
      error: view.failed,
    }
  }
  return rowModel(block, {
    icon: 'loadSdk', titleKey: 'title.loadSdk', summary,
    card: model === null ? null : { kind: 'sdk', sdk: model },
  })
}

export function statusRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const value = view.data ?? view.json
  let summary = ''
  let model: import('../types.js').StatusCardModel | null = null
  if (value !== null) {
    const state = text(value.state) ?? text(value.status)
    const preset = text(value.preset)
    summary = [preset, state].filter((part): part is string => part !== undefined && part !== '').join(' · ')
    model = {
      preset, state,
      tools: stringList(value.tools),
      issues: stringList(value.issues),
      external: Array.isArray(value.external) ? value.external.map(entry => record(entry)
        ? { name: text(entry.name) ?? '?', state: text(entry.state) ?? '?' }
        : { name: compactJson(entry), state: '?' }) : [],
      error: view.failed,
    }
  }
  return rowModel(block, {
    icon: 'status', titleKey: 'title.status', summary,
    card: model === null ? null : { kind: 'status', status: model },
  })
}

export function genericRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>, titleKey: string): RowModel {
  const view = resultView(block)
  const args = argsOf(block)
  const summary = args !== null
    ? firstLine(Object.values(args).find((value): value is string => typeof value === 'string' && value !== '') ?? '')
    : ''
  let details: DetailsModel | null = null
  const value = view.data ?? view.json
  if (value !== null) {
    const pairs = valuePairs(value, Object.keys(value).filter(key => {
      const item = value[key]
      return item === null || typeof item !== 'object'
    }))
    const rows: DetailRow[] = []
    for (const [key, item] of Object.entries(value)) {
      if (Array.isArray(item)) for (const entry of item) rows.push({ text: typeof entry === 'string' ? entry : compactJson(entry), meta: key, mono: true })
      else if (record(item)) rows.push({ text: compactJson(item), meta: key, mono: true })
    }
    details = { pairs, rows: rows.length > 0 ? rows : undefined, error: view.failed }
  } else if (view.text !== null && view.text !== '') {
    details = { text: view.text, textError: view.failed, error: view.failed }
  }
  return rowModel(block, {
    icon: titleKey === 'title.catalog' ? 'catalog' : 'toolInfo', titleKey, summary,
    card: details === null ? null : { kind: 'details', details },
  })
}
