<template>
  <view class="login-page">
    <view class="login-card">
      <text class="page-title">登录</text>
      <view class="login-form">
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
        <view class="forgot-row" @click="goFindPassword">
          <text class="forgot-link">忘记密码？</text>
        </view>

        <!-- 登录按钮 -->
        <view
          class="btn-primary"
          :class="{ 'btn-primary--active': btnActive }"
          @touchstart="onBtnTouchStart"
          @touchend="onBtnTouchEnd"
          @click="onLogin"
        >
          <text class="btn-primary-text">登录</text>
        </view>

        <!-- 手动跳转：去注册 -->
        <view class="foot-link" @click="goRegister">
          <text class="foot-link-text">没有账号？</text>
          <text class="foot-link-accent">去注册</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { hasAccount, checkLogin } from '@/utils/authStore'

const account = ref('')
const password = ref('')
const showPwd = ref(false)
const errorAccount = ref('')
const errorPwd = ref('')
const accountFocused = ref(false)
const pwdFocused = ref(false)
const btnActive = ref(false)

const PHONE_REG = /^1\d{10}$/
const PWD_MIN = 6
const PWD_MAX = 12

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
function onBtnTouchStart() {
  btnActive.value = true
}
function onBtnTouchEnd() {
  btnActive.value = false
}

function goRegister() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  uni.navigateTo({ url: '/pages/register/register' })
}

function goFindPassword() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  uni.navigateTo({ url: '/pages/find-password/find-password' })
}

function validate() {
  let ok = true
  const acc = account.value.trim()
  const pwd = password.value

  if (!acc) {
    errorAccount.value = '请输入手机号'
    ok = false
  } else if (!PHONE_REG.test(acc)) {
    errorAccount.value = '请输入11位手机号'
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
  return ok
}

function onLogin() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  if (!validate()) return

  const acc = account.value.trim()
  const pwd = password.value

  if (!hasAccount(acc)) {
    uni.showModal({
      title: '该账号未注册',
      content: '是否前往注册？',
      confirmText: '去注册',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          uni.navigateTo({ url: '/pages/register/register?account=' + encodeURIComponent(acc) })
        }
      }
    })
    return
  }

  if (!checkLogin(acc, pwd)) {
    errorPwd.value = '密码错误'
    return
  }

  // 保存用户信息到本地存储
  const userInfo = {
    name: acc,
    id: acc,
    account: acc,
    password: pwd
  }
  uni.setStorageSync('userInfo', userInfo)

  uni.showToast({ title: '登录成功', icon: 'success' })
  console.log('登录 - 账号:', acc, '密码:', pwd)
  // 跳转到首页
  uni.switchTab({ url: '/pages/index/index' })
}
</script>

<style lang="scss" scoped>
/* 老年适配：统一浅色背景、大字号、高对比 */
.login-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 100rpx 0 80rpx;
  box-sizing: border-box;
  font-size: 44rpx;
  color: #1a1a1a;
}

.login-card {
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

.login-form {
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
  margin-top: 16rpx;
  padding-left: 8rpx;
  font-size: 36rpx;
  color: #ff3333;
}

.forgot-row {
  width: 100%;
  margin-top: 24rpx;
  padding: 20rpx 0;
  text-align: right;
}
.forgot-link {
  font-size: 48rpx;
  color: #1e6fff;
  font-weight: 600;
}

.btn-primary {
  width: 100%;
  height: 160rpx;
  margin-top: 56rpx;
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
