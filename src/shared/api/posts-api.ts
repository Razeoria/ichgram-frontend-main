import { backendInstance } from './instance'
import type { PostCard } from '../../types/PostCard'

const API_ORIGIN: string =
  (import.meta.env.VITE_BACKEND_URL as string) ||
  (() => {
    try {
      return new URL(import.meta.env.VITE_API_URL as string).origin
    } catch {
      return ''
    }
  })()

const withOrigin = (url?: string) =>
  typeof url === 'string' && url.startsWith('/') ? `${API_ORIGIN}${url}` : url ?? ''

const normalizeCommentAuthor = (comment: any) => {
  if (comment?.author && typeof comment.author === 'object' && comment.author.avatarUrl) {
    comment.author.avatarUrl = withOrigin(comment.author.avatarUrl)
  }
  return comment
}

const normalizePostCard = (post: any): PostCard => {
  if (!post) return post
  const next: any = { ...post }
  if (next.imageUrl) next.imageUrl = withOrigin(next.imageUrl)
  if (next.author?.avatarUrl) {
    next.author = { ...next.author, avatarUrl: withOrigin(next.author.avatarUrl) }
  }
  return next as PostCard
}

export const createComment = async (postId: string, text: string, token: string) => {
  const { data } = await backendInstance.post(
    `/posts/${postId}/comments`,
    { text },
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (data?.comment) data.comment = normalizeCommentAuthor(data.comment)
  return data
}

export const deleteComment = async (postId: string, commentId: string, token: string) => {
  const { data } = await backendInstance.delete(
    `/posts/${postId}/comments/${commentId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const getPostCardComments = async (postId: string): Promise<any[]> => {
  const { data } = await backendInstance.get(`/posts/${postId}/comments`)
  return (Array.isArray(data) ? data : []).map(normalizeCommentAuthor)
}

export const likeComment = async (
  postId: string,
  commentId: string,
  token: string
): Promise<{ likesCount: number }> => {
  const { data } = await backendInstance.post(
    `/posts/${postId}/comments/${commentId}/like`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const unlikeComment = async (postId: string, commentId: string, token: string) => {
  const { data } = await backendInstance.post(
    `/posts/${postId}/comments/${commentId}/unlike`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const getExplorePostCards = async (): Promise<PostCard[]> => {
  const { data } = await backendInstance.get('/posts/explore')
  return (Array.isArray(data) ? data : []).map(normalizePostCard)
}

export const getPostCardsByUsername = async (username: string): Promise<PostCard[]> => {
  const { data } = await backendInstance.get(`/posts/${username}/posts`)
  return (Array.isArray(data) ? data : []).map(normalizePostCard)
}

export const getPostCardById = async (postId: string): Promise<PostCard> => {
  const { data } = await backendInstance.get(`/posts/${postId}`)
  return normalizePostCard(data)
}

export const likePostCard = async (postId: string, token: string) => {
  const { data } = await backendInstance.post(
    `/posts/${postId}/like`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const unlikePostCard = async (postId: string, token: string) => {
  const { data } = await backendInstance.post(
    `/posts/${postId}/unlike`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  )
  return data
}

export const getFeedPostCards = async (token?: string): Promise<PostCard[]> => {
  const { data } = await backendInstance.get('/posts/feed', {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })
  return (Array.isArray(data) ? data : []).map(normalizePostCard)
}

export const createNewPostCard = async (
  formData: FormData,
  token: string,
  onProgress?: (percent: number) => void
): Promise<PostCard> => {
  const { data } = await backendInstance.post('/posts/create-new-post', formData, {
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (!onProgress || !e.total) return
      onProgress(Math.round((e.loaded * 100) / e.total))
    }
  })
  const post = (data?.post ?? data) as PostCard
  return normalizePostCard(post)
}

export const updatePostCardCaption = async (
  postId: string,
  caption: string,
  token: string
): Promise<PostCard | any> => {
  const { data } = await backendInstance.patch(
    `/posts/${postId}`,
    { caption },
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (data?.post) return normalizePostCard(data.post)
  if (data?.imageUrl) return normalizePostCard(data)
  return data
}

export const deletePostCard = async (postId: string, token: string) => {
  const { data } = await backendInstance.delete(`/posts/${postId}`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  return data
}
