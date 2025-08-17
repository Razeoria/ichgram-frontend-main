export type UserId = string;

export interface User {
  _id: UserId;
  username: string;
  fullname: string;
  bio: string;
  link: string;
  avatarUrl: string;
  followers: UserId[];
  following: UserId[];
}

