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

    <section v-for="group in groups" :key="group.section" class="group">
      <h2>{{ t(group.titleKey) }}</h2>
      <ul class="blockList">
        <li v-for="(b, i) in group.items" :key="b.key" class="blockRow" :class="{ off: !b.enabled }">
          <span class="icon" aria-hidden="true">{{ def(b.key)?.icon }}</span>
          <span class="name">{{ t(def(b.key)?.titleKey ?? b.key) }}</span>
          <label class="switch">
            <input v-model="b.enabled" type="checkbox" />
            <span>{{ b.enabled ? t('homeAdmin.shown') : t('homeAdmin.hidden') }}</span>
          </label>
          <span class="moves">
            <Button icon="pi pi-arrow-up" text rounded size="small" severity="secondary" :aria-label="t('homeAdmin.moveUp')" :disabled="i === 0" @click="move(group.section, i, -1)" />
            <Button icon="pi pi-arrow-down" text rounded size="small" severity="secondary" :aria-label="t('homeAdmin.moveDown')" :disabled="i === group.items.length - 1" @click="move(group.section, i, 1)" />
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { GetApi } from '@/utils'
import { adminRequest } from '@/utils/adminRequest'
import { HOME_BLOCKS, type HomeSection } from '../home/blocks'

interface LayoutBlock {
  key: string
  section: HomeSection
  enabled: boolean
}

const { t } = useI18n()
const toast = useToast()

const blocks = ref<LayoutBlock[]>([])
const saved = ref('')
const busy = ref(false)
const error = ref('')

const def = (key: string) => HOME_BLOCKS[key]
const snapshot = (list: LayoutBlock[]) => JSON.stringify(list.map((b) => [b.key, b.enabled]))
const dirty = computed(() => snapshot(blocks.value) !== saved.value)

const groups = computed(() => [
  { section: 'card' as const, titleKey: 'homeAdmin.cards', items: blocks.value.filter((b) => b.section === 'card') },
  { section: 'quick' as const, titleKey: 'homeAdmin.quick', items: blocks.value.filter((b) => b.section === 'quick') },
])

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

onMounted(load)

// 只在同一分区内交换相邻两项；提交时按当前数组顺序保存
function move(section: HomeSection, index: number, delta: number) {
  const inSection = blocks.value.filter((b) => b.section === section)
  const a = inSection[index]
  const b = inSection[index + delta]
  if (!a || !b) return
  const list = [...blocks.value]
  const ia = list.indexOf(a)
  const ib = list.indexOf(b)
  list[ia] = b
  list[ib] = a
  blocks.value = list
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
.homeAdminPage { width: 100%; max-width: 760px; }
.pageHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; flex-wrap: wrap; }
.headActions { display: flex; gap: 8px; align-items: center; }
h1 { margin: 0; color: #2c3e77; font-size: 24px; }
h2 { margin: 0 0 8px; color: #2c3e77; font-size: 16px; }
.pageHead p { margin: 6px 0 0; color: #8791b5; font-size: 12.5px; line-height: 1.5; }
.notice { padding: 8px 12px; border-radius: 8px; background: #eef1fb; color: #2c3e77; }
.errorText { color: #c0392b; font-size: 13px; }
.group { margin-bottom: 20px; }
.blockList { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.blockRow { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border: 1px solid #e6e9f5; border-radius: 10px; background: #fff; }
.blockRow.off { opacity: .6; }
.icon { font-size: 20px; }
.name { flex: 1; color: #2c3e77; font-weight: 600; }
.switch { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #56608a; min-width: 70px; }
.moves { display: inline-flex; gap: 2px; }
</style>
