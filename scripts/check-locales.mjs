// 校验多语言文案：三种语言的键 / 占位符一致、消息语法合法、源码里引用的静态键都存在。
// 用法：bun run check:i18n
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const LANGS = ['zh', 'ja', 'en']
const errors = []
const warnings = []

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') flatten(v, key, out)
    else out[key] = v
  }
  return out
}

function load(lang) {
  const dir = join(root, 'src/locales', lang)
  const out = {}
  let files = []
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.json'))
  } catch {
    errors.push(`missing locale directory: src/locales/${lang}`)
    return out
  }
  for (const f of files) {
    const ns = f.replace(/\.json$/, '')
    try {
      Object.assign(out, flatten(JSON.parse(readFileSync(join(dir, f), 'utf8')), ns))
    } catch (e) {
      errors.push(`invalid JSON in src/locales/${lang}/${f}: ${e.message}`)
    }
  }
  return out
}

const data = Object.fromEntries(LANGS.map((l) => [l, load(l)]))

const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')

// 去掉合法的 {name} / {'literal'} 后，剩下的 @ | { } 会被 vue-i18n 当作语法，需要写成 {'@'} 之类
function syntaxProblem(s) {
  const rest = String(s).replace(/\{\s*'[^']*'\s*\}/g, '').replace(/\{\w+\}/g, '')
  const m = rest.match(/[@|{}]/)
  return m ? m[0] : null
}

const allKeys = new Set(LANGS.flatMap((l) => Object.keys(data[l])))
for (const key of [...allKeys].sort()) {
  for (const lang of LANGS) {
    const v = data[lang][key]
    if (v === undefined) {
      errors.push(`[${lang}] missing key: ${key}`)
      continue
    }
    if (typeof v !== 'string' || v.trim() === '') {
      errors.push(`[${lang}] empty or non-string value: ${key}`)
      continue
    }
    const bad = syntaxProblem(v)
    if (bad) errors.push(`[${lang}] unescaped "${bad}" in ${key}: ${v}`)
  }
  const base = data.zh[key]
  if (base !== undefined) {
    for (const lang of ['ja', 'en']) {
      const v = data[lang][key]
      if (v !== undefined && placeholders(v) !== placeholders(base)) {
        errors.push(`[${lang}] placeholder mismatch in ${key}: zh={${placeholders(base)}} ${lang}={${placeholders(v)}}`)
      }
    }
    const en = data.en[key]
    if (typeof en === 'string' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(en)) {
      warnings.push(`[en] contains CJK characters (untranslated?): ${key}: ${en}`)
    }
  }
}

// 源码里静态引用的键必须存在
const refRe = /(?<![\w.])\$?t\(\s*(['"`])([A-Za-z][\w.-]*)\1/g
function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, files)
    else if (/\.(vue|ts|js)$/.test(name)) files.push(p)
  }
  return files
}
for (const file of walk(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(refRe)) {
    if (!m[2].includes('.')) continue // 过滤无关的 t() 调用
    if (data.zh[m[2]] === undefined) {
      errors.push(`${relative(root, file)}: unknown i18n key "${m[2]}"`)
    }
  }
}

for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)
console.log(`${allKeys.size} keys, ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
