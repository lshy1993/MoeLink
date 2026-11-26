import axios from 'axios'
import { computed, ref } from 'vue'
import { GetApi, GetToken } from '@/utils'

/**
 * 全局界面语言：取自用户资料里的 language（zh-CN / zh-TW / en-US / ja-JP，与原神问答共用）。
 * 未登录或尚未取到时退回浏览器语言。各页面不应自带语言开关，统一读取这里。
 */
const profileLanguage = ref('')

export const globalLanguage = computed(
  () => profileLanguage.value || navigator.language || 'zh-CN',
)

let inflight: Promise<void> | null = null

export function loadProfileLanguage(): Promise<void> {
  if (inflight) return inflight
  inflight = (async () => {
    if (!GetToken()) {
      profileLanguage.value = ''
      return
    }
    try {
      const res = await axios.get(GetApi('/user/profile'), {
        headers: { Authorization: `Bearer ${GetToken()}` },
      })
      profileLanguage.value = res.data?.profile?.language || ''
    } catch {
      // 取不到时保持当前语言，不影响页面使用
    }
  })().finally(() => {
    inflight = null
  })
  return inflight
}

let initialized = false

/** 在 App 启动时调用一次：登录状态或个人资料变化后重新读取语言。 */
export function initGlobalLanguage(): void {
  if (initialized) return
  initialized = true
  window.addEventListener(
    'moelink:auth-changed',
    () => void loadProfileLanguage(),
  )
  window.addEventListener(
    'moelink:profile-updated',
    () => void loadProfileLanguage(),
  )
}
