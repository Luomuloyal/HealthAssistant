import sys
import base64
import requests
import json
import os
import re
from datetime import datetime
from PyQt5.QtWidgets import *
from PyQt5.QtCore import *
from PyQt5.QtGui import *
from PIL import Image
import io


class MedicineScannerApp(QMainWindow):
    def __init__(self):
        super().__init__()

        # API配置
        self.api_key = ""
        self.secret_key = ""
        self.image_data = None

        self.initUI()
        self.load_config()

    def initUI(self):
        """初始化界面"""
        self.setWindowTitle('智能药品识别系统 v3.0')
        self.setGeometry(100, 100, 1200, 800)

        # 设置样式
        self.setStyleSheet("""
            QMainWindow {
                background-color: #f5f5f5;
            }
            QLabel {
                font-family: "微软雅黑";
            }
            QPushButton {
                font-family: "微软雅黑";
                font-size: 20px;
                padding: 8px 15px;
                border-radius: 5px;
                border: 1px solid #ccc;
            }
            QPushButton:hover {
                background-color: #e0e0e0;
            }
            QTextEdit {
                font-family: "微软雅黑";
                font-size: 20px;
                border: 1px solid #ddd;
                border-radius: 3px;
                background-color: white;
            }
            QGroupBox {
                font-family: "微软雅黑";
                font-size: 20px;
                font-weight: bold;
                border: 2px solid #4CAF50;
                border-radius: 5px;
                margin-top: 10px;
                padding-top: 10px;
            }
            QGroupBox::title {
                subcontrol-origin: margin;
                left: 10px;
                padding: 0 5px 0 5px;
            }
        """)

        # 创建中央部件
        central_widget = QWidget()
        self.setCentralWidget(central_widget)

        # 主布局
        main_layout = QHBoxLayout(central_widget)
        main_layout.setSpacing(10)
        main_layout.setContentsMargins(10, 10, 10, 10)

        # 左侧：图片区域
        left_widget = QGroupBox("📷 药品图片")
        left_layout = QVBoxLayout()

        # 图片显示区域
        self.image_label = QLabel()
        self.image_label.setAlignment(Qt.AlignCenter)
        self.image_label.setMinimumSize(450, 450)
        self.image_label.setStyleSheet("""
            QLabel {
                border: 2px dashed #ccc;
                background-color: #f8f8f8;
                padding: 20px;
            }
        """)
        self.image_label.setText("请选择药品图片\n\n📁 点击下方按钮")
        self.image_label.setWordWrap(True)
        left_layout.addWidget(self.image_label)

        # 按钮区域
        btn_layout = QGridLayout()

        # 创建按钮
        buttons = [
            ("📁 选择图片", self.select_image, 0, 0),
            ("📷 打开摄像头", self.open_camera, 0, 1),
            ("🔍 开始识别", self.start_scan, 1, 0),
            ("⚙️ 设置", self.show_settings, 1, 1),
            ("🗑️ 清空", self.clear_all, 2, 0),
            ("💾 保存结果", self.save_results, 2, 1)
        ]

        for text, slot, row, col in buttons:
            btn = QPushButton(text)
            btn.setMinimumHeight(40)
            if "选择" in text:
                btn.setStyleSheet("background-color: #2196F3; color: white;")
            elif "识别" in text:
                btn.setStyleSheet("background-color: #4CAF50; color: white;")
            elif "设置" in text:
                btn.setStyleSheet("background-color: #FF9800; color: white;")
            elif "清空" in text:
                btn.setStyleSheet("background-color: #f44336; color: white;")
            elif "保存" in text:
                btn.setStyleSheet("background-color: #009688; color: white;")
            else:
                btn.setStyleSheet("background-color: #9C27B0; color: white;")

            btn.clicked.connect(slot)
            btn_layout.addWidget(btn, row, col)

        left_layout.addLayout(btn_layout)

        # 文件信息标签
        self.file_label = QLabel("未选择图片")
        self.file_label.setStyleSheet("color: #666; font-size: 20px;")
        left_layout.addWidget(self.file_label)

        left_widget.setLayout(left_layout)

        # 右侧：信息区域
        right_widget = QTabWidget()
        right_widget.setStyleSheet("""
            QTabWidget::pane {
                border: 1px solid #ddd;
                border-radius: 3px;
            }
            QTabBar::tab {
                background-color: #f1f1f1;
                padding: 8px 15px;
                margin-right: 2px;
                border: 1px solid #ddd;
                border-bottom: none;
                border-top-left-radius: 3px;
                border-top-right-radius: 3px;
            }
            QTabBar::tab:selected {
                background-color: white;
                border-bottom: 2px solid #4CAF50;
            }
        """)

        # 标签页1：基本信息
        self.tab1 = QTextEdit()
        self.tab1.setReadOnly(True)
        right_widget.addTab(self.tab1, "基本信息")

        # 标签页2：详细分析
        self.tab2 = QTextEdit()
        self.tab2.setReadOnly(True)
        right_widget.addTab(self.tab2, "详细分析")

        # 标签页3：用药提醒
        self.tab3 = QTextEdit()
        self.tab3.setReadOnly(True)
        right_widget.addTab(self.tab3, "用药提醒")

        # 标签页4：使用帮助
        help_tab = QTextEdit()
        help_tab.setReadOnly(True)
        help_tab.setText(self.get_help_content())
        right_widget.addTab(help_tab, "使用帮助")

        # 添加到主布局
        main_layout.addWidget(left_widget, 1)
        main_layout.addWidget(right_widget, 2)

        # 状态栏
        self.status_bar = QStatusBar()
        self.setStatusBar(self.status_bar)
        self.status_bar.showMessage("就绪 - 请上传药品图片")

        # 进度条
        self.progress_bar = QProgressBar()
        self.progress_bar.setVisible(False)
        self.status_bar.addPermanentWidget(self.progress_bar)

        # 创建菜单栏
        self.create_menu_bar()

        # 加载配置
        self.load_config()

    def create_menu_bar(self):
        """创建菜单栏"""
        menubar = self.menuBar()

        # 文件菜单
        file_menu = menubar.addMenu('文件')

        open_action = QAction('打开图片', self)
        open_action.setShortcut('Ctrl+O')
        open_action.triggered.connect(self.select_image)
        file_menu.addAction(open_action)

        file_menu.addSeparator()

        save_action = QAction('保存结果', self)
        save_action.setShortcut('Ctrl+S')
        save_action.triggered.connect(self.save_results)
        file_menu.addAction(save_action)

        file_menu.addSeparator()

        exit_action = QAction('退出', self)
        exit_action.setShortcut('Ctrl+Q')
        exit_action.triggered.connect(self.close)
        file_menu.addAction(exit_action)

        # 设置菜单
        settings_menu = menubar.addMenu('设置')

        api_action = QAction('API设置', self)
        api_action.triggered.connect(self.show_settings)
        settings_menu.addAction(api_action)

        # 帮助菜单
        help_menu = menubar.addMenu('帮助')

        about_action = QAction('关于', self)
        about_action.triggered.connect(self.show_about)
        help_menu.addAction(about_action)

    def get_help_content(self):
        """获取帮助内容"""
        return """【智能药品识别系统 - 使用说明】

📌 主要功能：
• 药品信息快速识别
• 用法用量智能提取
• 用药提醒自动生成
• 结果导出与保存

🚀 使用步骤：
1. 点击「选择图片」按钮，上传药品图片
2. 点击「开始识别」进行分析
3. 查看识别结果和用药建议
4. 可保存结果或设置提醒

⚙️ 首次使用需要：
1. 获取百度OCR API密钥（免费）
2. 点击「设置」菜单配置密钥
3. 保存配置后即可使用

💡 拍摄建议：
• 确保药品标签清晰可见
• 避免反光和阴影
• 最佳拍摄距离：20-30厘米
• 保持图片正对摄像头

📞 技术支持：
如遇问题，请检查：
1. 网络连接是否正常
2. API密钥是否正确配置
3. 图片是否清晰可读

祝您使用愉快！"""

    def select_image(self):
        """选择图片"""
        file_path, _ = QFileDialog.getOpenFileName(
            self, "选择药品图片", "",
            "图片文件 (*.png *.jpg *.jpeg *.bmp);;所有文件 (*.*)"
        )

        if file_path:
            self.display_image(file_path)

    def display_image(self, file_path):
        """显示图片"""
        try:
            # 使用PIL加载图片
            img = Image.open(file_path)

            # 调整大小
            max_size = 450
            img.thumbnail((max_size, max_size))

            # 转换为QPixmap
            data = io.BytesIO()
            img.save(data, format='PNG')
            pixmap = QPixmap()
            pixmap.loadFromData(data.getvalue())

            self.image_label.setPixmap(pixmap)
            self.image_label.setText("")

            # 读取图片数据
            with open(file_path, 'rb') as f:
                self.image_data = base64.b64encode(f.read()).decode('utf-8')

            self.file_label.setText(f"📄 {os.path.basename(file_path)}")
            self.status_bar.showMessage(f"已选择图片: {os.path.basename(file_path)}")

        except Exception as e:
            QMessageBox.critical(self, "错误", f"无法加载图片:\n{str(e)}")

    def show_settings(self):
        """显示设置对话框"""
        dialog = QDialog(self)
        dialog.setWindowTitle("API设置")
        dialog.setFixedSize(500, 350)

        # 布局
        layout = QVBoxLayout(dialog)

        # 标题
        title = QLabel("🔑 百度OCR API配置")
        title.setStyleSheet("font-size: 16px; font-weight: bold; margin: 10px;")
        title.setAlignment(Qt.AlignCenter)
        layout.addWidget(title)

        # 说明文字
        instructions = QLabel(
            "请配置百度文字识别API密钥：\n\n"
            "1. 访问: https://cloud.baidu.com/product/ocr_general\n"
            "2. 登录百度账号\n"
            "3. 创建应用，获取API Key和Secret Key\n"
            "4. 将密钥填写到下方"
        )
        instructions.setWordWrap(True)
        instructions.setStyleSheet("margin: 10px; color: #666;")
        layout.addWidget(instructions)

        # 表单
        form_layout = QFormLayout()

        self.api_key_edit = QLineEdit()
        self.api_key_edit.setText(self.api_key)
        self.api_key_edit.setPlaceholderText("请输入API Key")
        form_layout.addRow("API Key:", self.api_key_edit)

        self.secret_key_edit = QLineEdit()
        self.secret_key_edit.setText(self.secret_key)
        self.secret_key_edit.setPlaceholderText("请输入Secret Key")
        self.secret_key_edit.setEchoMode(QLineEdit.Password)
        form_layout.addRow("Secret Key:", self.secret_key_edit)

        # 显示密码复选框
        show_password = QCheckBox("显示密码")
        show_password.stateChanged.connect(
            lambda state: self.secret_key_edit.setEchoMode(
                QLineEdit.Normal if state else QLineEdit.Password
            )
        )
        form_layout.addRow("", show_password)

        layout.addLayout(form_layout)

        # 按钮区域
        button_layout = QHBoxLayout()

        def save_settings():
            self.api_key = self.api_key_edit.text().strip()
            self.secret_key = self.secret_key_edit.text().strip()

            if not self.api_key:
                QMessageBox.warning(dialog, "警告", "请输入API Key")
                return

            if not self.secret_key:
                QMessageBox.warning(dialog, "警告", "请输入Secret Key")
                return

            # 保存配置
            config = {
                "api_key": self.api_key,
                "secret_key": self.secret_key,
                "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }

            try:
                with open("api_config.json", "w", encoding="utf-8") as f:
                    json.dump(config, f, ensure_ascii=False, indent=2)

                QMessageBox.information(dialog, "成功", "API密钥已保存！")
                dialog.accept()
            except Exception as e:
                QMessageBox.critical(dialog, "错误", f"保存失败:\n{str(e)}")

        def test_connection():
            """测试API连接"""
            api_key = self.api_key_edit.text().strip()
            secret_key = self.secret_key_edit.text().strip()

            if not api_key or not secret_key:
                QMessageBox.warning(dialog, "警告", "请先填写API Key和Secret Key")
                return

            try:
                # 测试获取token
                url = "https://aip.baidubce.com/oauth/2.0/token"
                params = {
                    'grant_type': 'client_credentials',
                    'client_id': api_key,
                    'client_secret': secret_key
                }

                response = requests.get(url, params=params, timeout=10)
                result = response.json()

                if 'access_token' in result:
                    QMessageBox.information(dialog, "测试成功", "API连接正常！\n可以开始使用。")
                else:
                    error_msg = result.get('error_description', '未知错误')
                    QMessageBox.critical(dialog, "测试失败", f"连接失败:\n{error_msg}")

            except Exception as e:
                QMessageBox.critical(dialog, "错误", f"连接测试失败:\n{str(e)}")

        save_btn = QPushButton("💾 保存")
        save_btn.clicked.connect(save_settings)
        save_btn.setStyleSheet("background-color: #4CAF50; color: white; padding: 8px;")

        test_btn = QPushButton("🔍 测试连接")
        test_btn.clicked.connect(test_connection)
        test_btn.setStyleSheet("background-color: #2196F3; color: white; padding: 8px;")

        cancel_btn = QPushButton("❌ 取消")
        cancel_btn.clicked.connect(dialog.reject)
        cancel_btn.setStyleSheet("background-color: #f44336; color: white; padding: 8px;")

        button_layout.addWidget(save_btn)
        button_layout.addWidget(test_btn)
        button_layout.addWidget(cancel_btn)

        layout.addLayout(button_layout)

        # 显示对话框
        dialog.exec_()

    def start_scan(self):
        """开始识别"""
        if not self.image_data:
            QMessageBox.warning(self, "提示", "请先选择药品图片")
            return

        if not self.api_key or not self.secret_key:
            QMessageBox.warning(self, "提示", "请先设置API密钥")
            self.show_settings()
            return

        # 显示进度条
        self.progress_bar.setVisible(True)
        self.progress_bar.setRange(0, 0)  # 不确定模式
        self.status_bar.showMessage("正在识别药品信息...")

        # 在新线程中执行识别
        self.scan_thread = ScanThread(self.api_key, self.secret_key, self.image_data)
        self.scan_thread.result_signal.connect(self.on_scan_complete)
        self.scan_thread.error_signal.connect(self.on_scan_error)
        self.scan_thread.start()

    def on_scan_complete(self, ocr_text, medicine_info):
        """扫描完成"""
        self.progress_bar.setVisible(False)
        self.update_results(ocr_text, medicine_info)
        self.status_bar.showMessage("识别完成！")

    def on_scan_error(self, error_msg):
        """扫描错误"""
        self.progress_bar.setVisible(False)
        QMessageBox.critical(self, "识别失败", f"药品识别失败:\n{error_msg}")
        self.status_bar.showMessage("识别失败")

    def update_results(self, ocr_text, medicine_info):
        """更新结果"""
        # 清空文本框
        self.tab1.clear()
        self.tab2.clear()
        self.tab3.clear()

        # 基本信息标签页
        basic_html = f"""
        <h3>🔬 【OCR识别结果】</h3>
        <hr>
        <pre>{ocr_text}</pre>
        <br>
        <h3>📋 【药品信息摘要】</h3>
        <hr>
        <table style="width:100%; border-collapse: collapse;">
        """

        for key, value in medicine_info.items():
            basic_html += f"""
            <tr>
                <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold; color: #333;">{key}:</td>
                <td style="padding: 8px; border-bottom: 1px solid #eee; color: #666;">{value}</td>
            </tr>
            """

        basic_html += "</table>"
        self.tab1.setHtml(basic_html)

        # 详细分析标签页
        detail_html = f"""
        <h3>📊 【药品详细分析】</h3>
        <hr>
        <h4>💊 剂型分析：</h4>
        <p>根据名称判断为{self.get_dosage_form(medicine_info.get('药品名称', ''))}</p>

        <h4>⏰ 用法用量：</h4>
        <p>{medicine_info.get('用法用量', '请参考说明书')}</p>

        <h4>📆 有效期提醒：</h4>
        <p>{medicine_info.get('有效期', '请查看包装')}</p>

        <h4>🌡️ 储存建议：</h4>
        <ul>
            <li>密封保存，避免潮湿</li>
            <li>避光，置阴凉干燥处</li>
            <li>室温保存（除非注明冷藏）</li>
            <li>放在儿童接触不到的地方</li>
        </ul>
        """
        self.tab2.setHtml(detail_html)

        # 用药提醒标签页
        reminder_html = """
        <h3>⏰ 【用药提醒与注意事项】</h3>
        <hr>
        <h4>📅 服药时间建议：</h4>
        <ol>
            <li>按时服药，不要随意增减剂量</li>
            <li>每日固定时间服用，建议设置闹钟提醒</li>
            <li>用适量温水送服</li>
        </ol>

        <h4>⚠️ 注意事项：</h4>
        <ul>
            <li>服药期间避免饮酒</li>
            <li>如出现不适，请立即停药并咨询医生</li>
            <li>请将药品放在儿童接触不到的地方</li>
            <li>注意药品有效期，过期药品请勿使用</li>
        </ul>

        <h4>📱 健康管理建议：</h4>
        <p>建议定期检查药品存量，及时补充<br>
        可以将用药提醒添加到手机日历中</p>
        """
        self.tab3.setHtml(reminder_html)

    def get_dosage_form(self, medicine_name):
        """获取剂型"""
        if '胶囊' in medicine_name:
            return '胶囊剂（便于服用，起效较快）'
        elif '片' in medicine_name:
            return '片剂（稳定性好，剂量准确）'
        elif '颗粒' in medicine_name:
            return '颗粒剂（易于溶解，吸收快）'
        elif '口服液' in medicine_name:
            return '口服液（易于服用，吸收迅速）'
        else:
            return '常见口服剂型'

    def clear_all(self):
        """清空所有"""
        self.image_data = None
        self.image_label.clear()
        self.image_label.setText("请选择药品图片\n\n📁 点击下方按钮")
        self.file_label.setText("未选择图片")

        self.tab1.clear()
        self.tab2.clear()
        self.tab3.clear()

        self.status_bar.showMessage("已清空 - 请上传药品图片")

    def save_results(self):
        """保存结果"""
        if not self.tab1.toPlainText():
            QMessageBox.warning(self, "提示", "没有可保存的结果")
            return

        file_path, _ = QFileDialog.getSaveFileName(
            self, "保存结果",
            f"药品识别结果_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt",
            "文本文件 (*.txt);;所有文件 (*.*)"
        )

        if file_path:
            try:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write("=" * 60 + "\n")
                    f.write("智能药品识别系统 - 识别报告\n")
                    f.write(f"生成时间: {datetime.now().strftime('%Y年%m月%d日 %H:%M:%S')}\n")
                    f.write("=" * 60 + "\n\n")

                    f.write("【基本信息】\n")
                    f.write(self.tab1.toPlainText() + "\n\n")

                    f.write("【详细分析】\n")
                    f.write(self.tab2.toPlainText() + "\n\n")

                    f.write("【用药提醒】\n")
                    f.write(self.tab3.toPlainText())

                QMessageBox.information(self, "成功", f"结果已保存到:\n{file_path}")
                self.status_bar.showMessage(f"结果已保存: {os.path.basename(file_path)}")

            except Exception as e:
                QMessageBox.critical(self, "错误", f"保存失败:\n{str(e)}")

    def open_camera(self):
        """打开摄像头"""
        QMessageBox.information(self, "提示",
                                "摄像头功能需要安装 opencv-python\n\n"
                                "请在命令提示符运行：\n"
                                "pip install opencv-python")

    def show_about(self):
        """显示关于对话框"""
        QMessageBox.about(self, "关于",
                          "智能药品识别系统 v3.0\n\n"
                          "功能：\n"
                          "• 药品信息识别\n"
                          "• 用法用量提取\n"
                          "• 用药提醒生成\n"
                          "• 结果保存导出\n\n"
                          "使用百度OCR API进行文字识别\n"
                          "© 2024 药品识别系统")

    def load_config(self):
        """加载配置"""
        try:
            if os.path.exists("api_config.json"):
                with open("api_config.json", "r", encoding="utf-8") as f:
                    config = json.load(f)
                    self.api_key = config.get("api_key", "")
                    self.secret_key = config.get("secret_key", "")
        except:
            pass


class ScanThread(QThread):
    """扫描线程"""
    result_signal = pyqtSignal(str, dict)
    error_signal = pyqtSignal(str)

    def __init__(self, api_key, secret_key, image_data):
        super().__init__()
        self.api_key = api_key
        self.secret_key = secret_key
        self.image_data = image_data

    def run(self):
        try:
            # 获取token
            token = self.get_baidu_token()
            if not token:
                self.error_signal.emit("无法获取百度API令牌")
                return

            # 调用OCR
            ocr_text = self.call_baidu_ocr(token)

            # 提取信息
            medicine_info = self.extract_info(ocr_text)

            # 发送结果
            self.result_signal.emit(ocr_text, medicine_info)

        except Exception as e:
            self.error_signal.emit(str(e))

    def get_baidu_token(self):
        """获取百度API令牌"""
        url = "https://aip.baidubce.com/oauth/2.0/token"
        params = {
            'grant_type': 'client_credentials',
            'client_id': self.api_key,
            'client_secret': self.secret_key
        }

        response = requests.get(url, params=params, timeout=10)
        result = response.json()
        return result.get('access_token')

    def call_baidu_ocr(self, token):
        """调用百度OCR"""
        url = "https://aip.baidubce.com/rest/2.0/ocr/v1/accurate_basic"
        headers = {'Content-Type': 'application/x-www-form-urlencoded'}
        data = {
            'image': self.image_data,
            'access_token': token,
            'language_type': 'CHN_ENG'
        }

        response = requests.post(url, headers=headers, data=data, timeout=15)
        result = response.json()

        if 'words_result' in result:
            lines = [item['words'] for item in result['words_result']]
            return '\n'.join(lines)
        else:
            error_msg = result.get('error_msg', '未知错误')
            raise Exception(f"OCR识别失败: {error_msg}")

    def extract_info(self, text):
        """提取药品信息"""
        info = {
            "药品名称": "待识别",
            "生产厂家": "待识别",
            "用法用量": "请参考说明书",
            "有效期": "请查看包装",
            "规格": "",
            "批准文号": ""
        }

        lines = text.split('\n')

        # 提取药品名称
        for line in lines:
            if any(keyword in line for keyword in ['胶囊', '片', '颗粒', '口服液']):
                if len(line) < 50:
                    info['药品名称'] = line.strip()
                    break

        # 提取生产厂家
        company_keywords = ['有限公司', '制药', '药业', '集团', '公司', '厂']
        for line in lines:
            if any(keyword in line for keyword in company_keywords):
                info['生产厂家'] = line.strip()
                break

        # 提取用法用量
        for line in lines:
            line_lower = line.lower()
            if any(keyword in line_lower for keyword in ['一次', '每日', '用法', '用量', '服用']):
                if '一次' in line_lower:
                    info['用法用量'] = line.strip()
                    break

        # 提取有效期
        for line in lines:
            if any(keyword in line for keyword in ['有效期', '失效期', 'EXP']):
                # 提取日期格式
                date_patterns = [
                    r'\d{4}[年.-]\d{1,2}[月.-]\d{1,2}[日]?',
                    r'\d{4}/\d{1,2}/\d{1,2}'
                ]
                for pattern in date_patterns:
                    match = re.search(pattern, line)
                    if match:
                        info['有效期'] = match.group(0)
                        break

        return info


def main():
    app = QApplication(sys.argv)

    # 设置应用程序图标（可选）
    # app.setWindowIcon(QIcon('medicine.ico'))

    # 设置应用程序字体
    font = QFont("微软雅黑", 15)
    app.setFont(font)

    window = MedicineScannerApp()
    window.show()

    sys.exit(app.exec_())


if __name__ == '__main__':
    # 检查依赖
    try:
        from PyQt5 import QtWidgets
        from PIL import Image
        import requests
    except ImportError as e:
        print(f"缺少依赖库: {e}")
        print("请运行以下命令安装：")
        print("pip install PyQt5 pillow requests")
        input("按回车键退出...")
        sys.exit(1)

    main()