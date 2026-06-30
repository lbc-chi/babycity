export function getUploadHeaders() {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token')
  return { Authorization: `Bearer ${token || ''}` }
}