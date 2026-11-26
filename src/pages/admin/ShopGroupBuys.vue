<template>
  <div class="groupAdminPage">
    <header class="pageHead">
      <div>
        <h1>{{ $t('groupBuysAdmin.title') }}</h1>
        <p>{{ $t('groupBuysAdmin.subtitle') }}</p>
      </div>
      <Button :label="$t('groupBuysAdmin.refresh')" icon="pi pi-refresh" text :loading="loading" @click="load" />
    </header>

    <div class="tabs">
      <button v-for="item in tabs" :key="item.key" :class="{ active: tab === item.key }" @click="tab = item.key">
        {{ item.label }} <span>{{ item.count }}</span>
      </button>
    </div>

    <section v-if="tab === 'groups'" class="cardList">
      <article v-for="group in groups" :key="group.id" class="reviewCard">
        <div class="cardHead">
          <div>
            <h2>{{ group.emoji }} {{ group.title }} <small>#{{ group.id }}</small></h2>
            <p>{{ $t('groupBuysAdmin.group.summary', { uid: group.creator_uid, members: group.member_count, target: group.target_count, price: formatCoin(group.total_price) }) }}</p>
            <p>{{ $t('groupBuysAdmin.group.status') }}{{ statusLabel(group) }}<span v-if="group.open_case_count">{{ $t('groupBuysAdmin.group.openCases', { n: group.open_case_count }) }}</span></p>
          </div>
          <router-link :to="`/shop/groups/${group.id}`" target="_blank">{{ $t('groupBuysAdmin.group.open') }}</router-link>
        </div>
        <p class="description">{{ group.description || $t('groupBuysAdmin.group.noDescription') }}</p>
        <div v-if="group.image_url" class="details">{{ $t('groupBuysAdmin.group.image') }}<a :href="group.image_url" target="_blank" rel="noopener noreferrer">{{ group.image_url }}</a></div>
        <div v-if="group.delivery_url" class="details">{{ $t('groupBuysAdmin.group.deliveryLink') }}<a :href="group.delivery_url" target="_blank" rel="noopener noreferrer">{{ group.delivery_url }}</a></div>
        <div v-if="group.admin_note" class="adminNote">{{ $t('groupBuysAdmin.group.latestNote') }}{{ group.admin_note }}</div>
        <div class="details">{{ $t('groupBuysAdmin.group.deadline', { date: formatDate(group.expires_at), price: formatCoin(group.late_price) }) }}</div>
        <div class="actions">
          <template v-if="group.status === 'pending_review'">
            <Button :label="$t('groupBuysAdmin.group.approve')" size="small" severity="success" @click="reviewGroup(group, 'approve')" />
            <Button :label="$t('groupBuysAdmin.group.rejectRefund')" size="small" severity="danger" outlined @click="reviewGroup(group, 'reject')" />
          </template>
          <template v-if="group.status === 'successful' && group.delivery_status === 'pending_review'">
            <Button :label="$t('groupBuysAdmin.group.approveDelivery')" size="small" severity="success" @click="reviewDelivery(group, 'approve')" />
            <Button :label="$t('groupBuysAdmin.group.rejectDelivery')" size="small" severity="danger" outlined @click="reviewDelivery(group, 'reject')" />
          </template>
        </div>
      </article>
      <div v-if="!loading && !groups.length" class="empty">{{ $t('groupBuysAdmin.group.empty') }}</div>
    </section>

    <section v-else class="cardList">
      <article v-for="item in cases" :key="item.id" class="reviewCard" :class="{ resolved: item.status !== 'open' }">
        <div class="cardHead">
          <div>
            <h2>{{ item.kind === 'delivery_timeout' ? $t('groupBuysAdmin.cases.deliveryTimeout') : $t('groupBuysAdmin.cases.memberReport') }} · {{ item.group_title }} <small>#{{ item.group_id }}</small></h2>
            <p>{{ $t('groupBuysAdmin.cases.meta', { creator: item.creator_uid, reporter: item.reporter_uid ? `UID ${item.reporter_uid}` : $t('groupBuysAdmin.cases.system'), date: formatDate(item.created_at) }) }}</p>
          </div>
          <Tag :value="item.status === 'open' ? $t('groupBuysAdmin.cases.statusOpen') : item.status === 'refunded' ? $t('groupBuysAdmin.cases.statusRefunded') : $t('groupBuysAdmin.cases.statusDismissed')" :severity="item.status === 'open' ? 'warn' : 'secondary'" />
        </div>
        <p class="reason">{{ item.reason }}</p>
        <div v-if="item.delivery_url" class="details">{{ $t('groupBuysAdmin.cases.currentLink') }}<a :href="item.delivery_url" target="_blank" rel="noopener noreferrer">{{ item.delivery_url }}</a></div>
        <div v-if="item.resolution" class="details">{{ $t('groupBuysAdmin.cases.resolution') }}{{ item.resolution }}</div>
        <div v-if="item.status === 'open'" class="actions">
          <Button :label="$t('groupBuysAdmin.cases.dismiss')" size="small" severity="secondary" outlined @click="resolveCase(item, 'dismiss')" />
          <Button :label="$t('groupBuysAdmin.cases.refund')" size="small" severity="danger" @click="resolveCase(item, 'refund')" />
        </div>
      </article>
      <div v-if="!loading && !cases.length" class="empty">{{ $t('groupBuysAdmin.cases.empty') }}</div>
    </section>
  </div>
</template>

<script>
import axios from 'axios'
import Button from 'primevue/button'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { formatCoin } from '@/pages/wallet/shared'
import { GetApi, GetToken } from '@/utils'
import { localeTag } from '@/i18n'

export default {
  name: 'AdminShopGroupBuys',
  components: { Button, Tag },
  setup() {
    return { toast: useToast() }
  },
  data() {
    return {
      groups: [],
      cases: [],
      loading: false,
      tab: 'groups',
    }
  },
  computed: {
    tabs() {
      return [
        {
          key: 'groups',
          label: this.$t('groupBuysAdmin.tabs.groups'),
          count: this.groups.filter(
            (g) =>
              g.status === 'pending_review' ||
              g.delivery_status === 'pending_review',
          ).length,
        },
        {
          key: 'cases',
          label: this.$t('groupBuysAdmin.tabs.cases'),
          count: this.cases.filter((c) => c.status === 'open').length,
        },
      ]
    },
  },
  mounted() {
    this.load()
  },
  methods: {
    formatCoin,
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    async load() {
      this.loading = true
      try {
        const [groups, cases] = await Promise.all([
          axios.get(GetApi('/shop/admin/groups'), { headers: this.headers() }),
          axios.get(GetApi('/shop/admin/group-cases'), {
            headers: this.headers(),
          }),
        ])
        this.groups = groups.data.groups || []
        this.cases = cases.data.cases || []
      } catch (err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('groupBuysAdmin.toast.loadFailed'),
          detail:
            err.response?.data?.error ||
            this.$t('groupBuysAdmin.toast.loadFailedDetail'),
          life: 3500,
        })
      } finally {
        this.loading = false
      }
    },
    formatDate(value) {
      return value ? new Date(value).toLocaleString(localeTag.value) : '—'
    },
    statusLabel(group) {
      if (group.status === 'pending_review')
        return this.$t('groupBuysAdmin.status.pendingReview')
      if (group.status === 'open') return this.$t('groupBuysAdmin.status.open')
      if (group.status === 'successful')
        return this.$t('groupBuysAdmin.status.successful', {
          delivery: group.delivery_status,
        })
      const key = {
        failed: 'failed',
        cancelled: 'cancelled',
        rejected: 'rejected',
        refunded: 'refunded',
      }[group.status]
      return key ? this.$t(`groupBuysAdmin.status.${key}`) : group.status
    },
    note() {
      return window.prompt(this.$t('groupBuysAdmin.prompt.note')) || ''
    },
    async action(url, payload, success) {
      try {
        await axios.post(GetApi(url), payload, { headers: this.headers() })
        this.toast.add({ severity: 'success', summary: success, life: 2500 })
        await this.load()
      } catch (err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('groupBuysAdmin.toast.actionFailed'),
          detail:
            err.response?.data?.error ||
            this.$t('groupBuysAdmin.toast.retryLater'),
          life: 3500,
        })
      }
    },
    reviewGroup(group, action) {
      if (
        action === 'reject' &&
        !window.confirm(
          this.$t('groupBuysAdmin.confirm.rejectGroup', { title: group.title }),
        )
      )
        return
      this.action(
        `/shop/admin/groups/${group.id}/review`,
        { action, note: this.note() },
        action === 'approve'
          ? this.$t('groupBuysAdmin.toast.groupApproved')
          : this.$t('groupBuysAdmin.toast.groupRejected'),
      )
    },
    reviewDelivery(group, action) {
      if (
        action === 'approve' &&
        !window.confirm(
          this.$t('groupBuysAdmin.confirm.approveDelivery', {
            title: group.title,
          }),
        )
      )
        return
      this.action(
        `/shop/admin/groups/${group.id}/delivery-review`,
        { action, note: this.note() },
        action === 'approve'
          ? this.$t('groupBuysAdmin.toast.deliveryApproved')
          : this.$t('groupBuysAdmin.toast.deliveryRejected'),
      )
    },
    resolveCase(item, action) {
      if (
        action === 'refund' &&
        !window.confirm(
          this.$t('groupBuysAdmin.confirm.refundAll', {
            title: item.group_title,
          }),
        )
      )
        return
      this.action(
        `/shop/admin/group-cases/${item.id}/resolve`,
        { action, resolution: this.note() },
        action === 'refund'
          ? this.$t('groupBuysAdmin.toast.refunded')
          : this.$t('groupBuysAdmin.toast.caseDismissed'),
      )
    },
  },
}
</script>

<style lang="scss" scoped>
.groupAdminPage { width: 100%; max-width: 1150px; }
.pageHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 15px; }
h1 { margin: 0; color: #2c3e77; font-size: 24px; }
.pageHead p { margin: 6px 0 0; color: #8791b5; font-size: 12.5px; line-height: 1.5; }
.tabs { display: flex; gap: 6px; margin-bottom: 14px; border-bottom: 1px solid #e6e9f5; }
.tabs button { padding: 9px 14px; border: 0; border-bottom: 2px solid transparent; background: none; color: #56608a; cursor: pointer; }
.tabs button.active { border-bottom-color: #2c53c9; color: #2c53c9; font-weight: 600; }
.tabs span { margin-left: 4px; color: #8993b5; }
.cardList { display: flex; flex-direction: column; gap: 12px; }
.reviewCard { padding: 16px 18px; border: 1px solid #e6e9f5; border-radius: 10px; background: #fff; }
.reviewCard.resolved { opacity: .8; }
.cardHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.cardHead h2 { margin: 0 0 7px; color: #2c3e77; font-size: 16px; }
.cardHead h2 small { color: #9aa2c5; font-size: 11px; font-weight: 400; }
.cardHead p, .details { margin: 4px 0; color: #8791b5; font-size: 12px; }
.cardHead a, .details a { color: #4a6fe3; overflow-wrap: anywhere; }
.description, .reason { margin: 10px 0; color: #56608a; font-size: 13px; white-space: pre-wrap; overflow-wrap: anywhere; }
.adminNote { margin-top: 8px; color: #986515; font-size: 12px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.empty { padding: 50px 10px; color: #8892b8; text-align: center; }
</style>
