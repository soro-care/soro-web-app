import { apiClient } from './client';

export interface BlogAuthor {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  bio?: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  _count?: { posts: number };
}

export interface BlogComment {
  id: string;
  content: string;
  approved: boolean;
  createdAt: string;
  authorRel: BlogAuthor;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  featuredImage?: string;
  tags: string[];
  readTime: number;
  published: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  authorRel: BlogAuthor;
  categories: BlogCategory[];
  comments?: BlogComment[];
  _count?: { comments: number };
}

export interface BlogPostsResponse {
  posts: BlogPost[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

export interface BlogQueryParams {
  search?: string;
  category?: string;
  tags?: string[];
  published?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'createdAt' | 'views';
  sortOrder?: 'asc' | 'desc';
}

export const blogAPI = {
  // GET /blog/posts
  getPosts: async (params?: BlogQueryParams): Promise<BlogPostsResponse> => {
    const res = await apiClient.get('/blog/posts', { params });
    return res.data;
  },

  // GET /blog/posts/recent
  getRecentPosts: async (limit = 5): Promise<{ posts: BlogPost[] }> => {
    const res = await apiClient.get('/blog/posts/recent', { params: { limit } });
    return res.data;
  },

  // GET /blog/posts/popular
  getPopularPosts: async (limit = 5): Promise<{ posts: BlogPost[] }> => {
    const res = await apiClient.get('/blog/posts/popular', { params: { limit } });
    return res.data;
  },

  // GET /blog/posts/slug/:slug
  getPostBySlug: async (slug: string): Promise<BlogPost> => {
    const res = await apiClient.get(`/blog/posts/slug/${slug}`);
    return res.data;
  },

  // GET /blog/posts/:id
  getPostById: async (id: string): Promise<BlogPost> => {
    const res = await apiClient.get(`/blog/posts/${id}`);
    return res.data;
  },

  // GET /blog/categories
  getCategories: async (): Promise<{ categories: BlogCategory[] }> => {
    const res = await apiClient.get('/blog/categories');
    return res.data;
  },

  // GET /blog/categories/:slug
  getCategoryBySlug: async (slug: string) => {
    const res = await apiClient.get(`/blog/categories/${slug}`);
    return res.data;
  },

  // POST /blog/comments (auth required)
  addComment: async (
    postId: string,
    content: string,
  ): Promise<{ message: string; comment: BlogComment }> => {
    const res = await apiClient.post('/blog/comments', { postId, content });
    return res.data;
  },

  // GET /blog/posts/:postId/comments
  getComments: async (postId: string): Promise<{ comments: BlogComment[]; pagination: object }> => {
    const res = await apiClient.get(`/blog/posts/${postId}/comments`);
    return res.data;
  },
};
