import os


class Config:
    # Flask配置
    SECRET_KEY = os.environ.get('SECRET_KEY', 'health-assistant-secret-key')

    # 百度OCR配置
    BAIDU_API_KEY = os.environ.get('BAIDU_API_KEY', '')
    BAIDU_SECRET_KEY = os.environ.get('BAIDU_SECRET_KEY', '')

    # 数据库配置
    MEDICINE_DB_PATH = 'medicine_info.db'
    RECORD_DB_PATH = 'record_info.db'

    # API配置
    API_PREFIX = '/api/v1'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB

    # 功能开关
    ENABLE_EXTERNAL_DB = True
    ENABLE_USER_RECORDS = True
    ENABLE_STATISTICS = True

    @classmethod
    def check_config(cls):
        """检查配置"""
        issues = []

        if not cls.BAIDU_API_KEY or not cls.BAIDU_SECRET_KEY:
            issues.append("百度OCR API密钥未设置，OCR功能可能受限")

        if not os.path.exists(cls.MEDICINE_DB_PATH):
            issues.append(f"药品数据库不存在: {cls.MEDICINE_DB_PATH}")

        if not os.path.exists(cls.RECORD_DB_PATH):
            print(f"注意: 记录数据库不存在，将自动创建: {cls.RECORD_DB_PATH}")

        return issues


# 使用配置
config = Config()