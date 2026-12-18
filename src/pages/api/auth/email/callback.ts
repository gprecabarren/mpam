import type { APIRoute } from 'astro';
import { completeEmailLogin } from '../../../../lib/email-auth';

export const GET: APIRoute = completeEmailLogin;
