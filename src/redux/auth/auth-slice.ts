import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { login, getCurrent, logout, signup } from './auth-thunks'
import type { User } from '../../types/User'

export interface IUser extends User {
  email: string
  password: string
  token?: string
}

interface AuthState {
  token: string
  user: IUser | null
  loading: boolean
  error: string | null
  isAuthenticated: boolean
}

const initialState: AuthState = {
  token: '',
  user: null,
  loading: false,
  error: null,
  isAuthenticated: false
}

const setLoading = (s: AuthState) => {
  s.loading = true
  s.error = null
}

const setAuth = (s: AuthState, p: { token: string; user: IUser }) => {
  s.loading = false
  s.token = p.token
  s.user = p.user
  s.isAuthenticated = true
}

const clearAuth = (s: AuthState) => {
  s.token = ''
  s.user = null
  s.loading = false
  s.error = null
  s.isAuthenticated = false
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    updateCurrentUser(state, action: PayloadAction<IUser>) {
      state.user = action.payload
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, setLoading)
      .addCase(login.fulfilled, (s, a: PayloadAction<{ token: string; user: IUser }>) => {
        setAuth(s, a.payload)
      })
      .addCase(login.rejected, (s, a) => {
        s.loading = false
        s.error = (a.payload as string) ?? 'Unknown error'
        s.isAuthenticated = false
      })

      .addCase(getCurrent.pending, setLoading)
      .addCase(getCurrent.fulfilled, (s, a: PayloadAction<{ token: string; user: IUser }>) => {
        setAuth(s, a.payload)
      })
      .addCase(getCurrent.rejected, (s) => {
        clearAuth(s)
      })

      .addCase(logout.pending, setLoading)
      .addCase(logout.fulfilled, (s) => {
        clearAuth(s)
      })
      .addCase(logout.rejected, (s, a) => {
        s.loading = false
        s.error = (a.payload as string) ?? 'Unknown error'
      })

      .addCase(signup.pending, setLoading)
      .addCase(signup.fulfilled, (s) => {
        clearAuth(s)
      })
      .addCase(signup.rejected, (s, a) => {
        s.loading = false
        s.error = (a.payload as string) ?? null
        s.isAuthenticated = false
      })
  }
})

export const { updateCurrentUser } = authSlice.actions
export default authSlice.reducer
