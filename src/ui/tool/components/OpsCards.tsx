/** Purpose-built expanded cards for the non-official OPS tools. */
import type { ReactNode } from 'react'
import { DiffBlock } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {
  BatchCardModel, CompareModel, DiscoveryCardModel, DocxModel, FileOpModel, PdfModel, ReplaceModel, ResultCardModel,
  SdkCardModel, StatModel, StatusCardModel, TableModel, ToolInfoCardModel, Translate,
} from '../types.js'
import { diffBlockLabels } from '../labels.js'

type OpenFile = (path: string, options?: { line?: number }) => void

function Head({ children }: { children: ReactNode }) {
  return <div className="ops-card-head">{children}</div>
}

function Foot({ children }: { children: ReactNode }) {
  return <div className="ops-card-foot">{children}</div>
}

function PathButton({ text, path, openFile }: { text: string; path?: string | undefined; openFile: OpenFile }) {
  if (path === undefined) return <span className="ops-card-path">{text}</span>
  return (
    <button type="button" className="ops-card-path ops-tool-file-link" onClick={(event) => { event.stopPropagation(); openFile(path) }}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') event.stopPropagation() }}>{text}</button>
  )
}

export function TableCard({ model, t }: { model: TableModel; t: Translate }) {
  const columns = model.columns !== null && model.columns.length > 0 ? model.columns : null
  const width = Math.max(columns?.length ?? 0, ...model.rows.map(row => row.cells.length), 1)
  return (
    <div className="ops-card ops-table-card">
      <Head>
        <span className="ops-card-title">{model.label}</span>
        <span className="ops-chip">{t('table.rows', { count: model.rows.length })}</span>
        {columns !== null && <span className="ops-chip">{t('table.cols', { count: columns.length })}</span>}
        {model.truncated === true && <span className="ops-chip" data-tone="warn">{t('card.truncated')}</span>}
      </Head>
      <div className="ops-table-scroll">
        <table className="ops-table">
          {columns !== null && (
            <thead><tr><th className="ops-table-rownum">#</th>{Array.from({ length: width }, (_, index) => <th key={index}>{columns[index] ?? ''}</th>)}</tr></thead>
          )}
          <tbody>
            {model.rows.map(row => (
              <tr key={row.number}>
                <td className="ops-table-rownum">{row.number}</td>
                {Array.from({ length: width }, (_, index) => <td key={index}>{row.cells[index] ?? ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {model.totalRows !== undefined && model.totalRows > model.rows.length && (
        <Foot>{t('table.showing', { shown: model.rows.length, total: model.totalRows })}</Foot>
      )}
    </div>
  )
}

export function DocxCard({ model, t }: { model: DocxModel; t: Translate }) {
  return (
    <div className="ops-card ops-docx-card">
      <Head>
        <span className="ops-card-title">{model.label}</span>
        <span className="ops-chip">{t('docx.paragraphs', { count: model.paragraphs.length })}</span>
      </Head>
      <div className="ops-docx-body">
        {model.paragraphs.map(paragraph => (
          <div key={paragraph.block} className="ops-docx-para">
            <span className="ops-docx-gutter" aria-hidden>{paragraph.block}</span>
            <div className="ops-docx-textwrap">
              {paragraph.table !== undefined && (
                <span className="ops-chip ops-docx-coord">
                  {t('docx.coord', { table: paragraph.table, row: paragraph.row ?? 0, cell: paragraph.cell ?? 0 })}
                </span>
              )}
              <p className="ops-docx-text">{paragraph.text === '' ? '\u00a0' : paragraph.text}</p>
            </div>
          </div>
        ))}
      </div>
      {model.total !== undefined && model.total > model.paragraphs.length && (
        <Foot>{t('docx.showing', { shown: model.paragraphs.length, total: model.total })}</Foot>
      )}
    </div>
  )
}

export function PdfCard({ model, t }: { model: PdfModel; t: Translate }) {
  return (
    <div className="ops-card ops-pdf-card">
      <Head>
        <span className="ops-card-title">{model.label}</span>
        <span className="ops-chip">{t('pdf.pages', { count: model.pages.length })}</span>
      </Head>
      <div className="ops-pdf-body">
        {model.pages.map(page => (
          <section key={page.page} className="ops-pdf-page">
            <header className="ops-pdf-pagehead">
              <span className="ops-pdf-page-label">{t('pdf.page', { page: page.page })}</span>
              {page.runs !== undefined && <span className="ops-chip">{t('pdf.runs', { count: page.runs })}</span>}
            </header>
            <div className="ops-pdf-text">{page.text === '' ? '\u00a0' : page.text}</div>
          </section>
        ))}
      </div>
      {model.totalPages !== undefined && model.totalPages > model.pages.length && (
        <Foot>{t('pdf.showing', { shown: model.pages.length, total: model.totalPages })}</Foot>
      )}
    </div>
  )
}

export function CompareCard({ model, t }: { model: CompareModel; t: Translate }) {
  return (
    <div className="ops-card ops-compare-card" data-compare="">
      <Head>
        <span className="ops-card-title">{model.path}</span>
        <span className="ops-chip ops-chip-accent">{t('compare.current')} → {t('compare.proposed')}</span>
        <span className="ops-compare-stats">
          <span className="ops-compare-added">+{model.added}</span>{' '}
          <span className="ops-compare-removed">-{model.removed}</span>
        </span>
      </Head>
      <div className="ops-compare-body">
        <DiffBlock diffs={model.diffs} labels={diffBlockLabels(t)} maxLines={9} className="ops-compare-diff" />
      </div>
      <Foot>
        <span>{t('compare.readonly')}</span>
        {model.beforeLines !== undefined && model.afterLines !== undefined && (
          <span>{t('compare.lines', { before: model.beforeLines, after: model.afterLines })}</span>
        )}
      </Foot>
    </div>
  )
}

export function ReplaceCard({ model, t, openFile }: { model: ReplaceModel; t: Translate; openFile: OpenFile }) {
  return (
    <div className="ops-card ops-replace-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        <span className="ops-chip" data-tone={model.error === true ? 'error' : model.dryRun ? 'warn' : 'ok'}>
          {model.dryRun ? t('replace.dryRun') : model.status}
        </span>
        {model.changed !== undefined && <span className="ops-chip">{t('replace.changed', { count: model.changed })}</span>}
        {model.matched !== undefined && <span className="ops-chip">{t('replace.matched', { count: model.matched })}</span>}
        {model.failed !== undefined && model.failed > 0 && <span className="ops-chip" data-tone="error">{t('replace.failed', { count: model.failed })}</span>}
      </Head>
      <div className="ops-replace-flow">
        <code className="ops-replace-old">{model.pattern}</code>
        <span className="ops-replace-arrow" aria-hidden>→</span>
        <code className="ops-replace-new">{model.replacement === '' ? t('replace.removed') : model.replacement}</code>
      </div>
      {model.files.length > 0 && (
        <ul className="ops-card-list">
          {model.files.map((file, index) => (
            <li key={index} className="ops-card-row">
              <PathButton text={file.display} path={file.openPath} openFile={openFile} />
              {file.replacements !== undefined && <span className="ops-chip">{t('replace.count', { count: file.replacements })}</span>}
              {file.status !== undefined && file.status !== 'completed' && <span className="ops-chip" data-tone="warn">{file.status}</span>}
            </li>
          ))}
        </ul>
      )}
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function FileOpCard({ model, t, openFile }: { model: FileOpModel; t: Translate; openFile: OpenFile }) {
  const label = model.op === 'copy' ? t('title.copy').replace(/^ops-/, '') : model.op === 'move' ? t('title.move').replace(/^ops-/, '') : t('title.remove').replace(/^ops-/, '')
  return (
    <div className="ops-card ops-fileop-card" data-op={model.op} data-error={model.error === true ? '' : undefined}>
      <Head>
        <span className="ops-chip" data-tone={model.error === true ? 'error' : 'ok'}>{model.status}</span>
        <span className="ops-card-title">{label}</span>
        {model.changed !== undefined && <span className="ops-chip">{t('fileop.changed', { count: model.changed })}</span>}
        {model.bytes !== undefined && <span className="ops-chip">{t('fileop.bytes', { bytes: model.bytes })}</span>}
      </Head>
      <div className="ops-fileop-flow">
        <div className="ops-fileop-node">
          <span className="ops-fileop-tag">{model.op === 'remove' ? t('fileop.removed') : t('fileop.source')}</span>
          <PathButton text={model.fromDisplay} path={model.from} openFile={openFile} />
        </div>
        {model.op !== 'remove' && model.to !== undefined && (
          <>
            <span className="ops-fileop-arrow" aria-hidden>→</span>
            <div className="ops-fileop-node ops-fileop-dest">
              <span className="ops-fileop-tag">{model.op === 'copy' ? t('fileop.copyOf') : t('fileop.newPlace')}</span>
              <PathButton text={model.toDisplay ?? model.to} path={model.to} openFile={openFile} />
            </div>
          </>
        )}
      </div>
      {model.items.length > 0 && (
        <ul className="ops-card-list">
          {model.items.map((item, index) => (
            <li key={index} className="ops-card-row">
              <PathButton text={item.display} path={item.openPath} openFile={openFile} />
              {item.removed === true && <span className="ops-chip" data-tone="warn">{t('fileop.removed')}</span>}
              {item.bytes !== undefined && <span className="ops-chip">{t('fileop.bytes', { bytes: item.bytes })}</span>}
              {item.status !== undefined && item.status !== 'completed' && <span className="ops-chip">{item.status}</span>}
            </li>
          ))}
        </ul>
      )}
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function StatCard({ model, t }: { model: StatModel; t: Translate }) {
  const date = model.modifiedMs !== undefined && Number.isFinite(model.modifiedMs)
    ? new Date(model.modifiedMs).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC') : undefined
  return (
    <div className="ops-card ops-stat-card">
      <Head>
        <span className="ops-chip" data-tone={model.exists ? 'ok' : 'warn'}>{model.exists ? t('stat.exists') : t('stat.missing')}</span>
        {model.displayPath !== undefined && <span className="ops-card-title">{model.displayPath}</span>}
      </Head>
      <div className="ops-stat-tiles">
        <div className="ops-stat-tile"><span>{t('stat.bytes')}</span><strong>{model.bytes !== undefined ? model.bytes : '—'}</strong></div>
        <div className="ops-stat-tile"><span>{t('stat.lines')}</span><strong>{model.lineCount === null ? t('stat.binary') : model.lineCount !== undefined ? model.lineCount : '—'}</strong></div>
        <div className="ops-stat-tile"><span>{t('stat.access')}</span><strong>{model.readonly === true ? t('stat.readonly') : model.readonly === false ? t('stat.writable') : '—'}</strong></div>
        {model.mode !== undefined && <div className="ops-stat-tile"><span>{t('stat.mode')}</span><strong>{model.mode}</strong></div>}
      </div>
      <dl className="ops-stat-details">
        {model.revision !== undefined && (
          <div className="ops-stat-detail"><dt>{t('stat.revision')}</dt><dd className="ops-tool-mono ops-stat-hash">{model.revision}</dd></div>
        )}
        {date !== undefined && (
          <div className="ops-stat-detail"><dt>{t('stat.modified')}</dt><dd title={model.modifiedMs !== undefined ? String(model.modifiedMs) : undefined}>{date}</dd></div>
        )}
        {model.extra.map(pair => (
          <div key={pair.label} className="ops-stat-detail"><dt>{pair.label}</dt><dd className="ops-tool-mono">{pair.value}</dd></div>
        ))}
      </dl>
    </div>
  )
}

export function ResultCard({ model, t }: { model: ResultCardModel; t: Translate }) {
  return (
    <div className="ops-card ops-result-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        <span className="ops-chip ops-chip-accent">{model.action}</span>
        {model.id !== undefined && <code className="ops-result-id">{model.id}</code>}
        {model.status !== undefined && <span className="ops-chip">{model.status}</span>}
      </Head>
      {model.pairs.length > 0 && (
        <div className="ops-result-chips">
          {model.pairs.map(pair => (
            <span key={pair.label} className="ops-result-chip"><span>{pair.label}</span><b className="ops-tool-mono">{pair.value}</b></span>
          ))}
        </div>
      )}
      {model.items.length > 0 && (
        <div className="ops-result-items">
          <div className="ops-result-items-label">{t('result.rows', { count: model.items.length })}</div>
          <pre className="ops-result-pre">{model.items.join('\n')}</pre>
        </div>
      )}
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function BatchCard({ model, t }: { model: BatchCardModel; t: Translate }) {
  const percent = model.percent ?? (model.total !== undefined && model.total > 0 ? Math.round((model.done ?? 0) / model.total * 100) : undefined)
  return (
    <div className="ops-card ops-batch-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        <span className="ops-chip ops-chip-accent">{model.action}</span>
        {model.status !== undefined && <span className="ops-chip" data-tone={model.error === true ? 'error' : 'ok'}>{model.status}</span>}
        {model.done !== undefined && model.total !== undefined && <span className="ops-card-title">{t('batch.progress', { done: model.done, total: model.total })}</span>}
        {model.failed !== undefined && model.failed > 0 && <span className="ops-chip" data-tone="error">{t('batch.failed', { count: model.failed })}</span>}
        {model.unknown !== undefined && model.unknown > 0 && <span className="ops-chip" data-tone="warn">{t('batch.unknown', { count: model.unknown })}</span>}
      </Head>
      {percent !== undefined && (
        <div className="ops-batch-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span style={{ width: `${Math.max(0, Math.min(100, percent))}%` }} data-error={model.error === true ? '' : undefined} />
        </div>
      )}
      {(model.id !== undefined || model.root !== undefined || model.detailsRef !== undefined || model.bytes !== undefined) && (
        <div className="ops-result-chips">
          {model.id !== undefined && <span className="ops-result-chip"><span>id</span><b className="ops-tool-mono">{model.id}</b></span>}
          {model.root !== undefined && <span className="ops-result-chip"><span>root</span><b className="ops-tool-mono">{model.root}</b></span>}
          {model.detailsRef !== undefined && <span className="ops-result-chip"><span>detailsRef</span><b className="ops-tool-mono">{model.detailsRef}</b></span>}
          {model.bytes !== undefined && <span className="ops-result-chip"><span>bytes</span><b className="ops-tool-mono">{model.bytes}</b></span>}
        </div>
      )}
      {model.operations.length > 0 && (
        <div className="ops-batch-ops">
          <div className="ops-result-items-label">{t('batch.operations')}</div>
          <ol className="ops-batch-list">
            {model.operations.map((operation, index) => (
              <li key={index} className="ops-batch-op">
                <span className="ops-batch-op-index">{index + 1}</span>
                <span className="ops-chip ops-batch-op-kind">{operation.op}</span>
                <span className="ops-batch-op-path">{operation.fromDisplay}</span>
                {operation.toDisplay !== undefined && <><span className="ops-fileop-arrow" aria-hidden>→</span><span className="ops-batch-op-path">{operation.toDisplay}</span></>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function DiscoveryCard({ model, t }: { model: DiscoveryCardModel; t: Translate }) {
  return (
    <div className="ops-card ops-discovery-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        {model.status !== undefined && <span className="ops-chip" data-tone={model.error === true ? 'error' : 'ok'}>{model.status}</span>}
        {model.query !== undefined && model.query !== '' && <code className="ops-discovery-query">{model.query}</code>}
      </Head>
      {model.message !== undefined && model.message !== '' && <p className="ops-discovery-message">{model.message}</p>}
      {model.activated.length > 0 && (
        <div className="ops-discovery-group">
          <span className="ops-discovery-label">{t('discover.activated')}</span>
          <div className="ops-chip-list">{model.activated.map(name => <span key={name} className="ops-chip ops-chip-accent ops-tool-mono">{name}</span>)}</div>
        </div>
      )}
      {model.alreadyActive.length > 0 && (
        <div className="ops-discovery-group">
          <span className="ops-discovery-label">{t('discover.active')}</span>
          <div className="ops-chip-list">{model.alreadyActive.map(name => <span key={name} className="ops-chip ops-tool-mono">{name}</span>)}</div>
        </div>
      )}
      {model.matches.length > 0 && (
        <div className="ops-discovery-group">
          <span className="ops-discovery-label">{t('discover.matches')}</span>
          <ul className="ops-card-list">
            {model.matches.map((match, index) => (
              <li key={index} className="ops-discovery-match">
                <div className="ops-discovery-match-head">
                  <strong className="ops-tool-mono">{match.name ?? match.id ?? '—'}</strong>
                  {match.id !== undefined && <span className="ops-chip ops-tool-mono">{match.id}</span>}
                  {match.executor !== undefined && <span className="ops-chip">{match.executor}</span>}
                </div>
                {match.description !== undefined && <p className="ops-discovery-desc">{match.description}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {model.selected !== undefined && (
        <div className="ops-discovery-selected">
          <span className="ops-chip ops-chip-accent">{t('discover.selected')}</span>
          <strong className="ops-tool-mono">{model.selected.tool ?? model.selected.name ?? model.selected.id ?? '—'}</strong>
          {model.selected.id !== undefined && <span className="ops-chip ops-tool-mono">{model.selected.id}</span>}
          {model.selected.executor !== undefined && <span className="ops-chip">{model.selected.executor}</span>}
          {model.selected.description !== undefined && <p className="ops-discovery-desc">{model.selected.description}</p>}
        </div>
      )}
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function SdkCard({ model, t }: { model: SdkCardModel; t: Translate }) {
  return (
    <div className="ops-card ops-sdk-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        {model.status !== undefined && <span className="ops-chip" data-tone={model.error === true ? 'error' : 'ok'}>{model.status}</span>}
        <span className="ops-discovery-label">{t('sdk.loaded')}</span>
      </Head>
      <div className="ops-sdk-tools">
        {model.tools.length === 0
          ? <span className="ops-card-muted">{t('sdk.empty')}</span>
          : model.tools.map(name => <span key={name} className="ops-chip ops-chip-accent ops-tool-mono">{name}</span>)}
      </div>
      <Foot>{model.note ?? t('note.nextTurn')}</Foot>
    </div>
  )
}

export function ToolInfoCard({ model, t }: { model: ToolInfoCardModel; t: Translate }) {
  return (
    <div className="ops-card ops-toolinfo-card" data-error={model.error === true ? '' : undefined}>
      <Head>
        <strong className="ops-card-title ops-tool-mono">{model.name ?? model.id ?? t('toolInfo.unknown')}</strong>
        {model.executor !== undefined && <span className="ops-chip">{model.executor}</span>}
        {model.id !== undefined && <span className="ops-chip ops-tool-mono">{model.id}</span>}
      </Head>
      <div className="ops-toolinfo-desc">
        <div className="ops-discovery-label">{t('toolInfo.description')}</div>
        <p>{model.description !== undefined && model.description !== '' ? model.description : t('toolInfo.noDescription')}</p>
      </div>
      {model.note !== undefined && <Foot>{model.note}</Foot>}
    </div>
  )
}

export function StatusCard({ model, t }: { model: StatusCardModel; t: Translate }) {
  return (
    <div className="ops-card ops-status-card2" data-error={model.error === true ? '' : undefined}>
      <Head>
        {model.preset !== undefined && <span className="ops-chip ops-chip-accent">{model.preset}</span>}
        {model.state !== undefined && <span className="ops-chip" data-tone={model.error === true ? 'error' : 'ok'}>{model.state}</span>}
        <span className="ops-chip">{t('status.tools', { count: model.tools.length })}</span>
      </Head>
      {model.tools.length > 0 && (
        <div className="ops-status-tools">
          <span className="ops-discovery-label">{t('status.visible')}</span>
          <div className="ops-chip-list">{model.tools.map(tool => <span key={tool} className="ops-chip ops-tool-mono">{tool}</span>)}</div>
        </div>
      )}
      {model.issues.length > 0 && (
        <div className="ops-status-issues">
          <span className="ops-discovery-label">{t('status.issues')}</span>
          <ul>{model.issues.map((issue, index) => <li key={index} className="ops-tool-mono">{issue}</li>)}</ul>
        </div>
      )}
      {model.external.length > 0 && (
        <div className="ops-status-external">
          <span className="ops-discovery-label">{t('status.external')}</span>
          <div className="ops-chip-list">{model.external.map(entry => <span key={entry.name} className="ops-chip ops-tool-mono">{entry.name} · {entry.state}</span>)}</div>
        </div>
      )}
    </div>
  )
}
