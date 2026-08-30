<template>
  <view class="reset-page">
    <view class="reset-card">
      <text class="page-title">重设密码</text>
      <view class="reset-form">
        <!-- 新密码 + 显示/隐藏 -->
        <view class="form-item form-item-pwd" :class="{ 'form-item--focus': pwdFocused }">
          <input
            class="input-field"
            :type="showPwd ? 'text' : 'password'"
            maxlength="12"
            v-model="password"
            placeholder="请输入新密码（6-12位）"
            placeholder-class="input-placeholder"
            @focus="pwdFocused = true"
            @blur="pwdFocused = false"
          />
          <view class="pwd-toggle" @click="showPwd = !showPwd">
            <up-icon
              :name="showPwd ? 'eye-fill' : 'eye-off'"
              :color="showPwd ? '#1e6fff' : '#999'"
              size="36"
            />
          </view>
        </view>
        <view v-if="errorPwd" class="error-tip">{{ errorPwd }}</view>

        <!-- 确认新密码 + 显示/隐藏 -->
        <view class="form-item form-item-pwd" :class="{ 'form-item--focus': confirmFocused }">
          <input
            class="input-field"
            :type="showConfirm ? 'text' : 'password'"
            maxlength="12"
            v-model="confirmPwd"
            placeholder="请再次输入新密码"
            placeholder-class="input-placeholder"
            @focus="confirmFocused = true"
            @blur="confirmFocused = false"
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

        <!-- 完成 -->
        <view
          class="btn-primary"
          :class="{ 'btn-primary--active': btnActive }"
          @touchstart="btnActive = true"
          @touchend="btnActive = false"
          @click="onSubmit"
        >
          <text class="btn-primary-text">完成</text>
        </view>

        <view class="foot-link" @click="goLogin">
          <text class="foot-link-accent">去登录</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { hasAccount, updatePassword } from '@/utils/authStore'

const account = ref('')
const password = ref('')
const confirmPwd = ref('')
const showPwd = ref(false)
const showConfirm = ref(false)
const pwdFocused = ref(false)
const confirmFocused = ref(false)
const errorPwd = ref('')
const errorConfirm = ref('')
const btnActive = ref(false)

const PWD_MIN = 6
const PWD_MAX = 12

onLoad((query) => {
  if (query && query.account) {
    account.value = decodeURIComponent(query.account)
  }
})

function onSubmit() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  const acc = account.value
  const pwd = password.value
  const cfm = confirmPwd.value

  if (!acc) {
    uni.showToast({ title: '参数异常', icon: 'none' })
    return
  }
  if (!hasAccount(acc)) {
    uni.showToast({ title: '账号未注册', icon: 'none' })
    return
  }

  if (pwd.length < PWD_MIN || pwd.length > PWD_MAX) {
    errorPwd.value = '请输入6-12位密码'
    return
  }
  errorPwd.value = ''

  if (pwd !== cfm) {
    errorConfirm.value = '两次密码不一致'
    return
  }
  errorConfirm.value = ''

  if (!updatePassword(acc, pwd)) {
    uni.showToast({ title: '修改失败', icon: 'none' })
    return
  }

  uni.showToast({ title: '密码已重置', icon: 'success' })
  setTimeout(() => {
    uni.navigateTo({ url: '/pages/login/login' })
  }, 800)
}

function goLogin() {
  uni.vibrateShort && uni.vibrateShort({ type: 'light' })
  uni.navigateTo({ url: '/pages/login/login' })
}
</script>

<style lang="scss" scoped>
/* 老年适配：与登录页统一的背景、卡片、字号 */
.reset-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 100rpx 0 80rpx;
  box-sizing: border-box;
  font-size: 44rpx;
  color: #1a1a1a;
}

.reset-card {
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

.reset-form {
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
}
.foot-link-accent {
  font-size: 48rpx;
  font-weight: 600;
  color: #1e6fff;
}
</style>
