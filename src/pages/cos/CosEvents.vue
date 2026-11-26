<template>
  <div class="cosPage">
    <header class="head">
      <div>
        <h1>🎭 {{ t.title }}</h1>
        <p class="muted">{{ t.subtitle }}</p>
      </div>
      <Button :label="t.switchLang" size="small" severity="secondary" outlined @click="toggleLang" />
    </header>

    <section class="panel">
      <h2>{{ t.subscribe }}</h2>
      <div class="row">
        <label class="field grow">
          <span>{{ t.feedUrl }}</span>
          <input readonly :value="feedUrl" @focus="selectAll" />
        </label>
        <Button :label="copied ? t.copied : t.copy" size="small" @click="copy" />
        <a class="linkBtn" :href="`${feedUrl}?download=1`">{{ t.downloadIcs }}</a>
        <a class="linkBtn" :href="googleUrl" target="_blank" rel="noopener noreferrer">{{ t.googleOpen }}</a>
      </div>
      <p class="muted small">{{ t.subscribeArea }}：{{ areaLabel }}</p>
      <details>
        <summary>{{ t.googleGuide }}</summary>
        <ol>
          <li>{{ t.googleStep1 }}</li>
          <li>{{ t.googleStep2 }}</li>
          <li>{{ t.googleStep3 }}</li>
        </ol>
        <p class="muted small">{{ t.appleHint }}</p>
      </details>
    </section>

    <section class="panel">
      <div class="row">
        <label class="field">
          <span>{{ t.area }}</span>
          <select v-model="area">
            <option value="">{{ t.allAreas }}</option>
            <optgroup v-for="r in regions" :key="r.slug" :label="regionName(r)">
              <option :value="r.slug">{{ regionName(r) }}</option>
              <template v-if="r.prefectures.length > 1">
                <option v-for="p in r.prefectures" :key="p.slug" :value="p.slug">
                  　{{ lang === 'ja' ? p.ja : p.zh }}
                </option>
              </template>
            </optgroup>
          </select>
        </label>
        <label class="field grow">
          <span>{{ t.search }}</span>
          <input v-model="query" />
        </label>
      </div>
      <div class="chips" role="group" :aria-label="t.quick">
        <button
          v-for="q in quicks"
          :key="q"
          type="button"
          class="chip"
          :class="{ active: quick === q }"
          @click="quick = q"
        >
          {{ t[q] }}
        </button>
      </div>
      <div v-if="quick === 'custom'" class="row">
        <label class="field">
          <span>{{ t.from }}</span>
          <input v-model="from" type="date" :max="to || undefined" />
        </label>
        <label class="field">
          <span>{{ t.to }}</span>
          <input v-model="to" type="date" :min="from || undefined" />
        </label>
      </div>
    </section>

    <p class="muted">{{ loading && !items.length ? t.loading : t.total(total) }}</p>
    <p v-if="failed" class="error">{{ t.error }}</p>
    <p v-else-if="!loading && !items.length" class="empty">{{ t.empty }}</p>

    <ul class="events">
      <li v-for="e in items" :key="e.id" class="event">
        <div class="when">
          <strong>
            {{ formatDate(e.start_date, true) }}<template v-if="e.end_date !== e.start_date"> – {{ formatDate(e.end_date, false) }}</template>
          </strong>
          <span class="muted">{{ timeLabel(e) }}</span>
        </div>
        <div class="what">
          <h3>{{ e.title }}</h3>
          <p v-if="placeLabel(e)" class="muted">📍 {{ placeLabel(e) }}</p>
          <a v-if="e.source_url" :href="e.source_url" target="_blank" rel="noopener noreferrer">{{ t.source }} ↗</a>
        </div>
      </li>
    </ul>

    <div v-if="items.length < total" class="center">
      <Button :label="loading ? t.loading : t.loadMore" :disabled="loading" severity="secondary" outlined @click="loadMore" />
    </div>

    <footer class="muted small">{{ t.footer }}</footer>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { computed, onMounted, ref, watch } from 'vue'
import { api, type CosEvent, feedBase, feedPath, type Region } from './cosApi'
import { lang, t, toggleLang } from './i18n'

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

const regionName = (r: Region) => (lang.value === 'ja' ? r.ja : r.zh)

const prefNames = computed(() => {
  const map = new Map<string, string>()
  for (const r of regions.value)
    for (const p of r.prefectures)
      map.set(p.ja, lang.value === 'ja' ? p.ja : p.zh)
  return map
})

const areaLabel = computed(() => {
  if (!area.value) return t.value.allAreas
  for (const r of regions.value) {
    if (r.slug === area.value) return regionName(r)
    const p = r.prefectures.find((x) => x.slug === area.value)
    if (p) return lang.value === 'ja' ? p.ja : p.zh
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
  return new Intl.DateTimeFormat(lang.value === 'ja' ? 'ja-JP' : 'zh-CN', {
    timeZone: 'UTC',
    year: withYear ? 'numeric' : undefined,
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(new Date(`${iso}T00:00:00Z`))
}

function timeLabel(e: CosEvent): string {
  if (e.is_all_day || !e.start_time) return t.value.allDay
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
    window.prompt(t.value.feedUrl, feedUrl.value)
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
.row { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px; }
.grow { flex: 1 1 220px; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; margin-bottom: 6px; }
input, select { padding: 8px 10px; border: 1px solid #d9def0; border-radius: 8px; font: inherit; background: #fff; color: inherit; }
.linkBtn { padding: 7px 12px; margin-bottom: 6px; border: 1px solid #2c53c9; border-radius: 8px; color: #2c53c9; font-size: 13px; text-decoration: none; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 4px; }
.chip { padding: 5px 14px; border: 1px solid #d9def0; border-radius: 999px; background: #fff; color: #56608a; cursor: pointer; }
.chip.active { border-color: #2c53c9; background: #2c53c9; color: #fff; }
.events { list-style: none; padding: 0; margin: 0; }
.event { display: grid; grid-template-columns: 11rem 1fr; gap: 16px; padding: 14px 18px; margin-bottom: 10px; border: 1px solid #e6e9f5; border-radius: 10px; background: #fff; }
.when { display: flex; flex-direction: column; }
.what p { margin: 4px 0; }
.what a { font-size: 13px; color: #2c53c9; }
footer { margin-top: 28px; text-align: center; }
@media (max-width: 600px) {
  .event { grid-template-columns: 1fr; gap: 4px; }
}
</style>
