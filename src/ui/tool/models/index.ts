/** Build the row model for one OPS tool call, selecting the official-style card family. */
import type { RowModel, ToolViewProps } from '../types.js'
import { bashRow } from './bash.js'
import { documentRow } from './documents.js'
import { diffRow, fileOpRow, mutationRow, replaceRow, statRow } from './files.js'
import {
  batchRow, discoverToolRow, discoverToolsRow, genericRow, loadSdkRow, resultRow, statusRow, toolInfoRow,
} from './misc.js'
import { readRow } from './read.js'
import { searchRow } from './search.js'

type ModelProps = Pick<ToolViewProps, 'cwd' | 'home' | 't'>

/** Wire names this package owns; every key registers before the generic fallback can win. */
export const OPS_TOOLVIEW_KEYS = [
  'ops_bash', 'ops_inspect_local_file', 'ops_read_files', 'ops_grep', 'ops_glob',
  'ops_write_file', 'ops_edit_file', 'ops_replace', 'ops_diff', 'ops_stat',
  'ops_copy', 'ops_move', 'ops_remove', 'ops_read_table', 'ops_read_docx', 'ops_read_pdf',
  'ops_result', 'ops_batch', 'ops_load_sdk', 'ops_discover_tools', 'ops_discover_tool',
  'ops_tool_info', 'ops_status', 'ops_submit_and_check_catalog',
] as const

export type OpsToolviewKey = typeof OPS_TOOLVIEW_KEYS[number]

export function buildRowModel(toolName: string, block: ToolViewProps['block'], props: ModelProps): RowModel {
  switch (toolName) {
    case 'ops_bash': return bashRow(block, props)
    case 'ops_inspect_local_file': return readRow(block, 'inspect_local_file', props)
    case 'ops_read_files': return readRow(block, 'read_files', props)
    case 'ops_grep': return searchRow(block, 'grep', props)
    case 'ops_glob': return searchRow(block, 'glob', props)
    case 'ops_write_file': return mutationRow(block, 'write_file', props)
    case 'ops_edit_file': return mutationRow(block, 'edit_file', props)
    case 'ops_replace': return replaceRow(block, props)
    case 'ops_copy': return fileOpRow(block, 'copy', props)
    case 'ops_move': return fileOpRow(block, 'move', props)
    case 'ops_remove': return fileOpRow(block, 'remove', props)
    case 'ops_stat': return statRow(block, props)
    case 'ops_diff': return diffRow(block, props)
    case 'ops_read_table': return documentRow(block, 'read_table', props)
    case 'ops_read_docx': return documentRow(block, 'read_docx', props)
    case 'ops_read_pdf': return documentRow(block, 'read_pdf', props)
    case 'ops_result': return resultRow(block, props)
    case 'ops_batch': return batchRow(block, props)
    case 'ops_load_sdk': return loadSdkRow(block, props)
    case 'ops_discover_tools': return discoverToolsRow(block, props)
    case 'ops_discover_tool': return discoverToolRow(block, props)
    case 'ops_tool_info': return toolInfoRow(block, props)
    case 'ops_status': return statusRow(block, props)
    case 'ops_submit_and_check_catalog': return genericRow(block, props, 'title.catalog')
    default: return genericRow(block, props, 'title.generic')
  }
}
