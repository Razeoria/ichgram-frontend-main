import { useSelector } from 'react-redux'
import { useCallback, useMemo, useState } from 'react'
import type { RootState } from '../../redux/store'
import type { PostCard } from '../../types/PostCard'
import { likePostCard, unlikePostCard, getPostCardById } from '../api/posts-api'

export const useLike = (post: PostCard | null, setPostCard?: (post: PostCard) => void) => {
  const { user: currentUser, token } = useSelector((s: RootState) => s.auth)
  const [isProcessing, setIsProcessing] = useState(false)

  const isLiked = useMemo(() => {
    if (!post || !currentUser?._id) return false
    const uid = String(currentUser._id)
    return post.likes.some(id => String(id) === uid)
  }, [post, currentUser?._id])

  const syncPostCard = useCallback(async () => {
    if (!post) return
    const updated = await getPostCardById(post._id)
    setPostCard?.(updated)
  }, [post, setPostCard])

  const exec = useCallback(
    async (fn: (id: string, t: string) => Promise<unknown>) => {
      if (!post || !currentUser || !token || isProcessing) return
      setIsProcessing(true)
      try {
        await fn(post._id, token)
        await syncPostCard()
      } catch (e) {
        console.error('PostCard like/unlike failed:', e)
      } finally {
        setIsProcessing(false)
      }
    },
    [post, currentUser, token, isProcessing, syncPostCard]
  )

  const handleLike = useCallback(() => exec(likePostCard), [exec])
  const handleUnlike = useCallback(() => exec(unlikePostCard), [exec])

  return { isLiked, handleLike, handleUnlike, isProcessing }
}
