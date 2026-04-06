import axios from 'axios'

const api = axios.create({ baseURL: 'http://localhost:3001/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('smartml_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
}

export const modelsAPI = {
  upload: (formData: FormData) =>
    api.post('/models/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        const pct = Math.round((e.loaded * 100) / (e.total ?? 1))
        window.dispatchEvent(new CustomEvent('upload-progress', { detail: pct }))
      }
    }),
  list: () => api.get('/models'),
  getDockerfile: (modelId: string) =>
    api.get(`/models/${modelId}/dockerfile`),
}

export const deployAPI = {
  deploy: (data: { modelId: string; target: string }) =>
    api.post('/deploy', data),
  getStatus: (deploymentId: string) =>
    api.get(`/deploy/${deploymentId}/status`),
}

export default api