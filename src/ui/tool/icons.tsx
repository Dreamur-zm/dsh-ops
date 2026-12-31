/** Purpose-built OPS glyphs: one 16px stroke icon per tool, never the official tool glyphs. */
import type { ReactNode } from 'react'
import type { IconName } from './types.js'

const WRENCH = 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'

const FRAME = { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

function Wrench({ transform }: { transform: string }) {
  return <path d={WRENCH} transform={transform} />
}

const GLYPHS: Record<IconName, ReactNode> = {
  bash: (
    <>
      <rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.8" />
      <path d="M4.4 6.2 6.8 8 4.4 9.8" />
      <path d="M8.4 10h3.2" />
    </>
  ),
  read: (
    <>
      <path d="M3.2 1.8h6l3.6 3.6v8.8H3.2z" />
      <path d="M9.2 1.8v3.6h3.6" />
      <path d="M5.3 8h5.2M5.3 10.2h5.2M5.3 12.4h3.5" />
    </>
  ),
  readFiles: (
    <>
      <path d="M5.2 3V1.9h4.9l3 3v7.3h-1.3" />
      <path d="M2.6 4h6l2.8 2.8V14H2.6z" />
      <path d="M8.6 4v2.8h2.8" />
      <path d="M4.4 8.6h4.4M4.4 10.6h4.4M4.4 12.2h2.6" />
    </>
  ),
  glob: (
    <>
      <path d="M1.8 4.2A1.2 1.2 0 0 1 3 3h3l1.4 1.4H13a1.2 1.2 0 0 1 1.2 1.2v6.2A1.2 1.2 0 0 1 13 13H3a1.2 1.2 0 0 1-1.2-1.2z" />
      <path d="M8 6.6v3.8M6.4 7.4l3.2 2.2M9.6 7.4 6.4 9.6" />
    </>
  ),
  grep: (
    <>
      <path d="M2.2 3.6h11.4M2.2 6.4h7.2M2.2 9.2h5.6" />
      <circle cx="10.6" cy="10.6" r="2.5" />
      <path d="M12.5 12.5 14.3 14.3" />
    </>
  ),
  write: (
    <>
      <path d="M3 1.8h6l3.8 3.8V14H3z" />
      <path d="M9 1.8V5.6h3.8" />
      <path d="M6.2 9.6h3.6M8 7.8v3.6" />
    </>
  ),
  edit: (
    <>
      <path d="M2.8 1.8h6l3.4 3.4v6.2H2.8z" />
      <path d="M8.8 1.8v3.4h3.4" />
      <path d="M8.2 12.9 12.8 8.3l1.6 1.6-4.6 4.6-2 .4z" />
    </>
  ),
  replace: (
    <>
      <rect x="1.6" y="3.2" width="5.2" height="3.2" rx="0.8" />
      <rect x="9.2" y="9.6" width="5.2" height="3.2" rx="0.8" />
      <path d="M7.4 4.8h5.6M11.5 3.5l1.5 1.3-1.5 1.3" />
      <path d="M8.6 11.2H3M4.5 9.9 3 11.2l1.5 1.3" />
    </>
  ),
  copy: (
    <>
      <path d="M5.2 2h7.2a1.4 1.4 0 0 1 1.4 1.4v8.2" />
      <rect x="2.2" y="4.6" width="8.8" height="9.4" rx="1.4" />
    </>
  ),
  move: (
    <>
      <rect x="2.2" y="4.4" width="8.6" height="9.4" rx="1.4" />
      <path d="M6.4 10.2 13.2 3.4M9.8 3.4h3.6v3.6" />
    </>
  ),
  remove: (
    <>
      <path d="M3 1.8h6l3.8 3.8V14H3z" />
      <path d="M9 1.8V5.6h3.8" />
      <path d="M5.8 9.6h4.4" />
    </>
  ),
  compare: (
    <>
      <rect x="1.8" y="2.4" width="5" height="11.2" rx="1" />
      <rect x="9.2" y="2.4" width="5" height="11.2" rx="1" />
      <path d="M3.4 5.4h1.8M10.8 5.4h1.8M11.7 4.5v1.8M3.4 8.8h1.8M10.8 8.8h1.8M3.4 11.4h1.8M10.8 11.4h1.8" />
    </>
  ),
  stat: (
    <>
      <rect x="2" y="2.4" width="12" height="11.6" rx="1.8" />
      <path d="M4.8 12.2V9.8M8 12.2V7.2M11.2 12.2V5" />
    </>
  ),
  table: (
    <>
      <rect x="2" y="2.6" width="12" height="10.8" rx="1.4" />
      <path d="M2 5.8h12M2 9h12M6 5.8v7.6M10 5.8v7.6" />
    </>
  ),
  docx: (
    <>
      <path d="M3 1.8h6l3.8 3.8V14H3z" />
      <path d="M9 1.8V5.6h3.8" />
      <path d="M4.9 8 5.9 11.4 7.3 8.7 8.7 11.4 9.7 8" strokeWidth="1.05" />
    </>
  ),
  pdf: (
    <>
      <path d="M2.4 1.8h6.8l3.8 3.8V14H2.4z" />
      <path d="M9.2 1.8v3.8h3.8" />
      <text x="3.2" y="11.6" fontSize="4.4" fontWeight="700" fill="currentColor" stroke="none" letterSpacing="-0.25">PDF</text>
    </>
  ),
  result: (
    <>
      <ellipse cx="8" cy="4" rx="5" ry="1.9" />
      <path d="M3 4v8M13 4v8" />
      <path d="M3 8a5 1.9 0 0 0 10 0M3 12a5 1.9 0 0 0 10 0" />
    </>
  ),
  batch: (
    <>
      <rect x="2" y="2.8" width="2.4" height="2.4" rx="0.6" />
      <rect x="2" y="6.8" width="2.4" height="2.4" rx="0.6" />
      <rect x="2" y="10.8" width="2.4" height="2.4" rx="0.6" />
      <path d="M5.9 4h7.9M5.9 8h7.9M5.9 12h7.9M2.6 4.1l.6.6 1-1.1M2.6 8.1l.6.6 1-1.1" />
    </>
  ),
  discover: (
    <>
      <Wrench transform="translate(-0.6 -0.5) scale(0.5)" />
      <circle cx="12" cy="12" r="2.3" strokeWidth="1.2" />
      <path d="M13.7 13.7 15 15" strokeWidth="1.35" />
    </>
  ),
  loadSdk: (
    <>
      <Wrench transform="translate(-0.6 0.9) scale(0.5)" />
      <path d="M12.6 2.2v3M11.1 3.7h3" strokeWidth="1.4" />
    </>
  ),
  toolInfo: (
    <>
      <Wrench transform="translate(-0.6 -0.4) scale(0.5)" />
      <circle cx="12" cy="12" r="2.5" strokeWidth="1.2" />
      <path d="M12 11.2v2.2" strokeWidth="1.3" />
      <circle cx="12" cy="9.9" r="0.35" fill="currentColor" stroke="none" />
    </>
  ),
  status: (
    <>
      <Wrench transform="translate(-0.6 0.9) scale(0.5)" />
      <circle cx="12.5" cy="3.4" r="2.5" strokeWidth="1.2" />
      <path d="M11.4 3.4l.8.8 1.5-1.7" strokeWidth="1.25" />
    </>
  ),
  catalog: (
    <>
      <rect x="3" y="2.6" width="10" height="11.4" rx="1.4" />
      <rect x="5.6" y="1.6" width="4.8" height="2" rx="0.8" />
      <path d="M5.4 6.4h5.2M5.4 8.8h5.2M5.4 11.2h3.6" />
    </>
  ),
}

/** Render the purpose-built glyph for one OPS tool. */
export function ToolIcon({ name }: { name: IconName }) {
  return <svg {...FRAME}>{GLYPHS[name]}</svg>
}
