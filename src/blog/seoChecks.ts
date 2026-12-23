import { BlogPost, countWords, foldText, pageDescription, pageTitle, SEO_DESCRIPTION_MAX, SEO_DESCRIPTION_MIN, SEO_TITLE_MAX } from './model';
import { slugify } from './markdown';

export interface SeoCheck {
  ok: boolean;
  label: string;
  hint: string;
}

/** On-page checklist shown next to the editor. Guidance only, never blocks saving. */
export function runSeoChecks(post: BlogPost): SeoCheck[] {
  const keyword = slugify(post.focusKeyword);
  const has = (text: string) => !!keyword && `-${foldText(text)}-`.includes(`-${keyword}-`);
  const title = pageTitle(post);
  const description = pageDescription(post);
  const words = countWords(post.content);
  const intro = post.content.split(/\n\s*\n/).find((b) => b.trim() && !/^[#!|>]/.test(b.trim())) || '';
  const headings = post.content.match(/^##\s+.+$/gm) || [];
  const images = [...post.content.matchAll(/!\[([^\]]*)\]\([^)]+\)/g)];

  return [
    { ok: !!keyword, label: 'Có từ khoá chính', hint: 'Cụm từ khách sẽ gõ trên Google, ví dụ "size bánh sinh nhật".' },
    { ok: has(title) && has(post.title), label: 'Từ khoá nằm trong tiêu đề', hint: 'Cần có ở cả tiêu đề bài và tiêu đề trên Google, càng gần đầu càng tốt.' },
    { ok: title.length >= 30 && title.length <= SEO_TITLE_MAX, label: `Tiêu đề Google dài 30–${SEO_TITLE_MAX} ký tự`, hint: `Đang là ${title.length} ký tự, tính cả "| Cake Crush".` },
    { ok: description.length >= SEO_DESCRIPTION_MIN && description.length <= SEO_DESCRIPTION_MAX, label: `Mô tả dài ${SEO_DESCRIPTION_MIN}–${SEO_DESCRIPTION_MAX} ký tự`, hint: `Đang là ${description.length} ký tự.` },
    { ok: has(description), label: 'Từ khoá nằm trong mô tả', hint: 'Google in đậm từ khoá trùng với câu khách tìm.' },
    { ok: has(post.slug), label: 'Từ khoá nằm trong đường dẫn', hint: 'Đường dẫn chỉ đổi được trước khi lưu lần đầu.' },
    { ok: has(intro), label: 'Từ khoá có ở đoạn mở đầu', hint: 'Nhắc tự nhiên một lần trong đoạn đầu tiên.' },
    { ok: words >= 400, label: 'Bài dài từ 400 từ', hint: `Đang có ${words} từ.` },
    { ok: headings.length >= 2, label: 'Có ít nhất 2 tiêu đề mục', hint: 'Dùng nút "Tiêu đề mục" để chia bài cho dễ đọc.' },
    { ok: !!post.coverImage && !!post.coverAlt.trim() && images.every((m) => m[1].trim()), label: 'Ảnh đều có mô tả', hint: 'Mô tả giúp Google hiểu ảnh và hiện trong Google Hình ảnh.' },
    { ok: /\]\(\/(?!tin-tuc\/anh)/.test(post.content), label: 'Có link sang trang khác của tiệm', hint: 'Ví dụ link tới trang Đặt bánh trước hoặc một mẫu bánh.' },
  ];
}
