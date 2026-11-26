<template>
  <div class="annAdminPage">
    <h2>{{ $t('announcementAdmin.title') }}</h2>
    <p class="hint">
      {{ $t('announcementAdmin.hint') }}
    </p>

    <div class="toolbar">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        class="tab"
        :class="{ active: filter === tab.value }"
        @click="setFilter(tab.value)"
      >
        {{ tab.label }}<span v-if="count(tab.value) !== null" class="cnt">{{ count(tab.value) }}</span>
      </button>
      <span class="spacer"></span>
      <Button :label="$t('announcementAdmin.actions.create')" icon="pi pi-plus" size="small" @click="openCreateDialog" />
      <Button :label="$t('announcementAdmin.actions.refresh')" icon="pi pi-refresh" size="small" severity="secondary" outlined @click="load" />
    </div>

    <DataTable :value="rows" :loading="loading" dataKey="id" class="annTable">
      <Column field="id" header="ID" style="width: 56px" />
      <Column :header="$t('announcementAdmin.columns.type')" style="width: 70px">
        <template #body="{ data }">{{ data.kind === 'image' ? $t('announcementAdmin.kind.image') : $t('announcementAdmin.kind.text') }}</template>
      </Column>
      <Column :header="$t('announcementAdmin.columns.content')" style="min-width: 240px">
        <template #body="{ data }">
          <div class="cellTitle">{{ data.title || (data.kind === 'image' ? $t('announcementAdmin.kind.imageTitle') : '') }}</div>
          <div v-if="data.content" class="cellBody">{{ data.content }}</div>
        </template>
      </Column>
      <Column :header="$t('announcementAdmin.columns.status')" style="width: 90px">
        <template #body="{ data }">
          <Tag :value="statusMeta(data.status).label" :severity="statusMeta(data.status).severity" />
        </template>
      </Column>
      <Column :header="$t('announcementAdmin.columns.publishAt')" style="width: 160px">
        <template #body="{ data }">{{ fmt(data.publish_at) }}</template>
      </Column>
      <Column :header="$t('announcementAdmin.columns.actions')" style="width: 300px">
        <template #body="{ data }">
          <div class="rowActions">
            <Button :label="$t('announcementAdmin.actions.preview')" icon="pi pi-eye" size="small" severity="secondary" text @click="previewRow(data)" />
            <Button v-if="data.status !== 'withdrawn'" :label="$t('announcementAdmin.actions.edit')" icon="pi pi-pencil" size="small" severity="secondary" text @click="edit(data)" />
            <Button v-if="data.status === 'published' || data.status === 'scheduled'" :label="data.status === 'scheduled' ? $t('announcementAdmin.actions.cancelPublish') : $t('announcementAdmin.actions.withdraw')" icon="pi pi-ban" size="small" severity="warn" text @click="withdraw(data)" />
            <Button :label="$t('announcementAdmin.actions.delete')" icon="pi pi-trash" size="small" severity="danger" text @click="remove(data)" />
          </div>
        </template>
      </Column>
      <template #empty>{{ $t('announcementAdmin.empty') }}</template>
    </DataTable>

    <Dialog v-model:visible="editorVisible" modal
      :header="form.id ? $t('announcementAdmin.editor.editTitle', { id: form.id }) : $t('announcementAdmin.editor.createTitle')"
      :style="{ width: 'min(720px, 94vw)' }"
      :breakpoints="{ '720px': '96vw' }"
      @hide="resetForm">
      <section class="editor">
        <div class="formGrid">
          <label>{{ $t('announcementAdmin.editor.type') }}</label>
          <div class="radios">
            <label><input v-model="form.kind" type="radio" value="text" :disabled="!!form.id" /> {{ $t('announcementAdmin.editor.kindText') }}</label>
            <label><input v-model="form.kind" type="radio" value="image" :disabled="!!form.id" /> {{ $t('announcementAdmin.editor.kindImage') }}</label>
          </div>

          <label>{{ form.kind === 'image' ? $t('announcementAdmin.editor.remarkName') : $t('announcementAdmin.editor.titleLabel') }}</label>
          <InputText v-model="form.title" maxlength="200" fluid />

          <template v-if="form.kind === 'text'">
            <label>{{ $t('announcementAdmin.editor.body') }}</label>
            <Textarea v-model="form.content" rows="6" maxlength="5000" fluid />
          </template>
          <template v-else>
            <label>{{ $t('announcementAdmin.editor.image') }}</label>
            <div>
              <input ref="file" type="file" accept="image/png,image/jpeg,image/gif,image/webp" @change="onFile" />
              <div class="dim">{{ form.id ? $t('announcementAdmin.editor.imageHintEdit') : $t('announcementAdmin.editor.imageHint') }}</div>
              <img v-if="form.imagePreview" :src="form.imagePreview" class="thumb" :alt="$t('announcementAdmin.editor.previewAlt')" />
            </div>
          </template>

          <label>{{ $t('announcementAdmin.editor.publishMode') }}</label>
          <div class="radios">
            <template v-if="!form.id || form.status === 'scheduled'">
              <label><input v-model="form.mode" type="radio" value="now" /> {{ $t('announcementAdmin.editor.publishNow') }}</label>
              <label><input v-model="form.mode" type="radio" value="schedule" /> {{ $t('announcementAdmin.editor.publishSchedule') }}</label>
              <input v-if="form.mode === 'schedule'" v-model="form.publishAt" type="datetime-local" class="dt" />
            </template>
            <span v-else class="dim">{{ $t('announcementAdmin.editor.alreadyPublished') }}</span>
          </div>
        </div>
      </section>
      <template #footer>
        <Button :label="$t('announcementAdmin.actions.preview')" icon="pi pi-eye" severity="secondary" outlined @click="previewForm" />
        <Button :label="$t('announcementAdmin.actions.cancel')" severity="secondary" text @click="closeEditor" />
        <Button :label="form.id ? $t('announcementAdmin.editor.saveChanges') : (form.mode === 'now' ? $t('announcementAdmin.editor.publishNow') : $t('announcementAdmin.editor.createScheduled'))"
          icon="pi pi-check" :loading="saving" @click="save" />
      </template>
    </Dialog>

    <announcement-popup :announcement="preview" :visible="!!preview" :image-src="previewImage" @close="closePreview" />
  </div>
</template>

<script>
import axios from 'axios'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import AnnouncementPopup from '@/components/AnnouncementPopup.vue'
import { localeTag } from '@/i18n'
import { GetApi, GetToken } from '@/utils'

const MAX_IMAGE = 3 * 1024 * 1024
const STATUS = {
  published: {
    labelKey: 'announcementAdmin.status.published',
    severity: 'success',
  },
  scheduled: {
    labelKey: 'announcementAdmin.status.scheduled',
    severity: 'info',
  },
  history: {
    labelKey: 'announcementAdmin.status.history',
    severity: 'secondary',
  },
  withdrawn: {
    labelKey: 'announcementAdmin.status.withdrawn',
    severity: 'warn',
  },
}

const emptyForm = () => ({
  id: null,
  status: null,
  kind: 'text',
  title: '',
  content: '',
  mode: 'now',
  publishAt: '',
  imageData: '',
  imagePreview: '',
})

export default {
  name: 'AdminAnnouncements',
  components: {
    Button,
    Column,
    DataTable,
    Dialog,
    InputText,
    Tag,
    Textarea,
    AnnouncementPopup,
  },
  setup() {
    return { toast: useToast(), confirmService: useConfirm() }
  },
  data() {
    return {
      rows: [],
      counts: {},
      filter: '',
      loading: false,
      saving: false,
      editorVisible: false,
      form: emptyForm(),
      preview: null,
      previewImage: '',
    }
  },
  computed: {
    tabs() {
      return [
        { label: this.$t('announcementAdmin.tabs.all'), value: '' },
        {
          label: this.$t('announcementAdmin.status.published'),
          value: 'published',
        },
        {
          label: this.$t('announcementAdmin.status.scheduled'),
          value: 'scheduled',
        },
        {
          label: this.$t('announcementAdmin.status.history'),
          value: 'history',
        },
        {
          label: this.$t('announcementAdmin.status.withdrawn'),
          value: 'withdrawn',
        },
      ]
    },
  },
  mounted() {
    this.load()
  },
  beforeUnmount() {
    this.revoke()
  },
  methods: {
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    statusMeta(s) {
      const meta = STATUS[s]
      return meta
        ? { label: this.$t(meta.labelKey), severity: meta.severity }
        : { label: s, severity: 'secondary' }
    },
    fmt(d) {
      return d
        ? new Date(d).toLocaleString(localeTag.value, { hour12: false })
        : '—'
    },
    count(v) {
      if (v === '') return Object.values(this.counts).reduce((a, b) => a + b, 0)
      return this.counts[v] ?? 0
    },
    errMsg(err, fallback) {
      return err.response?.data?.error || fallback
    },
    setFilter(v) {
      this.filter = v
      this.load()
    },
    async load() {
      this.loading = true
      try {
        const res = await axios.get(GetApi('/announcement/admin/list'), {
          headers: this.headers(),
          params: { status: this.filter || undefined, limit: 200 },
        })
        this.rows = res.data.announcements || []
        this.counts = res.data.counts || {}
      } catch (err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('announcementAdmin.toast.loadFailed'),
          detail: this.errMsg(
            err,
            this.$t('announcementAdmin.toast.loadFailedDetail'),
          ),
          life: 3000,
        })
      }
      this.loading = false
    },
    onFile(e) {
      const f = e.target.files?.[0]
      if (!f) return
      if (f.size > MAX_IMAGE) {
        this.toast.add({
          severity: 'warn',
          summary: this.$t('announcementAdmin.toast.imageTooLarge'),
          detail: this.$t('announcementAdmin.toast.imageTooLargeDetail'),
          life: 3000,
        })
        e.target.value = ''
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        this.form.imageData = reader.result
        this.form.imagePreview = reader.result
      }
      reader.readAsDataURL(f)
    },
    // datetime-local 取值是本地时间，转成 ISO 以免时区错位
    publishAtISO() {
      if (this.form.mode !== 'schedule') return null
      const d = new Date(this.form.publishAt)
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
    },
    async save() {
      const f = this.form
      const publish_at = this.publishAtISO()
      if (publish_at === undefined) {
        this.toast.add({
          severity: 'warn',
          summary: this.$t('announcementAdmin.toast.selectPublishTime'),
          life: 2500,
        })
        return
      }
      if (f.mode === 'schedule' && new Date(publish_at) <= new Date()) {
        this.toast.add({
          severity: 'warn',
          summary: this.$t('announcementAdmin.toast.scheduleMustBeFuture'),
          life: 2500,
        })
        return
      }
      if (!f.id && f.kind === 'image' && !f.imageData) {
        this.toast.add({
          severity: 'warn',
          summary: this.$t('announcementAdmin.toast.selectImage'),
          life: 2500,
        })
        return
      }
      const payload = { title: f.title }
      if (f.kind === 'text') payload.content = f.content
      if (f.imageData) payload.image_base64 = f.imageData
      if (!f.id || f.status === 'scheduled') payload.publish_at = publish_at
      this.saving = true
      try {
        if (f.id) {
          await axios.put(GetApi(`/announcement/admin/${f.id}`), payload, {
            headers: this.headers(),
          })
        } else {
          await axios.post(
            GetApi('/announcement/admin'),
            { ...payload, kind: f.kind },
            { headers: this.headers() },
          )
        }
        this.toast.add({
          severity: 'success',
          summary: f.id
            ? this.$t('announcementAdmin.toast.saved')
            : this.$t('announcementAdmin.toast.created'),
          life: 2000,
        })
        this.closeEditor()
        this.load()
      } catch (err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('announcementAdmin.toast.saveFailed'),
          detail: this.errMsg(
            err,
            this.$t('announcementAdmin.toast.saveFailed'),
          ),
          life: 3500,
        })
      }
      this.saving = false
    },
    async edit(row) {
      this.form = {
        ...emptyForm(),
        id: row.id,
        status: row.status,
        kind: row.kind,
        title: row.title,
        content: row.content || '',
        mode: row.status === 'scheduled' ? 'schedule' : 'now',
        publishAt:
          row.status === 'scheduled' ? this.toLocalInput(row.publish_at) : '',
      }
      this.editorVisible = true
      if (row.kind === 'image')
        this.form.imagePreview = await this.fetchImage(row.id)
    },
    openCreateDialog() {
      this.resetForm()
      this.editorVisible = true
    },
    closeEditor() {
      this.editorVisible = false
      this.resetForm()
    },
    toLocalInput(iso) {
      const d = new Date(iso)
      const p = (n) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
    },
    resetForm() {
      if (this.form.imagePreview.startsWith('blob:'))
        URL.revokeObjectURL(this.form.imagePreview)
      this.form = emptyForm()
      if (this.$refs.file) this.$refs.file.value = ''
    },
    // 后台图片需要鉴权，不能直接当 <img src>，改为取 blob
    async fetchImage(id) {
      try {
        const res = await axios.get(GetApi(`/announcement/admin/${id}/image`), {
          headers: this.headers(),
          responseType: 'blob',
        })
        return URL.createObjectURL(res.data)
      } catch (_err) {
        return ''
      }
    },
    async previewRow(row) {
      this.revoke()
      this.previewImage =
        row.kind === 'image' ? await this.fetchImage(row.id) : ''
      this.preview = {
        id: row.id,
        kind: row.kind,
        title: row.title,
        content: row.content,
      }
    },
    previewForm() {
      const f = this.form
      if (f.kind === 'image' && !f.imagePreview) {
        this.toast.add({
          severity: 'warn',
          summary: this.$t('announcementAdmin.toast.selectImageFirst'),
          life: 2000,
        })
        return
      }
      this.revoke()
      this.previewImage = f.kind === 'image' ? f.imagePreview : ''
      this.preview = {
        id: f.id || 0,
        kind: f.kind,
        title: f.title,
        content: f.content,
      }
    },
    closePreview() {
      this.preview = null
      this.revoke()
    },
    revoke() {
      if (this.previewImage.startsWith('blob:'))
        URL.revokeObjectURL(this.previewImage)
      this.previewImage = ''
    },
    withdraw(row) {
      this.confirmService.require({
        message:
          row.status === 'scheduled'
            ? this.$t('announcementAdmin.confirm.cancelScheduledMessage', {
                id: row.id,
              })
            : this.$t('announcementAdmin.confirm.withdrawMessage', {
                id: row.id,
              }),
        header:
          row.status === 'scheduled'
            ? this.$t('announcementAdmin.confirm.cancelScheduledHeader')
            : this.$t('announcementAdmin.confirm.withdrawHeader'),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.$t('announcementAdmin.confirm.accept'),
        rejectLabel: this.$t('announcementAdmin.confirm.reject'),
        accept: async () => {
          try {
            await axios.post(
              GetApi(`/announcement/admin/${row.id}/withdraw`),
              {},
              { headers: this.headers() },
            )
            this.toast.add({
              severity: 'success',
              summary: this.$t('announcementAdmin.toast.withdrawn'),
              life: 2000,
            })
            this.load()
          } catch (err) {
            this.toast.add({
              severity: 'error',
              summary: this.$t('announcementAdmin.toast.actionFailed'),
              detail: this.errMsg(
                err,
                this.$t('announcementAdmin.toast.actionFailed'),
              ),
              life: 3000,
            })
          }
        },
      })
    },
    remove(row) {
      this.confirmService.require({
        message: this.$t('announcementAdmin.confirm.deleteMessage', {
          id: row.id,
        }),
        header: this.$t('announcementAdmin.confirm.deleteHeader'),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.$t('announcementAdmin.confirm.delete'),
        rejectLabel: this.$t('announcementAdmin.confirm.reject'),
        accept: async () => {
          try {
            await axios.delete(GetApi(`/announcement/admin/${row.id}`), {
              headers: this.headers(),
            })
            if (this.form.id === row.id) this.resetForm()
            this.toast.add({
              severity: 'success',
              summary: this.$t('announcementAdmin.toast.deleted'),
              life: 2000,
            })
            this.load()
          } catch (err) {
            this.toast.add({
              severity: 'error',
              summary: this.$t('announcementAdmin.toast.deleteFailed'),
              detail: this.errMsg(
                err,
                this.$t('announcementAdmin.toast.deleteFailed'),
              ),
              life: 3000,
            })
          }
        },
      })
    },
  },
}
</script>

<style lang="scss" scoped>
.annAdminPage {
  max-width: 1100px;

  h2 { margin: 0 0 6px; }
  .hint { margin: 0 0 18px; color: #8892b8; font-size: 13px; }
}

.editor {
  background: #fff;
  border: 1px solid #e6e9f5;
  border-radius: 10px;
  padding: 16px 18px;
  margin-bottom: 20px;

  h3 { margin: 0 0 12px; font-size: 15px; }
}

.formGrid {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: 12px 14px;
  align-items: start;

  > label { padding-top: 8px; color: #555; font-size: 13px; }
}

.radios {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding-top: 6px;

  label { font-size: 13px; }
}

.dt { padding: 4px 8px; border: 1px solid #ccd3ea; border-radius: 6px; }
.dim { color: #9aa2c5; font-size: 12px; margin-top: 4px; }
.thumb { display: block; max-width: 240px; max-height: 160px; margin-top: 8px; border-radius: 6px; border: 1px solid #e6e9f5; }
.actions { display: flex; gap: 8px; margin-top: 16px; }

.toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;

  .spacer { flex: 1; }
}

.tab {
  padding: 5px 12px;
  border: 1px solid #e6e9f5;
  border-radius: 16px;
  background: #fff;
  color: #555;
  cursor: pointer;
  font-size: 13px;

  &.active { background: #2c53c9; border-color: #2c53c9; color: #fff; }
  .cnt { margin-left: 6px; opacity: 0.7; }
}

.cellTitle { font-weight: 600; word-break: break-word; }
.cellBody { color: #8892b8; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 360px; }
.rowActions { display: flex; flex-wrap: wrap; gap: 2px; }

@media (max-width: 720px) {
  .formGrid { grid-template-columns: 1fr; }
}
</style>
