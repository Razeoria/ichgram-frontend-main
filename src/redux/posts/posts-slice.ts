import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PostCard } from "../../types/PostCard";
import { fetchPostCardsByUsername, addNewPostCard } from "./posts-thunks";

interface PostCardsState {
  posts: PostCard[];
  loading: boolean;
  error: string | null;
}

const initialState: PostCardsState = {
  posts: [],
  loading: false,
  error: null,
};

const postsSlice = createSlice({
  name: "posts",
  initialState,
  reducers: {
    clearPostCards(state) {
      state.posts = [];
      state.error = null;
      state.loading = false;
    },
  },
  extraReducers: (builder) => {
    const startLoading = (state: PostCardsState) => {
      state.loading = true;
      state.error = null;
    };

    const setError = (state: PostCardsState, action: any) => {
      state.loading = false;
      state.error =
        typeof action.payload === "string" ? action.payload : "Unknown error";
    };

    builder
      .addCase(fetchPostCardsByUsername.pending, startLoading)
      .addCase(
        fetchPostCardsByUsername.fulfilled,
        (state, action: PayloadAction<PostCard[]>) => {
          state.posts = action.payload;
          state.loading = false;
        }
      )
      .addCase(fetchPostCardsByUsername.rejected, setError)

      .addCase(addNewPostCard.pending, startLoading)
      .addCase(addNewPostCard.fulfilled, (state, action: PayloadAction<PostCard>) => {
        if (action.payload) {
          state.posts.unshift(action.payload);
        }
        state.loading = false;
      })
      .addCase(addNewPostCard.rejected, setError);
  },
});

export const { clearPostCards } = postsSlice.actions;
export default postsSlice.reducer;
