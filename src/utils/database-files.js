const loadedDatabaseFiles = {}

export async function loadDatabaseFile(fileName) {
  if (loadedDatabaseFiles[fileName]) {
    console.log(`使用缓存的数据库文件: ${fileName}`)
    return loadedDatabaseFiles[fileName]
  }

  try {
    console.log(`加载数据库文件: ${fileName}`)
    
    let arrayBuffer
    
    if (typeof window !== 'undefined' && window.plus) {
      console.log('真机环境，使用plus.io API')
      
      const fileData = await new Promise((resolve, reject) => {
        plus.io.resolveLocalFileSystemURL(`_www/static/${fileName}`, (entry) => {
          entry.file((file) => {
            const reader = new plus.io.FileReader()
            reader.onload = (e) => {
              resolve(e.target.result)
            }
            reader.onerror = (err) => {
              reject(new Error(`读取文件失败: ${err.message}`))
            }
            reader.readAsArrayBuffer(file)
          }, (err) => {
            reject(new Error(`获取文件失败: ${err.message}`))
          })
        }, (err) => {
          reject(new Error(`解析路径失败: ${err.message}`))
        })
      })
      
      arrayBuffer = fileData
    } else {
      console.log('H5环境，使用fetch API')
      
      const response = await fetch(`/static/${fileName}`)
      
      if (!response.ok) {
        throw new Error(`加载失败: ${response.status}`)
      }
      
      arrayBuffer = await response.arrayBuffer()
    }
    
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      throw new Error('文件为空')
    }
    
    const header = new Uint8Array(arrayBuffer.slice(0, 16))
    const headerString = String.fromCharCode.apply(null, header)
    
    if (!headerString.startsWith('SQLite format 3')) {
      throw new Error('不是有效的SQLite数据库文件')
    }
    
    loadedDatabaseFiles[fileName] = arrayBuffer
    console.log(`数据库文件加载成功: ${fileName}, 大小: ${arrayBuffer.byteLength} 字节`)
    
    return arrayBuffer
  } catch (error) {
    console.error(`加载数据库文件失败: ${fileName}`, error)
    throw error
  }
}

export default loadDatabaseFile
