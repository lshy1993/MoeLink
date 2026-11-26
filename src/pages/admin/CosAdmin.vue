<template>
  <div class="cosAdminPage">
    <header class="pageHead">
      <div>
        <h1>{{ t('cos.admin.title') }}</h1>
        <p>{{ t('cos.admin.desc') }}</p>
      </div>
      <div class="headActions">
        <Button :label="t('cos.admin.refresh')" icon="pi pi-refresh" text :loading="loading" @click="load" />
        <Button :label="t('cos.admin.add')" icon="pi pi-plus" size="small" @click="openEdit()" />
      </div>
    </header>

    <p v-if="message" class="notice">{{ message }}</p>
    <div v-if="!loading && !sources.length" class="empty">{{ t('cos.admin.noSources') }}</div>

    <section class="cardList">
      <article v-for="s in sources" :key="s.id" class="sourceCard">
        <div class="cardHead">
          <div>
            <h2>
              {{ s.name }}
              <Tag :value="s.enabled ? t('cos.admin.enabled') : t('cos.admin.disabled')" :severity="s.enabled ? 'success' : 'secondary'" />
            </h2>
            <a :href="s.url" target="_blank" rel="noopener noreferrer" class="url">{{ s.url }}</a>
          </div>
          <label class="switch">
            <input type="checkbox" :checked="s.enabled" @change="toggleEnabled(s)" />
            <span>{{ s.enabled ? t('cos.admin.enabled') : t('cos.admin.disabled') }}</span>
          </label>
        </div>
        <p class="meta">
          {{ t('cos.admin.defaultRegion') }}: {{ s.default_region || '—' }} · {{ t('cos.admin.parserType') }}: {{ s.parser_type }} ·
          {{ t('cos.admin.interval') }}: {{ s.interval_mins }}
        </p>
        <p class="meta">
          {{ t('cos.admin.lastRun') }}: {{ s.last_run_at ? new Date(s.last_run_at).toLocaleString(localeTag) : t('cos.admin.never') }} ·
          {{ t('cos.admin.status') }}: <b :class="['status', s.last_status]">{{ statusLabel(s.last_status) }}</b> ·
          {{ t('cos.admin.count') }}: {{ s.last_event_count }}
        </p>
        <p v-if="s.last_error" class="errorText">{{ s.last_error }}</p>
        <div class="actions">
          <Button :label="busyId === s.id ? t('cos.admin.running') : t('cos.admin.runNow')" size="small" :disabled="busyId !== null" @click="run(s, false)" />
          <Button :label="t('cos.admin.dryRun')" size="small" severity="secondary" outlined :disabled="busyId !== null" @click="run(s, true)" />
          <Button :label="t('cos.admin.edit')" size="small" severity="secondary" text @click="openEdit(s)" />
          <Button :label="t('cos.admin.remove')" size="small" severity="danger" text @click="remove(s)" />
        </div>
      </article>
    </section>

    <section v-if="preview" class="sourceCard">
      <div class="cardHead">
        <h2>{{ t('cos.admin.previewTitle') }} · {{ preview.name }}</h2>
        <Button icon="pi pi-times" text severity="secondary" size="small" @click="preview = null" />
      </div>
      <p class="meta">{{ runResultText(preview.result) }}</p>
      <p v-if="preview.result.error" class="errorText">{{ preview.result.error }}</p>
      <div class="scroll">
        <table>
          <tbody>
            <tr v-for="p in preview.result.preview ?? []" :key="`${p.start_date}|${p.title}|${p.venue ?? ''}`">
              <td>{{ p.start_date }}<template v-if="p.end_date !== p.start_date"> → {{ p.end_date }}</template></td>
              <td>{{ p.is_all_day ? t('cos.events.allDay') : `${p.start_time ?? ''}${p.end_time ? `–${p.end_time}` : ''}` }}</td>
              <td>{{ p.title }}</td>
              <td>{{ [p.prefecture, p.venue].filter(Boolean).join(' · ') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div v-if="editing" class="modal" role="dialog" aria-modal="true">
      <form class="modalBody" @submit.prevent="save">
        <h2>{{ editing.id === null ? t('cos.admin.add') : t('cos.admin.edit') }}</h2>
        <label class="field">
          <span>{{ t('cos.admin.name') }}</span>
          <input v-model="editing.form.name" required maxlength="120" />
        </label>
        <label class="field">
          <span>{{ t('cos.admin.url') }}</span>
          <input v-model="editing.form.url" required type="url" />
        </label>
        <label class="field">
          <span>{{ t('cos.admin.defaultRegion') }}</span>
          <input v-model="editing.form.default_region" />
          <small>{{ t('cos.admin.defaultRegionHint') }}</small>
        </label>
        <div class="row">
          <label class="field grow">
            <span>{{ t('cos.admin.parserType') }}</span>
            <select v-model="editing.form.parser_type">
              <option v-for="p in parserTypes" :key="p" :value="p">{{ p }}</option>
            </select>
          </label>
          <label class="field grow">
            <span>{{ t('cos.admin.interval') }}</span>
            <input v-model.number="editing.form.interval_mins" type="number" min="10" required />
          </label>
        </div>
        <label class="field">
          <span>{{ t('cos.admin.parserConfig') }}</span>
          <textarea v-model="editing.form.parser_config" rows="8" spellcheck="false" />
          <small>{{ t('cos.admin.parserConfigHint') }}</small>
        </label>
        <label class="switch">
          <input v-model="editing.form.enabled" type="checkbox" />
          <span>{{ t('cos.admin.enabled') }}</span>
        </label>
        <p v-if="formError" class="errorText">{{ formError }}</p>
        <div class="actions">
          <Button type="submit" :label="t('cos.admin.save')" size="small" />
          <Button type="button" :label="t('cos.admin.cancel')" size="small" severity="secondary" outlined @click="closeEdit" />
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { localeTag } from '@/i18n'
import { api, errorMessage, type RunResult, type Source } from '../cos/cosApi'

const { t } = useI18n()

const EMPTY_FORM = {
  name: '',
  url: '',
  default_region: '',
  parser_type: 'default',
  parser_config: '{}',
  enabled: true,
  interval_mins: 720,
}
type FormState = typeof EMPTY_FORM

const toast = useToast()
const sources = ref<Source[]>([])
const parserTypes = ref<string[]>(['default'])
const loading = ref(true)
const message = ref('')
const formError = ref('')
const busyId = ref<number | null>(null)
const editing = ref<{ id: number | null; form: FormState } | null>(null)
const preview = ref<{ name: string; result: RunResult } | null>(null)

const statusLabel = (s: string) =>
  s === 'success' || s === 'failed' || s === 'partial'
    ? t(`cos.status.${s}`)
    : s || '—'

const runResultText = (r: RunResult) =>
  t('cos.admin.runResult', {
    status: statusLabel(r.status),
    found: r.found,
    created: r.created,
    updated: r.updated,
  })

async function load() {
  loading.value = true
  try {
    const res = await api.listSources()
    sources.value = res.items
    parserTypes.value = res.parser_types
  } catch (err) {
    message.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(load)

function openEdit(s?: Source) {
  formError.value = ''
  editing.value = s
    ? {
        id: s.id,
        form: {
          name: s.name,
          url: s.url,
          default_region: s.default_region,
          parser_type: s.parser_type,
          parser_config: JSON.stringify(s.parser_config ?? {}, null, 2),
          enabled: s.enabled,
          interval_mins: s.interval_mins,
        },
      }
    : { id: null, form: { ...EMPTY_FORM } }
}

function closeEdit() {
  editing.value = null
  formError.value = ''
}

async function save() {
  if (!editing.value) return
  const { id, form } = editing.value
  let parserConfig: unknown
  try {
    parserConfig = form.parser_config.trim()
      ? JSON.parse(form.parser_config)
      : {}
  } catch {
    formError.value = t('cos.admin.invalidJson')
    return
  }
  try {
    const body = { ...form, parser_config: parserConfig }
    if (id === null) await api.createSource(body)
    else await api.updateSource(id, body)
    closeEdit()
    toast.add({
      severity: 'success',
      summary: t('cos.admin.saved'),
      life: 2500,
    })
    await load()
  } catch (err) {
    formError.value = errorMessage(err)
  }
}

async function toggleEnabled(s: Source) {
  try {
    await api.updateSource(s.id, { enabled: !s.enabled })
    await load()
  } catch (err) {
    message.value = errorMessage(err)
  }
}

async function remove(s: Source) {
  if (!window.confirm(t('cos.admin.confirmDelete', { name: s.name }))) return
  try {
    await api.deleteSource(s.id)
    toast.add({
      severity: 'success',
      summary: t('cos.admin.deleted'),
      life: 2500,
    })
    await load()
  } catch (err) {
    message.value = errorMessage(err)
  }
}

async function run(s: Source, dryRun: boolean) {
  busyId.value = s.id
  message.value = ''
  preview.value = null
  try {
    const result = await api.runSource(s.id, dryRun)
    if (dryRun) preview.value = { name: s.name, result }
    else
      message.value = `${runResultText(result)}${result.error ? ` ${result.error}` : ''}`
    await load()
  } catch (err) {
    message.value = errorMessage(err)
  } finally {
    busyId.value = null
  }
}
</script>

<style lang="scss" scoped>
.cosAdminPage { width: 100%; max-width: 1150px; }
.pageHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; flex-wrap: wrap; }
.headActions { display: flex; gap: 8px; align-items: center; }
h1 { margin: 0; color: #2c3e77; font-size: 24px; }
.pageHead p { margin: 6px 0 0; color: #8791b5; font-size: 12.5px; line-height: 1.5; }
.notice { padding: 8px 12px; border-radius: 8px; background: #eef1fb; color: #2c3e77; }
.empty { padding: 20px; text-align: center; color: #8791b5; }
.cardList { display: flex; flex-direction: column; gap: 12px; margin-bottom: 14px; }
.sourceCard { padding: 16px 18px; margin-bottom: 12px; border: 1px solid #e6e9f5; border-radius: 10px; background: #fff; }
.cardHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.cardHead h2 { margin: 0 0 4px; font-size: 17px; color: #2c3e77; }
.url { font-size: 12.5px; color: #2c53c9; word-break: break-all; }
.meta { margin: 6px 0 0; font-size: 12.5px; color: #56608a; }
.errorText { margin: 6px 0 0; font-size: 12.5px; color: #c0392b; word-break: break-all; }
.status.success { color: #1b7a3a; }
.status.failed { color: #c0392b; }
.actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.switch { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; }
.scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
td { padding: 6px 8px; border-top: 1px solid #e6e9f5; vertical-align: top; }
.modal { position: fixed; inset: 0; z-index: 2000; display: flex; justify-content: center; align-items: flex-start; padding: 32px 16px; overflow-y: auto; background: rgba(20, 28, 60, 0.4); }
.modalBody { width: 100%; max-width: 560px; padding: 20px; border-radius: 12px; background: #fff; }
.modalBody h2 { margin: 0 0 12px; color: #2c3e77; }
.field { display: flex; flex-direction: column; gap: 4px; margin-bottom: 10px; font-size: 13px; }
.field small { color: #8791b5; }
.row { display: flex; gap: 10px; }
.grow { flex: 1; }
input, select, textarea { padding: 8px 10px; border: 1px solid #d9def0; border-radius: 8px; font: inherit; background: #fff; color: inherit; }
textarea { font-family: ui-monospace, Menlo, monospace; font-size: 12.5px; }
</style>
