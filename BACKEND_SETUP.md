# 后端服务器配置说明

## 问题排查与解决方案

### 当前状态
✅ 前端开发服务器正常运行在 `http://localhost:5174/`
✅ 已配置智能降级机制，后端不可用时自动使用模拟数据
✅ 所有 API 接口已保留，随时可以对接真实后端

### 配置选项

在 `src/api/index.js` 文件中，有一个配置开关：

```javascript
// 配置：是否使用后端服务器
// 设置为 true：尝试连接后端服务器，失败时使用模拟数据
// 设置为 false：直接使用模拟数据，不尝试连接后端
const USE_BACKEND_SERVER = false
```

#### 当前配置：`USE_BACKEND_SERVER = false`
- ✅ **优点**：无网络延迟，响应速度快，开发体验好
- ✅ **适用场景**：前端开发、UI 测试、功能演示
- ⚠️ **限制**：使用模拟数据，无法进行真实的 OCR 识别

#### 切换到后端模式：`USE_BACKEND_SERVER = true`
- ✅ **优点**：使用真实的后端 API，可以进行 OCR 识别
- ✅ **适用场景**：集成测试、真实功能验证
- ⚠️ **要求**：需要启动后端服务器

### 如何启动后端服务器

#### 方案 1：Python Flask 后端（推荐）

1. 创建后端项目目录：
```bash
mkdir backend
cd backend
```

2. 创建 `app.py` 文件：
```python
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import random

app = Flask(__name__)
CORS(app)

# 健康检查接口
@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'ok', 'message': 'Server is running'})

# 识别药品信息接口
@app.route('/ocr/enhanced', methods=['POST'])
def scan_medicine():
    data = request.json
    image = data.get('image', '')
    
    # 模拟 OCR 识别
    mock_drugs = [
        {
            'name': '阿莫西林胶囊',
            'manufacturer': '云南白药集团',
            'usage': '一次1粒，一日3次，饭后服用',
            'warning': '青霉素过敏者禁用',
            'expiry_date': '2026-12-01'
        }
    ]
    
    drug = random.choice(mock_drugs)
    
    return jsonify({
        'success': True,
        'ocr_text': f"{drug['name']}\n{drug['usage']}\n有效期至{drug['expiry_date']}",
        'medicine_info': {
            **drug,
            'date': '2026-01-26'
        }
    })

# 老年人专用接口
@app.route('/elderly/scan', methods=['POST'])
def scan_for_elderly():
    data = request.json
    image = data.get('image', '')
    
    mock_drugs = [
        {
            'name': '阿莫西林胶囊',
            'manufacturer': '云南白药集团',
            'usage': '一次1粒，一日3次，饭后服用',
            'warning': '青霉素过敏者禁用',
            'expiry_date': '2026-12-01'
        }
    ]
    
    drug = random.choice(mock_drugs)
    
    return jsonify({
        'success': True,
        'font_size': 'large',
        'data': {
            '药品名称': f"💊 {drug['name']}",
            '生产厂家': f"🏭 {drug['manufacturer']}",
            '用法用量': f"📅 {drug['usage']}",
            '注意事项': f"⚠️ {drug['warning']}",
            '有效期': f"📆 {drug['expiry_date']}",
            'name': drug['name'],
            'manufacturer': drug['manufacturer'],
            'usage': drug['usage'],
            'warning': drug['warning'],
            'expiry_date': drug['expiry_date'],
            'date': '2026-01-26'
        }
    })

# 设置用药提醒接口
@app.route('/reminder/set', methods=['POST'])
def set_reminder():
    data = request.json
    
    return jsonify({
        'success': True,
        'message': '提醒设置成功',
        'data': {
            'id': str(random.randint(1000, 9999)),
            'name': data.get('medicine_name', ''),
            'dosage': data.get('dosage', ''),
            'frequency': data.get('frequency', ''),
            'times': data.get('times', []),
            'createdAt': '2026-01-26 10:30:00'
        }
    })

# 获取提醒接口
@app.route('/reminder/get', methods=['POST'])
def get_reminders():
    data = request.json
    
    return jsonify({
        'success': True,
        'data': []
    })

# 搜索药品接口
@app.route('/drug/search', methods=['POST'])
def search_drug():
    data = request.json
    keyword = data.get('keyword', '')
    
    mock_drugs = [
        {
            'name': '阿莫西林胶囊',
            'manufacturer': '云南白药集团',
            'usage': '一次1粒，一日3次，饭后服用',
            'warning': '青霉素过敏者禁用',
            'expiry_date': '2026-12-01'
        }
    ]
    
    results = [drug for drug in mock_drugs if keyword.lower() in drug['name'].lower()]
    
    return jsonify({
        'success': True,
        'data': results
    })

if __name__ == '__main__':
    print("后端服务器启动在 http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
```

3. 安装依赖：
```bash
pip install flask flask-cors
```

4. 启动后端服务器：
```bash
python app.py
```

#### 方案 2：Node.js Express 后端

1. 创建后端项目目录：
```bash
mkdir backend
cd backend
npm init -y
```

2. 安装依赖：
```bash
npm install express cors body-parser
```

3. 创建 `server.js` 文件：
```javascript
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(bodyParser.json());

// 健康检查接口
app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Server is running' });
});

// 识别药品信息接口
app.post('/ocr/enhanced', (req, res) => {
    const mockDrugs = [
        {
            name: '阿莫西林胶囊',
            manufacturer: '云南白药集团',
            usage: '一次1粒，一日3次，饭后服用',
            warning: '青霉素过敏者禁用',
            expiry_date: '2026-12-01'
        }
    ];
    
    const drug = mockDrugs[Math.floor(Math.random() * mockDrugs.length)];
    
    res.json({
        success: true,
        ocr_text: `${drug.name}\n${drug.usage}\n有效期至${drug.expiry_date}`,
        medicine_info: {
            ...drug,
            date: '2026-01-26'
        }
    });
});

// 老年人专用接口
app.post('/elderly/scan', (req, res) => {
    const mockDrugs = [
        {
            name: '阿莫西林胶囊',
            manufacturer: '云南白药集团',
            usage: '一次1粒，一日3次，饭后服用',
            warning: '青霉素过敏者禁用',
            expiry_date: '2026-12-01'
        }
    ];
    
    const drug = mockDrugs[Math.floor(Math.random() * mockDrugs.length)];
    
    res.json({
        success: true,
        font_size: 'large',
        data: {
            '药品名称': `💊 ${drug.name}`,
            '生产厂家': `🏭 ${drug.manufacturer}`,
            '用法用量': `📅 ${drug.usage}`,
            '注意事项': `⚠️ ${drug.warning}`,
            '有效期': `📆 ${drug.expiry_date}`,
            name: drug.name,
            manufacturer: drug.manufacturer,
            usage: drug.usage,
            warning: drug.warning,
            expiry_date: drug.expiry_date,
            date: '2026-01-26'
        }
    });
});

// 设置用药提醒接口
app.post('/reminder/set', (req, res) => {
    const { medicine_name, dosage, frequency, times } = req.body;
    
    res.json({
        success: true,
        message: '提醒设置成功',
        data: {
            id: Date.now().toString(),
            name: medicine_name,
            dosage: dosage,
            frequency: frequency,
            times: times,
            createdAt: new Date().toLocaleString()
        }
    });
});

// 获取提醒接口
app.post('/reminder/get', (req, res) => {
    res.json({
        success: true,
        data: []
    });
});

// 搜索药品接口
app.post('/drug/search', (req, res) => {
    const { keyword } = req.body;
    
    const mockDrugs = [
        {
            name: '阿莫西林胶囊',
            manufacturer: '云南白药集团',
            usage: '一次1粒，一日3次，饭后服用',
            warning: '青霉素过敏者禁用',
            expiry_date: '2026-12-01'
        }
    ];
    
    const results = mockDrugs.filter(drug => 
        drug.name.toLowerCase().includes(keyword.toLowerCase())
    );
    
    res.json({
        success: true,
        data: results
    });
});

app.listen(PORT, () => {
    console.log(`后端服务器运行在 http://localhost:${PORT}`);
});
```

4. 启动后端服务器：
```bash
node server.js
```

### 切换到后端模式

启动后端服务器后，修改 `src/api/index.js` 中的配置：

```javascript
const USE_BACKEND_SERVER = true
```

### 智能降级机制

前端已经实现了智能降级机制：

1. **服务器状态缓存**：避免重复检查，提高性能
2. **自动降级**：后端不可用时自动使用模拟数据
3. **快速响应**：首次检查后，1分钟内使用缓存状态

### 网络排查清单

如果仍然遇到连接问题，请检查：

- [ ] 后端服务器是否已启动（访问 http://localhost:5000/health）
- [ ] 端口 5000 是否被其他程序占用
- [ ] 防火墙是否阻止了本地连接
- [ ] 浏览器控制台是否有跨域错误（CORS）
- [ ] 后端服务器是否正确配置了 CORS

### 推荐开发流程

1. **前端开发阶段**：
   - 保持 `USE_BACKEND_SERVER = false`
   - 使用模拟数据快速开发和测试 UI

2. **集成测试阶段**：
   - 启动后端服务器
   - 修改 `USE_BACKEND_SERVER = true`
   - 测试真实 API 集成

3. **生产部署**：
   - 确保后端服务器正常运行
   - 修改 `API_BASE_URL` 为生产环境地址
   - 保持 `USE_BACKEND_SERVER = true`

### 当前可用功能

即使不启动后端服务器，以下功能仍然可用：

✅ 药品拍照识别（模拟）
✅ 老年人模式识别（模拟）
✅ 用药提醒设置（本地存储）
✅ 药品搜索（模拟数据）
✅ 所有 UI 交互和页面跳转

### 技术细节

#### 服务器状态缓存
```javascript
// 缓存1分钟，避免重复检查
const CACHE_DURATION = 60000
```

#### 超时控制
```javascript
// 3秒超时，使用 AbortController
const controller = new AbortController()
const timeoutId = setTimeout(() => controller.abort(), 3000)
```

#### 错误处理
```javascript
try {
    // 尝试连接后端
    const response = await fetch(...)
    return await response.json()
} catch (error) {
    // 失败时使用模拟数据
    console.log('后端服务器不可用，使用模拟数据')
    return mockData
}
```

### 总结

当前配置已经优化，可以：
- 🚀 **快速开发**：使用模拟数据，无网络延迟
- 🔄 **灵活切换**：一键切换到后端模式
- 💾 **数据持久化**：提醒等数据保存在本地存储
- 🛡️ **容错机制**：后端不可用时自动降级

无需担心连接超时问题，应用已经可以正常使用！
