import { createClient } from '@supabase/supabase-js';
import type { APIContext } from 'astro';
import { adminEmailAllowed, json, openEditorSession, sameOrigin, sessionConfigured, sessionCookie } from './auth';
import { officialOrigin, setting } from './config';
import { databaseEnabled } from './content';

const attempt = 'mpam_email_verifier';
const callbackPath = '/api/auth/email/callback/';

export function emailAuthConfigured() {
  return databaseEnabled() && sessionConfigured();
}

function authClient(ctx: APIContext) {
  return createClient(setting('SUPABASE_URL'), setting('SUPABASE_SECRET_KEY'), {
    auth: {
      flowType: 'pkce',
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: true,
      storage: {
        getItem: (key) => key.endsWith('-code-verifier') ? ctx.cookies.get(attempt)?.value ?? null : null,
        setItem: (key, value) => {
          if (key.endsWith('-code-verifier')) ctx.cookies.set(attempt, value, { ...sessionCookie, maxAge: 900 });
        },
        removeItem: (key) => {
          if (key.endsWith('-code-verifier')) ctx.cookies.delete(attempt, sessionCookie);
        },
      },
    },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(10000) }) },
  });
}

function finish(ctx: APIContext, query = '') {
  const response = ctx.redirect('/admin/' + query, 303);
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export async function requestEmailLink(ctx: APIContext) {
  if (!sameOrigin(ctx)) return json({ error: 'Origen no permitido.' }, 403);
  if (!emailAuthConfigured() || Number(ctx.request.headers.get('content-length')) > 2000) return finish(ctx, '?error=correo');
  try {
    const body = await ctx.request.text();
    const email = new URLSearchParams(body).get('email')?.trim().toLowerCase();
    if (body.length > 2000 || !email || !adminEmailAllowed(email)) return finish(ctx, '?error=autorizacion');
    const { error } = await authClient(ctx).auth.signInWithOtp({ email, options: {
      emailRedirectTo: officialOrigin() + callbackPath,
    } });
    return finish(ctx, error ? '?error=correo' : '?correo=enviado');
  } catch {
    return finish(ctx, '?error=correo');
  }
}

export async function completeEmailLogin(ctx: APIContext) {
  const code = ctx.url.searchParams.get('code');
  if (!emailAuthConfigured() || ctx.url.origin !== officialOrigin() || !ctx.cookies.has(attempt) || !code || code.length > 1000) {
    return finish(ctx, '?error=enlace');
  }
  try {
    const { data, error } = await authClient(ctx).auth.exchangeCodeForSession(code);
    const email = data.user?.email?.toLowerCase();
    if (error || !data.user?.email_confirmed_at || !email || !adminEmailAllowed(email)) return finish(ctx, '?error=enlace');
    await openEditorSession(ctx, email, 'supabase:' + data.user.id);
    return finish(ctx);
  } catch {
    return finish(ctx, '?error=enlace');
  } finally {
    ctx.cookies.delete(attempt, sessionCookie);
  }
}
