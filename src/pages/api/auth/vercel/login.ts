import type { APIRoute } from 'astro';
import { login } from '../../../../lib/auth';
export const GET: APIRoute = login;

