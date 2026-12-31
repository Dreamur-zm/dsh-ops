/** Official ToolDetails-styled card for receipts, key-value facts, lists and raw rows. */
import { Fragment } from 'react'
import type { DetailsModel } from '../types.js'

export function DetailsCard({ details, inspect, openFile }: { details: DetailsModel; inspect?: boolean | undefined; openFile?: ((path: string) => void) | undefined }) {
  const hasPairs = details.pairs !== undefined && details.pairs.length > 0
  const hasRows = details.rows !== undefined && details.rows.length > 0
  const hasText = details.text !== undefined && details.text !== ''
  return (
    <div
      className="ops-tool-details"
      data-caption={details.caption !== undefined ? '' : undefined}
      data-error={details.error === true ? '' : undefined}
      data-inspect={inspect === true ? '' : undefined}
    >
      {details.caption !== undefined && details.caption !== '' && (
        <div className="ops-tool-details-caption">{details.caption}</div>
      )}
      {hasPairs && (
        <dl className="ops-tool-pairs">
          {details.pairs!.map((pair, index) => (
            <Fragment key={index}>
              <dt className="ops-tool-pair-label">{pair.label}</dt>
              <dd className={`ops-tool-pair-value${pair.mono === true ? ' ops-tool-mono' : ''}`} data-error={pair.error === true ? '' : undefined}>
                {pair.value}
              </dd>
            </Fragment>
          ))}
        </dl>
      )}
      {hasRows && (
        <ul className="ops-tool-details-list">
          {details.rows!.map((row, index) => (
            <li key={index} className="ops-tool-details-item" data-tone={row.tone}>
              <span className={`ops-tool-details-text${row.mono === true ? ' ops-tool-mono' : ''}`}>
                {row.openPath !== undefined && openFile !== undefined ? (
                  <button
                    type="button"
                    className="ops-tool-details-link"
                    onClick={(event) => { event.stopPropagation(); openFile(row.openPath!) }}
                  >{row.text}</button>
                ) : row.text}
              </span>
              {row.meta !== undefined && row.meta !== '' && (
                <span className="ops-tool-details-meta" title={row.meta}>{row.meta}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {hasText && (
        <pre className="ops-tool-details-raw" data-error={details.textError === true ? '' : undefined}>{details.text}</pre>
      )}
      {details.note !== undefined && details.note !== '' && (
        <p className="ops-tool-details-note">{details.note}</p>
      )}
    </div>
  )
}
