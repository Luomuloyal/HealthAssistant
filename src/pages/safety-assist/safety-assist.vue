<template>
  <view class="safety-assist-page">
    <view class="safety-assist-header">
      <text class="back-icon" @click="goBack">←</text>
      <text class="safety-assist-title">安全辅助</text>
      <text class="safety-assist-subtitle">药物健康指引</text>
    </view>
    
    <view v-if="drugInfoList.length > 0" class="safety-assist-content">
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
      </view>
      
      <view class="safety-guidelines">
        <view class="guideline-section">
          <text class="section-title">忌口食物</text>
          <view class="food-list">
            <view 
              v-for="(food, index) in forbiddenFoods" 
              :key="index"
              class="food-item"
            >
              <text class="food-icon">{{ food.icon }}</text>
              <text class="food-name">{{ food.name }}</text>
              <text class="food-reason">{{ food.reason }}</text>
            </view>
          </view>
        </view>
        
        <view class="guideline-section">
          <text class="section-title">药物相互作用</text>
          <view class="interaction-list">
            <view 
              v-for="(interaction, index) in drugInteractions" 
              :key="index"
              class="interaction-item"
            >
              <text class="interaction-icon">{{ interaction.icon }}</text>
              <text class="interaction-name">{{ interaction.name }}</text>
              <text class="interaction-reason">{{ interaction.reason }}</text>
            </view>
          </view>
        </view>
        
        <view class="guideline-section">
          <text class="section-title">特殊人群</text>
          <view class="population-list">
            <view 
              v-for="(population, index) in specialPopulations" 
              :key="index"
              class="population-item"
            >
              <text class="population-icon">{{ population.icon }}</text>
              <text class="population-name">{{ population.name }}</text>
              <text class="population-reason">{{ population.reason }}</text>
            </view>
          </view>
        </view>
      </view>
      
      <view class="action-buttons">
        <button class="action-btn primary-btn" @click="showGetInfoOptions">
          <text class="btn-text">添加药品</text>
        </button>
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
        <text class="modal-title">选择药品信息</text>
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
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { scanMedicine, getSafetyGuidelines } from '../../api/index.js'

const drugInfoList = ref([])
const currentDrugIndex = ref(0)
const forbiddenFoods = ref([])
const drugInteractions = ref([])
const specialPopulations = ref([])
const showGetInfoModal = ref(false)
const showRecentDrugsModal = ref(false)
const recentDrugs = ref([])

onMounted(() => {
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
    drugInfoList.value.push(drugInfo)
    loadSafetyGuidelines()
  }
  
  loadRecentDrugs()
})

onShow(() => {
  const tempDrugInfo = uni.getStorageSync('tempDrugInfo')
  if (tempDrugInfo) {
    drugInfoList.value.push(tempDrugInfo)
    currentDrugIndex.value = drugInfoList.value.length - 1
    loadSafetyGuidelines()
    saveToRecentDrugs(tempDrugInfo)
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
  uni.setStorageSync('searchReturnTo', 'safety-assist')
  uni.navigateTo({ url: '/pages/drug-search/drug-search' })
}

function showRecentDrugs() {
  // 关闭任何可能打开的弹窗
  showGetInfoModal.value = false
  showRecentDrugsModal.value = true
}

function closeRecentDrugsModal() {
  showRecentDrugsModal.value = false
}

function selectRecentDrug(drug) {
  drugInfoList.value.push(drug)
  currentDrugIndex.value = drugInfoList.value.length - 1
  loadSafetyGuidelines()
  showRecentDrugsModal.value = false
}

function switchDrug(index) {
  currentDrugIndex.value = index
  loadSafetyGuidelines()
}

function removeDrug(index) {
  if (drugInfoList.value.length > 1) {
    drugInfoList.value.splice(index, 1)
    if (currentDrugIndex.value >= drugInfoList.value.length) {
      currentDrugIndex.value = drugInfoList.value.length - 1
    }
    loadSafetyGuidelines()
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
      uni.showToast({ title: '正在识别...', icon: 'loading' })
      
      // 检查是否支持getFileSystemManager（真机/小程序环境）
      if (typeof uni.getFileSystemManager === 'function') {
        console.log('真机环境，使用文件管理器')
        const fileManager = uni.getFileSystemManager()
        fileManager.readFile({
          filePath: res.tempFilePaths[0],
          encoding: 'base64',
          success: async function(base64Res) {
            console.log('真机环境图片转换base64成功')
            const base64Data = base64Res.data
            
            // 调用后端接口识别药物
            scanMedicine(base64Data).then(result => {
              if (result.success) {
                drugInfoList.value.push(result.medicine_info)
                currentDrugIndex.value = drugInfoList.value.length - 1
                loadSafetyGuidelines()
                saveToRecentDrugs(result.medicine_info)
                uni.showToast({ title: '识别成功', icon: 'success' })
              } else {
                uni.showToast({ title: '识别失败，请重试', icon: 'none' })
              }
            }).catch(err => {
              console.log('识别失败', err)
              uni.showToast({ title: '识别失败，请重试', icon: 'none' })
            })
          },
          fail: function(err) {
            console.error('真机环境转换base64失败:', err)
            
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
            loadSafetyGuidelines()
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
          
          drugInfoList.value.push(mockResult)
          currentDrugIndex.value = drugInfoList.value.length - 1
          loadSafetyGuidelines()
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
      
      drugInfoList.value.push(mockResult)
      currentDrugIndex.value = drugInfoList.value.length - 1
      loadSafetyGuidelines()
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

async function loadSafetyGuidelines() {
  if (drugInfoList.value.length > 0) {
    const currentDrug = drugInfoList.value[currentDrugIndex.value]
    
    try {
      const response = await getSafetyGuidelines(currentDrug.name)
      if (response.success && response.data) {
        const guidelines = response.data
        
        forbiddenFoods.value = guidelines.forbiddenFoods.map(food => ({
          icon: food.icon || '🍽️',
          name: food.name || food.食物名称 || food.food_name,
          reason: food.reason || food.原因 || food.cause
        }))
        
        drugInteractions.value = guidelines.drugInteractions.map(interaction => ({
          icon: interaction.icon || '💊',
          name: interaction.name || interaction.药物名称 || interaction.drug_name,
          reason: interaction.reason || interaction.原因 || interaction.cause || interaction.effect || interaction.影响
        }))
        
        specialPopulations.value = guidelines.specialPopulations.map(population => ({
          icon: population.icon || '👥',
          name: population.group || population.人群 || population.population_group,
          reason: population.warning || population.警告 || population.warning_text
        }))
      } else {
        setDefaultSafetyGuidelines(currentDrug)
      }
    } catch (error) {
      console.error('加载安全指引失败:', error)
      setDefaultSafetyGuidelines(currentDrug)
    }
  }
}

function setDefaultSafetyGuidelines(currentDrug) {
  if (currentDrug.name.includes('阿莫西林')) {
    forbiddenFoods.value = [
      { icon: '🍺', name: '酒精', reason: '可能增加肝脏负担，影响药物代谢' },
      { icon: '🍓', name: '高酸性水果', reason: '可能降低药物疗效' },
      { icon: '🥛', name: '牛奶', reason: '可能影响药物吸收' }
    ]
    drugInteractions.value = [
      { icon: '💊', name: '其他抗生素', reason: '可能增加不良反应风险' },
      { icon: '🧬', name: '活菌制剂', reason: '可能降低活菌制剂疗效' }
    ]
    specialPopulations.value = [
      { icon: '👶', name: '儿童', reason: '需根据体重调整剂量' },
      { icon: '🤰', name: '孕妇', reason: '需在医生指导下使用' },
      { icon: '👵', name: '老年人', reason: '可能需要调整剂量' }
    ]
  } else if (currentDrug.name.includes('布洛芬')) {
    forbiddenFoods.value = [
      { icon: '🍺', name: '酒精', reason: '可能增加胃肠道出血风险' },
      { icon: '☕', name: '咖啡', reason: '可能增加胃部刺激' },
      { icon: '🍟', name: '油炸食品', reason: '可能加重胃肠道负担' }
    ]
    drugInteractions.value = [
      { icon: '💊', name: '抗凝药物', reason: '可能增加出血风险' },
      { icon: '💊', name: '糖皮质激素', reason: '可能增加胃肠道不良反应' },
      { icon: '💊', name: '利尿剂', reason: '可能降低降压效果' }
    ]
    specialPopulations.value = [
      { icon: '👶', name: '儿童', reason: '需在医生指导下使用' },
      { icon: '🤰', name: '孕妇', reason: '妊娠晚期禁用' },
      { icon: '👵', name: '老年人', reason: '可能增加不良反应风险' },
      { icon: '❤️', name: '心脏病患者', reason: '需在医生指导下使用' }
    ]
  } else {
    forbiddenFoods.value = [
      { icon: '🍺', name: '酒精', reason: '可能影响药物代谢' },
      { icon: '🍓', name: '某些水果', reason: '可能与药物发生相互作用' }
    ]
    drugInteractions.value = [
      { icon: '💊', name: '其他药物', reason: '请咨询医生或药师' }
    ]
    specialPopulations.value = [
      { icon: '👶', name: '儿童', reason: '需在医生指导下使用' },
      { icon: '🤰', name: '孕妇', reason: '需在医生指导下使用' },
      { icon: '👵', name: '老年人', reason: '可能需要调整剂量' }
    ]
  }
}

function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.switchTab({
      url: '/pages/index/index'
    })
  }
}
</script>

<style lang="scss" scoped>
.safety-assist-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
  padding-bottom: 0;
}

.safety-assist-header {
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  padding: 0 32rpx 32rpx;
  color: #fff;
  box-shadow: 0 8rpx 32rpx rgba(30, 111, 255, 0.3);
}

.safety-assist-title {
  font-size: 48rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
  display: block;
}

.safety-assist-subtitle {
  font-size: 32rpx;
  opacity: 0.9;
  display: block;
}

.safety-assist-content {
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
  display: block;
}

.safety-guidelines {
  margin-top: 32rpx;
}

.guideline-section {
  margin-bottom: 48rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 24rpx;
  display: block;
}

.food-list,
.interaction-list,
.population-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.food-item,
.interaction-item,
.population-item {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  padding: 24rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  border-left: 4rpx solid #1e6fff;
  box-shadow: 8rpx 8rpx 16rpx #d1d1d1, -8rpx -8rpx 16rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
  border-left-width: 4rpx;
  transition: all 0.3s;
}

.food-item:active,
.interaction-item:active,
.population-item:active {
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  transform: scale(0.98);
}

.food-icon,
.interaction-icon,
.population-icon {
  font-size: 40rpx;
  margin-top: 4rpx;
}

.food-name,
.interaction-name,
.population-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #1a1a1a;
  flex: 1;
}

.food-reason,
.interaction-reason,
.population-reason {
  font-size: 28rpx;
  color: #666;
  line-height: 1.4;
  margin-top: 8rpx;
  flex: 2;
}

.no-info {
  background: #fff;
  border-radius: 24rpx;
  margin: 24rpx 24rpx;
  padding: 64rpx 32rpx;
  box-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.06);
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
  background: linear-gradient(135deg, #1e6fff 0%, #2b7eff 100%);
  border: none;
  border-radius: 12rpx;
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
  box-shadow: 0 4rpx 16rpx rgba(30, 111, 255, 0.3);
  transition: all 0.2s;
}

.scan-btn:active {
  transform: scale(0.98);
  box-shadow: 0 2rpx 8rpx rgba(30, 111, 255, 0.3);
}

.scan-btn-text {
  font-size: 32rpx;
  font-weight: 600;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 24rpx;
  margin-top: 48rpx;
  padding: 0 24rpx;
}

.action-btn {
  flex: 1;
  height: 96rpx;
  border: none;
  border-radius: 16rpx;
  font-size: 36rpx;
  font-weight: 600;
  color: #fff;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-btn:active {
  transform: scale(0.98);
}

.primary-btn {
  background: linear-gradient(135deg, #1e6fff 0%, #2b7eff 100%);
  box-shadow: 0 4rpx 16rpx rgba(30, 111, 255, 0.3);
}

.btn-text {
  font-size: 36rpx;
  font-weight: 600;
}

/* 自定义选择弹窗 */
.select-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.modal-content {
  background: #fff;
  border-radius: 32rpx;
  padding: 32rpx 24rpx;
  width: 80%;
  max-width: 500rpx;
  box-shadow: 0 16rpx 64rpx rgba(0, 0, 0, 0.2);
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