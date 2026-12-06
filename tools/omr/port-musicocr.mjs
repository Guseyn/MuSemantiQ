#!/usr/bin/env node

/**
 * Ports MusicOCR's JavaScript copisteria engine into src/omr, in MSQ's style:
 * one top-level declaration a file, `'use strict'`, `#msq/omr/…` imports, a
 * default export, and eslint's formatting. The code itself is not changed
 * (but for the renames listed below), so the port does what upstream does,
 * which `npm run test:omr:all` checks against upstream's own output.
 *
 *   node tools/omr/port-musicocr.mjs <upstream src/pipeline/copisteria> [module…]
 *
 * With no modules named, it ports all of PLAN. A module with a `cut` is
 * ported only as far as one of its functions needs, up to a given statement
 * (see write in PLAN).
 *
 * A file it wrote before is written again; a file it did not write is never
 * touched, so what was done to the port by hand afterwards is not lost
 * silently: the tool stops instead.
 *
 * Every file says where it came from, as the Apache-2.0 license of copisteria
 * asks of changed files; src/omr/NOTICE has the rest.
 *
 * Upstream is MusicOCR (https://github.com/pauldubois98/OpticalMusicRecognition,
 * MIT) at the revision pinned in src/omr/omrModelSources.js, a port of
 * copisteria (https://github.com/kobimusic/copisteria, Apache-2.0).
 */

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const espree = require('espree')
const eslintScope = require('eslint-scope')

const MARK = 'Ported by tools/omr/port-musicocr.mjs'

/*
  Where each upstream module goes, and the declarations renamed on the way:
  two modules that share a folder may not both have a `makeStaff`.
*/
const PLAN = [
  { module: 'py', folder: 'common' },
  { module: 'vocab', folder: 'vocabulary' },
  { module: 'taxonomy', folder: 'vocabulary', rename: { CLASSES: 'TAXONOMY' } },
  { module: 'image', folder: 'detector' },
  { module: 'runtime', folder: 'detector' },
  { module: 'detect', folder: 'detector', rename: { iou: 'boxOverlap', staffSpace: 'chooseStaffSpace' } },
  { module: 'fingerings', folder: 'detector', rename: { staffSpace: 'medianStaffSpace', cx: 'centreX', cy: 'centreY' } },
  { module: 'ink', folder: 'frontEnd' },
  { module: 'links', folder: 'frontEnd', rename: { decode: 'decodeLinks', prob: 'linkProbability' } },
  { module: 'staves', folder: 'frontEnd', rename: { makeStaff: 'makeStaffFromLines' } },
  { module: 'front', folder: 'frontEnd', rename: { makeStaff: 'makeStaffFromBoxes' } },
  { module: 'features', folder: 'evidence' },
  { module: 'read', folder: 'evidence' },
  { module: 'durations', folder: 'reader' },
  { module: 'revise', folder: 'reader' },
  /*
    write.js decodes the page and then writes it as MusicXML, both in
    writeTree. Only the decoding is wanted: writeTree up to the statement `at`,
    the point MuSemantiQ's reading is taken at (src/omr/reading/readingShape.md).
    That part is src/omr/reader/decodePageTree.js, adapted by hand; from write.js,
    only what it needs is ported, and nothing of xml.js.
  */
  { module: 'write', folder: 'reader', cut: { unit: 'writeTree', at: 'for (const n of barEnds) {' }, ignoreImports: [ 'xml' ] }
]

const [ upstreamDir, ...only ] = process.argv.slice(2)
if (!upstreamDir) {
  throw new Error('Usage: node tools/omr/port-musicocr.mjs <upstream src/pipeline/copisteria> [module…]')
}

const fileNameOf = (name) => /^[A-Z0-9_]+$/.test(name)
  ? name.toLowerCase().replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())
  : name

/*
  Every top-level declaration of every module, with its new name and file.
*/
const modules = new Map()
for (const plan of PLAN) {
  const file = path.join(upstreamDir, `${plan.module}.js`)
  const source = fs.readFileSync(file, 'utf8')
  const ast = espree.parse(source, { ecmaVersion: 'latest', sourceType: 'module', range: true, comment: true, loc: true })
  const scopeManager = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'module' })
  const units = []
  const imports = new Map()
  for (const node of ast.body) {
    if (node.type === 'ImportDeclaration') {
      const from = path.basename(node.source.value, '.js')
      for (const specifier of node.specifiers) {
        imports.set(specifier.local.name, { module: from, name: specifier.imported ? specifier.imported.name : 'default' })
      }
      continue
    }
    const declaration = node.type.startsWith('Export') && node.declaration ? node.declaration : node
    if (declaration.type === 'VariableDeclaration') {
      if (declaration.declarations.length !== 1) {
        throw new Error(`${plan.module}: one declaration a statement, please, at line ${node.loc.start.line}`)
      }
      units.push({ name: declaration.declarations[0].id.name, kind: 'const', node, declaration })
    } else if (declaration.type === 'FunctionDeclaration' || declaration.type === 'ClassDeclaration') {
      units.push({ name: declaration.id.name, kind: declaration.type === 'ClassDeclaration' ? 'class' : 'function', node, declaration })
    } else {
      throw new Error(`${plan.module}: cannot port a ${declaration.type} at line ${node.loc.start.line}`)
    }
  }
  for (const unit of units) {
    unit.newName = (plan.rename && plan.rename[unit.name]) || unit.name
    const isValue = unit.kind === 'const' && !/Function/.test(unit.declaration.declarations[0].init.type)
    unit.folder = isValue && /^[A-Z0-9_]+$/.test(unit.name) ? `${plan.folder}/constants` : plan.folder
    unit.file = `${fileNameOf(unit.newName)}.js`
  }
  modules.set(plan.module, { plan, source, ast, scopeManager, units, imports, header: moduleHeader(ast, source) })
}

const unitOf = (module, name) => {
  const found = modules.get(module) && modules.get(module).units.find((unit) => unit.name === name)
  if (!found) {
    throw new Error(`${module} has no top-level ${name} to import`)
  }
  return found
}

/*
  Every reference inside [start, end) of a module to a name of the module: one
  of its declarations, or an import (but not from an ignored module).
*/
function referencesIn (module, start, end) {
  const moduleScope = module.scopeManager.globalScope.childScopes.find((scope) => scope.type === 'module')
  const ignored = module.plan.ignoreImports || []
  const references = []
  const visit = (scope) => {
    for (const reference of scope.references) {
      const [ from, to ] = reference.identifier.range
      const name = reference.identifier.name
      if (from >= start && to <= end && reference.resolved && reference.resolved.scope === moduleScope &&
        !(module.imports.has(name) && ignored.includes(module.imports.get(name).module))) {
        references.push(reference)
      }
    }
    scope.childScopes.forEach(visit)
  }
  visit(moduleScope)
  return references
}

/*
  For a module with a cut, the declarations the kept part of the cut one needs,
  directly or through others of the module. The rest is not ported.
*/
function declarationsNeeded (module) {
  const { unit: cutName, at } = module.plan.cut
  const cutUnit = module.units.find((unit) => unit.name === cutName)
  const [ start ] = cutUnit.declaration.range
  const cutAt = module.source.indexOf(at, start)
  if (cutAt === -1) {
    throw new Error(`${module.plan.module}: "${at}" is not in ${cutName}`)
  }
  const needed = new Set()
  const queue = [ [ start, cutAt ] ]
  while (queue.length > 0) {
    const [ from, to ] = queue.pop()
    for (const reference of referencesIn(module, from, to)) {
      const name = reference.identifier.name
      const unit = module.units.find((one) => one.name === name)
      if (!module.imports.has(name) && unit && unit !== cutUnit && !needed.has(unit)) {
        needed.add(unit)
        queue.push(unit.declaration.range)
      }
    }
  }
  return needed
}

const written = []
for (const [ moduleName, module ] of modules) {
  if (only.length > 0 && !only.includes(moduleName)) {
    continue
  }
  const kept = module.plan.cut ? declarationsNeeded(module) : null
  for (const unit of module.units) {
    if (kept && !kept.has(unit)) {
      continue
    }
    const [ start, end ] = unit.declaration.range
    const references = referencesIn(module, start, end)
    const needed = new Map()
    const renames = []
    for (const reference of references) {
      const name = reference.identifier.name
      const target = module.imports.has(name)
        ? unitOf(module.imports.get(name).module, module.imports.get(name).name)
        : unitOf(moduleName, name)
      if (target === unit) {
        if (target.newName !== name) {
          renames.push({ range: reference.identifier.range, name: target.newName })
        }
        continue
      }
      needed.set(target.newName, target)
      if (target.newName !== name) {
        renames.push({ range: reference.identifier.range, name: target.newName })
      }
    }
    if (unit.newName !== unit.name) {
      const id = unit.kind === 'const' ? unit.declaration.declarations[0].id : unit.declaration.id
      renames.push({ range: id.range, name: unit.newName })
    }
    let code = module.source.slice(start, end)
    const uniqueRenames = [ ...new Map(renames.map((rename) => [ rename.range[0], rename ])).values() ]
    for (const rename of uniqueRenames.sort((one, other) => other.range[0] - one.range[0])) {
      code = code.slice(0, rename.range[0] - start) + rename.name + code.slice(rename.range[1] - start)
    }
    // Upstream indents with tabs; only leading ones are turned into spaces, so no string changes.
    code = code.split('\n').map((line) => line.replace(/^\t+/, (tabs) => '  '.repeat(tabs.length))).join('\n')
    // `new x.constructor(…)` makes an array of the same type as x: meant, and not a class named in lower case.
    code = code.replace(/^(.*new [\w.]+\.constructor\(.*)$/gm, '$1 // eslint-disable-line new-cap')
    const comment = leadingComment(module, unit.node)
    const importLines = [ ...needed.values() ]
      .sort((one, other) => one.newName.localeCompare(other.newName))
      .map((target) => `import ${target.newName} from '#msq/omr/${target.folder}/${target.file}'`)
    const body = unit.kind === 'const'
      ? `${code}\n\nexport default ${unit.newName}\n`
      : `export default ${code}\n`
    const header = [
      '/**',
      ...(comment ? [ ...comment.split('\n').map((line) => ` * ${line}`.trimEnd()), ' *' ] : []),
      ` * ${MARK} from MusicOCR's ${moduleName}.js${unit.newName !== unit.name ? ` (${unit.name} there)` : ''},`,
      ' * part of its port of copisteria (Apache-2.0); see src/omr/NOTICE.',
      ' */'
    ].join('\n')
    const text = `'use strict'\n\n${header}\n${importLines.length > 0 ? `\n${importLines.join('\n')}\n` : ''}\n${body}`
    const target = path.join('src/omr', unit.folder, unit.file)
    if (fs.existsSync(target) && !fs.readFileSync(target, 'utf8').includes(MARK)) {
      throw new Error(`${target} exists and was not written by this tool; move it away first`)
    }
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, text)
    written.push(target)
  }
  const readme = path.join('src/omr', module.plan.folder, `README-${moduleName}.md`)
  fs.writeFileSync(readme, `# From MusicOCR's ${moduleName}.js\n\n${module.header}\n\n${MARK}; one file a declaration.\n`)
  written.push(readme)
}

try {
  execFileSync('npx', [ 'eslint', '--fix', '--no-warn-ignored', ...written.filter((file) => file.endsWith('.js')) ], { stdio: 'inherit' })
} catch {
  process.stdout.write('eslint left the problems above, to be fixed by hand or by a rule here\n')
}
process.stdout.write(`Wrote ${written.length} files\n`)

/*
  The comment right before a declaration (a run of // lines or one block
  comment), as plain lines of text; null when there is none.
*/
function leadingComment (module, node) {
  const before = module.ast.comments.filter((comment) => comment.range[1] <= node.range[0])
  if (before.length === 0) {
    return null
  }
  const lines = []
  let last = before[before.length - 1]
  const previousNode = module.ast.body.filter((other) => other.range[1] <= node.range[0]).pop()
  const gapIsBlank = (from, to) => module.source.slice(from, to).trim() === ''
  if (!gapIsBlank(last.range[1], node.range[0])) {
    return null
  }
  const run = [ last ]
  for (let index = before.length - 2; index >= 0; index--) {
    const comment = before[index]
    if (previousNode && comment.range[0] < previousNode.range[1]) {
      break
    }
    if (comment.type !== 'Line' || last.type !== 'Line' || !gapIsBlank(comment.range[1], last.range[0]) ||
      module.source.slice(comment.range[1], last.range[0]).split('\n').length > 2) {
      break
    }
    run.unshift(comment)
    last = comment
  }
  if (previousNode && run[0].range[0] < previousNode.range[1]) {
    return null
  }
  for (const comment of run) {
    if (comment.type === 'Line') {
      lines.push(comment.value.replace(/^ /, ''))
    } else {
      lines.push(...comment.value.split('\n').map((line) => line.replace(/^\s*\*? ?/, '')).filter((line, index, all) =>
        !((index === 0 || index === all.length - 1) && line.trim() === '')))
    }
  }
  return lines.join('\n').trim() || null
}

/* The comment at the top of a module, which says what it is for. */
function moduleHeader (ast, source) {
  const first = ast.comments[0]
  if (!first || first.range[0] > (ast.body[0] ? ast.body[0].range[0] : Infinity)) {
    return ''
  }
  const lines = []
  for (const comment of ast.comments) {
    if (comment.range[0] > (ast.body[0] ? ast.body[0].range[0] : Infinity)) {
      break
    }
    lines.push(comment.type === 'Line' ? comment.value.replace(/^ /, '') : comment.value)
  }
  return lines.join('\n').trim()
}
