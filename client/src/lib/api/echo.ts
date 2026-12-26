import { apiClient } from './client';

// Backend EchoRoom enum uses underscores: not_enough
// Frontend routes use hyphens: not-enough
// We normalise at the boundary.
export type EchoRoom =
  | 'pressure'
  | 'burnout'
  | 'not_enough'
  | 'silence'
  | 'rage'
  | 'exhaustion'
  | 'gratitude'
  | 'victory'
  | 'hope'
  | 'resilience';

// Hyphen form used in URLs
export type EchoRoomSlug =
  | 'pressure'
  | 'burnout'
  | 'not-enough'
  | 'silence'
  | 'rage'
  | 'exhaustion'
  | 'gratitude'
  | 'victory'
  | 'hope'
  | 'resilience';

export type EchoSentiment = 'struggle' | 'positive' | 'neutral';

export interface EchoCommentEntry {
  content: string;
  username: string;
  commenterId: string;
  createdAt: string;
}

export interface Echo {
  id: string;
  content: string;
  authorName: string;
  room: EchoRoom;
  sentiment: EchoSentiment;
  wordCount: number;
  moderated: boolean;
  crisisFlag: boolean;
  isArchived: boolean;
  reportCount: number;
  emotionTags: string[];
  // Parsed by the service — returned as arrays
  likes: Array<{ ipAddress: string; likedAt: string }>;
  comments: EchoCommentEntry[];
  shareLogs: Array<{ platform: string; sharedAt: string }>;
  // Computed counts also returned by service
  likeCount: number;
  commentCount: number;
  shareCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EchoesResponse {
  echoes: Echo[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

export interface RoomStat {
  roomId: EchoRoomSlug;
  totalStories: number;
  todaysStories: number;
  crisisCount: number;
  trending: boolean;
  lastUpdated: string;
}

export interface RoomStatsResponse {
  rooms: RoomStat[];
  totalStories: number;
  todaysTotal: number;
  trendingRooms: RoomStat[];
}

// Convert URL slug (not-enough) → DB enum (not_enough)
export function slugToRoom(slug: string): EchoRoom {
  return slug.replace(/-/g, '_') as EchoRoom;
}

export const echoAPI = {
  // POST /echo/share
  shareStory: async (data: {
    content: string;
    authorName: string;
    room: EchoRoomSlug;
  }): Promise<{ message: string; echo: Echo; crisisDetected: boolean; resources?: unknown }> => {
    // Backend accepts hyphen or underscore — both work
    const res = await apiClient.post('/echo/share', data);
    return res.data;
  },

  // GET /echo/room/:room  → { echoes, pagination }
  getStoriesByRoom: async (
    room: EchoRoomSlug,
    params?: { page?: number; limit?: number; sentiment?: EchoSentiment },
  ): Promise<EchoesResponse> => {
    const res = await apiClient.get(`/echo/room/${room}`, { params });
    return res.data;
  },

  // GET /echo/story/:id
  getStory: async (id: string): Promise<Echo> => {
    const res = await apiClient.get(`/echo/story/${id}`);
    return res.data;
  },

  // GET /echo/search
  searchStories: async (
    q: string,
    params?: { room?: EchoRoomSlug; page?: number },
  ): Promise<EchoesResponse> => {
    const res = await apiClient.get('/echo/search', { params: { search: q, ...params } });
    return res.data;
  },

  // GET /echo/stats  → { rooms, totalStories, todaysTotal, trendingRooms }
  getRoomStats: async (): Promise<RoomStatsResponse> => {
    const res = await apiClient.get('/echo/stats');
    return res.data;
  },

  // POST /echo/like
  likeStory: async (storyId: string): Promise<{ liked: boolean; likeCount: number }> => {
    const res = await apiClient.post('/echo/like', { storyId });
    return res.data;
  },

  // POST /echo/comment
  addComment: async (
    storyId: string,
    content: string,
    username: string,
  ): Promise<{ message: string; comment: EchoCommentEntry; commentCount: number }> => {
    const res = await apiClient.post('/echo/comment', { storyId, content, username });
    return res.data;
  },

  // GET /echo/story/:id/comments
  getComments: async (
    storyId: string,
  ): Promise<{ comments: EchoCommentEntry[]; total: number }> => {
    const res = await apiClient.get(`/echo/story/${storyId}/comments`);
    return res.data;
  },

  // POST /echo/track-share
  trackShare: async (
    storyId: string,
    platform: 'twitter' | 'facebook' | 'whatsapp' | 'copy',
  ): Promise<void> => {
    await apiClient.post('/echo/track-share', { storyId, platform });
  },

  // POST /echo/report
  reportStory: async (storyId: string, reason: string): Promise<void> => {
    await apiClient.post('/echo/report', { storyId, reason });
  },
};
