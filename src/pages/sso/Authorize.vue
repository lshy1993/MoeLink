<template>
  <div class="ssoPage">
    <div class="ssoCard">
      <i :class="icon"></i>
      <h1>{{ title }}</h1>
      <p v-if="message">{{ message }}</p>
      <router-link v-if="state === 'error'" to="/">{{ $t('sso.backHome') }}</router-link>
    </div>
  </div>
</template>

<script>
import axios from 'axios'
import { GetToken } from '@/utils'
import { GetAuthBase } from '@/utils/auth'

// 站外应用的单点登录授权页：确认当前 MoeLink 登录身份后，带着一次性授权码回到应用。
export default {
  name: 'SsoAuthorize',
  data() {
    return { state: 'working', clientName: '', messageKey: '', rawMessage: '' }
  },
  computed: {
    icon() {
      return {
        working: 'pi pi-spin pi-spinner',
        login: 'pi pi-user',
        error: 'pi pi-exclamation-triangle',
      }[this.state]
    },
    title() {
      if (this.state === 'login') return this.$t('sso.title.login')
      if (this.state === 'error') return this.$t('sso.title.error')
      return this.clientName
        ? this.$t('sso.title.loggingInto', { client: this.clientName })
        : this.$t('sso.title.verifying')
    },
    message() {
      if (this.rawMessage) return this.rawMessage
      if (!this.messageKey) return ''
      return this.$t(`sso.message.${this.messageKey}`, { client: this.clientName })
    },
  },
  mounted() {
    window.addEventListener('moelink:auth-changed', this.onAuthChanged)
    this.start()
  },
  beforeUnmount() {
    window.removeEventListener('moelink:auth-changed', this.onAuthChanged)
  },
  methods: {
    params() {
      const q = this.$route.query
      return {
        client_id: String(q.client_id || ''),
        redirect_uri: String(q.redirect_uri || ''),
        state: String(q.state || ''),
        code_challenge: String(q.code_challenge || ''),
        code_challenge_method: String(q.code_challenge_method || ''),
      }
    },
    fail(messageKey, rawMessage = '') {
      this.state = 'error'
      this.messageKey = messageKey
      this.rawMessage = rawMessage
    },
    async start() {
      const params = this.params()
      if (!params.client_id || !params.redirect_uri) {
        this.fail('missingClient')
        return
      }
      try {
        const res = await axios.get(`${GetAuthBase()}/auth/sso/client`, { params: { client_id: params.client_id } })
        this.clientName = res.data.name
      } catch {
        this.fail('unknownClient')
        return
      }
      if (!GetToken()) {
        this.state = 'login'
        this.messageKey = 'loginHint'
        return
      }
      await this.authorize(params)
    },
    // 在本页登录成功后继续授权
    onAuthChanged() {
      if (this.state === 'login' && GetToken()) {
        this.state = 'working'
        this.messageKey = ''
        this.rawMessage = ''
        this.authorize(this.params())
      }
    },
    async authorize(params) {
      try {
        const res = await axios.post(`${GetAuthBase()}/auth/sso/authorize`, params, { withCredentials: true })
        window.location.replace(res.data.redirect_to)
      } catch (err) {
        this.fail('authorizeFailed', err.response?.data?.error || '')
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.ssoPage {
  display: flex;
  justify-content: center;
  padding: 80px 16px;
}

.ssoCard {
  width: 100%;
  max-width: 420px;
  padding: 36px 28px;
  text-align: center;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 12px rgba(40, 60, 130, 0.08);

  i {
    font-size: 36px;
    color: #5b6fd6;
  }

  h1 {
    margin: 16px 0 8px;
    font-size: 20px;
    color: #2c3e77;
  }

  p {
    margin: 0 0 12px;
    color: #667;
    line-height: 1.6;
  }
}
</style>
