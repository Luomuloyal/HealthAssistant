# 本地数据库使用方案

## 1. 存储方案概述

本项目采用了多层次的本地存储方案，根据不同的使用场景和环境选择最合适的存储方式：

| 存储方案 | 适用环境 | 特点 | 推荐使用场景 |
|---------|---------|------|------------|
| uni-app Storage API | 全平台（H5、App、小程序） | 简单易用，容量较小（约5MB） | 基础数据存储，如最近药品、搜索历史 |
| SQLite数据库 | App端 | 功能强大，容量大，支持SQL查询 | 复杂数据存储，如大量药品信息、详细提醒记录 |
| 内存缓存 | 运行时 | 速度快，无持久化 | 临时数据，如页面状态、计算结果 |

## 2. 存储工具使用指南

### 2.1 基础存储（全平台通用）

```javascript
// 导入存储工具
import { Storage, DrugStorage, ReminderStorage, SearchStorage } from '@/utils/storage.js'

// 基础存储操作
Storage.set('key', 'value')  // 存储数据
Storage.get('key')           // 获取数据
Storage.remove('key')        // 删除数据
Storage.clear()              // 清空所有数据

// 药品存储操作
DrugStorage.addRecentDrug(drug)  // 添加最近药品
DrugStorage.getRecentDrugs()     // 获取最近药品

// 提醒存储操作
ReminderStorage.addReminder(reminder)  // 添加用药提醒
ReminderStorage.getReminders()         // 获取所有提醒
ReminderStorage.getReminderByMedicineName('阿莫西林')  // 根据药品名称获取提醒

// 搜索历史操作
SearchStorage.addSearchHistory('阿莫西林')  // 添加搜索历史
SearchStorage.getSearchHistory()           // 获取搜索历史
SearchStorage.clearSearchHistory()         // 清空搜索历史
```

### 2.2 SQLite数据库（仅App端）

```javascript
// 导入SQLite存储工具
import { SQLiteStorage } from '@/utils/storage.js'

// 初始化数据库
await SQLiteStorage.init()

// 插入药品
await SQLiteStorage.insertDrug({
  name: '阿莫西林胶囊',
  manufacturer: '云南白药集团',
  expiry_date: '2026-12-01'
})

// 获取所有药品
const drugs = await SQLiteStorage.getAllDrugs()
console.log(drugs)
```

## 3. 数据结构设计

### 3.1 药品信息结构

```javascript
{
  id: '1234567890',           // 唯一标识符
  name: '阿莫西林胶囊',        // 药品名称
  manufacturer: '云南白药集团', // 生产厂家
  expiry_date: '2026-12-01',   // 有效期
  date: '2026-01-25',         // 添加日期
  usage: '请参考药品说明书',    // 用法用量
  warning: '请参考药品说明书'   // 注意事项
}
```

### 3.2 用药提醒结构

```javascript
{
  id: '1234567890',           // 唯一标识符
  medicineName: '阿莫西林胶囊', // 药品名称
  dosage: '1片',              // 用药剂量
  frequency: '每日3次',        // 用药频率
  times: [                    // 用药时间
    { hour: '08', minute: '00' },
    { hour: '12', minute: '00' },
    { hour: '19', minute: '00' }
  ],
  createdAt: '2026-01-25 10:30:00' // 创建时间
}
```

### 3.3 搜索历史结构

```javascript
[
  '阿莫西林胶囊',
  '布洛芬缓释胶囊',
  '感冒灵颗粒'
]
```

## 4. 最佳实践

### 4.1 数据持久化策略

1. **关键数据多重备份**：重要数据同时存储到Storage和SQLite（App端），确保数据安全
2. **定期清理过期数据**：设置定时任务清理过期药品和提醒
3. **数据同步机制**：当网络可用时，考虑同步数据到云端（如果有后端服务）

### 4.2 性能优化

1. **批量操作**：避免频繁单独存储操作，尽量使用批量操作
2. **缓存策略**：对于频繁访问的数据，使用内存缓存减少存储读写
3. **索引优化**：在SQLite中为常用查询字段创建索引

### 4.3 错误处理

1. **存储失败处理**：当存储操作失败时，提供降级方案
2. **数据恢复**：定期备份关键数据，支持数据恢复功能
3. **容量监控**：监控存储容量使用情况，避免超出限制

## 5. 代码示例

### 5.1 药品信息管理

```javascript
// 添加药品并存储
import { DrugStorage } from '@/utils/storage.js'

function saveDrugInfo(drug) {
  // 添加到最近药品
  const success = DrugStorage.addRecentDrug(drug)
  
  if (success) {
    uni.showToast({ title: '药品信息已保存', icon: 'success' })
  } else {
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  }
}

// 获取最近药品列表
function getRecentDrugs() {
  return DrugStorage.getRecentDrugs()
}
```

### 5.2 用药提醒管理

```javascript
// 添加用药提醒
import { ReminderStorage } from '@/utils/storage.js'

function createReminder(medicineName, dosage, frequency, times) {
  const reminder = {
    medicineName,
    dosage,
    frequency,
    times
  }
  
  const success = ReminderStorage.addReminder(reminder)
  
  if (success) {
    uni.showToast({ title: '提醒已设置', icon: 'success' })
  } else {
    uni.showToast({ title: '设置失败，请重试', icon: 'none' })
  }
}

// 获取药品的提醒信息
function getDrugReminder(medicineName) {
  return ReminderStorage.getReminderByMedicineName(medicineName)
}
```

### 5.3 搜索历史管理

```javascript
// 记录搜索历史
import { SearchStorage } from '@/utils/storage.js'

function recordSearch(keyword) {
  SearchStorage.addSearchHistory(keyword)
}

// 获取搜索历史
function getSearchHistory() {
  return SearchStorage.getSearchHistory()
}

// 清空搜索历史
function clearSearchHistory() {
  SearchStorage.clearSearchHistory()
  uni.showToast({ title: '搜索历史已清空', icon: 'success' })
}
```

## 6. 注意事项

1. **存储容量限制**：
   - H5端：受浏览器限制，约5MB
   - 小程序端：约10MB
   - App端：使用SQLite无明显限制

2. **性能考虑**：
   - 避免存储大量数据到Storage API
   - 复杂查询建议使用SQLite（App端）
   - 定期清理不需要的数据

3. **安全性**：
   - 敏感数据应加密存储
   - 避免存储用户隐私信息
   - 定期备份重要数据

4. **兼容性**：
   - SQLite仅在App端可用，其他端使用Storage API
   - 使用StorageStrategy.getStorage()自动选择合适的存储方案

## 7. 未来扩展

1. **云端同步**：集成云数据库，实现多设备数据同步
2. **数据加密**：增强数据安全性，特别是敏感的医疗信息
3. **数据分析**：基于存储的数据提供用药分析和健康建议
4. **备份恢复**：支持数据导出导入，方便备份和迁移

---

通过以上存储方案，可以满足不同场景下的数据存储需求，确保应用在各种环境下都能正常运行，同时为用户提供良好的使用体验。