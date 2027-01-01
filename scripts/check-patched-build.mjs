// Fails when a Next.js build bundled @better-auth/core without the fixes in
// patches/ (issue #157). patch-package edits node_modules in place, and a
// stale .next/cache can keep the old code even though install and build pass.
//
// It matches property names and the `globalThis` global, which minifiers keep.
// If a build ever rewrites them, the patched marker goes missing and this fails
// instead of passing silently.
//
// Usage: node scripts/check-patched-build.mjs [buildDir]   (default: .next)
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const buildDir = process.argv[2] ?? '.next'
const PATCHED = 'globalThis.Deno?.env?.get'
const UNPATCHED = [
  ['Deno.env.toObject() without a guard', /Deno\?\.env\.toObject\(/],
  ['Deno.env.get() without a guard', /(?<!globalThis\.)\bDeno\.env\.get\(/],
  ['Bun.env[...] without a guard', /(?<!globalThis\.)\bBun\.env\[/],
]

const problems = []
let patchedFiles = 0
for (const sub of ['static', 'server']) {
  let files
  try {
    files = readdirSync(join(buildDir, sub), { recursive: true })
  } catch {
    continue
  }
  for (const file of files) {
    if (!file.endsWith('.js')) continue
    const path = join(buildDir, sub, file)
    const code = readFileSync(path, 'utf8')
    if (code.includes(PATCHED)) patchedFiles++
    for (const [label, pattern] of UNPATCHED) {
      if (pattern.test(code)) problems.push(`${path}: ${label}`)
    }
  }
}

if (patchedFiles === 0) {
  problems.push(`no file in ${buildDir} contains the patched code (${PATCHED})`)
}
if (problems.length) {
  console.error('The build does not contain the patched @better-auth/core (see patches/):')
  for (const problem of problems) console.error(`  ${problem}`)
  console.error('Delete .next/cache and rebuild. If that does not help, check that postinstall applied the patches.')
  process.exit(1)
}
console.log(`Patched @better-auth/core found in ${patchedFiles} built files.`)
