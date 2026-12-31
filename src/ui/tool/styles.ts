/**
 * Styles for the OPS tool cards. Adapted from the official tool row and details cards
 * (dsh-client-ui-tool) so both use the same row rhythm, tokens and card surfaces.
 * Only host theme tokens are used; no hex fallbacks.
 */
export const TOOL_CSS = `
.ops-tool-root { display:flex; flex-direction:column; }
.ops-tool-leading { flex-shrink:0; }
.ops-tool-title { font-weight:400; }
.ops-tool-sep { flex:none; width:2px; height:2px; border-radius:1px; margin:0 8px; background:var(--dsw-alias-label-caption); }
.ops-tool-summary { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--dsh-content-font-size-secondary,13px); line-height:calc(24px + var(--dsh-content-font-delta,0px)); }
.ops-tool-summary-suffix { flex:none; margin-left:4px; white-space:nowrap; font-size:var(--dsh-content-font-size-secondary,13px); line-height:calc(24px + var(--dsh-content-font-delta,0px)); }
.ops-tool-diff-stat { margin-left:10px; font-family:var(--ds-font-family-code); font-size:calc(var(--dsh-content-font-size-secondary,13px) - 2px); transform:translateY(.5px); }
.ops-tool-row[aria-expanded='true'] .ops-tool-diff-added { color:var(--dsw-alias-state-success-primary); }
.ops-tool-row[aria-expanded='true'] .ops-tool-diff-removed { color:var(--dsw-alias-state-error-primary); }
@media(hover:hover) {
  .ops-tool-row:hover .ops-tool-diff-added { color:var(--dsw-alias-state-success-primary); }
  .ops-tool-row:hover .ops-tool-diff-removed { color:var(--dsw-alias-state-error-primary); }
}
.ops-tool-file-link { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin:0; padding:0; border:none; background:none; font:inherit; text-align:left; font-size:var(--dsh-content-font-size-secondary,13px); line-height:calc(24px + var(--dsh-content-font-delta,0px)); color:inherit; text-decoration:underline dotted; text-decoration-color:currentColor; text-decoration-thickness:1px; text-underline-offset:3px; cursor:pointer; }
.ops-tool-summary-error { color:var(--dsw-alias-state-error-primary); }
.ops-tool-summary-stopped { color:var(--dsw-alias-state-warn-label); }
.ops-tool-exit-badge { flex:none; margin-left:8px; gap:5px; }
.ops-tool-exit-dot { flex:none; width:4px; height:4px; border-radius:50%; corner-shape:round; background:var(--dsw-alias-state-error-primary); }
.ops-tool-body-wrap { display:flex; flex-direction:column; }
.ops-tool-details-wrap { position:relative; }
.ops-tool-details-wrap .ops-tool-details-inspect { position:absolute; top:12px; right:12px; margin:0; }
.ops-tool-terminal { --dsl-terminal-font:var(--dsw-font-markdown-code-block-small); --dsl-terminal-line-height:18px; --dsl-terminal-output-max-height:224px; --dsl-terminal-command-whitespace:pre-wrap; margin:4px 0 4px 4px; border:.5px solid var(--dsw-alias-border-l1); }
.ops-tool-diff, .ops-tool-read, .ops-tool-search, .ops-tool-details { margin:4px 0 4px 4px; }
.ops-tool-search-recovery { margin:4px 0 4px 4px; white-space:pre-wrap; overflow-wrap:anywhere; font:var(--dsw-font-xs-13); color:var(--dsw-alias-label-tertiary); }
.ops-tool-details-link { display:inline; margin:0; padding:0; border:none; background:none; font:inherit; color:inherit; text-align:start; text-decoration:underline dotted; text-decoration-color:currentColor; text-decoration-thickness:1px; text-underline-offset:3px; cursor:pointer; white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-tool-details-link:hover { color:var(--dsw-alias-label-primary); }
.ops-tool-io-card { display:grid; grid-template-columns:max-content minmax(0,1fr); column-gap:14px; margin:4px 0 4px 4px; border:.5px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-lg); background:var(--dsw-alias-markdown-code-block); font:var(--dsw-font-markdown-code-block-small); }
.ops-tool-io-section { display:grid; grid-column:1 / -1; grid-template-columns:subgrid; align-items:baseline; padding:12px 16px; max-height:150px; overflow-y:auto; }
.ops-tool-io-section::-webkit-scrollbar-thumb { border:2px solid transparent; background-clip:padding-box; border-radius:var(--dsw-radius-sm); }
.ops-tool-io-section::-webkit-scrollbar-track { margin:6px 0; }
.ops-tool-io-label { position:sticky; top:0; align-self:start; color:var(--dsw-alias-label-caption); -webkit-user-select:none; user-select:none; }
.ops-tool-io-divider { grid-column:1 / -1; height:.5px; background:var(--dsw-alias-border-l2); }
.ops-tool-io-text { min-width:0; white-space:pre-wrap; word-break:break-word; color:var(--dsw-alias-label-secondary); }
.ops-tool-io-text[data-error] { color:var(--dsw-alias-state-error-primary); }
.ops-tool-visually-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; -webkit-user-select:none; user-select:none; }

/* Details / receipt card, sharing the official ToolDetails surface. */
.ops-tool-details { border:.5px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-lg); background:var(--dsw-alias-markdown-code-block); color:var(--dsw-alias-label-secondary); font:var(--dsw-font-xs-13); overflow:hidden; }
.ops-tool-details[data-inspect] .ops-tool-details-caption,
.ops-tool-details[data-inspect] .ops-tool-pairs,
.ops-tool-details[data-inspect] .ops-tool-details-item,
.ops-tool-details[data-inspect] .ops-tool-details-raw,
.ops-tool-details[data-inspect] .ops-tool-details-note { padding-inline-end:88px; }
.ops-tool-details-caption { padding:10px 14px 4px; color:var(--dsw-alias-label-caption); font-size:12px; }
.ops-tool-pairs { display:grid; grid-template-columns:max-content minmax(0,1fr); align-items:baseline; column-gap:14px; row-gap:6px; margin:0; padding:12px 14px; max-height:320px; overflow-y:auto; }
.ops-tool-pair-label { color:var(--dsw-alias-label-caption); font-size:12px; white-space:nowrap; }
.ops-tool-pair-value { margin:0; min-width:0; white-space:pre-wrap; overflow-wrap:anywhere; color:var(--dsw-alias-label-secondary); }
.ops-tool-pair-value[data-error], .ops-tool-details[data-error] .ops-tool-pair-value { color:var(--dsw-alias-state-error-primary); }
.ops-tool-mono { font-family:var(--ds-font-family-code); }
.ops-tool-details-list { list-style:none; margin:0; padding:0; max-height:320px; overflow-y:auto; }
.ops-tool-details-item { display:flex; align-items:baseline; gap:12px; margin:0; padding:10px 14px; }
.ops-tool-pairs + .ops-tool-details-list { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-tool-details-item + .ops-tool-details-item { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-tool-details-text { flex:1 1 auto; min-width:0; white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-tool-details-item[data-tone='error'] .ops-tool-details-text { color:var(--dsw-alias-state-error-primary); }
.ops-tool-details-item[data-tone='muted'] .ops-tool-details-text { color:var(--dsw-alias-label-tertiary); }
.ops-tool-details-item[data-tone='ok'] .ops-tool-details-text { color:var(--dsw-alias-label-secondary); }
.ops-tool-details-meta { flex:none; max-width:55%; margin-inline-start:auto; color:var(--dsw-alias-label-caption); font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ops-tool-details-raw { margin:0; padding:12px 14px; max-height:320px; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere; font:var(--dsw-font-markdown-code-block-small); color:var(--dsw-alias-label-secondary); }
.ops-tool-details-raw[data-error], .ops-tool-details[data-error] .ops-tool-details-raw { color:var(--dsw-alias-state-error-primary); }
.ops-tool-details-note { margin:0; padding:8px 14px 10px; color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:1.5; white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-tool-pairs + .ops-tool-details-note, .ops-tool-details-list + .ops-tool-details-note, .ops-tool-details-raw + .ops-tool-details-note { border-top:.5px solid var(--dsw-alias-border-l2); }

/* Purpose-built content cards (table, document, comparison, replace, file ops, stat, result, batch, discovery, SDK, status). */
.ops-card { margin:4px 0 4px 4px; border:.5px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-lg); background:var(--dsw-alias-markdown-code-block); color:var(--dsw-alias-label-secondary); font:var(--dsw-font-xs-13); overflow:hidden; }
.ops-card[data-error] { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); }
.ops-card-head { display:flex; align-items:center; flex-wrap:wrap; gap:6px 8px; padding:8px 12px; border-bottom:.5px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:1.5; }
.ops-card-title { color:var(--dsw-alias-label-secondary); font-size:13px; min-width:0; overflow-wrap:anywhere; }
.ops-card-foot { display:flex; flex-wrap:wrap; justify-content:space-between; gap:4px 12px; padding:8px 12px; border-top:.5px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-tertiary); font-size:12px; line-height:1.5; white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-card-muted { color:var(--dsw-alias-label-tertiary); font-size:12px; }
.ops-chip { display:inline-flex; align-items:center; flex:none; max-width:100%; padding:1px 7px; border-radius:999px; background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-secondary); font-size:11px; line-height:18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ops-chip-accent { background:color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--dsw-alias-label-tertiary)) 14%, transparent); color:var(--dsw-alias-label-primary); }
.ops-chip[data-tone='ok'] { color:var(--dsw-alias-state-success-primary); background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
.ops-chip[data-tone='warn'] { color:var(--dsw-alias-state-warn-label); background:color-mix(in srgb, var(--dsw-alias-state-warn-label) 12%, transparent); }
.ops-chip[data-tone='error'] { color:var(--dsw-alias-state-error-primary); background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.ops-chip-list { display:flex; flex-wrap:wrap; gap:5px; min-width:0; }
.ops-card-list { list-style:none; margin:0; padding:0; max-height:280px; overflow-y:auto; }
.ops-card-row { display:flex; align-items:center; gap:8px; padding:7px 12px; min-width:0; }
.ops-card-row + .ops-card-row { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-card-row .ops-card-path { flex:1 1 auto; min-width:0; display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:start; font:var(--dsw-font-markdown-code-block-small); }
.ops-card-path { color:var(--dsw-alias-label-secondary); font:var(--dsw-font-markdown-code-block-small); }
button.ops-card-path { color:inherit; }

/* CSV / TSV grid */
.ops-table-scroll { max-height:300px; overflow:auto; }
.ops-table { width:100%; border-collapse:separate; border-spacing:0; font:var(--dsw-font-markdown-code-block-small); color:var(--dsw-alias-label-secondary); }
.ops-table th, .ops-table td { padding:5px 10px; border-bottom:.5px solid var(--dsw-alias-border-l2); text-align:left; vertical-align:top; white-space:nowrap; max-width:320px; overflow:hidden; text-overflow:ellipsis; }
.ops-table th { position:sticky; top:0; z-index:1; background:var(--dsw-alias-markdown-code-block); color:var(--dsw-alias-label-tertiary); font-weight:600; }
.ops-table tbody tr:last-child td { border-bottom:none; }
.ops-table .ops-table-rownum { width:1%; color:var(--dsw-alias-label-caption); text-align:right; user-select:none; border-right:.5px solid var(--dsw-alias-border-l2); }
.ops-table td.ops-table-rownum { position:sticky; left:0; background:var(--dsw-alias-markdown-code-block); }

/* DOCX paragraphs */
.ops-docx-body { max-height:320px; overflow-y:auto; }
.ops-docx-para { display:grid; grid-template-columns:max-content minmax(0,1fr); gap:10px; padding:9px 12px; }
.ops-docx-para + .ops-docx-para { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-docx-gutter { min-width:2ch; text-align:right; color:var(--dsw-alias-label-caption); font:var(--dsw-font-markdown-code-block-small); user-select:none; }
.ops-docx-textwrap { min-width:0; }
.ops-docx-coord { margin-bottom:4px; }
.ops-docx-text { margin:0; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.75; white-space:pre-wrap; overflow-wrap:anywhere; }

/* PDF pages */
.ops-pdf-body { display:flex; flex-direction:column; gap:8px; padding:10px; max-height:340px; overflow-y:auto; background:color-mix(in srgb, var(--dsw-alias-bg-layer-3) 55%, transparent); }
.ops-pdf-page { border:.5px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-3); overflow:hidden; }
.ops-pdf-pagehead { display:flex; align-items:center; gap:8px; padding:6px 12px; border-bottom:.5px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-tertiary); font-size:11px; letter-spacing:.03em; text-transform:uppercase; }
.ops-pdf-page-label { font-weight:600; }
.ops-pdf-text { padding:10px 14px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; max-height:200px; overflow-y:auto; }

/* Read-only comparison */
.ops-compare-card { padding:0; }
.ops-compare-stats { margin-inline-start:auto; font:var(--dsw-font-markdown-code-block-small); }
.ops-compare-added { color:var(--dsw-alias-state-success-primary); }
.ops-compare-removed { color:var(--dsw-alias-state-error-primary); }
.ops-compare-body { padding:0; }
.ops-compare-card .ops-compare-diff { margin:0; border:none; border-radius:0; }
.ops-compare-card .ops-card-foot { background:color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--dsw-alias-label-tertiary)) 6%, transparent); }

/* Search-and-replace */
.ops-replace-flow { display:flex; align-items:center; gap:10px; padding:12px; flex-wrap:wrap; }
.ops-replace-old, .ops-replace-new { min-width:0; max-width:100%; padding:5px 9px; border-radius:var(--dsw-radius-sm); font:var(--dsw-font-markdown-code-block-small); white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-replace-old { color:var(--dsw-alias-state-error-primary); background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.ops-replace-new { color:var(--dsw-alias-state-success-primary); background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 13%, transparent); }
.ops-replace-arrow { flex:none; color:var(--dsw-alias-label-tertiary); font-size:15px; line-height:1; }
.ops-replace-card .ops-card-list, .ops-fileop-card .ops-card-list { border-top:.5px solid var(--dsw-alias-border-l2); }

/* Copy / move / remove flow */
.ops-fileop-flow { display:flex; align-items:stretch; gap:8px; padding:12px; flex-wrap:wrap; }
.ops-fileop-node { display:flex; flex-direction:column; gap:3px; min-width:0; flex:1 1 150px; padding:8px 10px; border:.5px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-3); }
.ops-fileop-dest { border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, var(--dsw-alias-border-l2)); }
.ops-fileop-tag { color:var(--dsw-alias-label-caption); font-size:11px; }
.ops-fileop-node .ops-card-path { white-space:normal; overflow-wrap:anywhere; }
.ops-fileop-arrow { align-self:center; flex:none; color:var(--dsw-alias-label-tertiary); font-size:15px; }

/* File stat dashboard */
.ops-stat-tiles { display:grid; grid-template-columns:repeat(auto-fit, minmax(96px, 1fr)); gap:8px; padding:10px 12px; }
.ops-stat-tile { display:flex; flex-direction:column; gap:2px; padding:8px 10px; border-radius:var(--dsw-radius-md); background:var(--dsw-alias-bg-layer-3); min-width:0; }
.ops-stat-tile > span { color:var(--dsw-alias-label-caption); font-size:11px; }
.ops-stat-tile > strong { color:var(--dsw-alias-label-primary); font:var(--dsw-font-markdown-code-block-small); font-weight:600; overflow-wrap:anywhere; }
.ops-stat-details { margin:0; padding:4px 12px 10px; display:flex; flex-direction:column; gap:6px; }
.ops-stat-detail { display:grid; grid-template-columns:max-content minmax(0,1fr); align-items:baseline; column-gap:14px; }
.ops-stat-detail dt { color:var(--dsw-alias-label-caption); font-size:12px; white-space:nowrap; }
.ops-stat-detail dd { margin:0; min-width:0; color:var(--dsw-alias-label-secondary); overflow-wrap:anywhere; }
.ops-stat-hash { word-break:break-all; font-size:11.5px; line-height:1.5; }

/* Stored result rows */
.ops-result-id { min-width:0; color:var(--dsw-alias-label-secondary); font:var(--dsw-font-markdown-code-block-small); white-space:normal; overflow-wrap:anywhere; }
.ops-result-chips { display:flex; flex-wrap:wrap; gap:6px; padding:10px 12px; }
.ops-result-chip { display:inline-flex; align-items:baseline; gap:5px; padding:2px 8px; border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-bg-layer-3); min-width:0; max-width:100%; }
.ops-result-chip > span { color:var(--dsw-alias-label-caption); font-size:11px; flex:none; }
.ops-result-chip > b { font-weight:500; color:var(--dsw-alias-label-secondary); overflow-wrap:anywhere; min-width:0; }
.ops-result-items { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-result-items-label, .ops-discovery-label { display:block; padding:8px 12px 2px; color:var(--dsw-alias-label-caption); font-size:11px; letter-spacing:.02em; }
.ops-result-pre { margin:0; padding:6px 12px 10px; max-height:260px; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere; font:var(--dsw-font-markdown-code-block-small); color:var(--dsw-alias-label-secondary); }

/* Batch operations */
.ops-batch-bar { height:5px; margin:10px 12px 0; border-radius:999px; background:var(--dsw-alias-border-l2); overflow:hidden; }
.ops-batch-bar > span { display:block; height:100%; border-radius:999px; background:var(--dsw-alias-state-success-primary); transition:width .2s ease; }
.ops-batch-bar > span[data-error] { background:var(--dsw-alias-state-warn-label); }
.ops-batch-ops { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-batch-list { list-style:none; margin:0; padding:2px 0 6px; max-height:240px; overflow-y:auto; }
.ops-batch-op { display:flex; align-items:center; gap:8px; padding:6px 12px; min-width:0; }
.ops-batch-op-index { flex:none; width:1.5em; text-align:right; color:var(--dsw-alias-label-caption); font-size:11px; }
.ops-batch-op-kind { flex:none; text-transform:lowercase; font-family:var(--ds-font-family-code); }
.ops-batch-op-path { min-width:0; font:var(--dsw-font-markdown-code-block-small); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

/* Discovery / SDK / tool info / status */
.ops-discovery-query { min-width:0; color:var(--dsw-alias-label-secondary); font:var(--dsw-font-markdown-code-block-small); overflow-wrap:anywhere; }
.ops-discovery-message { margin:0; padding:10px 12px; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow-wrap:anywhere; line-height:1.6; }
.ops-discovery-group { padding:2px 0 8px; }
.ops-discovery-group .ops-chip-list { padding:4px 12px 0; }
.ops-discovery-group > .ops-card-list { padding-top:4px; }
.ops-discovery-match { padding:8px 12px; }
.ops-discovery-match + .ops-discovery-match { border-top:.5px solid var(--dsw-alias-border-l2); }
.ops-discovery-match-head { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.ops-discovery-match-head strong { font-weight:600; color:var(--dsw-alias-label-primary); }
.ops-discovery-desc { margin:4px 0 0; color:var(--dsw-alias-label-tertiary); line-height:1.55; overflow-wrap:anywhere; }
.ops-discovery-selected { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:2px 12px 10px; padding:9px 10px; border:1px solid color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--dsw-alias-label-tertiary)) 35%, var(--dsw-alias-border-l2)); border-radius:var(--dsw-radius-md); background:color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--dsw-alias-label-tertiary)) 7%, transparent); }
.ops-discovery-selected strong { font-weight:600; color:var(--dsw-alias-label-primary); }
.ops-discovery-selected .ops-discovery-desc { flex-basis:100%; }
.ops-sdk-tools { display:flex; flex-wrap:wrap; gap:6px; padding:10px 12px; }
.ops-toolinfo-desc { padding:2px 0 10px; }
.ops-toolinfo-desc > .ops-discovery-label { padding-inline:12px; }
.ops-toolinfo-desc p { margin:4px 0 0; padding:0 12px; color:var(--dsw-alias-label-primary); line-height:1.7; white-space:pre-wrap; overflow-wrap:anywhere; }
.ops-status-tools, .ops-status-issues, .ops-status-external { padding:4px 0 8px; }
.ops-status-tools .ops-chip-list, .ops-status-external .ops-chip-list { padding:4px 12px 0; }
.ops-status-issues ul { margin:4px 0 0; padding:0 12px 0 28px; color:var(--dsw-alias-state-error-primary); }
.ops-status-issues li { margin:2px 0; overflow-wrap:anywhere; }
`
