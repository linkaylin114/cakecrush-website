import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, runTransaction, setDoc, where, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { StaffAccount } from '../types/admin';
import { BLOG_PATH, BlogPost, BlogPostSummary, sortNewestFirst, toSummary } from '../blog/model';
import { compressBlogImage } from '../blog/compressImage';
import { stripUndefined, writeAuditLog } from './firestoreSync';

export class SlugTakenError extends Error {}

export async function fetchPublishedPosts(): Promise<BlogPostSummary[]> {
  const snap = await getDocs(query(collection(db, 'blogPosts'), where('status', '==', 'published')));
  return sortNewestFirst(snap.docs.map((d) => toSummary(d.data() as BlogPost)));
}

/** null when the post does not exist or is not published (the rules hide drafts). */
export async function fetchPublishedPost(slug: string): Promise<BlogPost | null> {
  try {
    const snap = await getDoc(doc(db, 'blogPosts', slug));
    const post = snap.exists() ? (snap.data() as BlogPost) : null;
    return post?.status === 'published' ? post : null;
  } catch (error) {
    if ((error as { code?: string }).code === 'permission-denied') return null;
    throw error;
  }
}

export function subscribeAllPosts(onRows: (rows: BlogPost[]) => void, onError: () => void): () => void {
  return onSnapshot(
    collection(db, 'blogPosts'),
    (snap) => onRows(snap.docs.map((d) => d.data() as BlogPost)),
    onError
  );
}

export async function saveBlogPost(staff: StaffAccount, post: BlogPost, isNew: boolean): Promise<void> {
  const ref = doc(db, 'blogPosts', post.slug);
  try {
    if (isNew) {
      await runTransaction(db, async (tx) => {
        if ((await tx.get(ref)).exists()) throw new SlugTakenError();
        tx.set(ref, stripUndefined(post));
      });
    } else {
      await setDoc(ref, stripUndefined(post));
    }
  } catch (error) {
    if (error instanceof SlugTakenError) throw error;
    handleFirestoreError(error, OperationType.WRITE, `blogPosts/${post.slug}`);
  }
  await writeAuditLog(staff, {
    action: 'save_blog_post',
    entityType: 'blog_post',
    entityId: post.slug,
    summary: `Lưu bài viết "${post.title}" (${post.status === 'published' ? 'đang đăng' : 'bản nháp'})`,
  });
}

/** Puts a post in a highlight place, or empties the place when post is null. */
export async function setHighlight(
  staff: StaffAccount,
  slot: '1' | '2' | '3',
  post: BlogPost | null,
  allPosts: BlogPost[]
): Promise<void> {
  const batch = writeBatch(db);
  allPosts
    .filter((p) => p.highlight === slot && p.slug !== post?.slug)
    .forEach((p) => batch.update(doc(db, 'blogPosts', p.slug), { highlight: '' }));
  if (post) batch.update(doc(db, 'blogPosts', post.slug), { highlight: slot });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'blogPosts');
  }
  await writeAuditLog(staff, {
    action: 'set_blog_highlight',
    entityType: 'blog_post',
    entityId: post?.slug || `highlight-${slot}`,
    summary: post ? `Đưa bài "${post.title}" lên vị trí nổi bật ${slot}` : `Bỏ chọn bài ở vị trí nổi bật ${slot}`,
  });
}

export async function deleteBlogPost(staff: StaffAccount, post: BlogPost): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogPosts', post.slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blogPosts/${post.slug}`);
  }
  await writeAuditLog(staff, {
    action: 'delete_blog_post',
    entityType: 'blog_post',
    entityId: post.slug,
    summary: `Xoá bài viết "${post.title}"`,
  });
}

/** Stores the photo and returns its address on this site. */
export async function uploadBlogImage(staff: StaffAccount, file: File): Promise<string> {
  const dataUrl = await compressBlogImage(file);
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    await setDoc(doc(db, 'blogImages', id), { id, dataUrl, uploadedByUid: staff.uid, createdAt: new Date().toISOString() });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `blogImages/${id}`);
  }
  return `${BLOG_PATH}/anh/${id}.jpg`;
}
