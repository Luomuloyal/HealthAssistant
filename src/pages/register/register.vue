<template>
  <view class="register-page">
    <view class="register-card">
      <text class="page-title">注册</text>
      <view class="register-form">
        <!-- 账号 -->
        <view class="form-item" :class="{ 'form-item--focus': accountFocused }">
          <input
            class="input-field"
            type="tel"
            maxlength="11"
            v-model="account"
            placeholder="请输入手机号"
            placeholder-class="input-placeholder"
            @focus="onAccountFocus"
            @blur="onAccountBlur"
          />
        </view>
        <view v-if="errorAccount" class="error-tip">{{ errorAccount }}</view>

        <!-- 密码 + 显示/隐藏 -->
        <view class="form-item form-item-pwd" :class="{ 'form-item--focus': pwdFocused }">
          <input
            class="input-field"
            :type="showPwd ? 'text' : 'password'"
            maxlength="12"
            v-model="password"
            placeholder="请输入6-12位密码"
            placeholder-class="input-placeholder"
            @focus="onPwdFocus"
            @blur="onPwdBlur"
          />
          <view class="pwd-toggle" @click="togglePwd">
            <up-icon
              :name="showPwd ? 'eye-fill' : 'eye-off'"
              :color="showPwd ? '#1e6fff' : '#999'"
              size="36"
            />
          </view>
        </view>
        <view v-if="errorPwd" class="error-tip">{{ errorPwd }}</view>

        <!-- 确认密码 + 显示/隐藏 -->
        <view class="form-item form-item-pwd" :class="{ 'form-item--focus': confirmFocused }">
          <input
            class="input-field"
            :type="showConfirm ? 'text' : 'password'"
            maxlength="12"
            v-model="confirmPwd"
            placeholder="请再次输入密码"
            placeholder-class="input-placeholder"
            @focus="onConfirmFocus"
            @blur="onConfirmBlur"
          />
          <view class="pwd-toggle" @click="showConfirm = !showConfirm">
            <up-icon
              :name="showConfirm ? 'eye-fill' : 'eye-off'"
              :color="showConfirm ? '#1e6fff' : '#999'"
              size="36"
            />
          </view>
        </view>
        <view v-if="errorConfirm" class="error-tip">{{ errorConfirm }}</view>

        <!-- 注册按钮 -->
        <view
          class="btn-primary"
          :class="{ 'btn-primary--active': btnActive }"
          @touchstart="onBtnTouchStart"
          @touchend="onBtnTouchEnd"
          @click="onRegister"
        >
          <text class="btn-primary-text">注册</text>
        </view>

        <!-- 跳转登录 -->
        <view class="foot-link" @click="goLogin">
          <text class="foot-link-text">已有账号？</text>
          <text class="foot-link-accent">去登录</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { saveRegisteredUser, hasAccount } from '@/utils/authStore'

const account = ref('')
const password = ref('')
const confirmPwd = ref('')
const showPwd = ref(false)
const showConfirm = ref(false)
const errorAccount = ref('')
const errorPwd = ref('')
const errorConfirm = ref('')
const accountFocused = ref(false)
const pwdFocused = ref(false)
const confirmFocused = ref(false)
const btnActive = ref(false)

const PHONE_REG = /^1\d{10}$/
const PWD_MIN = 6
const PWD_MAX = 12

onLoad((query) => {
  if (query && query.account) {
    account.value = decodeURIComponent(query.account)
  }
})

function togglePwd() {
  showPwd.value = !showPwd.value
}
function onAccountFocus() {
  accountFocused.value = true
  errorAccount.value = ''
}
function onAccountBlur() {
  accountFocused.value = false
}
function onPwdFocus() {
  pwdFocused.value = true
  errorPwd.value = ''
}
function onPwdBlur() {
  pwdFocused.value = false
}
function onConfirmFocus() {
  confirmFocused.value = true
  errorConfirm.value = ''
}
function onConfirmBlur() {
  confirmFocused.value = false
}
function onBtnTouchStart() {
  btnActive.value = true
}
function onBtnTouchEnd() {
  btnActive.value = false
}

function goLogin() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  uni.navigateTo({ url: '/pages/login/login' })
}

function validate() {
  let ok = true
  const acc = account.value.trim()
  const pwd = password.value
  const cfm = confirmPwd.value

  if (!acc) {
    errorAccount.value = '请输入手机号'
    ok = false
  } else if (!PHONE_REG.test(acc)) {
    errorAccount.value = '请输入11位手机号'
    ok = false
  } else if (hasAccount(acc)) {
    errorAccount.value = '该账号已注册，请直接登录'
    ok = false
  } else {
    errorAccount.value = ''
  }

  if (pwd.length < PWD_MIN || pwd.length > PWD_MAX) {
    errorPwd.value = '请输入6-12位密码'
    ok = false
  } else {
    errorPwd.value = ''
  }

  if (pwd !== cfm) {
    errorConfirm.value = '两次密码不一致'
    ok = false
  } else if (pwd.length > 0 && (cfm.length < PWD_MIN || cfm.length > PWD_MAX)) {
    errorConfirm.value = '请输入6-12位密码'
    ok = false
  } else {
    errorConfirm.value = ''
  }
  return ok
}

function onRegister() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  if (!validate()) return

  const acc = account.value.trim()
  const pwd = password.value

  if (!saveRegisteredUser(acc, pwd)) {
    errorAccount.value = '该账号已注册，请直接登录'
    return
  }

  uni.showToast({ title: '注册成功', icon: 'success' })
  setTimeout(() => {
    uni.navigateTo({ url: '/pages/login/login' })
  }, 800)
}
</script>

<style lang="scss" scoped>
/* 老年适配：与登录页统一的背景、卡片、字号 */
.register-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 100rpx 0 80rpx;
  box-sizing: border-box;
  font-size: 44rpx;
  color: #1a1a1a;
}

.register-card {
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

.register-form {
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

.form-item-pwd {
  padding-right: 16rpx;
}
.pwd-toggle {
  flex-shrink: 0;
  padding: 20rpx 24rpx;
  margin-left: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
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
