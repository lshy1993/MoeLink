<template>
  <div class="cosPage">
    <header class="head">
      <div>
        <h1>🎭 {{ t('cos.events.title') }}</h1>
        <p class="muted">{{ t('cos.events.subtitle') }}</p>
      </div>
    </header>

    <section class="panel">
      <h2>{{ t('cos.events.subscribe') }}</h2>
      <div class="row">
        <label class="field grow">
          <span>{{ t('cos.events.feedUrl') }}</span>
          <input readonly :value="feedUrl" @focus="selectAll" />
        </label>
        <Button :label="copied ? t('cos.events.copied') : t('cos.events.copy')" @click="copy" />
        <a class="linkBtn" :href="`${feedUrl}?download=1`">{{ t('cos.events.downloadIcs') }}</a>
        <a class="linkBtn" :href="googleUrl" target="_blank" rel="noopener noreferrer">{{ t('cos.events.googleOpen') }}</a>
      </div>
      <p class="muted small">{{ t('cos.events.subscribeArea', { area: areaLabel }) }}</p>
      <details>
        <summary>{{ t('cos.events.googleGuide') }}</summary>
        <ol>
          <li>{{ t('cos.events.googleStep1') }}</li>
          <li>{{ t('cos.events.googleStep2') }}</li>
          <li>{{ t('cos.events.googleStep3') }}</li>
        </ol>
        <p class="muted small">{{ t('cos.events.appleHint') }}</p>
      </details>
    </section>

    <section class="panel">
      <div class="row">
        <label class="field">
          <span>{{ t('cos.events.area') }}</span>
          <select v-model="area">
            <option value="">{{ t('cos.events.allAreas') }}</option>
            <optgroup v-for="r in regions" :key="r.slug" :label="regionName(r)">
              <option :value="r.slug">{{ regionName(r) }}</option>
              <template v-if="r.prefectures.length > 1">
                <option v-for="p in r.prefectures" :key="p.slug" :value="p.slug">
                  　{{ prefName(p) }}
                </option>
              </template>
            </optgroup>
          </select>
        </label>
        <label class="field grow">
          <span>{{ t('cos.events.search') }}</span>
          <input v-model="query" />
        </label>
      </div>
      <div class="chips" role="group" :aria-label="t('cos.events.quickLabel')">
        <button
          v-for="q in quicks"
          :key="q"
          type="button"
          class="chip"
          :class="{ active: quick === q }"
          @click="quick = q"
        >
          {{ t(`cos.events.quick.${q}`) }}
        </button>
      </div>
      <div v-if="quick === 'custom'" class="row">
        <label class="field">
          <span>{{ t('cos.events.from') }}</span>
          <input v-model="from" type="date" :max="to || undefined" />
        </label>
        <label class="field">
          <span>{{ t('cos.events.to') }}</span>
          <input v-model="to" type="date" :min="from || undefined" />
        </label>
      </div>
    </section>

    <p class="muted">{{ loading && !items.length ? t('cos.events.loading') : t('cos.events.total', { n: total }) }}</p>
    <p v-if="failed" class="error">{{ t('cos.events.error') }}</p>
    <p v-else-if="!loading && !items.length" class="empty">{{ t('cos.events.empty') }}</p>

    <ul class="events">
      <li v-for="e in items" :key="e.id" class="event">
        <h3>{{ e.title }}</h3>
        <dl class="info">
          <div class="infoRow">
            <dt><i class="pi pi-calendar"></i>{{ t('cos.events.schedule') }}</dt>
            <dd>
              {{ dateLabel(e) }}<span class="muted"> · {{ timeLabel(e) }}</span>
            </dd>
          </div>
          <div v-if="placeLabel(e)" class="infoRow">
            <dt><i class="pi pi-map-marker"></i>{{ t('cos.events.venue') }}</dt>
            <dd>{{ placeLabel(e) }}</dd>
          </div>
        </dl>
        <a
          v-if="e.source_url"
          class="more"
          :href="e.source_url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ t('cos.events.details') }}<i class="pi pi-arrow-circle-right"></i>
        </a>
      </li>
    </ul>

    <div v-if="items.length < total" class="center">
      <Button :label="loading ? t('cos.events.loading') : t('cos.events.loadMore')" :disabled="loading" severity="secondary" outlined @click="loadMore" />
    </div>

    <footer class="muted small">{{ t('cos.events.footer') }}</footer>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { currentLang, localeTag } from '@/i18n'
import {
  api,
  type CosEvent,
  feedBase,
  feedPath,
  type Prefecture,
  type Region,
} from './cosApi'

const { t } = useI18n()

type Quick = 'upcoming' | 'today' | 'weekend' | 'month' | 'custom'
const quicks: Quick[] = ['upcoming', 'today', 'weekend', 'month', 'custom']
const PAGE_SIZE = 50

const regions = ref<Region[]>([])
const area = ref('')
const quick = ref<Quick>('upcoming')
const from = ref('')
const to = ref('')
const query = ref('')
const debouncedQuery = ref('')

const items = ref<CosEvent[]>([])
const total = ref(0)
const loading = ref(true)
const failed = ref(false)
const copied = ref(false)

let queryTimer: ReturnType<typeof setTimeout> | undefined
watch(query, (v) => {
  clearTimeout(queryTimer)
  queryTimer = setTimeout(() => {
    debouncedQuery.value = v
  }, 300)
})

const feedUrl = computed(() => `${feedBase()}${feedPath(area.value)}`)
const googleUrl = computed(
  () =>
    `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feedUrl.value.replace(/^https?:/, 'webcal:'))}`,
)

// API 只提供中日名称；中文界面用中文名，其余语言沿用日文名
const regionName = (r: Region) => (currentLang.value === 'zh' ? r.zh : r.ja)
const prefName = (p: Prefecture) => (currentLang.value === 'zh' ? p.zh : p.ja)

const prefNames = computed(() => {
  const map = new Map<string, string>()
  for (const r of regions.value)
    for (const p of r.prefectures) map.set(p.ja, prefName(p))
  return map
})

const areaLabel = computed(() => {
  if (!area.value) return t('cos.events.allAreas')
  for (const r of regions.value) {
    if (r.slug === area.value) return regionName(r)
    const p = r.prefectures.find((x) => x.slug === area.value)
    if (p) return prefName(p)
  }
  return area.value
})

function params(offset: number): URLSearchParams {
  const p = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String(offset),
  })
  if (area.value) p.set('area', area.value)
  if (quick.value === 'custom') {
    if (from.value) p.set('from', from.value)
    if (to.value) p.set('to', to.value)
  } else {
    p.set('range', quick.value)
  }
  if (debouncedQuery.value.trim()) p.set('q', debouncedQuery.value.trim())
  return p
}

let requestSeq = 0
async function reload() {
  const seq = ++requestSeq
  loading.value = true
  failed.value = false
  try {
    const page = await api.events(params(0))
    if (seq !== requestSeq) return
    items.value = page.items
    total.value = page.total
  } catch {
    if (seq === requestSeq) failed.value = true
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

async function loadMore() {
  const seq = ++requestSeq
  loading.value = true
  try {
    const page = await api.events(params(items.value.length))
    if (seq !== requestSeq) return
    items.value = [...items.value, ...page.items]
    total.value = page.total
  } catch {
    if (seq === requestSeq) failed.value = true
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch([area, quick, from, to, debouncedQuery], reload)

onMounted(() => {
  reload()
  api.regions().then((r) => {
    regions.value = r
  })
})

// 日期是 Asia/Tokyo 的日历日，按 UTC 解析与格式化可避免本地时区造成偏移
function formatDate(iso: string, withYear: boolean): string {
  return new Intl.DateTimeFormat(localeTag.value, {
    timeZone: 'UTC',
    year: withYear ? 'numeric' : undefined,
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(new Date(`${iso}T00:00:00Z`))
}

function dateLabel(e: CosEvent): string {
  const start = formatDate(e.start_date, true)
  return e.end_date === e.start_date
    ? start
    : `${start} → ${formatDate(e.end_date, false)}`
}

function timeLabel(e: CosEvent): string {
  if (e.is_all_day || !e.start_time) return t('cos.events.allDay')
  return `${e.start_time}${e.end_time ? `–${e.end_time}` : ''}`
}

function placeLabel(e: CosEvent): string {
  const pref = e.prefecture
    ? (prefNames.value.get(e.prefecture) ?? e.prefecture)
    : ''
  return [pref, e.venue].filter(Boolean).join(' · ')
}

function selectAll(ev: FocusEvent) {
  ;(ev.target as HTMLInputElement).select()
}

async function copy() {
  try {
    await navigator.clipboard.writeText(feedUrl.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    window.prompt(t('cos.events.feedUrl'), feedUrl.value)
  }
}
</script>

<style lang="scss" scoped>
.cosPage { width: 100%; max-width: 960px; margin: 0 auto; padding: 20px 16px 40px; color: #2c3e77; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
h1 { margin: 0; font-size: 26px; }
h2 { margin: 0 0 10px; font-size: 17px; }
h3 { margin: 0 0 6px; font-size: 16px; }
.muted { color: #8791b5; margin: 4px 0; }
.small { font-size: 12.5px; }
.error { color: #c0392b; }
.empty, .center { text-align: center; padding: 16px; }
.panel { padding: 16px 18px; margin-bottom: 14px; border: 1px solid #e6e9f5; border-radius: 10px; background: #fff; }
.row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; margin-bottom: 10px; }
.row:last-child { margin-bottom: 0; }
.grow { flex: 1 1 220px; min-width: 0; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; line-height: 16px; }
// 同一行里的输入框 / 下拉 / 按钮统一高度，并按底边对齐
input, select, .linkBtn, .row :deep(.p-button) { box-sizing: border-box; height: 40px; border-radius: 8px; font-size: 14px; }
input, select { padding: 0 10px; border: 1px solid #d9def0; font-family: inherit; background: #fff; color: inherit; }
.linkBtn { display: inline-flex; align-items: center; padding: 0 14px; border: 1px solid #2c53c9; color: #2c53c9; text-decoration: none; white-space: nowrap; }
.row :deep(.p-button) { padding: 0 16px; white-space: nowrap; }
summary { font-size: 14px; cursor: pointer; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 4px; }
.chip { padding: 5px 14px; border: 1px solid #d9def0; border-radius: 999px; background: #fff; color: #56608a; cursor: pointer; }
.chip.active { border-color: #2c53c9; background: #2c53c9; color: #fff; }
.events { list-style: none; padding: 0; margin: 0; }
.event { display: flex; flex-direction: column; padding: 12px 18px 12px; margin-bottom: 16px; border: 1px solid #e6e9f5; border-radius: 12px; background: #fff; }
.event h3 { margin: 0 0 8px; padding-bottom: 6px; border-bottom: 1px solid #2c53c9; color: #2c53c9; font-size: 17px; line-height: 1.4; overflow-wrap: anywhere; }
.info { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0 6px; }
.infoRow { display: grid; grid-template-columns: 6rem 1fr; gap: 8px; align-items: baseline; font-size: 14px; }
.infoRow dt { display: flex; align-items: center; gap: 6px; font-weight: 700; color: #555; white-space: nowrap; }
.infoRow dt i { color: #2c53c9; font-size: 14px; }
.infoRow dd { margin: 0; color: #2c3e77; overflow-wrap: anywhere; }
.infoRow .muted { margin: 0; }
.more { align-self: flex-end; display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; color: #2c53c9; font-size: 14px; font-weight: 700; text-decoration: none; }
.more i { font-size: 16px; }
.more:hover { text-decoration: underline; }
footer { margin-top: 28px; text-align: center; }
@media (max-width: 600px) {
  .infoRow { grid-template-columns: 5rem 1fr; }
}
</style>
