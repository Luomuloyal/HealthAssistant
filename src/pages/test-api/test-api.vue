<template>
  <view class="test-container">
    <text class="title">API 测试页面</text>
    
    <view class="test-section">
      <text class="section-title">配置信息</text>
      <text class="info-text">USE_BACKEND_SERVER: {{ USE_BACKEND_SERVER }}</text>
      <text class="info-text">API_BASE_URL: {{ API_BASE_URL }}</text>
    </view>
    
    <view class="test-section">
      <text class="section-title">测试按钮</text>
      
      <view class="button-group">
        <button class="test-btn" @click="testScanMedicine">
          <text>测试 scanMedicine</text>
        </button>
        
        <button class="test-btn" @click="testScanForElderly">
          <text>测试 scanForElderly</text>
        </button>
        
        <button class="test-btn" @click="testSetReminder">
          <text>测试 setReminder</text>
        </button>
        
        <button class="test-btn" @click="testSearchDrug">
          <text>测试 searchDrug</text>
        </button>
      </view>
    </view>
    
    <view class="test-section">
      <text class="section-title">测试结果</text>
      <view class="result-box">
        <text class="result-text">{{ testResult }}</text>
      </view>
    </view>
    
    <view class="test-section">
      <text class="section-title">控制台日志</text>
      <view class="log-box">
        <text v-for="(log, index) in logs" :key="index" class="log-text">
          [{{ log.time }}] {{ log.message }}
        </text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { scanMedicine, scanForElderly, setReminder, searchDrug } from '../../api/index.js'

const USE_BACKEND_SERVER = ref(false)
const API_BASE_URL = ref('http://localhost:5000')
const testResult = ref('等待测试...')
const logs = ref([])

function addLog(message) {
  const now = new Date()
  const time = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`
  logs.value.unshift({ time, message })
  console.log(`[${time}] ${message}`)
}

async function testScanMedicine() {
  addLog('开始测试 scanMedicine...')
  testResult.value = '测试中...'
  
  try {
    const result = await scanMedicine('mock_base64_image')
    testResult.value = JSON.stringify(result, null, 2)
    addLog(`scanMedicine 结果: ${result.success ? '成功' : '失败'}`)
  } catch (error) {
    testResult.value = `错误: ${error.message}`
    addLog(`scanMedicine 错误: ${error.message}`)
  }
}

async function testScanForElderly() {
  addLog('开始测试 scanForElderly...')
  testResult.value = '测试中...'
  
  try {
    const result = await scanForElderly('mock_base64_image')
    testResult.value = JSON.stringify(result, null, 2)
    addLog(`scanForElderly 结果: ${result.success ? '成功' : '失败'}`)
  } catch (error) {
    testResult.value = `错误: ${error.message}`
    addLog(`scanForElderly 错误: ${error.message}`)
  }
}

async function testSetReminder() {
  addLog('开始测试 setReminder...')
  testResult.value = '测试中...'
  
  try {
    const result = await setReminder(
      '阿莫西林胶囊',
      '1片',
      '每日3次',
      [
        { hour: '08', minute: '00' },
        { hour: '12', minute: '00' },
        { hour: '19', minute: '00' }
      ]
    )
    testResult.value = JSON.stringify(result, null, 2)
    addLog(`setReminder 结果: ${result.success ? '成功' : '失败'}`)
  } catch (error) {
    testResult.value = `错误: ${error.message}`
    addLog(`setReminder 错误: ${error.message}`)
  }
}

async function testSearchDrug() {
  addLog('开始测试 searchDrug...')
  testResult.value = '测试中...'
  
  try {
    const result = await searchDrug('阿莫西林')
    testResult.value = JSON.stringify(result, null, 2)
    addLog(`searchDrug 结果: ${result.success ? '成功' : '失败'}`)
  } catch (error) {
    testResult.value = `错误: ${error.message}`
    addLog(`searchDrug 错误: ${error.message}`)
  }
}
</script>

<style lang="scss" scoped>
.test-container {
  padding: 40rpx;
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
}

.title {
  font-size: 48rpx;
  font-weight: 700;
  color: #1a1a1a;
  text-align: center;
  margin-bottom: 60rpx;
  display: block;
}

.test-section {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 28rpx;
  padding: 40rpx;
  margin-bottom: 32rpx;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.section-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 24rpx;
  display: block;
}

.info-text {
  font-size: 28rpx;
  color: #666;
  margin-bottom: 16rpx;
  display: block;
  line-height: 1.6;
}

.button-group {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.test-btn {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  border-radius: 20rpx;
  padding: 32rpx;
  border: none;
  box-shadow: 8rpx 8rpx 16rpx rgba(30, 111, 255, 0.3), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.8);
  transition: all 0.3s ease;
}

.test-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.test-btn text {
  font-size: 32rpx;
  color: #fff;
  font-weight: 600;
}

.result-box {
  background: linear-gradient(145deg, #f8f9fa, #ffffff);
  border-radius: 20rpx;
  padding: 32rpx;
  min-height: 200rpx;
  box-shadow: inset 4rpx 4rpx 8rpx #e0e0e0, inset -4rpx -4rpx 8rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.result-text {
  font-size: 24rpx;
  color: #333;
  line-height: 1.6;
  word-break: break-all;
  font-family: monospace;
}

.log-box {
  background: linear-gradient(145deg, #1a1a1a, #2d2d2d);
  border-radius: 20rpx;
  padding: 32rpx;
  max-height: 600rpx;
  overflow-y: auto;
  box-shadow: inset 4rpx 4rpx 8rpx #0a0a0a, inset -4rpx -4rpx 8rpx #3d3d3d;
}

.log-text {
  font-size: 24rpx;
  color: #00ff00;
  line-height: 1.8;
  font-family: monospace;
  display: block;
  margin-bottom: 12rpx;
}
</style>
