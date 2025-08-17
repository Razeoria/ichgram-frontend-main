import { backendInstance } from "./instance";

const API_URL = "/users";

export const followUser = async (userId: string) => {
  const { data } = await backendInstance.post(`${API_URL}/${userId}/follow`);
  return data;
};

export const unfollowUser = async (userId: string) => {
  const { data } = await backendInstance.post(`${API_URL}/${userId}/unfollow`);
  return data;
};

export interface FoundUser {
  _id: string;
  username: string;
  name?: string;
  avatar?: string;
  avatarUrl?: string;
  avatarURL?: string;
}

export const searchUsers = async (q: string): Promise<FoundUser[]> => {
  const { data } = await backendInstance.get(`${API_URL}/search`, {
    params: { q },
  });
  return data;
};


export const getUserById = async (id: string): Promise<FoundUser> => {
  const { data } = await backendInstance.get(`${API_URL}/by-id/${id}`);
  return data;
};
