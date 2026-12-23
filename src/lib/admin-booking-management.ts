import { siteDatabase } from './content';
import { receiptBucket } from './booking-receipt';

export async function removeDeletedReceipts(db: ReturnType<typeof siteDatabase>, bookingId?: string) {
  const table=db.from('mpam_receipt_deletions');
  const query=table.select('booking_id,path');
  const {data,error}=await (bookingId ? query.eq('booking_id',bookingId) : query.order('created_at').limit(25));
  if (error) throw error;
  if (!data.length) return;
  const removed=await db.storage.from(receiptBucket).remove(data.map(row=>row.path));
  if (removed.error) throw removed.error;
  const acknowledged=await table.delete().in('booking_id',data.map(row=>row.booking_id));
  if (acknowledged.error) throw acknowledged.error;
}
