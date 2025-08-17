import { backendInstance } from './instance'

const withOrigin = (url?: string) => {
  if (!url) return url
  const origin = import.meta.env.VITE_BACKEND_URL || new URL(import.meta.env.VITE_API_URL).origin
  return url.startsWith('/') ? origin + url : url
}

export type NotificationDTO = {
  _id: string
  type: 'like' | 'comment' | 'follow' | string
  text?: string
  actor?: string | { _id: string; username?: string; avatarUrl?: string }
  post?: string | { _id: string; imageUrl?: string }
  isRead?: boolean
  createdAt: string
}

export type NormalizedNotification = {
  id: string
  type: NotificationDTO['type']
  isRead: boolean
  createdAt: string
  actor: { id?: string; username: string; avatarUrl?: string }
  postId?: string
  postThumbUrl?: string
  text?: string
}

const pickUsername = (actor: NotificationDTO['actor']) =>
  !actor ? 'Unknown' : typeof actor === 'string' ? 'user' : actor.username || 'user'

const pickActorId = (actor: NotificationDTO['actor']) =>
  !actor ? undefined : typeof actor === 'string' ? actor : actor._id

const pickAvatar = (actor: NotificationDTO['actor']) =>
  !actor || typeof actor === 'string' ? undefined : withOrigin(actor.avatarUrl)

const pickPostCardId = (post: NotificationDTO['post']) =>
  !post ? undefined : typeof post === 'string' ? post : post._id

const pickThumb = (post: NotificationDTO['post']) =>
  !post || typeof post === 'string' ? undefined : withOrigin(post.imageUrl)

export const normalizeNotification = (n: NotificationDTO): NormalizedNotification => ({
  id: n._id,
  type: n.type,
  isRead: !!n.isRead,
  createdAt: n.createdAt,
  actor: {
    id: pickActorId(n.actor),
    username: pickUsername(n.actor),
    avatarUrl: pickAvatar(n.actor)
  },
  postId: pickPostCardId(n.post),
  postThumbUrl: pickThumb(n.post),
  text: n.text
})

export const getNotifications = async (): Promise<NormalizedNotification[]> => {
  const { data } = await backendInstance.get('/notifications')
  const arr: NotificationDTO[] = Array.isArray(data) ? data : []
  return arr.map(normalizeNotification)
}

export const markNotificationRead = async (id: string) => {
  await backendInstance.post(`/notifications/${id}/read`).catch(() => {})
}

export const markAllNotificationsRead = async () => {
  await backendInstance.post('/notifications/read-all').catch(() => {})
}
