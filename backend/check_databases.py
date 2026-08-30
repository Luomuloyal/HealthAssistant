import sqlite3
import os
import sys


def inspect_database(db_path, db_name):
    """检查数据库结构"""
    if not os.path.exists(db_path):
        print(f"数据库文件不存在: {db_path}")
        return

    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        print(f"\n{'=' * 50}")
        print(f"数据库: {db_name}")
        print(f"文件: {db_path}")
        print(f"{'=' * 50}")

        # 查看所有表
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = cursor.fetchall()

        if not tables:
            print("数据库中没有表")
            return

        print(f"共有 {len(tables)} 个表:")

        # 查看每个表的结构和数据
        for table_info in tables:
            table_name = table_info[0]
            print(f"\n表名: {table_name}")

            # 查看表结构
            cursor.execute(f"PRAGMA table_info({table_name})")
            columns = cursor.fetchall()
            print("  列结构:")
            for col in columns:
                print(f"    - {col[1]} ({col[2]})")

            # 查看数据量
            cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
            count = cursor.fetchone()[0]
            print(f"  数据量: {count} 条")

            # 查看前几条数据
            if count > 0:
                cursor.execute(f"SELECT * FROM {table_name} LIMIT 3")
                rows = cursor.fetchall()
                print(f"  前{len(rows)}条数据:")
                for i, row in enumerate(rows):
                    print(f"    第{i + 1}行: {row}")

        conn.close()

    except Exception as e:
        print(f"检查数据库时出错: {e}")


if __name__ == '__main__':
    # 替换为你的数据库文件名
    databases = {
        '药品信息数据库': 'medicine_info.db',  # 第一个数据库
        '录入信息数据库': 'record_info.db'  # 第二个数据库
    }

    for db_name, db_file in databases.items():
        inspect_database(db_file, db_name)