import type { APIRoute } from 'astro';
import { editor, logout, sameOrigin } from '../../../lib/auth';
import { currentPushDevice, removePushDevice } from '../../../lib/admin-push';

export const POST: APIRoute = async ctx => {
  if (sameOrigin(ctx) && currentPushDevice(ctx.cookies)) {
    const owner = await editor(ctx);
    if (owner) await removePushDevice(ctx.cookies,owner).catch(()=>console.error('MPAM: no se pudo retirar el dispositivo al cerrar sesión.'));
  }
  return logout(ctx);
};

