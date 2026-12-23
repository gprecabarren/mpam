import { createHmac, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { localEditor, setting } from './config';
import { siteDatabase } from './content';

export const feedbackInput = z.object({
  author_name: z.string().trim().min(2).max(80).refine((name) => !/[\p{Cc}<>]/u.test(name)),
  category: z.enum(['opinion', 'suggestion']),
  message: z.string().trim().min(10).max(1200),
});
export type FeedbackInput = z.infer<typeof feedbackInput>;
export const feedbackStatuses = z.enum(['pending', 'approved', 'rejected']);
type Status = z.infer<typeof feedbackStatuses>;
type FeedbackEntry = Omit<FeedbackInput,'author_name'> & { author_name: string | null; id: string; created_at: string; status: Status };
const localEntries: (FeedbackEntry & { sender: string })[] = [];
const pageSize = 20;

export async function addFeedback(url: URL, input: FeedbackInput, address: string) {
  if (localEditor(url)) {
    const hourAgo = Date.now() - 3600_000;
    if (localEntries.filter((entry) => entry.sender === address && Date.parse(entry.created_at) >= hourAgo).length >= 4) return null;
    const id=randomUUID();
    localEntries.unshift({ ...input, sender: address, id, created_at: new Date().toISOString(), status: 'pending' });
    return id;
  }
  const secret = setting('ADMIN_SESSION_SECRET');
  if (!secret) throw new Error('Missing feedback configuration');
  const interval = Math.floor(Date.now() / 3600_000);
  const bucket = createHmac('sha256', secret).update(`feedback:${interval}:${address}`).digest('hex');
  const { data, error } = await siteDatabase().rpc('submit_mpam_feedback_with_id', {
    feedback_category: input.category,
    feedback_message: input.message,
    feedback_sender_bucket: bucket,
    feedback_author_name: input.author_name,
  });
  if (error) throw error;
  return typeof data==='string' ? data : null;
}

export async function listFeedback(url: URL, page: number, status?: Status) {
  const start = (page - 1) * pageSize;
  if (localEditor(url)) {
    const entries = status ? localEntries.filter((entry) => entry.status === status) : localEntries;
    const items = entries.slice(start, start + pageSize).map(({ sender: _, ...entry }) => entry);
    return { items, hasNext: entries.length > start + pageSize };
  }
  const query = siteDatabase().from('mpam_feedback').select('id,created_at,category,message,author_name,status');
  if (status) query.eq('status', status);
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(start, start + pageSize);
  if (error) throw error;
  const entries = data as FeedbackEntry[];
  return { items: entries.slice(0, pageSize), hasNext: entries.length > pageSize };
}

export async function moderateFeedback(url: URL, id: string, status: Status, expected: Status) {
  if (localEditor(url)) {
    const entry = localEntries.find((item) => item.id === id && item.status === expected);
    if (!entry) return false;
    entry.status = status;
    return true;
  }
  const { data, error } = await siteDatabase().from('mpam_feedback')
    .update({ status, moderated_at: new Date().toISOString() }).eq('id',id).eq('status',expected).select('id').maybeSingle();
  if (error) throw error;
  return !!data;
}
