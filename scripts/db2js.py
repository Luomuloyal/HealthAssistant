import sqlite3
import json
import os

# ===================== 仅需修改这3个参数 =====================
DB_FILE = "medicine_info.db"  # 你的db数据库文件名（和此py文件同目录）
TABLE_NAME = "药品数据"  # 你的数据库表名（必填！）
SPLIT_COUNT = 10000  # 每个JS文件的条数（固定1万，不用改）


# =============================================================

def read_db_data():
    """读取数据库表的所有数据（自动获取字段名）"""
    # 检查db文件是否存在
    if not os.path.exists(DB_FILE):
        print(f"❌ 错误：未找到{DB_FILE}文件，请确认文件在同目录！")
        return None

    # 连接数据库
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    try:
        # 1. 获取表的所有字段名
        cursor.execute(f"PRAGMA table_info({TABLE_NAME});")
        fields = [field[1] for field in cursor.fetchall()]
        if not fields:
            print(f"❌ 错误：表{TABLE_NAME}不存在或无字段！")
            return None

        # 2. 读取表的所有数据
        cursor.execute(f"SELECT * FROM {TABLE_NAME};")
        rows = cursor.fetchall()

        # 3. 转换为[{字段1:值1, 字段2:值2}, ...]格式
        data_list = []
        for row in rows:
            row_dict = dict(zip(fields, row))
            # 处理None值（转为空字符串，避免JS里的null）
            for k, v in row_dict.items():
                row_dict[k] = v if v is not None else ""
            data_list.append(row_dict)

        print(f"✅ 读取成功：共{len(data_list)}条数据，字段：{fields}")
        return data_list

    except Exception as e:
        print(f"❌ 读取数据失败：{str(e)}")
        return None
    finally:
        conn.close()


def generate_js_files(data_list):
    """拆分生成JS文件（1万条/文件）"""
    total = len(data_list)
    # 创建存放JS文件的目录（避免混乱）
    js_dir = "js_data"
    if not os.path.exists(js_dir):
        os.makedirs(js_dir)

    # 计算拆分数量
    split_num = (total // SPLIT_COUNT) + 1 if total % SPLIT_COUNT != 0 else total // SPLIT_COUNT

    # 逐批生成JS文件
    for i in range(split_num):
        # 截取当前批次的数据
        start = i * SPLIT_COUNT
        end = min((i + 1) * SPLIT_COUNT, total)
        batch_data = data_list[start:end]

        # 转为JS数组格式（压缩空格，减小体积）
        data_str = json.dumps(batch_data, ensure_ascii=False, separators=(",", ":"))
        # 拼接JS导出语句
        js_content = f"export const medicineData_{i} = {data_str};\n"

        # 写入文件
        js_file = os.path.join(js_dir, f"medicineData_{i}.js")
        with open(js_file, "w", encoding="utf-8") as f:
            f.write(js_content)

        print(f"✅ 生成{js_file}：{len(batch_data)}条数据")

    print(f"\n🎉 全部完成！共生成{split_num}个JS文件，存放于{js_dir}目录")


# 主程序
if __name__ == "__main__":
    # 1. 读取数据库数据
    data = read_db_data()
    if data and len(data) > 0:
        # 2. 生成拆分的JS文件
        generate_js_files(data)
    else:
        print("❌ 无数据可转换！")