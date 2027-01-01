export interface Tag {
  id: string;
  name: string;
  slug: string;
  color?: string | null;
  createdAt?: string;
  _count?: {
    projects: number;
    blogPosts: number;
  };
}
