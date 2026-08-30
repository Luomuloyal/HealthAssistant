<template>
  <view class="drug-search-page">
    <view class="search-header">
      <view class="header-left">
        <text class="back-icon" @click="goBack">←</text>
      </view>
      <view class="search-bar">
        <text class="search-icon">🔍</text>
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="请输入药物名称" 
          class="search-input"
          @input="handleSearch"
          @confirm="handleSearchConfirm"
        />
        <text v-if="searchQuery" class="clear-icon" @click="clearSearch">✕</text>
      </view>
      <view class="search-btn" @click="handleSearchConfirm">
        <text class="search-btn-text">搜索</text>
      </view>
    </view>
    
    <view class="search-content">
      <!-- 我的药品列表 -->
      <view v-if="isMyDrugsMode" class="my-drugs-section">
        <text class="section-title">我的药品</text>
        <view class="my-drugs-list">
          <view 
            v-for="(drug, index) in myDrugs" 
            :key="index"
            class="my-drug-item"
          >
            <view class="drug-content">
              <text class="drug-icon">💊</text>
              <text class="drug-name">{{ drug.name }}</text>
              <text v-if="drug.manufacturer" class="drug-manufacturer">{{ drug.manufacturer }}</text>
            </view>
            <view class="drug-actions">
              <view class="delete-btn" @click="removeFromMyDrugs(drug.name)">
                <text class="delete-btn-text">删除</text>
              </view>
            </view>
          </view>
        </view>
        <view v-if="myDrugs.length === 0" class="empty-state">
          <text class="empty-text">暂无药品</text>
          <text class="empty-hint">从搜索结果中添加药品</text>
        </view>
      </view>
      
      <!-- 搜索历史 -->
      <view v-if="!isMyDrugsMode && searchHistory.length > 0" class="history-section">
        <view class="section-header">
          <text class="section-title">搜索历史</text>
          <text class="clear-history" @click="clearHistory">清空</text>
        </view>
        <view class="history-tags">
          <view 
            v-for="(item, index) in searchHistory" 
            :key="index"
            class="history-tag"
            @click="searchHistoryItem(item)"
          >
            <text>{{ item }}</text>
          </view>
        </view>
      </view>
      
      <!-- 常用药物 -->
      <view v-if="!searchQuery" class="common-drugs-section">
        <text class="section-title">常用药物</text>
        <view class="common-drugs">
          <view 
            v-for="(drug, index) in commonDrugs" 
            :key="index"
            class="common-drug-item"
          >
            <view class="drug-content" @click="selectDrug(drug.name)">
              <text class="drug-icon">{{ drug.icon }}</text>
              <text class="drug-name">{{ drug.name }}</text>
              <text class="drug-desc">{{ drug.desc }}</text>
            </view>
            <view class="drug-actions">
              <view class="add-btn" @click="addToMyMedicines(drug.name)">
                <text class="add-btn-text">添加</text>
              </view>
            </view>
          </view>
        </view>
      </view>
      
      <!-- 搜索结果 -->
      <view v-if="searchResults.length > 0" class="search-results-section">
        <text class="section-title">搜索结果</text>
        <view class="search-results">
          <view 
            v-for="(result, index) in searchResults" 
            :key="index"
            class="search-result-item"
          >
            <view class="result-content" @click="selectDrug(result.name)">
              <text class="result-name">{{ result.name }}</text>
              <text v-if="result.manufacturer" class="result-manufacturer">{{ result.manufacturer }}</text>
              <text v-if="result.isbn" class="result-isbn">ISBN: {{ result.isbn }}</text>
            </view>
            <view class="result-actions">
              <view class="add-btn" @click="addToMyMedicines(result.name)">
                <text class="add-btn-text">添加到我的药品</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onShow, onLoad } from '@dcloudio/uni-app'
import { searchDrug } from '../../api/index.js'

const searchQuery = ref('')
const searchHistory = ref([])
const searchResults = ref([])
const returnTo = ref('')
const isMyDrugsMode = ref(false)
const myDrugs = ref([])

const commonDrugs = ref([
  { icon: '💊', name: '布洛芬缓释胶囊', desc: '止痛药' },
  { icon: '🧠', name: '对乙酰氨基酚片', desc: '退烧药' },
  { icon: '🌬️', name: '感冒灵颗粒', desc: '感冒药' },
  { icon: '🌡️', name: '复方氨酚烷胺片', desc: '感冒药' },
  { icon: '🦠', name: '连花清瘟胶囊', desc: '感冒药' },
  { icon: '🌡️', name: '阿司匹林肠溶片', desc: '止痛药' },
  { icon: '🦠', name: '阿莫西林胶囊', desc: '抗生素' },
  { icon: '🩸', name: '头孢拉定胶囊', desc: '抗生素' },
  { icon: '🩸', name: '头孢克肟分散片', desc: '抗生素' },
  { icon: '🌡️', name: '左氧氟沙星片', desc: '抗生素' },
  { icon: '🦠', name: '奥司他韦胶囊', desc: '抗病毒药' },
  { icon: '🦠', name: '利巴韦林颗粒', desc: '抗病毒药' },
  { icon: '🦠', name: '阿昔洛韦片', desc: '抗病毒药' },
  { icon: '🌡️', name: '奥美拉唑肠溶胶囊', desc: '胃药' },
  { icon: '🌡️', name: '雷贝拉唑钠肠溶片', desc: '胃药' },
  { icon: '🌡️', name: '法莫替丁片', desc: '胃药' },
  { icon: '🌡️', name: '多潘立酮片', desc: '胃药' },
  { icon: '🩸', name: '硝苯地平缓释片', desc: '降压药' },
  { icon: '🩸', name: '氨氯地平片', desc: '降压药' },
  { icon: '🩸', name: '缬沙坦胶囊', desc: '降压药' },
  { icon: '📋', name: '格列美脲片', desc: '降糖药' },
  { icon: '📋', name: '二甲双胍片', desc: '降糖药' },
  { icon: '📋', name: '阿卡波糖片', desc: '降糖药' },
  { icon: '🌡️', name: '蒙脱石散', desc: '止泻药' },
  { icon: '🌡️', name: '双歧杆菌三联活菌胶囊', desc: '益生菌' },
  { icon: '🦠', name: '氯雷他定片', desc: '抗过敏药' },
  { icon: '🦠', name: '西替利嗪片', desc: '抗过敏药' },
  { icon: '🦠', name: '地氯雷他定片', desc: '抗过敏药' },
  { icon: '🦠', name: '孟鲁司特钠片', desc: '抗过敏药' }
])

const mockDrugDatabase = ref([
  { name: '布洛芬缓释胶囊', manufacturer: '中美天津史克制药有限公司', approvalNumber: '国药准字H20013062', dosage: '0.3g*24粒', usage: '口服，一次1粒，一日2次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '少数病人可出现恶心、呕吐、胃烧灼感或轻度消化不良、胃肠道溃疡及出血、转氨酶升高、头痛、头晕、耳鸣、视力模糊等', components: '布洛芬', indications: '用于缓解轻至中度疼痛如：头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。也用于普通感冒或流行性感冒引起的发热。', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '对乙酰氨基酚片', manufacturer: '中美天津史克制药有限公司', approvalNumber: '国药准字H20013063', dosage: '0.5g*20片', usage: '口服，一次1-2片，一日3次', warning: '对本品过敏者禁用，严重肝肾功能不全者禁用', contraindications: '对本品过敏者禁用，严重肝肾功能不全者禁用', adverse_reactions: '偶见皮疹、荨麻疹、药热及粒细胞减少', components: '对乙酰氨基酚', indications: '用于普通感冒或流行性感冒引起的发热，也用于缓解轻至中度疼痛如头痛、关节痛、偏头痛、牙痛、肌肉痛、神经痛、痛经。', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '阿司匹林肠溶片', manufacturer: '拜耳医药保健有限公司', approvalNumber: '国药准字J20171021', dosage: '100mg*30片', usage: '口服，一次1片，一日1次', warning: '对本品过敏者禁用，活动性溃疡病或其他原因引起的消化道出血者禁用', contraindications: '对本品过敏者禁用，活动性溃疡病或其他原因引起的消化道出血者禁用', adverse_reactions: '较常见的有恶心、呕吐、上腹部不适或疼痛等', components: '阿司匹林', indications: '用于预防暂时性脑缺血发作、心肌梗死、心房颤动、人工心脏瓣膜、动静脉瘘或其他手术后的血栓形成', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '感冒灵颗粒', manufacturer: '华润三九医药股份有限公司', approvalNumber: '国药准字Z44023485', dosage: '10g*9袋', usage: '开水冲服，一次10g，一日2次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '偶见皮疹、荨麻疹、药热及粒细胞减少', components: '三叉苦、金盏银盘、野菊花、岗梅、薄荷油', indications: '用于感冒引起的头痛、发热、鼻塞、流涕、咽痛', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '复方氨酚烷胺片', manufacturer: '吉林敖东药业集团股份有限公司', approvalNumber: '国药准字H22025156', dosage: '10片', usage: '口服，一次1片，一日2次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '有时有轻度头晕、乏力、恶心、上腹不适、口干、食欲缺乏和皮疹等', components: '对乙酰氨基酚、盐酸金刚烷胺、马来酸氯苯那敏、人工牛黄', indications: '用于缓解普通感冒及流行性感冒引起的发热、头痛、四肢酸痛、打喷嚏、流鼻涕、鼻塞、咽痛等症状', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '连花清瘟胶囊', manufacturer: '石家庄以岭药业股份有限公司', approvalNumber: '国药准字Z20040063', dosage: '0.35g*24粒', usage: '口服，一次4粒，一日3次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '偶见皮疹、恶心、腹泻等', components: '连翘、金银花、炙麻黄、炒苦杏仁、石膏、板蓝根、绵马贯众、鱼腥草、广藿香、大黄、红景天、薄荷脑、甘草', indications: '用于治疗流行性感冒属热毒袭肺证，症见发热、恶寒、肌肉酸痛、鼻塞流涕、咳嗽、头痛、咽干咽痛、舌偏红、苔黄或黄腻等', storage: '密封，在干燥处保存', validity: '30个月' },
  { name: '阿莫西林胶囊', manufacturer: '哈药集团制药总厂', approvalNumber: '国药准字H23020956', dosage: '0.25g*24粒', usage: '口服，一次0.5g，一日3次', warning: '对青霉素过敏者禁用', contraindications: '对青霉素过敏者禁用', adverse_reactions: '恶心、呕吐、腹泻及假膜性肠炎等', components: '阿莫西林', indications: '适用于敏感菌所致的呼吸道感染、泌尿生殖道感染、皮肤软组织感染等', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '头孢拉定胶囊', manufacturer: '上海医药集团股份有限公司', approvalNumber: '国药准字H31020073', dosage: '0.25g*24粒', usage: '口服，一次0.5g，一日4次', warning: '对头孢菌素类抗生素过敏者禁用', contraindications: '对头孢菌素类抗生素过敏者禁用', adverse_reactions: '恶心、呕吐、腹泻和上腹部不适等', components: '头孢拉定', indications: '适用于敏感菌所致的急性咽炎、扁桃体炎、中耳炎、支气管炎、肺炎等', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '头孢克肟分散片', manufacturer: '广州白云山医药集团股份有限公司', approvalNumber: '国药准字H20080488', dosage: '0.1g*6片', usage: '口服，一次0.1g，一日2次', warning: '对头孢菌素类抗生素过敏者禁用', contraindications: '对头孢菌素类抗生素过敏者禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '头孢克肟', indications: '适用于敏感菌所致的呼吸道感染、泌尿系统感染、胆道感染等', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '左氧氟沙星片', manufacturer: '第一三共制药(北京)有限公司', approvalNumber: '国药准字H20040091', dosage: '0.1g*6片', usage: '口服，一次0.1g，一日2次', warning: '对喹诺酮类药物过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对喹诺酮类药物过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '恶心、呕吐、腹部不适、腹泻等', components: '左氧氟沙星', indications: '适用于敏感细菌所引起的轻、中度感染', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '莫西沙星片', manufacturer: '拜耳医药保健有限公司', approvalNumber: '国药准字J20150015', dosage: '0.4g*3片', usage: '口服，一次0.4g，一日1次', warning: '对喹诺酮类药物过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对喹诺酮类药物过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '恶心、呕吐、腹部不适、腹泻等', components: '莫西沙星', indications: '用于治疗成人敏感细菌所引起的感染', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '奥司他韦胶囊', manufacturer: '罗氏制药有限公司', approvalNumber: '国药准字J20090076', dosage: '75mg*10粒', usage: '口服，一次75mg，一日2次', warning: '对本品过敏者禁用', contraindications: '对本品过敏者禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '磷酸奥司他韦', indications: '用于成人和1岁及1岁以上儿童的甲型和乙型流感治疗', storage: '密封，在干燥处保存', validity: '60个月' },
  { name: '利巴韦林颗粒', manufacturer: '四川科伦药业股份有限公司', approvalNumber: '国药准字H20033261', dosage: '50mg*12袋', usage: '口服，一次50mg，一日3次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '利巴韦林', indications: '用于呼吸道合胞病毒引起的病毒性肺炎与支气管炎', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '阿昔洛韦片', manufacturer: '浙江医药股份有限公司新昌制药厂', approvalNumber: '国药准字H20033255', dosage: '0.2g*24片', usage: '口服，一次0.2g，一日5次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '恶心、呕吐、腹泻等', components: '阿昔洛韦', indications: '用于单纯疱疹病毒感染', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '更昔洛韦胶囊', manufacturer: '湖北华中药业有限公司', approvalNumber: '国药准字H20053478', dosage: '0.25g*24粒', usage: '口服，一次0.25g，一日3次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '更昔洛韦', indications: '用于免疫损伤患者巨细胞病毒感染', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '奥美拉唑肠溶胶囊', manufacturer: '阿斯利康制药有限公司', approvalNumber: '国药准字H20046379', dosage: '20mg*14粒', usage: '口服，一次20mg，一日1次', warning: '对本品过敏者禁用，严重肾功能不全者禁用', contraindications: '对本品过敏者禁用，严重肾功能不全者禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '奥美拉唑', indications: '用于胃溃疡、十二指肠溃疡、应激性溃疡、反流性食管炎', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '雷贝拉唑钠肠溶片', manufacturer: '江苏豪森药业集团有限公司', approvalNumber: '国药准字H20040716', dosage: '10mg*7片', usage: '口服，一次10mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '雷贝拉唑钠', indications: '用于胃溃疡、十二指肠溃疡、反流性食管炎', storage: '密封，在干燥处保存', validity: '24个月' },
  { name: '法莫替丁片', manufacturer: '天津力生制药股份有限公司', approvalNumber: '国药准字H12020467', dosage: '20mg*24片', usage: '口服，一次20mg，一日2次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '恶心、呕吐、腹泻等', components: '法莫替丁', indications: '用于胃溃疡、十二指肠溃疡、反流性食管炎', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '硝苯地平缓释片', manufacturer: '拜耳医药保健有限公司', approvalNumber: '国药准字J20080091', dosage: '30mg*7片', usage: '口服，一次30mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '面部潮红、头痛、心悸、踝部水肿等', components: '硝苯地平', indications: '用于高血压、心绞痛', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '氨氯地平片', manufacturer: '辉瑞制药有限公司', approvalNumber: '国药准字H20093650', dosage: '5mg*7片', usage: '口服，一次5mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '面部潮红、头痛、心悸、踝部水肿等', components: '苯磺酸氨氯地平', indications: '用于高血压、心绞痛', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '缬沙坦胶囊', manufacturer: '北京诺华制药有限公司', approvalNumber: '国药准字H20040217', dosage: '80mg*7粒', usage: '口服，一次80mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '面部潮红、头痛、心悸、踝部水肿等', components: '缬沙坦', indications: '用于高血压', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '格列美脲片', manufacturer: '赛诺菲(杭州)制药有限公司', approvalNumber: '国药准字J20040061', dosage: '2mg*15片', usage: '口服，一次2mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '低血糖、恶心、呕吐等', components: '格列美脲', indications: '用于2型糖尿病', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '二甲双胍片', manufacturer: '中美上海施贵宝制药有限公司', approvalNumber: '国药准字H20023370', dosage: '0.5g*24片', usage: '口服，一次0.5g，一日2-3次', warning: '对本品过敏者禁用，严重肾功能不全者禁用', contraindications: '对本品过敏者禁用，严重肾功能不全者禁用', adverse_reactions: '恶心、呕吐、腹泻等', components: '盐酸二甲双胍', indications: '用于2型糖尿病', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '阿卡波糖片', manufacturer: '拜耳医药保健有限公司', approvalNumber: '国药准字H20020202', dosage: '50mg*30片', usage: '口服，一次50mg，一日3次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女禁用', adverse_reactions: '腹胀、腹泻、排气增多等', components: '阿卡波糖', indications: '用于2型糖尿病', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '蒙脱石散', manufacturer: '博福-益普生(天津)制药有限公司', approvalNumber: '国药准字H20000690', dosage: '3g*10袋', usage: '口服，一次1袋，一日3次', warning: '对本品过敏者禁用', contraindications: '对本品过敏者禁用', adverse_reactions: '偶见便秘', components: '蒙脱石', indications: '用于成人及儿童急、慢性腹泻', storage: '密封，在干燥处保存', validity: '48个月' },
  { name: '双歧杆菌三联活菌胶囊', manufacturer: '上海信谊药厂有限公司', approvalNumber: '国药准字S10950032', dosage: '0.21g*24粒', usage: '口服，一次2粒，一日3次', warning: '对本品过敏者禁用', contraindications: '对本品过敏者禁用', adverse_reactions: '偶见便秘', components: '长型双歧杆菌、嗜酸乳杆菌、粪肠球菌', indications: '用于肠道菌群失调引起的腹泻和腹胀', storage: '密封，在2-8℃保存', validity: '24个月' },
  { name: '多潘立酮片', manufacturer: '西安杨森制药有限公司', approvalNumber: '国药准字H10910003', dosage: '10mg*30片', usage: '口服，一次10mg，一日3次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '偶见口干、头痛、嗜睡等', components: '多潘立酮', indications: '用于消化不良、腹胀、嗳气、恶心、呕吐', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '氯雷他定片', manufacturer: '上海先灵葆雅制药有限公司', approvalNumber: '国药准字H10970410', dosage: '10mg*6片', usage: '口服，一次10mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '乏力、头痛、嗜睡等', components: '氯雷他定', indications: '用于过敏性鼻炎、慢性荨麻疹', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '西替利嗪片', manufacturer: 'UCB Pharma S.A.', approvalNumber: '国药准字J20080050', dosage: '10mg*5片', usage: '口服，一次10mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '乏力、头痛、嗜睡等', components: '盐酸西替利嗪', indications: '用于过敏性鼻炎、慢性荨麻疹', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '地氯雷他定片', manufacturer: '默沙东(中国)投资有限公司', approvalNumber: '国药准字J20080080', dosage: '5mg*5片', usage: '口服，一次5mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '乏力、头痛、嗜睡等', components: '地氯雷他定', indications: '用于过敏性鼻炎、慢性荨麻疹', storage: '密封，在干燥处保存', validity: '36个月' },
  { name: '孟鲁司特钠片', manufacturer: '默沙东(中国)投资有限公司', approvalNumber: '国药准字J20070002', dosage: '10mg*5片', usage: '口服，一次10mg，一日1次', warning: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', contraindications: '对本品过敏者禁用，孕妇及哺乳期妇女慎用', adverse_reactions: '腹痛、头痛等', components: '孟鲁司特钠', indications: '用于哮喘和过敏性鼻炎', storage: '密封，在干燥处保存', validity: '36个月' }
])

onLoad((options) => {
  if (options.type === 'my-drugs') {
    isMyDrugsMode.value = true
    loadMyDrugs()
  }
})

onMounted(() => {
  if (!isMyDrugsMode.value) {
    const history = uni.getStorageSync('drugSearchHistory')
    if (history) {
      searchHistory.value = history
    }
  }
})

onShow(() => {
  if (!isMyDrugsMode.value) {
    const searchReturnTo = uni.getStorageSync('searchReturnTo')
    if (searchReturnTo) {
      returnTo.value = searchReturnTo
    }
  } else {
    loadMyDrugs()
  }
})

function loadMyDrugs() {
  const savedDrugs = uni.getStorageSync('myDrugs') || []
  myDrugs.value = savedDrugs
  console.log('加载我的药品:', myDrugs.value)
}

function removeFromMyDrugs(drugName) {
  myDrugs.value = myDrugs.value.filter(drug => drug.name !== drugName)
  uni.setStorageSync('myDrugs', myDrugs.value)
  uni.showToast({ title: '已删除', icon: 'success' })
}

async function handleSearch() {
  if (searchQuery.value.trim()) {
    try {
      console.log('开始搜索:', searchQuery.value)
      const response = await searchDrug(searchQuery.value)
      console.log('API响应:', response)
      
      if (response.success && response.data) {
        console.log('搜索结果数量:', response.data.length)
        console.log('第一条结果:', response.data[0])
        searchResults.value = response.data
      } else {
        console.log('搜索失败或无结果，使用模拟数据')
        searchResults.value = mockDrugDatabase.value.filter(drug => 
          drug.name.toLowerCase().includes(searchQuery.value.toLowerCase())
        )
      }
    } catch (error) {
      console.error('搜索失败:', error)
      console.log('使用模拟数据')
      searchResults.value = mockDrugDatabase.value.filter(drug => 
        drug.name.toLowerCase().includes(searchQuery.value.toLowerCase())
      )
    }
  } else {
    searchResults.value = []
  }
}

async function handleSearchConfirm() {
  if (searchQuery.value.trim()) {
    try {
      uni.showLoading({ title: '搜索中...' })
      const response = await searchDrug(searchQuery.value)
      uni.hideLoading()
      
      if (response.success && response.data && response.data.length > 0) {
        searchResults.value = response.data
        selectDrug(response.data[0].name)
      } else {
        console.log('API搜索无结果，使用模拟数据')
        const mockResults = mockDrugDatabase.value.filter(drug => 
          drug.name.toLowerCase().includes(searchQuery.value.toLowerCase())
        )
        if (mockResults.length > 0) {
          searchResults.value = mockResults
          selectDrug(mockResults[0].name)
        } else {
          uni.showToast({ title: '未找到相关药物', icon: 'none' })
        }
      }
    } catch (error) {
      uni.hideLoading()
      console.error('搜索失败:', error)
      console.log('使用模拟数据')
      const mockResults = mockDrugDatabase.value.filter(drug => 
        drug.name.toLowerCase().includes(searchQuery.value.toLowerCase())
      )
      if (mockResults.length > 0) {
        searchResults.value = mockResults
        selectDrug(mockResults[0].name)
      } else {
        uni.showToast({ title: '未找到相关药物', icon: 'none' })
      }
    }
  } else {
    uni.showToast({ title: '请输入药物名称', icon: 'none' })
  }
}

function clearSearch() {
  searchQuery.value = ''
  searchResults.value = []
}

function clearHistory() {
  searchHistory.value = []
  uni.setStorageSync('drugSearchHistory', [])
}

async function searchHistoryItem(item) {
  searchQuery.value = item
  await handleSearch()
}

function selectDrug(drugName) {
  if (!searchHistory.value.includes(drugName)) {
    searchHistory.value.unshift(drugName)
    if (searchHistory.value.length > 10) {
      searchHistory.value = searchHistory.value.slice(0, 10)
    }
    uni.setStorageSync('drugSearchHistory', searchHistory.value)
  }
  
  let drugInfo = searchResults.value.find(drug => drug.name === drugName)
  
  if (!drugInfo) {
    drugInfo = {
      name: drugName,
      manufacturer: '云南白药集团',
      expiry_date: '2026-12-01',
      usage: '请参考药品说明书',
      warning: '请参考药品说明书'
    }
  } else {
    drugInfo = { ...drugInfo }
    
    if (!drugInfo.usage) {
      drugInfo.usage = '请参考药品说明书'
    }
    if (!drugInfo.warning) {
      drugInfo.warning = '请参考药品说明书'
    }
    if (!drugInfo.composition) {
      drugInfo.composition = '请参考药品说明书'
    }
    if (!drugInfo.indications) {
      drugInfo.indications = '请参考药品说明书'
    }
    if (!drugInfo.side_effects) {
      drugInfo.side_effects = '请参考药品说明书'
    }
  }
  
  uni.showToast({ title: '已选择', icon: 'success' })
  
  if (returnTo.value === 'drug-info') {
    uni.setStorageSync('tempDrugInfo', drugInfo)
    uni.redirectTo({ url: '/pages/drug-info/drug-info' })
  } else if (returnTo.value === 'safety-assist') {
    uni.setStorageSync('tempDrugInfo', drugInfo)
    uni.redirectTo({ url: '/pages/safety-assist/safety-assist' })
  } else {
    uni.redirectTo({
      url: `/pages/drug-info/drug-info?drugInfo=${encodeURIComponent(JSON.stringify(drugInfo))}`
    })
  }
}

function saveToRecentDrugs(drug) {
  let recentDrugs = uni.getStorageSync('recentDrugs') || []
  const newDrug = {
    ...drug,
    date: new Date().toLocaleDateString()
  }
  
  const existingIndex = recentDrugs.findIndex(item => item.name === drug.name)
  if (existingIndex !== -1) {
    recentDrugs.splice(existingIndex, 1)
  }
  
  recentDrugs.unshift(newDrug)
  
  if (recentDrugs.length > 10) {
    recentDrugs = recentDrugs.slice(0, 10)
  }
  
  uni.setStorageSync('recentDrugs', recentDrugs)
}

function addToMyMedicines(drugName) {
  // 从搜索结果中查找完整的药品信息
  const drugInfo = searchResults.value.find(drug => drug.name === drugName)
  
  let drugToAdd
  if (drugInfo) {
    // 使用搜索结果中的完整信息
    drugToAdd = {
      name: drugInfo.name,
      manufacturer: drugInfo.manufacturer || '未知厂家',
      isbn: drugInfo.isbn || '',
      standard_codes: drugInfo.standard_codes || [],
      expiry_date: drugInfo.expiry_date || '请参考药品说明书',
      usage: drugInfo.usage || '请参考药品说明书',
      warning: drugInfo.warning || '请参考药品说明书',
      composition: drugInfo.composition || '请参考药品说明书',
      indications: drugInfo.indications || '请参考药品说明书',
      side_effects: drugInfo.side_effects || '请参考药品说明书'
    }
  } else {
    // 使用默认信息
    drugToAdd = {
      name: drugName,
      manufacturer: '云南白药集团',
      expiry_date: '2026-12-01',
      usage: '请参考药品说明书',
      warning: '请参考药品说明书',
      composition: '请参考药品说明书',
      indications: '请参考药品说明书',
      side_effects: '请参考药品说明书'
    }
  }
  
  // 保存到我的药品
  const savedDrugs = uni.getStorageSync('myDrugs') || []
  
  // 检查是否已存在
  const existingIndex = savedDrugs.findIndex(drug => drug.name === drugName)
  if (existingIndex !== -1) {
    // 已存在，更新信息
    savedDrugs[existingIndex] = drugToAdd
    uni.showToast({ 
      title: '已更新', 
      icon: 'success' 
    })
  } else {
    // 不存在，添加新药品
    savedDrugs.push(drugToAdd)
    uni.showToast({ 
      title: '已添加', 
      icon: 'success' 
    })
  }
  
  uni.setStorageSync('myDrugs', savedDrugs)
  
  // 同时保存到最近药品
  saveToRecentDrugs(drugToAdd)
}

function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    // 如果页面栈中有多个页面，返回上一个页面
    uni.navigateBack()
  } else {
    // 如果页面栈中只有一个页面，切换到首页
    uni.switchTab({
      url: '/pages/index/index'
    })
  }
}
</script>

<style lang="scss" scoped>
.drug-search-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #e8ecf3 0%, #f0f4f8 100%);
}

.search-header {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(20rpx);
  -webkit-backdrop-filter: blur(20rpx);
  padding: 20rpx 32rpx;
  box-shadow: 0 8rpx 32rpx rgba(0, 0, 0, 0.08);
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  border-bottom: 1rpx solid rgba(255, 255, 255, 0.3);
}

.header-left {
  margin-right: 24rpx;
}

.back-icon {
  font-size: 48rpx;
  color: #333;
  cursor: pointer;
}

.search-bar {
  display: flex;
  align-items: center;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  padding: 0 24rpx;
  height: 80rpx;
  flex: 1;
  box-shadow: inset 4rpx 4rpx 8rpx #d1d1d1, inset -4rpx -4rpx 8rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.search-btn {
  margin-left: 16rpx;
  padding: 0 32rpx;
  height: 80rpx;
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 8rpx 8rpx 16rpx rgba(30, 111, 255, 0.3), -4rpx -4rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.search-btn:active {
  box-shadow: inset 4rpx 4rpx 8rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.search-btn-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #fff;
}

.search-icon {
  font-size: 40rpx;
  margin-right: 16rpx;
  color: #999;
}

.search-input {
  flex: 1;
  font-size: 32rpx;
  color: #333;
  height: 100%;
}

.clear-icon {
  font-size: 32rpx;
  color: #999;
  margin-left: 16rpx;
  cursor: pointer;
}

.search-content {
  padding: 32rpx;
}

.history-section,
.common-drugs-section,
.search-results-section {
  margin-bottom: 48rpx;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 24rpx;
  display: block;
}

.clear-history {
  font-size: 28rpx;
  color: #1e6fff;
  cursor: pointer;
}

.history-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.history-tag {
  padding: 16rpx 24rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 16rpx;
  font-size: 28rpx;
  color: #666;
  box-shadow: 6rpx 6rpx 12rpx #d1d1d1, -6rpx -6rpx 12rpx #ffffff;
  cursor: pointer;
  transition: all 0.2s;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.history-tag:active {
  box-shadow: inset 3rpx 3rpx 6rpx #d1d1d1, inset -3rpx -3rpx 6rpx #ffffff;
  transform: scale(0.98);
}

.common-drugs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24rpx;
}

.common-drug-item {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 24rpx;
  padding: 24rpx;
  display: flex;
  flex-direction: column;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  cursor: pointer;
  transition: all 0.2s;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.common-drug-item:active {
  box-shadow: inset 6rpx 6rpx 12rpx #d1d1d1, inset -6rpx -6rpx 12rpx #ffffff;
  transform: scale(0.98);
}

.drug-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16rpx;
}

.drug-actions {
  display: flex;
  justify-content: center;
}

.drug-icon {
  font-size: 64rpx;
  margin-bottom: 16rpx;
}

.drug-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 8rpx;
  text-align: center;
}

.drug-desc {
  font-size: 24rpx;
  color: #999;
  text-align: center;
}

.search-results {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 24rpx;
  overflow: hidden;
  box-shadow: 12rpx 12rpx 24rpx #d1d1d1, -12rpx -12rpx 24rpx #ffffff;
  border: 1rpx solid rgba(255, 255, 255, 0.5);
}

.search-result-item {
  padding: 32rpx;
  border-bottom: 1rpx solid rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.2s;
}

.search-result-item:last-child {
  border-bottom: none;
}

.search-result-item:active {
  background: rgba(30, 111, 255, 0.05);
}

.result-content {
  flex: 1;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.result-name {
  font-size: 32rpx;
  color: #333;
  font-weight: 600;
}

.result-manufacturer {
  font-size: 24rpx;
  color: #666;
}

.result-isbn {
  font-size: 22rpx;
  color: #999;
}

.result-actions {
  display: flex;
  align-items: center;
}

.add-btn {
  padding: 12rpx 24rpx;
  background: linear-gradient(145deg, #1e6fff, #2b7eff);
  border-radius: 16rpx;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 6rpx 6rpx 12rpx rgba(30, 111, 255, 0.3), -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.add-btn:active {
  box-shadow: inset 3rpx 3rpx 6rpx rgba(0, 0, 0, 0.2), inset -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.add-btn-text {
  font-size: 28rpx;
  font-weight: 600;
  color: #fff;
}

.my-drugs-section {
  padding: 32rpx;
}

.my-drugs-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.my-drug-item {
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  padding: 24rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 6rpx 6rpx 12rpx rgba(0, 0, 0, 0.08), -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.my-drug-item .drug-content {
  display: flex;
  align-items: center;
  gap: 16rpx;
  flex: 1;
}

.my-drug-item .drug-icon {
  font-size: 48rpx;
}

.my-drug-item .drug-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
}

.my-drug-item .drug-manufacturer {
  font-size: 24rpx;
  color: #999;
}

.my-drug-item .drug-actions {
  display: flex;
  gap: 16rpx;
}

.delete-btn {
  padding: 12rpx 24rpx;
  background: linear-gradient(145deg, #ff6b6b, #ee5a5a);
  border-radius: 12rpx;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 4rpx 4rpx 8rpx rgba(255, 107, 107, 0.3), -2rpx -2rpx 4rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.delete-btn:active {
  box-shadow: inset 2rpx 2rpx 4rpx rgba(0, 0, 0, 0.2), inset -1rpx -1rpx 2rpx rgba(255, 255, 255, 0.3);
  transform: scale(0.98);
}

.delete-btn-text {
  font-size: 24rpx;
  font-weight: 600;
  color: #fff;
}

.empty-state {
  text-align: center;
  padding: 80rpx 32rpx;
  background: linear-gradient(145deg, #ffffff, #f0f0f0);
  border-radius: 20rpx;
  box-shadow: 6rpx 6rpx 12rpx rgba(0, 0, 0, 0.08), -3rpx -3rpx 8rpx rgba(255, 255, 255, 0.8);
  border: 1rpx solid rgba(255, 255, 255, 0.2);
}

.empty-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #333;
  display: block;
  margin-bottom: 16rpx;
}

.empty-hint {
  font-size: 24rpx;
  color: #999;
}
</style>