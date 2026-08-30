import os
import sys
import os
try:
    from dotenv import load_dotenv
    load_dotenv()
except Exception:
    # python-dotenv not installed; rely on environment variables
    pass

from datetime import datetime


def check_environment():
    """检查运行环境"""
    print("=" * 60)
    print("健康助手AI服务 - 启动检查")
    print(f"时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)

    # 检查Python版本
    print(f"Python版本: {sys.version}")

    # 检查依赖
    try:
        import flask
        print(f"✓ Flask: {flask.__version__}")
    except ImportError:
        print("✗ Flask未安装")
        return False

    try:
        import sqlite3
        print(f"✓ SQLite: {sqlite3.sqlite_version}")
    except ImportError:
        print("✗ SQLite未安装")
        return False

    # 检查数据库文件
    if os.path.exists('medicine_info.db'):
        size = os.path.getsize('medicine_info.db') / (1024 * 1024)
        print(f"✓ 药品数据库: medicine_info.db ({size:.2f} MB)")
    else:
        print("✗ 药品数据库不存在: medicine_info.db")
        return False

    if os.path.exists('record_info.db'):
        size = os.path.getsize('record_info.db') / 1024
        print(f"✓ 记录数据库: record_info.db ({size:.2f} KB)")
    else:
        print("⚠ 记录数据库不存在，将自动创建")

    # 检查OCR配置
    baidu_key = os.environ.get('BAIDU_API_KEY', '')
    if baidu_key:
        print(f"✓ 百度OCR API已配置")
    else:
        print("⚠ 百度OCR API未配置，OCR功能将受限")

    print("=" * 60)
    return True


def main():
    """主启动函数"""
    if not check_environment():
        print("环境检查失败，请解决问题后重试")
        sys.exit(1)

    # 导入配置
    from config import config

    # 检查配置问题
    issues = config.check_config()
    if issues:
        print("\n配置检查发现问题:")
        for issue in issues:
            print(f"  ⚠ {issue}")

    # 启动服务器
    print("\n正在启动服务器...")

    try:
        from main import app

        port = int(os.environ.get('PORT', 5000))

        print(f"\n服务器已启动:")
        print(f"  本地访问: http://localhost:{port}")
        print(f"  接口文档: http://localhost:{port}/api-docs")
        print(f"  测试接口: http://localhost:{port}/test")
        print(f"\n按 Ctrl+C 停止服务器")

        # 在生产环境中使用更稳定的服务器
        if os.environ.get('ENV') == 'production':
            try:
                from waitress import serve
            except ImportError:
                print("waitress 未安装，请在生产环境中安装 waitress (pip install waitress)")
                sys.exit(1)
            serve(app, host='0.0.0.0', port=port)
        else:
            app.run(host='0.0.0.0', port=port, debug=False)

    except Exception as e:
        print(f"启动失败: {e}")
        sys.exit(1)


if __name__ == '__main__':
    main()