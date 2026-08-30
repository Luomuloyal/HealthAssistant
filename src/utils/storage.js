// 本地存储工具类

/**
 * 基础存储方法 - 使用uni-app的storage API
 */
export const Storage = {
  /**
   * 存储数据
   * @param {string} key 存储键名
   * @param {any} value 存储值
   * @returns {boolean} 是否存储成功
   */
  set(key, value) {
    try {
      uni.setStorageSync(key, value)
      return true
    } catch (error) {
      console.error('存储数据失败:', error)
      return false
    }
  },

  /**
   * 获取数据
   * @param {string} key 存储键名
   * @param {any} defaultValue 默认值
   * @returns {any} 存储的值或默认值
   */
  get(key, defaultValue = null) {
    try {
      const value = uni.getStorageSync(key)
      return value !== '' ? value : defaultValue
    } catch (error) {
      console.error('获取数据失败:', error)
      return defaultValue
    }
  },

  /**
   * 删除数据
   * @param {string} key 存储键名
   * @returns {boolean} 是否删除成功
   */
  remove(key) {
    try {
      uni.removeStorageSync(key)
      return true
    } catch (error) {
      console.error('删除数据失败:', error)
      return false
    }
  },

  /**
   * 清空所有数据
   * @returns {boolean} 是否清空成功
   */
  clear() {
    try {
      uni.clearStorageSync()
      return true
    } catch (error) {
      console.error('清空数据失败:', error)
      return false
    }
  }
}

/**
 * 药品相关存储
 */
export const DrugStorage = {
  /**
   * 存储最近药品
   * @param {Array} drugs 药品列表
   * @returns {boolean} 是否存储成功
   */
  saveRecentDrugs(drugs) {
    return Storage.set('recentDrugs', drugs)
  },

  /**
   * 获取最近药品
   * @returns {Array} 药品列表
   */
  getRecentDrugs() {
    return Storage.get('recentDrugs', [])
  },

  /**
   * 添加药品到最近列表
   * @param {Object} drug 药品信息
   * @returns {boolean} 是否添加成功
   */
  addRecentDrug(drug) {
    const drugs = this.getRecentDrugs()
    const newDrug = {
      ...drug,
      date: new Date().toLocaleDateString()
    }
    
    // 检查是否已存在
    const existingIndex = drugs.findIndex(item => item.name === drug.name)
    if (existingIndex !== -1) {
      drugs.splice(existingIndex, 1)
    }
    
    // 添加到开头
    drugs.unshift(newDrug)
    
    // 限制数量
    if (drugs.length > 10) {
      drugs.splice(10)
    }
    
    return this.saveRecentDrugs(drugs)
  }
}

/**
 * 提醒相关存储
 */
export const ReminderStorage = {
  /**
   * 存储用药提醒
   * @param {Array} reminders 提醒列表
   * @returns {boolean} 是否存储成功
   */
  saveReminders(reminders) {
    return Storage.set('medicationReminders', reminders)
  },

  /**
   * 获取用药提醒
   * @returns {Array} 提醒列表
   */
  getReminders() {
    return Storage.get('medicationReminders', [])
  },

  /**
   * 添加用药提醒
   * @param {Object} reminder 提醒信息
   * @returns {boolean} 是否添加成功
   */
  addReminder(reminder) {
    const reminders = this.getReminders()
    const newReminder = {
      id: Date.now().toString(),
      ...reminder,
      createdAt: new Date().toLocaleString()
    }
    
    // 添加到开头
    reminders.unshift(newReminder)
    
    // 限制数量
    if (reminders.length > 20) {
      reminders.splice(20)
    }
    
    return this.saveReminders(reminders)
  },

  /**
   * 根据药品名称获取提醒信息
   * @param {string} medicineName 药品名称
   * @returns {string|null} 提醒信息
   */
  getReminderByMedicineName(medicineName) {
    const reminders = this.getReminders()
    const reminder = reminders.find(r => r.medicineName === medicineName)
    return reminder ? reminder.frequency : null
  }
}

/**
 * 搜索历史存储
 */
export const SearchStorage = {
  /**
   * 存储搜索历史
   * @param {Array} history 搜索历史列表
   * @returns {boolean} 是否存储成功
   */
  saveSearchHistory(history) {
    return Storage.set('drugSearchHistory', history)
  },

  /**
   * 获取搜索历史
   * @returns {Array} 搜索历史列表
   */
  getSearchHistory() {
    return Storage.get('drugSearchHistory', [])
  },

  /**
   * 添加搜索历史
   * @param {string} keyword 搜索关键词
   * @returns {boolean} 是否添加成功
   */
  addSearchHistory(keyword) {
    const history = this.getSearchHistory()
    
    // 检查是否已存在
    const existingIndex = history.indexOf(keyword)
    if (existingIndex !== -1) {
      history.splice(existingIndex, 1)
    }
    
    // 添加到开头
    history.unshift(keyword)
    
    // 限制数量
    if (history.length > 10) {
      history.splice(10)
    }
    
    return this.saveSearchHistory(history)
  },

  /**
   * 清空搜索历史
   * @returns {boolean} 是否清空成功
   */
  clearSearchHistory() {
    return this.saveSearchHistory([])
  }
}

/**
 * SQLite数据库操作（高级存储方案）
 * 注意：仅在App端可用
 */
export const SQLiteStorage = {
  /**
   * 初始化数据库
   * @returns {Promise<boolean>} 是否初始化成功
   */
  async init() {
    return new Promise((resolve) => {
      if (typeof plus === 'undefined') {
        console.warn('SQLite仅在App端可用')
        resolve(false)
        return
      }
      
      plus.sqlite.openDatabase({
        name: 'medicine_db',
        path: '_doc/medicine_db.db',
        success: () => {
          console.log('数据库打开成功')
          this.createTables().then(resolve).catch(() => resolve(false))
        },
        fail: (e) => {
          console.error('数据库打开失败:', e)
          resolve(false)
        }
      })
    })
  },

  /**
   * 创建表
   * @returns {Promise<boolean>} 是否创建成功
   */
  async createTables() {
    return new Promise((resolve) => {
      if (typeof plus === 'undefined') {
        resolve(false)
        return
      }
      
      // 创建药品表
      plus.sqlite.executeSql({
        name: 'medicine_db',
        sql: 'CREATE TABLE IF NOT EXISTS drugs (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, manufacturer TEXT, expiry_date TEXT, date TEXT)',
        success: () => {
          console.log('药品表创建成功')
          // 创建提醒表
          plus.sqlite.executeSql({
            name: 'medicine_db',
            sql: 'CREATE TABLE IF NOT EXISTS reminders (id INTEGER PRIMARY KEY AUTOINCREMENT, medicine_name TEXT, dosage TEXT, frequency TEXT, times TEXT, created_at TEXT)',
            success: () => {
              console.log('提醒表创建成功')
              resolve(true)
            },
            fail: (e) => {
              console.error('提醒表创建失败:', e)
              resolve(false)
            }
          })
        },
        fail: (e) => {
          console.error('药品表创建失败:', e)
          resolve(false)
        }
      })
    })
  },

  /**
   * 插入药品
   * @param {Object} drug 药品信息
   * @returns {Promise<boolean>} 是否插入成功
   */
  async insertDrug(drug) {
    return new Promise((resolve) => {
      if (typeof plus === 'undefined') {
        resolve(false)
        return
      }
      
      plus.sqlite.executeSql({
        name: 'medicine_db',
        sql: 'INSERT INTO drugs (name, manufacturer, expiry_date, date) VALUES (?, ?, ?, ?)',
        params: [drug.name, drug.manufacturer || '', drug.expiry_date || '', drug.date || new Date().toLocaleDateString()],
        success: () => {
          console.log('药品插入成功')
          resolve(true)
        },
        fail: (e) => {
          console.error('药品插入失败:', e)
          resolve(false)
        }
      })
    })
  },

  /**
   * 获取所有药品
   * @returns {Promise<Array>} 药品列表
   */
  async getAllDrugs() {
    return new Promise((resolve) => {
      if (typeof plus === 'undefined') {
        resolve([])
        return
      }
      
      plus.sqlite.selectSql({
        name: 'medicine_db',
        sql: 'SELECT * FROM drugs ORDER BY id DESC',
        success: (data) => {
          console.log('获取药品成功', data)
          resolve(data)
        },
        fail: (e) => {
          console.error('获取药品失败:', e)
          resolve([])
        }
      })
    })
  }
}

/**
 * 存储策略工厂
 * 根据环境和需求选择合适的存储方案
 */
export const StorageStrategy = {
  /**
   * 获取存储实例
   * @returns {Object} 存储实例
   */
  getStorage() {
    // 优先使用SQLite（仅App端）
    if (typeof plus !== 'undefined') {
      return SQLiteStorage
    }
    // 其他端使用基础存储
    return {
      Drug: DrugStorage,
      Reminder: ReminderStorage,
      Search: SearchStorage
    }
  }
}

export default Storage
