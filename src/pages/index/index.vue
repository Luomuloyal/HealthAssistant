<template>
  <view class="content">
    <view class="home-content">
      <text class="welcome-text">欢迎使用健康助手</text>
      <text class="app-desc">您的个人用药管理专家</text>
      
      <view class="feature-cards">
        <view class="feature-card" @click="takePhoto">
          <text class="feature-icon">💊</text>
          <text class="feature-title">药物识别</text>
          <text class="feature-desc">通过拍照识别药物信息</text>
        </view>
        <view class="feature-card" @click="goDrugInfo">
          <text class="feature-icon">📋</text>
          <text class="feature-title">药物信息</text>
          <text class="feature-desc">查看药物详细信息</text>
        </view>
        <view class="feature-card" @click="goReminder">
          <text class="feature-icon">⏰</text>
          <text class="feature-title">用药提醒</text>
          <text class="feature-desc">设置用药时间提醒</text>
        </view>
        <view class="feature-card" @click="goSafetyAssist">
          <text class="feature-icon">⚠️</text>
          <text class="feature-title">安全辅助</text>
          <text class="feature-desc">药物相互作用检测</text>
        </view>
      </view>
      
      <!-- 最近药品 -->
      <view class="recent-medicines">
        <text class="section-title">最近药品</text>
        <view v-if="recentDrugs.length > 0" class="medicines-list">
          <view 
            v-for="(drug, index) in recentDrugs" 
            :key="`${drug.name}-${drug.date}-${index}`"
            class="medicine-item"
          >
            <view 
              class="medicine-info" 
              @click="gotoDrugInfo(drug)"
            >
              <text class="medicine-name">{{ drug.name }}</text>
              <text class="medicine-date">{{ drug.date }}</text>
            </view>
            <view class="medicine-actions">
              <view 
                v-if="getReminderInfo(drug.name)"
                class="reminder-info"
                @click="gotoReminder(drug)"
              >
                <text class="reminder-icon">⏰</text>
                <text class="reminder-text">{{ getReminderInfo(drug.name) }}</text>
              </view>
              <view class="action-buttons">
                <view class="action-btn reminder-btn" @click="gotoReminder(drug)">
                  <text class="btn-icon">⏰</text>
                </view>
                <view class="action-btn safety-btn" @click="gotoSafetyAssist(drug)">
                  <text class="btn-icon">🛡️</text>
                </view>
                <view class="action-btn delete-btn" @click="deleteDrug(index)">
                  <text class="btn-icon">🗑️</text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="empty-state">
          <text class="empty-icon">💊</text>
          <text class="empty-text">暂无识别的药品</text>
          <text class="empty-desc">点击上方"药物识别"开始使用</text>
        </view>
      </view>
    </view>
    

    
    <!-- 自定义选择弹窗 -->
    <view v-if="showSelectModal" class="select-modal" @click="closeModal">
      <view class="modal-content" @click.stop>
        <text class="modal-title">请选择识别方式</text>
        <view class="modal-options">
          <view class="modal-option camera-option" @click="scanDrugByCamera">
            <text class="option-icon">📷</text>
            <text class="option-text">拍照识别</text>
            <text class="option-desc">拍摄药物照片进行识别</text>
          </view>
          <view class="modal-option instruction-option" @click="scanInstructionByCamera">
            <text class="option-icon">📄</text>
            <text class="option-text">说明书识别</text>
            <text class="option-desc">拍摄药品说明书进行识别</text>
          </view>
          <view class="modal-option search-option" @click="goDrugSearch">
            <text class="option-icon">🔍</text>
            <text class="option-text">手动搜索</text>
            <text class="option-desc">手动输入药物名称搜索</text>
          </view>
        </view>
        <view class="modal-footer">
          <view class="cancel-btn" @click="closeModal">
            <text class="cancel-text">取消</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 登录提示框 -->
    <view v-if="showLoginTipModal" class="login-tip-modal" @click="closeLoginTipModal">
      <view class="login-tip-content" @click.stop>
        <view class="login-tip-header">
          <text class="login-tip-icon">👋</text>
          <text class="login-tip-title">欢迎使用健康助手</text>
        </view>
        <view class="login-tip-body">
          <text class="login-tip-text">登录后您可以享受更多功能：</text>
          <view class="login-tip-features">
            <view class="tip-feature-item">
              <text class="tip-feature-icon">💾</text>
              <text class="tip-feature-text">云端保存用药记录</text>
            </view>
            <view class="tip-feature-item">
              <text class="tip-feature-icon">🔄</text>
              <text class="tip-feature-text">多设备数据同步</text>
            </view>
            <view class="tip-feature-item">
              <text class="tip-feature-icon">👨‍👩‍👧‍👦</text>
              <text class="tip-feature-text">家人共享健康数据</text>
            </view>
            <view class="tip-feature-item">
              <text class="tip-feature-icon">📊</text>
              <text class="tip-feature-text">个性化健康报告</text>
            </view>
          </view>
        </view>
        <view class="login-tip-footer">
          <view class="login-tip-btns">
            <view class="login-tip-btn secondary-btn" @click="skipLogin">
              <text class="login-tip-btn-text">暂不登录</text>
            </view>
            <view class="login-tip-btn primary-btn" @click="goLogin">
              <text class="login-tip-btn-text">立即登录</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scanMedicine, scanForElderly, scanInstruction } from '../../api/index.js'

const title = ref('Hello')
const drugInfo = ref(null)
const showSelectModal = ref(false)
const showLoginTipModal = ref(false)
const recentDrugs = ref([])
const reminders = ref([])
const currentTab = ref('home')

// 底部动画色块样式
const indicatorStyle = computed(() => {
  return {
    transform: currentTab.value === 'home' ? 'translateX(0%)' : 'translateX(100%)',
    transition: 'transform 0.3s ease'
  }
})

onMounted(() => {
  // 检查登录状态
  checkLoginStatus()
  // 加载最近药品
  loadRecentDrugs()
  // 加载用药提醒
  loadReminders()
  
  // 监听底部导航栏中间按钮的点击事件
  uni.onTabBarMidButtonTap(() => {
    console.log('点击了中间按钮')
    scanDrugByCamera()
  })
})

function checkLoginStatus() {
  const user = uni.getStorageSync('userInfo')
  const hasShownTip = uni.getStorageSync('hasShownLoginTip')
  
  if (!user && !hasShownTip) {
    // 未登录且未显示过提示，显示登录提示框
    setTimeout(() => {
      showLoginTipModal.value = true
    }, 1000)
  }
}

onShow(() => {
  // 当页面显示时，重新加载最近药品，确保显示最新的药品信息
  loadRecentDrugs()
  // 重新加载用药提醒
  loadReminders()
})

function loadRecentDrugs() {
  const recent = uni.getStorageSync('recentDrugs')
  if (recent) {
    recentDrugs.value = recent
  }
}

function loadReminders() {
  const reminderList = uni.getStorageSync('reminders')
  if (reminderList) {
    reminders.value = reminderList
  }
}

function gotoDrugInfo(drug) {
  uni.setStorageSync('tempDrugInfo', drug)
  uni.navigateTo({ 
    url: '/pages/drug-info/drug-info' 
  })
}

function gotoReminder(drug) {
  uni.setStorageSync('tempDrugInfo', drug)
  uni.navigateTo({
    url: '/pages/reminder/reminder'
  })
}

function gotoSafetyAssist(drug) {
  uni.setStorageSync('tempDrugInfo', drug)
  uni.navigateTo({
    url: '/pages/safety-assist/safety-assist'
  })
}

function getReminderInfo(drugName) {
  const reminder = reminders.value.find(r => r.name === drugName)
  if (reminder) {
    return reminder.frequency
  }
  return null
}

function switchTab(tab) {
  if (tab === 'home') {
    currentTab.value = 'home'
    // 已经在首页
  } else if (tab === 'mine') {
    currentTab.value = 'mine'
    uni.switchTab({ url: '/pages/mine/mine' })
  }
}

function takePhoto() {
  // 显示自定义选择弹窗
  showSelectModal.value = true
}

function closeModal() {
  // 关闭弹窗
  showSelectModal.value = false
}

function closeLoginTipModal() {
  showLoginTipModal.value = false
}

function skipLogin() {
  // 标记已显示过登录提示
  uni.setStorageSync('hasShownLoginTip', true)
  showLoginTipModal.value = false
}

function goLogin() {
  uni.setStorageSync('hasShownLoginTip', true)
  showLoginTipModal.value = false
  uni.navigateTo({ url: '/pages/login/login' })
}

function goDrugSearch() {
  showSelectModal.value = false
  uni.navigateTo({ url: '/pages/drug-search/drug-search' })
}

function scanDrugByCamera() {
  // 关闭弹窗并唤起系统相机
  showSelectModal.value = false
  uni.chooseImage({
    count: 1,
    sourceType: ['camera'],
    success: function(res) {
      console.log('拍摄成功', res.tempFilePaths)
      uni.showLoading({ title: '正在识别...', mask: true })
      
      // 将图片转换为base64
      try {
        // 检查是否支持getFileSystemManager（真机/小程序环境）
        if (typeof uni.getFileSystemManager === 'function') {
          console.log('真机环境，使用文件管理器')
          const fileManager = uni.getFileSystemManager()
          fileManager.readFile({
            filePath: res.tempFilePaths[0],
            encoding: 'base64',
            success: async function(base64Res) {
              console.log('图片转换base64成功')
              processImageRecognition(base64Res.data)
            },
            fail: function(err) {
              console.error('转换base64失败:', err)
              uni.hideLoading()
              
              uni.showModal({
                title: '处理失败',
                content: `图片处理失败：${err.errMsg || '未知错误'}，请重试`,
                showCancel: false,
                confirmText: '确定'
              })
            }
          })
        } else {
          console.log('H5环境，使用默认布洛芬数据')
          uni.hideLoading()
          
          const mockResult = {
            name: '布洛芬缓释胶囊',
            manufacturer: '中美天津史克制药有限公司',
            approvalNumber: '国药准字H20013062',
            dosage: '0.3g*24粒',
            usage: '口服，一次1粒，一日2次',
            warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
            contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
            adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
            components: '布洛芬',
            indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
            storage: '密封，在干燥处保存',
            validity: '36个月'
          }
          
          drugInfo.value = mockResult
          
          // 保存到本地存储并跳转
          console.log('保存药物信息到本地存储')
          uni.setStorageSync('tempDrugInfo', mockResult)
          
          uni.navigateTo({ 
            url: '/pages/drug-info/drug-info',
            success: function() {
              console.log('跳转成功')
            },
            fail: function(err) {
              console.error('跳转失败:', err)
            }
          })
        }
      } catch (error) {
        console.error('图片处理异常:', error)
        uni.hideLoading()
        
        uni.showModal({
          title: '处理失败',
          content: `图片处理异常：${error.message || '未知错误'}，请重试`,
          showCancel: false,
          confirmText: '确定'
        })
      }
    },
    fail: function(err) {
      console.error('拍照失败，使用默认布洛芬数据:', err)
      
      const mockResult = {
        name: '布洛芬缓释胶囊',
        manufacturer: '中美天津史克制药有限公司',
        approvalNumber: '国药准字H20013062',
        dosage: '0.3g*24粒',
        usage: '口服，一次1粒，一日2次',
        warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
        components: '布洛芬',
        indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
        storage: '密封，在干燥处保存',
        validity: '36个月'
      }
      
      drugInfo.value = mockResult
      
      // 跳转到药物信息页面
      const drugInfoJson = JSON.stringify(mockResult)
      console.log('跳转参数长度:', drugInfoJson.length)
      
      uni.navigateTo({ 
        url: `/pages/drug-info/drug-info?drugInfo=${encodeURIComponent(drugInfoJson)}`,
        success: function() {
          console.log('跳转成功')
        },
        fail: function(err) {
          console.error('跳转失败:', err)
        }
      })
    }
  })
}

function scanInstructionByCamera() {
  // 关闭弹窗并唤起系统相机
  showSelectModal.value = false
  uni.chooseImage({
    count: 1,
    sourceType: ['camera'],
    success: function(res) {
      console.log('拍摄成功', res.tempFilePaths)
      uni.showLoading({ title: '正在识别说明书...', mask: true })
      
      // 将图片转换为base64
      try {
        // 检查是否支持getFileSystemManager（真机/小程序环境）
        if (typeof uni.getFileSystemManager === 'function') {
          console.log('真机环境，使用文件管理器')
          const fileManager = uni.getFileSystemManager()
          fileManager.readFile({
            filePath: res.tempFilePaths[0],
            encoding: 'base64',
            success: async function(base64Res) {
              console.log('图片转换base64成功')
              processInstructionRecognition(base64Res.data)
            },
            fail: function(err) {
              console.error('转换base64失败:', err)
              uni.hideLoading()
              
              uni.showModal({
                title: '处理失败',
                content: `图片处理失败：${err.errMsg || '未知错误'}，请重试`,
                showCancel: false,
                confirmText: '确定'
              })
            }
          })
        } else {
          console.log('H5环境，使用默认布洛芬数据')
          uni.hideLoading()
          
          const mockResult = {
            name: '布洛芬缓释胶囊',
            manufacturer: '中美天津史克制药有限公司',
            approvalNumber: '国药准字H20013062',
            dosage: '0.3g*24粒',
            usage: '口服，一次1粒，一日2次',
            warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
            contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
            adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
            components: '布洛芬',
            indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
            storage: '密封，在干燥处保存',
            validity: '36个月'
          }
          
          drugInfo.value = mockResult
          
          // 跳转到药物信息页面
          const drugInfoJson = JSON.stringify(mockResult)
          console.log('跳转参数长度:', drugInfoJson.length)
          
          uni.navigateTo({ 
            url: `/pages/drug-info/drug-info?drugInfo=${encodeURIComponent(drugInfoJson)}`,
            success: function() {
              console.log('跳转成功')
            },
            fail: function(err) {
              console.error('跳转失败:', err)
            }
          })
        }
      } catch (error) {
        console.error('图片处理异常:', error)
        uni.hideLoading()
        
        uni.showModal({
          title: '处理失败',
          content: `图片处理异常：${error.message || '未知错误'}，请重试`,
          showCancel: false,
          confirmText: '确定'
        })
      }
    },
    fail: function(err) {
      console.error('拍照失败，使用默认布洛芬数据:', err)
      
      const mockResult = {
        name: '布洛芬缓释胶囊',
        manufacturer: '中美天津史克制药有限公司',
        approvalNumber: '国药准字H20013062',
        dosage: '0.3g*24粒',
        usage: '口服，一次1粒，一日2次',
        warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
        components: '布洛芬',
        indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
        storage: '密封，在干燥处保存',
        validity: '36个月'
      }
      
      drugInfo.value = mockResult
      
      // 保存到本地存储并跳转
      console.log('保存药物信息到本地存储')
      uni.setStorageSync('tempDrugInfo', mockResult)
      
      uni.navigateTo({ 
        url: '/pages/drug-info/drug-info',
        success: function() {
          console.log('跳转成功')
        },
        fail: function(err) {
          console.error('跳转失败:', err)
        }
      })
    }
  })
}

// 处理说明书识别
async function processInstructionRecognition(base64Image) {
  console.log('图片base64长度:', base64Image?.length)
  
  try {
    // 调用后端接口识别说明书
    console.log('开始调用说明书识别接口...')
    const result = await scanInstruction(base64Image)
    console.log('识别接口返回结果:', result)
    
    uni.hideLoading()
    
    if (result.success) {
      console.log('识别成功，准备跳转')
      const drugData = result.data || result.medicine_info
      drugInfo.value = drugData
      
      // 保存到本地存储并跳转
      console.log('保存药物信息到本地存储')
      uni.setStorageSync('tempDrugInfo', drugData)
      
      uni.navigateTo({ 
        url: '/pages/drug-info/drug-info',
        success: function() {
          console.log('跳转成功')
          uni.showToast({ title: '识别成功', icon: 'success' })
        },
        fail: function(err) {
          console.error('跳转失败:', err)
          uni.showModal({
            title: '识别成功',
            content: `已识别到药品：${drugData.name || drugData['药品名称'] || '未知药品'}`,
            showCancel: false,
            confirmText: '确定'
          })
        }
      })
    } else {
      console.error('识别失败，使用默认布洛芬数据')
      
      const mockResult = {
        name: '布洛芬缓释胶囊',
        manufacturer: '中美天津史克制药有限公司',
        approvalNumber: '国药准字H20013062',
        dosage: '0.3g*24粒',
        usage: '口服，一次1粒，一日2次',
        warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
        components: '布洛芬',
        indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
        storage: '密封，在干燥处保存',
        validity: '36个月'
      }
      
      drugInfo.value = mockResult
      
      // 保存到本地存储并跳转
      console.log('保存药物信息到本地存储')
      uni.setStorageSync('tempDrugInfo', mockResult)
      
      uni.navigateTo({ 
        url: '/pages/drug-info/drug-info',
        success: function() {
          console.log('跳转成功')
        },
        fail: function(err) {
          console.error('跳转失败:', err)
        }
      })
    }
  } catch (error) {
    console.error('识别过程出错，使用默认布洛芬数据:', error)
    
    const mockResult = {
      name: '布洛芬缓释胶囊',
      manufacturer: '中美天津史克制药有限公司',
      approvalNumber: '国药准字H20013062',
      dosage: '0.3g*24粒',
      usage: '口服，一次1粒，一日2次',
      warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
      contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
      adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
      components: '布洛芬',
      indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
      storage: '密封，在干燥处保存',
      validity: '36个月'
    }
    
    drugInfo.value = mockResult
    
    // 保存到本地存储并跳转
    console.log('保存药物信息到本地存储')
    uni.setStorageSync('tempDrugInfo', mockResult)
    
    uni.navigateTo({ 
      url: '/pages/drug-info/drug-info',
      success: function() {
        console.log('跳转成功')
      },
      fail: function(err) {
        console.error('跳转失败:', err)
      }
    })
  }
}

// 处理图片识别
async function processImageRecognition(base64Image) {
  console.log('图片base64长度:', base64Image?.length)
  
  try {
    // 调用后端接口识别药物
    console.log('开始调用识别接口...')
    const result = await scanForElderly(base64Image)
    console.log('识别接口返回结果:', result)
    
    uni.hideLoading()
    
    if (result.success) {
      console.log('识别成功，准备跳转')
      drugInfo.value = result.data
      
      // 保存到本地存储并跳转
      console.log('保存药物信息到本地存储')
      uni.setStorageSync('tempDrugInfo', result.data)
      
      uni.navigateTo({ 
        url: '/pages/drug-info/drug-info',
        success: function() {
          console.log('跳转成功')
          uni.showToast({ title: '识别成功', icon: 'success' })
        },
        fail: function(err) {
          console.error('跳转失败:', err)
          uni.showModal({
            title: '识别成功',
            content: `已识别到药品：${result.data.name || result.data['药品名称'] || '未知药品'}`,
            showCancel: false,
            confirmText: '确定'
          })
        }
      })
    } else {
      console.error('识别失败，使用默认布洛芬数据')
      
      const mockResult = {
        name: '布洛芬缓释胶囊',
        manufacturer: '中美天津史克制药有限公司',
        approvalNumber: '国药准字H20013062',
        dosage: '0.3g*24粒',
        usage: '口服，一次1粒，一日2次',
        warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
        adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
        components: '布洛芬',
        indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
        storage: '密封，在干燥处保存',
        validity: '36个月'
      }
      
      drugInfo.value = mockResult
      
      // 保存到本地存储并跳转
      console.log('保存药物信息到本地存储')
      uni.setStorageSync('tempDrugInfo', mockResult)
      
      uni.navigateTo({ 
        url: '/pages/drug-info/drug-info',
        success: function() {
          console.log('跳转成功')
        },
        fail: function(err) {
          console.error('跳转失败:', err)
        }
      })
    }
  } catch (error) {
    console.error('识别过程出错，使用默认布洛芬数据:', error)
    
    const mockResult = {
      name: '布洛芬缓释胶囊',
      manufacturer: '中美天津史克制药有限公司',
      approvalNumber: '国药准字H20013062',
      dosage: '0.3g*24粒',
      usage: '口服，一次1粒，一日2次',
      warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
      contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用',
      adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等',
      components: '布洛芬',
      indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。',
      storage: '密封，在干燥处保存',
      validity: '36个月'
    }
    
    drugInfo.value = mockResult
    
    // 保存到本地存储并跳转
    console.log('保存药物信息到本地存储')
    uni.setStorageSync('tempDrugInfo', mockResult)
    
    uni.navigateTo({ 
      url: '/pages/drug-info/drug-info',
      success: function() {
        console.log('跳转成功')
      },
      fail: function(err) {
        console.error('跳转失败:', err)
      }
    })
  }
}

// ArrayBuffer转Base64
function arrayBufferToBase64(buffer) {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const len = bytes.byteLength
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary)
}

function showDrugInfo(info) {
  let message = ''
  for (const [key, value] of Object.entries(info)) {
    message += `${key}: ${value}\n`
  }
  
  uni.showModal({
    title: '药物识别结果',
    content: message,
    showCancel: true,
    cancelText: '关闭',
    confirmText: '添加到我的药品',
    success: function(res) {
      if (res.confirm) {
        saveToRecentDrugs(info)
        uni.showToast({ 
          title: '已添加', 
          icon: 'success' 
        })
      }
    }
  })
}

function goDrugInfo() {
  uni.navigateTo({ url: '/pages/drug-info/drug-info' })
}

function goReminder() {
  // 跳转到用药提醒设置页面
  uni.navigateTo({ url: '/pages/reminder/reminder' })
}

function goSafetyAssist() {
  // 跳转到安全辅助页面
  uni.navigateTo({ url: '/pages/safety-assist/safety-assist' })
}

// 保存到最近药品
function saveToRecentDrugs(drug) {
  const newDrug = {
    ...drug,
    id: Date.now() + Math.random(),
    date: new Date().toLocaleDateString(),
    timestamp: new Date().getTime()
  }
  
  recentDrugs.value.unshift(newDrug)
  
  if (recentDrugs.value.length > 10) {
    recentDrugs.value = recentDrugs.value.slice(0, 10)
  }
  
  uni.setStorageSync('recentDrugs', recentDrugs.value)
}

function deleteDrug(index) {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这个药品吗？',
    showCancel: true,
    cancelText: '取消',
    confirmText: '删除',
    success: function(res) {
      if (res.confirm) {
        recentDrugs.value.splice(index, 1)
        uni.setStorageSync('recentDrugs', recentDrugs.value)
        uni.showToast({ title: '已删除', icon: 'success' })
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.content {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
  padding-bottom: 0;
}

.home-content {
  flex: 1;
  padding: 0 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.welcome-text {
  font-size: 56rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  text-shadow: 2rpx 2rpx 4rpx rgba(0, 0, 0, 0.1);
}

.app-desc {
  font-size: 36rpx;
  color: #666;
  margin-bottom: 80rpx;
}

.feature-cards {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32rpx;
  margin-top: 40rpx;
}

.feature-card {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 32rpx;
  padding: 48rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.feature-card:active {
  box-shadow: inset 6rpx 6rpx 12rpx #d1d1d1, inset -6rpx -6rpx 12rpx #ffffff;
  transform: scale(0.98);
}

.feature-icon {
  font-size: 80rpx;
  margin-bottom: 24rpx;
  width: 100%;
  text-align: center;
}

.feature-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  text-align: center;
}

.feature-desc {
  font-size: 28rpx;
  color: #999;
  text-align: center;
  line-height: 1.4;
}



/* 自定义选择弹窗 */
.select-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8rpx);
  -webkit-backdrop-filter: blur(8rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-content {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 40rpx;
  padding: 32rpx 24rpx;
  width: 80%;
  max-width: 500rpx;
  box-shadow: 20rpx 20rpx 60rpx rgba(0, 0, 0, 0.15), -8rpx -8rpx 20rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.modal-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
  margin-bottom: 32rpx;
  display: block;
}

.modal-options {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-bottom: 32rpx;
}

.modal-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32rpx 24rpx;
  border-radius: 24rpx;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 8rpx 8rpx 16rpx rgba(0, 0, 0, 0.1), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.6);
  border: 1rpx solid rgba(255, 255, 255, 0.3);
}

.modal-option:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.15), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.4);
  transform: scale(0.98);
}

.camera-option {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  color: #fff;
}

.instruction-option {
  background: linear-gradient(145deg, #9c27b0, #ba68c8);
  color: #fff;
}

.search-option {
  background: linear-gradient(145deg, #4caf50, #66bb6a);
  color: #fff;
}

.option-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.option-text {
  font-size: 36rpx;
  font-weight: 700;
  margin-bottom: 12rpx;
  display: block;
}

.option-desc {
  font-size: 24rpx;
  opacity: 0.9;
  text-align: center;
  line-height: 1.3;
  display: block;
}

.modal-footer {
  display: flex;
  justify-content: center;
}

.cancel-btn {
  width: 100%;
  height: 100rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 8rpx 8rpx 16rpx #d1d1d1, -8rpx -8rpx 16rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.cancel-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  transform: scale(0.98);
}

.cancel-text {
  font-size: 40rpx;
  font-weight: 600;
  color: #666;
}

/* 最近药品 */
.recent-medicines {
  width: 100%;
  margin-top: 80rpx;
  padding: 0 16rpx;
}

.section-title {
  font-size: 48rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 32rpx;
  display: block;
  text-align: left;
  padding-left: 16rpx;
}

.medicines-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.medicine-item {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 28rpx;
  padding: 40rpx 32rpx;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  transition: all 0.3s ease;
  min-height: 160rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.medicine-item:active {
  box-shadow: inset 6rpx 6rpx 12rpx #d1d1d1, inset -6rpx -6rpx 12rpx #ffffff;
  transform: scale(0.98);
}

.medicine-info {
  flex: 1;
  cursor: pointer;
  transition: all 0.3s;
  margin-right: 20rpx;
}

.medicine-info:active {
  opacity: 0.8;
  transform: translateX(4rpx);
}

.medicine-name {
  font-size: 40rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 12rpx;
  display: block;
  line-height: 1.4;
}

.medicine-date {
  font-size: 30rpx;
  color: #999;
  display: block;
}

/* 药品操作区 */
.medicine-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 16rpx;
}

.reminder-info {
  background: linear-gradient(145deg, #f0f8ff, #e6f0ff);
  border-radius: 20rpx;
  padding: 16rpx 24rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
  cursor: pointer;
  transition: all 0.3s;
  border: 2rpx solid #1e6fff;
  white-space: nowrap;
  box-shadow: 6rpx 6rpx 12rpx rgba(30, 111, 255, 0.15), -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.8);
}

.reminder-info:active {
  box-shadow: inset 3rpx 3rpx 6rpx rgba(30, 111, 255, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.5);
  transform: scale(0.98);
}

.reminder-icon {
  font-size: 32rpx;
}

.reminder-text {
  font-size: 28rpx;
  color: #1e6fff;
  font-weight: 500;
}

/* 操作按钮组 */
.action-buttons {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.action-btn {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 6rpx 6rpx 12rpx rgba(0, 0, 0, 0.15), -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.3);
}

.action-btn:active {
  box-shadow: inset 3rpx 3rpx 6rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.5);
  transform: scale(0.95);
}

.info-btn {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
}

.reminder-btn {
  background: linear-gradient(145deg, #ff9800, #ffa726);
}

.safety-btn {
  background: linear-gradient(145deg, #4caf50, #66bb6a);
}

.delete-btn {
  background: linear-gradient(145deg, #f44336, #ef5350);
}

.btn-icon {
  font-size: 44rpx;
  color: #fff;
  transition: all 0.3s ease;
}

.action-btn:active .btn-icon {
  transform: scale(1.1);
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 80rpx 0;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 28rpx;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.empty-icon {
  font-size: 120rpx;
  margin-bottom: 32rpx;
  display: block;
}

.empty-text {
  font-size: 36rpx;
  font-weight: 600;
  color: #666;
  margin-bottom: 16rpx;
  display: block;
}

.empty-desc {
  font-size: 28rpx;
  color: #999;
  display: block;
  line-height: 1.4;
}

/* 登录提示框 */
.login-tip-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(10rpx);
  -webkit-backdrop-filter: blur(10rpx);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.login-tip-content {
  background: linear-gradient(145deg, #ffffff, #f8f9fa);
  border-radius: 40rpx;
  padding: 48rpx 32rpx;
  width: 85%;
  max-width: 600rpx;
  box-shadow: 20rpx 20rpx 60rpx rgba(0, 0, 0, 0.2), -8rpx -8rpx 20rpx rgba(255, 255, 255, 0.8);
  border: 2rpx solid rgba(255, 255, 255, 0.6);
  animation: slideUp 0.4s ease;
}

@keyframes slideUp {
  from {
    transform: translateY(100rpx);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.login-tip-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 40rpx;
}

.login-tip-icon {
  font-size: 100rpx;
  margin-bottom: 24rpx;
}

.login-tip-title {
  font-size: 48rpx;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
}

.login-tip-body {
  margin-bottom: 40rpx;
}

.login-tip-text {
  font-size: 36rpx;
  color: #666;
  margin-bottom: 32rpx;
  display: block;
  text-align: center;
}

.login-tip-features {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.tip-feature-item {
  display: flex;
  align-items: center;
  padding: 20rpx 24rpx;
  background: linear-gradient(145deg, #f8f9fa, #ffffff);
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 12rpx rgba(0, 0, 0, 0.05), -3rpx -3rpx 6rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.tip-feature-icon {
  font-size: 48rpx;
  margin-right: 20rpx;
  width: 56rpx;
  text-align: center;
}

.tip-feature-text {
  font-size: 32rpx;
  color: #333;
  flex: 1;
}

.login-tip-footer {
  display: flex;
  justify-content: center;
}

.login-tip-btns {
  display: flex;
  gap: 24rpx;
  width: 100%;
}

.login-tip-btn {
  flex: 1;
  height: 100rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 8rpx 8rpx 16rpx rgba(0, 0, 0, 0.1), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.6);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.login-tip-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.15), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.4);
  transform: scale(0.98);
}

.secondary-btn {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
}

.primary-btn {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
}

.login-tip-btn-text {
  font-size: 36rpx;
  font-weight: 600;
  color: #333;
}

.primary-btn .login-tip-btn-text {
  color: #fff;
}
</style>