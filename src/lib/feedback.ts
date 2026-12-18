import { createHmac, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { localEditor, setting } from './config';
import { siteDatabase } from './content';

export const feedbackInput = z.object({
  category: z.enum(['opinion', 'suggestion']),
  message: z.string().trim().min(10).max(1200),
});
type FeedbackInput = z.infer<typeof feedbackInput>;
type FeedbackEntry = FeedbackInput & { id: string; created_at: string };
const localEntries: (FeedbackEntry & { sender: string })[] = [];
const pageSize = 20;

export async function addFeedback(url: URL, input: FeedbackInput, address: string) {
  if (localEditor(url)) {
    const hourAgo = Date.now() - 3600_000;
    if (localEntries.filter((entry) => entry.sender === address && Date.parse(entry.created_at) >= hourAgo).length >= 4) return false;
    localEntries.unshift({ ...input, sender: address, id: randomUUID(), created_at: new Date().toISOString() });
    return true;
  }
  const secret = setting('ADMIN_SESSION_SECRET');
  if (!secret) throw new Error('Missing feedback configuration');
  const interval = Math.floor(Date.now() / 3600_000);
  const bucket = createHmac('sha256', secret).update(`feedback:${interval}:${address}`).digest('hex');
  const { data, error } = await siteDatabase().rpc('submit_mpam_feedback', {
    feedback_category: input.category,
    feedback_message: input.message,
    feedback_sender_bucket: bucket,
  });
  if (error) throw error;
  return data === true;
}

export async function listFeedback(url: URL, page: number) {
  const start = (page - 1) * pageSize;
  if (localEditor(url)) {
    const items = localEntries.slice(start, start + pageSize).map(({ id, created_at, category, message }) => (
      { id, created_at, category, message }
    ));
    return { items, hasNext: localEntries.length > start + pageSize };
  }
  const { data, error } = await siteDatabase().from('mpam_feedback')
    .select('id,created_at,category,message')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(start, start + pageSize);
  if (error) throw error;
  const entries = data as FeedbackEntry[];
  return { items: entries.slice(0, pageSize), hasNext: entries.length > pageSize };
}
