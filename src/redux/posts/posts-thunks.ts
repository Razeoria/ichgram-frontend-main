import { createAsyncThunk } from '@reduxjs/toolkit'
import type { PostCard } from '../../types/PostCard'
import { getPostCardsByUsername, createNewPostCard } from '../../shared/api/posts-api'

export const fetchPostCardsByUsername = createAsyncThunk<PostCard[], string>(
  'posts/fetchByUsername',
  async (username, { rejectWithValue }) => {
    try {
      return await getPostCardsByUsername(username)
    } catch {
      return rejectWithValue('Failed to load posts')
    }
  }
)

export interface AddNewPostCardArgs {
  formData: FormData
  token: string
  onProgress?: (percent: number) => void
}

export const addNewPostCard = createAsyncThunk<PostCard, AddNewPostCardArgs, { rejectValue: string }>(
  'posts/addNewPostCard',
  async ({ formData, token, onProgress }, { rejectWithValue }) => {
    try {
      return await createNewPostCard(formData, token, onProgress)
    } catch {
      return rejectWithValue('Failed to add post')
    }
  }
)
