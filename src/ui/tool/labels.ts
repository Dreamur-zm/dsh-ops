/** Localized label adapters for the Cordis-free UI primitives used by OPS tool cards. */
import type { Translate } from './types.js'

export function codeToolbarLabels(t: Translate) {
  return { codeLabel: t('codeBlock.title'), wrapLabel: t('codeBlock.wrap'), unwrapLabel: t('codeBlock.unwrap') }
}

export function diffBlockLabels(t: Translate) {
  return {
    ...codeToolbarLabels(t),
    copy: t('copy'),
    copied: t('copied'),
    collapseAria: t('diff.collapseAria'),
    expandAria: (count: number) => t('diff.expandAria', { count }),
    collapse: t('collapse'),
    expand: (count: number) => t('diff.expandRest', { count }),
  }
}

export function readBlockLabels(t: Translate) {
  return {
    ...codeToolbarLabels(t),
    window: (shown: number, total: number) => t('read.window', { shown, total }),
    copy: t('copy'),
    copied: t('copied'),
    collapseAria: t('read.collapseAria'),
    expandAria: (count: number) => t('read.expandAria', { count }),
    collapse: t('collapse'),
    expand: (count: number) => t('read.expandRest', { count }),
  }
}

export function searchBlockLabels(t: Translate) {
  return {
    pathsSummary: (shown: number, total: number, truncated: boolean) => t(truncated ? 'search.paths.truncated' : 'search.paths', { shown, total }),
    matchesSummary: (shown: number, total: number, files: number, truncated: boolean) => t(
      truncated ? 'search.matches.truncated' : 'search.matches', { shown, total, files }),
    copy: t('copy'),
    copied: t('copied'),
    noResults: t('search.noResults'),
    collapseAria: t('search.collapseAria'),
    expandAria: (count: number) => t('search.expandAria', { count }),
    collapse: t('collapse'),
    expand: (count: number) => t('search.expandRest', { count }),
  }
}

export function terminalBlockLabels(t: Translate) {
  return {
    commandLine: (line: number) => t('terminal.commandLine', { n: line }),
    signal: (signal: string) => t('terminal.signal', { signal }),
    exitCode: (exitCode: number) => t('terminal.exitCode', { code: exitCode }),
    noExitCode: t('terminal.noExitCode'),
    running: t('terminal.running'),
    failed: t('terminal.failed'),
    done: t('terminal.done'),
    copy: t('copy'),
    copied: t('copied'),
    noOutput: t('terminal.noOutput'),
    collapseAria: t('terminal.collapseAria'),
    collapse: t('collapse'),
    expandAria: (hidden: number) => t('terminal.expandAria', { n: hidden }),
    expand: (hidden: number) => t('terminal.expandRest', { n: hidden }),
  }
}
