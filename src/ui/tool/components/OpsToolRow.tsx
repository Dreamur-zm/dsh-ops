/** Tool summary row and lazy expanded card, modeled on the official ToolRow / BashRow. */
import { memo, useMemo } from 'react'
import {
  DiffBlock, DisclosureRow, InspectButton, ReadBlock, SearchBlock, Tag, TerminalBlock, TextShimmer, diffTotals,
  languageForPath,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { RowModel, Translate } from '../types.js'
import { formatBody, isAbsolutePath } from '../models/shared.js'
import { diffBlockLabels, readBlockLabels, searchBlockLabels, terminalBlockLabels } from '../labels.js'
import { ToolIcon } from '../icons.js'
import { DetailsCard } from './DetailsCard.js'
import {
  BatchCard, CompareCard, DiscoveryCard, DocxCard, FileOpCard, PdfCard, ReplaceCard, ResultCard, SdkCard, StatCard,
  StatusCard, TableCard, ToolInfoCard,
} from './OpsCards.js'

export interface OpsToolRowProps {
  model: RowModel
  t: Translate
  useDisclosure: () => { expanded: boolean; toggle: () => void }
  inspect?: (() => void) | undefined
  openFile: (path: string, options?: { line?: number }) => void
}

function stateStatus(state: RowModel['state'], t: Translate): string | null {
  switch (state) {
    case 'preparing': return t('row.preparing')
    case 'running': return t('row.running')
    case 'error': return t('row.failed')
    case 'stopped': return t('row.stopped')
    default: return null
  }
}

function exitLabel(model: RowModel, t: Translate): string | null {
  if (model.card?.kind !== 'terminal') return null
  const terminal = model.card.terminal
  if (terminal.running === true) return null
  if (terminal.signal !== undefined && terminal.signal !== '') return t('terminal.signal', { signal: terminal.signal })
  if (terminal.exitCode === null) return t('terminal.noExitCode')
  if (terminal.exitCode !== undefined && terminal.exitCode !== 0) return t('terminal.exitCode', { code: terminal.exitCode })
  return null
}

export const OpsToolRow = memo(function OpsToolRow({ model, t, useDisclosure, inspect, openFile }: OpsToolRowProps) {
  const { expanded, toggle } = useDisclosure()
  const terminalLabels = useMemo(() => terminalBlockLabels(t), [t])
  const diffLabels = useMemo(() => diffBlockLabels(t), [t])
  const readLabels = useMemo(() => readBlockLabels(t), [t])
  const searchLabels = useMemo(() => searchBlockLabels(t), [t])
  const { state, card } = model
  const running = state === 'running' || state === 'preparing'
  const expandable = state !== 'preparing' && (model.bodyRaw !== undefined && model.bodyRaw !== null
    || model.output !== undefined && model.output !== null || card !== null)
  const open = expanded && expandable
  const exit = exitLabel(model, t)
  const settledCue = state === 'error' || state === 'stopped'
  const failureLine = state === 'error' && exit === null ? model.errorSummary ?? model.summary : null
  const summaryText = failureLine ?? model.summary
  const totals = !settledCue
    ? card?.kind === 'diff' ? diffTotals(card.diffs)
      : card?.kind === 'compare' ? { added: card.compare.added, removed: card.compare.removed }
        : null
    : null
  const suffix = settledCue ? null : model.summarySuffix ?? null
  const status = stateStatus(state, t)
  const fileLink = model.filePath !== undefined && openFile !== undefined && !settledCue && summaryText !== ''
    && (state === 'ok' || isAbsolutePath(model.filePath))
  const outputText = model.output ?? null
  const inputText = model.bodyRaw !== undefined && model.bodyRaw !== null ? formatBody(model.bodyRaw) : null

  const collapsedContent = summaryText !== '' && (
    <>
      <span className="ops-tool-sep" data-shimmer-decoration aria-hidden />
      {fileLink ? (
        <button
          type="button"
          className="ops-tool-file-link"
          onClick={(event) => {
            event.stopPropagation()
            openFile(model.filePath!, model.filePathLine === undefined ? undefined : { line: model.filePathLine })
          }}
          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') event.stopPropagation() }}
        >
          <TextShimmer>{summaryText}</TextShimmer>
        </button>
      ) : (
        <span className={`ops-tool-summary${state === 'error' && exit === null ? ' ops-tool-summary-error' : ''}${state === 'stopped' ? ' ops-tool-summary-stopped' : ''}`}>
          <TextShimmer>{summaryText}</TextShimmer>
        </span>
      )}
      {exit !== null && (
        <Tag tone="neutral" className="ops-tool-exit-badge">
          <span className="ops-tool-exit-dot" aria-hidden />
          {exit}
        </Tag>
      )}
      {suffix !== null && <TextShimmer className="ops-tool-summary-suffix">{suffix}</TextShimmer>}
      {totals !== null && (
        <TextShimmer className="ops-tool-summary-suffix ops-tool-diff-stat">
          <span className="ops-tool-diff-added">{`+${totals.added}`}</span>{' '}
          <span className="ops-tool-diff-removed">{`-${totals.removed}`}</span>
        </TextShimmer>
      )}
    </>
  )

  const cardBody = (() => {
    if (card === null) return null
    switch (card.kind) {
      case 'terminal':
        return (
          <TerminalBlock
            command={card.terminal.command}
            cwd={card.terminal.cwd}
            output={card.terminal.output}
            exitCode={card.terminal.exitCode}
            signal={card.terminal.signal}
            running={card.terminal.running}
            maxLines={Infinity}
            labels={terminalLabels}
            className="ops-tool-terminal"
          />
        )
      case 'diff':
        return <DiffBlock diffs={card.diffs} labels={diffLabels} maxLines={9} className="ops-tool-diff" />
      case 'compare':
        return <CompareCard model={card.compare} t={t} />
      case 'read':
        return (
          <>
            {card.sections.map((section, index) => (
              <ReadBlock
                key={index}
                label={section.label}
                lines={section.lines}
                totalLines={section.totalLines}
                lang={languageForPath(section.path ?? section.label)}
                labels={readLabels}
                maxLines={8}
                className="ops-tool-read"
              />
            ))}
          </>
        )
      case 'search':
        return (
          <>
            <SearchBlock {...card.search} labels={searchLabels} maxLines={8} className="ops-tool-search" />
            {card.search.recovery !== undefined && card.search.recovery !== '' && (
              <div className="ops-tool-search-recovery">{card.search.recovery}</div>
            )}
          </>
        )
      case 'table': return <TableCard model={card.table} t={t} />
      case 'docx': return <DocxCard model={card.docx} t={t} />
      case 'pdf': return <PdfCard model={card.pdf} t={t} />
      case 'replace': return <ReplaceCard model={card.replace} t={t} openFile={openFile} />
      case 'fileop': return <FileOpCard model={card.fileop} t={t} openFile={openFile} />
      case 'stat': return <StatCard model={card.stat} t={t} />
      case 'result': return <ResultCard model={card.result} t={t} />
      case 'batch': return <BatchCard model={card.batch} t={t} />
      case 'discovery': return <DiscoveryCard model={card.discovery} t={t} />
      case 'sdk': return <SdkCard model={card.sdk} t={t} />
      case 'toolInfo': return <ToolInfoCard model={card.toolInfo} t={t} />
      case 'status': return <StatusCard model={card.status} t={t} />
      case 'details':
        return (
          <>
            <DetailsCard details={card.details} inspect={inspect !== undefined} openFile={openFile} />
            {inspect !== undefined && (
              <InspectButton label={t('row.inspect')} onClick={inspect} className="ops-tool-details-inspect" />
            )}
          </>
        )
    }
  })()

  const expandedContent = open ? (
    <div className={`ops-tool-body-wrap${card?.kind === 'details' ? ' ops-tool-details-wrap' : ''}`}>
      {cardBody !== null ? cardBody : (
        (inputText !== null || outputText !== null) && (
          <div className="ops-tool-io-card">
            {inputText !== null && (
              <div className="ops-tool-io-section">
                <span className="ops-tool-io-label">{t('row.input')}</span>
                <span className="ops-tool-io-text">{inputText}</span>
              </div>
            )}
            {inputText !== null && outputText !== null && <span className="ops-tool-io-divider" aria-hidden />}
            {outputText !== null && (
              <div className="ops-tool-io-section">
                <span className="ops-tool-io-label">{t('row.output')}</span>
                <span className="ops-tool-io-text" data-error={state === 'error' ? '' : undefined}>{outputText}</span>
              </div>
            )}
          </div>
        )
      )}
      {inspect !== undefined && card?.kind !== 'details' && (
        <InspectButton label={t('row.inspect')} onClick={inspect} />
      )}
    </div>
  ) : undefined

  return (
    <div className="ops-tool-root" data-inspect-scope data-variant={model.variant} data-tool="ops" data-state={state}>
      {status !== null && <span className="ops-tool-visually-hidden">{status}</span>}
      <DisclosureRow
        rowClassName="ops-tool-row"
        leadingClassName="ops-tool-leading"
        titleClassName="ops-tool-title"
        icon={<ToolIcon name={model.icon} />}
        title={t(model.titleKey)}
        running={running}
        open={open}
        expandable={expandable}
        expandOnRowClick
        keepContentWhenOpen
        onToggle={toggle}
        collapsedContent={collapsedContent}
      >
        {expandedContent}
      </DisclosureRow>
    </div>
  )
})
