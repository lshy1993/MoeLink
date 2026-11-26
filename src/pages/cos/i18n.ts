import { computed, ref } from 'vue'

export type Lang = 'zh' | 'ja'

const dict = {
  zh: {
    title: 'Cos 日程',
    subtitle: '日本 Cosplay 活动日程聚合',
    switchLang: '日本語',
    subscribe: '订阅日历',
    feedUrl: '订阅地址',
    subscribeArea: '订阅范围',
    copy: '复制',
    copied: '已复制',
    downloadIcs: '下载 .ics',
    googleOpen: '添加到 Google 日历',
    googleGuide: 'Google 日历订阅指引',
    googleStep1: '复制上方订阅地址。',
    googleStep2:
      '打开 Google 日历网页版 → 左侧「其他日历」旁的「+」→「通过网址添加」。',
    googleStep3:
      '粘贴地址并确认。Google 约每 12~24 小时同步一次，更新不是实时的。',
    appleHint: 'Apple 日历 / Outlook：选择「新建日历订阅」并粘贴同一地址即可。',
    allAreas: '全部地区',
    area: '地区',
    quick: '快捷',
    upcoming: '即将到来',
    today: '今天',
    weekend: '本周末',
    month: '本月',
    custom: '自定义',
    from: '从',
    to: '到',
    search: '搜索活动名 / 会场',
    total: (n: number) => `共 ${n} 场活动`,
    empty: '没有符合条件的活动',
    loading: '加载中…',
    loadMore: '加载更多',
    allDay: '全天',
    source: '来源 / 详情',
    error: '加载失败，请稍后重试',
    footer: '数据来自公开网页的自动抓取，请以主办方官方信息为准。',
    // admin
    adminTitle: 'Cos 抓取源管理',
    adminDesc: '抓取目标 URL 存放在数据库，可随时增删改，无需重新部署。',
    add: '新增抓取源',
    edit: '编辑',
    remove: '删除',
    confirmDelete: (n: string) =>
      `确定删除抓取源「${n}」？已抓取的活动会保留。`,
    runNow: '立即抓取',
    dryRun: '试抓取（不入库）',
    running: '抓取中…',
    enabled: '启用',
    disabled: '停用',
    name: '名称',
    url: '目标 URL',
    defaultRegion: '默认地区',
    defaultRegionHint: '如：关东 / 千叶县 / 東京都，可留空',
    parserType: '解析器',
    parserConfig: '解析规则 (JSON)',
    parserConfigHint:
      '留空使用自动识别。可配置 item_selector、title、date、venue、prefecture、link（CSS 选择器，或 {selector, attr, regex}）。',
    interval: '抓取间隔（分钟）',
    lastRun: '最近抓取',
    never: '从未',
    status: '状态',
    count: '活动数',
    save: '保存',
    cancel: '取消',
    refresh: '刷新',
    invalidJson: '解析规则不是合法的 JSON',
    runResult: (r: {
      status: string
      found: number
      created: number
      updated: number
    }) =>
      `${r.status}：解析 ${r.found} 条，新增 ${r.created}，更新 ${r.updated}`,
    previewTitle: '试抓取预览',
    noSources: '还没有抓取源',
    success: '成功',
    failed: '失败',
    partial: '部分成功',
    saved: '已保存',
    deleted: '已删除',
  },
  ja: {
    title: 'コス日程',
    subtitle: '日本のコスプレイベント日程まとめ',
    switchLang: '中文',
    subscribe: 'カレンダー購読',
    feedUrl: '購読URL',
    subscribeArea: '購読範囲',
    copy: 'コピー',
    copied: 'コピーしました',
    downloadIcs: '.ics をダウンロード',
    googleOpen: 'Google カレンダーに追加',
    googleGuide: 'Google カレンダーの購読方法',
    googleStep1: '上の購読URLをコピーします。',
    googleStep2:
      'Google カレンダー（PC版）→ 左の「他のカレンダー」横の「+」→「URL で追加」を選択。',
    googleStep3:
      'URL を貼り付けて追加。反映には12〜24時間ほどかかる場合があります。',
    appleHint:
      'Apple カレンダー / Outlook：「新規カレンダー照会（購読）」に同じURLを貼り付けてください。',
    allAreas: 'すべての地域',
    area: '地域',
    quick: 'クイック',
    upcoming: 'これから',
    today: '今日',
    weekend: '今週末',
    month: '今月',
    custom: '日付指定',
    from: '開始',
    to: '終了',
    search: 'イベント名・会場で検索',
    total: (n: number) => `${n} 件のイベント`,
    empty: '条件に合うイベントがありません',
    loading: '読み込み中…',
    loadMore: 'さらに表示',
    allDay: '終日',
    source: '詳細・出典',
    error: '読み込みに失敗しました。しばらくしてからお試しください',
    footer:
      '公開ウェブページから自動収集しています。最新情報は主催者の公式発表をご確認ください。',
    adminTitle: 'コス日程 クロール元管理',
    adminDesc:
      'クロール対象URLはデータベースに保存され、再デプロイ不要で追加・変更できます。',
    add: 'クロール元を追加',
    edit: '編集',
    remove: '削除',
    confirmDelete: (n: string) =>
      `クロール元「${n}」を削除しますか？取得済みのイベントは残ります。`,
    runNow: '今すぐ取得',
    dryRun: 'テスト取得（保存しない）',
    running: '取得中…',
    enabled: '有効',
    disabled: '無効',
    name: '名称',
    url: '対象URL',
    defaultRegion: 'デフォルト地域',
    defaultRegionHint: '例：関東 / 千葉県 / 東京都（空欄可）',
    parserType: 'パーサー',
    parserConfig: '解析ルール (JSON)',
    parserConfigHint:
      '空欄で自動判定。item_selector / title / date / venue / prefecture / link（CSSセレクタ、または {selector, attr, regex}）を指定できます。',
    interval: '取得間隔（分）',
    lastRun: '最終取得',
    never: '未取得',
    status: '状態',
    count: '件数',
    save: '保存',
    cancel: 'キャンセル',
    refresh: '更新',
    invalidJson: '解析ルールが正しいJSONではありません',
    runResult: (r: {
      status: string
      found: number
      created: number
      updated: number
    }) =>
      `${r.status}：解析 ${r.found} 件、新規 ${r.created}、更新 ${r.updated}`,
    previewTitle: 'テスト取得のプレビュー',
    noSources: 'クロール元がありません',
    success: '成功',
    failed: '失敗',
    partial: '一部成功',
    saved: '保存しました',
    deleted: '削除しました',
  },
}

export type Dict = (typeof dict)['zh']

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('cos_lang')
    if (saved === 'zh' || saved === 'ja') return saved
  } catch {
    /* 隐私模式下 localStorage 不可用 */
  }
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'zh'
}

export const lang = ref<Lang>(initialLang())
export const t = computed<Dict>(() => dict[lang.value] as Dict)

export function toggleLang(): void {
  lang.value = lang.value === 'zh' ? 'ja' : 'zh'
  try {
    localStorage.setItem('cos_lang', lang.value)
  } catch {
    /* ignore */
  }
}
