import os
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

BAIDU_API_KEY = os.environ.get('BAIDU_API_KEY', '')
BAIDU_SECRET_KEY = os.environ.get('BAIDU_SECRET_KEY', '')


def get_baidu_token():
    """获取百度API的访问令牌"""
    if not BAIDU_API_KEY or not BAIDU_SECRET_KEY:
        return None
    url = f"https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id={BAIDU_API_KEY}&client_secret={BAIDU_SECRET_KEY}"
    response = requests.get(url)
    return response.json().get('access_token')


# ========== 1. 测试接口 ==========
@app.route('/test', methods=['GET'])
def test():
    """测试服务器是否正常运行的接口"""
    return jsonify({
        'status': 'AI服务运行正常',
        'service': '药品OCR识别',
        'author': '你的健康助手团队'
    })


# ========== 2. 核心OCR接口 ==========
@app.route('/ocr', methods=['POST'])
def ocr():
    """提供给前端调用的核心OCR接口，接收图片base64，返回识别文字"""
    try:
        # 1. 接收JSON数据
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': '请求中未包含图片数据(image字段)'}), 400

        image_base64 = data['image']
        if not isinstance(image_base64, str) or len(image_base64) < 100:
            return jsonify({'success': False, 'error': '图片数据格式不正确或为空'}), 400

        # 2. 获取并检查百度令牌
        token = get_baidu_token()
        if not token:
            return jsonify({'success': False, 'error': '服务器OCR服务配置有误'}), 500

        # 3. 调用百度OCR API
        url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token={token}'
        headers = {'Content-Type': 'application/x-www-form-urlencoded'}

        print("正在调用百度OCR API...")  # 这行日志会在Railway控制台看到
        response = requests.post(url, headers=headers, data={'image': image_base64})
        result = response.json()
        print("百度API返回:", result)  # 调试日志

        # 4. 处理并返回结果
        if 'words_result' in result:
            all_text = '\n'.join([item['words'] for item in result['words_result']])
            return jsonify({
                'success': True,
                'text': all_text
            })
        else:
            # 百度API返回了错误
            error_msg = result.get('error_msg', '未知错误')
            return jsonify({'success': False, 'error': f'OCR识别失败: {error_msg}'}), 500

    except Exception as e:
        # 捕获所有未预料的错误
        print(f"服务器内部错误: {str(e)}")
        return jsonify({'success': False, 'error': f'服务器内部错误: {str(e)}'}), 500


# ========== 3. 模拟接口（可选，用于前端独立开发） ==========
@app.route('/ocr_mock', methods=['POST'])
def ocr_mock():
    """模拟接口，当百度OCR不可用时，返回固定数据供前端测试"""
    mock_result = {
        "success": True,
        "text": "阿莫西林胶囊\n口服。成人一次0.5g，每6～8小时1次。\n【生产厂家】云南白药集团\n【有效期至】2026-12-01"
    }
    return jsonify(mock_result)


# ========== 应用启动入口 ==========
if __name__ == '__main__':
    # Railway会自动注入 PORT 环境变量，如果没获取到则用默认的5000端口
    port = int(os.environ.get("PORT", 5000))
    # 必须监听 0.0.0.0 才能对外提供服务
    app.run(host="0.0.0.0", port=port, debug=False)  # 线上环境debug务必设为False