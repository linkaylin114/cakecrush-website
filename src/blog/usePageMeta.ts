import { useEffect } from 'react';
import { absoluteUrl } from './model';

const setMeta = (selector: string, value: string) => document.querySelector(selector)?.setAttribute('content', value);

function setCanonical(href: string | null) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) return link?.remove();
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.append(link);
  }
  link.href = href;
}

// Same values as index.html, used again when the visitor leaves the blog
const SITE_TITLE = 'Cake Crush — Our cakes, your crush!';
const SITE_DESCRIPTION =
  'Những chiếc bánh dành riêng cho khoảnh khắc của bạn. Khám phá mẫu bánh, tự thiết kế theo ý thích và gửi yêu cầu tư vấn trực tiếp cùng Cake Crush.';

/** Keeps the tab title and search tags right when moving between pages without a reload. */
export function usePageMeta(title: string, description: string, path: string) {
  useEffect(() => {
    document.title = title;
    setMeta('meta[name="description"]', description);
    setCanonical(absoluteUrl(path));
    return () => {
      document.title = SITE_TITLE;
      setMeta('meta[name="description"]', SITE_DESCRIPTION);
      setCanonical(null);
      document.querySelector('meta[name="robots"]')?.remove();
    };
  }, [title, description, path]);
}
