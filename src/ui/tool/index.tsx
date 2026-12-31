/** Register one keyed toolview per OPS tool in the browser half of the bundle. */
import { useMemo, type ReactNode } from 'react'
import type { ToolViewProps } from './types.js'
import { buildRowModel, OPS_TOOLVIEW_KEYS } from './models/index.js'
import { OpsToolRow } from './components/OpsToolRow.js'
import { TOOL_NS } from './locales.js'

/** Minimal faces of the host Client services this registration needs. */
export interface ToolViewClientContext {
  slots: {
    inject(name: string, callback: () => Iterable<unknown> | unknown): void
    register(options: { name: string; key: string; locale: string }, component: (props: ToolViewProps) => ReactNode): unknown
  }
}

/** One component serves every key: the resolved wire name selects the family and card. */
export function OpsToolView(props: ToolViewProps): ReactNode {
  const { toolName, block, cwd, home, t, inspect, openFile, useDisclosure } = props
  const model = useMemo(() => buildRowModel(toolName, block, { cwd, home, t }), [toolName, block, cwd, home, t])
  return <OpsToolRow model={model} t={t} useDisclosure={useDisclosure} inspect={inspect} openFile={openFile} />
}

/** Mount the dictionaries and request the keyed slot registrations. */
export function applyToolViews(ctx: ToolViewClientContext): void {
  // Copy lives in the shared `dshOps` namespace: the caller registers the merged dictionary.
  ctx.slots.inject('tool.call.toolview', function* () {
    for (const key of OPS_TOOLVIEW_KEYS) {
      yield ctx.slots.register({ name: 'tool.call.toolview', key, locale: TOOL_NS }, OpsToolView)
    }
  })
}
