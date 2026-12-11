import type { APIRoute } from 'astro';
import { completeLogin } from '../../../../lib/auth';
export const GET: APIRoute = completeLogin;

