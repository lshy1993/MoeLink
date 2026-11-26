<template>
  <div class="shopAdminPage">
    <!-- 统计 -->
    <div class="statCards" v-if="stats">
      <div class="statCard">
        <div class="num">{{ stats.products }}</div>
        <div class="label">{{ $t('shopAdmin.stats.products', { published: stats.published }) }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ stats.orders }}</div>
        <div class="label">{{ $t('shopAdmin.stats.orders') }}</div>
      </div>
      <div class="statCard warn">
        <div class="num">{{ stats.pending_ship }}</div>
        <div class="label">{{ $t('shopAdmin.stats.pendingShip') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ formatCoin(stats.revenue_total) }}</div>
        <div class="label">{{ $t('shopAdmin.stats.revenueTotal') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ formatCoin(stats.revenue_today) }}</div>
        <div class="label">{{ $t('shopAdmin.stats.revenueToday') }}</div>
      </div>
    </div>

    <!-- 视图切换 -->
    <div class="tabBar">
      <button v-for="t in tabs" :key="t.key" class="tabBtn" :class="{ active: tab === t.key }"
        @click="tab = t.key">{{ t.label }}</button>
    </div>

    <!-- 商品管理 -->
    <template v-if="tab === 'products'">
      <div class="listCard">
        <div class="productToolbar">
          <h2>{{ $t('shopAdmin.products.title') }}</h2>
          <Button :label="$t('shopAdmin.products.new')" icon="pi pi-plus" @click="openCreateDialog" />
        </div>
        <DataTable :value="products" :loading="loadingProducts" dataKey="id">
          <Column field="id" header="ID" style="width: 52px" />
          <Column :header="$t('shopAdmin.products.product')" style="min-width: 200px">
            <template #body="{ data }">
              <span class="prodEmoji">{{ data.emoji }}</span>
              <span class="prodTitle">{{ data.title }}</span>
              <router-link v-if="data.status === 'published'" class="viewLink"
                :to="'/shop/' + data.id" target="_blank">
                <i class="pi pi-external-link"></i>
              </router-link>
            </template>
          </Column>
          <Column :header="$t('shopAdmin.products.price')" style="width: 90px">
            <template #body="{ data }">{{ formatCoin(data.price_moecoin) }}</template>
          </Column>
          <Column :header="$t('shopAdmin.products.stock')" style="width: 80px">
            <template #body="{ data }">
              <span :class="{ outOfStock: data.stock === 0 }">
                {{ data.stock === -1 ? $t('shopAdmin.products.unlimited') : data.stock }}
              </span>
            </template>
          </Column>
          <Column :header="$t('shopAdmin.products.sold')" style="width: 66px">
            <template #body="{ data }">{{ data.sold }}</template>
          </Column>
          <Column :header="$t('shopAdmin.products.status')" style="width: 84px">
            <template #body="{ data }">
              <Tag v-if="data.status === 'published'" :value="$t('shopAdmin.productStatus.published')" severity="success" />
              <Tag v-else-if="data.status === 'draft'" :value="$t('shopAdmin.productStatus.draft')" severity="secondary" />
              <Tag v-else :value="$t('shopAdmin.productStatus.archived')" severity="warn" />
            </template>
          </Column>
          <Column :header="$t('shopAdmin.products.actions')" style="width: 190px">
            <template #body="{ data }">
              <Button :label="$t('shopAdmin.products.edit')" size="small" outlined @click="editProduct(data)" />
              <Button v-if="data.status !== 'published'" :label="$t('shopAdmin.products.publish')" size="small" severity="success"
                outlined style="margin-left: 6px" @click="quickPublish(data)" />
              <Button v-else :label="$t('shopAdmin.products.archive')" size="small" severity="warn" outlined
                style="margin-left: 6px" @click="quickArchive(data)" />
              <Button :label="$t('shopAdmin.products.delete')" size="small" severity="danger" outlined
                style="margin-left: 6px" @click="deleteProduct(data)" />
            </template>
          </Column>
        </DataTable>
      </div>

      <Dialog v-model:visible="productDialogVisible" modal
        :header="form.id ? $t('shopAdmin.dialog.editTitle', { id: form.id }) : $t('shopAdmin.products.new')"
        :style="{ width: 'min(900px, 94vw)' }"
        :breakpoints="{ '900px': '96vw' }">
        <div class="editorCard">
          <div class="formRow">
            <InputText v-model="form.title" :placeholder="$t('shopAdmin.dialog.titlePlaceholder')" maxlength="200" class="titleInput" />
            <InputText v-model="form.emoji" :placeholder="$t('shopAdmin.dialog.emojiPlaceholder')" maxlength="8" class="emojiInput" />
            <InputNumber v-model="form.price_moecoin" :placeholder="$t('shopAdmin.dialog.pricePlaceholder')" :min="0"
              :useGrouping="false" class="priceInput" />
            <InputNumber v-model="form.stock" :placeholder="$t('shopAdmin.dialog.stockPlaceholder')" :min="-1"
              :useGrouping="false" class="stockInput" />
            <Select v-model="form.status" :options="statusOptions" optionLabel="label"
              optionValue="value" style="width: 110px" />
          </div>
          <div style="margin-top: 10px">
            <InputText v-model="form.image_url" :placeholder="$t('shopAdmin.dialog.imagePlaceholder')"
              maxlength="500" class="w-full" />
          </div>
          <div class="editorPane">
            <div class="editorCol">
              <div class="paneLabel">{{ $t('shopAdmin.dialog.detailLabel') }}</div>
              <Textarea v-model="form.content_md" autoResize
                :placeholder="$t('shopAdmin.dialog.contentPlaceholder')" class="mdInput" />
            </div>
            <div class="editorCol">
              <div class="paneLabel">{{ $t('shopAdmin.dialog.preview') }}</div>
              <div class="mdPreview" v-html="previewHtml"></div>
            </div>
          </div>
        </div>
        <template #footer>
          <Button :label="$t('shopAdmin.dialog.cancel')" severity="secondary" text @click="closeProductDialog" />
          <Button :label="form.id ? $t('shopAdmin.dialog.saveChanges') : $t('shopAdmin.dialog.create')" icon="pi pi-check"
            :disabled="!form.title || !canSave" @click="saveProduct" />
        </template>
      </Dialog>
    </template>

    <!-- 订单管理 -->
    <template v-else-if="tab === 'orders'">
      <div class="listCard">
        <div class="orderToolbar">
          <h2>{{ $t('shopAdmin.orders.title') }}</h2>
          <Select v-model="orderStatus" :options="orderStatusOptions" optionLabel="label"
            optionValue="value" size="small" style="width: 140px" @change="loadOrders" />
        </div>
        <DataTable :value="orders" :loading="loadingOrders" dataKey="id">
          <Column :header="$t('shopAdmin.orders.orderNo')" style="width: 130px">
            <template #body="{ data }">
              <span class="orderNo">{{ data.order_no }}</span>
            </template>
          </Column>
          <Column :header="$t('shopAdmin.orders.buyer')" style="width: 76px">
            <template #body="{ data }">UID {{ data.user_uid }}</template>
          </Column>
          <Column :header="$t('shopAdmin.orders.product')" style="min-width: 180px">
            <template #body="{ data }">{{ data.product_title }} x{{ data.quantity }}</template>
          </Column>
          <Column :header="$t('shopAdmin.orders.amount')" style="width: 90px">
            <template #body="{ data }">
              <b>{{ formatCoin(data.total_price) }}</b>
            </template>
          </Column>
          <Column :header="$t('shopAdmin.orders.payment')" style="width: 84px">
            <template #body="{ data }">
              <Tag v-if="data.payment_status === 'paid'" :value="$t('shopAdmin.payment.paid')" severity="success" />
              <Tag v-else-if="data.payment_status === 'refunded'" :value="$t('shopAdmin.payment.refunded')" severity="info" />
              <Tag v-else :value="$t('shopAdmin.payment.pending')" severity="warn" />
            </template>
          </Column>
          <Column :header="$t('shopAdmin.orders.fulfillment')" style="width: 84px">
            <template #body="{ data }">
              <Tag :value="fulfillLabel(data.fulfillment_status)"
                :severity="fulfillSeverity(data.fulfillment_status)" />
            </template>
          </Column>
          <Column :header="$t('shopAdmin.orders.createdAt')" style="width: 110px">
            <template #body="{ data }">{{ formatDate(data.created_at) }}</template>
          </Column>
          <Column :header="$t('shopAdmin.orders.actions')" style="width: 200px">
            <template #body="{ data }">
              <template v-if="data.payment_status === 'paid' && data.fulfillment_status === 'pending_ship'">
                <Button :label="$t('shopAdmin.orders.ship')" size="small" severity="success" outlined @click="shipOrder(data)" />
              </template>
              <template v-else-if="data.fulfillment_status === 'shipped'">
                <Button :label="$t('shopAdmin.orders.complete')" size="small" outlined @click="completeOrder(data)" />
              </template>
              <Button v-if="data.payment_status === 'paid'" :label="$t('shopAdmin.orders.refund')" size="small"
                severity="danger" outlined style="margin-left: 6px" @click="refundOrder(data)" />
            </template>
          </Column>
        </DataTable>
      </div>
    </template>

    <!-- 设置 -->
    <template v-else>
      <div class="listCard settingsCard">
        <h2>{{ $t('shopAdmin.settings.title') }}</h2>
        <div class="settingRow">
          <label>{{ $t('shopAdmin.settings.revenueUid') }}</label>
          <InputNumber v-model="settingsForm.revenue_uid" :min="1" :useGrouping="false" />
        </div>
        <p class="settingHint">
          {{ $t('shopAdmin.settings.hint') }}
        </p>
        <Button :label="$t('shopAdmin.settings.save')" :loading="savingSettings" @click="saveSettings" />
      </div>
    </template>
  </div>
</template>

<script>
import axios from 'axios'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import { formatCoin } from '@/pages/wallet/shared'
import { GetApi, GetToken } from '@/utils'
import { localeTag } from '@/i18n'

const FULFILL_STATUSES = ['pending_ship', 'shipped', 'done', 'cancelled']
const FULFILL_SEV = {
  pending_ship: 'warn',
  shipped: 'info',
  done: 'success',
  cancelled: 'secondary',
}

export default {
  name: 'AdminShop',
  props: ['user'],
  components: {
    DataTable,
    Column,
    Dialog,
    InputText,
    InputNumber,
    Textarea,
    Select,
    Button,
    Tag,
  },
  setup() {
    return {
      toast: useToast(),
      confirmService: useConfirm(),
    }
  },
  data() {
    return {
      tab: 'products',
      stats: null,
      products: [],
      loadingProducts: false,
      productDialogVisible: false,
      orders: [],
      loadingOrders: false,
      orderStatus: '',
      form: {
        id: null,
        title: '',
        emoji: '🛍️',
        image_url: '',
        price_moecoin: null,
        stock: 0,
        content_md: '',
        status: 'draft',
      },
      settingsForm: { revenue_uid: null },
      savingSettings: false,
    }
  },
  computed: {
    tabs() {
      return [
        { key: 'products', label: this.$t('shopAdmin.tabs.products') },
        { key: 'orders', label: this.$t('shopAdmin.tabs.orders') },
        { key: 'settings', label: this.$t('shopAdmin.tabs.settings') },
      ]
    },
    orderStatusOptions() {
      return [
        { label: this.$t('shopAdmin.orders.allStatuses'), value: '' },
        ...FULFILL_STATUSES.map((value) => ({
          label: this.$t(`shopAdmin.fulfillment.${value}`),
          value,
        })),
      ]
    },
    statusOptions() {
      return [
        { label: this.$t('shopAdmin.statusOptions.draft'), value: 'draft' },
        {
          label: this.$t('shopAdmin.statusOptions.published'),
          value: 'published',
        },
        {
          label: this.$t('shopAdmin.statusOptions.archived'),
          value: 'archived',
        },
      ]
    },
    canSave() {
      return (
        this.form.price_moecoin !== null &&
        this.form.stock !== null &&
        this.form.emoji.trim().length > 0
      )
    },
    previewHtml() {
      if (!this.form.content_md)
        return `<p class="ph">${this.$t('shopAdmin.dialog.previewEmpty')}</p>`
      return DOMPurify.sanitize(marked.parse(this.form.content_md))
    },
  },
  mounted() {
    this.loadProducts()
    this.loadOrders()
  },
  methods: {
    formatCoin,
    fulfillLabel(s) {
      return FULFILL_STATUSES.includes(s)
        ? this.$t(`shopAdmin.fulfillment.${s}`)
        : s
    },
    fulfillSeverity(s) {
      return FULFILL_SEV[s] || 'secondary'
    },
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    formatDate(d) {
      if (!d) return '—'
      return new Date(d).toLocaleDateString(localeTag.value)
    },
    async loadProducts() {
      this.loadingProducts = true
      try {
        const res = await axios.get(GetApi('/shop/admin/products'), {
          headers: this.headers(),
          params: { limit: 200 },
        })
        this.products = res.data.products || []
        this.stats = res.data.stats || null
        if (res.data.settings) {
          this.settingsForm.revenue_uid = Number(res.data.settings.revenue_uid)
        }
      } catch (_err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.loadFailed'),
          detail: this.$t('shopAdmin.toast.productsLoadFailed'),
          life: 3000,
        })
      }
      this.loadingProducts = false
    },
    async loadOrders() {
      this.loadingOrders = true
      try {
        const res = await axios.get(GetApi('/shop/admin/orders'), {
          headers: this.headers(),
          params: { limit: 100, status: this.orderStatus },
        })
        this.orders = res.data.orders || []
      } catch (_err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.loadFailed'),
          detail: this.$t('shopAdmin.toast.ordersLoadFailed'),
          life: 3000,
        })
      }
      this.loadingOrders = false
    },
    async saveProduct() {
      if (!this.canSave) return
      const payload = {
        title: this.form.title.trim(),
        emoji: this.form.emoji.trim() || '🛍️',
        image_url: this.form.image_url || undefined,
        price_moecoin: this.form.price_moecoin,
        stock: this.form.stock,
        content_md: this.form.content_md,
        status: this.form.status,
      }
      try {
        if (this.form.id) {
          await axios.put(
            GetApi(`/shop/admin/products/${this.form.id}`),
            payload,
            {
              headers: this.headers(),
            },
          )
          this.toast.add({
            severity: 'success',
            summary: this.$t('shopAdmin.toast.productUpdated'),
            life: 2000,
          })
        } else {
          await axios.post(GetApi('/shop/admin/products'), payload, {
            headers: this.headers(),
          })
          this.toast.add({
            severity: 'success',
            summary: this.$t('shopAdmin.toast.productCreated'),
            life: 2000,
          })
        }
        this.resetForm()
        this.loadProducts()
      } catch (err) {
        const msg =
          err.response?.data?.error || this.$t('shopAdmin.toast.saveFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.saveFailed'),
          detail: msg,
          life: 3000,
        })
      }
    },
    editProduct(row) {
      // 列表接口（admin）已含 content_md，直接装载
      this.form = {
        id: row.id,
        title: row.title,
        emoji: row.emoji || '🛍️',
        image_url: row.image_url || '',
        price_moecoin: row.price_moecoin,
        stock: row.stock,
        content_md: row.content_md || '',
        status: row.status,
      }
      this.productDialogVisible = true
    },
    openCreateDialog() {
      this.resetForm()
      this.productDialogVisible = true
    },
    closeProductDialog() {
      this.productDialogVisible = false
      this.resetForm()
    },
    async quickPublish(row) {
      await this.updateStatus(row, 'published')
    },
    async quickArchive(row) {
      await this.updateStatus(row, 'archived')
    },
    async updateStatus(row, status) {
      // 状态快捷切换：先拉详情拿全文（公开接口拿不到草稿正文时仅保留已有字段）
      const payload = {
        title: row.title,
        emoji: row.emoji,
        image_url: row.image_url,
        price_moecoin: row.price_moecoin,
        stock: row.stock,
        content_md: row.content_md || '',
        status,
      }
      try {
        await axios.put(GetApi(`/shop/admin/products/${row.id}`), payload, {
          headers: this.headers(),
        })
        this.toast.add({
          severity: 'success',
          summary: this.$t(`shopAdmin.toast.status.${status}`),
          life: 2000,
        })
        this.loadProducts()
      } catch (err) {
        const failed = this.$t(`shopAdmin.toast.statusFailed.${status}`)
        const msg = err.response?.data?.error || failed
        this.toast.add({
          severity: 'error',
          summary: failed,
          detail: msg,
          life: 3000,
        })
      }
    },
    deleteProduct(row) {
      this.confirmService.require({
        message: this.$t('shopAdmin.confirm.deleteMessage', {
          title: row.title,
        }),
        header: this.$t('shopAdmin.confirm.deleteHeader'),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.$t('shopAdmin.products.delete'),
        rejectLabel: this.$t('shopAdmin.dialog.cancel'),
        accept: async () => {
          try {
            await axios.delete(GetApi(`/shop/admin/products/${row.id}`), {
              headers: this.headers(),
            })
            this.toast.add({
              severity: 'success',
              summary: this.$t('shopAdmin.toast.deleted'),
              life: 2000,
            })
            if (this.form.id === row.id) this.resetForm()
            this.loadProducts()
          } catch (err) {
            const msg =
              err.response?.data?.error ||
              this.$t('shopAdmin.toast.deleteFailed')
            this.toast.add({
              severity: 'error',
              summary: this.$t('shopAdmin.toast.deleteFailed'),
              detail: msg,
              life: 3000,
            })
          }
        },
      })
    },
    async shipOrder(row) {
      try {
        await axios.post(
          GetApi(`/shop/admin/orders/${row.id}/ship`),
          {},
          {
            headers: this.headers(),
          },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('shopAdmin.toast.shipped'),
          life: 2000,
        })
        this.loadOrders()
      } catch (err) {
        const msg =
          err.response?.data?.error || this.$t('shopAdmin.toast.actionFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.shipFailed'),
          detail: msg,
          life: 3000,
        })
      }
    },
    async completeOrder(row) {
      try {
        await axios.post(
          GetApi(`/shop/admin/orders/${row.id}/complete`),
          {},
          {
            headers: this.headers(),
          },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('shopAdmin.toast.orderCompleted'),
          life: 2000,
        })
        this.loadOrders()
      } catch (err) {
        const msg =
          err.response?.data?.error || this.$t('shopAdmin.toast.actionFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.actionFailed'),
          detail: msg,
          life: 3000,
        })
      }
    },
    refundOrder(row) {
      this.confirmService.require({
        message: this.$t('shopAdmin.confirm.refundMessage', {
          orderNo: row.order_no,
          amount: formatCoin(row.total_price),
          uid: row.user_uid,
        }),
        header: this.$t('shopAdmin.confirm.refundHeader'),
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: this.$t('shopAdmin.confirm.refundAccept'),
        rejectLabel: this.$t('shopAdmin.dialog.cancel'),
        accept: async () => {
          try {
            await axios.post(
              GetApi(`/shop/admin/orders/${row.id}/refund`),
              {},
              {
                headers: this.headers(),
              },
            )
            this.toast.add({
              severity: 'success',
              summary: this.$t('shopAdmin.toast.refunded'),
              life: 2000,
            })
            this.loadOrders()
          } catch (err) {
            const msg =
              err.response?.data?.error ||
              this.$t('shopAdmin.toast.refundFailed')
            this.toast.add({
              severity: 'error',
              summary: this.$t('shopAdmin.toast.refundFailed'),
              detail: msg,
              life: 3000,
            })
          }
        },
      })
    },
    async saveSettings() {
      this.savingSettings = true
      try {
        await axios.put(
          GetApi('/shop/admin/settings'),
          { revenue_uid: this.settingsForm.revenue_uid },
          { headers: this.headers() },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('shopAdmin.toast.settingsSaved'),
          life: 2000,
        })
      } catch (err) {
        const msg =
          err.response?.data?.error || this.$t('shopAdmin.toast.saveFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('shopAdmin.toast.saveFailed'),
          detail: msg,
          life: 3000,
        })
      }
      this.savingSettings = false
    },
    resetForm() {
      this.productDialogVisible = false
      this.form = {
        id: null,
        title: '',
        emoji: '🛍️',
        image_url: '',
        price_moecoin: null,
        stock: 0,
        content_md: '',
        status: 'draft',
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.shopAdminPage {
  max-width: 1150px;
  width: 100%;
}

.statCards {
  display: flex;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.statCard {
  background: #f7f9ff;
  border: 1px solid #e3e9ff;
  border-radius: 10px;
  padding: 12px 22px;
  text-align: center;
  min-width: 110px;

  &.warn {
    background: #fff7f5;
    border-color: #ffe3da;
  }

  .num {
    font-size: 22px;
    font-weight: 700;
    color: #2c3e77;
  }

  .label {
    font-size: 12px;
    color: #8892b8;
  }
}

.tabBar {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
  border-bottom: 1px solid #e6e9f5;
  padding-bottom: 0;
}

.tabBtn {
  padding: 9px 18px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #56608a;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    color: #2c3e77;
  }

  &.active {
    color: #2c53c9;
    border-bottom-color: #2c53c9;
    font-weight: 600;
  }
}

.editorCard,
.listCard {
  background: #fff;
  border: 1px solid #e6e9f5;
  border-radius: 10px;
  padding: 16px 18px;
  margin-bottom: 16px;

  h2 {
    margin: 0 0 12px;
    font-size: 17px;
    color: #2c3e77;
  }
}

.editorCard {
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
}

.productToolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h2 {
    margin: 0;
  }
}

.formRow {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;

  .titleInput {
    flex: 1;
    min-width: 180px;
  }

  .emojiInput {
    width: 110px;
    text-align: center;
  }

  .priceInput,
  .stockInput {
    width: 140px;
  }
}

.w-full {
  width: 100%;
  box-sizing: border-box;
}

.editorPane {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 12px;
}

.editorCol .paneLabel {
  font-size: 12px;
  color: #8892b8;
  margin-bottom: 6px;
}

.mdInput {
  width: 100%;
  min-height: 300px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
}

.mdPreview {
  min-height: 300px;
  border: 1px solid #eef1fa;
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 13px;
  line-height: 1.7;
  overflow: auto;
  background: #fbfcff;
  color: #333;

  :deep(h1),
  :deep(h2),
  :deep(h3) {
    color: #2c3e77;
    margin: 12px 0 8px;
  }

  :deep(code) {
    background: #f2f4fd;
    padding: 1px 4px;
    border-radius: 3px;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 20px;
  }

  :deep(.ph) {
    color: #b0b7d6;
  }
}

.prodEmoji {
  margin-right: 6px;
}

.prodTitle {
  color: #2c3e77;
}

.viewLink {
  margin-left: 8px;
  color: #9aa2c5;
  text-decoration: none;

  &:hover {
    color: #4a6fe3;
  }
}

.outOfStock {
  color: #d64c4c;
}

.orderToolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h2 {
    margin: 0;
  }
}

.orderNo {
  font-family: monospace;
  font-size: 12px;
  color: #8892b8;
}

.settingsCard {
  max-width: 560px;
}

.settingRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;

  label {
    font-size: 13.5px;
    color: #45507a;
  }
}

.settingHint {
  font-size: 12.5px;
  color: #9aa2c5;
  margin: 0 0 14px;
}

@media (max-width: 900px) {
  .editorPane {
    grid-template-columns: 1fr;
  }
}
</style>
