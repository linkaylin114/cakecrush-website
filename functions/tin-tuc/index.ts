import { PagesContext, renderList } from '../../src/blog/server';

export const onRequestGet = (ctx: PagesContext) => renderList(ctx);
