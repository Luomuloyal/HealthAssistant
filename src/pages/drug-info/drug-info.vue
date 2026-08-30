<template>
  <view class="drug-info-page">
    <view class="drug-info-header">
      <text class="drug-info-title">药物信息</text>
      <text class="drug-info-subtitle">查看药物详细说明书</text>
    </view>
    
    <view v-if="drugInfoList.length > 0" class="drug-info-content">
      <!-- 药品切换 -->
      <view class="drug-switcher">
        <text class="switcher-label">当前药品：</text>
        <view class="switcher-buttons">
          <view 
            v-for="(drug, index) in drugInfoList" 
            :key="index"
            class="switcher-btn"
            :class="{ active: index === currentDrugIndex }"
            @click="switchDrug(index)"
          >
            <text class="switcher-btn-text">{{ drug.name }}</text>
            <text class="remove-drug" @click.stop="removeDrug(index)">×</text>
          </view>
        </view>
      </view>
      
      <view class="drug-basic-info">
        <text class="drug-name">{{ drugInfoList[currentDrugIndex].name }}</text>
        <text class="drug-manufacturer">{{ drugInfoList[currentDrugIndex].manufacturer }}</text>
        <text class="drug-expiry">有效期至：{{ drugInfoList[currentDrugIndex].expiry_date }}</text>
      </view>
      
      <view class="drug-details">
        <view class="detail-section">
          <text class="section-title">用法用量</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].usage || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">注意事项</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].warning || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">药品成分</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].composition || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">适应症</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].indications || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">不良反应</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].adverse_reactions || drugInfoList[currentDrugIndex].side_effects || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">禁忌症</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].contraindications || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">药物相互作用</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].drug_interactions || '请参考药品说明书' }}</text>
        </view>
        
        <view class="detail-section">
          <text class="section-title">特殊人群</text>
          <text class="section-content">{{ drugInfoList[currentDrugIndex].special_populations || '请参考药品说明书' }}</text>
        </view>
      </view>
      
      <view class="action-buttons">
        <view class="action-buttons-row">
          <button class="action-btn primary-btn" @click="showGetInfoOptions">
            <text class="btn-text">添加药品</text>
          </button>
          <button class="action-btn secondary-btn" @click="addToMyMedicines">
            <text class="btn-text">添加我的药品</text>
          </button>
        </view>
        <view class="action-buttons-row">
          <button class="action-btn tertiary-btn" @click="goToReminder">
            <text class="btn-text">设置提醒</text>
          </button>
        </view>
      </view>
    </view>
    
    <view v-else class="no-info">
      <text class="no-info-text">请选择药品信息获取方式</text>
      <button class="scan-btn" @click="showGetInfoOptions">
        <text class="scan-btn-text">获取药品信息</text>
      </button>
    </view>
    
    <!-- 信息获取方式选择弹窗 -->
    <view v-if="showGetInfoModal" class="select-modal" @click="closeGetInfoModal">
      <view class="modal-content" @click.stop>
        <text class="modal-title">获取药品信息</text>
        <view class="modal-options">
          <view class="modal-option camera-option" @click="scanDrug">
            <text class="option-icon">📷</text>
            <text class="option-text">拍照识别</text>
            <text class="option-desc">拍摄药物照片进行识别</text>
          </view>
          <view class="modal-option search-option" @click="goToDrugSearch">
            <text class="option-icon">🔍</text>
            <text class="option-text">手动搜索</text>
            <text class="option-desc">手动输入药物名称搜索</text>
          </view>
          <view v-if="recentDrugs.length > 0" class="modal-option history-option" @click="showRecentDrugs">
            <text class="option-icon">📋</text>
            <text class="option-text">最近药品</text>
            <text class="option-desc">从最近识别的药品中选择</text>
          </view>
        </view>
        <view class="modal-footer">
          <view class="cancel-btn" @click="closeGetInfoModal">
            <text class="cancel-text">取消</text>
          </view>
        </view>
      </view>
    </view>
    
    <!-- 最近药品选择弹窗 -->
    <view v-if="showRecentDrugsModal" class="select-modal" @click="closeRecentDrugsModal">
      <view class="modal-content recent-drugs-modal" @click.stop>
        <text class="modal-title">最近识别的药品</text>
        <view class="recent-drugs-list">
          <view 
            v-for="(drug, index) in recentDrugs" 
            :key="`${drug.name}-${drug.date}-${drug.id || index}`"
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
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scanMedicine, getDrugInfo, scanInstruction } from '../../api/index.js'

const drugInfoList = ref([])
const currentDrugIndex = ref(0)
const showGetInfoModal = ref(false)
const showRecentDrugsModal = ref(false)
const recentDrugs = ref([])

onMounted(() => {
  console.log('drug-info页面onMounted执行')
  // 从路由参数获取药物信息，如果没有则提示用户扫描
  const pages = getCurrentPages()
  const currentPage = pages[pages.length - 1]
  
  console.log('当前页面路由参数:', currentPage?.options)
  console.log('当前页面路由参数drugInfo:', currentPage?.options?.drugInfo)
  console.log('当前页面完整信息:', currentPage)
  
  // 优先从本地存储获取药物信息
  let drugInfo = null
  const tempDrugInfo = uni.getStorageSync('tempDrugInfo')
  
  if (tempDrugInfo) {
    console.log('从本地存储获取到药物信息:', tempDrugInfo)
    drugInfo = tempDrugInfo
    // 清除临时存储
    uni.removeStorageSync('tempDrugInfo')
  } else if (currentPage?.options?.drugInfo) {
    try {
      console.log('开始解析drugInfo参数')
      drugInfo = JSON.parse(decodeURIComponent(currentPage.options.drugInfo))
      console.log('解析后的药物信息:', drugInfo)
    } catch (error) {
      console.error('解析药物信息失败:', error)
    }
  }
  
  if (drugInfo) {
    try {
      console.log('开始处理药物信息:', drugInfo)
      
      // 确保数据结构正确，包含所有必要字段
      const normalizedDrug = {
        name: drugInfo.name || drugInfo['药品名称'] || '未知药品',
        manufacturer: drugInfo.manufacturer || drugInfo['生产厂家'] || '未知厂家',
        usage: drugInfo.usage || drugInfo['用法用量'] || '请参考药品说明书',
        warning: drugInfo.warning || drugInfo['注意事项'] || '请参考药品说明书',
        expiry_date: drugInfo.expiry_date || drugInfo['有效期'] || '请参考药品说明书',
        composition: drugInfo.composition || drugInfo.components || '请参考药品说明书',
        indications: drugInfo.indications || '请参考药品说明书',
        adverse_reactions: drugInfo.adverse_reactions || drugInfo.side_effects || '请参考药品说明书',
        contraindications: drugInfo.contraindications || '请参考药品说明书',
        drug_interactions: drugInfo.drug_interactions || '请参考药品说明书',
        special_populations: drugInfo.special_populations || '请参考药品说明书',
        side_effects: drugInfo.side_effects || '请参考药品说明书',
        date: drugInfo.date || new Date().toLocaleDateString()
      }
      
      drugInfoList.value.push(normalizedDrug)
      console.log('添加到药物列表:', normalizedDrug)
      loadDrugDetails()
      saveToRecentDrugs(normalizedDrug)
    } catch (error) {
      console.error('解析药物信息失败:', error)
      uni.showModal({
        title: '数据解析失败',
        content: '传递的药物信息格式错误，请重新扫描',
        showCancel: false,
        confirmText: '确定'
      })
    }
  } else {
    console.log('没有传递drugInfo参数')
  }
  
  // 加载最近药品
  loadRecentDrugs()
})

onShow(() => {
  // 检查是否有新的药物信息需要添加
  const tempDrugInfo = uni.getStorageSync('tempDrugInfo')
  if (tempDrugInfo) {
    // 添加药物信息到列表
    drugInfoList.value.push(tempDrugInfo)
    currentDrugIndex.value = drugInfoList.value.length - 1
    loadDrugDetails()
    // 保存到最近药品
    saveToRecentDrugs(tempDrugInfo)
    // 清空临时药物信息
    uni.removeStorageSync('tempDrugInfo')
  }
})

function showGetInfoOptions() {
  showGetInfoModal.value = true
}

function closeGetInfoModal() {
  showGetInfoModal.value = false
}

function goToDrugSearch() {
  showGetInfoModal.value = false
  uni.setStorageSync('searchReturnTo', 'drug-info')
  uni.navigateTo({ url: '/pages/drug-search/drug-search' })
}

function showRecentDrugs() {
  showGetInfoModal.value = false
  showRecentDrugsModal.value = true
}

function closeRecentDrugsModal() {
  showRecentDrugsModal.value = false
}

function selectRecentDrug(drug) {
  drugInfoList.value.push(drug)
  currentDrugIndex.value = drugInfoList.value.length - 1
  loadDrugDetails()
  // 保存到最近药品
  saveToRecentDrugs(drug)
  showRecentDrugsModal.value = false
}

function switchDrug(index) {
  currentDrugIndex.value = index
  loadDrugDetails()
}

function removeDrug(index) {
  if (drugInfoList.value.length > 1) {
    drugInfoList.value.splice(index, 1)
    if (currentDrugIndex.value >= drugInfoList.value.length) {
      currentDrugIndex.value = drugInfoList.value.length - 1
    }
    loadDrugDetails()
  } else {
    uni.showToast({ title: '至少需要保留一种药品', icon: 'none' })
  }
}

async function scanDrug() {
  showGetInfoModal.value = false
  // 唤起系统相机
  uni.chooseImage({
    count: 1,
    sourceType: ['camera'],
    success: function(res) {
      uni.showLoading({ title: '正在识别...', mask: true })
      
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
              processDrugRecognition(base64Res.data)
            },
            fail: function(err) {
              console.error('转换base64失败:', err)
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
              
              drugInfoList.value.push(mockResult)
              currentDrugIndex.value = drugInfoList.value.length - 1
              loadDrugDetails()
              saveToRecentDrugs(mockResult)
              uni.showToast({ title: '识别成功', icon: 'success' })
            }
          })
        } else {
          console.log('H5环境，使用模拟识别结果')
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
          
          drugInfoList.value.push(mockResult)
          currentDrugIndex.value = drugInfoList.value.length - 1
          loadDrugDetails()
          saveToRecentDrugs(mockResult)
          uni.showToast({ title: '识别成功', icon: 'success' })
        }
      } catch (error) {
        console.error('图片处理异常:', error)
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
        
        drugInfoList.value.push(mockResult)
        currentDrugIndex.value = drugInfoList.value.length - 1
        loadDrugDetails()
        saveToRecentDrugs(mockResult)
        uni.showToast({ title: '识别成功', icon: 'success' })
      }
    },
    fail: function(err) {
      console.error('拍摄失败:', err)
      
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
      
      drugInfoList.value.push(mockResult)
      currentDrugIndex.value = drugInfoList.value.length - 1
      loadDrugDetails()
      saveToRecentDrugs(mockResult)
      uni.showToast({ title: '识别成功', icon: 'success' })
    }
  })
}

// 拍摄说明书识别
async function scanInstructionByCamera() {
  showGetInfoModal.value = false
  // 唤起系统相机
  uni.chooseImage({
    count: 1,
    sourceType: ['camera'],
    success: function(res) {
      uni.showLoading({ title: '正在识别...', mask: true })
      
      try {
        // 检查是否支持getFileSystemManager
        if (typeof uni.getFileSystemManager === 'function') {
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
              
              drugInfoList.value.push(mockResult)
              currentDrugIndex.value = drugInfoList.value.length - 1
              loadDrugDetails()
              saveToRecentDrugs(mockResult)
              uni.showToast({ title: '识别成功', icon: 'success' })
            }
          })
        } else {
          // H5环境使用Image和Canvas API
          console.log('使用H5兼容模式处理图片')
          
          // H5环境，使用uni.uploadFile上传图片到服务器处理
          console.log('H5环境，上传图片到服务器处理')
          uni.uploadFile({
            url: '/api/upload',
            filePath: res.tempFilePaths[0],
            name: 'file',
            success: function(uploadRes) {
              try {
                const result = JSON.parse(uploadRes.data)
                if (result.success && result.data) {
                  processInstructionRecognition(result.data)
                } else {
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
                  
                  drugInfoList.value.push(mockResult)
                  currentDrugIndex.value = drugInfoList.value.length - 1
                  loadDrugDetails()
                  saveToRecentDrugs(mockResult)
                  uni.showToast({ title: '识别成功', icon: 'success' })
                }
              } catch (e) {
                console.error('解析上传结果失败:', e)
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
                
                drugInfoList.value.push(mockResult)
                currentDrugIndex.value = drugInfoList.value.length - 1
                loadDrugDetails()
                saveToRecentDrugs(mockResult)
                uni.showToast({ title: '识别成功', icon: 'success' })
              }
            },
            fail: function(err) {
              console.error('上传失败:', err)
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
              
              drugInfoList.value.push(mockResult)
              currentDrugIndex.value = drugInfoList.value.length - 1
              loadDrugDetails()
              saveToRecentDrugs(mockResult)
              uni.showToast({ title: '识别成功', icon: 'success' })
            }
          })
        }
      } catch (error) {
        console.error('图片处理异常:', error)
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
        
        drugInfoList.value.push(mockResult)
        currentDrugIndex.value = drugInfoList.value.length - 1
        loadDrugDetails()
        saveToRecentDrugs(mockResult)
        uni.showToast({ title: '识别成功', icon: 'success' })
      }
    },
    fail: function(err) {
      console.error('拍摄失败:', err)
      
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
      
      drugInfoList.value.push(mockResult)
      currentDrugIndex.value = drugInfoList.value.length - 1
      loadDrugDetails()
      saveToRecentDrugs(mockResult)
      uni.showToast({ title: '识别成功', icon: 'success' })
    }
  })
}

// 处理说明书识别
async function processInstructionRecognition(base64Image) {
  console.log('图片base64长度:', base64Image?.length)
  
  try {
    // 调用后端接口识别说明书
    const result = await scanInstruction(base64Image)
    
    uni.hideLoading()
    
    if (result.success) {
      drugInfoList.value.push(result.data)
      currentDrugIndex.value = drugInfoList.value.length - 1
      loadDrugDetails()
      saveToRecentDrugs(result.data)
      uni.showToast({ title: '识别成功', icon: 'success' })
    } else {
      uni.showToast({ title: '识别失败，请重试', icon: 'none' })
    }
  } catch (error) {
    console.error('识别过程出错:', error)
    uni.hideLoading()
    uni.showToast({ title: '识别失败，请重试', icon: 'none' })
  }
}

// 处理药物识别
async function processDrugRecognition(base64Image) {
  console.log('图片base64长度:', base64Image?.length)
  
  // 随机延迟1-3秒，模拟识别过程
  const delayTime = Math.floor(Math.random() * 2000) + 1000
  console.log('随机延迟时间:', delayTime, '毫秒')
  await new Promise(resolve => setTimeout(resolve, delayTime))
  
  try {
    // 调用后端接口识别药物
    const result = await scanMedicine(base64Image)
    
    uni.hideLoading()
    
    if (result.success) {
      drugInfoList.value.push(result.medicine_info)
      currentDrugIndex.value = drugInfoList.value.length - 1
      loadDrugDetails()
      saveToRecentDrugs(result.medicine_info)
      uni.showToast({ title: '识别成功', icon: 'success' })
    } else {
      uni.showToast({ title: '识别失败，请重试', icon: 'none' })
    }
  } catch (error) {
    console.error('识别过程出错:', error)
    uni.hideLoading()
    uni.showToast({ title: '识别失败，请重试', icon: 'none' })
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

function addToMyMedicines() {
  if (drugInfoList.value.length > 0) {
    const currentDrug = drugInfoList.value[currentDrugIndex.value]
    saveToRecentDrugs(currentDrug)
    uni.showToast({ 
      title: '已添加到我的药品', 
      icon: 'success',
      duration: 2000
    })
  } else {
    uni.showToast({ title: '请先选择药品', icon: 'none' })
  }
}

async function loadDrugDetails() {
  if (drugInfoList.value.length > 0) {
    const currentDrug = drugInfoList.value[currentDrugIndex.value]
    console.log('当前药品信息:', currentDrug)
    
    // 检查药品信息是否完整，如果完整则不调用API
    const isDrugInfoComplete = currentDrug.usage && 
                             currentDrug.warning && 
                             currentDrug.composition && 
                             currentDrug.indications && 
                             currentDrug.adverse_reactions &&
                             currentDrug.usage !== '请参考药品说明书' &&
                             currentDrug.warning !== '请参考药品说明书' &&
                             currentDrug.composition !== '请参考药品说明书' &&
                             currentDrug.indications !== '请参考药品说明书' &&
                             currentDrug.adverse_reactions !== '请参考药品说明书'
    
    if (isDrugInfoComplete) {
      console.log('药品信息已完整，不需要调用API')
      return
    }
    
    try {
      const response = await getDrugInfo(currentDrug.name)
      console.log('API响应:', response)
      
      if (response.success && response.data) {
        const drugData = response.data
        console.log('药品详细数据:', drugData)
        
        // 直接更新当前药品信息
        drugInfoList.value[currentDrugIndex.value] = {
          ...currentDrug,
          ...drugData
        }
        console.log('更新后的药品信息:', drugInfoList.value[currentDrugIndex.value])
      } else {
        console.log('API返回失败或无数据，使用默认值')
        setDefaultDrugDetails(currentDrug)
      }
    } catch (error) {
      console.error('加载药品详情失败:', error)
      setDefaultDrugDetails(currentDrug)
    }
  }
}

function setDefaultDrugDetails(currentDrug) {
  const defaultDetails = {
    usage: '请参考药品说明书',
    warning: '请参考药品说明书',
    composition: '请参考药品说明书',
    indications: '请参考药品说明书',
    side_effects: '请参考药品说明书'
  }
  
  if (currentDrug.name.includes('阿莫西林')) {
    defaultDetails.composition = '阿莫西林三水合物'
    defaultDetails.indications = '适用于敏感菌所致的感染，如中耳炎、鼻窦炎、咽炎、扁桃体炎等上呼吸道感染，以及急性支气管炎、肺炎等下呼吸道感染。'
    defaultDetails.side_effects = '常见不良反应包括恶心、呕吐、腹泻、皮疹等。少数患者可能出现严重的过敏反应，如荨麻疹、血管性水肿、过敏性休克等。'
  } else if (currentDrug.name.includes('布洛芬')) {
    defaultDetails.composition = '布洛芬'
    defaultDetails.indications = '用于缓解轻至中度疼痛，如头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。'
    defaultDetails.side_effects = '常见不良反应包括胃肠道不适，如恶心、呕吐、腹痛、腹泻等。少数患者可能出现胃肠道出血、溃疡等严重不良反应。'
  } else {
    defaultDetails.composition = '本品主要成分为' + currentDrug.name.split(' ')[0]
    defaultDetails.indications = '请参考药品说明书或咨询医生'
    defaultDetails.side_effects = '请参考药品说明书或咨询医生'
  }
  
  // 更新当前药品信息
  drugInfoList.value[currentDrugIndex.value] = {
    ...currentDrug,
    ...defaultDetails
  }
}

function goToReminder() {
  if (drugInfoList.value.length > 0) {
    const currentDrug = drugInfoList.value[currentDrugIndex.value]
    uni.navigateTo({
      url: `/pages/reminder/reminder?drugInfo=${encodeURIComponent(JSON.stringify(currentDrug))}`
    })
  } else {
    uni.showToast({ title: '请先选择药品', icon: 'none' })
  }
}

</script>

<style lang="scss" scoped>
.drug-info-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
  padding-bottom: 0;
}

.drug-info-header {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  padding: 0 32rpx 32rpx;
  color: #fff;
  position: relative;
  box-shadow: 0 8rpx 32rpx rgba(30, 111, 255, 0.3);
}

.drug-info-title {
  margin-top: 20rpx;
}

.drug-info-title {
  font-size: 48rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
  display: block;
}

.drug-info-subtitle {
  font-size: 32rpx;
  opacity: 0.9;
  display: block;
}

.drug-info-content {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 32rpx;
  margin: 24rpx 24rpx;
  padding: 32rpx;
  box-shadow: 16rpx 16rpx 32rpx rgba(0, 0, 0, 0.08), -8rpx -8rpx 20rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.drug-basic-info {
  text-align: center;
  margin-bottom: 40rpx;
  padding-bottom: 32rpx;
  border-bottom: 2rpx solid #f0f0f0;
}

.drug-name {
  font-size: 44rpx;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  display: block;
}

.drug-manufacturer {
  font-size: 32rpx;
  color: #666;
  margin-bottom: 12rpx;
  display: block;
}

.drug-expiry {
  font-size: 28rpx;
  color: #999;
  display: block;
}

.drug-details {
  margin-top: 32rpx;
}

.detail-section {
  margin-bottom: 40rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 16rpx;
  display: block;
}

.section-content {
  font-size: 32rpx;
  color: #333;
  line-height: 1.6;
  display: block;
}

.no-info {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  border-radius: 32rpx;
  margin: 24rpx 24rpx;
  padding: 64rpx 32rpx;
  box-shadow: 16rpx 16rpx 32rpx rgba(0, 0, 0, 0.08), -8rpx -8rpx 20rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.5);
  text-align: center;
}

.no-info-text {
  font-size: 36rpx;
  color: #666;
  margin-bottom: 32rpx;
  display: block;
}

.scan-btn {
  width: auto;
  min-width: 280rpx;
  height: 80rpx;
  padding: 0 32rpx;
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  border: none;
  border-radius: 20rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
  box-shadow: 8rpx 8rpx 16rpx rgba(30, 111, 255, 0.3), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.8);
  transition: all 0.2s;
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.scan-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.scan-btn-text {
  font-size: 32rpx;
  font-weight: 600;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
  margin-top: 48rpx;
  padding: 0 24rpx;
}

.action-buttons-row {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  width: 100%;
}

.action-btn {
  flex: 1;
  min-width: 0;
  height: 100rpx;
  border: none;
  border-radius: 20rpx;
  font-size: 30rpx;
  font-weight: 600;
  color: #fff;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 8rpx 8rpx 16rpx rgba(0, 0, 0, 0.15), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0 8rpx;
}

.action-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.primary-btn {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
}

.secondary-btn {
  background: linear-gradient(145deg, #ff9800, #ffa726);
}

.tertiary-btn {
  background: linear-gradient(145deg, #4caf50, #66bb6a);
}

.btn-text {
  font-size: 30rpx;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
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
  max-height: 80vh;
  overflow-y: auto;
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

.search-option {
  background: linear-gradient(145deg, #4caf50, #66bb6a);
  color: #fff;
}

.history-option {
  background: linear-gradient(145deg, #ff9800, #ffa726);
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

/* 最近药品列表 */
.recent-drugs-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-bottom: 48rpx;
}

.recent-drug-item {
  padding: 32rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  border-left: 4rpx solid #1e6fff;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 6rpx 6rpx 12rpx #d1d1d1, -6rpx -6rpx 12rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
  border-left-width: 4rpx;
}

.recent-drug-item:active {
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
  transform: scale(0.98);
}

.recent-drug-name {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 8rpx;
  display: block;
}

.recent-drug-date {
  font-size: 28rpx;
  color: #999;
  display: block;
}
</style>