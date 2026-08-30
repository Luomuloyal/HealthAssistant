import os
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import sqlite3

from medicine_ai import MedicineInfoExtractor
from ocr_processor import MedicineOCR
from reminder_system import MedicineReminder
from database_manager import FinalDatabaseManager
db_manager = FinalDatabaseManager(
    medicine_db='medicine_info.db',
    record_db='record_info.db'
)

app = Flask(__name__)
CORS(app)

BAIDU_API_KEY = os.environ.get('BAIDU_API_KEY', '')
BAIDU_SECRET_KEY = os.environ.get('BAIDU_SECRET_KEY', '')

# 初始化模块
ocr_processor = MedicineOCR()
info_extractor = MedicineInfoExtractor()
reminder_system = MedicineReminder()


# ========== 1. 测试接口 ==========
@app.route('/test', methods=['GET'])
def test():
    return jsonify({
        'status': 'AI服务运行正常',
        'service': '健康助手AI服务',
        'version': '2.0',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/debug/env', methods=['GET'])
def debug_env():
    """调试环境变量"""
    env_vars = {
        'BAIDU_API_KEY_set': bool(os.environ.get('BAIDU_API_KEY')),
        'BAIDU_SECRET_KEY_set': bool(os.environ.get('BAIDU_SECRET_KEY')),
        'API_KEY_length': len(os.environ.get('BAIDU_API_KEY', '')),
        'SECRET_KEY_length': len(os.environ.get('BAIDU_SECRET_KEY', '')),
        'PORT': os.environ.get('PORT', '未设置')
    }

    # 测试OCR处理器
    try:
        from ocr_processor import MedicineOCR
        ocr_test = MedicineOCR()
        token_test = ocr_test.get_baidu_token()
        env_vars['baidu_token_test'] = '成功' if token_test else '失败'
        env_vars['token_preview'] = token_test[:20] + '...' if token_test else '无'
    except Exception as e:
        env_vars['baidu_token_test'] = f'异常: {str(e)}'

    return jsonify({
        'success': True,
        'environment': env_vars,
        'timestamp': datetime.now().isoformat()
    })
# ========== 2. OCR接口 ==========
@app.route('/ocr/enhanced', methods=['POST'])
def ocr_enhanced():
    """
    增强版OCR：识别图片并提取药品信息
    """
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': '请上传图片'}), 400

        # 使用你的 ocr_processor
        ocr_result = ocr_processor.process_image(data['image'])

        if not ocr_result['success']:
            return jsonify({'success': False, 'error': '图片识别失败'}), 500

        # 使用 medicine_ai 提取药品信息
        medicine_info = info_extractor.extract_info(ocr_result['text'])

        return jsonify({
            'success': True,
            'ocr_text': ocr_result['text'],
            'medicine_info': medicine_info,
            'confidence': ocr_result.get('confidence', 0)
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 3. 老年人友好接口 ==========
@app.route('/elderly/scan', methods=['POST'])
def elderly_scan():
    """
    老年人专用接口：大字体、简单信息
    """
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({
                'success': False,
                'message': '请上传药品图片',
                'font_size': 'large'
            }), 400

        # OCR识别
        ocr_result = ocr_processor.process_image(data['image'])

        if not ocr_result['success']:
            return jsonify({
                'success': False,
                'message': '识别失败，请重新拍照',
                'font_size': 'large'
            }), 500

        # 提取药品信息
        medicine_info = info_extractor.extract_info(ocr_result['text'])

        # 老年人友好格式
        return jsonify({
            'success': True,
            'font_size': 'large',
            'contrast': 'high',
            'data': {
                '药品名称': f"💊 {medicine_info.get('name', '未知药品')}",
                '生产厂家': f"🏭 {medicine_info.get('manufacturer', '未知厂家')}",
                '用法用量': f"📅 {medicine_info.get('usage', '请按说明书服用')}",
                '注意事项': f"⚠️ {medicine_info.get('warning', '请仔细阅读说明书')}",
                '医保类型': f"💰 {medicine_info.get('insurance_type', '请咨询药房')}",
                '有效期': f"📆 {medicine_info.get('expiry_date', '请查看包装')}"
            },
            'simple_instructions': [
                '1. 按时服药，不要随意增减剂量',
                '2. 注意药品有效期',
                '3. 如有不适，及时就医'
            ]
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'系统错误: {str(e)}',
            'font_size': 'large'
        }), 500


# ========== 4. 用药提醒系统接口 ==========
@app.route('/reminder/set', methods=['POST'])
def set_reminder():
    """设置用药提醒"""
    data = request.json

    reminder = reminder_system.set_reminder(
        user_id=data.get('user_id', 'default'),
        medicine_name=data.get('medicine_name', '未知药品'),
        dosage=data.get('dosage', '一次1粒'),
        frequency=data.get('frequency', '每日1次'),
        total_amount=data.get('total_amount', 30)
    )

    return jsonify({
        'success': True,
        'message': '用药提醒设置成功',
        'reminder': reminder
    })


@app.route('/reminder/today', methods=['GET'])
def get_today_reminders():
    """获取今日用药提醒"""
    user_id = request.args.get('user_id', 'default')

    reminders = reminder_system.get_today_reminders(user_id)

    return jsonify({
        'success': True,
        'date': datetime.now().strftime('%Y年%m月%d日'),
        'reminders': reminders,
        'count': len(reminders)
    })


@app.route('/inventory/check', methods=['GET'])
def check_inventory():
    """检查药品存量"""
    user_id = request.args.get('user_id', 'default')

    low_stock = reminder_system.check_inventory(user_id)

    return jsonify({
        'success': True,
        'check_date': datetime.now().strftime('%Y-%m-%d'),
        'low_stock_warnings': low_stock,
        'has_warning': len(low_stock) > 0,
        'message': '有药品需要补充' if low_stock else '药品充足'
    })


# ========== 5. 处方解析接口 ==========
@app.route('/prescription/parse', methods=['POST'])
def parse_prescription():
    """解析医生处方"""
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': '请上传处方图片'}), 400

        # OCR识别处方
        ocr_result = ocr_processor.process_image(data['image'])

        if not ocr_result['success']:
            return jsonify({'success': False, 'error': '处方识别失败'}), 500

        # 解析处方信息
        prescription_info = info_extractor.parse_prescription(ocr_result['text'])

        return jsonify({
            'success': True,
            'prescription': prescription_info,
            'raw_text': ocr_result['text']
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 6. 保留原有的简单OCR接口（兼容性） ==========
@app.route('/ocr', methods=['POST'])
def ocr_simple():
    """简单的OCR接口（兼容原有前端）"""
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': '请上传图片'}), 400

        ocr_result = ocr_processor.process_image(data['image'])

        if not ocr_result['success']:
            return jsonify({'success': False, 'error': ocr_result.get('error', '识别失败')}), 500

        return jsonify({
            'success': True,
            'text': ocr_result['text']
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 7. 模拟接口（备用） ==========
@app.route('/ocr/mock', methods=['POST'])
def ocr_mock():
    """模拟接口（当百度API不可用时使用）"""
    mock_info = {
        'name': '阿莫西林胶囊',
        'manufacturer': '云南白药集团',
        'usage': '一次1粒，一日3次，饭后服用',
        'warning': '青霉素过敏者禁用',
        'insurance_type': '甲类医保',
        'expiry_date': '2025-12-01'
    }

    return jsonify({
        'success': True,
        'text': '阿莫西林胶囊\n口服。成人一次0.5g，每6～8小时1次。\n【生产厂家】云南白药集团\n【有效期至】2026-12-01',
        'medicine_info': mock_info
    })


# ========== 启动应用 ==========
if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)


# ========== 1. 药品数据库搜索接口 ==========

@app.route('/medicine/search', methods=['GET'])
def medicine_search():
    """
    搜索药品数据库
    参数:
    - q: 搜索关键词
    - type: 搜索类型 (name, manufacturer, isbn, standard_code, all)
    - limit: 返回数量
    """
    keyword = request.args.get('q', '').strip()
    search_type = request.args.get('type', 'name')
    limit = request.args.get('limit', 20, type=int)

    if not keyword:
        return jsonify({
            'success': False,
            'error': '请输入搜索关键词',
            'suggest_types': ['name', 'manufacturer', 'isbn', 'standard_code', 'all']
        }), 400

    results = db_manager.search_medicine(keyword, search_type, limit)

    return jsonify({
        'success': True,
        'keyword': keyword,
        'search_type': search_type,
        'count': len(results),
        'results': results
    })


@app.route('/medicine/detail/<isbn>', methods=['GET'])
def medicine_detail(isbn):
    """根据ISBN获取药品详细信息"""
    medicine = db_manager.get_medicine_detail(isbn)

    if medicine:
        return jsonify({
            'success': True,
            'medicine': medicine
        })
    else:
        return jsonify({
            'success': False,
            'error': f'未找到ISBN为 {isbn} 的药品'
        }), 404


# ========== 2. OCR增强接口 ==========

@app.route('/ocr/enhanced_with_db', methods=['POST'])
def ocr_enhanced_with_db():
    """
    增强版OCR：结合外部数据库
    """
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'success': False, 'error': '请上传图片'}), 400

        # 1. 基础OCR识别
        ocr_result = ocr_processor.process_image(data['image'])

        if not ocr_result['success']:
            return jsonify({'success': False, 'error': '图片识别失败'}), 500

        # 2. 提取药品信息
        basic_info = info_extractor.extract_info(ocr_result['text'])

        # 3. 使用外部数据库增强
        enhanced_info = db_manager.enhance_ocr_result(ocr_result['text'], basic_info)

        # 4. 如果需要，保存到记录数据库
        save_record = data.get('save_record', False)
        user_id = data.get('user_id', 1)

        record_info = None
        if save_record and enhanced_info.get('name'):
            record_result = db_manager.add_medication_record(
                user_id=user_id,
                medicine_info=enhanced_info
            )
            if record_result['success']:
                record_info = record_result['record']

        return jsonify({
            'success': True,
            'ocr': {
                'text': ocr_result['text'],
                'confidence': ocr_result.get('confidence', 0)
            },
            'basic_info': basic_info,
            'enhanced_info': enhanced_info,
            'record_saved': save_record,
            'record': record_info,
            'has_external_match': enhanced_info.get('external_match', False)
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 3. 用户管理接口 ==========

@app.route('/user/register', methods=['POST'])
def user_register():
    """用户注册/登录"""
    try:
        data = request.json
        if not data or not data.get('name'):
            return jsonify({'success': False, 'error': '请输入用户名'}), 400

        result = db_manager.get_or_create_user(data)
        return jsonify(result)

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/user/<int:user_id>/history', methods=['GET'])
def user_history(user_id):
    """获取用户用药历史"""
    days = request.args.get('days', 30, type=int)

    history = db_manager.get_user_medication_history(user_id, days)

    return jsonify({
        'success': True,
        'user_id': user_id,
        'days': days,
        'count': len(history),
        'history': history
    })


@app.route('/user/<int:user_id>/record/add', methods=['POST'])
def add_user_record(user_id):
    """为用户添加用药记录"""
    try:
        data = request.json
        if not data or not data.get('medicine_name'):
            return jsonify({'success': False, 'error': '请输入药品名称'}), 400

        medicine_info = {
            'name': data.get('medicine_name'),
            'manufacturer': data.get('manufacturer', ''),
            'usage': data.get('usage', ''),
            'dosage': data.get('dosage', '')
        }

        result = db_manager.add_medication_record(
            user_id=user_id,
            medicine_info=medicine_info,
            intake_time=data.get('intake_time'),
            notes=data.get('notes', '')
        )

        return jsonify(result)

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 4. 统计接口 ==========

@app.route('/stats/user/<int:user_id>', methods=['GET'])
def user_stats(user_id):
    """用户统计信息"""
    stats = db_manager.get_user_statistics(user_id)

    return jsonify({
        'success': True,
        'user_id': user_id,
        'statistics': stats
    })


@app.route('/stats/database', methods=['GET'])
def database_stats():
    """数据库统计信息"""
    stats = db_manager.get_database_statistics()

    return jsonify({
        'success': True,
        'statistics': stats
    })


# ========== 5. 数据导出接口 ==========

@app.route('/export/user/<int:user_id>', methods=['GET'])
def export_user_data(user_id):
    """导出用户数据"""
    format_type = request.args.get('format', 'json')

    result = db_manager.export_user_data(user_id, format_type)

    if result['success']:
        return jsonify(result)
    else:
        return jsonify(result), 404


# ========== 6. 批量操作接口 ==========

@app.route('/batch/ocr_records', methods=['POST'])
def batch_ocr_records():
    """
    批量处理OCR记录并保存到数据库
    用于导入历史数据
    """
    try:
        data = request.json
        records = data.get('records', [])
        user_id = data.get('user_id', 1)

        if not records:
            return jsonify({'success': False, 'error': '没有记录数据'}), 400

        success_count = 0
        failed_count = 0
        results = []

        for i, record in enumerate(records):
            try:
                # 处理OCR文本
                ocr_text = record.get('text', '')
                if not ocr_text:
                    continue

                # 提取信息
                basic_info = info_extractor.extract_info(ocr_text)
                enhanced_info = db_manager.enhance_ocr_result(ocr_text, basic_info)

                # 保存记录
                record_result = db_manager.add_medication_record(
                    user_id=user_id,
                    medicine_info=enhanced_info,
                    intake_time=record.get('time')
                )

                if record_result['success']:
                    success_count += 1
                    results.append({
                        'index': i,
                        'medicine': enhanced_info.get('name'),
                        'record_id': record_result.get('record_id')
                    })
                else:
                    failed_count += 1

            except Exception as e:
                failed_count += 1
                print(f"处理记录 {i} 失败: {e}")

        return jsonify({
            'success': True,
            'summary': {
                'total': len(records),
                'success': success_count,
                'failed': failed_count
            },
            'results': results[:20]  # 只返回前20条
        })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ========== 7. 智能建议接口 ==========

@app.route('/suggest/medicine', methods=['GET'])
def suggest_medicine():
    """药品名称智能建议"""
    keyword = request.args.get('q', '').strip()
    limit = request.args.get('limit', 10, type=int)

    if not keyword:
        return jsonify({
            'success': False,
            'error': '请输入关键词'
        }), 400

    # 搜索药品名称
    results = db_manager.search_medicine(keyword, 'name', limit)
    suggestions = [result['name'] for result in results]

    # 去重
    unique_suggestions = []
    seen = set()
    for suggestion in suggestions:
        if suggestion not in seen:
            seen.add(suggestion)
            unique_suggestions.append(suggestion)

    return jsonify({
        'success': True,
        'keyword': keyword,
        'suggestions': unique_suggestions[:limit]
    })


@app.route('/api-docs', methods=['GET'])
def api_docs():
    """API文档页面"""
    docs = {
        'service': '健康助手AI服务',
        'version': '3.0',
        'description': '药品识别与管理API服务',
        'endpoints': {
            '测试': {
                'GET /test': '服务状态测试',
                'GET /debug/env': '环境变量调试'
            },
            'OCR识别': {
                'POST /ocr': '基础OCR识别',
                'POST /ocr/enhanced': '增强OCR识别',
                'POST /ocr/enhanced_with_db': 'OCR+数据库增强'
            },
            '药品数据库': {
                'GET /medicine/search': '搜索药品',
                'GET /medicine/detail/<isbn>': '药品详情'
            },
            '用户管理': {
                'POST /user/register': '用户注册/登录',
                'GET /user/<id>/history': '用药历史',
                'POST /user/<id>/record/add': '添加记录'
            },
            '统计信息': {
                'GET /stats/user/<id>': '用户统计',
                'GET /stats/database': '数据库统计'
            },
            '数据导出': {
                'GET /export/user/<id>': '导出用户数据'
            },
            '老年人友好': {
                'POST /elderly/scan': '老年人专用扫描'
            }
        },
        'database_info': {
            'medicine_db': 'medicine_info.db (166,884条记录)',
            'record_db': 'record_info.db (用户记录)'
        }
    }

    return jsonify(docs)