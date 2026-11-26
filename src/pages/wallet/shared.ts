// MoeCoin 共享常量与展示工具
import { localeTag, t } from '@/i18n'

export interface TxMeta {
  label: string
  severity?: 'success' | 'warn' | 'danger' | 'info' | 'secondary'
}

const TX_SEVERITY: Record<string, TxMeta['severity']> = {
  initial: 'success',
  checkin: 'success',
  stock_buy: 'warn',
  stock_sell: 'success',
  stock_deposit: 'warn',
  stock_withdraw: 'success',
  tip_sent: 'warn',
  tip_received: 'success',
  transfer_sent: 'warn',
  transfer_received: 'success',
  bounty_escrow: 'warn',
  bounty_received: 'success',
  bounty_refund: 'info',
  purchase: 'warn',
  sale: 'success',
  refund: 'info',
  refund_out: 'danger',
  group_buy_hold: 'warn',
  group_buy_sale: 'success',
  group_buy_payout: 'success',
  group_buy_refund: 'info',
  admin_grant: 'info',
  admin_deduct: 'danger',
}

// label 用 getter，读取时才翻译，保证跟随语言切换
export const MOCOIN_TX_TYPES: Record<string, TxMeta> = Object.fromEntries(
  Object.entries(TX_SEVERITY).map(([type, severity]) => [
    type,
    {
      get label() {
        return t(`wallet.txTypes.${type}`)
      },
      severity,
    },
  ]),
)

export function txMeta(type: string): TxMeta {
  if (Object.prototype.hasOwnProperty.call(TX_SEVERITY, type)) {
    return {
      label: t(`wallet.txTypes.${type}`),
      severity: TX_SEVERITY[type],
    }
  }
  return { label: type || t('wallet.txTypes.other'), severity: 'secondary' }
}

export function formatCoin(n: number | string | null | undefined): string {
  if (n === null || n === undefined) return '0'
  return Number(n).toLocaleString(localeTag.value)
}

/**
 * 相对时间：刚刚 / x 分钟前 / x 小时前 / x 天前 / yyyy-mm-dd
 */
export function formatTime(raw: string | null | undefined): string {
  if (!raw) return ''
  const ts = new Date(raw).getTime()
  if (Number.isNaN(ts)) return ''
  const diff = Date.now() - ts
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return t('wallet.time.justNow')
  if (diff < hour)
    return t('wallet.time.minutesAgo', { n: Math.floor(diff / minute) })
  if (diff < day)
    return t('wallet.time.hoursAgo', { n: Math.floor(diff / hour) })
  if (diff < 7 * day)
    return t('wallet.time.daysAgo', { n: Math.floor(diff / day) })
  return new Date(raw).toLocaleDateString(localeTag.value)
}
