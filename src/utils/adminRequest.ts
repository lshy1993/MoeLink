import axios, { type AxiosRequestConfig } from 'axios'
import { GetToken } from '@/utils'
import { refreshAccessToken } from '@/utils/auth'

/** 带管理员 Bearer token 的请求；token 过期（401）时先用会话 Cookie 续期，再重试一次。 */
export async function adminRequest<T>(
  config: AxiosRequestConfig,
  retried = false,
): Promise<T> {
  try {
    const res = await axios.request<T>({
      ...config,
      headers: { ...config.headers, Authorization: `Bearer ${GetToken()}` },
    })
    return res.data
  } catch (err) {
    if (!retried && axios.isAxiosError(err) && err.response?.status === 401) {
      if ((await refreshAccessToken()) === 'ok')
        return adminRequest<T>(config, true)
    }
    throw err
  }
}
