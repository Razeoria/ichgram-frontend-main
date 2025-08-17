import axios from 'axios'
import { store } from '../../redux/store'

export const backendInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL
})

backendInstance.interceptors.request.use(config => {
  const token = store.getState().auth.token
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const authInstance = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/auth`
})
