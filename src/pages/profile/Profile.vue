<template>
  <div class="profilePage">
    <div v-if="!logined" class="loginPrompt">
      <i class="pi pi-user"></i>
      <h1>{{ $t('profile.loginPrompt.title') }}</h1>
      <p>{{ $t('profile.loginPrompt.desc') }}</p>
      <router-link to="/">{{ $t('profile.loginPrompt.backHome') }}</router-link>
    </div>

    <template v-else>
      <h1 class="pageTitle">{{ $t('profile.title') }}</h1>

      <section class="card">
        <div class="avatarRow">
          <button type="button" class="avatarBtn" :disabled="uploading" :title="$t('profile.avatar.change')"
            @click="$refs.avatarInput.click()">
            <img v-if="form.avatarUrl" class="avatar" :src="form.avatarUrl" alt="avatar" referrerpolicy="no-referrer" />
            <div v-else class="avatar placeholder"><i class="pi pi-user"></i></div>
            <span class="avatarMask">
              <i :class="uploading ? 'pi pi-spin pi-spinner' : 'pi pi-camera'"></i>
            </span>
          </button>
          <input ref="avatarInput" type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden
            @change="uploadAvatar" />
          <div class="avatarMeta">
            <div class="nick">{{ form.nickname || $t('profile.info.noNickname') }}</div>
            <div class="sub">{{ profile.email }}
              <Tag v-if="profile.email_verified" :value="$t('profile.email.verified')" severity="success" />
            </div>
          </div>
        </div>

        <div class="infoGrid">
          <template v-if="profile.uuid">
            <span class="chipLabel">UUID：</span><span class="chip">{{ profile.uuid }}</span>
          </template>
          <template v-if="profile.registered_at">
            <span class="chipLabel">{{ $t('profile.info.registeredAt') }}</span><span class="chip">{{ formatDateTime(profile.registered_at) }}</span>
          </template>
          <template v-if="profile.last_login_at">
            <span class="chipLabel">{{ $t('profile.info.lastLogin') }}</span><span class="chip">{{ formatDateTime(profile.last_login_at) }}</span>
          </template>
          <template v-if="profile.last_login_ip">
            <span class="chipLabel">{{ $t('profile.info.loginIp') }}</span>
            <span class="ipRow">
              <span v-if="showIp" class="chip">{{ profile.last_login_ip }}</span>
              <button type="button" class="chip chipBtn" @click="showIp = !showIp">
                <i :class="showIp ? 'pi pi-eye-slash' : 'pi pi-eye'"></i>
                {{ showIp ? $t('profile.info.hideIp') : $t('profile.info.showIp') }}
              </button>
            </span>
          </template>
        </div>

        <form class="formGrid" @submit.prevent="saveProfile">
          <label class="field full">
            <span>{{ $t('profile.form.nickname') }}</span>
            <InputText v-model="form.nickname" maxlength="100" required />
          </label>
          <label class="field full">
            <span>{{ $t('profile.form.bio') }}</span>
            <Textarea v-model="form.bio" rows="3" maxlength="500" autoResize />
          </label>
          <div class="field full">
            <span>{{ $t('profile.form.email') }}</span>
            <div class="withVisibility withVerify">
              <InputText :modelValue="profile.email" disabled />
              <Select v-model="form.emailVisibility" :options="visibilityOptions" optionLabel="label"
                optionValue="value" />
              <div class="inlineRow verifyCell">
                <Tag v-if="profile.email_verified" :value="$t('profile.email.verified')" severity="success" />
                <template v-else>
                  <Tag :value="$t('profile.email.unverified')" severity="warn" />
                  <Button type="button" :label="$t('profile.email.sendVerify')" size="small" outlined :loading="sendingVerify"
                    @click="sendVerifyEmail" />
                </template>
              </div>
            </div>
          </div>
          <div class="field full">
            <span>{{ $t('profile.form.gender') }}</span>
            <div class="withVisibility">
              <Select v-model="form.gender" :options="genderOptions" optionLabel="label" optionValue="value" />
              <Select v-model="form.genderVisibility" :options="visibilityOptions" optionLabel="label"
                optionValue="value" />
            </div>
          </div>
          <div class="field full">
            <span>{{ $t('profile.form.birthday') }}</span>
            <div class="withVisibility">
              <DatePicker v-model="form.birthday" dateFormat="yy-mm-dd" :maxDate="today" showIcon
                :manualInput="false" showButtonBar />
              <Select v-model="form.birthdayVisibility" :options="visibilityOptions" optionLabel="label"
                optionValue="value" />
            </div>
          </div>
          <div class="field full">
            <span>{{ $t('profile.form.country') }}</span>
            <div class="withVisibility">
              <Select v-model="form.country" :options="countryOptions" optionLabel="label" optionValue="value"
                filter showClear :placeholder="$t('profile.form.notSet')" />
              <Select v-model="form.countryVisibility" :options="visibilityOptions" optionLabel="label"
                optionValue="value" />
            </div>
          </div>
          <label class="field full">
            <span>{{ $t('profile.form.language') }}</span>
            <Select v-model="form.language" :options="languageOptions" optionLabel="label" optionValue="value" />
          </label>
          <div class="actions full">
            <Button type="submit" :label="$t('profile.form.save')" icon="pi pi-check" :loading="saving" />
          </div>
        </form>
      </section>

      <section class="card">
        <h2 class="cardTitle"><i class="pi pi-lock"></i> {{ hasPassword ? $t('profile.password.changeTitle') : $t('profile.password.setTitle') }}</h2>
        <template v-if="!hasPassword">
          <p class="hint">{{ $t('profile.password.noPasswordHint', { email: profile.email }) }}</p>
          <form class="formGrid" @submit.prevent="setPassword">
            <label class="field">
              <span>{{ $t('profile.password.newPassword') }}</span>
              <Password v-model="pwd.next" :feedback="false" toggleMask fluid autocomplete="new-password" />
            </label>
            <label class="field">
              <span>{{ $t('profile.password.confirmPassword') }}</span>
              <Password v-model="pwd.confirm" :feedback="false" toggleMask fluid autocomplete="new-password" />
            </label>
            <div class="actions full">
              <Button type="submit" :label="$t('profile.password.setTitle')" icon="pi pi-check" :loading="changingPwd"
                :disabled="pwd.next.length < 6 || pwd.next !== pwd.confirm" />
            </div>
          </form>
        </template>
        <form v-else class="formGrid" @submit.prevent="changePassword">
          <label class="field">
            <span>{{ $t('profile.password.currentPassword') }}</span>
            <Password v-model="pwd.old" :feedback="false" toggleMask fluid autocomplete="current-password" />
          </label>
          <label class="field">
            <span>{{ $t('profile.password.newPassword') }}</span>
            <Password v-model="pwd.next" :feedback="false" toggleMask fluid autocomplete="new-password" />
          </label>
          <label class="field">
            <span>{{ $t('profile.password.confirmPassword') }}</span>
            <Password v-model="pwd.confirm" :feedback="false" toggleMask fluid autocomplete="new-password" />
          </label>
          <div class="actions full">
            <Button type="submit" :label="$t('profile.password.changeTitle')" icon="pi pi-check" :loading="changingPwd"
              :disabled="!pwd.old || pwd.next.length < 6 || pwd.next !== pwd.confirm" />
          </div>
        </form>
      </section>

      <section class="card">
        <h2 class="cardTitle"><i class="pi pi-link"></i> {{ $t('profile.providers.title') }}</h2>
        <p class="hint">{{ $t('profile.providers.hint') }}</p>
        <ul class="providerList">
          <li v-for="p in providers" :key="p.key" class="providerItem">
            <i :class="p.icon" class="providerIcon"></i>
            <div class="providerInfo">
              <div class="providerName">{{ p.label }}</div>
              <div class="sub">
                <template v-if="linked(p.key)">
                  {{ linked(p.key).email || linked(p.key).name || $t('profile.providers.linked') }}
                  · {{ formatDate(linked(p.key).linked_at) }}
                </template>
                <template v-else>{{ $t('profile.providers.notLinked') }}</template>
              </div>
            </div>
            <Button v-if="linked(p.key)" :label="$t('profile.providers.unlink')" severity="danger" outlined size="small"
              :disabled="!canUnlink" :loading="busyProvider === p.key" @click="unlink(p)" />
            <Button v-else :label="$t('profile.providers.link')" size="small" :loading="busyProvider === p.key" @click="startLink(p)" />
          </li>
        </ul>
        <p v-if="!canUnlink && identities.length" class="hint warn">
          {{ $t('profile.providers.onlyLoginMethod') }}
        </p>
      </section>
    </template>
  </div>
</template>

<script>
import axios from 'axios'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import { useToast } from 'primevue/usetoast'
import { GetApi, GetToken } from '@/utils'

const PROVIDERS = [
  { key: 'google', label: 'Google', icon: 'pi pi-google' },
  { key: 'github', label: 'GitHub', icon: 'pi pi-github' },
]

const COUNTRY_CODES = [
  'CN', 'TW', 'HK', 'MO', 'JP', 'KR', 'US', 'CA', 'GB', 'DE', 'FR', 'AU',
  'SG', 'MY', 'TH', 'VN', 'ID', 'PH', 'IN', 'RU', 'BR',
]

const LANGUAGES = { 'zh-CN': '简体中文', 'zh-TW': '繁體中文', 'en-US': 'English', 'ja-JP': '日本語' }

const GENDERS = [
  { value: 'unknown', labelKey: 'profile.gender.unknown' },
  { value: 'male', labelKey: 'profile.gender.male' },
  { value: 'female', labelKey: 'profile.gender.female' },
  { value: 'other', labelKey: 'profile.gender.other' },
]

const VISIBILITIES = [
  { value: 'private', labelKey: 'profile.visibility.private' },
  { value: 'public', labelKey: 'profile.visibility.public' },
]

const pad = (n) => String(n).padStart(2, '0')
const toDateString = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export default {
  name: 'ProfilePage',
  components: { Button, DatePicker, InputText, Password, Select, Tag, Textarea },
  setup() {
    return { toast: useToast() }
  },
  data() {
    return {
      logined: !!GetToken(),
      saving: false,
      busyProvider: '',
      sendingVerify: false,
      changingPwd: false,
      uploading: false,
      showIp: false,
      pwd: { old: '', next: '', confirm: '' },
      profile: {},
      identities: [],
      hasPassword: false,
      today: new Date(),
      providers: PROVIDERS,
      form: {
        nickname: '',
        avatarUrl: '',
        bio: '',
        gender: 'unknown',
        birthday: null,
        country: null,
        language: 'zh-CN',
        emailVisibility: 'private',
        genderVisibility: 'private',
        birthdayVisibility: 'private',
        countryVisibility: 'private',
      },
    }
  },
  computed: {
    visibilityOptions() {
      return VISIBILITIES.map((o) => ({ value: o.value, label: this.$t(o.labelKey) }))
    },
    genderOptions() {
      return GENDERS.map((o) => ({ value: o.value, label: this.$t(o.labelKey) }))
    },
    countryOptions() {
      const options = COUNTRY_CODES.map((value) => ({ value, label: `${this.$t(`profile.countries.${value}`)} (${value})` }))
      const current = this.form.country
      if (current && !COUNTRY_CODES.includes(current)) options.push({ value: current, label: current })
      return options
    },
    languageOptions() {
      const options = Object.entries(LANGUAGES).map(([value, label]) => ({ value, label }))
      const current = this.form.language
      if (current && !LANGUAGES[current]) options.push({ value: current, label: current })
      return options
    },
    canUnlink() {
      return this.identities.length + (this.hasPassword ? 1 : 0) > 1
    },
  },
  async mounted() {
    window.addEventListener('moelink:auth-changed', this.onAuthChanged)
    if (!this.logined) return
    await this.consumeLinkCallback()
    await Promise.all([this.loadProfile(), this.loadIdentities()])
  },
  beforeUnmount() {
    window.removeEventListener('moelink:auth-changed', this.onAuthChanged)
  },
  methods: {
    // 在本页登出 / 登录时，同步页面状态；登出时清掉已加载的个人数据
    async onAuthChanged() {
      const nowLogined = !!GetToken()
      if (nowLogined === this.logined) return
      this.logined = nowLogined
      this.profile = {}
      this.identities = []
      this.hasPassword = false
      this.showIp = false
      this.pwd = { old: '', next: '', confirm: '' }
      if (nowLogined) {
        await Promise.all([this.loadProfile(), this.loadIdentities()])
      }
    },
    headers() {
      return { Authorization: `Bearer ${GetToken()}` }
    },
    notify(severity, summary, detail) {
      this.toast.add({ severity, summary, detail, life: 3500 })
    },
    errorText(err, fallback) {
      return err.response?.data?.error || fallback
    },
    formatDate(value) {
      if (!value) return ''
      const d = new Date(value)
      return Number.isNaN(d.getTime()) ? '' : toDateString(d)
    },
    formatDateTime(value) {
      if (!value) return ''
      const d = new Date(value)
      return Number.isNaN(d.getTime()) ? '' : `${toDateString(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    },
    linked(provider) {
      return this.identities.find((i) => i.provider === provider)
    },
    async loadProfile() {
      try {
        const res = await axios.get(GetApi('/user/profile'), { headers: this.headers() })
        const p = res.data.profile || {}
        this.profile = p
        this.form = {
          nickname: p.nickname || '',
          avatarUrl: p.avatar_url || '',
          bio: p.bio || '',
          gender: p.gender || 'unknown',
          birthday: p.birthday ? new Date(`${p.birthday.slice(0, 10)}T00:00:00`) : null,
          country: p.country || null,
          language: p.language || 'zh-CN',
          emailVisibility: p.email_visibility || 'private',
          genderVisibility: p.gender_visibility || 'private',
          birthdayVisibility: p.birthday_visibility || 'private',
          countryVisibility: p.country_visibility || 'private',
        }
      } catch (err) {
        if (err.response?.status === 401) this.logined = false
        else this.notify('error', this.$t('profile.toast.loadFailed'), this.errorText(err, this.$t('profile.toast.profileLoadFailed')))
      }
    },
    async uploadAvatar(event) {
      const file = event.target.files && event.target.files[0]
      event.target.value = ''
      if (!file) return
      if (file.size > 2 * 1024 * 1024) {
        this.notify('warn', this.$t('profile.toast.fileTooLarge'), this.$t('profile.toast.avatarTooLarge'))
        return
      }
      this.uploading = true
      try {
        const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
        const base = isLocal ? 'http://localhost:8000' : 'https://api.moelink.site'
        const data = new FormData()
        data.append('avatar', file)
        const res = await axios.post(`${base}/auth/avatar`, data, { headers: this.headers() })
        this.form.avatarUrl = res.data.avatar_url
        this.notify('success', this.$t('profile.toast.updated'), this.$t('profile.toast.avatarUpdated'))
        window.dispatchEvent(new Event('moelink:profile-updated'))
      } catch (err) {
        this.notify('error', this.$t('profile.toast.uploadFailed'), this.errorText(err, this.$t('profile.toast.avatarUploadFailed')))
      } finally {
        this.uploading = false
      }
    },
    async saveProfile() {
      this.saving = true
      try {
        const payload = {
          nickname: this.form.nickname,
          bio: this.form.bio,
          gender: this.form.gender,
          language: this.form.language,
          emailVisibility: this.form.emailVisibility,
          genderVisibility: this.form.genderVisibility,
          birthdayVisibility: this.form.birthdayVisibility,
          countryVisibility: this.form.countryVisibility,
        }
        if (this.form.country) payload.country = this.form.country
        if (this.form.birthday) payload.birthday = toDateString(this.form.birthday)
        await axios.post(GetApi('/user/profile'), payload, { headers: this.headers() })
        this.notify('success', this.$t('profile.toast.saved'), this.$t('profile.toast.profileSaved'))
        window.dispatchEvent(new Event('moelink:profile-updated'))
        await this.loadProfile()
      } catch (err) {
        this.notify('error', this.$t('profile.toast.saveFailed'), this.errorText(err, this.$t('profile.toast.profileSaveFailed')))
      } finally {
        this.saving = false
      }
    },
    async sendVerifyEmail() {
      this.sendingVerify = true
      try {
        await axios.post(GetApi('/user/verify-email'), {}, { headers: this.headers() })
        this.notify('success', this.$t('profile.toast.sent'), this.$t('profile.toast.verifySent'))
      } catch (err) {
        this.notify('error', this.$t('profile.toast.sendFailed'), this.errorText(err, this.$t('profile.toast.verifySendFailed')))
      } finally {
        this.sendingVerify = false
      }
    },
    async changePassword() {
      if (this.pwd.next !== this.pwd.confirm) {
        this.notify('warn', this.$t('profile.toast.mismatch'), this.$t('profile.toast.mismatchDetail'))
        return
      }
      this.changingPwd = true
      try {
        await axios.post(
          GetApi('/user/password'),
          { oldPassword: this.pwd.old, newPassword: this.pwd.next },
          { headers: this.headers() },
        )
        this.pwd = { old: '', next: '', confirm: '' }
        this.notify('success', this.$t('profile.toast.changed'), this.$t('profile.toast.passwordChanged'))
      } catch (err) {
        this.notify('error', this.$t('profile.toast.changeFailed'), this.errorText(err, this.$t('profile.toast.passwordChangeFailed')))
      } finally {
        this.changingPwd = false
      }
    },
    async setPassword() {
      if (this.pwd.next !== this.pwd.confirm) {
        this.notify('warn', this.$t('profile.toast.mismatch'), this.$t('profile.toast.mismatchDetail'))
        return
      }
      this.changingPwd = true
      try {
        await axios.post(GetApi('/user/set-password'), { newPassword: this.pwd.next }, { headers: this.headers() })
        this.pwd = { old: '', next: '', confirm: '' }
        this.notify('success', this.$t('profile.toast.setDone'), this.$t('profile.toast.passwordSet'))
        await this.loadIdentities()
      } catch (err) {
        this.notify('error', this.$t('profile.toast.setFailed'), this.errorText(err, this.$t('profile.toast.passwordSetFailed')))
      } finally {
        this.changingPwd = false
      }
    },
    async loadIdentities() {
      try {
        const res = await axios.get(GetApi('/user/identities'), { headers: this.headers() })
        this.identities = res.data.identities || []
        this.hasPassword = !!res.data.has_password
      } catch (err) {
        this.notify('error', this.$t('profile.toast.loadFailed'), this.errorText(err, this.$t('profile.toast.identitiesLoadFailed')))
      }
    },
    startLink(provider) {
      const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
      const base = isLocal ? 'http://localhost:8000' : 'https://api.moelink.site'
      const returnTo = window.location.origin + '/profile'
      this.busyProvider = provider.key
      window.location.assign(
        `${base}/auth/oauth/${provider.key}?mode=link&return_to=${encodeURIComponent(returnTo)}`,
      )
    },
    // 第三方授权完成后，后端把一次性的 link_token 放在 URL hash 中带回
    async consumeLinkCallback() {
      const params = new URLSearchParams(window.location.hash.slice(1))
      const linkToken = params.get('oauth_link_token')
      if (!linkToken) return
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search)
      try {
        await axios.post(GetApi('/user/identities/link'), { link_token: linkToken }, { headers: this.headers() })
        this.notify('success', this.$t('profile.toast.linkSuccess'), this.$t('profile.toast.linked', { provider: params.get('oauth_provider') || this.$t('profile.toast.thirdParty') }))
      } catch (err) {
        this.notify('error', this.$t('profile.toast.linkFailed'), this.errorText(err, this.$t('profile.toast.linkFailedRetry')))
      }
    },
    async unlink(provider) {
      if (!window.confirm(this.$t('profile.toast.confirmUnlink', { provider: provider.label }))) return
      this.busyProvider = provider.key
      try {
        await axios.delete(GetApi(`/user/identities/${provider.key}`), { headers: this.headers() })
        this.notify('success', this.$t('profile.toast.unlinked'), this.$t('profile.toast.unlinkedDetail', { provider: provider.label }))
        await this.loadIdentities()
      } catch (err) {
        this.notify('error', this.$t('profile.toast.unlinkFailed'), this.errorText(err, this.$t('profile.toast.unlinkFailed')))
      } finally {
        this.busyProvider = ''
      }
    },
  },
}
</script>

<style lang="scss" scoped>
.profilePage {
  max-width: 760px;
  margin: 0 auto;
  padding: 32px 20px 60px;
}

.pageTitle {
  margin: 0 0 16px;
  font-size: 26px;
  color: #2c3e77;
}

.loginPrompt {
  text-align: center;
  padding: 60px 0;
  color: #667;

  i {
    font-size: 40px;
    color: #7b8cc7;
  }
}

.card {
  background: #fff;
  border-radius: 14px;
  padding: 20px;
  margin-bottom: 16px;
  box-shadow: 0 2px 10px rgba(44, 62, 119, 0.08);
}

.cardTitle {
  margin: 0 0 6px;
  font-size: 18px;
  color: #2c3e77;
}

.hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: #889;

  &.warn {
    margin: 10px 0 0;
    color: #c0392b;
  }
}

.avatarRow {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.avatarBtn {
  position: relative;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: pointer;
  overflow: hidden;

  &:disabled {
    cursor: progress;
  }

  &:hover .avatarMask,
  &:focus-visible .avatarMask,
  &:disabled .avatarMask {
    opacity: 1;
  }
}

.avatarMask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(20, 30, 70, 0.5);
  color: #fff;
  font-size: 22px;
  opacity: 0;
  transition: opacity 0.15s;
}

.infoGrid {
  display: grid;
  grid-template-columns: max-content max-content;
  align-items: center;
  justify-content: start;
  gap: 6px 4px;
  margin-bottom: 20px;
}

.ipRow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.chipBtn {
  border: 0;
  font-family: inherit;
  cursor: pointer;

  &:hover {
    background: #dfe5f8;
  }
}

.chipLabel {
  font-size: 12px;
  color: #889;
  justify-self: end;
}

.chip {
  padding: 2px 10px;
  border-radius: 3px;
  background: #eef1fb;
  color: #4a5a99;
  font-size: 12px;
  line-height: 20px;
  word-break: break-all;
  justify-self: start;
}

.avatar {
  display: block;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  background: #eef1fb;

  &.placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 30px;
    color: #7b8cc7;
  }
}

.nick {
  font-size: 20px;
  font-weight: 600;
  color: #2c3e77;
}

.sub {
  font-size: 13px;
  color: #889;
  margin-top: 2px;
}

.formGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  color: #556;

  &.full {
    grid-column: 1 / -1;
  }
}

.actions.full {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
}

.withVisibility {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 130px;
  align-items: center;
  gap: 8px;

  &.withVerify {
    grid-template-columns: minmax(0, 1fr) 130px auto;
  }

  .verifyCell {
    white-space: nowrap;
  }
}

.inlineRow {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 36px;
}

.providerList {
  list-style: none;
  margin: 0;
  padding: 0;
}

.providerItem {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 0;
  border-top: 1px solid #eef0f7;

  &:first-child {
    border-top: 0;
  }
}

.providerIcon {
  font-size: 24px;
  color: #2c3e77;
}

.providerInfo {
  flex: 1;
  min-width: 0;
}

.providerName {
  font-weight: 600;
  color: #2c3e77;
}

@media (max-width: 640px) {
  .formGrid {
    grid-template-columns: 1fr;
  }
}
</style>
