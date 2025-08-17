import type { RootState } from '../store'
import type { IUser } from './auth-slice'

export const selectAuth = (state: RootState) => state.auth
export const selectAuthUser = (state: RootState): IUser | null => state.auth.user
export const selectToken = (state: RootState): string => state.auth.token
export const selectIsAuthenticated = (state: RootState): boolean => state.auth.isAuthenticated
