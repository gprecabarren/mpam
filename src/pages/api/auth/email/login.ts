import type { APIRoute } from 'astro';
import { requestEmailLink } from '../../../../lib/email-auth';

export const POST: APIRoute = requestEmailLink;
