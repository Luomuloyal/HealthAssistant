<template>
  <view class="mine-page">
    <view class="mine-header">
      <view class="user-info" @click="goLogin">
        <view class="avatar">
          <text class="avatar-text">{{ userInfo.avatarText }}</text>
        </view>
        <view class="user-details">
          <text class="user-name">{{ userInfo.name }}</text>
          <text class="user-id">{{ userInfo.id }}</text>
        </view>
      </view>
    </view>
    
    <!-- 健康数据概览 -->
    <view class="health-overview">
      <view class="overview-item" @click="goHealthReport">
        <text class="overview-icon">📊</text>
        <text class="overview-text">健康报告</text>
        <text class="overview-value">{{ healthData.reportCount }}份</text>
      </view>
      <view class="overview-item" @click="goMedicationHistory">
        <text class="overview-icon">💊</text>
        <text class="overview-text">用药记录</text>
        <text class="overview-value">{{ healthData.medicationCount }}次</text>
      </view>
      <view class="overview-item" @click="goReminderList">
        <text class="overview-icon">⏰</text>
        <text class="overview-text">用药提醒</text>
        <text class="overview-value">{{ healthData.reminderCount }}个</text>
      </view>
    </view>
    
    <!-- 功能菜单 -->
    <view class="mine-menu">
      <view class="menu-section">
        <view class="menu-item" @click="goMyDrugs">
          <text class="menu-icon">💊</text>
          <text class="menu-text">我的药物</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goReminderSettings">
          <text class="menu-icon">⏰</text>
          <text class="menu-text">用药提醒</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goMedicationHistory">
          <text class="menu-icon">📋</text>
          <text class="menu-text">用药记录</text>
          <text class="menu-arrow">→</text>
        </view>
      </view>
      
      <view class="menu-section">
        <view class="menu-item" @click="goHealthProfile">
          <text class="menu-icon">👤</text>
          <text class="menu-text">个人信息</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goHealthReport">
          <text class="menu-icon">📊</text>
          <text class="menu-text">健康报告</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goSafetyAssist">
          <text class="menu-icon">🛡️</text>
          <text class="menu-text">安全辅助</text>
          <text class="menu-arrow">→</text>
        </view>
      </view>
      
      <view class="menu-section">
        <view class="menu-item" @click="goSettings">
          <text class="menu-icon">⚙️</text>
          <text class="menu-text">设置</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goAbout">
          <text class="menu-icon">ℹ️</text>
          <text class="menu-text">关于我们</text>
          <text class="menu-arrow">→</text>
        </view>
        <view class="menu-item" @click="goFeedback">
          <text class="menu-icon">💬</text>
          <text class="menu-text">意见反馈</text>
          <text class="menu-arrow">→</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'

// 用户信息
const userInfo = ref({
  name: '未登录',
  id: '点击登录账号',
  avatarText: '用户'
})

// 健康数据
const healthData = ref({
  reportCount: 0,
  medicationCount: 0,
  reminderCount: 0
})

onMounted(() => {
  // 加载用户信息
  loadUserInfo()
  // 加载健康数据
  loadHealthData()
})

// 加载用户信息
function loadUserInfo() {
  const user = uni.getStorageSync('userInfo')
  if (user) {
    userInfo.value = {
      name: user.name || '用户',
      id: `ID: ${user.id || '10000'}`,
      avatarText: user.name ? user.name.charAt(0) : '用'
    }
  } else {
    // 未登录状态
    userInfo.value = {
      name: '未登录',
      id: '点击登录账号',
      avatarText: '用户'
    }
  }
}

// 加载健康数据
function loadHealthData() {
  const recentDrugs = uni.getStorageSync('recentDrugs') || []
  const reminders = uni.getStorageSync('reminders') || []
  
  healthData.value = {
    reportCount: Math.floor(Math.random() * 5) + 1, // 模拟数据
    medicationCount: recentDrugs.length,
    reminderCount: reminders.length
  }
}

// 跳转登录页面
function goLogin() {
  uni.navigateTo({ url: '/pages/login/login' })
}

// 检查登录状态
function checkLogin() {
  const user = uni.getStorageSync('userInfo')
  if (!user) {
    uni.showModal({
      title: '提示',
      content: '请先登录账号',
      confirmText: '去登录',
      cancelText: '取消',
      success: function(res) {
        if (res.confirm) {
          uni.navigateTo({ url: '/pages/login/login' })
        }
      }
    })
    return false
  }
  return true
}

// 跳转我的药物页面
function goMyDrugs() {
  if (!checkLogin()) return
  uni.navigateTo({ url: '/pages/drug-search/drug-search?type=my-drugs' })
}

// 跳转用药提醒设置页面
function goReminderSettings() {
  if (!checkLogin()) return
  uni.navigateTo({ url: '/pages/reminder/reminder' })
}

// 跳转用药记录页面
function goMedicationHistory() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 跳转提醒列表页面
function goReminderList() {
  if (!checkLogin()) return
  uni.navigateTo({ url: '/pages/reminder/reminder' })
}

// 跳转个人信息页面
function goHealthProfile() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 跳转健康报告页面
function goHealthReport() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 跳转安全辅助页面
function goSafetyAssist() {
  if (!checkLogin()) return
  uni.navigateTo({ url: '/pages/safety-assist/safety-assist' })
}

// 跳转设置页面
function goSettings() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 跳转关于我们页面
function goAbout() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}

// 跳转意见反馈页面
function goFeedback() {
  if (!checkLogin()) return
  uni.showToast({ title: '功能开发中', icon: 'none' })
}
</script>

<style lang="scss" scoped>
.mine-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
  font-size: 44rpx;
  color: #1a1a1a;
  padding-bottom: 0;
}

.mine-header {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  padding: 80rpx 40rpx 60rpx;
  color: #fff;
  box-shadow: 0 8rpx 32rpx rgba(30, 111, 255, 0.3);
}

.user-info {
  display: flex;
  align-items: center;
}

.avatar {
  width: 160rpx;
  height: 160rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10rpx);
  -webkit-backdrop-filter: blur(10rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 32rpx;
  box-shadow: 8rpx 8rpx 16rpx rgba(0, 0, 0, 0.2), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.3);
  border: 2rpx solid rgba(255, 255, 255, 0.3);
}

.avatar-text {
  font-size: 56rpx;
  font-weight: 700;
}

.user-details {
  flex: 1;
}

.user-name {
  display: block;
  font-size: 48rpx;
  font-weight: 600;
  margin-bottom: 12rpx;
}

.user-id {
  display: block;
  font-size: 36rpx;
  opacity: 0.9;
}

/* 健康数据概览 */
.health-overview {
  display: flex;
  justify-content: space-around;
  padding: 32rpx 24rpx;
  margin-top: 32rpx;
}

.overview-item {
  flex: 1;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 28rpx;
  padding: 32rpx 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  cursor: pointer;
  transition: all 0.3s ease;
  margin: 0 12rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.overview-item:active {
  box-shadow: inset 6rpx 6rpx 12rpx #d1d1d1, inset -6rpx -6rpx 12rpx #ffffff;
  transform: scale(0.98);
}

.overview-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.overview-text {
  font-size: 32rpx;
  color: #666;
  margin-bottom: 8rpx;
  text-align: center;
}

.overview-value {
  font-size: 36rpx;
  font-weight: 600;
  color: #1e6fff;
  text-align: center;
}

/* 功能菜单 */
.mine-menu {
  margin: 32rpx 24rpx 0;
  overflow: hidden;
}

.menu-section {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 32rpx;
  overflow: hidden;
  margin-bottom: 24rpx;
  box-shadow: 16rpx 16rpx 32rpx rgba(0, 0, 0, 0.08), -8rpx -8rpx 20rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 36rpx 32rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: all 0.3s ease;
  &:last-child {
    border-bottom: none;
  }
}

.menu-item:active {
  background: rgba(30, 111, 255, 0.05);
}


.menu-icon {
  font-size: 48rpx;
  margin-right: 32rpx;
  width: 56rpx;
  text-align: center;
}

.menu-text {
  flex: 1;
  font-size: 44rpx;
  color: #1a1a1a;
}

.menu-arrow {
  font-size: 36rpx;
  color: #666;
  display: block;
}
</style>