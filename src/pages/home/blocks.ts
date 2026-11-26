/**
 * 首页区块的内置定义（图标、文案 key、链接）。管理员只能调整顺序和启用状态（见后台 /admin/home），
 * 区块本身与文案仍由这里和语言文件提供。key 必须与 node-api 的 homeLayoutRules.js 保持一致。
 */
export type HomeSection = 'card' | 'quick'

export interface HomeBlockDef {
  key: string
  section: HomeSection
  icon: string
  /** 标题的 i18n key（nav 命名空间复用顶栏的名称） */
  titleKey: string
  descKey?: string
  tagKey?: string
  to?: string
  /** 外链区块：目前只有原神问答，地址由 GetQuizUrl() 决定 */
  external?: 'quiz'
  wide?: boolean
  /** 动态内容区块（博客显示最新文章），不是纯文字卡片 */
  special?: 'blog'
}

export const HOME_BLOCKS: Record<string, HomeBlockDef> = {
  forum: {
    key: 'forum',
    section: 'card',
    icon: '💬',
    titleKey: 'nav.forum',
    descKey: 'home.forumDesc',
    tagKey: 'home.comingSoon',
    to: '/threads',
    wide: true,
  },
  blog: {
    key: 'blog',
    section: 'card',
    icon: '📝',
    titleKey: 'nav.blog',
    to: '/blog',
    wide: true,
    special: 'blog',
  },
  shop: {
    key: 'shop',
    section: 'card',
    icon: '🛒',
    titleKey: 'nav.shop',
    descKey: 'home.shopDesc',
    tagKey: 'home.enter',
    to: '/shop',
  },
  cos: {
    key: 'cos',
    section: 'card',
    icon: '🎭',
    titleKey: 'nav.cos',
    descKey: 'home.cosDesc',
    tagKey: 'home.enter',
    to: '/cos',
  },
  stocks: {
    key: 'stocks',
    section: 'card',
    icon: '📈',
    titleKey: 'nav.stocks',
    descKey: 'home.stocksDesc',
    tagKey: 'home.enter',
    to: '/stocks',
  },
  quiz: {
    key: 'quiz',
    section: 'card',
    icon: '🎯',
    titleKey: 'nav.quiz',
    descKey: 'home.quizDesc',
    tagKey: 'home.tryNow',
    external: 'quiz',
  },
  alphasoul: {
    key: 'alphasoul',
    section: 'card',
    icon: '🀄',
    titleKey: 'nav.alphasoul',
    descKey: 'home.alphasoulDesc',
    tagKey: 'home.enter',
    to: '/alphasoul',
  },
  links: {
    key: 'links',
    section: 'quick',
    icon: '🔗',
    titleKey: 'nav.links',
    to: '/links',
  },
  miao: {
    key: 'miao',
    section: 'quick',
    icon: '🏠',
    titleKey: 'nav.cabin',
    to: '/miao',
  },
  sudoku: {
    key: 'sudoku',
    section: 'quick',
    icon: '🧩',
    titleKey: 'nav.sudoku',
    to: '/sudoku',
  },
}

/** 默认顺序（接口不可用时使用，也是「恢复默认」的结果）。 */
export const DEFAULT_LAYOUT: { key: string; section: HomeSection }[] =
  Object.values(HOME_BLOCKS).map(({ key, section }) => ({ key, section }))
