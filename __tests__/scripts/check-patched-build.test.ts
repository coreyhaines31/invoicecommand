/**
 * @jest-environment node
 */
import { spawnSync } from 'child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'

// Minified @better-auth/core getEnvVar as Next bundles it, taken from real builds.
const UNPATCHED =
  'const o=e=>globalThis.process?.env||globalThis.Deno?.env.toObject()||globalThis.__env__;' +
  'function n(e,t){return"Deno"in globalThis?Deno.env.get(e)??t:"Bun"in globalThis?Bun.env[e]??t:t}'
const FIRST_PATCH_ONLY =
  'const o=e=>globalThis.process?.env||globalThis.Deno?.env?.toObject?.()||globalThis.__env__;' +
  'function n(e,t){return"Deno"in globalThis&&"function"==typeof Deno.env?.get?Deno.env.get(e)??t:"Bun"in globalThis?Bun.env[e]??t:t}'
const PATCHED =
  'const o=e=>globalThis.process?.env||globalThis.Deno?.env?.toObject?.()||globalThis.__env__;' +
  'function n(e,t){return"function"==typeof globalThis.Deno?.env?.get?globalThis.Deno.env.get(e)??t:globalThis.Bun?.env?globalThis.Bun.env[e]??t:t}'

function checkBuild(clientChunk: string, serverChunk = clientChunk) {
  const buildDir = mkdtempSync(path.join(tmpdir(), 'check-patched-build-'))
  mkdirSync(path.join(buildDir, 'static/chunks'), { recursive: true })
  mkdirSync(path.join(buildDir, 'server/chunks'), { recursive: true })
  writeFileSync(path.join(buildDir, 'static/chunks/6674.js'), clientChunk)
  writeFileSync(path.join(buildDir, 'server/chunks/4364.js'), serverChunk)
  const script = path.resolve(__dirname, '../../scripts/check-patched-build.mjs')
  return spawnSync(process.execPath, [script, buildDir], { encoding: 'utf8' }).status
}

describe('check-patched-build', () => {
  it('passes a build with the patched better-auth code', () => {
    expect(checkBuild(PATCHED)).toBe(0)
  })

  it.each([
    ['unpatched', UNPATCHED],
    ['first patch only', FIRST_PATCH_ONLY],
  ])('fails a build with %s code in the client bundle', (_, code) => {
    expect(checkBuild(code, PATCHED)).toBe(1)
  })

  it('fails a build with no better-auth code at all', () => {
    expect(checkBuild('console.log(1)')).toBe(1)
  })
})
