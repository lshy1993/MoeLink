<template>
  <div class="moecoinAdminPage">
    <!-- 统计 -->
    <div class="statCards" v-if="stats">
      <div class="statCard">
        <div class="num">{{ formatCoin(stats.total_supply) }}</div>
        <div class="label">{{ $t('moecoinAdmin.stats.totalSupply') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ stats.wallets }}</div>
        <div class="label">{{ $t('moecoinAdmin.stats.wallets') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ stats.checkins_today }}</div>
        <div class="label">{{ $t('moecoinAdmin.stats.checkinsToday') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ formatCoin(stats.tips_today) }}</div>
        <div class="label">{{ $t('moecoinAdmin.stats.tipsToday') }}</div>
      </div>
      <div class="statCard">
        <div class="num">{{ formatCoin(stats.transfers_today) }}</div>
        <div class="label">{{ $t('moecoinAdmin.stats.transfersToday') }}</div>
      </div>
    </div>

    <div class="panes">
      <!-- 参数设置 -->
      <div class="card settingsCard">
        <h2>{{ $t('moecoinAdmin.settings.title') }}</h2>
        <div class="settingRow" v-for="s in settingDefs" :key="s.key">
          <label :for="s.key">{{ $t(`moecoinAdmin.settings.fields.${s.key}`) }}</label>
          <InputNumber :inputId="s.key" v-model="settingsForm[s.key]" :min="s.min" :max="s.max"
            :useGrouping="false" />
        </div>
        <div class="settingHint">{{ settingsHint }}</div>
        <Button :label="$t('moecoinAdmin.settings.save')" icon="pi pi-save" :loading="savingSettings" @click="saveSettings" />
      </div>

      <!-- 发放/扣减 -->
      <div class="card grantCard">
        <h2>{{ $t('moecoinAdmin.grant.title') }}</h2>
        <p class="cardDesc">{{ $t('moecoinAdmin.grant.desc') }}</p>
        <div class="settingRow">
          <label for="grantUid">{{ $t('moecoinAdmin.grant.targetUid') }}</label>
          <InputNumber inputId="grantUid" v-model="grantForm.to_uid" :useGrouping="false" placeholder="UID" />
        </div>
        <div class="settingRow">
          <label for="grantAmount">{{ $t('moecoinAdmin.grant.amount') }}</label>
          <InputNumber inputId="grantAmount" v-model="grantForm.amount" :useGrouping="false" />
        </div>
        <div class="settingRow">
          <label for="grantNote">{{ $t('moecoinAdmin.grant.note') }}</label>
          <InputText inputId="grantNote" v-model="grantForm.note" maxlength="200" :placeholder="$t('moecoinAdmin.grant.notePlaceholder')" />
        </div>
        <Button :label="grantLabel" icon="pi pi-plus-circle" :loading="granting"
          :disabled="!grantForm.to_uid || !grantForm.amount" @click="doGrant" />
      </div>
    </div>

    <!-- 最近流水 -->
    <div class="card txCard">
      <h2>{{ $t('moecoinAdmin.tx.title') }}</h2>
      <DataTable :value="tx" :loading="loadingTx" dataKey="id">
        <Column :header="$t('moecoinAdmin.tx.time')" style="width: 110px">
          <template #body="{ data }">{{ formatTime(data.created_at) }}</template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.user')" style="width: 80px">
          <template #body="{ data }">UID {{ data.user_uid }}</template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.type')" style="width: 110px">
          <template #body="{ data }">
            <Tag :value="txMeta(data.type).label" :severity="txMeta(data.type).severity" />
          </template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.amount')" style="width: 90px">
          <template #body="{ data }">
            <b :class="data.amount >= 0 ? 'in' : 'out'">
              {{ data.amount >= 0 ? '+' : '' }}{{ formatCoin(data.amount) }}
            </b>
          </template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.balance')" style="width: 90px">
          <template #body="{ data }">{{ formatCoin(data.balance_after) }}</template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.counterparty')" style="width: 80px">
          <template #body="{ data }">{{ data.counterparty_uid ? 'UID ' + data.counterparty_uid : '—' }}</template>
        </Column>
        <Column :header="$t('moecoinAdmin.tx.note')" style="min-width: 160px">
          <template #body="{ data }">{{ data.note || '—' }}</template>
        </Column>
      </DataTable>
    </div>
  </div>
</template>

<script>
import axios from 'axios'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import { useToast } from 'primevue/usetoast'
import { GetApi, GetToken } from '@/utils'
import { formatCoin, formatTime, txMeta } from '../wallet/shared'

export default {
  name: 'AdminMoecoin',
  components: { DataTable, Column, Button, Tag, InputText, InputNumber },
  setup() {
    return { toast: useToast() }
  },
  data() {
    return {
      stats: null,
      settingsForm: {
        checkin_base_reward: 10,
        checkin_streak_bonus: 2,
        checkin_streak_cap: 6,
        transfer_daily_limit: 500,
        transfer_monthly_limit: 5000,
        transfer_min: 1,
        tip_min: 1,
        bounty_min: 5,
        initial_bonus: 50,
      },
      settingDefs: [
        { key: 'checkin_base_reward', min: 0, max: 100000 },
        { key: 'checkin_streak_bonus', min: 0, max: 100000 },
        { key: 'checkin_streak_cap', min: 0, max: 365 },
        { key: 'transfer_daily_limit', min: 0, max: 10000000 },
        { key: 'transfer_monthly_limit', min: 0, max: 100000000 },
        { key: 'transfer_min', min: 1, max: 1000000 },
        { key: 'tip_min', min: 1, max: 1000000 },
        { key: 'bounty_min', min: 0, max: 1000000 },
        { key: 'initial_bonus', min: 0, max: 1000000 },
      ],
      grantForm: {
        to_uid: null,
        amount: null,
        note: '',
      },
      tx: [],
      loadingTx: false,
      savingSettings: false,
      granting: false,
    }
  },
  computed: {
    grantLabel() {
      const amt = Number(this.grantForm.amount)
      if (!amt) return this.$t('moecoinAdmin.grant.confirm')
      return amt > 0
        ? this.$t('moecoinAdmin.grant.confirmGrant')
        : this.$t('moecoinAdmin.grant.confirmDeduct')
    },
    settingsHint() {
      const f = this.settingsForm
      const maxReward =
        Number(f.checkin_base_reward) +
        Math.min(Number(f.checkin_streak_cap), 999) *
          Number(f.checkin_streak_bonus)
      const unlimited = this.$t('moecoinAdmin.settings.unlimited')
      return this.$t('moecoinAdmin.settings.hint', {
        maxReward,
        daily: f.transfer_daily_limit || unlimited,
        monthly: f.transfer_monthly_limit || unlimited,
      })
    },
  },
  mounted() {
    this.loadSettings()
    this.loadStats()
    this.loadTx()
  },
  methods: {
    txMeta,
    formatCoin,
    formatTime,
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    async loadSettings() {
      try {
        const res = await axios.get(GetApi('/moecoin/admin/settings'), {
          headers: this.headers(),
        })
        if (res.data) {
          for (const key of Object.keys(this.settingsForm)) {
            if (res.data[key] !== undefined && res.data[key] !== null) {
              this.settingsForm[key] = res.data[key]
            }
          }
        }
      } catch (_err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('moecoinAdmin.toast.loadFailed'),
          detail: this.$t('moecoinAdmin.toast.settingsLoadFailed'),
          life: 3000,
        })
      }
    },
    async loadStats() {
      try {
        const res = await axios.get(GetApi('/moecoin/admin/stats'), {
          headers: this.headers(),
        })
        this.stats = res.data
      } catch (_err) {
        /* 统计失败不提示 */
      }
    },
    async loadTx() {
      this.loadingTx = true
      try {
        const res = await axios.get(GetApi('/moecoin/admin/tx'), {
          headers: this.headers(),
          params: { limit: 50 },
        })
        this.tx = res.data.tx || []
      } catch (_err) {
        this.toast.add({
          severity: 'error',
          summary: this.$t('moecoinAdmin.toast.loadFailed'),
          detail: this.$t('moecoinAdmin.toast.txLoadFailed'),
          life: 3000,
        })
      }
      this.loadingTx = false
    },
    async saveSettings() {
      this.savingSettings = true
      try {
        const res = await axios.put(
          GetApi('/moecoin/admin/settings'),
          this.settingsForm,
          { headers: this.headers() },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('moecoinAdmin.toast.settingsSaved'),
          life: 2000,
        })
        if (res.data.settings) {
          for (const key of Object.keys(this.settingsForm)) {
            if (res.data.settings[key] !== undefined)
              this.settingsForm[key] = res.data.settings[key]
          }
        }
      } catch (err) {
        const msg =
          err.response?.data?.error || this.$t('moecoinAdmin.toast.saveFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('moecoinAdmin.toast.saveFailed'),
          detail: msg,
          life: 3000,
        })
      }
      this.savingSettings = false
    },
    async doGrant() {
      this.granting = true
      try {
        const res = await axios.post(
          GetApi('/moecoin/admin/grant'),
          {
            to_uid: this.grantForm.to_uid,
            amount: this.grantForm.amount,
            note: this.grantForm.note || undefined,
          },
          { headers: this.headers() },
        )
        this.toast.add({
          severity: 'success',
          summary: this.$t('moecoinAdmin.toast.grantSuccess'),
          detail: this.$t('moecoinAdmin.toast.grantDetail', {
            uid: res.data.to_uid,
            balance: res.data.balance,
          }),
          life: 3000,
        })
        this.grantForm = { to_uid: null, amount: null, note: '' }
        this.loadStats()
        this.loadTx()
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          this.$t('moecoinAdmin.toast.actionFailed')
        this.toast.add({
          severity: 'error',
          summary: this.$t('moecoinAdmin.toast.actionFailed'),
          detail: msg,
          life: 3000,
        })
      }
      this.granting = false
    },
  },
}
</script>

<style lang="scss" scoped>
.moecoinAdminPage {
  max-width: 1150px;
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

.panes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 18px;
}

.card {
  background: #fff;
  border: 1px solid #e6e9f5;
  border-radius: 10px;
  padding: 16px 18px;

  h2 {
    margin: 0 0 14px;
    font-size: 16px;
    color: #2c3e77;
  }
}

.cardDesc {
  margin: 0 0 12px;
  font-size: 12.5px;
  color: #8892b8;
}

.settingRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 0;

  label {
    font-size: 13px;
    color: #45507a;
  }
}

.settingHint {
  margin: 10px 0 14px;
  font-size: 12px;
  color: #9aa2c5;
}

.in { color: #1e9e63; }
.out { color: #d64c4c; }

@media (max-width: 900px) {
  .panes { grid-template-columns: 1fr; }
}
</style>
