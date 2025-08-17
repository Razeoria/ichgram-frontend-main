import { backendInstance } from './instance'
import type { User } from '../../types/User'

export const getUserByUsername = async (username: string): Promise<User> => {
  const { data } = await backendInstance.get(`/users/${username}`)
  return data
}

export const getUserById = async (userOrId: string | { _id: string }) => {
  const id = typeof userOrId === 'string' ? userOrId : userOrId._id
  const { data } = await backendInstance.get(`/users/by-id/${id}`)
  return data
}

export const followUser = async (userId: string, token: string) => {
  const { data } = await backendInstance.post(
    `/users/${userId}/follow`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const unfollowUser = async (userId: string, token: string) => {
  const { data } = await backendInstance.post(
    `/users/${userId}/unfollow`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const searchUsers = async (query: string) => {
  const { data } = await backendInstance.get(`/users/search?q=${query}`)
  return data
}

export const updateUserProfile = async (formData: FormData, token: string) => {
  const { data } = await backendInstance.patch('/users/me', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`
    }
  })
  return data
}
