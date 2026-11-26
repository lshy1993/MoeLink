// 模拟股市（MoeStock）共享类型与展示工具
import { currentLang, t } from '@/i18n'

export interface StockQuote {
  id: number
  symbol: string
  name: string
  emoji: string
  description: string
  price: number
  prev_close: number
  open_price: number
  high: number
  low: number
  volume: number
  change: number
  change_pct: number
  liquidity: number
  status: string
}

export interface StockPosition {
  shares: number
  cost_basis: number
  avg_cost: number
  realized_pnl: number
}

export interface PortfolioPosition {
  stock_id: number
  symbol: string
  name: string
  emoji: string
  price: number
  prev_close: number
  shares: number
  cost_basis: number
  avg_cost: number
  market_value: number
  unrealized_pnl: number
  unrealized_pct: number
  realized_pnl: number
}

export interface TradeRecord {
  id: number
  stock_id: number | null
  stock_symbol: string
  stock_name: string
  side: 'buy' | 'sell'
  shares: number
  price: number
  total: number
  fee: number
  realized_pnl: number | null
  created_at: string
}

export interface AccountTxRecord {
  id: number
  amount: number
  balance_after: number
  type: 'deposit' | 'withdraw' | 'buy' | 'sell'
  ref_type: string | null
  ref_id: number | null
  note: string | null
  created_at: string
}

export const RANGE_OPTIONS = [
  { labelKey: 'stocks.range.1h', value: '1h' },
  { labelKey: 'stocks.range.1d', value: '1d' },
  { labelKey: 'stocks.range.7d', value: '7d' },
]

/** 涨跌配色：红涨绿跌（A 股习惯） */
export function changeClass(
  value: number | null | undefined,
): 'up' | 'down' | 'flat' {
  const n = Number(value) || 0
  if (n > 0) return 'up'
  if (n < 0) return 'down'
  return 'flat'
}

/** 带符号数字：+12 / -8 / 0 */
export function signed(value: number | null | undefined): string {
  const n = Number(value) || 0
  return n > 0 ? `+${n}` : String(n)
}

/** 带符号百分比：+1.23% / -0.45% */
export function signedPct(value: number | null | undefined): string {
  const n = Number(value) || 0
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`
}

/** 成交量简写：中日 1.23万 / 4.56亿，英文 1.23K / 4.56M */
export function formatVolume(value: number | null | undefined): string {
  const n = Number(value) || 0
  if (currentLang.value === 'en') {
    if (n >= 1000000000) return `${(n / 1000000000).toFixed(2)}B`
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`
    if (n >= 1000) return `${(n / 1000).toFixed(2)}K`
    return String(n)
  }
  if (n >= 100000000)
    return t('stocks.volume.yi', { n: (n / 100000000).toFixed(2) })
  if (n >= 10000) return t('stocks.volume.wan', { n: (n / 10000).toFixed(2) })
  return String(n)
}

export function stockStatusLabel(status: string): string {
  if (status === 'active') return t('stocks.status.active')
  if (status === 'halted') return t('stocks.status.halted')
  if (status === 'delisted') return t('stocks.status.delisted')
  return status || t('stocks.status.unknown')
}

export function accountTxLabel(type: string): string {
  if (type === 'deposit') return t('stocks.accountTx.deposit')
  if (type === 'withdraw') return t('stocks.accountTx.withdraw')
  if (type === 'buy') return t('stocks.accountTx.buy')
  if (type === 'sell') return t('stocks.accountTx.sell')
  return type || t('stocks.accountTx.other')
}

// 与后端 service/stockMarket/trading.js 保持一致
const PRICE_IMPACT_K = 1.5
const MAX_IMPACT_PER_TRADE = 0.05

/**
 * 估算成交价：成交额占做市深度的比例 × 冲击系数，单笔最多 ±5%，
 * 且不突破昨收 ±10% 的日内限制。
 */
export function estimateExecPrice(
  stock: StockQuote | null | undefined,
  shares: number,
  side: 'buy' | 'sell',
): number {
  if (!stock) return 0
  const qty = Number(shares) || 0
  if (qty <= 0) return stock.price
  const market = stock.price
  const notional = market * qty
  const depth = Math.max(1, stock.liquidity || 1)
  const direction = side === 'buy' ? 1 : -1
  const rawRatio = (PRICE_IMPACT_K * notional * direction) / depth
  const ratio = Math.max(
    -MAX_IMPACT_PER_TRADE,
    Math.min(MAX_IMPACT_PER_TRADE, rawRatio),
  )
  const prevClose = stock.prev_close || market
  const floor = Math.max(1, Math.round(prevClose * 0.9))
  const ceiling = Math.max(floor + 1, Math.round(prevClose * 1.1))
  return Math.min(ceiling, Math.max(floor, Math.round(market * (1 + ratio))))
}
