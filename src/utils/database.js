import sqlJs from 'sql.js'
import loadDatabaseFile from './database-files.js'

class DatabaseManager {
  constructor() {
    this.db = null
    this.SQL = null
    this.isInitialized = false
    this.currentDbFile = null
  }

  reset() {
    console.log('重置数据库管理器')
    this.db = null
    this.currentDbFile = null
  }

  async init() {
    if (this.isInitialized) {
      console.log('SQL.js 已经初始化')
      return true
    }

    try {
      console.log('开始初始化 SQL.js')
      const SQL = await sqlJs()
      this.SQL = SQL
      this.isInitialized = true
      console.log('SQL.js 初始化成功')
      return true
    } catch (error) {
      console.error('SQL.js 初始化失败:', error)
      return false
    }
  }

  async loadDatabase(arrayBuffer, dbFileName = '') {
    try {
      if (!this.isInitialized) {
        await this.init()
      }

      console.log(`创建数据库，文件名: ${dbFileName}, 大小: ${arrayBuffer.byteLength}`)
      
      const header = new Uint8Array(arrayBuffer.slice(0, 16))
      const headerString = String.fromCharCode.apply(null, header)
      
      if (!headerString.startsWith('SQLite format 3')) {
        throw new Error(`无效的SQLite数据库文件: ${dbFileName}`)
      }
      
      this.db = new this.SQL.Database(new Uint8Array(arrayBuffer))
      this.currentDbFile = dbFileName
      console.log(`数据库加载成功: ${dbFileName}`)
      
      return true
    } catch (error) {
      console.error('数据库加载失败:', error)
      throw error
    }
  }

  async loadDatabaseFromFile(filePath) {
    try {
      console.log(`从文件加载数据库: ${filePath}`)
      
      const fileName = filePath.split('/').pop()
      const arrayBuffer = await loadDatabaseFile(fileName)
      
      if (arrayBuffer && arrayBuffer.byteLength > 0) {
        return await this.loadDatabase(arrayBuffer, fileName)
      } else {
        throw new Error(`数据库文件为空: ${fileName}`)
      }
    } catch (error) {
      console.error('从文件加载数据库失败:', error)
      return false
    }
  }

  executeQuery(sql, params = []) {
    if (!this.db) {
      console.error('数据库未初始化')
      return []
    }

    try {
      const stmt = this.db.prepare(sql)
      stmt.bind(params)
      const results = []
      
      while (stmt.step()) {
        const row = stmt.getAsObject()
        results.push(row)
      }
      
      stmt.free()
      return results
    } catch (error) {
      console.error('查询执行失败:', error)
      return []
    }
  }

  getTables() {
    if (!this.db) {
      console.error('数据库未初始化')
      return []
    }

    try {
      const sql = "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      return this.executeQuery(sql)
    } catch (error) {
      console.error('获取表列表失败:', error)
      return []
    }
  }

  searchDrugs(keyword, searchType = 'name', limit = 20) {
    if (!this.db) {
      console.error('数据库未初始化')
      return []
    }

    if (!keyword || !keyword.trim()) {
      return []
    }

    keyword = keyword.trim()

    try {
      const tables = this.getTables()
      const medicineTable = tables.find(t => t.name.includes('药品') || t.name.toLowerCase().includes('medicine'))
      
      if (!medicineTable) {
        console.warn('未找到药品数据表')
        return []
      }

      const tableName = medicineTable.name
      
      let sql = ''
      let params = []

      if (searchType === 'name') {
        sql = `SELECT * FROM ${tableName} WHERE name LIKE ? LIMIT ?`
        params = [`%${keyword}%`, limit]
      } else if (searchType === 'manufacturer') {
        sql = `SELECT * FROM ${tableName} WHERE manyfacturer LIKE ? LIMIT ?`
        params = [`%${keyword}%`, limit]
      } else {
        sql = `SELECT * FROM ${tableName} WHERE name LIKE ? OR manyfacturer LIKE ? LIMIT ?`
        params = [`%${keyword}%`, `%${keyword}%`, limit]
      }

      const rows = this.executeQuery(sql, params)
      console.log('查询结果数量:', rows.length)
      
      return rows.map(row => {
        if (row.name === 'general_name' || row.name === '药品名称') {
          return null
        }
        
        const standardCodes = row.standard_code
        if (standardCodes && typeof standardCodes === 'string' && standardCodes.includes('；')) {
          row.standard_codes = standardCodes.split('；')
        } else {
          row.standard_codes = standardCodes ? [standardCodes] : []
        }
        
        const result = {
          name: row.name || row.药品名称 || row.drug_name,
          isbn: row.isbn || row.ISBN || row.isbn_code,
          manufacturer: row.manyfacturer || row.生产厂家 || row.manufacturer || row.manufacture,
          standard_codes: row.standard_codes,
          match_type: searchType,
          usage: '请参考药品说明书',
          warning: '请参考药品说明书',
          composition: '请参考药品说明书',
          indications: '请参考药品说明书',
          side_effects: '请参考药品说明书',
          expiry_date: '请参考药品说明书'
        }
        
        return result
      }).filter(row => row !== null)
    } catch (error) {
      console.error('搜索药品失败:', error)
      return []
    }
  }

  getDrugByName(drugName) {
    if (!this.db) {
      console.error('数据库未初始化')
      return null
    }

    try {
      const tables = this.getTables()
      const medicineTable = tables.find(t => t.name.includes('药品') || t.name.toLowerCase().includes('medicine'))
      
      if (!medicineTable) {
        return null
      }

      const tableName = medicineTable.name
      const sql = `SELECT * FROM ${tableName} WHERE name = ? LIMIT 1`
      const rows = this.executeQuery(sql, [drugName])
      
      if (rows.length > 0) {
        const row = rows[0]
        
        if (row.name === 'general_name' || row.name === '药品名称') {
          return null
        }
        
        const standardCodes = row.standard_code
        if (standardCodes && typeof standardCodes === 'string' && standardCodes.includes('；')) {
          row.standard_codes = standardCodes.split('；')
        } else {
          row.standard_codes = standardCodes ? [standardCodes] : []
        }
        
        const result = {
          name: row.name || row.药品名称 || row.drug_name,
          isbn: row.isbn || row.ISBN || row.isbn_code,
          manufacturer: row.manyfacturer || row.生产厂家 || row.manufacturer || row.manufacture,
          standard_codes: row.standard_codes,
          source: 'external_database',
          usage: '请参考药品说明书',
          warning: '请参考药品说明书',
          composition: '请参考药品说明书',
          indications: '请参考药品说明书',
          side_effects: '请参考药品说明书',
          expiry_date: '请参考药品说明书',
          ...row
        }
        
        console.log('获取到的药品信息:', result)
        return result
      }

      return null
    } catch (error) {
      console.error('获取药品信息失败:', error)
      return null
    }
  }

  getAllDrugs(limit = 100) {
    if (!this.db) {
      console.error('数据库未初始化')
      return []
    }

    try {
      const tables = this.getTables()
      const medicineTable = tables.find(t => t.name.includes('药品') || t.name.toLowerCase().includes('medicine'))
      
      if (!medicineTable) {
        return []
      }

      const tableName = medicineTable.name
      const sql = `SELECT * FROM ${tableName} LIMIT ?`
      const rows = this.executeQuery(sql, [limit])
      
      return rows.map(row => {
        const standardCodes = row.standard_code
        if (standardCodes && typeof standardCodes === 'string' && standardCodes.includes('；')) {
          row.standard_codes = standardCodes.split('；')
        } else {
          row.standard_codes = standardCodes ? [standardCodes] : []
        }
        
        return {
          name: row.name,
          isbn: row.isbn,
          manufacturer: row.manyfacturer,
          standard_codes: row.standard_codes,
          ...row
        }
      })
    } catch (error) {
      console.error('获取所有药品失败:', error)
      return []
    }
  }
}

const dbManager = new DatabaseManager()
export default dbManager
