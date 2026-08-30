<script>
import { initDatabase } from './api/index.js'

export default {
  onLaunch: function () {
    console.log('App Launch')
    initDatabase().then(() => {
      console.log('数据库初始化完成')
    }).catch(err => {
      console.error('数据库初始化失败:', err)
    })
  },
  onShow: function () {
    console.log('App Show')
  },
  onHide: function () {
    console.log('App Hide')
  },
}
</script>

<style lang="scss">
/* 每个页面公共 css */

/* 修复导航栏透明背景 */
uni-page-wrapper {
  background-color: transparent !important;
}

uni-page-body {
  background-color: transparent !important;
}

/* 全局文字换行修复 */
* {
  word-wrap: break-word !important;
  word-break: break-word !important;
  overflow-wrap: break-word !important;
}

/* 修复弹窗提示文字换行和截断问题 */
uni-modal {
  .uni-modal {
    max-width: 90vw !important;
    width: auto !important;
    min-width: 300px !important;
    max-height: 80vh !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
  }
  
  .uni-modal__hd {
    padding: 20px 20px 10px !important;
    flex-shrink: 0 !important;
  }
  
  .uni-modal__bd {
    padding: 15px 20px !important;
    max-height: 60vh !important;
    overflow-y: auto !important;
    word-wrap: break-word !important;
    word-break: break-word !important;
    white-space: normal !important;
    line-height: 1.6 !important;
    font-size: 16px !important;
    overflow-wrap: break-word !important;
    hyphens: auto !important;
    flex: 1 !important;
    min-height: 0 !important;
  }
  
  .uni-modal__ft {
    padding: 10px 20px 20px !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 10px !important;
    flex-shrink: 0 !important;
  }
  
  .uni-modal__btn {
    padding: 12px 24px !important;
    font-size: 17px !important;
    line-height: 1.4 !important;
    white-space: normal !important;
    word-wrap: break-word !important;
    word-break: break-word !important;
    overflow-wrap: break-word !important;
    min-height: 44px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    text-align: center !important;
  }
}

/* 修复Toast提示 */
uni-toast {
  .uni-toast {
    max-width: 85vw !important;
    min-width: 200px !important;
    padding: 14px 24px !important;
  }
  
  .uni-toast__content {
    word-wrap: break-word !important;
    word-break: break-word !important;
    white-space: normal !important;
    line-height: 1.5 !important;
    font-size: 16px !important;
    max-width: 100% !important;
    overflow-wrap: break-word !important;
    hyphens: auto !important;
  }
}

/* 修复底部导航栏样式 */
uni-tabbar {
  height: 60px !important;
  min-height: 60px !important;
  max-height: 60px !important;
  line-height: 60px !important;
  border-top: 1px solid #e5e5e5 !important;
  background: linear-gradient(to bottom, #fff 0%, #fff calc(100% - 10px), #E6F7FF calc(100% - 10px), #fff 100%) !important;
  box-sizing: border-box !important;
  padding: 0 !important;
  margin: 0 !important;
  position: relative !important;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05) !important;
}

uni-tabbar .uni-tabbar__item {
  height: 60px !important;
  min-height: 60px !important;
  max-height: 60px !important;
  line-height: 60px !important;
  padding: 0 !important;
  margin: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex: 1 !important;
}

uni-tabbar .uni-tabbar__label {
  font-size: 18px !important;
  line-height: 1.2 !important;
  color: #999 !important;
  text-align: center !important;
  font-weight: 600 !important;
  padding: 0 4px !important;
}

uni-tabbar .uni-tabbar__item.active .uni-tabbar__label {
  color: #1e6fff !important;
}

/* 中间按钮样式 */
uni-tabbar .uni-tabbar__mid-button {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex-direction: column !important;
  position: relative !important;
}

uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-icon {
  width: 32px !important;
  height: 32px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-text {
  font-size: 16px !important;
  color: #999 !important;
  margin-top: 2px !important;
  font-weight: 600 !important;
}

/* 响应式适配 */
@media screen and (max-width: 375px) {
  uni-tabbar {
    height: 56px !important;
    min-height: 56px !important;
    max-height: 56px !important;
    line-height: 56px !important;
    background: linear-gradient(to bottom, #fff 0%, #fff calc(100% - 8px), #E6F7FF calc(100% - 8px), #fff 100%) !important;
  }
  
  uni-tabbar .uni-tabbar__item {
    height: 56px !important;
    min-height: 56px !important;
    max-height: 56px !important;
    line-height: 56px !important;
  }
  
  uni-tabbar .uni-tabbar__label {
    font-size: 17px !important;
  }
  
  uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-icon {
    width: 28px !important;
    height: 28px !important;
  }
  
  uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-text {
    font-size: 15px !important;
  }
}

@media screen and (min-width: 768px) {
  uni-tabbar {
    height: 70px !important;
    min-height: 70px !important;
    max-height: 70px !important;
    line-height: 70px !important;
    background: linear-gradient(to bottom, #fff 0%, #fff calc(100% - 12px), #E6F7FF calc(100% - 12px), #fff 100%) !important;
  }
  
  uni-tabbar .uni-tabbar__item {
    height: 70px !important;
    min-height: 70px !important;
    max-height: 70px !important;
    line-height: 70px !important;
  }
  
  uni-tabbar .uni-tabbar__label {
    font-size: 20px !important;
  }
  
  uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-icon {
    width: 36px !important;
    height: 36px !important;
  }
  
  uni-tabbar .uni-tabbar__mid-button .uni-tabbar__mid-button-text {
    font-size: 18px !important;
  }
}
</style>
