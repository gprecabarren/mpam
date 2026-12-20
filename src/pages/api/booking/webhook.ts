import type { APIRoute } from 'astro';
import { json } from '../../../lib/auth';
import { paymentsConfigured, reconcilePayment, validPaymentNotice } from '../../../lib/booking';

export const POST: APIRoute = async ({request,url}) => {
  if (!paymentsConfigured()) return json({},503);
  const dataId = url.searchParams.get('data.id') || '';
  if (!/^\d{1,25}$/.test(dataId) || !validPaymentNotice(request,dataId)) return json({},401);
  if (url.searchParams.get('type') && url.searchParams.get('type') !== 'payment') return json({received:true});
  try {
    await reconcilePayment(dataId);
    return json({received:true});
  } catch {
    return json({},503);
  }
};
