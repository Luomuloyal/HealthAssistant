import sqlite3
import json
import os
from datetime import datetime
from typing import Dict, List, Any, Optional


class FinalDatabaseManager:
    def __init__(self,
                 medicine_db='medicine_info.db',
                 record_db='record_info.db'):
        self.medicine_db = medicine_db
        self.record_db = record_db
        print(f"数据库管理器初始化完成")
        print(f"药品数据库: {medicine_db}, 记录数: {self.get_medicine_count()}")
        print(f"记录数据库: {record_db}, 用户数: {self.get_user_count()}")

    def get_medicine_count(self):
        """获取药品数量"""
        try:
            conn = sqlite3.connect(self.medicine_db)
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM 药品数据")
            count = cursor.fetchone()[0]
            conn.close()
            return count
        except:
            return 0

    def get_user_count(self):
        """获取用户数量"""
        try:
            conn = sqlite3.connect(self.record_db)
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM user_profile")
            count = cursor.fetchone()[0]
            conn.close()
            return count
        except:
            return 0

    # ========== 核心功能：药品搜索 ==========

    def search_medicine(self, keyword: str, search_type: str = "name", limit: int = 20) -> List[Dict]:
        """
        智能药品搜索
        search_type: name, manufacturer, isbn, standard_code, all
        """
        if not keyword or not keyword.strip():
            return []

        keyword = keyword.strip()

        try:
            conn = sqlite3.connect(self.medicine_db)
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            if search_type == "name":
                # 名称搜索：支持模糊匹配
                cursor.execute('''
                    SELECT * FROM 药品数据 
                    WHERE name LIKE ? 
                    ORDER BY 
                        CASE 
                            WHEN name = ? THEN 1
                            WHEN name LIKE ? THEN 2
                            ELSE 3
                        END,
                        length(name)
                    LIMIT ?
                ''', (f'%{keyword}%', keyword, f'{keyword}%', limit))

            elif search_type == "manufacturer":
                # 厂家搜索
                cursor.execute('''
                    SELECT * FROM 药品数据 
                    WHERE manyfacturer LIKE ?
                    LIMIT ?
                ''', (f'%{keyword}%', limit))

            elif search_type == "isbn":
                # ISBN精确搜索
                cursor.execute('''
                    SELECT * FROM 药品数据 
                    WHERE isbn = ?
                    LIMIT ?
                ''', (keyword, limit))

            elif search_type == "standard_code":
                # 标准码搜索
                cursor.execute('''
                    SELECT * FROM 药品数据 
                    WHERE standard_code LIKE ?
                    LIMIT ?
                ''', (f'%{keyword}%', limit))

            elif search_type == "all":
                # 综合搜索
                cursor.execute('''
                    SELECT * FROM 药品数据 
                    WHERE name LIKE ? 
                       OR manyfacturer LIKE ?
                       OR isbn LIKE ?
                       OR standard_code LIKE ?
                    LIMIT ?
                ''', (f'%{keyword}%', f'%{keyword}%', f'%{keyword}%', f'%{keyword}%', limit))

            rows = cursor.fetchall()
            results = []

            for row in rows:
                # 处理标准码（可能有多个，用分号分隔）
                standard_codes = row['standard_code']
                if standard_codes and '；' in str(standard_codes):
                    codes = str(standard_codes).split('；')
                else:
                    codes = [standard_codes] if standard_codes else []

                results.append({
                    'name': row['name'],
                    'isbn': row['isbn'],
                    'manufacturer': row['manyfacturer'],
                    'standard_codes': codes,
                    'match_type': search_type
                })

            conn.close()
            return results

        except Exception as e:
            print(f"搜索药品失败: {e}")
            return []

    def get_medicine_detail(self, isbn: str) -> Optional[Dict]:
        """根据ISBN获取药品详细信息"""
        try:
            conn = sqlite3.connect(self.medicine_db)
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            cursor.execute('''
                SELECT * FROM 药品数据 
                WHERE isbn = ?
            ''', (isbn,))

            row = cursor.fetchone()
            conn.close()

            if row:
                # 处理标准码
                standard_codes = row['standard_code']
                if standard_codes and '；' in str(standard_codes):
                    codes = str(standard_codes).split('；')
                else:
                    codes = [standard_codes] if standard_codes else []

                return {
                    'name': row['name'],
                    'isbn': row['isbn'],
                    'manufacturer': row['manyfacturer'],
                    'standard_codes': codes,
                    'source': 'external_database'
                }
            return None

        except Exception as e:
            print(f"获取药品详情失败: {e}")
            return None

    # ========== 用户管理 ==========

    def get_or_create_user(self, user_data: Dict) -> Dict:
        """获取或创建用户"""
        try:
            conn = sqlite3.connect(self.record_db)
            cursor = conn.cursor()

            name = user_data.get('name', '匿名用户')

            # 检查是否已存在
            cursor.execute('''
                SELECT * FROM user_profile 
                WHERE name = ?
            ''', (name,))

            existing = cursor.fetchone()

            if existing:
                # 返回现有用户
                user_id = existing[0]
                user_info = {
                    'id': user_id,
                    'name': existing[1],
                    'age': existing[2],
                    'gender': existing[3],
                    'create_time': existing[4]
                }
                action = 'existing'
            else:
                # 创建新用户
                cursor.execute('''
                    INSERT INTO user_profile (name, age, gender, create_time)
                    VALUES (?, ?, ?, ?)
                ''', (
                    name,
                    user_data.get('age'),
                    user_data.get('gender', '未知'),
                    datetime.now().isoformat()
                ))

                user_id = cursor.lastrowid
                user_info = {
                    'id': user_id,
                    'name': name,
                    'age': user_data.get('age'),
                    'gender': user_data.get('gender', '未知'),
                    'create_time': datetime.now().isoformat()
                }
                action = 'created'

            conn.commit()
            conn.close()

            return {
                'success': True,
                'user': user_info,
                'action': action
            }

        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    # ========== 用药记录管理 ==========

    def add_medication_record(self, user_id: int, medicine_info: Dict,
                              intake_time: str = None, notes: str = "") -> Dict:
        """添加用药记录"""
        try:
            conn = sqlite3.connect(self.record_db)
            cursor = conn.cursor()

            if not intake_time:
                intake_time = datetime.now().isoformat()

            cursor.execute('''
                INSERT INTO medicine_record 
                (user_id, medicine_name, intake_time, reminder_status)
                VALUES (?, ?, ?, ?)
            ''', (
                user_id,
                medicine_info.get('name', '未知药品'),
                intake_time,
                1  # 默认已提醒
            ))

            record_id = cursor.lastrowid

            # 同时尝试在外部数据库中查找详细信息
            external_info = None
            if medicine_info.get('name'):
                search_results = self.search_medicine(medicine_info['name'], "name", 1)
                if search_results:
                    external_info = search_results[0]

            conn.commit()
            conn.close()

            return {
                'success': True,
                'record_id': record_id,
                'record': {
                    'id': record_id,
                    'user_id': user_id,
                    'medicine_name': medicine_info.get('name'),
                    'intake_time': intake_time,
                    'external_info': external_info
                }
            }

        except Exception as e:
            return {
                'success': False,
                'error': str(e)
            }

    def get_user_medication_history(self, user_id: int, days: int = 30) -> List[Dict]:
        """获取用户用药历史"""
        try:
            conn = sqlite3.connect(self.record_db)
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            # 计算日期范围
            from datetime import datetime, timedelta
            cutoff_date = (datetime.now() - timedelta(days=days)).isoformat()

            cursor.execute('''
                SELECT mr.*, up.name as user_name
                FROM medicine_record mr
                LEFT JOIN user_profile up ON mr.user_id = up.id
                WHERE mr.user_id = ? AND mr.intake_time >= ?
                ORDER BY mr.intake_time DESC
            ''', (user_id, cutoff_date))

            rows = cursor.fetchall()
            history = []

            for row in rows:
                history.append({
                    'id': row['id'],
                    'user_id': row['user_id'],
                    'user_name': row['user_name'],
                    'medicine_name': row['medicine_name'],
                    'intake_time': row['intake_time'],
                    'reminder_status': row['reminder_status'],
                    'date': row['intake_time'].split('T')[0] if row['intake_time'] else ''
                })

            conn.close()
            return history

        except Exception as e:
            print(f"获取用药历史失败: {e}")
            return []

    # ========== OCR增强功能 ==========

    def enhance_ocr_result(self, ocr_text: str, basic_info: Dict) -> Dict:
        """
        使用外部数据库增强OCR结果
        返回增强后的药品信息
        """
        enhanced_info = basic_info.copy()

        # 设置默认值
        enhanced_info.setdefault('name', '未知药品')
        enhanced_info.setdefault('manufacturer', '未知厂家')
        enhanced_info.setdefault('external_match', False)
        enhanced_info.setdefault('external_source', 'local')

        # 尝试从OCR文本中提取关键信息
        extracted_name = self._extract_medicine_name(ocr_text)
        extracted_manufacturer = self._extract_manufacturer(ocr_text)

        # 如果有提取到的名称，优先使用
        if extracted_name and extracted_name != '未知药品':
            enhanced_info['ocr_extracted_name'] = extracted_name
            search_name = extracted_name
        else:
            search_name = enhanced_info['name']

        # 在外部数据库中搜索
        search_results = self.search_medicine(search_name, "name", 3)

        if search_results:
            # 找到最佳匹配
            best_match = self._find_best_match(search_results, enhanced_info, ocr_text)

            if best_match:
                enhanced_info.update({
                    'external_match': True,
                    'external_source': 'database',
                    'database_name': best_match['name'],
                    'database_isbn': best_match['isbn'],
                    'database_manufacturer': best_match['manufacturer'],
                    'database_standard_codes': best_match['standard_codes'],
                    'match_confidence': self._calculate_match_confidence(enhanced_info, best_match, ocr_text)
                })

                # 如果本地信息不完整，使用数据库信息补充
                if enhanced_info['name'] == '未知药品':
                    enhanced_info['name'] = best_match['name']

                if enhanced_info['manufacturer'] == '未知厂家':
                    enhanced_info['manufacturer'] = best_match['manufacturer']

        # 添加OCR原始文本（截断）
        enhanced_info['ocr_preview'] = ocr_text[:200] + ('...' if len(ocr_text) > 200 else '')
        enhanced_info['ocr_length'] = len(ocr_text)

        return enhanced_info

    def _extract_medicine_name(self, text: str) -> str:
        """从文本中提取药品名称"""
        lines = text.split('\n')

        for line in lines:
            line = line.strip()
            # 跳过空行和太长的行
            if not line or len(line) > 50:
                continue

            # 检查是否包含药品关键词
            medicine_keywords = ['胶囊', '片', '颗粒', '丸', '口服液', '软膏', '注射液', '合剂', '糖浆']
            if any(keyword in line for keyword in medicine_keywords):
                return line

            # 检查是否是中文名称（2-20个字符）
            if 2 <= len(line) <= 20:
                # 统计中文字符比例
                import re
                chinese_chars = re.findall(r'[\u4e00-\u9fff]', line)
                if len(chinese_chars) / max(len(line), 1) > 0.6:
                    return line

        return '未知药品'

    def _extract_manufacturer(self, text: str) -> str:
        """从文本中提取生产厂家"""
        manufacturer_keywords = ['公司', '制药', '药业', '集团', '厂', '有限']

        lines = text.split('\n')
        for line in lines:
            line = line.strip()
            if any(keyword in line for keyword in manufacturer_keywords):
                return line

        return '未知厂家'

    def _find_best_match(self, search_results: List[Dict], local_info: Dict, ocr_text: str) -> Optional[Dict]:
        """从搜索结果中找到最佳匹配"""
        if not search_results:
            return None

        # 简单策略：优先选择名称完全匹配的
        local_name = local_info.get('name', '')
        local_manufacturer = local_info.get('manufacturer', '')

        for result in search_results:
            result_name = result['name']
            result_manufacturer = result['manufacturer']

            # 如果名称完全匹配，直接返回
            if local_name and local_name == result_name:
                return result

            # 如果名称部分匹配且厂家匹配
            if local_name and local_name in result_name:
                if local_manufacturer and local_manufacturer in result_manufacturer:
                    return result
                return result

        # 如果没有完全匹配，返回第一个结果
        return search_results[0]

    def _calculate_match_confidence(self, local_info: Dict, external_info: Dict, ocr_text: str) -> float:
        """计算匹配置信度"""
        confidence = 0.0

        # 名称匹配（40%）
        local_name = local_info.get('name', '')
        external_name = external_info.get('name', '')

        if local_name and external_name:
            if local_name == external_name:
                confidence += 0.4
            elif local_name in external_name:
                confidence += 0.3
            elif any(word in external_name for word in local_name.split()):
                confidence += 0.2

        # 厂家匹配（30%）
        local_manufacturer = local_info.get('manufacturer', '')
        external_manufacturer = external_info.get('manufacturer', '')

        if local_manufacturer and external_manufacturer:
            if local_manufacturer == external_manufacturer:
                confidence += 0.3
            elif local_manufacturer in external_manufacturer:
                confidence += 0.2

        # OCR文本中包含药品名称（30%）
        if external_name and external_name in ocr_text:
            confidence += 0.3

        return min(confidence, 1.0)

    # ========== 统计分析 ==========

    def get_user_statistics(self, user_id: int) -> Dict:
        """获取用户统计信息"""
        try:
            conn = sqlite3.connect(self.record_db)
            cursor = conn.cursor()

            # 基础统计
            cursor.execute('''
                SELECT 
                    COUNT(*) as total_records,
                    COUNT(DISTINCT medicine_name) as unique_medicines,
                    DATE(MIN(intake_time)) as first_record,
                    DATE(MAX(intake_time)) as last_record
                FROM medicine_record 
                WHERE user_id = ?
            ''', (user_id,))

            stats = cursor.fetchone()

            # 最近7天统计
            from datetime import datetime, timedelta
            week_ago = (datetime.now() - timedelta(days=7)).isoformat()

            cursor.execute('''
                SELECT DATE(intake_time) as date, COUNT(*) as count
                FROM medicine_record 
                WHERE user_id = ? AND intake_time >= ?
                GROUP BY DATE(intake_time)
                ORDER BY date DESC
            ''', (user_id, week_ago))

            weekly_stats = cursor.fetchall()

            # 常用药品
            cursor.execute('''
                SELECT medicine_name, COUNT(*) as count
                FROM medicine_record 
                WHERE user_id = ?
                GROUP BY medicine_name
                ORDER BY count DESC
                LIMIT 5
            ''', (user_id,))

            top_medicines = cursor.fetchall()

            conn.close()

            return {
                'user_id': user_id,
                'total_records': stats[0] if stats else 0,
                'unique_medicines': stats[1] if stats else 0,
                'first_record': stats[2] if stats else None,
                'last_record': stats[3] if stats else None,
                'weekly_stats': [
                    {'date': row[0], 'count': row[1]} for row in weekly_stats
                ],
                'top_medicines': [
                    {'name': row[0], 'count': row[1]} for row in top_medicines
                ]
            }

        except Exception as e:
            print(f"获取用户统计失败: {e}")
            return {}

    def get_database_statistics(self) -> Dict:
        """获取数据库统计信息"""
        try:
            conn = sqlite3.connect(self.medicine_db)
            cursor = conn.cursor()

            # 总数统计
            cursor.execute("SELECT COUNT(*) FROM 药品数据")
            total_medicines = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(DISTINCT manyfacturer) FROM 药品数据")
            total_manufacturers = cursor.fetchone()[0]

            # 药品类型分布（根据名称关键词）
            medicine_types = {
                '胶囊': 0, '片': 0, '颗粒': 0, '丸': 0,
                '口服液': 0, '注射液': 0, '软膏': 0
            }

            for med_type in medicine_types.keys():
                cursor.execute(f"SELECT COUNT(*) FROM 药品数据 WHERE name LIKE '%{med_type}%'")
                medicine_types[med_type] = cursor.fetchone()[0]

            # 随机采样一些药品
            cursor.execute("SELECT name, manyfacturer FROM 药品数据 ORDER BY RANDOM() LIMIT 5")
            samples = cursor.fetchall()

            conn.close()

            return {
                'total_medicines': total_medicines,
                'total_manufacturers': total_manufacturers,
                'medicine_types': medicine_types,
                'sample_medicines': [
                    {'name': row[0], 'manufacturer': row[1]} for row in samples
                ],
                'last_updated': datetime.now().isoformat()
            }

        except Exception as e:
            print(f"获取数据库统计失败: {e}")
            return {}

    # ========== 数据导出 ==========

    def export_user_data(self, user_id: int, format: str = 'json') -> Dict:
        """导出用户数据"""
        try:
            # 获取用户信息
            conn = sqlite3.connect(self.record_db)
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM user_profile WHERE id = ?", (user_id,))
            user_row = cursor.fetchone()

            if not user_row:
                conn.close()
                return {'success': False, 'error': '用户不存在'}

            user_info = {
                'id': user_row[0],
                'name': user_row[1],
                'age': user_row[2],
                'gender': user_row[3],
                'create_time': user_row[4]
            }

            # 获取用药记录
            history = self.get_user_medication_history(user_id, days=365)

            # 获取统计信息
            statistics = self.get_user_statistics(user_id)

            conn.close()

            export_data = {
                'user': user_info,
                'medication_history': history,
                'statistics': statistics,
                'export_time': datetime.now().isoformat(),
                'format': format
            }

            return {
                'success': True,
                'data': export_data,
                'record_count': len(history)
            }

        except Exception as e:
            return {'success': False, 'error': str(e)}
