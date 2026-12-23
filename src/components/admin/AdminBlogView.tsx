import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bold, Check, Circle, ExternalLink, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Pencil, Plus, Quote, Search, Star, Trash2 } from 'lucide-react';
import { StaffAccount } from '../../types/admin';
import { BLOG_CATEGORIES, BLOG_PATH, BlogPost, foldText, formatPostDate, HIGHLIGHT_SLOTS, isValidSlug, pageDescription, pageTitle, pickHighlights, postPath, SEO_DESCRIPTION_MAX, SEO_TITLE_MAX, sortNewestFirst } from '../../blog/model';
import { slugify } from '../../blog/markdown';
import { runSeoChecks } from '../../blog/seoChecks';
import { deleteBlogPost, saveBlogPost, setHighlight, SlugTakenError, subscribeAllPosts, uploadBlogImage } from '../../services/blogStore';
import { BlogArticle } from '../BlogArticle';

interface AdminBlogViewProps {
  staff: StaffAccount;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const FIELD = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#000F7F]';
const LABEL = 'block text-xs font-bold text-slate-700 mb-1';
const PRIMARY = 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] disabled:opacity-50 transition-colors';
const SECONDARY = 'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-[#000F7F] text-xs font-bold hover:border-[#000F7F] disabled:opacity-50 transition-colors';
const ICON_BUTTON = 'inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-[#000F7F] hover:text-[#000F7F] disabled:opacity-50 transition-colors';

const blankPost = (): BlogPost => ({
  slug: '',
  title: '',
  excerpt: '',
  content: '',
  category: BLOG_CATEGORIES[0],
  coverImage: '',
  coverAlt: '',
  focusKeyword: '',
  seoTitle: '',
  seoDescription: '',
  author: 'Cake Crush',
  status: 'draft',
  highlight: '',
  publishedAt: '',
  createdAt: '',
  updatedAt: '',
});

const HIGHLIGHT_LABELS = { '1': 'Bài lớn bên trái', '2': 'Ô xanh, phía trên', '3': 'Ô hồng, phía dưới' };

/** Calendar day in Việt Nam, as used by <input type="date">. */
const dayOf = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }) : '';
const fromDay = (day: string) => {
  const now = new Date().toISOString();
  return !day ? '' : day === dayOf(now) ? now : new Date(`${day}T08:00:00+07:00`).toISOString();
};

/** What still stops this post from being saved with the given status, if anything. */
function problemWith(post: BlogPost, status: BlogPost['status']): string | null {
  if (!post.title.trim()) return 'Bài viết cần có tiêu đề.';
  if (!isValidSlug(post.slug)) return 'Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang.';
  if (status === 'published' && (!post.content.trim() || !pageDescription(post).trim() || !post.coverImage)) {
    return 'Trước khi đăng, bài cần có nội dung, đoạn tóm tắt và ảnh bìa.';
  }
  return post.publishedAt > new Date().toISOString() ? 'Ngày đăng không thể ở tương lai.' : null;
}

function withStatus(post: BlogPost, status: BlogPost['status']): BlogPost {
  const now = new Date().toISOString();
  return {
    ...post,
    title: post.title.trim(),
    author: post.author.trim() || 'Cake Crush',
    status,
    // A hidden post gives its place back
    highlight: status === 'draft' ? '' : post.highlight,
    publishedAt: post.publishedAt || (status === 'published' ? now : ''),
    createdAt: post.createdAt || now,
    updatedAt: now,
  };
}

const savedMessage = (status: BlogPost['status'], wasLive: boolean) =>
  status === 'draft'
    ? wasLive
      ? 'Đã gỡ bài khỏi trang Tin tức.'
      : 'Đã lưu bản nháp.'
    : wasLive
      ? 'Đã cập nhật bài viết.'
      : 'Bài viết đã được đăng.';

const confirmDelete = (post: BlogPost) =>
  window.confirm(`Xoá vĩnh viễn bài "${post.title}"?\nKhông khôi phục được. Nếu chỉ muốn ẩn bài, hãy chuyển bài về nháp.`);

const SEO_GOOD = 10;

export function AdminBlogView({ staff, onToast }: AdminBlogViewProps) {
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<{ post: BlogPost; isNew: boolean } | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [busySlug, setBusySlug] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => subscribeAllPosts(setPosts, () => setFailed(true)), []);

  const rows = useMemo(
    () =>
      [...(posts || [])]
        // Drafts without a date sit on top, where they are easy to pick up again
        .sort((a, b) => (b.publishedAt || '9').localeCompare(a.publishedAt || '9'))
        .map((post) => {
          const checks = runSeoChecks(post);
          return { post, passed: checks.filter((c) => c.ok).length, total: checks.length };
        }),
    [posts]
  );

  if (editing) {
    return (
      <PostEditor
        key={editing.post.slug || 'new'}
        staff={staff}
        initial={editing.post}
        initialIsNew={editing.isNew}
        onToast={onToast}
        onClose={() => setEditing(null)}
      />
    );
  }

  const words = foldText(query).split('-').filter(Boolean);
  const shown = rows.filter(({ post }) => {
    const text = foldText(`${post.title} ${post.slug} ${post.focusKeyword}`);
    return (!status || post.status === status) && (!category || post.category === category) && words.every((w) => text.includes(w));
  });
  const live = rows.filter((r) => r.post.status === 'published').length;
  const good = rows.filter((r) => r.passed >= SEO_GOOD).length;

  const handleAddStarters = async () => {
    setSeeding(true);
    try {
      const { STARTER_POSTS } = await import('../../blog/starterPosts');
      const now = new Date().toISOString();
      const missing = STARTER_POSTS.filter((p) => !posts?.some((own) => own.slug === p.slug));
      if (missing.length === 0) return onToast('Bạn đã có đủ các bài gợi ý.');
      for (const post of missing) {
        await saveBlogPost(staff, { ...post, status: 'draft', highlight: '', publishedAt: '', createdAt: now, updatedAt: now }, true);
      }
      onToast(`Đã thêm ${missing.length} bài gợi ý ở dạng bản nháp.`, 'success');
    } catch {
      onToast('Chưa thêm được bài gợi ý. Vui lòng kiểm tra phân quyền.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const changeStatus = async (post: BlogPost) => {
    const next = post.status === 'published' ? 'draft' : 'published';
    const problem = problemWith(post, next);
    if (problem) return onToast(problem, 'error');
    setBusySlug(post.slug);
    try {
      await saveBlogPost(staff, withStatus(post, next), false);
      onToast(savedMessage(next, post.status === 'published'), 'success');
    } catch {
      onToast('Chưa lưu được bài. Vui lòng kiểm tra kết nối và phân quyền.', 'error');
    } finally {
      setBusySlug('');
    }
  };

  const remove = async (post: BlogPost) => {
    if (!confirmDelete(post)) return;
    setBusySlug(post.slug);
    try {
      await deleteBlogPost(staff, post);
      onToast('Đã xoá bài viết.', 'success');
    } catch {
      onToast('Chưa xoá được bài viết.', 'error');
    } finally {
      setBusySlug('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">Tin tức & Blog SEO</h1>
          <p className="text-sm text-slate-500 mt-0.5">Viết bài, chọn bài nổi bật và tối ưu SEO cho trang Tin tức của webapp.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={BLOG_PATH} target="_blank" rel="noopener" className={SECONDARY}>
            <ExternalLink className="w-3.5 h-3.5" /> Xem trang Tin tức
          </a>
          {rows.length > 0 && (
            <button type="button" disabled={seeding} onClick={handleAddStarters} className={SECONDARY}>
              {seeding ? 'Đang thêm…' : 'Thêm bài gợi ý'}
            </button>
          )}
          <button type="button" onClick={() => setEditing({ post: blankPost(), isNew: true })} className={PRIMARY}>
            <Plus className="w-4 h-4" /> Viết bài mới
          </button>
        </div>
      </div>

      {rows.length > 0 && (
        <>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {(
              [
                ['Tổng bài viết', rows.length, 'text-[#000F7F]'],
                ['Đang đăng', live, 'text-emerald-700'],
                ['Bản nháp', rows.length - live, 'text-amber-700'],
                [`Đạt chuẩn SEO (từ ${SEO_GOOD}/${rows[0].total})`, `${good}/${rows.length}`, 'text-[#b92850]'],
              ] as const
            ).map(([label, value, tone]) => (
              <div key={label} className="bg-white border border-slate-200/90 rounded-2xl p-4">
                <dt className="text-xs font-semibold text-slate-500">{label}</dt>
                <dd className={`mt-1 text-2xl font-extrabold tabular-nums ${tone}`}>{value}</dd>
              </div>
            ))}
          </dl>

          <HighlightPicker staff={staff} posts={posts || []} onToast={onToast} />

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
            <label className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Tìm bài viết"
                placeholder="Tìm theo tiêu đề, đường dẫn, từ khoá..."
                className={`${FIELD} pl-10`}
              />
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lọc trạng thái" className={`${FIELD} md:w-48`}>
              <option value="">Tất cả trạng thái</option>
              <option value="published">Đang đăng</option>
              <option value="draft">Bản nháp</option>
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Lọc chủ đề" className={`${FIELD} md:w-52`}>
              <option value="">Tất cả chủ đề</option>
              {BLOG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </>
      )}

      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden divide-y divide-slate-100">
        {!posts && (
          <p className="p-8 text-center text-sm text-slate-500">
            {failed ? 'Chưa tải được bài viết. Có thể vai trò của bạn chưa có quyền, hoặc rules mới chưa được publish.' : 'Đang tải…'}
          </p>
        )}
        {posts?.length === 0 && (
          <div className="p-10 text-center space-y-4">
            <p className="text-sm text-slate-600">Chưa có bài viết nào. Bạn có thể bắt đầu từ vài bài gợi ý rồi sửa lại theo ý mình.</p>
            <button type="button" disabled={seeding} onClick={handleAddStarters} className={SECONDARY}>
              {seeding ? 'Đang thêm…' : 'Thêm bài gợi ý'}
            </button>
          </div>
        )}
        {rows.length > 0 && shown.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-500">Không có bài nào khớp với bộ lọc.</p>
        )}
        {shown.map(({ post, passed, total }) => {
          const isLive = post.status === 'published';
          const busy = busySlug === post.slug;
          return (
            <article key={post.slug} className="p-4 flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex gap-4 min-w-0 flex-1">
                {post.coverImage ? (
                  <img src={post.coverImage} alt="" className="w-24 h-16 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-24 h-16 rounded-xl bg-slate-100 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold">
                    <span
                      className={`px-2 py-0.5 rounded-md border ${
                        isLive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {isLive ? 'Đang đăng' : 'Bản nháp'}
                    </span>
                    <span className="text-[#b92850]">{post.category}</span>
                    {isLive && post.highlight && (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <Star className="w-3.5 h-3.5 fill-current" /> Nổi bật
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-sm font-extrabold text-[#000F7F]">{post.title}</h2>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500">
                    <span className="break-all">{postPath(post.slug)}</span>
                    {post.publishedAt && <span>{formatPostDate(post.publishedAt)}</span>}
                    <span className={`font-bold ${passed >= SEO_GOOD ? 'text-emerald-700' : 'text-amber-700'}`}>
                      SEO {passed}/{total}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" disabled={busy} onClick={() => setEditing({ post, isNew: false })} className={PRIMARY}>
                  <Pencil className="w-3.5 h-3.5" /> Sửa
                </button>
                <button type="button" disabled={busy} onClick={() => changeStatus(post)} className={SECONDARY}>
                  {isLive ? 'Chuyển nháp' : 'Đăng bài'}
                </button>
                {isLive && (
                  <a href={postPath(post.slug)} target="_blank" rel="noopener" title="Xem bài" aria-label={`Xem bài ${post.title}`} className={ICON_BUTTON}>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => remove(post)}
                  title="Xoá bài"
                  aria-label={`Xoá bài ${post.title}`}
                  className={`${ICON_BUTTON} hover:text-red-700 hover:border-red-200`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/** Chooses which posts fill the highlight block on the news page. */
function HighlightPicker({ staff, posts, onToast }: { staff: StaffAccount; posts: BlogPost[]; onToast: AdminBlogViewProps['onToast'] }) {
  const [busy, setBusy] = useState(false);
  const published = sortNewestFirst(posts.filter((p) => p.status === 'published'));
  if (!published.length) return null;
  const shown = pickHighlights(published);

  const choose = async (slot: (typeof HIGHLIGHT_SLOTS)[number], slug: string) => {
    setBusy(true);
    try {
      await setHighlight(staff, slot, published.find((p) => p.slug === slug) ?? null, posts);
      onToast('Đã cập nhật bài nổi bật.', 'success');
    } catch {
      onToast('Chưa đổi được bài nổi bật. Vui lòng kiểm tra kết nối và phân quyền.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-5">
      <h2 className="text-sm font-extrabold text-[#000F7F]">Bài nổi bật đầu trang</h2>
      <p className="mt-0.5 text-xs text-slate-500">Vị trí để “Tự động” sẽ lấy bài mới nhất.</p>
      <div className="mt-4 grid md:grid-cols-3 gap-4">
        {HIGHLIGHT_SLOTS.map((slot, i) => {
          const chosen = published.find((p) => p.highlight === slot);
          return (
            <div key={slot}>
              <label className={LABEL} htmlFor={`highlight-${slot}`}>{HIGHLIGHT_LABELS[slot]}</label>
              <select
                id={`highlight-${slot}`}
                disabled={busy}
                value={chosen?.slug || ''}
                onChange={(e) => choose(slot, e.target.value)}
                className={FIELD}
              >
                <option value="">Tự động</option>
                {published.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
              </select>
              {!chosen && shown[i] && <p className="mt-1 text-xs text-slate-500">Đang hiện: {shown[i].title}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PostEditor({
  staff,
  initial,
  initialIsNew,
  onToast,
  onClose,
}: {
  staff: StaffAccount;
  initial: BlogPost;
  initialIsNew: boolean;
  onToast: AdminBlogViewProps['onToast'];
  onClose: () => void;
}) {
  const [post, setPost] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [isNew, setIsNew] = useState(initialIsNew);
  const [slugEdited, setSlugEdited] = useState(!initialIsNew);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const dirty = JSON.stringify(post) !== JSON.stringify(saved);
  const live = saved.status === 'published';

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (patch: Partial<BlogPost>) => setPost((p) => ({ ...p, ...patch }));
  const checks = runSeoChecks(post);

  const save = async (status: BlogPost['status']) => {
    const problem = problemWith(post, status);
    if (problem) return onToast(problem, 'error');
    const next = withStatus(post, status);
    setBusy(true);
    try {
      await saveBlogPost(staff, next, isNew);
      setPost(next);
      setSaved(next);
      setIsNew(false);
      onToast(savedMessage(status, live), 'success');
    } catch (error) {
      onToast(
        error instanceof SlugTakenError
          ? 'Đường dẫn này đã có bài khác dùng. Bạn đổi đường dẫn nhé.'
          : 'Chưa lưu được bài. Vui lòng kiểm tra kết nối và phân quyền.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!confirmDelete(saved)) return;
    setBusy(true);
    try {
      await deleteBlogPost(staff, saved);
      onToast('Đã xoá bài viết.', 'success');
      onClose();
    } catch {
      onToast('Chưa xoá được bài viết.', 'error');
      setBusy(false);
    }
  };

  /** Replaces the selection and keeps the inserted text selected. */
  const insert = (make: (selected: string) => { text: string; select?: [number, number] }) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const { text, select = [text.length, text.length] } = make(post.content.slice(start, end));
    set({ content: post.content.slice(0, start) + text + post.content.slice(end) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + select[0], start + select[1]);
    });
  };
  const surround = (mark: string, placeholder: string) => () =>
    insert((s) => ({ text: `${mark}${s || placeholder}${mark}`, select: [mark.length, mark.length + (s || placeholder).length] }));
  const block = (prefix: (i: number) => string, placeholder: string) => () =>
    insert((s) => {
      const before = post.content.slice(0, bodyRef.current!.selectionStart);
      const gap = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
      const lines = (s || placeholder).split('\n').map((l, i) => prefix(i) + l).join('\n');
      return { text: `${gap}${lines}\n\n`, select: [gap.length + prefix(0).length, gap.length + lines.length] };
    });
  const addLink = () => {
    const url = window.prompt('Dán đường link. Link trong webapp có thể ghi ngắn, ví dụ /banh');
    if (url?.trim()) insert((s) => ({ text: `[${s || 'chữ hiển thị'}](${url.trim()})`, select: [1, 1 + (s || 'chữ hiển thị').length] }));
  };

  const pickImage = (onDone: (url: string) => void) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setBusy(true);
      try {
        onDone(await uploadBlogImage(staff, file));
      } catch (error) {
        const message = error instanceof Error && !error.message.startsWith('{') ? error.message : 'Chưa tải được ảnh lên. Vui lòng thử lại.';
        onToast(message, 'error');
      } finally {
        setBusy(false);
      }
    };
    input.click();
  };
  const addImage = () =>
    pickImage((url) =>
      insert((s) => {
        const alt = s || 'mô tả ảnh';
        return { text: `\n\n![${alt}](${url})\n\n`, select: [4, 4 + alt.length] };
      })
    );

  const tools: Array<[string, React.ComponentType<{ className?: string }>, () => void]> = [
    ['Tiêu đề mục', Heading2, block(() => '## ', 'Tiêu đề mục')],
    ['Tiêu đề nhỏ', Heading3, block(() => '### ', 'Tiêu đề nhỏ')],
    ['In đậm', Bold, surround('**', 'chữ đậm')],
    ['In nghiêng', Italic, surround('*', 'chữ nghiêng')],
    ['Danh sách', List, block(() => '- ', 'Ý đầu tiên')],
    ['Danh sách số', ListOrdered, block((i) => `${i + 1}. `, 'Bước đầu tiên')],
    ['Trích dẫn', Quote, block(() => '> ', 'Câu muốn nhấn mạnh')],
    ['Chèn link', Link2, addLink],
    ['Chèn ảnh', ImagePlus, addImage],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (!dirty || window.confirm('Bài còn thay đổi chưa lưu. Bạn vẫn muốn thoát?')) onClose();
          }}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#000F7F] hover:text-[#F0547A]"
        >
          <ArrowLeft className="w-4 h-4" /> Danh sách bài viết
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1" role="status">
            {busy ? 'Đang xử lý…' : dirty ? 'Có thay đổi chưa lưu' : isNew ? '' : live ? 'Đang hiển thị trên webapp' : 'Đã lưu nháp'}
          </span>
          <button type="button" onClick={() => setPreview((v) => !v)} className={SECONDARY}>
            {preview ? 'Quay lại viết' : 'Xem thử'}
          </button>
          <button type="button" disabled={busy} onClick={() => save('draft')} className={SECONDARY}>
            {live ? 'Gỡ về nháp' : 'Lưu nháp'}
          </button>
          <button type="button" disabled={busy} onClick={() => save('published')} className={PRIMARY}>
            {live ? 'Cập nhật bài' : 'Đăng bài'}
          </button>
        </div>
      </div>

      {preview ? (
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-brand-cream-soft pb-12 text-text-body">
          <BlogArticle post={post} />
        </div>
      ) : (
        <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
            <div>
              <label className={LABEL} htmlFor="blog-title">Tiêu đề bài viết</label>
              <input
                id="blog-title"
                value={post.title}
                maxLength={200}
                onChange={(e) => set({ title: e.target.value, ...(isNew && !slugEdited ? { slug: slugify(e.target.value) } : {}) })}
                placeholder="VD: Chọn size bánh sinh nhật theo số người"
                className={`${FIELD} text-lg font-bold`}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="blog-excerpt">Tóm tắt, hiện ở đầu bài và trang danh sách</label>
              <textarea id="blog-excerpt" rows={2} maxLength={600} value={post.excerpt} onChange={(e) => set({ excerpt: e.target.value })} className={FIELD} />
            </div>
            <div>
              <label className={LABEL} htmlFor="blog-content">Nội dung</label>
              <div className="flex flex-wrap gap-1 rounded-t-xl border border-b-0 border-slate-200 bg-[#FAF8F5] p-1.5">
                {tools.map(([label, Icon, run]) => (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    disabled={busy}
                    onClick={run}
                    className="p-2 rounded-lg text-slate-600 hover:bg-white hover:text-[#000F7F]"
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
              <textarea
                id="blog-content"
                ref={bodyRef}
                rows={24}
                maxLength={100000}
                value={post.content}
                onChange={(e) => set({ content: e.target.value })}
                placeholder="Viết ở đây. Cách một dòng trống để sang đoạn mới, bôi đen chữ rồi bấm nút phía trên để định dạng."
                className={`${FIELD} rounded-t-none leading-relaxed`}
              />
            </div>
          </div>

          <div className="space-y-5">
            <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-extrabold text-[#000F7F]">Thông tin bài</h2>
              <div>
                <span className={LABEL}>Ảnh bìa</span>
                {post.coverImage && <img src={post.coverImage} alt="" className="w-full aspect-[16/9] object-cover rounded-xl mb-2" />}
                <button type="button" disabled={busy} onClick={() => pickImage((coverImage) => set({ coverImage }))} className={SECONDARY}>
                  <ImagePlus className="w-4 h-4" /> {post.coverImage ? 'Đổi ảnh bìa' : 'Chọn ảnh bìa'}
                </button>
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-alt">Mô tả ảnh bìa</label>
                <input id="blog-alt" maxLength={300} value={post.coverAlt} onChange={(e) => set({ coverAlt: e.target.value })} placeholder="VD: Bánh kem sữa tươi phủ dâu" className={FIELD} />
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-category">Chủ đề</label>
                <select id="blog-category" value={post.category} onChange={(e) => set({ category: e.target.value })} className={FIELD}>
                  {BLOG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-date">Ngày đăng</label>
                <input
                  id="blog-date"
                  type="date"
                  max={dayOf(new Date().toISOString())}
                  value={dayOf(post.publishedAt)}
                  onChange={(e) => set({ publishedAt: fromDay(e.target.value) })}
                  className={FIELD}
                />
                <p className="mt-1 text-xs text-slate-500">Để trống sẽ lấy lúc bấm Đăng bài. Đưa bài cũ lên thì chọn ngày cũ.</p>
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-author">Người viết</label>
                <input id="blog-author" maxLength={120} value={post.author} onChange={(e) => set({ author: e.target.value })} className={FIELD} />
              </div>
            </section>

            <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                SEO <span className="font-bold text-slate-500">{checks.filter((c) => c.ok).length}/{checks.length}</span>
              </h2>
              <div>
                <label className={LABEL} htmlFor="blog-keyword">Từ khoá chính</label>
                <input id="blog-keyword" maxLength={120} value={post.focusKeyword} onChange={(e) => set({ focusKeyword: e.target.value })} placeholder="VD: size bánh sinh nhật" className={FIELD} />
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-slug">Đường dẫn</label>
                <input
                  id="blog-slug"
                  disabled={!isNew}
                  value={post.slug}
                  maxLength={100}
                  onChange={(e) => {
                    setSlugEdited(true);
                    set({ slug: e.target.value.toLowerCase() });
                  }}
                  onBlur={() => set({ slug: slugify(post.slug) })}
                  className={`${FIELD} disabled:bg-slate-50 disabled:text-slate-500`}
                />
                {!isNew && <p className="mt-1 text-xs text-slate-500">Giữ cố định để link đã chia sẻ không bị hỏng.</p>}
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-seo-title">Tiêu đề trên Google (để trống sẽ dùng tiêu đề bài)</label>
                <input id="blog-seo-title" maxLength={200} value={post.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} className={FIELD} />
              </div>
              <div>
                <label className={LABEL} htmlFor="blog-seo-description">Mô tả trên Google (để trống sẽ dùng tóm tắt)</label>
                <textarea id="blog-seo-description" rows={3} maxLength={400} value={post.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} className={FIELD} />
              </div>

              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-500 mb-2">Xem trước trên Google</p>
                <p className="text-xs text-slate-600 break-all">cakecrush › tin-tuc › {post.slug || '…'}</p>
                <p className="mt-0.5 text-base leading-snug text-[#1a0dab]">{clip(pageTitle(post), SEO_TITLE_MAX)}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{clip(pageDescription(post), SEO_DESCRIPTION_MAX)}</p>
              </div>

              <ul className="space-y-2.5">
                {checks.map((c) => (
                  <li key={c.label} className="flex gap-2 text-xs">
                    {c.ok ? (
                      <Check className="w-4 h-4 shrink-0 text-emerald-600" aria-label="Đạt" />
                    ) : (
                      <Circle className="w-4 h-4 shrink-0 text-amber-500" aria-label="Chưa đạt" />
                    )}
                    <span>
                      <span className="font-semibold text-slate-800">{c.label}</span>
                      {!c.ok && <span className="block text-slate-500 mt-0.5">{c.hint}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {!isNew && (
              <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 bg-white text-red-700 text-xs font-bold hover:bg-red-50">
                <Trash2 className="w-3.5 h-3.5" /> Xoá bài
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
