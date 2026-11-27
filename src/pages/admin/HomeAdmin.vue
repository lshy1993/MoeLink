<template>
  <div class="homeAdminPage">
    <header class="pageHead">
      <div>
        <h1>{{ t('homeAdmin.title') }}</h1>
        <p>{{ t('homeAdmin.desc') }}</p>
      </div>
      <div class="headActions">
        <Button :label="t('homeAdmin.reset')" icon="pi pi-undo" severity="secondary" text :disabled="busy" @click="reset" />
        <Button :label="t('homeAdmin.save')" icon="pi pi-check" size="small" :loading="busy" :disabled="!dirty" @click="save" />
      </div>
    </header>

    <p v-if="dirty" class="notice">{{ t('homeAdmin.unsaved') }}</p>
    <p v-if="error" class="errorText">{{ error }}</p>

    <section class="previewShell">
      <div class="previewHead">
        <div>
          <h2>{{ t('homeAdmin.preview') }}</h2>
          <p class="hint">{{ t('homeAdmin.previewHint') }}</p>
        </div>
        <div class="legend">
          <span><i class="dot on" />{{ t('homeAdmin.shown') }}</span>
          <span><i class="dot off" />{{ t('homeAdmin.hidden') }}</span>
        </div>
      </div>

      <div class="previewHero"><span class="logo">MoeLink</span></div>

      <div class="cardGrid">
        <article
          v-for="(b, i) in cardBlocks"
          :key="b.key"
          class="previewCard"
          :class="{ off: !b.enabled, wide: isWide(b.key), dragging: drag?.key === b.key, over: overKey === b.key }"
          draggable="true"
          @dragstart="onDragStart('card', i, b, $event)"
          @dragover.prevent="overKey = b.key"
          @dragleave="overKey = overKey === b.key ? '' : overKey"
          @drop.prevent="onDrop('card', i)"
          @dragend="endDrag"
        >
          <span class="dragHandle" :title="t('homeAdmin.dragHint')">⠿</span>
          <div class="cardTop">
            <span class="icon" aria-hidden="true">{{ iconOf(b.key) }}</span>
            <h3>{{ titleOf(b.key) }}</h3>
          </div>
          <template v-if="isBlog(b.key)">
            <ul v-if="posts.length" class="postLines">
              <li v-for="p in posts" :key="p.id">{{ p.title }}</li>
            </ul>
            <p v-else class="cardDesc">{{ t('home.blogDesc') }}</p>
          </template>
          <p v-else-if="descOf(b.key)" class="cardDesc">{{ descOf(b.key) }}</p>
          <div v-if="tagOf(b.key)" class="cardTag">{{ tagOf(b.key) }}</div>
          <div class="cardTools">
            <label class="switch">
              <input v-model="b.enabled" type="checkbox" />
              <span>{{ b.enabled ? t('homeAdmin.shown') : t('homeAdmin.hidden') }}</span>
            </label>
            <span class="moves">
              <Button icon="pi pi-arrow-up" text rounded size="small" severity="secondary" :aria-label="t('homeAdmin.moveUp')" :disabled="i === 0" @click="reorder('card', i, i - 1)" />
              <Button icon="pi pi-arrow-down" text rounded size="small" severity="secondary" :aria-label="t('homeAdmin.moveDown')" :disabled="i === cardBlocks.length - 1" @click="reorder('card', i, i + 1)" />
            </span>
          </div>
        </article>
      </div>

      <div class="quickHead">{{ t('homeAdmin.quick') }}</div>
      <nav class="quickPreview">
        <div
          v-for="(b, i) in quickBlocks"
          :key="b.key"
          class="quickItem"
          :class="{ off: !b.enabled, dragging: drag?.key === b.key, over: overKey === b.key }"
          draggable="true"
          @dragstart="onDragStart('quick', i, b, $event)"
          @dragover.prevent="overKey = b.key"
          @dragleave="overKey = overKey === b.key ? '' : overKey"
          @drop.prevent="onDrop('quick', i)"
          @dragend="endDrag"
        >
          <span class="grip" :title="t('homeAdmin.dragHint')">⠿</span>
          <span class="icon" aria-hidden="true">{{ iconOf(b.key) }}</span>
          <span>{{ titleOf(b.key) }}</span>
          <input v-model="b.enabled" type="checkbox" :title="b.enabled ? t('homeAdmin.hidden') : t('homeAdmin.shown')" />
        </div>
      </nav>
    </section>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import axios from 'axios'
import { GetApi } from '@/utils'
import { adminRequest } from '@/utils/adminRequest'
import { HOME_BLOCKS, type HomeSection } from '../home/blocks'

interface LayoutBlock {
  key: string
  section: HomeSection
  enabled: boolean
}

interface BlogPost {
  id: number
  title: string
}

const { t } = useI18n()
const toast = useToast()

const blocks = ref<LayoutBlock[]>([])
const posts = ref<BlogPost[]>([])
const saved = ref('')
const busy = ref(false)
const error = ref('')

const drag = ref<{ section: HomeSection; index: number; key: string } | null>(null)
const overKey = ref('')

const def = (key: string) => HOME_BLOCKS[key]
const iconOf = (key: string) => def(key)?.icon ?? '▦'
const titleOf = (key: string) => t(def(key)?.titleKey ?? key)
const descOf = (key: string) => {
  const k = def(key)?.descKey
  return k ? t(k) : ''
}
const tagOf = (key: string) => {
  const k = def(key)?.tagKey
  return k ? t(k) : ''
}
const isWide = (key: string) => def(key)?.wide === true
const isBlog = (key: string) => def(key)?.special === 'blog'

const snapshot = (list: LayoutBlock[]) => JSON.stringify(list.map((b) => [b.key, b.enabled]))
const dirty = computed(() => snapshot(blocks.value) !== saved.value)

const cardBlocks = computed(() => blocks.value.filter((b) => b.section === 'card'))
const quickBlocks = computed(() => blocks.value.filter((b) => b.section === 'quick'))

function apply(list: LayoutBlock[]) {
  // 只保留前端认识的区块，避免服务端新增了前端还没有的 key
  blocks.value = list.filter((b) => HOME_BLOCKS[b.key]).map((b) => ({ ...b }))
  saved.value = snapshot(blocks.value)
}

function errorText(err: unknown): string {
  const e = err as { response?: { data?: { error?: string } }; message?: string }
  return e.response?.data?.error ?? e.message ?? String(err)
}

async function load() {
  error.value = ''
  try {
    const res = await adminRequest<{ blocks: LayoutBlock[] }>({ url: GetApi('/home-layout/admin') })
    apply(res.blocks)
  } catch (err) {
    error.value = errorText(err)
  }
}

async function loadPosts() {
  try {
    const res = await axios.get(GetApi('/blog/list'), { params: { limit: 3 } })
    posts.value = res.data?.posts ?? []
  } catch {
    // 预览里只是可选的博客摘要，失败时回退到说明文字
  }
}

onMounted(() => {
  load()
  loadPosts()
})

/**
 * 只调整同一分区内的顺序。区块在数组中的原始位置保持不变，
 * 这样卡片区和快捷入口的排序互不影响，保存时也不会打乱另一区。
 */
function reorder(section: HomeSection, from: number, to: number) {
  if (from === to || to < 0) return
  const indices = blocks.value
    .map((b, i) => (b.section === section ? i : -1))
    .filter((i) => i >= 0)
  if (from >= indices.length || to >= indices.length) return
  const items = indices.map((i) => blocks.value[i])
  const [moved] = items.splice(from, 1)
  items.splice(to, 0, moved)
  const list = [...blocks.value]
  indices.forEach((idx, j) => {
    const item = items[j]
    if (item) list[idx] = item
  })
  blocks.value = list
}

function onDragStart(section: HomeSection, index: number, b: LayoutBlock, e: Event) {
  drag.value = { section, index, key: b.key }
  overKey.value = ''
  const de = e as DragEvent
  if (de.dataTransfer) {
    de.dataTransfer.effectAllowed = 'move'
    de.dataTransfer.setData('text/plain', b.key)
  }
}

function onDrop(section: HomeSection, to: number) {
  if (drag.value && drag.value.section === section) {
    reorder(section, drag.value.index, to)
  }
  endDrag()
}

function endDrag() {
  drag.value = null
  overKey.value = ''
}

async function save() {
  busy.value = true
  error.value = ''
  try {
    const res = await adminRequest<{ blocks: LayoutBlock[] }>({
      method: 'PUT',
      url: GetApi('/home-layout/admin'),
      data: { blocks: blocks.value.map((b) => ({ key: b.key, enabled: b.enabled })) },
    })
    apply(res.blocks)
    toast.add({ severity: 'success', summary: t('homeAdmin.saved'), life: 2500 })
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = false
  }
}

async function reset() {
  if (!window.confirm(t('homeAdmin.resetConfirm'))) return
  busy.value = true
  error.value = ''
  try {
    const res = await adminRequest<{ blocks: LayoutBlock[] }>({
      method: 'DELETE',
      url: GetApi('/home-layout/admin'),
    })
    apply(res.blocks)
    toast.add({ severity: 'success', summary: t('homeAdmin.resetDone'), life: 2500 })
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = false
  }
}
</script>

<style lang="scss" scoped>
.homeAdminPage { width: 100%; max-width: 1080px; }
.pageHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; flex-wrap: wrap; }
.headActions { display: flex; gap: 8px; align-items: center; }
h1 { margin: 0; color: #2c3e77; font-size: 24px; }
h2 { margin: 0 0 4px; color: #2c3e77; font-size: 16px; }
.pageHead p { margin: 6px 0 0; color: #8791b5; font-size: 12.5px; line-height: 1.5; }
.notice { padding: 8px 12px; border-radius: 8px; background: #eef1fb; color: #2c3e77; }
.errorText { color: #c0392b; font-size: 13px; }

.previewShell { padding: 16px; border: 1px solid #e6e9f5; border-radius: 14px; background: linear-gradient(180deg, #f8faff 0%, #f2f5ff 100%); }
.previewHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.hint { margin: 0; color: #8791b5; font-size: 12.5px; }
.legend { display: flex; gap: 12px; color: #56608a; font-size: 12px; }
.legend span { display: inline-flex; align-items: center; gap: 5px; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.dot.on { background: #3aa76d; }
.dot.off { background: #b6bfd8; }

.previewHero { padding: 20px 0 24px; text-align: center; }
.logo {
  font-size: 34px;
  font-weight: 800;
  letter-spacing: 1px;
  background: linear-gradient(120deg, #4a6fe3 0%, #7c5fe3 55%, #38bdf8 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.cardGrid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; max-width: 900px; margin: 0 auto; }
.previewCard {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 128px;
  padding: 14px;
  border: 1px solid #dfe6f8;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 6px 18px rgba(44, 62, 119, 0.06);
  cursor: grab;
  transition: opacity 0.15s, outline-color 0.15s, box-shadow 0.15s;
}
.previewCard.wide { grid-column: span 2; }
.previewCard.off, .quickItem.off { opacity: 0.45; }
.previewCard.over, .quickItem.over { outline: 2px dashed #2c53c9; outline-offset: 2px; }
.previewCard.dragging, .quickItem.dragging { opacity: 0.3; }
.dragHandle { position: absolute; top: 5px; right: 9px; color: #b9c3e6; font-size: 16px; cursor: grab; }
.cardTop { display: flex; align-items: center; gap: 8px; padding-right: 14px; }
.cardTop h3 { margin: 0; font-size: 15px; color: #2c3e77; }
.icon { font-size: 20px; line-height: 1; }
.cardDesc { margin: 0; color: #6c77a0; font-size: 12.5px; line-height: 1.5; }
.cardTag { align-self: flex-start; margin-top: auto; padding: 3px 8px; border-radius: 999px; background: #eef2ff; color: #2c53c9; font-size: 11.5px; }
.postLines { margin: 0; padding-left: 16px; color: #56608a; font-size: 12px; line-height: 1.7; }
.cardTools { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 4px; }
.switch { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: #56608a; }
.moves { display: inline-flex; gap: 0; }

.quickHead { max-width: 900px; margin: 20px auto 8px; color: #56608a; font-size: 13px; }
.quickPreview { max-width: 900px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.quickItem {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 10px;
  border: 1px solid #d2daf1;
  border-radius: 9px;
  background: #fff;
  color: #56608a;
  font-size: 13px;
  cursor: grab;
}
.quickItem .icon { font-size: 15px; }
.grip { color: #b9c3e6; }
.quickItem input { margin-left: 4px; }

@media (max-width: 720px) {
  .cardGrid { grid-template-columns: 1fr; }
  .previewCard.wide { grid-column: span 1; }
}
</style>
