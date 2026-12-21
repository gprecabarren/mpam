import { bookingZone } from './booking-options';

export const calendarWeekdays = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const dayKey = new Intl.DateTimeFormat('sv-SE',{timeZone:bookingZone,year:'numeric',month:'2-digit',day:'2-digit'});
const labelMonth = new Intl.DateTimeFormat('es-CL',{timeZone:'UTC',month:'long',year:'numeric'});
const labelDay = new Intl.DateTimeFormat('es-CL',{timeZone:'UTC',dateStyle:'full'});
export const chileDay = (instant = new Date()) => dayKey.format(instant);
const asDate = (key:string) => new Date(key+'T12:00:00Z');
export const calendarDayLabel = (key:string) => labelDay.format(asDate(key));
export function addDays(key:string, count:number) {
  const date=asDate(key);
  date.setUTCDate(date.getUTCDate()+count);
  return date.toISOString().slice(0,10);
}
export function calendarMonth(month:string) {
  const first=asDate(month+'-01');
  const offset=(first.getUTCDay()+6)%7;
  const months=Array.from({length:3},(_,i)=>{
    const date=new Date(first);
    date.setUTCMonth(date.getUTCMonth()+i-1);
    return date.toISOString().slice(0,7);
  });
  const total=Number(addDays(months[2]+'-01',-1).slice(-2));
  const cells=Array.from({length:Math.ceil((offset+total)/7)*7},(_,i)=>{
    const day=i-offset+1;
    return day>=1 && day<=total ? month+'-'+String(day).padStart(2,'0') : '';
  });
  const label=labelMonth.format(first);
  return {label:label.charAt(0).toUpperCase()+label.slice(1),previous:months[0],next:months[2],cells};
}
