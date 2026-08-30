<template>
  <view class="find-page">
    <view class="find-card">
      <text class="page-title">找回密码</text>
      <view class="find-form">
        <!-- 手机号 -->
        <view class="form-item" :class="{ 'form-item--focus': phoneFocused }">
          <input
            class="input-field"
            type="tel"
            maxlength="11"
            v-model="phone"
            placeholder="请输入注册手机号"
            placeholder-class="input-placeholder"
            @focus="phoneFocused = true"
            @blur="phoneFocused = false"
          />
        </view>
        <view v-if="errorPhone" class="error-tip">{{ errorPhone }}</view>

        <!-- 验证码：输入框 + 获取验证码 -->
        <view class="form-item form-item-code" :class="{ 'form-item--focus': codeFocused }">
          <input
            class="input-field input-code"
            type="number"
            maxlength="6"
            v-model="code"
            placeholder="请输入验证码"
            placeholder-class="input-placeholder"
            @focus="codeFocused = true"
            @blur="codeFocused = false"
          />
          <view
            class="btn-code"
            :class="{ 'btn-code--disabled': countdown > 0 || !canSend }"
            @click="sendCode"
          >
            <text class="btn-code-text">{{ countdown > 0 ? countdown + 's 后重发' : '获取验证码' }}</text>
          </view>
        </view>
        <view v-if="errorCode" class="error-tip">{{ errorCode }}</view>

        <!-- 下一步 -->
        <view
          class="btn-primary"
          :class="{ 'btn-primary--active': btnActive }"
          @touchstart="btnActive = true"
          @touchend="btnActive = false"
          @click="onNext"
        >
          <text class="btn-primary-text">下一步</text>
        </view>

        <view class="foot-link" @click="goLogin">
          <text class="foot-link-text">想起密码？</text>
          <text class="foot-link-accent">去登录</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { hasAccount, saveSmsCode, verifySmsCode } from '@/utils/authStore'

const phone = ref('')
const code = ref('')
const phoneFocused = ref(false)
const codeFocused = ref(false)
const errorPhone = ref('')
const errorCode = ref('')
const btnActive = ref(false)
const countdown = ref(0)
let countdownTimer = null

const PHONE_REG = /^1\d{10}$/

const canSend = computed(() => PHONE_REG.test(phone.value.trim()))

function sendCode() {
  if (countdown.value > 0) return
  const acc = phone.value.trim()
  if (!PHONE_REG.test(acc)) {
    errorPhone.value = '请输入11位手机号'
    return
  }
  if (!hasAccount(acc)) {
    errorPhone.value = '该账号未注册'
    return
  }
  errorPhone.value = ''
  errorCode.value = ''

  // 演示：生成 6 位验证码并保存，弹窗展示
  const vcode = String(Math.floor(100000 + Math.random() * 900000))
  saveSmsCode(acc, vcode)
  uni.showModal({
    title: '验证码已发送',
    content: '演示模式，您的验证码为：' + vcode + '，5分钟内有效。',
    showCancel: false
  })
  countdown.value = 60
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0 && countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }, 1000)
}

function onNext() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  const acc = phone.value.trim()
  const c = code.value.trim()

  if (!acc) {
    errorPhone.value = '请输入手机号'
    return
  }
  if (!PHONE_REG.test(acc)) {
    errorPhone.value = '请输入11位手机号'
    return
  }
  if (!hasAccount(acc)) {
    errorPhone.value = '该账号未注册'
    return
  }
  errorPhone.value = ''

  if (!c || c.length !== 6) {
    errorCode.value = '请输入6位验证码'
    return
  }
  if (!verifySmsCode(acc, c)) {
    errorCode.value = '验证码错误或已过期，请重新获取'
    return
  }
  errorCode.value = ''

  uni.navigateTo({ url: '/pages/reset-password/reset-password?account=' + encodeURIComponent(acc) })
}

function goLogin() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  uni.navigateBack({ fail: () => uni.reLaunch({ url: '/pages/login/login' }) })
}
</script>

<style lang="scss" scoped>
/* 老年适配：与登录页统一的背景、卡片、字号 */
.find-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 100rpx 0 80rpx;
  box-sizing: border-box;
  font-size: 44rpx;
  color: #1a1a1a;
}

.find-card {
  width: 85%;
  margin: 0 auto;
  background: #fff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.06);
  padding: 56rpx 40rpx 48rpx;
  box-sizing: border-box;
}

.page-title {
  display: block;
  font-size: 52rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 48rpx;
  text-align: center;
}

.find-form {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.form-item {
  width: 100%;
  height: 140rpx;
  border: 4rpx solid #e0e4ea;
  border-radius: 16rpx;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  padding: 0 24rpx;
  margin-top: 36rpx;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.form-item:first-of-type {
  margin-top: 0;
}
.form-item--focus {
  border-color: #1e6fff;
  box-shadow: 0 0 0 4rpx rgba(30, 111, 255, 0.15);
}

.form-item-code {
  padding-right: 16rpx;
}
.input-code {
  flex: 1;
  min-width: 0;
}
.btn-code {
  flex-shrink: 0;
  padding: 16rpx 24rpx;
  margin-left: 16rpx;
}
.btn-code-text {
  font-size: 40rpx;
  color: #1e6fff;
  font-weight: 600;
}
.btn-code--disabled .btn-code-text {
  color: #999;
}

.input-field {
  flex: 1;
  height: 100%;
  font-size: 44rpx;
  color: #1a1a1a;
  background: transparent;
}
.input-placeholder {
  color: #999;
  font-size: 44rpx;
}

.error-tip {
  width: 100%;
  margin-top: 12rpx;
  padding-left: 8rpx;
  font-size: 36rpx;
  color: #ff3333;
}

.btn-primary {
  width: 100%;
  height: 160rpx;
  margin-top: 48rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #1e6fff 0%, #2b7eff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.15s;
  box-shadow: 0 8rpx 24rpx rgba(30, 111, 255, 0.35);
}
.btn-primary--active {
  opacity: 0.9;
}
.btn-primary-text {
  font-size: 48rpx;
  font-weight: 700;
  color: #fff;
}

.foot-link {
  margin-top: 40rpx;
  padding: 24rpx 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
}
.foot-link-text {
  font-size: 48rpx;
  color: #666;
}
.foot-link-accent {
  font-size: 48rpx;
  font-weight: 600;
  color: #1e6fff;
}
</style>
