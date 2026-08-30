import sqlite3
import os

# 只改这一行：替换为你的db文件名
DB_FILE = "medicine_info.db"

# 连接数据库并查询表名
if not os.path.exists(DB_FILE):
    print(f"❌ 没找到{DB_FILE}文件，请确认路径！")
else:
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    # 查询所有用户创建的表名（过滤SQLite自带的系统表）
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
    tables = cursor.fetchall()
    conn.close()

    if tables:
        print("✅ 你的数据库里的表名如下：")
        for idx, table in enumerate(tables, 1):
            print(f"第{idx}个表名：{table[0]}")  # table[0]就是表名
    else:
        print("❌ 你的数据库里没有用户创建的表（可能是空库或文件错误）！")