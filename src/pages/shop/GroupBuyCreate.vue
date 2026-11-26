<template>
  <div class="createPage">
    <router-link class="backLink" to="/shop">{{ $t('groupBuy.common.backToShop') }}</router-link>
    <form class="createCard" @submit.prevent="create">
      <h1>{{ $t('groupBuy.create.title') }}</h1>
      <p class="intro">{{ $t('groupBuy.create.intro') }}</p>
      <label>{{ $t('groupBuy.create.name') }}</label>
      <InputText v-model="form.title" maxlength="200" required :placeholder="$t('groupBuy.create.namePlaceholder')" />
      <div class="twoCols">
        <div><label>{{ $t('groupBuy.create.emoji') }}</label><InputText v-model="form.emoji" maxlength="16" /></div>
        <div><label>{{ $t('groupBuy.create.imageUrl') }}</label><InputText v-model="form.image_url" maxlength="1000" placeholder="https://..." /></div>
      </div>
      <label>{{ $t('groupBuy.create.description') }}</label>
      <Textarea v-model="form.description" maxlength="10000" rows="5" autoResize :placeholder="$t('groupBuy.create.descriptionPlaceholder')" />
      <div class="twoCols">
        <div><label>{{ $t('groupBuy.create.totalPrice') }}</label><InputNumber v-model="form.total_price" :min="1" :max="1000000" :useGrouping="false" required /></div>
        <div><label>{{ $t('groupBuy.create.targetCount') }}</label><InputNumber v-model="form.target_count" :min="2" :max="1000" :useGrouping="false" required /></div>
      </div>
      <div class="twoCols">
        <div><label>{{ $t('groupBuy.create.latePrice') }}</label><InputNumber v-model="form.late_price" :min="0" :max="1000000" :useGrouping="false" required /></div>
        <div><label>{{ $t('groupBuy.create.expiresAt') }}</label><input v-model="form.expires_at" type="datetime-local" required></div>
      </div>
      <div class="holdNotice" v-if="form.total_price && form.target_count">
        <i18n-t keypath="groupBuy.create.holdNotice" tag="span">
          <template #amount><b>{{ formatCoin(contribution) }} MoeCoin</b></template>
        </i18n-t>
      </div>
      <div v-if="!logined" class="loginNotice">{{ $t('groupBuy.create.loginRequired') }}</div>
      <Button type="submit" :label="$t('groupBuy.create.submit')" icon="pi pi-users" :loading="saving" :disabled="!logined" />
    </form>
  </div>
</template>

<script>
import axios from 'axios'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { formatCoin } from '@/pages/wallet/shared'
import { GetApi, GetToken } from '@/utils'

export default {
  name: 'GroupBuyCreate',
  components: { Button, InputNumber, InputText, Textarea },
  setup() {
    return { toast: useToast() }
  },
  data() {
    const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    return {
      logined: !!GetToken(),
      saving: false,
      form: {
        title: '',
        emoji: '🎁',
        image_url: '',
        description: '',
        total_price: null,
        target_count: 3,
        late_price: 0,
        expires_at: date.toISOString().slice(0, 16),
      },
    }
  },
  computed: {
    contribution() {
      if (!this.form.total_price || !this.form.target_count) return 0
      return Math.ceil(
        Number(this.form.total_price) / Number(this.form.target_count),
      )
    },
  },
  methods: {
    formatCoin,
    async create() {
      if (this.saving || !this.logined) return
      this.saving = true
      try {
        const res = await axios.post(
          GetApi('/shop/groups'),
          {
            ...this.form,
            expires_at: new Date(this.form.expires_at).toISOString(),
          },
          { headers: { Authorization: `Bearer ${GetToken()}` } },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('groupBuy.create.submitted'),
          detail: this.$t('groupBuy.create.submittedDetail'),
          life: 3500,
        })
        this.$router.replace(`/shop/groups/${res.data.id}`)
      } catch (err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('groupBuy.create.failed'),
          detail:
            err.response?.data?.error || this.$t('groupBuy.common.retryLater'),
          life: 3500,
        })
      } finally {
        this.saving = false
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.createPage { max-width: 720px; margin: 0 auto; padding: 32px 20px 60px; }
.backLink { display: inline-block; margin-bottom: 14px; color: #4a6fe3; text-decoration: none; }
.createCard { display: flex; flex-direction: column; gap: 10px; padding: 24px; border: 1px solid #e6e9f5; border-radius: 14px; background: #fff; box-shadow: 0 3px 14px #1e285a12; }
h1 { margin: 0; color: #2c3e77; font-size: 26px; }
.intro { margin: -4px 0 8px; color: #8892b8; font-size: 13px; }
label { display: block; margin: 5px 0 2px; color: #45507a; font-size: 13px; font-weight: 600; }
.twoCols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.twoCols > div { min-width: 0; }
.twoCols :deep(.p-inputnumber), .twoCols :deep(.p-inputtext), .createCard > :deep(.p-inputtext), .createCard > :deep(.p-textarea) { width: 100%; box-sizing: border-box; }
.twoCols input[type="datetime-local"] { width: 100%; padding: 9px 10px; border: 1px solid #cbd2e3; border-radius: 6px; color: #45507a; font: inherit; }
.holdNotice { padding: 12px 14px; border-radius: 8px; background: #f3f6ff; color: #667196; font-size: 13px; line-height: 1.6; }
.holdNotice b { color: #2c53c9; }
.loginNotice { color: #b45309; font-size: 13px; }
@media (max-width: 620px) { .twoCols { grid-template-columns: 1fr; } .createCard { padding: 18px; } }
</style>
