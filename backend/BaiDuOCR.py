import requests
import base64
import json
import os

BAIDU_API_KEY = os.environ.get('BAIDU_API_KEY', '')
BAIDU_SECRET_KEY = os.environ.get('BAIDU_SECRET_KEY', '')

def get_baidu_token():
    """获取百度API的访问令牌"""
    url = f"https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id={BAIDU_API_KEY}&client_secret={BAIDU_SECRET_KEY}"
    response = requests.get(url)
    return response.json().get('access_token')


def recognize_medicine(image_path):
    """识别药盒图片上的文字"""
    # 1. 获取令牌
    token = get_baidu_token()

    # 2. 读取图片并转换为Base64
    with open(image_path, 'rb') as f:
        image_data = base64.b64encode(f.read()).decode('utf-8')

    # 3. 调用百度OCR通用文字识别接口
    url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token={token}'
    headers = {'Content-Type': 'application/x-www-form-urlencoded'}
    data = {'image': image_data}

    response = requests.post(url, headers=headers, data=data)
    result = response.json()

    # 4. 提取并打印所有识别出的文字
    if 'words_result' in result:
        all_text = '\n'.join([item['words'] for item in result['words_result']])
        print("识别成功！文字内容如下：")
        print("-" * 30)
        print(all_text)
        print("-" * 30)
        return all_text
    else:
        print("识别失败，返回结果：", result)
        return None


测试图片路径 = 'test1.png'

# 运行识别
if __name__ == '__main__':
    print("开始识别药盒文字...")
    text = recognize_medicine(测试图片路径)

    # TODO-3: 你可以在这里添加更多处理，比如提取药品名
    if text:
        # 简单示例：找到包含“片”、“胶囊”、“丸”等字样的行作为疑似药品名
        for line in text.split('\n'):
            if any(keyword in line for keyword in ['片', '胶囊', '丸', '颗粒', '口服液']):
                print(f"\n疑似药品名称: {line}")


def recognize_from_base64(image_base64: str):
    """
    从base64字符串识别药品文字
    供其他模块调用
    """
    try:
        token = get_baidu_token()
        if not token:
            return None

        url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token={token}'
        headers = {'Content-Type': 'application/x-www-form-urlencoded'}
        data = {'image': image_base64}

        response = requests.post(url, headers=headers, data=data)
        result = response.json()

        if 'words_result' in result:
            all_text = '\n'.join([item['words'] for item in result['words_result']])
            return all_text
        else:
            print("识别失败:", result)
            return None

    except Exception as e:
        print(f"OCR错误: {e}")
        return None