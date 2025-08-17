// src/shared/api/auth-api.ts
import { authInstance } from './instance'
import type { LoginPayload } from '../../redux/auth/auth-thunks'

const looksLikeEmail = (v: string) => v.includes('@')

export const loginUserApi = async (payload: LoginPayload) => {
  const rawId = (payload.identifier ?? '').trim()
  const password = (payload.password ?? '').trim()

  // e-mail → lowercase, username → как ввёл пользователь
  const identifier = looksLikeEmail(rawId) ? rawId.toLowerCase() : rawId

  const { data } = await authInstance.post('/login', { identifier, password })
  if (data?.token) {
    authInstance.defaults.headers.Authorization = `Bearer ${data.token}`
  }
  return data
}

export const getCurrentUserApi = async () => {
  const { data } = await authInstance.get('/current')
  return data
}

export const logoutUserApi = async () => {
  const { data } = await authInstance.post('/logout')
  delete authInstance.defaults.headers.Authorization
  return data
}

