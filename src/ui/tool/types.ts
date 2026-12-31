/** Browser-side types for the OPS tool cards. Kept free of host runtime imports. */

/** Minimal translator shape handed to a keyed toolview slot. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/** Lazy, possibly partial argument view published on a tool block. */
export interface ToolArgsLike {
  has(key: string): boolean
  complete(key: string): boolean
  text(key: string): string | undefined
  value(key: string): unknown
  stringLength?(key: string, options?: { step?: number; offset?: number }): number | undefined
  keys?(): readonly string[]
}

/** One content block of a settled text-only tool result. */
export interface ContentBlockLike {
  type: string
  text?: string
}

/** Preparing or dispatched call head. */
export interface RunningToolBlock {
  phase: 'preparing' | 'start'
  name: string
  callId: string
  args: ToolArgsLike
  argsRaw?: string
  parentCallId?: string
}

/** Settled tool result paired with its call head. */
export interface ResultToolBlock {
  kind: 'tool-result'
  name: string
  callId: string
  args: ToolArgsLike
  call?: { name: string; argsRaw: string } | null
  content: readonly ContentBlockLike[]
  isError: boolean
  error?: { name?: string; code?: string; reason?: string }
  meta?: unknown
  parentCallId?: string
}

export type ToolBlock = RunningToolBlock | ResultToolBlock

/** Props the keyed `tool.call.toolview` slot delivers to every registered view. */
export interface ToolViewProps {
  callId: string
  toolName: string
  phase: 'preparing' | 'start' | 'result'
  block: ToolBlock
  cwd?: string
  home?: string
  openFile: (path: string, options?: { line?: number }) => void
  inspect?: (() => void) | undefined
  useDisclosure: () => { expanded: boolean; toggle: () => void }
  t: Translate
}

export type RowState = 'preparing' | 'running' | 'ok' | 'error' | 'stopped'

/** Purpose-specific glyph rendered by the OPS icon set (one per tool family). */
export type IconName =
  | 'bash' | 'read' | 'readFiles' | 'glob' | 'grep' | 'write' | 'edit' | 'replace'
  | 'copy' | 'move' | 'remove' | 'compare' | 'stat' | 'table' | 'docx' | 'pdf'
  | 'result' | 'batch' | 'discover' | 'loadSdk' | 'toolInfo' | 'status' | 'catalog'

/** Props consumed by the terminal primitive. */
export interface TerminalCardModel {
  command: string
  cwd?: string | undefined
  output?: string | undefined
  exitCode?: number | null | undefined
  signal?: string | undefined
  running?: boolean | undefined
}

/** One file change rendered through the shared DiffBlock primitive. */
export interface DiffHunkModel {
  path: string
  oldText: string | null
  newText: string
}

/** One file window rendered through the shared ReadBlock primitive. */
export interface ReadSection {
  label: string
  lines: { number: number; text: string }[]
  totalLines: number
  path?: string | undefined
}

export type SearchCardModel =
  | { kind: 'paths'; paths: string[]; total: number; truncated: boolean; recovery?: string | undefined }
  | {
    kind: 'matches'
    files: { path: string; matches: { lineNumber: number; line: string }[] }[]
    total: number
    truncated: boolean
    recovery?: string | undefined
  }

/** Read-only comparison: current file versus proposed content, shown apart from write/edit cards. */
export interface CompareModel {
  path: string
  diffs: DiffHunkModel[]
  added: number
  removed: number
  unchanged: number
  beforeLines?: number | undefined
  afterLines?: number | undefined
  beforeRevision?: string | undefined
  afterRevision?: string | undefined
  note?: string | undefined
}

/** CSV/TSV grid card. */
export interface TableModel {
  label: string
  columns: string[] | null
  rows: { number: number; cells: string[] }[]
  totalRows?: number | undefined
  truncated?: boolean | undefined
}

/** DOCX main-body paragraphs card. */
export interface DocxModel {
  label: string
  paragraphs: { block: number; text: string; table?: number | undefined; row?: number | undefined; cell?: number | undefined }[]
  total?: number | undefined
}

/** PDF page text card. */
export interface PdfModel {
  label: string
  pages: { page: number; text: string; runs?: number | undefined }[]
  totalPages?: number | undefined
}

/** Search-and-replace receipt card. */
export interface ReplaceModel {
  pattern: string
  replacement: string
  status: string
  dryRun: boolean
  changed?: number | undefined
  matched?: number | undefined
  failed?: number | undefined
  files: { path: string; display: string; openPath?: string | undefined; replacements?: number | undefined; status?: string | undefined }[]
  note?: string | undefined
  error?: boolean | undefined
}

/** Copy / move / remove flow card. */
export interface FileOpModel {
  op: 'copy' | 'move' | 'remove'
  from: string
  fromDisplay: string
  to?: string | undefined
  toDisplay?: string | undefined
  status: string
  changed?: number | undefined
  bytes?: number | undefined
  items: { path: string; display: string; openPath?: string | undefined; removed?: boolean | undefined; bytes?: number | undefined; status?: string | undefined }[]
  note?: string | undefined
  error?: boolean | undefined
}

/** File metadata card with stat tiles and revision details. */
export interface StatModel {
  displayPath?: string | undefined
  exists: boolean
  revision?: string | undefined
  bytes?: number | undefined
  lineCount?: number | null | undefined
  readonly?: boolean | undefined
  modifiedMs?: number | undefined
  mode?: string | undefined
  extra: { label: string; value: string }[]
}

/** Stored result reference card. */
export interface ResultCardModel {
  action: string
  id?: string | undefined
  status?: string | undefined
  pairs: { label: string; value: string }[]
  items: string[]
  note?: string | undefined
  error?: boolean | undefined
}

/** Batch operation card. */
export interface BatchCardModel {
  action: string
  status?: string | undefined
  phase?: string | undefined
  done?: number | undefined
  total?: number | undefined
  failed?: number | undefined
  unknown?: number | undefined
  percent?: number | undefined
  id?: string | undefined
  root?: string | undefined
  detailsRef?: string | undefined
  bytes?: number | undefined
  operations: { op: string; fromDisplay: string; toDisplay?: string | undefined }[]
  note?: string | undefined
  error?: boolean | undefined
}

/** Discovery catalog card (Native discovery and PTC index lookup share it). */
export interface DiscoveryCardModel {
  query?: string | undefined
  status?: string | undefined
  message?: string | undefined
  activated: string[]
  alreadyActive: string[]
  matches: { id?: string | undefined; name?: string | undefined; description?: string | undefined; executor?: string | undefined }[]
  selected?: { id?: string | undefined; tool?: string | undefined; name?: string | undefined; description?: string | undefined; executor?: string | undefined; nextTurn?: boolean | undefined } | undefined
  note?: string | undefined
  error?: boolean | undefined
}

/** SDK loader card. */
export interface SdkCardModel {
  tools: string[]
  status?: string | undefined
  nextTurn?: boolean | undefined
  note?: string | undefined
  error?: boolean | undefined
}

/** Tool-info lookup card. */
export interface ToolInfoCardModel {
  id?: string | undefined
  name?: string | undefined
  executor?: string | undefined
  description?: string | undefined
  note?: string | undefined
  error?: boolean | undefined
}

/** Publication diagnostics dashboard. */
export interface StatusCardModel {
  preset?: string | undefined
  state?: string | undefined
  tools: string[]
  issues: string[]
  external: { name: string; state: string }[]
  error?: boolean | undefined
}

export interface DetailPair {
  label: string
  value: string
  mono?: boolean
  error?: boolean
}

export interface DetailRow {
  text: string
  meta?: string
  mono?: boolean
  tone?: 'ok' | 'error' | 'muted'
  /** Raw file path opened when the row is activated; paths are never display-relativized here. */
  openPath?: string | undefined
}

/** Receipt, key-value, list and raw-text bodies drawn in the official details-card style. */
export interface DetailsModel {
  caption?: string | undefined
  pairs?: DetailPair[] | undefined
  rows?: DetailRow[] | undefined
  text?: string | undefined
  textError?: boolean | undefined
  note?: string | undefined
  /** Highlight the card with the error tone (failed mutations keep their retained receipts). */
  error?: boolean | undefined
}

export type CardModel =
  | { kind: 'terminal'; terminal: TerminalCardModel }
  | { kind: 'diff'; diffs: DiffHunkModel[] }
  | { kind: 'compare'; compare: CompareModel }
  | { kind: 'read'; sections: ReadSection[] }
  | { kind: 'search'; search: SearchCardModel }
  | { kind: 'table'; table: TableModel }
  | { kind: 'docx'; docx: DocxModel }
  | { kind: 'pdf'; pdf: PdfModel }
  | { kind: 'replace'; replace: ReplaceModel }
  | { kind: 'fileop'; fileop: FileOpModel }
  | { kind: 'stat'; stat: StatModel }
  | { kind: 'result'; result: ResultCardModel }
  | { kind: 'batch'; batch: BatchCardModel }
  | { kind: 'discovery'; discovery: DiscoveryCardModel }
  | { kind: 'sdk'; sdk: SdkCardModel }
  | { kind: 'toolInfo'; toolInfo: ToolInfoCardModel }
  | { kind: 'status'; status: StatusCardModel }
  | { kind: 'details'; details: DetailsModel }

/** Everything one registered toolview needs to draw its row. */
export interface RowModel {
  variant: 'bash' | 'read' | 'search' | 'write' | 'edit' | 'others'
  icon: IconName
  titleKey: string
  summary: string
  summarySuffix?: string | null | undefined
  filePath?: string | undefined
  filePathLine?: number | undefined
  bodyRaw?: string | null | undefined
  output?: string | null | undefined
  errorSummary?: string | null | undefined
  state: RowState
  card: CardModel | null
  /** Optional command description used by the bash row while the terminal model owns the summary. */
  description?: string | undefined
}
