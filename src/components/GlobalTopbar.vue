<template>
  <header class="globalTopbar">
    <div class="topbarInner">
      <router-link class="brand" to="/">
        <span class="brandDot"></span>MoeLink
      </router-link>

      <!-- 桌面端主导航 -->
      <nav class="navDesktop">
        <router-link v-for="item in primaryNav" :key="item.to" class="navLink" :to="item.to">
          {{ $t(item.labelKey) }}
        </router-link>
        <!-- 二级菜单：次要入口收进「更多」 -->
        <div ref="moreWrap" class="navMore">
          <button
            type="button"
            class="navLink moreBtn"
            :class="{ 'router-link-active': moreActive, open: moreOpen }"
            aria-haspopup="true"
            :aria-expanded="moreOpen"
            @click="moreOpen = !moreOpen"
          >
            {{ $t('topbar.more') }}<i class="pi pi-angle-down caret"></i>
          </button>
          <transition name="dropDown">
            <div v-if="moreOpen" class="morePanel" @click="moreOpen = false">
              <router-link v-for="item in moreNav" :key="item.to" class="moreItem" :to="item.to">
                {{ $t(item.labelKey) }}
              </router-link>
              <a class="moreItem" :href="quizUrl" target="_blank" rel="noopener">{{ $t('nav.quiz') }} ↗</a>
            </div>
          </transition>
        </div>
      </nav>

      <div class="topbarRight">
        <!-- 界面语言：已登录时同步写回个人资料 -->
        <select
          class="langSelect"
          :value="lang"
          :aria-label="$t('topbar.language')"
          :title="$t('topbar.language')"
          @change="changeLang($event.target.value)"
        >
          <option v-for="(label, code) in languageLabels" :key="code" :value="code">{{ label }}</option>
        </select>

        <!-- 未登录 -->
        <template v-if="!logined">
          <button v-if="serverOn" class="loginBtn" @click="$emit('show-login')">{{ $t('topbar.loginSignUp') }}</button>
          <span v-else class="serverDown"><i class="pi pi-wrench"></i>{{ $t('topbar.maintenance') }}</span>
        </template>

        <!-- 已登录：通知铃铛 + 余额徽章 + 头像下拉菜单 -->
        <template v-else>
          <button ref="bellBtn" class="bellBtn" :title="$t('topbar.notifications')" @click="toggleBell">
            <i class="pi pi-bell"></i>
            <span v-if="unread > 0" class="bellBadge">{{ unread > 99 ? '99+' : unread }}</span>
          </button>

          <router-link to="/wallet" class="coinChip" :title="$t('topbar.walletTitle')">
            <i class="pi pi-wallet"></i>{{ formatCoin(wallet.balance) }}
          </router-link>
          <button ref="userMenuBtn" class="userTrigger" @click="toggleUserMenu">
            <Avatar :image="avatarUrl" shape="circle" class="userAvatar" />
            <span class="userNick">{{ displayName }}</span>
            <i class="pi pi-angle-down caret"></i>
          </button>
          <Menu ref="userMenu" :model="userMenuItems" popup class="userMenu">
            <template #start>
              <div class="menuHead">
                <div class="menuNick">{{ displayName }}</div>
                <div class="menuMail">{{ email }}</div>
                <div class="menuCoin">
                  <i class="pi pi-wallet"></i>{{ formatCoin(wallet.balance) }} MoeCoin
                </div>
              </div>
            </template>
          </Menu>
        </template>

        <!-- 移动端汉堡按钮 -->
        <button class="burger" :aria-label="$t('topbar.menu')" @click="mobileOpen = !mobileOpen">
          <i :class="mobileOpen ? 'pi pi-times' : 'pi pi-bars'"></i>
        </button>
      </div>
    </div>

    <!-- 通知面板（下拉） -->
    <transition name="dropDown">
      <div v-if="bellOpen" ref="bellPanel" class="bellPanel" :style="bellStyle">
        <div class="bellHead">
          <b>{{ $t('topbar.notifications') }}</b>
          <button v-if="unread > 0" class="markAllBtn" @click="markAllRead">{{ $t('topbar.markAllRead') }}</button>
        </div>
        <div class="bellList">
          <!-- 全局公告永远置顶 -->
          <button
            v-if="announcement"
            class="bellItem pinned"
            :class="{ unread: announcementUnseen }"
            @click="openAnnouncement"
          >
            <span class="nIcon orange"><i class="pi pi-megaphone"></i></span>
            <span class="nBody">
              <span class="nTitle">
                <b class="pinTag">{{ $t('topbar.announcement') }}</b>{{ announcementLabel }}
              </span>
            </span>
            <span v-if="announcementUnseen" class="nDot"></span>
          </button>
          <template v-if="notifications.length">
            <button
              v-for="n in notifications"
              :key="n.id"
              class="bellItem"
              :class="{ unread: !n.read_at }"
              @click="openNotification(n)"
            >
              <span class="nIcon" :class="notifMeta(n.type).cls">
                <i :class="notifMeta(n.type).icon"></i>
              </span>
              <span class="nBody">
                <span class="nTitle">{{ n.title }}</span>
                <span v-if="n.content" class="nContent">{{ n.content }}</span>
                <span class="nTime">{{ formatTime(n.created_at) }}</span>
              </span>
              <span v-if="!n.read_at" class="nDot"></span>
            </button>
          </template>
          <div v-else-if="!announcement" class="bellEmpty">
            <i class="pi pi-inbox"></i>
            <p>{{ $t('topbar.noNotifications') }}</p>
          </div>
        </div>
      </div>
    </transition>

    <!-- 移动端下拉导航 -->
    <transition name="dropDown">
      <nav v-if="mobileOpen" class="navMobile" @click="mobileOpen = false">
        <router-link v-for="item in allNav" :key="item.to" class="mLink" :to="item.to">
          {{ $t(item.labelKey) }}
        </router-link>
        <a class="mLink" :href="quizUrl" target="_blank" rel="noopener">{{ $t('nav.quiz') }} ↗</a>
        <router-link v-if="logined" class="mLink" to="/profile">👤 {{ $t('topbar.profile') }}</router-link>
        <router-link v-if="logined" class="mLink" to="/wallet">💰 {{ $t('topbar.myWalletBalance', { balance: formatCoin(wallet.balance) }) }}</router-link>
        <router-link v-if="adminVisible" class="mLink admin" to="/admin">{{ $t('topbar.admin') }}</router-link>
        <a v-if="adminVisible" class="mLink admin" :href="guardianUrl" target="_blank" rel="noopener"
          @click.prevent="openGuardian">
          Guardian ↗
        </a>
        <select
          class="mLang"
          :value="lang"
          :aria-label="$t('topbar.language')"
          @click.stop
          @change="changeLang($event.target.value)"
        >
          <option v-for="(label, code) in languageLabels" :key="code" :value="code">{{ label }}</option>
        </select>
        <button v-if="!logined" class="mLogin" :disabled="!serverOn" @click.stop="$emit('show-login')">
          {{ serverOn ? $t('topbar.loginSignUp') : $t('topbar.serverMaintenance') }}
        </button>
        <button v-else class="mLogin logout" @click.stop="$emit('logout')">{{ $t('topbar.logout') }}</button>
      </nav>
    </transition>
  </header>
</template>

<script>
import axios from 'axios'
import Avatar from 'primevue/avatar'
import Menu from 'primevue/menu'
import { useToast } from 'primevue/usetoast'
import { formatCoin, formatTime } from '@/pages/wallet/shared'
import { currentLang, LANGUAGE_LABELS } from '@/i18n'
import { GetApi, GetQuizUrl, GetToken, md5 } from '@/utils'
import { setLanguage } from '@/utils/language'

// 通知类型 → 图标/配色
const NOTIF_META = {
  reply: { icon: 'pi pi-comment', cls: 'blue' },
  tip_reply: { icon: 'pi pi-heart', cls: 'orange' },
  tip_post: { icon: 'pi pi-heart', cls: 'orange' },
  bounty: { icon: 'pi pi-trophy', cls: 'purple' },
  moecoin_grant: { icon: 'pi pi-wallet', cls: 'green' },
  shop_order: { icon: 'pi pi-shopping-cart', cls: 'cyan' },
  role: { icon: 'pi pi-user', cls: 'purple' },
  sanction: { icon: 'pi pi-ban', cls: 'orange' },
}

export default {
  name: 'GlobalTopbar',
  components: { Avatar, Menu },
  setup() {
    return { toast: useToast() }
  },
  props: {
    user: { type: Object, required: true },
    serverOn: { type: Boolean, default: false },
    announcement: { type: Object, default: null },
    announcementUnseen: { type: Boolean, default: false },
  },
  emits: ['show-login', 'logout', 'show-announcement'],
  data() {
    return {
      mobileOpen: false,
      checkingIn: false,
      bellOpen: false,
      bellStyle: {},
      notifications: [],
      unread: 0,
      notifLoading: false,
      pollTimer: null,
      wallet: {
        balance: 0,
        checked_today: false,
        last_streak: 0,
      },
      quizUrl: GetQuizUrl(),
      languageLabels: LANGUAGE_LABELS,
      moreOpen: false,
      // labelKey 在模板里翻译，切换语言后导航文案会同步更新
      primaryNav: [
        { to: '/threads', labelKey: 'nav.forum' },
        { to: '/blog', labelKey: 'nav.blog' },
        { to: '/cos', labelKey: 'nav.cos' },
      ],
      moreNav: [
        { to: '/shop', labelKey: 'nav.shop' },
        { to: '/stocks', labelKey: 'nav.stocks' },
        { to: '/sudoku', labelKey: 'nav.sudoku' },
        { to: '/alphasoul', labelKey: 'nav.alphasoul' },
      ],
    }
  },
  computed: {
    allNav() {
      return [...this.primaryNav, ...this.moreNav]
    },
    // 当前页面属于「更多」里的某一项时，高亮「更多」按钮
    moreActive() {
      const path = this.$route.path
      return this.moreNav.some(
        (i) => path === i.to || path.startsWith(`${i.to}/`),
      )
    },
    lang() {
      return currentLang.value
    },
    announcementLabel() {
      const a = this.announcement
      if (!a) return ''
      if (a.title) return a.title
      return a.kind === 'image'
        ? this.$t('topbar.imageAnnouncement')
        : (a.content || '').slice(0, 40)
    },
    logined() {
      return !!this.user.logined
    },
    userinfo() {
      return this.user.userinfo || {}
    },
    displayName() {
      return (
        this.userinfo.nickname ||
        this.userinfo.email ||
        this.$t('topbar.userFallback')
      )
    },
    email() {
      return this.userinfo.email || ''
    },
    adminVisible() {
      return Number(this.userinfo.group) >= 100
    },
    guardianUrl() {
      const host = window.location.hostname
      const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(host)
      return isLocal
        ? 'http://localhost:8000/_gateway/ui'
        : 'https://guardian.moelink.site/_gateway/ui'
    },
    avatarUrl() {
      // OAuth/SSO 账号优先使用第三方头像；没有时才回退 Gravatar
      if (this.userinfo.avatar_url) return this.userinfo.avatar_url
      if (!this.email) {
        return 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'
      }
      return `https://www.gravatar.com/avatar/${md5(this.email)}`
    },
    userMenuItems() {
      const items = []
      items.push({
        label: this.wallet.checked_today
          ? this.$t('topbar.checkedIn')
          : this.$t('topbar.dailyCheckin'),
        icon: 'pi pi-calendar-plus',
        disabled: this.wallet.checked_today || this.checkingIn,
        command: () => this.doCheckin(),
      })
      items.push({
        label: this.$t('topbar.profile'),
        icon: 'pi pi-user',
        command: () => this.$router.push('/profile'),
      })
      items.push({
        label: this.$t('topbar.myWallet'),
        icon: 'pi pi-wallet',
        command: () => this.$router.push('/wallet'),
      })
      items.push({
        label: this.$t('topbar.myOrders'),
        icon: 'pi pi-list',
        command: () => this.$router.push('/orders'),
      })
      if (this.adminVisible) {
        items.push({ separator: true })
        items.push({
          label: this.$t('topbar.admin'),
          icon: 'pi pi-cog',
          command: () => this.$router.push('/admin'),
        })
        items.push({
          label: this.$t('topbar.guardian'),
          icon: 'pi pi-shield',
          command: () => this.openGuardian(),
        })
      }
      items.push({ separator: true })
      items.push({
        label: this.$t('topbar.logout'),
        icon: 'pi pi-sign-out',
        command: () => this.$emit('logout'),
      })
      return items
    },
  },
  mounted() {
    window.addEventListener('moecoin:refresh', this.fetchWallet)
    if (this.logined) {
      this.fetchWallet()
      this.fetchUnread()
      // 每 60s 轮询未读数（badge）
      this.pollTimer = setInterval(() => {
        if (this.logined) this.fetchUnread()
      }, 60000)
    }
    // 点击面板外部时关闭通知
    document.addEventListener('mousedown', this.onDocMouseDown)
    window.addEventListener('resize', this.onResize)
  },
  beforeUnmount() {
    if (this.pollTimer) clearInterval(this.pollTimer)
    window.removeEventListener('moecoin:refresh', this.fetchWallet)
    document.removeEventListener('mousedown', this.onDocMouseDown)
    window.removeEventListener('resize', this.onResize)
  },
  methods: {
    // 已登录时把短期 access token 通过 URL fragment 交给 Guardian，
    // 作为共享 Cookie 不可用时的兜底；fragment 不会发送到服务器。
    openGuardian() {
      const token = GetToken()
      const url = token
        ? `${this.guardianUrl}#token=${encodeURIComponent(token)}`
        : this.guardianUrl
      window.open(url, '_blank', 'noopener')
    },
    openAnnouncement() {
      this.bellOpen = false
      this.$emit('show-announcement')
    },
    formatCoin,
    formatTime,
    changeLang(code) {
      void setLanguage(code)
    },
    notifMeta(type) {
      return NOTIF_META[type] || { icon: 'pi pi-bell', cls: 'blue' }
    },
    toggleUserMenu(event) {
      this.$refs.userMenu.toggle(event)
    },
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    // ── 通知 ─────────────────────────────
    onResize() {
      if (this.bellOpen) this.placeBell()
    },
    onDocMouseDown(e) {
      const wrap = this.$refs.moreWrap
      if (this.moreOpen && wrap && !wrap.contains(e.target))
        this.moreOpen = false
      if (!this.bellOpen) return
      const panel = this.$refs.bellPanel
      const btn = this.$refs.bellBtn
      if (
        panel &&
        !panel.contains(e.target) &&
        btn &&
        !btn.contains(e.target)
      ) {
        this.bellOpen = false
      }
    },
    // 面板以铃铛按钮为锚点（顶栏内容有 max-width，不能相对整条 header 定位）
    placeBell() {
      const btn = this.$refs.bellBtn
      if (!btn) return
      const r = btn.getBoundingClientRect()
      const width = Math.min(360, window.innerWidth - 16)
      const center = r.left + r.width / 2
      const left = Math.min(
        Math.max(8, center - width / 2),
        window.innerWidth - width - 8,
      )
      this.bellStyle = {
        top: `${r.bottom + 8}px`,
        left: `${left}px`,
        width: `${width}px`,
      }
    },
    toggleBell() {
      this.bellOpen = !this.bellOpen
      if (this.bellOpen) {
        this.placeBell()
        this.fetchNotifications()
      }
    },
    async fetchUnread() {
      try {
        const res = await axios.get(GetApi('/notification/unread-count'), {
          headers: this.headers(),
        })
        this.unread = res.data.unread || 0
      } catch (_err) {
        /* 静默 */
      }
    },
    async fetchNotifications() {
      this.notifLoading = true
      try {
        const res = await axios.get(GetApi('/notification/'), {
          headers: this.headers(),
          params: { limit: 20 },
        })
        this.notifications = res.data.notifications || []
        this.unread = res.data.unread || 0
      } catch (_err) {
        /* 静默 */
      }
      this.notifLoading = false
    },
    /**
     * 点击通知：标记已读 + 跳转对应页面
     */
    async openNotification(n) {
      if (!n.read_at) {
        this.markRead(n)
      }
      this.bellOpen = false
      if (n.link) {
        this.$router.push(n.link).catch(() => {})
      }
    },
    async markRead(n) {
      n.read_at = new Date().toISOString() // 乐观更新
      if (this.unread > 0) this.unread -= 1
      try {
        await axios.post(
          GetApi(`/notification/${n.id}/read`),
          {},
          {
            headers: this.headers(),
          },
        )
      } catch (_err) {
        /* 静默 */
      }
    },
    async markAllRead() {
      try {
        await axios.post(
          GetApi('/notification/read-all'),
          {},
          {
            headers: this.headers(),
          },
        )
        this.notifications.forEach((n) => {
          n.read_at = n.read_at || new Date().toISOString()
        })
        this.unread = 0
      } catch (_err) {
        /* 静默 */
      }
    },
    async fetchWallet() {
      try {
        const res = await axios.get(GetApi('/moecoin/wallet'), {
          headers: this.headers(),
        })
        this.wallet = {
          balance: res.data.balance || 0,
          checked_today: !!res.data.checked_today,
          last_streak: res.data.last_streak || 0,
        }
      } catch (_err) {
        /* 静默：topbar 不为钱包加载失败打扰用户 */
      }
    },
    async doCheckin() {
      if (this.checkingIn || this.wallet.checked_today) return
      this.checkingIn = true
      try {
        const res = await axios.post(
          GetApi('/moecoin/checkin'),
          {},
          { headers: this.headers() },
        )
        const { reward, streak, balance } = res.data
        this.toast.add({
          severity: 'success',
          summary: this.$t('topbar.checkinSuccess', { reward }),
          detail: this.$t('topbar.checkinStreak', { streak }),
          life: 3000,
        })
        this.wallet.balance = balance
        this.wallet.checked_today = true
        this.wallet.last_streak = streak
      } catch (err) {
        if (err.response && err.response.status === 409) {
          this.wallet.checked_today = true
          this.toast.add({
            severity: 'info',
            summary: this.$t('topbar.alreadyCheckedIn'),
            life: 3000,
          })
        } else {
          const msg =
            err.response?.data?.error || this.$t('topbar.checkinFailed')
          this.toast.add({
            severity: 'error',
            summary: this.$t('topbar.checkinFailed'),
            detail: msg,
            life: 3000,
          })
        }
      }
      this.checkingIn = false
    },
  },
  watch: {
    // 路由变化时收起移动端菜单和通知面板
    $route() {
      this.mobileOpen = false
      this.bellOpen = false
      this.moreOpen = false
    },
    logined(val) {
      if (val) {
        this.fetchWallet()
        this.fetchUnread()
        if (!this.pollTimer) {
          this.pollTimer = setInterval(() => {
            if (this.logined) this.fetchUnread()
          }, 60000)
        }
      } else {
        this.wallet = { balance: 0, checked_today: false, last_streak: 0 }
        this.notifications = []
        this.unread = 0
        this.bellOpen = false
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.globalTopbar {
  position: sticky;
  top: 0;
  z-index: 1000;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(14px) saturate(1.4);
  -webkit-backdrop-filter: blur(14px) saturate(1.4);
  box-shadow: 0 2px 12px rgba(30, 40, 90, 0.08);
}

.topbarInner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  height: 58px;
  display: flex;
  align-items: center;
  gap: 18px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  font-weight: 700;
  color: #2c3e77;
  text-decoration: none;
  flex-shrink: 0;

  .brandDot {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: linear-gradient(135deg, #4a6fe3, #7c5fe3);
    display: inline-block;
  }
}

.navDesktop {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.navLink {
  padding: 7px 13px;
  border-radius: 8px;
  font-size: 14px;
  color: #56608a;
  text-decoration: none;
  white-space: nowrap;
  transition: background .15s, color .15s;

  &:hover {
    background: #eef2ff;
    color: #2c3e77;
  }

  &.router-link-active {
    background: #e3ebff;
    color: #2c53c9;
    font-weight: 600;
  }
}

.navMore {
  position: relative;
}

.moreBtn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  font-family: inherit;
  cursor: pointer;

  .caret {
    font-size: 11px;
    transition: transform .15s;
  }

  &.open .caret {
    transform: rotate(180deg);
  }
}

.morePanel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  display: flex;
  flex-direction: column;
  min-width: 180px;
  padding: 6px;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(14px);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(30, 40, 90, 0.18);
  z-index: 1001;
}

.moreItem {
  padding: 9px 12px;
  border-radius: 8px;
  font-size: 14px;
  color: #45507a;
  text-decoration: none;
  white-space: nowrap;

  &:hover {
    background: #eef2ff;
  }

  &.router-link-active {
    background: #e3ebff;
    color: #2c53c9;
    font-weight: 600;
  }
}

.topbarRight {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 10px;
}

// 通知铃铛
.bellBtn {
  position: relative;
  width: 36px;
  height: 36px;
  border: 1px solid #e3e9f8;
  border-radius: 10px;
  background: #fff;
  color: #45507a;
  font-size: 15px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:hover {
    border-color: #b9c8f2;
    box-shadow: 0 2px 8px rgba(30, 40, 90, 0.1);
  }

  .bellBadge {
    position: absolute;
    top: -6px;
    right: -6px;
    min-width: 17px;
    height: 17px;
    padding: 0 4px;
    border-radius: 9px;
    background: linear-gradient(135deg, #ff6b6b, #ee5253);
    color: #fff;
    font-size: 10.5px;
    font-weight: 700;
    line-height: 17px;
    text-align: center;
    box-shadow: 0 2px 6px rgba(238, 82, 83, 0.4);
    animation: badgePop 0.3s ease;
  }
}

@keyframes badgePop {
  0% { transform: scale(0); }
  70% { transform: scale(1.15); }
  100% { transform: scale(1); }
}

// 通知下拉面板
.bellPanel {
  position: fixed;
  width: 360px;
  max-width: calc(100vw - 16px);
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(14px);
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(30, 40, 90, 0.18);
  overflow: hidden;
  z-index: 1001;
}

.bellHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #edf0fa;

  b {
    font-size: 14.5px;
    color: #2c3e77;
  }

  .markAllBtn {
    border: none;
    background: transparent;
    color: #4a6fe3;
    font-size: 12.5px;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }
}

.bellList {
  max-height: 420px;
  overflow-y: auto;
}

.bellItem {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  border: none;
  border-bottom: 1px solid #f2f4fb;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: #f6f8ff;
  }

  &.unread {
    background: #eef3ff;

    &:hover {
      background: #e4ebff;
    }
  }

  .nIcon {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;

    &.blue { background: #e3ebff; color: #2c53c9; }
    &.orange { background: #fff0e0; color: #d97a2b; }
    &.green { background: #e2f7ec; color: #1e9e63; }
    &.purple { background: #efe7ff; color: #7c5fe3; }
    &.cyan { background: #dff6fb; color: #0e9bb5; }
  }

  .nBody {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .nTitle {
    font-size: 13px;
    color: #333;
    line-height: 1.45;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  .nContent {
    font-size: 12px;
    color: #8892b8;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nTime {
    font-size: 11px;
    color: #b0b7d6;
  }

  .nDot {
    width: 8px;
    height: 8px;
    margin-top: 6px;
    border-radius: 50%;
    background: #ee5253;
    flex-shrink: 0;
  }
}

.bellItem.pinned {
  background: #fff8ee;
  border-bottom-color: #f6e7cf;

  &:hover,
  &.unread:hover {
    background: #fff1dc;
  }

  .pinTag {
    margin-right: 6px;
    padding: 0 6px;
    border-radius: 4px;
    font-size: 11px;
    background: #d97a2b;
    color: #fff;
  }
}

.bellEmpty {
  text-align: center;
  padding: 36px 0;
  color: #9aa2c5;

  i {
    font-size: 30px;
    opacity: 0.5;
    margin-bottom: 8px;
  }

  p {
    margin: 0;
    font-size: 13px;
  }
}

.coinChip {  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 16px;
  background: linear-gradient(135deg, #eef3ff, #f3edff);
  border: 1px solid #dfe6f8;
  color: #2c53c9;
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
  transition: transform .15s, box-shadow .15s;

  i {
    font-size: 13px;
    color: #7c5fe3;
  }

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 3px 10px rgba(30, 40, 90, 0.12);
  }
}

.langSelect {
  padding: 5px 8px;
  border: 1px solid #d9def0;
  border-radius: 8px;
  background: #fff;
  color: #45507a;
  font-size: 13px;
  cursor: pointer;
}

.mLang {
  margin-top: 8px;
  padding: 10px;
  border: 1px solid #d9def0;
  border-radius: 8px;
  background: #fff;
  color: #45507a;
  font-size: 14px;
}

.loginBtn {
  white-space: nowrap;
  padding: 7px 16px;
  border: none;
  border-radius: 8px;
  background: #4a6fe3;
  color: #fff;
  font-size: 13.5px;
  cursor: pointer;
  transition: background .15s;

  &:hover {
    background: #2c53c9;
  }
}

.serverDown {
  font-size: 12.5px;
  color: #b0885a;
  background: #fdf3e5;
  border-radius: 8px;
  padding: 6px 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;

  i { font-size: 12px; }
}

.userTrigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px 5px 5px;
  border: 1px solid #e3e9f8;
  border-radius: 20px;
  background: #fff;
  cursor: pointer;
  transition: border-color .15s, box-shadow .15s;

  &:hover {
    border-color: #b9c8f2;
    box-shadow: 0 2px 8px rgba(30, 40, 90, 0.1);
  }

  .userNick {
    max-width: 140px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13.5px;
    color: #2c3e77;
    font-weight: 600;
  }

  .caret {
    font-size: 11px;
    color: #9aa2c5;
  }
}

.burger {
  display: none;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #2c3e77;
  font-size: 17px;
  cursor: pointer;

  &:hover { background: #eef2ff; }
}

// 移动端下拉导航
.navMobile {
  display: none;
  flex-direction: column;
  padding: 8px 14px 14px;
  border-top: 1px solid #edf0fa;
  background: rgba(255, 255, 255, 0.98);
}

.mLink {
  padding: 11px 12px;
  border-radius: 8px;
  font-size: 14.5px;
  color: #45507a;
  text-decoration: none;

  &:hover { background: #eef2ff; }

  &.router-link-active {
    color: #2c53c9;
    font-weight: 600;
    background: #e3ebff;
  }

  &.admin { color: #7c5fe3; }
}

.mLogin {
  margin-top: 8px;
  padding: 10px;
  border: none;
  border-radius: 8px;
  background: #4a6fe3;
  color: #fff;
  font-size: 14px;
  cursor: pointer;

  &:disabled {
    background: #b9c2dd;
    cursor: not-allowed;
  }

  &.logout { background: #eef2ff; color: #d64c4c; }
}

.dropDown-enter-active,
.dropDown-leave-active {
  transition: opacity .18s ease, transform .18s ease;
}

.dropDown-enter-from,
.dropDown-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 860px) {
  .navDesktop { display: none; }
  .langSelect { display: none; }
  .burger { display: inline-flex; align-items: center; justify-content: center; }
  .navMobile { display: flex; }
}

@media (max-width: 480px) {
  .userTrigger .userNick { display: none; }
  .coinChip { padding: 6px 9px; font-size: 12px; }
}
</style>

<style lang="scss">
// 头像下拉菜单头部（Menu 渲染在 body 下，需全局样式）
.userMenu .menuHead {
  padding: 10px 14px 8px;
  border-bottom: 1px solid #edf0fa;
  margin-bottom: 4px;

  .menuNick {
    font-size: 14px;
    font-weight: 600;
    color: #2c3e77;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menuMail {
    font-size: 12px;
    color: #9aa2c5;
    margin-top: 2px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .menuCoin {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
    padding: 4px 10px;
    border-radius: 14px;
    background: linear-gradient(135deg, #eef3ff, #f3edff);
    color: #2c53c9;
    font-size: 12.5px;
    font-weight: 700;

    i {
      font-size: 12px;
      color: #7c5fe3;
    }
  }
}
</style>
