/** ESM resolve hook: map the browser primitives entry to the DOM-test stand-in. */
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const stub = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'primitives-stub.mjs')).href

export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return { url: stub, shortCircuit: true }
  return nextResolve(specifier, context)
}
