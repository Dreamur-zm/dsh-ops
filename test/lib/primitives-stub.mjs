/** React-only stand-ins for the shared UI primitives, used by tool-card DOM tests. */
import { createElement as h } from 'react'

const icon = name => function Icon() { return h('span', { 'data-icon': name, 'aria-hidden': true }) }
export const IconApiOutlineRegular = icon('api')
export const IconBrowseOutlineRegular = icon('browse')
export const IconSearchOutlineRegular = icon('search')
export const IconEditOutlineRegular = icon('edit')
export const IconCopyOutlineRegular = icon('copy')
export const IconTrashOutlineRegular = icon('trash')
export const IconFilesDiffOutlineRegular = icon('diff')
export const IconDeliverDocRegular = icon('doc')
export const IconFlatListOutlineRegular = icon('list')
export const IconInfoOutlineRegular = icon('info')
export const IconCheckCircleOutlineRegular = icon('status')
export const IconChecklistOutlineRegular = icon('catalog')

export function DisclosureRow({ icon, title, open, expandable, onToggle, collapsedContent, children, rowClassName, titleClassName }) {
  // The real disclosure row is a non-button row container so file links can live inside it.
  return h('div', { className: rowClassName, 'data-open': open ? 'true' : undefined },
    h('div', { role: 'button', tabIndex: 0, 'aria-expanded': expandable ? open : undefined,
      onClick: expandable ? onToggle : undefined, onKeyDown: event => { if (expandable && (event.key === 'Enter' || event.key === ' ')) onToggle() } },
      icon, h('span', { className: titleClassName }, title), collapsedContent),
    open ? children : null)
}

export function TextShimmer({ children, className }) { return h('span', { className }, children) }
export function Tag({ children, className }) { return h('span', { className, 'data-tag': '' }, children) }
export function InspectButton({ label, onClick, className }) { return h('button', { type: 'button', className, onClick }, label) }
export function TerminalBlock(props) {
  return h('div', { 'data-terminal': '', 'data-running': props.running ? 'true' : undefined, className: props.className },
    h('span', { 'data-command': '' }, props.command), h('pre', { 'data-output': '' }, props.output ?? ''))
}
export function DiffBlock({ diffs, className }) {
  return h('div', { 'data-diff': '', 'data-path': diffs.map(diff => diff.path).join(','), className },
    diffs.map((diff, index) => h('div', { key: index }, `${diff.oldText ?? ''}|${diff.newText}`)))
}
export function ReadBlock({ label, lines, className }) {
  return h('div', { 'data-read': '', className }, h('span', { 'data-label': '' }, label),
    lines.map((line, index) => h('div', { key: index }, `${line.number} | ${line.text}`)))
}
export function SearchBlock(props) {
  const body = props.kind === 'paths'
    ? props.paths.join('\n')
    : props.files.map(file => `${file.path}: ${file.matches.map(match => `${match.lineNumber}:${match.line}`).join(', ')}`).join('\n')
  return h('div', { 'data-search': props.kind, className: props.className }, body)
}
export function diffTotals(diffs) {
  let added = 0
  let removed = 0
  for (const diff of diffs) {
    const before = new Map()
    for (const line of (diff.oldText ?? '').split('\n')) before.set(line, (before.get(line) ?? 0) + 1)
    for (const line of diff.newText.split('\n')) {
      const left = before.get(line) ?? 0
      if (left > 0) before.set(line, left - 1)
      else added++
    }
    for (const left of before.values()) removed += left
  }
  return { added, removed }
}
export function languageForPath() { return undefined }
