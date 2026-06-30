// 权限控制工具函数

// 检查用户是否有特定权限
export function hasPermission(permissionName) {
  try {
    const userStr = sessionStorage.getItem('user')
    if (!userStr) return false
    
    const user = JSON.parse(userStr)
    const permissions = user.permissions || []
    
    // 如果是超级管理员，拥有所有权限
    if (user.role === 'superadmin') {
      return true
    }
    
    return permissions.includes(permissionName)
  } catch (error) {
    console.error('检查权限失败:', error)
    return false
  }
}

// 检查用户是否有任一权限
export function hasAnyPermission(permissionNames) {
  if (!Array.isArray(permissionNames)) return false
  
  return permissionNames.some(permissionName => hasPermission(permissionName))
}

// 检查用户是否有所有权限
export function hasAllPermissions(permissionNames) {
  if (!Array.isArray(permissionNames)) return false
  
  return permissionNames.every(permissionName => hasPermission(permissionName))
}

// 获取用户角色
export function getUserRoles() {
  try {
    const userStr = sessionStorage.getItem('user')
    if (!userStr) return []
    
    const user = JSON.parse(userStr)
    return user.roles || []
  } catch (error) {
    console.error('获取用户角色失败:', error)
    return []
  }
}

// 检查用户是否有特定角色
export function hasRole(roleName) {
  const roles = getUserRoles()
  return roles.includes(roleName)
}

// 权限指令 - 用于控制元素显示隐藏
const permissionDirective = {
  mounted(el, binding) {
    const { value } = binding
    
    if (value && !hasPermission(value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

// 任一权限指令
export const anyPermissionDirective = {
  mounted(el, binding) {
    const { value } = binding
    
    if (value && Array.isArray(value) && !hasAnyPermission(value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

// 所有权限指令
export const allPermissionsDirective = {
  mounted(el, binding) {
    const { value } = binding
    
    if (value && Array.isArray(value) && !hasAllPermissions(value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

// 角色指令
export const roleDirective = {
  mounted(el, binding) {
    const { value } = binding
    
    if (value && !hasRole(value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  }
}

export default permissionDirective