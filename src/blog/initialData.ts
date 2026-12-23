import { BlogPost, BlogPostSummary } from './model';

interface InitialData {
  posts?: BlogPostSummary[] | null;
  slug?: string;
  post?: BlogPost | null;
  related?: BlogPostSummary[];
}

/** What the server already put in the page (see server.ts); empty when moving inside the app. */
export const initialBlogData: InitialData = (() => {
  try {
    return JSON.parse(document.getElementById('blog-data')?.textContent || '{}') as InitialData;
  } catch {
    return {};
  }
})();
