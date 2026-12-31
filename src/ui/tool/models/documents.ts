/** Row and content-card models for `ops_read_table`, `ops_read_docx` and `ops_read_pdf`. */
import type { DocxModel, PdfModel, RowModel, TableModel, ToolBlock, ToolViewProps } from '../types.js'
import {
  argText, argsOf, displayPath, firstLine, linesOf, num, parseJson, rawArgsOf, record, resultView, rowState, stripPreamble, text,
} from './shared.js'

type DocumentTool = 'read_table' | 'read_docx' | 'read_pdf'

function cell(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

function parseJsonString(value: string): string {
  const decoded = parseJson(value)
  return typeof decoded === 'string' ? decoded : value
}

/** CSV/TSV grid from PTC JSON or Native rows. */
function tableModel(block: ToolBlock, cwd?: string, home?: string): TableModel | null {
  const view = resultView(block)
  let label = argText(block, 'path') ?? ''
  let columns: string[] | null = null
  const rows: { number: number; cells: string[] }[] = []
  let total: number | undefined
  if (view.data !== null && Array.isArray(view.data.items)) {
    const data = view.data
    label = text(data.path) ?? label
    if (Array.isArray(data.columns)) columns = data.columns.map(cell)
    for (const [index, item] of (data.items as unknown[]).entries()) {
      if (!record(item)) continue
      rows.push({ number: num(item.row) ?? index + 1, cells: Array.isArray(item.cells) ? item.cells.map(cell) : [] })
    }
    total = num(data.total) ?? num(data.rowCount) ?? num(data.rowsObserved) ?? num(data.totalRecords)
  } else if (view.text !== null) {
    for (const line of stripPreamble(linesOf(view.text))) {
      const header = /^=== DOCUMENT: (.*) ===$/.exec(line)
      if (header !== null) { label = parseJsonString(header[1]!); continue }
      const coverage = /^\[Coverage: .*?\btotal=(\d+)/.exec(line)
      if (coverage !== null) total = Number(coverage[1])
      const cols = /^Columns: (.+)$/.exec(line)
      if (cols !== null) { const parsed = parseJson(cols[1]!); if (Array.isArray(parsed)) columns = parsed.map(cell); continue }
      const row = /^Row (\d+) \(LF lines (\d+)-(\d+)\) \| (.+)$/.exec(line)
      if (row === null) continue
      const cells = parseJson(row[4]!)
      rows.push({ number: Number(row[1]), cells: Array.isArray(cells) ? cells.map(cell) : [row[4]!] })
    }
  }
  if (rows.length === 0 && columns === null) return null
  const display = displayPath(label, cwd, home)
  return { label: display, columns, rows, totalRows: total !== undefined ? Math.max(total, rows.length) : undefined, truncated: total !== undefined && total > rows.length }
}

/** DOCX paragraphs from PTC JSON or Native paragraphs. */
function docxModel(block: ToolBlock, cwd?: string, home?: string): DocxModel | null {
  const view = resultView(block)
  let label = argText(block, 'path') ?? ''
  const paragraphs: DocxModel['paragraphs'] = []
  let total: number | undefined
  if (view.data !== null && Array.isArray(view.data.items)) {
    const data = view.data
    label = text(data.path) ?? label
    for (const [index, item] of (data.items as unknown[]).entries()) {
      if (!record(item)) continue
      paragraphs.push({ block: num(item.block) ?? index + 1, text: text(item.text) ?? '', table: num(item.table), row: num(item.row), cell: num(item.cell) })
    }
    total = num(data.total) ?? num(data.blocksObserved)
  } else if (view.text !== null) {
    for (const line of stripPreamble(linesOf(view.text))) {
      const header = /^=== DOCUMENT: (.*) ===$/.exec(line)
      if (header !== null) { label = parseJsonString(header[1]!); continue }
      const coverage = /^\[Coverage: .*?\btotal=(\d+)/.exec(line)
      if (coverage !== null) total = Number(coverage[1])
      const paragraph = /^Paragraph (\d+) \[([^\]]*)\] \| (.+)$/.exec(line)
      if (paragraph === null) continue
      const facts = paragraph[2] ?? ''
      const body = parseJson(paragraph[3]!)
      paragraphs.push({
        block: Number(paragraph[1]),
        text: typeof body === 'string' ? body : paragraph[3]!,
        table: /table=(\d+)/.exec(facts) ? Number(/table=(\d+)/.exec(facts)![1]) : undefined,
        row: /row=(\d+)/.exec(facts) ? Number(/row=(\d+)/.exec(facts)![1]) : undefined,
        cell: /cell=(\d+)/.exec(facts) ? Number(/cell=(\d+)/.exec(facts)![1]) : undefined,
      })
    }
  }
  if (paragraphs.length === 0) return null
  return { label: displayPath(label, cwd, home), paragraphs, total }
}

/** PDF page text from PTC JSON or Native pages. */
function pdfModel(block: ToolBlock, cwd?: string, home?: string): PdfModel | null {
  const view = resultView(block)
  let label = argText(block, 'path') ?? ''
  const pages: PdfModel['pages'] = []
  let total: number | undefined
  if (view.data !== null && Array.isArray(view.data.items)) {
    const data = view.data
    label = text(data.path) ?? label
    for (const [index, item] of (data.items as unknown[]).entries()) {
      if (!record(item)) continue
      pages.push({ page: num(item.page) ?? index + 1, text: text(item.text) ?? '', runs: Array.isArray(item.runs) ? item.runs.length : undefined })
    }
    total = num(data.pagesObserved) ?? num(data.total)
  } else if (view.text !== null) {
    for (const line of stripPreamble(linesOf(view.text))) {
      const header = /^=== DOCUMENT: (.*) ===$/.exec(line)
      if (header !== null) { label = parseJsonString(header[1]!); continue }
      const coverage = /^\[Coverage: .*?\btotal=(\d+)/.exec(line)
      if (coverage !== null) total = Number(coverage[1])
      const page = /^Page (\d+) \[runs=([^\]]*)\] \| (.+)$/.exec(line)
      if (page === null) continue
      const body = parseJson(page[3]!)
      pages.push({ page: Number(page[1]), text: typeof body === 'string' ? body : page[3]!, runs: /^\d+$/.test(page[2]!) ? Number(page[2]) : undefined })
    }
  }
  if (pages.length === 0) return null
  return { label: displayPath(label, cwd, home), pages, totalPages: total }
}

export function documentRow(block: ToolBlock, tool: DocumentTool, props: Pick<ToolViewProps, 'cwd' | 'home' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const rawPath = argText(block, 'path')
  const summary = rawPath !== undefined ? firstLine(displayPath(rawPath, props.cwd, props.home)) : (view.text !== null ? firstLine(view.text) : '')
  const output = view.text !== null && view.text !== '' ? view.text : null
  let card: RowModel['card'] = null
  if (state === 'ok') {
    if (tool === 'read_table') {
      const model = tableModel(block, props.cwd, props.home)
      if (model !== null) card = { kind: 'table', table: model }
    } else if (tool === 'read_docx') {
      const model = docxModel(block, props.cwd, props.home)
      if (model !== null) card = { kind: 'docx', docx: model }
    } else {
      const model = pdfModel(block, props.cwd, props.home)
      if (model !== null) card = { kind: 'pdf', pdf: model }
    }
  }
  return {
    variant: 'read',
    icon: tool === 'read_table' ? 'table' : tool === 'read_docx' ? 'docx' : 'pdf',
    titleKey: tool === 'read_table' ? 'title.readTable' : tool === 'read_docx' ? 'title.readDocx' : 'title.readPdf',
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
