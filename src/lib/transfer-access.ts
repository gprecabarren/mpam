import type { AstroCookies } from 'astro';
import { SignJWT, jwtVerify } from 'jose';
import { setting } from './config';

const issuer = 'mpam';
const audience = 'mpam-bank-transfer';
const key = () => new TextEncoder().encode(setting('ADMIN_SESSION_SECRET'));
const cookieName = (reference:string) => '__Host-mpam-transfer-' + reference;

export const transferAccessConfigured = () => key().length >= 32;

export async function grantTransferAccess(cookies:AstroCookies, reference:string, deadline:string) {
  const expires = new Date(deadline);
  const token = await new SignJWT({})
    .setProtectedHeader({alg:'HS256'})
    .setIssuer(issuer).setAudience(audience).setSubject(reference)
    .setExpirationTime(Math.floor(expires.getTime()/1000)).sign(key());
  cookies.set(cookieName(reference),token,{path:'/',httpOnly:true,secure:true,sameSite:'lax',expires});
}

export async function hasTransferAccess(cookies:AstroCookies, reference:string) {
  const token = cookies.get(cookieName(reference))?.value;
  if (!token || !transferAccessConfigured()) return false;
  try {
    await jwtVerify(token,key(),{algorithms:['HS256'],issuer,audience,subject:reference,requiredClaims:['exp']});
    return true;
  } catch { return false; }
}
