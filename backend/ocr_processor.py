import requests
import base64
import os
from typing import Dict, List


class MedicineOCR:
    def __init__(self):
        self.api_key = os.environ.get('BAIDU_API_KEY', '')
        self.secret_key = os.environ.get('BAIDU_SECRET_KEY', '')
        self.token = None

    def get_baidu_token(self):
        """获取百度API令牌"""
        if not self.api_key or not self.secret_key:
            print(f"环境变量检查: API_KEY={bool(self.api_key)}, SECRET_KEY={bool(self.secret_key)}")
            return None

        url = f"https://aip.baidubce.com/oauth/2.0/token"
        params = {
            'grant_type': 'client_credentials',
            'client_id': self.api_key,
            'client_secret': self.secret_key
        }

        try:
            response = requests.get(url, params=params, timeout=10)
            result = response.json()
            token = result.get('access_token')
            print(f"获取到百度Token: {token[:20] if token else '无'}")
            return token
        except Exception as e:
            print(f"获取百度Token失败: {e}")
            return None

    def process_image(self, image_base64: str) -> Dict:
        """
        处理药品图片，返回识别结果
        """
        try:
            print(f"开始处理OCR请求，图片base64长度: {len(image_base64)}")

            # 获取token
            if not self.token:
                self.token = self.get_baidu_token()
                if not self.token:
                    return {
                        'success': False,
                        'error': '无法获取百度API令牌，请检查环境变量',
                        'text': ''
                    }

            # 调用百度OCR通用文字识别接口
            url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic'
            headers = {'Content-Type': 'application/x-www-form-urlencoded'}
            params = {'access_token': self.token}

            print(f"调用百度OCR API, token: {self.token[:30]}...")

            response = requests.post(
                url,
                headers=headers,
                params=params,
                data={'image': image_base64},
                timeout=15
            )

            result = response.json()
            print(f"百度OCR返回结果: {str(result)[:200]}...")  # 只打印前200字符

            if 'words_result' in result:
                # 提取文字
                lines = [item['words'] for item in result['words_result']]
                full_text = '\n'.join(lines)
                print(f"OCR识别成功，文字长度: {len(full_text)}")

                return {
                    'success': True,
                    'text': full_text,
                    'lines': lines,
                    'confidence': 0.95
                }
            else:
                error_msg = result.get('error_msg', '未知错误')
                error_code = result.get('error_code', '未知')
                print(f"OCR识别失败: {error_code} - {error_msg}")

                return {
                    'success': False,
                    'error': f'OCR识别失败 ({error_code}): {error_msg}',
                    'text': ''
                }

        except requests.exceptions.Timeout:
            print("OCR请求超时")
            return {
                'success': False,
                'error': 'OCR请求超时，请稍后重试',
                'text': ''
            }
        except Exception as e:
            print(f"OCR处理异常: {type(e).__name__}: {str(e)}")
            return {
                'success': False,
                'error': f'OCR处理异常: {str(e)}',
                'text': ''
            }

    def preprocess_image(self, image_base64: str) -> str:
        """
        图像预处理（如果需要）
        """
        return image_base64