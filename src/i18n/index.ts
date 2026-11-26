import moment from 'moment'
import 'moment/locale/ja'
import 'moment/locale/zh-cn'
import { computed } from 'vue'
import { createI18n } from 'vue-i18n'

export const SUPPORTED_LANGS = ['zh', 'ja', 'en'] as const
export type Lang = (typeof SUPPORTED_LANGS)[number]

/** 语言选择器里显示的名称（各语言用自己的写法，不翻译）。 */
export const LANGUAGE_LABELS: Record<Lang, string> = {
  zh: '简体中文',
  ja: '日本語',
  en: 'English',
}

/** BCP 47 标签：用于 Intl / toLocaleString，同时也是写入个人资料 language 字段的值。 */
export const LOCALE_TAGS: Record<Lang, string> = {
  zh: 'zh-CN',
  ja: 'ja-JP',
  en: 'en-US',
}

const STORAGE_KEY = 'moelink_lang'

// biome-ignore lint/suspicious/noExplicitAny: 与 vue-i18n 的 LocaleMessage 类型兼容
type Messages = Record<string, any>

// src/locales/<lang>/<namespace>.json → messages[lang][namespace]
const modules = import.meta.glob('../locales/*/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, Messages>

function buildMessages(): Record<Lang, Messages> {
  const out: Record<Lang, Messages> = { zh: {}, ja: {}, en: {} }
  for (const [path, json] of Object.entries(modules)) {
    const m = path.match(/locales\/([^/]+)\/([^/]+)\.json$/)
    const lang = normalizeLang(m?.[1])
    const ns = m?.[2]
    if (m && lang && ns && lang === m[1]) out[lang][ns] = json
  }
  return out
}

/** 'ja-JP' → 'ja'，'zh-TW' → 'zh'（暂无繁体文案，回退简体）；不支持的语言返回 null。 */
export function normalizeLang(code?: string | null): Lang | null {
  const base = (code ?? '').toLowerCase().split(/[-_]/)[0] ?? ''
  return (SUPPORTED_LANGS as readonly string[]).includes(base)
    ? (base as Lang)
    : null
}

/** 未登录时的初始语言：上次手动选择 > 浏览器语言 > 中文。 */
export function detectInitialLang(): Lang {
  try {
    const saved = normalizeLang(localStorage.getItem(STORAGE_KEY))
    if (saved) return saved
  } catch {
    /* 隐私模式下 localStorage 不可用 */
  }
  for (const code of navigator.languages?.length
    ? navigator.languages
    : [navigator.language]) {
    const lang = normalizeLang(code)
    if (lang) return lang
  }
  return 'zh'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLang(),
  fallbackLocale: 'zh',
  messages: buildMessages(),
})

/** 在 .ts / 工具函数里使用：`import { t } from '@/i18n'`；组件内请用 useI18n() 或 $t。 */
// 显式声明 Composer 的用到的部分，避免 vue-i18n 泛型推断过深（TS2589）
type TranslateFn = (key: string, named?: Record<string, unknown>) => string
const composer = i18n.global as unknown as {
  t: TranslateFn
  locale: { value: string }
}

export const t: TranslateFn = (key, named) => composer.t(key, named)

export const currentLang = computed(() => composer.locale.value as Lang)

/** 日期 / 数字格式化用的 locale 标签，例如 new Date().toLocaleString(localeTag.value)。 */
export const localeTag = computed(() => LOCALE_TAGS[currentLang.value])

const MOMENT_LOCALES: Record<Lang, string> = { zh: 'zh-cn', ja: 'ja', en: 'en' }

/** 只切换界面语言，不写入任何存储（登录后由个人资料驱动）。 */
export function applyLang(lang: Lang): void {
  composer.locale.value = lang
  document.documentElement.lang = LOCALE_TAGS[lang]
  // 全局 $moment 的月份 / 星期等也跟随界面语言
  moment.locale(MOMENT_LOCALES[lang])
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    /* ignore */
  }
}
