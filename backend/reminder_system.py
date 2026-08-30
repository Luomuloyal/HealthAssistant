import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import os


class MedicineReminder:
    def __init__(self, data_file='medicine_data.json'):
        self.data_file = data_file
        self.reminders = self.load_data()

    def load_data(self) -> Dict:
        """加载提醒数据"""
        if os.path.exists(self.data_file):
            with open(self.data_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {}

    def save_data(self):
        """保存数据"""
        with open(self.data_file, 'w', encoding='utf-8') as f:
            json.dump(self.reminders, f, ensure_ascii=False, indent=2)

    def set_reminder(self, user_id: str, medicine_name: str, dosage: str,
                     frequency: str, start_date: str = None,
                     total_amount: int = None) -> Dict:
        """
        设置用药提醒
        """
        if user_id not in self.reminders:
            self.reminders[user_id] = []

        reminder = {
            'id': len(self.reminders[user_id]) + 1,
            'medicine_name': medicine_name,
            'dosage': dosage,
            'frequency': frequency,
            'start_date': start_date or datetime.now().strftime('%Y-%m-%d'),
            'total_amount': total_amount,
            'remaining_amount': total_amount,
            'last_taken': None,
            'next_reminder': None,
            'active': True,
            'created_at': datetime.now().isoformat()
        }

        # 计算下一次提醒时间
        self.calculate_next_reminder(reminder)

        self.reminders[user_id].append(reminder)
        self.save_data()

        return reminder

    def calculate_next_reminder(self, reminder: Dict):
        """计算下一次提醒时间"""
        now = datetime.now()

        # 根据频率设置下次提醒
        frequency = reminder['frequency']

        if '每日1次' in frequency or '每天1次' in frequency:
            next_time = now + timedelta(days=1)
        elif '每日2次' in frequency:
            # 早晚各一次
            if now.hour < 12:
                next_time = now.replace(hour=19, minute=0, second=0)  # 晚上7点
            else:
                next_time = now + timedelta(days=1)
                next_time = next_time.replace(hour=7, minute=0, second=0)  # 早上7点
        elif '每日3次' in frequency:
            # 早中晚
            if now.hour < 8:
                next_time = now.replace(hour=12, minute=0, second=0)  # 中午12点
            elif now.hour < 16:
                next_time = now.replace(hour=20, minute=0, second=0)  # 晚上8点
            else:
                next_time = now + timedelta(days=1)
                next_time = next_time.replace(hour=7, minute=0, second=0)  # 早上7点
        elif '每4小时' in frequency:
            next_time = now + timedelta(hours=4)
        elif '每周' in frequency:
            next_time = now + timedelta(weeks=1)
        else:
            # 默认每日一次
            next_time = now + timedelta(days=1)

        reminder['next_reminder'] = next_time.isoformat()

    def get_today_reminders(self, user_id: str) -> List[Dict]:
        """获取今日所有提醒"""
        if user_id not in self.reminders:
            return []

        today = datetime.now().date()
        today_reminders = []

        for reminder in self.reminders[user_id]:
            if not reminder['active']:
                continue

            next_reminder = datetime.fromisoformat(reminder['next_reminder'])
            if next_reminder.date() == today:
                # 计算剩余时间
                time_diff = next_reminder - datetime.now()
                hours_remaining = time_diff.total_seconds() / 3600

                reminder_copy = reminder.copy()
                reminder_copy['hours_remaining'] = max(0, round(hours_remaining, 1))
                reminder_copy['status'] = self.get_reminder_status(reminder_copy)

                today_reminders.append(reminder_copy)

        # 按时间排序
        today_reminders.sort(key=lambda x: x['next_reminder'])

        return today_reminders

    def get_reminder_status(self, reminder: Dict) -> str:
        """获取提醒状态"""
        hours_remaining = reminder.get('hours_remaining', 24)

        if hours_remaining <= 0:
            return '立即用药'
        elif hours_remaining <= 1:
            return '1小时内用药'
        elif hours_remaining <= 3:
            return '3小时内用药'
        else:
            return '今日用药'

    def mark_taken(self, user_id: str, reminder_id: int):
        """标记为已服用"""
        if user_id not in self.reminders:
            return False

        for reminder in self.reminders[user_id]:
            if reminder['id'] == reminder_id:
                reminder['last_taken'] = datetime.now().isoformat()

                # 减少剩余药量
                if reminder['remaining_amount'] is not None:
                    reminder['remaining_amount'] -= 1

                # 重新计算下次提醒
                self.calculate_next_reminder(reminder)

                self.save_data()
                return True

        return False

    def check_inventory(self, user_id: str) -> List[Dict]:
        """检查药品存量"""
        low_stock = []

        if user_id not in self.reminders:
            return low_stock

        for reminder in self.reminders[user_id]:
            if (reminder['remaining_amount'] is not None and
                    reminder['remaining_amount'] <= 3):  # 少于3个单位时提醒

                low_stock.append({
                    'medicine_name': reminder['medicine_name'],
                    'remaining': reminder['remaining_amount'],
                    'message': f'{reminder["medicine_name"]}仅剩{reminder["remaining_amount"]}次用量'
                })

        return low_stock

    def get_upcoming_refills(self, user_id: str, days_ahead: int = 7) -> List[Dict]:
        """获取近期需要补充的药品"""
        upcoming = []

        if user_id not in self.reminders:
            return upcoming

        today = datetime.now()
        end_date = today + timedelta(days=days_ahead)

        for reminder in self.reminders[user_id]:
            if reminder['remaining_amount'] is None:
                continue

            # 估算用完日期
            daily_usage = self.estimate_daily_usage(reminder['frequency'])
            if daily_usage > 0:
                days_remaining = reminder['remaining_amount'] / daily_usage
                finish_date = today + timedelta(days=days_remaining)

                if finish_date <= end_date:
                    upcoming.append({
                        'medicine_name': reminder['medicine_name'],
                        'finish_date': finish_date.strftime('%Y-%m-%d'),
                        'remaining_days': round(days_remaining, 1),
                        'urgency': '紧急' if days_remaining <= 2 else '建议补充'
                    })

        return upcoming

    def estimate_daily_usage(self, frequency: str) -> float:
        """估算每日用量"""
        if '每日1次' in frequency:
            return 1.0
        elif '每日2次' in frequency:
            return 2.0
        elif '每日3次' in frequency:
            return 3.0
        elif '每4小时' in frequency:
            return 6.0  # 24/4
        elif '每周' in frequency:
            return 1 / 7
        else:
            return 1.0  # 默认

    def get_medication_history(self, user_id: str, days: int = 30) -> Dict:
        """获取用药历史"""
        history = {
            'total_medicines': 0,
            'active_reminders': 0,
            'compliance_rate': 0,
            'recent_takings': []
        }

        if user_id not in self.reminders:
            return history

        active_count = 0
        taken_count = 0
        total_count = 0

        cutoff_date = datetime.now() - timedelta(days=days)

        for reminder in self.reminders[user_id]:
            total_count += 1

            if reminder['active']:
                active_count += 1

            if reminder['last_taken']:
                last_taken = datetime.fromisoformat(reminder['last_taken'])
                if last_taken >= cutoff_date:
                    taken_count += 1

                    history['recent_takings'].append({
                        'medicine_name': reminder['medicine_name'],
                        'last_taken': reminder['last_taken'],
                        'dosage': reminder['dosage']
                    })

        history['total_medicines'] = total_count
        history['active_reminders'] = active_count
        history['compliance_rate'] = round(taken_count / max(active_count, 1) * 100, 1)

        return history