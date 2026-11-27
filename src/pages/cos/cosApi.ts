import axios from 'axios'
import { GetApi, IsLocalAccess } from '@/utils'
import { adminRequest } from '@/utils/adminRequest'

export interface Prefecture {
  ja: string
  zh: string
  slug: string
  region: string
}

export interface Region {
  ja: string
  zh: string
  slug: string
  prefectures: Prefecture[]
}

export interface CosEvent {
  id: number
  title: string
  start_date: string
  end_date: string
  start_time?: string
  end_time?: string
  is_all_day: boolean
  region?: string
  prefecture?: string
  venue?: string
  source_url?: string
  status: string
  manual_override: boolean
  origin_type?: string
  source_id?: number
}

export interface EventsPage {
  items: CosEvent[]
  total: number
  limit: number
  offset: number
}

export interface EventPatch {
  title?: string
  start_date?: string
  end_date?: string
  start_time?: string
  end_time?: string
  is_all_day?: boolean
  region?: string
  prefecture?: string
  venue?: string
  status?: string
  manual_override?: boolean
}

export interface Source {
  id: number
  name: string
  url: string
  default_region: string
  parser_type: string
  parser_config: unknown
  enabled: boolean
  interval_mins: number
  last_run_at: string | null
  last_status: string
  last_error: string
  last_event_count: number
}

export interface SourceInput {
  name: string
  url: string
  default_region: string
  parser_type: string
  parser_config: unknown
  enabled: boolean
  interval_mins: number
}

export interface PreviewItem {
  title: string
  start_date: string
  end_date: string
  start_time?: string
  end_time?: string
  is_all_day: boolean
  prefecture?: string
  venue?: string
}

export interface RunResult {
  status: string
  found: number
  created: number
  updated: number
  error?: string
  dry_run: boolean
  preview?: PreviewItem[]
}

// cos-service 经网关的 /cos 前缀接入（线上 api.moelink.site/cos，本地开发由 Vite 代理到网关）
const cosApi = (path: string) => GetApi(`/cos${path}`)

/**
 * ICS 订阅需要长期稳定的公开地址：线上固定为 cos.moelink.site，
 * 与前端页面所在的域名解耦；本机开发直接指向网关。
 */
export function feedBase(): string {
  return IsLocalAccess()
    ? 'http://localhost:8000/cos'
    : 'https://cos.moelink.site'
}

export function feedPath(slug: string): string {
  return slug ? `/calendar/${slug}.ics` : '/calendar.ics'
}

export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) return err.response?.data?.error ?? err.message
  return err instanceof Error ? err.message : String(err)
}

export const api = {
  regions: () =>
    axios
      .get<{ regions: Region[] }>(cosApi('/api/regions'))
      .then((r) => r.data.regions),
  events: (params: URLSearchParams) =>
    axios
      .get<EventsPage>(cosApi('/api/events'), { params })
      .then((r) => r.data),

  listSources: () =>
    adminRequest<{ items: Source[]; parser_types: string[] }>({
      url: cosApi('/api/admin/sources'),
    }),
  createSource: (data: SourceInput) =>
    adminRequest<Source>({
      method: 'POST',
      url: cosApi('/api/admin/sources'),
      data,
    }),
  updateSource: (id: number, data: Partial<SourceInput>) =>
    adminRequest<Source>({
      method: 'PUT',
      url: cosApi(`/api/admin/sources/${id}`),
      data,
    }),
  deleteSource: (id: number) =>
    adminRequest<void>({
      method: 'DELETE',
      url: cosApi(`/api/admin/sources/${id}`),
    }),
  runSource: (id: number, dryRun: boolean) =>
    adminRequest<RunResult>({
      method: 'POST',
      url: cosApi(`/api/admin/sources/${id}/run`),
      params: dryRun ? { dry_run: true } : undefined,
      timeout: 120_000,
    }),
  adminEvents: (params: URLSearchParams) =>
    adminRequest<EventsPage>({
      url: cosApi('/api/admin/events'),
      params,
    }),
  updateEvent: (id: number, data: EventPatch) =>
    adminRequest<CosEvent>({
      method: 'PATCH',
      url: cosApi(`/api/admin/events/${id}`),
      data,
    }),
}
