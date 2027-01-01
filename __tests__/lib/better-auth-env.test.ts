/**
 * @jest-environment node
 */
import { execFileSync } from 'child_process'

// @better-auth/core/env reads the environment when the module loads, and it
// loads in the browser bundle too. A client with a partial `Deno` global and no
// `process` (a headless crawler, for example) crashed the page with
// "Cannot read properties of undefined (reading 'toObject')" (issue #157).
// patches/@better-auth+core+*.patch guards those reads.
//
// Each case runs in a fresh Node process, where `setup` can remove `process`
// the way a browser lacks it, before the module evaluates.
function loadEnvModule(setup: string) {
  const script = `
    ${setup}
    try {
      const m = await import('@better-auth/core/env')
      console.log(JSON.stringify({
        nodeENV: m.nodeENV,
        foo: m.getEnvVar('FOO', 'fallback'),
        proxyFoo: m.env.FOO ?? null,
      }))
    } catch (error) {
      console.log(JSON.stringify({ error: error.message }))
    }
  `
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: 'test', FOO: 'from-node' },
    encoding: 'utf8',
  })
  return JSON.parse(output)
}

const NO_PROCESS = 'delete globalThis.process;'

describe('@better-auth/core env with a partial Deno global', () => {
  it.each([
    ['Deno = {}', 'globalThis.Deno = {};'],
    ['Deno.env = {}', 'globalThis.Deno = { env: {} };'],
  ])('loads without throwing when %s and there is no process', (_, deno) => {
    expect(loadEnvModule(NO_PROCESS + deno)).toEqual({
      nodeENV: '',
      foo: 'fallback',
      proxyFoo: null,
    })
  })

  it('still reads a real Deno.env', () => {
    const deno = `
      const vars = { NODE_ENV: 'production', FOO: 'from-deno' };
      globalThis.Deno = { env: { toObject: () => ({ ...vars }), get: (key) => vars[key] } };
    `
    expect(loadEnvModule(NO_PROCESS + deno)).toEqual({
      nodeENV: 'production',
      foo: 'from-deno',
      proxyFoo: 'from-deno',
    })
  })

  it('still prefers process.env under Node', () => {
    expect(loadEnvModule('globalThis.Deno = {};')).toEqual({
      nodeENV: 'test',
      foo: 'from-node',
      proxyFoo: 'from-node',
    })
  })
})
