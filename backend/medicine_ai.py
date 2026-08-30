import re
import json
from typing import Dict, List, Optional


class MedicineInfoExtractor:
    def __init__(self):
        # 药品关键词库（可扩展）
        self.medicine_keywords = {
            '胶囊': ['胶囊', '软胶囊', '肠溶胶囊'],
            '片剂': ['片', '含片', '泡腾片', '缓释片'],
            '颗粒': ['颗粒', '冲剂', '散剂'],
            '口服液': ['口服液', '糖浆', '合剂'],
            '外用': ['膏', '乳膏', '贴', '喷雾']
        }

        # 医保类型识别
        self.insurance_types = {
            '甲类': ['甲类', '甲类医保'],
            '乙类': ['乙类', '乙类医保', '部分报销'],
            '自费': ['自费', '全自费', '非医保']
        }

        # 常见药品数据库（示例）
        self.medicine_database = {
            '阿莫西林': {
                'type': '抗生素',
                'purpose': '细菌感染',
                'common_dosage': '一次0.5g，每6-8小时1次',
                'warning': '青霉素过敏者禁用'
            },
            '布洛芬': {
                'type': '解热镇痛药',
                'purpose': '发热、疼痛',
                'common_dosage': '一次0.2-0.4g，每4-6小时1次',
                'warning': '胃肠道溃疡者慎用'
            }
            # 可以继续添加更多药品
        }

    def extract_info(self, text: str) -> Dict:
        """
        从OCR文本中提取药品信息
        """
        text = text.strip()

        info = {
            'name': self.extract_medicine_name(text),
            'type': self.detect_medicine_type(text),
            'manufacturer': self.extract_manufacturer(text),
            'usage': self.extract_usage(text),
            'ingredients': self.extract_ingredients(text),
            'insurance_type': self.detect_insurance_type(text),
            'expiry_date': self.extract_expiry_date(text),
            'warning': self.extract_warnings(text)
        }

        # 补充已知药品信息
        self.enrich_with_database(info)

        return info

    def extract_medicine_name(self, text: str) -> str:
        """提取药品名称"""
        lines = text.split('\n')

        # 策略1：查找包含药品类型关键词的行
        for line in lines:
            for med_type, keywords in self.medicine_keywords.items():
                for keyword in keywords:
                    if keyword in line and len(line) < 50:  # 假设药品名不会太长
                        return line.strip()

        # 策略2：第一行非空内容
        for line in lines:
            if line.strip() and len(line.strip()) < 30:
                return line.strip()

        return "未知药品"

    def extract_manufacturer(self, text: str) -> str:
        """提取生产厂家"""
        patterns = [
            r'生产[厂企]家?[:：]\s*(.+)',
            r'[生产][企厂]业?[:：]\s*(.+)',
            r'[\u4e00-\u9fa5]{2,}公司',
            r'[\u4e00-\u9fa5]{2,}制药',
            r'[\u4e00-\u9fa5]{2,}药业'
        ]

        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(0)

        return "未知厂家"

    def extract_usage(self, text: str) -> str:
        """提取用法用量"""
        patterns = [
            r'用法用量[:：]\s*(.+?)(?:\n|$)',
            r'[用服]法[:：]\s*(.+?)(?:\n|$)',
            r'一次[0-9]+[粒片袋gml毫升][，,、].+?次',
            r'每日?[0-9]+次',
            r'[饭早中晚睡前][前后]?[0-9]*分钟?服用'
        ]

        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(0)

        return "请按医嘱服用"

    def extract_ingredients(self, text: str) -> List[str]:
        """提取成分"""
        patterns = [
            r'成分[:：]\s*(.+?)(?:\n|功效)',
            r'主要成分[:：]\s*(.+)',
            r'每[粒片袋].+?含(.+?)[0-9]'
        ]

        ingredients = []
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                parts = re.split('[，,、]', match.group(1))
                ingredients.extend([p.strip() for p in parts if p.strip()])

        return ingredients if ingredients else ["成分信息未识别"]

    def detect_insurance_type(self, text: str) -> str:
        """检测医保类型"""
        text_lower = text.lower()

        for ins_type, keywords in self.insurance_types.items():
            for keyword in keywords:
                if keyword in text_lower:
                    return ins_type

        return "未知"

    def extract_expiry_date(self, text: str) -> str:
        """提取有效期"""
        patterns = [
            r'有效期至[:：]?\s*(\d{4}[年月.-]\d{1,2}[月日]?)',
            r'失效期[:：]?\s*(\d{4}[年月.-]\d{1,2}[月日]?)',
            r'EXP[:：]?\s*(\d{4}[年月.-]\d{1,2}[月日]?)'
        ]

        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(1)

        return "请查看包装"

    def extract_warnings(self, text: str) -> str:
        """提取注意事项"""
        warning_keywords = ['禁忌', '慎用', '禁用', '注意', '不良反应', '警告']

        lines = text.split('\n')
        warnings = []

        for i, line in enumerate(lines):
            for keyword in warning_keywords:
                if keyword in line:
                    # 获取这一行和下一行
                    warning_text = line
                    if i + 1 < len(lines):
                        warning_text += " " + lines[i + 1]
                    warnings.append(warning_text)

        return "；".join(warnings[:3]) if warnings else "请仔细阅读说明书"

    def detect_medicine_type(self, text: str) -> str:
        """检测药品类型"""
        for med_type, keywords in self.medicine_keywords.items():
            for keyword in keywords:
                if keyword in text:
                    return med_type

        return "其他"

    def enrich_with_database(self, info: Dict):
        """用已知数据库丰富信息"""
        name = info['name']

        # 模糊匹配药品名
        for known_name, known_info in self.medicine_database.items():
            if known_name in name or name in known_name:
                info.update(known_info)
                break

    def extract_detailed_info(self, text: str) -> Dict:
        """提取详细信息"""
        basic_info = self.extract_info(text)

        # 添加更多分析
        detailed_info = {
            **basic_info,
            'text_length': len(text),
            'line_count': len(text.split('\n')),
            'contains_dosage': '一次' in text or '每日' in text,
            'contains_warning': any(keyword in text for keyword in ['禁忌', '慎用', '注意']),
            'suggested_storage': self.suggest_storage(basic_info['type'])
        }

        return detailed_info

    def suggest_storage(self, medicine_type: str) -> str:
        """建议储存方式"""
        suggestions = {
            '胶囊': '密封，避光，阴凉干燥处保存',
            '片剂': '密封，防潮',
            '颗粒': '密封，防潮，避光',
            '口服液': '密封，阴凉处保存',
            '外用': '密封，避免高温'
        }

        return suggestions.get(medicine_type, '请按说明书要求储存')

    def parse_prescription(self, text: str) -> Dict:
        """解析处方"""
        lines = text.split('\n')

        prescription = {
            'patient_name': self.extract_patient_name(lines),
            'date': self.extract_date(text),
            'doctor': self.extract_doctor(lines),
            'diagnosis': self.extract_diagnosis(lines),
            'medicines': []
        }

        # 提取药品信息
        current_medicine = {}
        for line in lines:
            line = line.strip()

            # 检测药品行（包含用量信息）
            if any(keyword in line for keyword in ['用法', '用量', '一次', '每日']):
                if current_medicine:
                    prescription['medicines'].append(current_medicine)
                    current_medicine = {}

            # 提取药品名
            if not current_medicine.get('name') and len(line) < 30:
                for med_type in self.medicine_keywords:
                    if any(keyword in line for keyword in self.medicine_keywords[med_type]):
                        current_medicine['name'] = line

            # 提取用量
            dosage_match = re.search(r'一次[0-9]+[粒片袋gml]', line)
            if dosage_match and 'dosage' not in current_medicine:
                current_medicine['dosage'] = dosage_match.group(0)

            # 提取频次
            freq_match = re.search(r'每日?[0-9]+次', line)
            if freq_match and 'frequency' not in current_medicine:
                current_medicine['frequency'] = freq_match.group(0)

        if current_medicine:
            prescription['medicines'].append(current_medicine)

        return prescription

    def extract_patient_name(self, lines: List[str]) -> str:
        """提取患者姓名"""
        for line in lines:
            if '姓名' in line or '患者' in line:
                parts = line.split(':')
                if len(parts) > 1:
                    return parts[1].strip()
        return ""

    def extract_date(self, text: str) -> str:
        """提取日期"""
        date_patterns = [
            r'\d{4}年\d{1,2}月\d{1,2}日',
            r'\d{4}-\d{1,2}-\d{1,2}',
            r'\d{4}/\d{1,2}/\d{1,2}'
        ]

        for pattern in date_patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(0)

        return ""

    def extract_doctor(self, lines: List[str]) -> str:
        """提取医生信息"""
        for line in lines:
            if '医师' in line or '医生' in line or 'Dr.' in line:
                return line.strip()
        return ""

    def extract_diagnosis(self, lines: List[str]) -> str:
        """提取诊断信息"""
        diagnosis_keywords = ['诊断', '临床诊断', '印象', '拟诊']

        for i, line in enumerate(lines):
            for keyword in diagnosis_keywords:
                if keyword in line:
                    return line.replace(keyword, '').replace(':', '').strip()

        return ""