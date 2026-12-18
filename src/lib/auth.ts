import { randomBytes, createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';
import type { APIContext } from 'astro';
import { localEditor, officialOrigin, setting } from './config';

const issuer = 'https://vercel.com';
const jwks = createRemoteJWKSet(new URL('/.well-known/jwks', issuer));
const session = 'mpam_admin';
const attempt = 'mpam_login';
export const sessionCookie = { path: '/', httpOnly: true, secure: true, sameSite: 'lax' } as const;
const callbackPath = '/api/auth/vercel/callback/';
const allowed = () => setting('ADMIN_EMAILS').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const key = () => new TextEncoder().encode(setting('ADMIN_SESSION_SECRET'));
const random = () => randomBytes(32).toString('base64url');

export function adminEmailAllowed(email: string) {
  return allowed().includes(email);
}
export function sessionConfigured() {
  return key().length >= 32 && allowed().length > 0;
}
export function authConfigured() {
  return sessionConfigured() && !!(setting('VERCEL_APP_CLIENT_ID') && setting('VERCEL_APP_CLIENT_SECRET'));
}
export async function openEditorSession(ctx: APIContext, email: string, subject: string) {
  const token = await new SignJWT({email}).setProtectedHeader({alg:'HS256'}).setIssuer('mpam').setAudience('mpam-admin')
    .setSubject(subject).setIssuedAt().setExpirationTime('8h').sign(key());
  ctx.cookies.set(session, token, {...sessionCookie,maxAge:28800});
}
export function denyCache(ctx: { response: { headers: Headers } }) {
  ctx.response.headers.set('Cache-Control', 'private, no-store');
  ctx.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {status, headers: {'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff'}});
}
export function sameOrigin(ctx: APIContext) {
  return ctx.request.headers.get('origin') === ctx.url.origin &&
    (localEditor(ctx.url) || ctx.url.origin === officialOrigin()) &&
    ctx.request.headers.get('sec-fetch-site') !== 'cross-site';
}
export async function editor(ctx: APIContext) {
  if (localEditor(ctx.url)) return 'Vista de edición local';
  if (!sessionConfigured() || ctx.url.origin !== officialOrigin()) return null;
  const token = ctx.cookies.get(session)?.value;
  if (!token) return null;
  try {
    const {payload} = await jwtVerify(token, key(), {algorithms:['HS256'], issuer:'mpam', audience:'mpam-admin', requiredClaims:['exp','sub']});
    return typeof payload.email === 'string' && allowed().includes(payload.email) ? payload.email : null;
  } catch { return null; }
}
export function login(ctx: APIContext) {
  if (!authConfigured() || ctx.url.origin !== officialOrigin()) return ctx.redirect('/admin/?error=configuracion');
  const verifier = random(), state = random(), nonce = random();
  ctx.cookies.set(attempt, JSON.stringify({verifier,state,nonce}), {...sessionCookie,maxAge:600});
  const next = new URL('/oauth/authorize', issuer);
  next.search = new URLSearchParams({
    client_id: setting('VERCEL_APP_CLIENT_ID'), redirect_uri: officialOrigin()+callbackPath, response_type:'code',
    scope:'openid email', state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method:'S256',
  }).toString();
  const response = ctx.redirect(next.href);
  response.headers.set('Cache-Control','no-store');
  return response;
}
export async function completeLogin(ctx: APIContext) {
  const raw = ctx.cookies.get(attempt)?.value;
  ctx.cookies.delete(attempt,sessionCookie);
  if (!raw || !authConfigured() || ctx.url.origin !== officialOrigin()) return ctx.redirect('/admin/?error=acceso');
  try {
    const {verifier, state, nonce} = JSON.parse(raw);
    const code = ctx.url.searchParams.get('code');
    const identityIssuer = ctx.url.searchParams.get('iss');
    if (!code || code.length > 4096 || !state || state !== ctx.url.searchParams.get('state') || (identityIssuer && identityIssuer !== issuer)) return ctx.redirect('/admin/?error=acceso');
    const request = await fetch('https://api.vercel.com/login/oauth/token', {method:'POST', body:new URLSearchParams({
      grant_type:'authorization_code', code, code_verifier:verifier, redirect_uri:officialOrigin()+callbackPath,
      client_id:setting('VERCEL_APP_CLIENT_ID'),client_secret:setting('VERCEL_APP_CLIENT_SECRET'),
    }), signal:AbortSignal.timeout(12000)});
    if (!request.ok) return ctx.redirect('/admin/?error=acceso');
    const {id_token} = await request.json();
    const {payload} = await jwtVerify(id_token,jwks,{issuer,audience:setting('VERCEL_APP_CLIENT_ID'),algorithms:['RS256'],requiredClaims:['exp','sub','nonce']});
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (!nonce || payload.nonce !== nonce || payload.email_verified === false || !allowed().includes(email)) return ctx.redirect('/admin/?error=autorizacion');
    await openEditorSession(ctx, email, payload.sub!);
    return ctx.redirect('/admin/');
  } catch { return ctx.redirect('/admin/?error=acceso'); }
}
export function logout(ctx: APIContext) {
  if (!sameOrigin(ctx)) return json({error:'Origen no permitido'},403);
  ctx.cookies.delete(session,sessionCookie);
  return ctx.redirect('/admin/',303);
}

