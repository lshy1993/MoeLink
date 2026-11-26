<template>
  <div class="stockPage">
    <header class="pageHead">
      <div>
        <h1>{{ $t('stocks.common.title') }} <small class="enName">MoeStock</small></h1>
        <p>{{ $t('stocks.market.subtitle') }}</p>
      </div>
      <div v-if="logined" class="headActions">
        <button class="cashBtn" @click="transferOpen = true">
          <i class="pi pi-arrow-right-arrow-left"></i> {{ $t('stocks.common.depositWithdraw') }}
        </button>
        <router-link class="walletChip" to="/wallet">
          <i class="pi pi-wallet"></i>{{ $t('stocks.common.wallet', { amount: formatCoin(portfolio.wallet_balance) }) }}
        </router-link>
      </div>
    </header>

    <!-- 资产总览 -->
    <div v-if="logined" class="summaryGrid">
      <div class="summaryCard">
        <span class="sLabel">{{ $t('stocks.market.summary.totalAssets') }}</span>
        <strong>{{ formatCoin(portfolio.securities_assets) }}</strong>
        <small>{{ $t('stocks.market.summary.totalAssetsHint') }}</small>
      </div>
      <div class="summaryCard">
        <span class="sLabel">{{ $t('stocks.market.summary.available') }}</span>
        <strong>{{ formatCoin(portfolio.account_balance) }}</strong>
        <small>{{ $t('stocks.market.summary.availableHint') }}</small>
      </div>
      <div class="summaryCard">
        <span class="sLabel">{{ $t('stocks.market.summary.marketValue') }}</span>
        <strong>{{ formatCoin(portfolio.total_market_value) }}</strong>
        <small>MoeCoin</small>
      </div>
      <div class="summaryCard" :class="changeClass(portfolio.total_pnl)">
        <span class="sLabel">{{ $t('stocks.market.summary.totalPnl') }}</span>
        <strong>{{ signed(portfolio.total_pnl) }}</strong>
        <small>
          {{
            $t('stocks.market.summary.pnlHint', {
              unrealized: signed(portfolio.unrealized_pnl),
              realized: signed(portfolio.realized_pnl),
            })
          }}
        </small>
      </div>
    </div>
    <p v-if="logined" class="cashNote">
      {{ $t('stocks.market.cashNote', { amount: formatCoin(portfolio.wallet_balance) }) }}
    </p>
    <div v-else class="loginHint">
      <i class="pi pi-lock"></i>
      <span>{{ $t('stocks.market.loginHint') }}</span>
    </div>

    <!-- 行情 -->
    <section class="panel">
      <div class="panelHead">
        <h2><i class="pi pi-chart-line"></i> {{ $t('stocks.market.quotes.title') }}</h2>
        <span class="refreshHint">{{ refreshing ? $t('stocks.market.quotes.refreshing') : lastUpdatedText }}</span>
      </div>

      <div v-if="stocks.length" class="stockGrid">
        <router-link v-for="s in stocks" :key="s.id" class="stockCard" :to="`/stocks/${s.id}`">
          <div class="stockTop">
            <span class="stockEmoji">{{ s.emoji }}</span>
            <div class="stockName">
              <b>{{ s.name }}</b>
              <span class="symbol">{{ s.symbol }}</span>
            </div>
            <span v-if="holdingMap[s.id]" class="holdBadge">{{ $t('stocks.market.quotes.holdBadge', { n: holdingMap[s.id].shares }) }}</span>
          </div>
          <div class="quoteRow" :class="changeClass(s.change)">
            <strong>{{ formatCoin(s.price) }}</strong>
            <span class="change">{{ signed(s.change) }} · {{ signedPct(s.change_pct) }}</span>
          </div>
          <div class="stockMeta">
            <span>{{ $t('stocks.market.quotes.high', { price: formatCoin(s.high) }) }}</span>
            <span>{{ $t('stocks.market.quotes.low', { price: formatCoin(s.low) }) }}</span>
            <span>{{ $t('stocks.market.quotes.volume', { volume: formatVolume(s.volume) }) }}</span>
          </div>
        </router-link>
      </div>
      <div v-else class="emptyBox">
        <i class="pi pi-spin pi-spinner emptyIcon"></i>
        <p>{{ $t('stocks.market.quotes.loading') }}</p>
      </div>
    </section>

    <!-- 我的持仓 -->
    <section v-if="logined" class="panel">
      <div class="panelHead">
        <h2><i class="pi pi-briefcase"></i> {{ $t('stocks.market.holdings.title') }}</h2>
        <span class="refreshHint">{{ $t('stocks.market.holdings.count', { n: portfolio.positions.length }) }}</span>
      </div>
      <div v-if="portfolio.positions.length" class="tableWrap">
        <table class="dataTable">
          <thead>
            <tr>
              <th>{{ $t('stocks.market.holdings.stock') }}</th>
              <th>{{ $t('stocks.market.holdings.held') }}</th>
              <th>{{ $t('stocks.market.holdings.avgCost') }}</th>
              <th>{{ $t('stocks.market.holdings.price') }}</th>
              <th>{{ $t('stocks.market.holdings.marketValue') }}</th>
              <th>{{ $t('stocks.market.holdings.unrealizedPnl') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in portfolio.positions" :key="p.stock_id">
              <td>
                <router-link class="nameCell" :to="`/stocks/${p.stock_id}`">
                  <span class="cellEmoji">{{ p.emoji }}</span>
                  <b>{{ p.name }}</b>
                  <small>{{ p.symbol }}</small>
                </router-link>
              </td>
              <td>{{ $t('stocks.common.shares', { n: p.shares }) }}</td>
              <td>{{ p.avg_cost }}</td>
              <td>{{ formatCoin(p.price) }}</td>
              <td>{{ formatCoin(p.market_value) }}</td>
              <td :class="changeClass(p.unrealized_pnl)">
                {{ signed(p.unrealized_pnl) }}
                <small>{{ $t('stocks.market.holdings.pct', { pct: signedPct(p.unrealized_pct) }) }}</small>
              </td>
              <td>
                <router-link class="tradeLink" :to="`/stocks/${p.stock_id}`">{{ $t('stocks.market.holdings.trade') }}</router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="emptyBox">
        <i class="pi pi-briefcase emptyIcon"></i>
        <p>{{ $t('stocks.market.holdings.empty') }}</p>
      </div>
    </section>

    <!-- 最近成交 -->
    <section v-if="logined" class="panel">
      <div class="panelHead">
        <h2><i class="pi pi-history"></i> {{ $t('stocks.market.trades.title') }}</h2>
      </div>
      <div v-if="trades.length" class="tradeList">
        <div v-for="t in trades" :key="t.id" class="tradeRow">
          <span class="sideTag" :class="t.side">{{
            t.side === 'buy' ? $t('stocks.common.buy') : $t('stocks.common.sell')
          }}</span>
          <span class="tradeName">
            {{ t.stock_name }} <small>{{ t.stock_symbol }}</small>
          </span>
          <span class="tradeQty">{{
            $t('stocks.market.trades.qty', { shares: t.shares, price: formatCoin(t.price) })
          }}</span>
          <span class="tradeAmount" :class="t.side">
            {{ t.side === 'buy' ? '-' : '+' }}{{ formatCoin(t.total) }}
          </span>
          <span class="tradeTime">{{ formatTime(t.created_at) }}</span>
        </div>
      </div>
      <div v-else class="emptyBox">
        <i class="pi pi-history emptyIcon"></i>
        <p>{{ $t('stocks.market.trades.empty') }}</p>
      </div>
    </section>

    <!-- 证券账户流水 -->
    <section v-if="logined" class="panel">
      <div class="panelHead">
        <h2><i class="pi pi-wallet"></i> {{ $t('stocks.market.account.title') }}</h2>
      </div>
      <div v-if="accountTx.length" class="tradeList">
        <div v-for="t in accountTx" :key="t.id" class="tradeRow">
          <span class="sideTag" :class="accountTxClass(t.type)">{{ accountTxLabel(t.type) }}</span>
          <span class="tradeName">{{ t.note || accountTxLabel(t.type) }}</span>
          <span class="tradeQty">{{
            $t('stocks.market.account.balance', { amount: formatCoin(t.balance_after) })
          }}</span>
          <span class="tradeAmount" :class="t.amount >= 0 ? 'sell' : 'buy'">
            {{ t.amount >= 0 ? '+' : '' }}{{ formatCoin(t.amount) }}
          </span>
          <span class="tradeTime">{{ formatTime(t.created_at) }}</span>
        </div>
      </div>
      <div v-else class="emptyBox">
        <i class="pi pi-wallet emptyIcon"></i>
        <p>{{ $t('stocks.market.account.empty') }}</p>
      </div>
    </section>

    <cash-transfer-dialog
      v-model:visible="transferOpen"
      :account-balance="portfolio.account_balance"
      :wallet-balance="portfolio.wallet_balance"
      @done="refresh"
    />
  </div>
</template>

<script>
import axios from 'axios'
import { formatCoin, formatTime } from '@/pages/wallet/shared'
import { localeTag } from '@/i18n'
import { GetApi, GetToken } from '@/utils'
import CashTransferDialog from './CashTransferDialog.vue'
import {
  accountTxLabel,
  changeClass,
  formatVolume,
  signed,
  signedPct,
} from './shared'

const REFRESH_MS = 10000

export default {
  name: 'StockMarketPage',
  components: { CashTransferDialog },
  data() {
    return {
      logined: !!GetToken(),
      stocks: [],
      portfolio: {
        account_balance: 0,
        wallet_balance: 0,
        securities_assets: 0,
        positions: [],
        total_market_value: 0,
        total_cost: 0,
        unrealized_pnl: 0,
        realized_pnl: 0,
        total_pnl: 0,
        total_assets: 0,
      },
      trades: [],
      accountTx: [],
      transferOpen: false,
      refreshing: false,
      lastUpdated: null,
      timer: null,
    }
  },
  computed: {
    holdingMap() {
      const map = {}
      for (const p of this.portfolio.positions || []) map[p.stock_id] = p
      return map
    },
    lastUpdatedText() {
      if (!this.lastUpdated) return ''
      return this.$t('stocks.common.updatedAt', {
        time: this.lastUpdated.toLocaleTimeString(localeTag.value, {
          hour12: false,
        }),
      })
    },
  },
  mounted() {
    this.refresh()
    this.timer = setInterval(this.refresh, REFRESH_MS)
  },
  beforeUnmount() {
    clearInterval(this.timer)
  },
  methods: {
    formatCoin,
    formatTime,
    changeClass,
    formatVolume,
    signed,
    signedPct,
    accountTxLabel,
    accountTxClass(type) {
      return ['deposit', 'sell'].includes(type) ? 'sell' : 'buy'
    },
    async refresh() {
      if (this.refreshing) return
      this.refreshing = true
      const token = GetToken()
      this.logined = !!token
      const headers = token ? { Authorization: `Bearer ${token}` } : {}
      try {
        const stockRes = await axios.get(GetApi('/stock-market/stocks'))
        this.stocks = stockRes.data.stocks || []

        if (this.logined) {
          const [pfRes, tradeRes, accountTxRes] = await Promise.all([
            axios.get(GetApi('/stock-market/portfolio'), { headers }),
            axios.get(GetApi('/stock-market/trades'), {
              headers,
              params: { limit: 8 },
            }),
            axios.get(GetApi('/stock-market/account/tx'), {
              headers,
              params: { limit: 8 },
            }),
          ])
          this.portfolio = { ...this.portfolio, ...pfRes.data }
          this.portfolio.positions = pfRes.data.positions || []
          this.trades = tradeRes.data.trades || []
          this.accountTx = accountTxRes.data.tx || []
        }

        this.lastUpdated = new Date()
      } catch (err) {
        if (err.response?.status === 401) {
          this.logined = false
        } else {
          console.error('行情加载失败', err)
        }
      }
      this.refreshing = false
    },
  },
}
</script>

<style lang="scss" scoped>
.stockPage {
  max-width: 1020px;
  margin: 0 auto;
  padding: 40px 20px 60px;
}

.pageHead {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;

  h1 {
    margin: 0;
    font-size: 32px;
    color: #2c3e77;

    .enName {
      font-size: 16px;
      font-weight: 500;
      color: #7a86b6;
    }
  }

  p {
    margin: 6px 0 0;
    color: #8892b8;
    font-size: 13.5px;
  }
}

.walletChip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border-radius: 22px;
  border: 1px solid #dfe5ff;
  background: linear-gradient(135deg, #eef3ff, #f3edff);
  color: #2c53c9;
  font-size: 13.5px;
  font-weight: 700;
  text-decoration: none;

  i {
    font-size: 12px;
    color: #7c5fe3;
  }
}

.headActions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 9px;
}

.cashBtn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border: 1px solid #4a6fe3;
  border-radius: 22px;
  background: #4a6fe3;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: #3658c6;
    background: #3658c6;
  }

  i {
    font-size: 12px;
  }
}

.cashNote {
  margin: -8px 0 22px;
  color: #a0a8c8;
  font-size: 11.5px;
}

.summaryGrid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}

.summaryCard {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 16px 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 3px 14px rgba(30, 40, 90, 0.09);

  .sLabel {
    color: #8892b8;
    font-size: 12px;
  }

  strong {
    color: #2c3e77;
    font-size: 22px;
    line-height: 1.25;
  }

  small {
    color: #a0a8c8;
    font-size: 11px;
  }

  &.up strong {
    color: #e0575b;
  }

  &.down strong {
    color: #2f9e6e;
  }
}

.loginHint {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 22px;
  padding: 13px 16px;
  border: 1px dashed #dfe5ff;
  border-radius: 10px;
  background: #fafbff;
  color: #7a86b6;
  font-size: 13px;

  i {
    color: #7c5fe3;
  }
}

.panel {
  margin-bottom: 20px;
  padding: 18px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 3px 14px rgba(30, 40, 90, 0.09);
}

.panelHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: #2c3e77;
    font-size: 17px;

    i {
      color: #7c5fe3;
      font-size: 15px;
    }
  }
}

.refreshHint {
  color: #a0a8c8;
  font-size: 11.5px;
}

.stockGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 13px;
}

.stockCard {
  display: block;
  padding: 15px 16px;
  border: 1px solid #eef1fa;
  border-radius: 11px;
  background: #fff;
  color: inherit;
  text-decoration: none;
  transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: #d7def8;
    box-shadow: 0 7px 18px rgba(30, 40, 90, 0.12);
  }
}

.stockTop {
  display: flex;
  align-items: center;
  gap: 9px;
}

.stockEmoji {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: linear-gradient(135deg, #f2f5ff, #f7f1ff);
  font-size: 19px;
  flex: none;
}

.stockName {
  display: flex;
  flex-direction: column;
  min-width: 0;

  b {
    overflow: hidden;
    color: #2c3e77;
    font-size: 14px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .symbol {
    color: #9aa2c5;
    font-size: 10.5px;
    letter-spacing: 0.4px;
  }
}

.holdBadge {
  margin-left: auto;
  padding: 3px 7px;
  border-radius: 9px;
  background: #f0f3ff;
  color: #4a6fe3;
  font-size: 10.5px;
  white-space: nowrap;
}

.quoteRow {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 13px 0 9px;

  strong {
    color: #2c3e77;
    font-size: 25px;
    line-height: 1;
  }

  .change {
    font-size: 12px;
    font-weight: 600;
  }

  &.up {
    strong,
    .change {
      color: #e0575b;
    }
  }

  &.down {
    strong,
    .change {
      color: #2f9e6e;
    }
  }

  &.flat .change {
    color: #9aa2c5;
  }
}

.stockMeta {
  display: flex;
  gap: 12px;
  color: #a0a8c8;
  font-size: 11px;
}

.tableWrap {
  overflow-x: auto;
}

.dataTable {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  th {
    padding: 8px 10px;
    color: #8892b8;
    font-size: 11.5px;
    font-weight: 600;
    text-align: left;
    white-space: nowrap;
  }

  td {
    padding: 11px 10px;
    border-top: 1px solid #f0f3fa;
    color: #45507a;
    white-space: nowrap;

    small {
      font-size: 10.5px;
      opacity: 0.85;
    }
  }

  td.up {
    color: #e0575b;
  }

  td.down {
    color: #2f9e6e;
  }
}

.nameCell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #2c3e77;
  text-decoration: none;

  &:hover b {
    color: #4a6fe3;
  }

  .cellEmoji {
    font-size: 15px;
  }

  small {
    color: #9aa2c5;
    font-size: 10px;
  }
}

.tradeLink {
  display: inline-block;
  padding: 4px 11px;
  border-radius: 7px;
  background: #4a6fe3;
  color: #fff;
  font-size: 11.5px;
  text-decoration: none;

  &:hover {
    background: #3658c6;
  }
}

.tradeList {
  display: flex;
  flex-direction: column;
}

.tradeRow {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  border-top: 1px solid #f0f3fa;
  font-size: 12.5px;

  &:first-child {
    border-top: 0;
  }
}

.sideTag {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 10.5px;
  font-weight: 700;

  &.buy {
    background: #fff0f0;
    color: #d94b50;
  }

  &.sell {
    background: #edf9f2;
    color: #2f9e6e;
  }
}

.tradeName {
  min-width: 120px;
  color: #2c3e77;
  font-weight: 600;

  small {
    color: #9aa2c5;
    font-size: 10px;
    font-weight: 400;
  }
}

.tradeQty {
  color: #7882a4;
}

.tradeAmount {
  margin-left: auto;
  font-weight: 700;

  &.buy {
    color: #d94b50;
  }

  &.sell {
    color: #2f9e6e;
  }
}

.tradeTime {
  width: 82px;
  color: #b0b7d6;
  font-size: 11px;
  text-align: right;
}

.emptyBox {
  padding: 34px 0;
  color: #8892b8;
  text-align: center;

  .emptyIcon {
    margin-bottom: 8px;
    font-size: 30px;
    opacity: 0.45;
  }

  p {
    margin: 0;
    font-size: 13px;
  }
}

@media (max-width: 760px) {
  .pageHead {
    align-items: flex-start;
    flex-direction: column;
  }

  .headActions {
    justify-content: flex-start;
  }

  .summaryGrid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stockGrid {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  }

  .tradeName {
    min-width: 0;
  }

  .tradeTime {
    display: none;
  }
}
</style>
