/** Row and terminal-card model for `ops_bash` (Native text and PTC JSON projections). */
import type { RowModel, ToolBlock, ToolViewProps } from '../types.js'
import {
  argText, argsOf, firstLine, isResult, linesOf, num, rawArgsOf, record, resultView, rowState, text,
} from './shared.js'

interface SplitMarkers {
  body: string
  exitCode?: number
  signal?: string
  failed: boolean
  timedOut: boolean
  cancelled: boolean
  /** Host failure/policy marker with no process exit status; the row falls back to IN/OUT. */
  hostFailure: boolean
  /** Most informative failure marker, preferred as the collapsed error summary. */
  reason?: string
}

const EXIT_MARKER = /^\[exit code: (\d+)\]\s*$/
const SIGNAL_MARKER = /^\[signal: ([^\]]+)\]\s*$/
const KILLED_MARKER = /^\[killed by signal: ([^\]]+)\]\s*$/
const TIMEOUT_MARKER = /^\[timed out after \d+ms\]\s*$/
const CANCELLED_MARKER = /^\[cancelled\]\s*$/
// `[APPROVAL_DENIED; effects: none; retry: never] ...`, `[sandbox: ...]`, `[stopped: ...]`,
// `[CODE: message nextAction]` and `[error: ...]` are reasons, not process status.
const REASON_MARKER = /^\[(?:error: |sandbox: |stopped: |[A-Z][A-Z0-9_]*(?:: |; effects: ))/

/** Trailing status markers the Native renderers append; the terminal card draws process status itself. */
function splitMarkers(output: string): SplitMarkers {
  const lines = linesOf(output)
  const split: SplitMarkers = { body: '', failed: false, timedOut: false, cancelled: false, hostFailure: false }
  while (lines.length > 0) {
    const last = lines[lines.length - 1]!
    const exit = EXIT_MARKER.exec(last)
    if (exit) {
      split.exitCode = Number(exit[1])
      if (split.exitCode !== 0) { split.failed = true; split.reason = last }
      lines.pop()
      continue
    }
    const sig = SIGNAL_MARKER.exec(last) ?? KILLED_MARKER.exec(last)
    if (sig) {
      split.signal = sig[1]
      split.failed = true
      split.reason = last
      lines.pop()
      continue
    }
    if (TIMEOUT_MARKER.test(last)) {
      split.timedOut = true
      split.failed = true
      split.reason = last
      lines.pop()
      continue
    }
    if (CANCELLED_MARKER.test(last)) {
      split.cancelled = true
      split.failed = true
      split.reason = last
      lines.pop()
      continue
    }
    if (REASON_MARKER.test(last)) {
      // Keep the reason marker in the body so the expanded IN/OUT fallback still explains it.
      split.failed = true
      split.reason = last
      if (split.exitCode === undefined && split.signal === undefined && !split.timedOut && !split.cancelled) split.hostFailure = true
      break
    }
    break
  }
  split.body = lines.join('\n')
  return split
}

function shellModel(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 't'>): RowModel {
  const view = resultView(block)
  const state = rowState(block, view)
  const args = argsOf(block)
  const commandArg = argText(block, 'command')
  const scriptPath = argText(block, 'script_path')
  const scriptArgs = args !== null && Array.isArray(args.args) ? args.args.filter((item): item is string => typeof item === 'string') : []
  const command = commandArg ?? (scriptPath !== undefined ? [scriptPath, ...scriptArgs].join(' ') : '')
  const description = argText(block, 'description') ?? ''
  const workdir = argText(block, 'workdir') ?? props.cwd
  const summary = firstLine(description !== '' ? description : command)
  const bodyRaw = rawArgsOf(block)
  let outputText: string | null = view.text
  let exitCode: number | undefined
  let signal: string | undefined
  let failed = false
  let processStatus = false
  let failureReason: string | null = null
  let output: string | undefined
  let isJson = false

  if (isResult(block) && view.data !== null && view.json !== null) {
    const data = view.data
    const stdout = record(data.stdout) ? text(data.stdout.text) ?? '' : undefined
    const stderr = record(data.stderr) ? text(data.stderr.text) ?? '' : undefined
    if (stdout !== undefined || stderr !== undefined || typeof data.exitCode === 'number' || typeof data.status === 'string') {
      isJson = true
      const out = stdout ?? ''
      const err = stderr ?? ''
      output = err.length > 0 ? (out.length > 0 && !out.endsWith('\n') ? `${out}\n[stderr]\n${err}` : `${out}[stderr]\n${err}`) : out
      if (output === '') output = props.t('terminal.noOutput')
      exitCode = num(data.exitCode)
      signal = text(data.signal)
      const status = text(data.status)
      failed = (exitCode !== undefined && exitCode !== 0) || signal !== undefined || data.timedOut === true
        || data.cancelled === true || text(data.error) !== undefined || status === 'failed' || view.failed
      failureReason = view.errorMessage ?? text(data.error) ?? null
      processStatus = exitCode !== undefined || signal !== undefined || data.timedOut === true || data.cancelled === true
      outputText = view.text
    }
  }
  if (!isJson && isResult(block)) {
    const meta = record(block.meta) ? block.meta : null
    const shell = meta !== null && record(meta.opsShell) ? meta.opsShell : null
    const raw = outputText ?? ''
    const split = splitMarkers(raw)
    output = split.body
    exitCode = shell !== null ? num(shell.exitCode) : split.exitCode
    signal = shell !== null ? text(shell.signal) : split.signal
    failed = split.failed || exitCode !== undefined && exitCode !== 0 || signal !== undefined || view.failed
    failureReason = split.reason ?? null
    processStatus = exitCode !== undefined || signal !== undefined || split.timedOut || split.cancelled
    outputText = view.text
  }

  const running = !isResult(block)
  // Terminal card only when a process status exists (or the command is still running). Host policy
  // failures without an exit code keep the generic IN/OUT body so the reason marker stays visible.
  const hasTerminal = running || processStatus
  let card: RowModel['card'] = null
  const effectiveState = failed && state === 'ok' ? 'error' : state
  if (hasTerminal) {
    card = {
      kind: 'terminal',
      terminal: {
        command,
        cwd: workdir,
        output: isResult(block) ? output : undefined,
        // A failed process without an exit code (timeout/cancel) shows the no-exit-code pill.
        exitCode: running ? undefined : exitCode ?? (failed ? null : undefined),
        signal: running ? undefined : signal,
        running,
      },
    }
  }
  const errorSummary = effectiveState === 'error'
    ? (failureReason ?? (outputText !== null && outputText !== '' ? firstLine(outputText) : null))
    : null
  return {
    variant: 'bash',
    icon: 'bash',
    titleKey: 'title.bash',
    summary,
    summarySuffix: null,
    filePath: undefined,
    bodyRaw,
    output: outputText,
    errorSummary,
    state: effectiveState,
    card,
    description,
  }
}

export function bashRow(block: ToolBlock, props: Pick<ToolViewProps, 'cwd' | 't'>): RowModel {
  return shellModel(block, props)
}

