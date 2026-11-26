import axios from 'axios'
import {
  applyLang,
  detectInitialLang,
  LOCALE_TAGS,
  type Lang,
  normalizeLang,
  rememberLang,
} from '@/i18n'
import { GetApi, GetToken } from '@/utils'

/**
 * 全局界面语言。
 * - 已登录：以个人资料里的 language 为准（与原神问答共用），登录 / 资料更新后重新读取；
 * - 未登录：上次手动选择，其次浏览器语言（见 i18n/index.ts 的 detectInitialLang）；
 * - 手动切换（顶栏）：立即生效并记住，已登录时同步写回个人资料。
 * 各页面不应自带语言开关或语言存储。
 */
let inflight: Promise<void> | null = null

export function loadProfileLanguage(): Promise<void> {
  if (inflight) return inflight
  inflight = (async () => {
    if (!GetToken()) return
    try {
      const res = await axios.get(GetApi('/user/profile'), {
        headers: { Authorization: `Bearer ${GetToken()}` },
      })
      const lang = normalizeLang(res.data?.profile?.language)
      if (lang) {
        applyLang(lang)
        rememberLang(lang)
      }
    } catch {
      // 取不到时保持当前语言，不影响页面使用
    }
  })().finally(() => {
    inflight = null
  })
  return inflight
}

/** 顶栏手动切换语言。 */
export async function setLanguage(lang: Lang): Promise<void> {
  applyLang(lang)
  rememberLang(lang)
  if (!GetToken()) return
  try {
    await axios.post(
      GetApi('/user/profile'),
      { language: LOCALE_TAGS[lang] },
      { headers: { Authorization: `Bearer ${GetToken()}` } },
    )
  } catch {
    // 写回失败不影响本次显示；下次登录会以个人资料为准
  }
}

let initialized = false

/** App 启动时调用一次：同步 <html lang>，并在登录状态 / 个人资料变化后重新读取语言。 */
export function initGlobalLanguage(): void {
  if (initialized) return
  initialized = true
  applyLang(detectInitialLang())
  window.addEventListener(
    'moelink:auth-changed',
    () => void loadProfileLanguage(),
  )
  window.addEventListener(
    'moelink:profile-updated',
    () => void loadProfileLanguage(),
  )
}
