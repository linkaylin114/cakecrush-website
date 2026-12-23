import { isValidSlug } from '../../src/blog/model';
import { PagesContext, renderPost } from '../../src/blog/server';

export const onRequestGet = (ctx: PagesContext) => {
  const slug = String(ctx.params.slug);
  // An unknown address still gets the friendly "not found" page
  return renderPost(ctx, isValidSlug(slug) ? slug : 'khong-tim-thay');
};
