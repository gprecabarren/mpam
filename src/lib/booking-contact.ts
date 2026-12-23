export const bookingEmailError='Revisa el correo electrónico.';
export const bookingPhoneError='Ingresa un teléfono chileno de 9 dígitos, por ejemplo +56 9 1234 5678 o +56 41 212 3456.';
export const blockedBookingCode='MP001';

export type BookingBlock = { channel: 'email' | 'phone'; value: string };

export function blockContact(channel: BookingBlock['channel'], value: string) {
  const trimmed=value.trim();
  if (channel==='phone') return normalizeChileanPhone(trimmed);
  return validBookingEmail(trimmed) ? trimmed.toLowerCase() : null;
}

export function validBookingEmail(value:string) {
  return value.length<=160 && /^(?!\.)(?!.*\.\.)[\w.'+\-]*[\w'+\-]@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(value.trim());
}

export function normalizeChileanPhone(value:string) {
  if(value.length>24 || !/^[+\d\s().-]+$/.test(value)) return null;
  const compact=value.replace(/[\s().-]/g,'');
  const match=/^(?:(?:\+?56))?([2-9]\d{8})$/.exec(compact);
  return match ? '+56'+match[1] : null;
}

export function displayChileanPhone(value:string) {
  const digits=value.slice(3);
  const first=digits[0]==='2' || digits[0]==='9' ? 1 : 2;
  return ['+56',digits.slice(0,first),digits.slice(first,-4),digits.slice(-4)].join(' ');
}
