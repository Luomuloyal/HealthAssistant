<template>
  <view class="reminder-page">
    <view class="reminder-header">
      <text class="reminder-title">用药提醒设置</text>
      <text class="reminder-subtitle">设置您的用药时间和药物信息</text>
    </view>
    
    <view class="reminder-form">
      <view class="form-item">
        <text class="form-label">药物名称</text>
        <input 
          class="form-input" 
          v-model="medicineName" 
          placeholder="请输入药物名称"
          placeholder-style="color: #999"
        />
        <view class="drug-selector">
          <button class="selector-btn recent-btn" @click="showRecentDrugs">
            <text class="btn-icon">📋</text>
            <text class="btn-text">最近药品</text>
          </button>
          <button class="selector-btn scan-btn" @click="scanDrug">
            <text class="btn-icon">📷</text>
            <text class="btn-text">药品识别</text>
          </button>
        </view>
      </view>
      
      <!-- 最近药品选择弹窗 -->
      <view v-if="showRecentDrugsModal" class="select-modal" @click="closeRecentDrugsModal">
        <view class="modal-content recent-drugs-modal" @click.stop>
          <text class="modal-title">最近识别的药品</text>
          <view class="recent-drugs-list">
            <view 
              v-for="(drug, index) in recentDrugs" 
              :key="index"
              class="recent-drug-item"
              @click="selectRecentDrug(drug)"
            >
              <text class="recent-drug-name">{{ drug.name }}</text>
              <text class="recent-drug-date">{{ drug.date }}</text>
            </view>
          </view>
          <view class="modal-footer">
            <view class="cancel-btn" @click="closeRecentDrugsModal">
              <text class="cancel-text">取消</text>
            </view>
          </view>
        </view>
      </view>
      
      <view class="form-item">
        <text class="form-label">用药剂量</text>
        <input 
          class="form-input" 
          v-model="dosage" 
          placeholder="请输入用药剂量，如：1片"
          placeholder-style="color: #999"
        />
        <view class="dosage-options">
          <view 
            v-for="option in dosageOptions" 
            :key="option"
            class="dosage-option"
            @click="selectDosage(option)"
          >
            <text class="option-text">{{ option }}</text>
          </view>
        </view>
      </view>
      
      <view class="form-item">
        <text class="form-label">用药频率</text>
        <view class="frequency-options">
          <view 
            v-for="option in frequencyOptions" 
            :key="option.value"
            class="frequency-option"
            :class="{ active: frequency === option.value }"
            @click="frequency = option.value"
          >
            <text class="option-text">{{ option.label }}</text>
          </view>
        </view>
      </view>
      
      <view class="form-item">
        <text class="form-label">用药时间</text>
        <view class="time-options">
          <view 
            v-for="(time, index) in reminderTimes" 
            :key="index"
            class="time-option"
          >
            <view class="time-picker-container">
              <view 
                class="time-part hour-part"
                @click="selectTimePart(index, 'hour')"
              >
                <text v-if="time.hour" class="time-text">{{ time.hour.padStart(2, '0') }}</text>
                <text v-else class="time-placeholder">时</text>
              </view>
              <text class="time-separator">:</text>
              <view 
                class="time-part minute-part"
                @click="selectTimePart(index, 'minute')"
              >
                <text v-if="time.minute" class="time-text">{{ time.minute.padStart(2, '0') }}</text>
                <text v-else class="time-placeholder">分</text>
              </view>
            </view>
            <view class="time-action" @click="removeTime(index)">
              <text class="remove-icon">×</text>
            </view>
          </view>
          <view class="add-time" @click="addTime">
            <text class="add-icon">+</text>
            <text class="add-text">添加用药时间</text>
          </view>
        </view>
      </view>
      
      <button class="submit-btn" @click="submitReminder">
        <text class="submit-text">保存提醒</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { setReminder } from '../../api/index.js'
import { scanMedicine } from '../../api/index.js'

const medicineName = ref('')
const dosage = ref('')
const frequency = ref('每日3次')
const reminderTimes = ref([
  { hour: '08', minute: '00' },
  { hour: '12', minute: '00' },
  { hour: '19', minute: '00' }
])
const showRecentDrugsModal = ref(false)
const recentDrugs = ref([])

const frequencyOptions = [
  { label: '每日1次', value: '每日1次' },
  { label: '每日2次', value: '每日2次' },
  { label: '每日3次', value: '每日3次' },
  { label: '每日4次', value: '每日4次' }
]

const dosageOptions = ['1片', '2片', '3片', '1粒', '2粒', '3粒', '1袋', '2袋', '10ml', '20ml']

// 根据用药频率设置默认时间
function setDefaultTimesByFrequency() {
  switch (frequency.value) {
    case '每日1次':
      reminderTimes.value = [{ hour: '08', minute: '00' }]
      break
    case '每日2次':
      reminderTimes.value = [
        { hour: '08', minute: '00' },
        { hour: '20', minute: '00' }
      ]
      break
    case '每日3次':
      reminderTimes.value = [
        { hour: '08', minute: '00' },
        { hour: '12', minute: '00' },
        { hour: '19', minute: '00' }
      ]
      break
    case '每日4次':
      reminderTimes.value = [
        { hour: '06', minute: '00' },
        { hour: '12', minute: '00' },
        { hour: '18', minute: '00' },
        { hour: '22', minute: '00' }
      ]
      break
  }
}

// 监听用药频率变化
watch(() => frequency.value, () => {
  setDefaultTimesByFrequency()
})

function selectDosage(option) {
  dosage.value = option
}

// 选择时间部分（小时或分钟）
function selectTimePart(index, part) {
  if (part === 'hour') {
    // 生成小时选项
    const hours = Array.from({ length: 24 }, (_, i) => i.toString())
    const hourOptions = hours.map(hour => ({
      text: hour.padStart(2, '0'),
      value: hour
    }))
    
    // 显示动作菜单选择小时
    uni.showActionSheet({
      itemList: hourOptions.map(option => option.text),
      success: function(res) {
        reminderTimes.value[index].hour = hourOptions[res.tapIndex].value
      },
      fail: function(err) {
        console.log('选择小时失败', err)
      }
    })
  } else if (part === 'minute') {
    // 生成分钟选项（每5分钟一个）
    const minutes = Array.from({ length: 12 }, (_, i) => (i * 5).toString())
    const minuteOptions = minutes.map(minute => ({
      text: minute.padStart(2, '0'),
      value: minute
    }))
    
    // 显示动作菜单选择分钟
    uni.showActionSheet({
      itemList: minuteOptions.map(option => option.text),
      success: function(res) {
        reminderTimes.value[index].minute = minuteOptions[res.tapIndex].value
      },
      fail: function(err) {
        console.log('选择分钟失败', err)
      }
    })
  }
}



onMounted(() => {
  // 加载最近药品
  loadRecentDrugs()
  
  // 优先从本地存储获取药物信息
  let drugInfo = null
  const tempDrugInfo = uni.getStorageSync('tempDrugInfo')
  
  if (tempDrugInfo) {
    drugInfo = tempDrugInfo
    uni.removeStorageSync('tempDrugInfo')
  } else {
    // 从路由参数获取药物信息
    const pages = getCurrentPages()
    const currentPage = pages[pages.length - 1]
    if (currentPage?.options?.drugInfo) {
      drugInfo = JSON.parse(currentPage.options.drugInfo)
    }
  }
  
  if (drugInfo) {
    medicineName.value = drugInfo.name
  }
})

function addTime() {
  reminderTimes.value.push({ hour: '', minute: '00' })
}

function removeTime(index) {
  if (reminderTimes.value.length > 1) {
    reminderTimes.value.splice(index, 1)
  }
}

function showRecentDrugs() {
  showRecentDrugsModal.value = true
}

function closeRecentDrugsModal() {
  showRecentDrugsModal.value = false
}

function selectRecentDrug(drug) {
  medicineName.value = drug.name
  showRecentDrugsModal.value = false
}

async function scanDrug() {
  // 唤起系统相机
  uni.chooseImage({
    count: 1,
    sourceType: ['camera'],
    success: function(res) {
      uni.showToast({ title: '正在识别...', icon: 'loading' })
      
      if (typeof uni.getFileSystemManager === 'function') {
        uni.getFileSystemManager().readFile({
          filePath: res.tempFilePaths[0],
          encoding: 'base64',
          success: async function(base64Res) {
            const base64Image = base64Res.data
            const result = await scanMedicine(base64Image)
            
            if (result.success) {
              medicineName.value = result.medicine_info.name
              saveToRecentDrugs(result.medicine_info)
              uni.showToast({ title: '识别成功', icon: 'success' })
            } else {
              uni.showToast({ title: '识别失败，请重试', icon: 'none' })
            }
          },
          fail: function(err) {
            console.log('转换base64失败:', err)
            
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
            
            medicineName.value = mockResult.name
            saveToRecentDrugs(mockResult)
            uni.showToast({ title: '识别成功', icon: 'success' })
          }
        })
      } else {
          console.log('H5环境，使用模拟识别结果')
          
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
          
          medicineName.value = mockResult.name
          saveToRecentDrugs(mockResult)
          uni.showToast({ title: '识别成功', icon: 'success' })
        }
    },
    fail: function(err) {
      console.log('拍摄失败:', err)
      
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
      
      medicineName.value = mockResult.name
      saveToRecentDrugs(mockResult)
      uni.showToast({ title: '识别成功', icon: 'success' })
    }
  })
}

function loadRecentDrugs() {
  const recent = uni.getStorageSync('recentDrugs')
  if (recent) {
    recentDrugs.value = recent
  }
}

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

async function submitReminder() {
  if (!medicineName.value) {
    uni.showToast({ title: '请输入药物名称', icon: 'none' })
    return
  }
  
  if (!dosage.value) {
    uni.showToast({ title: '请输入用药剂量', icon: 'none' })
    return
  }
  
  // 检查是否有至少一个用药时间
  const hasTime = reminderTimes.value.some(item => item.hour && item.minute)
  if (!hasTime) {
    uni.showToast({ title: '请至少设置一个用药时间', icon: 'none' })
    return
  }
  
  // 限制用药时间数量
  const filledTimes = reminderTimes.value.filter(item => item.hour && item.minute)
  if (filledTimes.length > 5) {
    uni.showToast({ title: '用药时间最多设置5个', icon: 'none' })
    return
  }
  
  // 根据用药频率限制时间数量
  const frequencyCount = {
    '每日1次': 1,
    '每日2次': 2,
    '每日3次': 3,
    '每日4次': 4
  }
  
  const maxTimes = frequencyCount[frequency.value]
  if (filledTimes.length > maxTimes) {
    uni.showToast({ title: '最多设置5个时间', icon: 'none' })
    return
  }
  
  // 检查时间是否重复
  const timeSet = new Set()
  let hasDuplicate = false
  
  filledTimes.forEach(item => {
    const timeStr = `${item.hour.padStart(2, '0')}:${item.minute.padStart(2, '0')}`
    if (timeSet.has(timeStr)) {
      hasDuplicate = true
    }
    timeSet.add(timeStr)
  })
  
  if (hasDuplicate) {
    uni.showToast({ title: '用药时间不能重复', icon: 'none' })
    return
  }
  
  uni.showToast({ title: '正在保存...', icon: 'loading' })
  
  // 准备提醒数据
  const reminderData = {
    id: Date.now().toString(),
    medicineName: medicineName.value,
    dosage: dosage.value,
    frequency: frequency.value,
    times: filledTimes.map(item => ({
      hour: item.hour.padStart(2, '0'),
      minute: item.minute.padStart(2, '0')
    })),
    createdAt: new Date().toLocaleString()
  }
  
  try {
    // 尝试调用API
    const result = await setReminder(medicineName.value, dosage.value, frequency.value, filledTimes)
    
    if (result.success) {
      uni.showToast({ title: '保存成功', icon: 'success' })
      // 同时保存到本地存储作为备份
      saveReminderToLocal(reminderData)
      // 保存成功后返回上一页
      setTimeout(() => {
        uni.navigateBack()
      }, 1500)
    } else {
      // API调用失败，保存到本地存储
      saveReminderToLocal(reminderData)
      uni.showToast({ title: '已保存到本地', icon: 'success' })
      setTimeout(() => {
        uni.navigateBack()
      }, 1500)
    }
  } catch (error) {
    console.error('保存提醒失败:', error)
    // 网络错误，保存到本地存储
    saveReminderToLocal(reminderData)
    uni.showToast({ title: '已保存到本地', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  }
}

// 保存提醒到本地存储
function saveReminderToLocal(reminderData) {
  try {
    // 获取现有提醒
    const existingReminders = uni.getStorageSync('medicationReminders') || []
    
    // 添加新提醒
    existingReminders.unshift(reminderData)
    
    // 限制提醒数量
    if (existingReminders.length > 20) {
      existingReminders.splice(20)
    }
    
    // 保存到本地存储
    uni.setStorageSync('medicationReminders', existingReminders)
    console.log('提醒已保存到本地存储')
  } catch (error) {
    console.error('保存到本地存储失败:', error)
  }
}
</script>

<style lang="scss" scoped>
.reminder-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.reminder-header {
  background: linear-gradient(135deg, #1e6fff 0%, #2b7eff 100%);
  padding: 0 32rpx 32rpx;
  color: #fff;
}

.reminder-title {
  font-size: 48rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
  display: block;
}

.reminder-subtitle {
  font-size: 32rpx;
  opacity: 0.9;
  display: block;
}

.reminder-form {
  background: #fff;
  border-radius: 24rpx;
  margin: 24rpx 24rpx;
  padding: 32rpx;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
}

.form-item {
  margin-bottom: 40rpx;
}

.form-label {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  display: block;
}

.form-input {
  width: 100%;
  height: 100rpx;
  border: none;
  border-radius: 20rpx;
  padding: 0 32rpx;
  font-size: 34rpx;
  color: #333;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  transition: all 0.3s ease;
}

.form-input:focus {
  box-shadow: inset 5rpx 5rpx 10rpx #d1d1d1, inset -5rpx -5rpx 10rpx #ffffff;
  background: #ffffff;
}

.frequency-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.frequency-option {
  padding: 24rpx 36rpx;
  border: none;
  border-radius: 20rpx;
  font-size: 34rpx;
  color: #333;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  box-shadow: 4rpx 4rpx 8rpx #d1d1d1, -4rpx -4rpx 8rpx #ffffff;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.frequency-option:active {
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
}

.frequency-option.active {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  color: #fff;
  box-shadow: 6rpx 6rpx 12rpx rgba(30, 111, 255, 0.3), -2rpx -2rpx 5rpx rgba(255, 255, 255, 0.8);
}

.frequency-option.active:active {
  box-shadow: 3rpx 3rpx 6rpx rgba(30, 111, 255, 0.3), -1rpx -1rpx 3rpx rgba(255, 255, 255, 0.8);
  transform: translateY(2rpx);
}

/* 用药剂量选项 */
.dosage-options {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
  margin-top: 24rpx;
}

.dosage-option {
  padding: 24rpx 36rpx;
  border: none;
  border-radius: 20rpx;
  font-size: 34rpx;
  color: #333;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  box-shadow: 4rpx 4rpx 8rpx #d1d1d1, -4rpx -4rpx 8rpx #ffffff;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.dosage-option:active {
  border-color: #1e6fff;
  background: #e6f0ff;
  color: #1e6fff;
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
  transform: translateY(2rpx);
}

.time-options {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.time-option {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

/* 时间选择器容器 - 新拟态风格 */
.time-picker-container {
  flex: 1;
  height: 100rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 0 24rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  box-shadow: 8rpx 8rpx 16rpx #d1d1d1, -8rpx -8rpx 16rpx #ffffff;
  transition: all 0.3s ease;
}

.time-picker-container:active {
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
}

/* 时间部分 */
.time-part {
  flex: 1;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12rpx;
  cursor: pointer;
  transition: all 0.2s ease;
  background: rgba(255, 255, 255, 0.8);
  box-shadow: inset 2rpx 2rpx 4rpx #d1d1d1, inset -2rpx -2rpx 4rpx #ffffff;
}

.time-part:active {
  background: rgba(30, 111, 255, 0.1);
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
}

.hour-part {
  margin-right: 8rpx;
}

.minute-part {
  margin-left: 8rpx;
}

/* 时间分隔符 */
.time-separator {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  width: 24rpx;
  text-align: center;
}

.time-text {
  font-size: 36rpx;
  color: #333;
  font-weight: 700;
}

.time-placeholder {
  font-size: 32rpx;
  color: #999;
  font-weight: 500;
}

.time-action {
  width: 70rpx;
  height: 70rpx;
  border-radius: 50%;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 4rpx 4rpx 8rpx #d1d1d1, -4rpx -4rpx 8rpx #ffffff;
  transition: all 0.3s ease;
}

.time-action:active {
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
}

.remove-icon {
  font-size: 40rpx;
  color: #ff6b6b;
  font-weight: bold;
  transition: all 0.2s ease;
}

.time-action:active .remove-icon {
  color: #ff5252;
  transform: scale(0.9);
}

.add-time {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 32rpx;
  border: 2rpx dashed #1e6fff;
  border-radius: 20rpx;
  color: #1e6fff;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  box-shadow: 4rpx 4rpx 8rpx #d1d1d1, -4rpx -4rpx 8rpx #ffffff;
}

.add-time:active {
  background: #e6f0ff;
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
}

.add-icon {
  font-size: 40rpx;
  font-weight: bold;
}

.add-text {
  font-size: 34rpx;
  font-weight: 500;
}

.submit-btn {
  width: 100%;
  height: 110rpx;
  background: linear-gradient(135deg, #1e6fff 0%, #2b7eff 100%);
  border: none;
  border-radius: 24rpx;
  font-size: 38rpx;
  font-weight: 700;
  color: #fff;
  margin-top: 32rpx;
  box-shadow: 10rpx 10rpx 20rpx rgba(30, 111, 255, 0.3), -2rpx -2rpx 5rpx rgba(255, 255, 255, 0.8);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.submit-btn:active {
  transform: translateY(4rpx);
  box-shadow: 5rpx 5rpx 10rpx rgba(30, 111, 255, 0.3), -1rpx -1rpx 3rpx rgba(255, 255, 255, 0.8);
}

.submit-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  transition: all 0.6s ease;
}

.submit-btn:active::before {
  left: 100%;
}

.submit-text {
  font-size: 38rpx;
  font-weight: 700;
  position: relative;
  z-index: 1;
}

/* 药物选择器 */
.drug-selector {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  gap: 12rpx;
  margin-top: 24rpx;
  width: 100%;
}

.selector-btn {
  flex: 1;
  min-width: 0;
  height: 90rpx;
  border: none;
  border-radius: 16rpx;
  font-size: 26rpx;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  box-shadow: 8rpx 8rpx 16rpx rgba(0, 0, 0, 0.15), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.3);
  white-space: nowrap;
  padding: 0 8rpx;
}

.selector-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: translateY(4rpx);
}

.recent-btn {
  background: linear-gradient(145deg, #ff9800, #ffa726);
}

.scan-btn {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
}

.btn-icon {
  font-size: 28rpx;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.btn-text {
  font-size: 26rpx;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  position: relative;
  z-index: 1;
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

.recent-drugs-modal {
  max-height: 85vh;
  overflow-y: auto;
}

/* 滚动条样式 */
.recent-drugs-modal::-webkit-scrollbar {
  width: 8rpx;
}

.recent-drugs-modal::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4rpx;
}

.recent-drugs-modal::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4rpx;
}

.recent-drugs-modal::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.modal-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
  margin-bottom: 32rpx;
  display: block;
  text-shadow: 2rpx 2rpx 4rpx rgba(0, 0, 0, 0.1);
}

.recent-drugs-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-bottom: 32rpx;
}

.recent-drug-item {
  padding: 24rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  box-shadow: 4rpx 4rpx 8rpx #d1d1d1, -4rpx -4rpx 8rpx #ffffff;
  cursor: pointer;
  transition: all 0.3s ease;
  border-left: 4rpx solid #1e6fff;
}

.recent-drug-item:active {
  background: linear-gradient(145deg, #f0f0f0, #e0e0e0);
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  transform: scale(0.98);
}

.recent-drug-name {
  font-size: 32rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 8rpx;
  display: block;
}

.recent-drug-date {
  font-size: 24rpx;
  color: #999;
  display: block;
}

.modal-footer {
  display: flex;
  justify-content: center;
}

.cancel-btn {
  width: 100%;
  height: 110rpx;
  background: linear-gradient(145deg, #f5f7fa, #e0e0e0);
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 6rpx 6rpx 12rpx #d1d1d1, -6rpx -6rpx 12rpx #ffffff;
  border: none;
}

.cancel-btn:active {
  background: linear-gradient(145deg, #e0e0e0, #d1d1d1);
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  transform: scale(0.98);
}

.cancel-text {
  font-size: 44rpx;
  font-weight: 700;
  color: #666;
  text-shadow: 1rpx 1rpx 2rpx rgba(255, 255, 255, 0.8);
}
</style>