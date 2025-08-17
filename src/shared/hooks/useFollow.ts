import { useSelector, useDispatch } from 'react-redux'
import { useCallback, useMemo, useState } from 'react'
import type { RootState } from '../../redux/store'
import type { User } from '../../types/User'
import { followUser, unfollowUser, getUserByUsername } from '../api/profile-api'
import { getCurrentUserApi } from '../api/auth-api'
import { updateCurrentUser } from '../../redux/auth/auth-slice'

export const useFollow = (user: User | null, setUser?: (u: User) => void) => {
  const dispatch = useDispatch()
  const { user: currentUser, token } = useSelector((s: RootState) => s.auth)
  const [isProcessing, setIsProcessing] = useState(false)

  const isFollowing = useMemo(() => {
    if (!user || !currentUser?.following) return false
    return currentUser.following.includes(user._id)
  }, [user?._id, currentUser?.following])

  const syncUsers = useCallback(async () => {
    if (!user) return
    const [updatedUser, refreshedCurrent] = await Promise.all([
      getUserByUsername(user.username),
      getCurrentUserApi(),
    ])
    setUser?.(updatedUser)
    dispatch(updateCurrentUser(refreshedCurrent.user))
  }, [user, dispatch, setUser])

  const exec = useCallback(
    async (fn: (...args: any[]) => Promise<unknown>) => {
      if (!user || !currentUser || isProcessing) return
      setIsProcessing(true)
      try {
        await fn(user._id, token)
        await syncUsers()
      } finally {
        setIsProcessing(false)
      }
    },
    [user, currentUser, token, isProcessing, syncUsers]
  )

  const handleFollow = useCallback(() => exec(followUser), [exec])
  const handleUnfollow = useCallback(() => exec(unfollowUser), [exec])

  return { isFollowing, handleFollow, handleUnfollow, isProcessing }
}

