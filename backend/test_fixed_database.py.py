
from database_manager import FixedDatabaseManager
import json


def test_fixed_database():
    print("测试适配的数据库管理器...")

    # 初始化
    db = FixedDatabaseManager()

    # 测试1: 搜索药品
    print("\n1. 测试搜索药品")
    results = db.search_medicine_by_name('胶囊', limit=5)
    print(f"找到 {len(results)} 个包含'胶囊'的药品")
    for i, med in enumerate(results):
        print(f"  {i + 1}. {med['name']} - {med['manufacturer']}")

    # 测试2: 搜索厂家
    print("\n2. 测试搜索厂家")
    results = db.search_medicine_by_manufacturer('云南', limit=3)
    print(f"找到 {len(results)} 个云南的厂家")
    for i, med in enumerate(results):
        print(f"  {i + 1}. {med['name']} - {med['manufacturer']}")

    # 测试3: 获取建议
    print("\n3. 测试获取药品名称建议")
    suggestions = db.get_medicine_suggestions('阿莫', limit=5)
    print(f"建议: {suggestions}")

    # 测试4: 增强OCR信息
    print("\n4. 测试增强OCR信息")
    mock_ocr_text = """
    阿莫西林胶囊
    用法用量：一次1粒，一日3次
    生产厂家：云南白药
    """

    mock_info = {
        'name': '阿莫西林胶囊',
        'manufacturer': '云南白药',
        'usage': '一次1粒，一日3次'
    }

    enhanced = db.enhance_medicine_info(mock_ocr_text, mock_info)
    print(f"增强后信息: {json.dumps(enhanced, ensure_ascii=False, indent=2)}")

    # 测试5: 数据库统计
    print("\n5. 测试数据库统计")
    stats = db.search_external_database_stats()
    print(f"外部数据库统计: {json.dumps(stats, ensure_ascii=False, indent=2)}")

    print("\n所有测试完成！")


if __name__ == '__main__':
    test_fixed_database()