export interface PostCard {
  _id: string;
  author: string | AuthorInfo;
  imageUrl: string;
  caption?: string;
  likes: string[];
  comments: CommentInfo[];
  createdAt: string;
}

interface AuthorInfo {
  _id: string;
  username: string;
  avatarUrl?: string;
}

interface CommentInfo {
  _id: string;
  text: string;
  author: string | AuthorInfo;
}
