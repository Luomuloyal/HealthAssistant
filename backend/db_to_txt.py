import sqlite3
import os

def get_all_table_names(conn: sqlite3.Connection) -> list:
    """
    获取数据库中所有表的名称
    :param conn: SQLite数据库连接对象
    :return: 表名列表
    """
    cursor = conn.cursor()
    # 查询SQLite系统表，获取所有用户创建的表名
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
    # 提取查询结果中的表名（fetchall()返回元组列表，每个元组第一个元素是表名）
    tables = [table[0] for table in cursor.fetchall()]
    cursor.close()
    return tables

def get_table_structure(conn: sqlite3.Connection, table_name: str) -> list:
    """
    获取指定表的字段名（表结构）
    :param conn: SQLite数据库连接对象
    :param table_name: 表名
    :return: 字段名列表
    """
    cursor = conn.cursor()
    # PRAGMA table_info(表名) 用于查询表的字段信息，返回结果包含字段名、类型等
    cursor.execute(f"PRAGMA table_info({table_name});")
    # 提取每个字段的名称（结果中第2列是字段名）
    fields = [field[1] for field in cursor.fetchall()]
    cursor.close()
    return fields

def read_table_data(conn: sqlite3.Connection, table_name: str) -> list:
    """
    读取指定表的所有数据
    :param conn: SQLite数据库连接对象
    :param table_name: 表名
    :return: 表数据（二维列表，每行是一条数据，每列是字段值）
    """
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM {table_name};")
    # fetchall()返回所有数据，每条数据是一个元组，转为列表方便处理
    data = [list(row) for row in cursor.fetchall()]
    cursor.close()
    return data

def write_to_txt(db_file: str, txt_file: str = "medicine_info_all_data.txt") -> None:
    """
    读取SQLite数据库所有表的结构和数据，写入TXT文件
    :param db_file: SQLite数据库文件路径
    :param txt_file: 输出的TXT文件路径
    """
    # 检查数据库文件是否存在
    if not os.path.exists(db_file):
        raise FileNotFoundError(f"数据库文件 {db_file} 不存在，请检查路径！")

    # 1. 连接SQLite数据库（如果文件不存在会创建，但这里我们要读取已有文件，所以先检查）
    conn = sqlite3.connect(db_file)
    try:
        # 2. 获取所有表名
        tables = get_all_table_names(conn)
        if not tables:
            print("数据库中没有用户创建的表！")
            return

        # 3. 打开TXT文件，准备写入（'w'模式会覆盖已有文件，'encoding=utf-8'避免中文乱码）
        with open(txt_file, "w", encoding="utf-8") as f:
            f.write("=" * 80 + "\n")
            f.write(f"SQLite数据库 {db_file} 数据导出结果\n")
            f.write(f"导出时间：{os.popen('date /t').read().strip()} {os.popen('time /t').read().strip()}\n")  # Windows系统获取时间
            f.write("=" * 80 + "\n\n")

            # 4. 遍历每个表，写入表结构和数据
            for idx, table in enumerate(tables, 1):
                f.write(f"【表 {idx}】：{table}\n")
                f.write("-" * 50 + "\n")

                # 获取表字段名
                fields = get_table_structure(conn, table)
                f.write(f"字段名：{', '.join(fields)}\n")
                f.write("-" * 50 + "\n")

                # 获取表数据
                data = read_table_data(conn, table)
                if not data:
                    f.write("该表暂无数据！\n\n")
                    continue

                # 写入数据（每行一条，字段值用制表符分隔，更清晰）
                f.write("表数据：\n")
                for row in data:
                    # 将每个字段值转为字符串，避免非字符串类型（如数字、None）写入报错
                    row_str = "\t".join([str(val) if val is not None else "NULL" for val in row])
                    f.write(row_str + "\n")
                f.write("\n" + "=" * 80 + "\n\n")

        print(f"✅ 数据导出成功！已保存至：{os.path.abspath(txt_file)}")

    except Exception as e:
        print(f"❌ 导出失败：{str(e)}")
    finally:
        # 无论是否出错，最后都要关闭数据库连接
        conn.close()

# 主程序入口
if __name__ == "__main__":
    # 数据库文件名称（与程序同目录时直接写文件名，否则写绝对路径）
    DATABASE_FILE = "medicine_info.db"
    # 调用函数执行导出
    write_to_txt(DATABASE_FILE)