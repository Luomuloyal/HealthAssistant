/**
 * 本地模拟：已注册账号存储（前端演示用）
 * 使用 uni.setStorageSync 持久化，登录/注册页共用
 */
const STORAGE_KEY = 'app_registered_users'

/** 获取已注册用户列表 [{ account, password }] */
export function getRegisteredUsers() {
  try {
    const raw = uni.getStorageSync(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/** 保存新用户，账号已存在返回 false */
export function saveRegisteredUser(account, password) {
  const list = getRegisteredUsers()
  if (list.some((u) => u.account === account)) return false
  list.push({ account, password })
  uni.setStorageSync(STORAGE_KEY, JSON.stringify(list))
  return true
}

/** 是否存在该账号 */
export function hasAccount(account) {
  return getRegisteredUsers().some((u) => u.account === account)
}

/** 校验账号+密码，匹配返回 true */
export function checkLogin(account, password) {
  return getRegisteredUsers().some((u) => u.account === account && u.password === password)
}

/** 修改指定账号的密码 */
export function updatePassword(account, newPassword) {
  const list = getRegisteredUsers()
  const i = list.findIndex((u) => u.account === account)
  if (i < 0) return false
  list[i].password = newPassword
  uni.setStorageSync(STORAGE_KEY, JSON.stringify(list))
  return true
}

const SMS_CODE_KEY = 'app_sms_code'
const SMS_EXPIRE_MS = 5 * 60 * 1000

/** 保存验证码（演示：5 分钟有效） */
export function saveSmsCode(account, code) {
  uni.setStorageSync(SMS_CODE_KEY, JSON.stringify({
    account,
    code,
    expire: Date.now() + SMS_EXPIRE_MS
  }))
}

/** 校验验证码：账号、验证码一致且未过期，校验通过后清除 */
export function verifySmsCode(account, inputCode) {
  try {
    const raw = uni.getStorageSync(SMS_CODE_KEY)
    if (!raw) return false
    const { account: a, code, expire } = JSON.parse(raw)
    if (a !== account || String(code) !== String(inputCode) || Date.now() > expire) return false
    uni.removeStorageSync(SMS_CODE_KEY)
    return true
  } catch {
    return false
  }
}
