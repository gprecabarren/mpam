import { bookingZone } from '../lib/booking-options';

type Slot={id:string;starts_at:string;ends_at:string;enabled:boolean};
type Reservation={
  starts_at:string;client_name:string;client_email:string;offer:string;amount:number;status:string;hold_until:string;
  mpam_booking_payments:{payment_id:string;status:string;issue:string|null}[];
};
type Agenda={slots:Slot[];bookings:Reservation[];paymentReady:boolean;duration:number;hasNext:boolean;error?:string};
const panel=document.querySelector<HTMLElement>('[data-booking-admin]');
const labels:Record<string,string>={held:'Pendiente de pago',paid:'Confirmada',released:'Pago no iniciado',review:'Requiere revisión',cancelled:'Pago revertido'};
const date=new Intl.DateTimeFormat('es-CL',{timeZone:bookingZone,dateStyle:'medium',timeStyle:'short'});
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:bookingZone,year:'numeric',month:'2-digit',day:'2-digit'});
const time=new Intl.DateTimeFormat('en-GB',{timeZone:bookingZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const clp=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'});
if(panel){
  const form=panel.querySelector<HTMLFormElement>('[data-booking-slot]')!;
  const status=panel.querySelector<HTMLElement>('[data-booking-admin-status]')!;
  const payments=panel.querySelector<HTMLElement>('[data-booking-payment-status]')!;
  const slotList=panel.querySelector<HTMLUListElement>('[data-booking-slots]')!;
  const reservations=panel.querySelector<HTMLUListElement>('[data-booking-reservations]')!;
  const prev=panel.querySelector<HTMLButtonElement>('[data-booking-prev]')!;
  const next=panel.querySelector<HTMLButtonElement>('[data-booking-next]')!;
  const submit=form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const cancel=form.querySelector<HTMLButtonElement>('[data-slot-cancel]')!;
  const title=form.querySelector<HTMLElement>('[data-slot-title]')!;
  const control=(name:string)=>form.elements.namedItem(name) as HTMLInputElement;
  let page=1;
  let defaultDuration=45;
  let loading=false;

  function editSlot(slot?:Slot){
    control('id').value=slot?.id || '';
    control('day').value=slot ? day.format(new Date(slot.starts_at)) : '';
    control('time').value=slot ? time.format(new Date(slot.starts_at)) : '';
    control('duration').value=String(slot ? (Date.parse(slot.ends_at)-Date.parse(slot.starts_at))/60000 : defaultDuration);
    control('enabled').checked=slot?.enabled ?? true;
    title.textContent=slot ? 'Editar horario' : 'Agregar hora disponible';
    cancel.hidden=!slot;
    if(slot)control('day').focus();
  }
  function item(heading:string,detail:string){
    const li=document.createElement('li');
    const strong=document.createElement('strong');
    strong.textContent=heading;
    const p=document.createElement('p');
    p.textContent=detail;
    li.append(strong,p);
    return li;
  }
  async function load(target=1){
    if(loading)return;
    loading=true;
    status.textContent='Cargando agenda…';
    prev.disabled=next.disabled=submit.disabled=true;
    try{
      const response=await fetch('/api/admin/booking/?page='+target);
      const data=await response.json() as Agenda;
      if(!response.ok)throw Error(data.error);
      page=target;
      defaultDuration=data.duration;
      if(!control('duration').value)control('duration').value=String(defaultDuration);
      payments.textContent=data.paymentReady?'Mercado Pago configurado.':'Mercado Pago pendiente de conexión.';
      slotList.replaceChildren(...data.slots.map(slot=>{
        const li=item(date.format(new Date(slot.starts_at)),slot.enabled?'Habilitado':'Oculto');
        const edit=document.createElement('button');
        edit.type='button';
        edit.textContent='Editar horario';
        edit.addEventListener('click',()=>editSlot(slot));
        li.append(edit);
        return li;
      }));
      if(!data.slots.length)slotList.append(item('Sin horarios próximos','Agrega un día y una hora para iniciar.'));
      reservations.replaceChildren(...data.bookings.map(row=>{
        const readable=row.status==='held' && Date.parse(row.hold_until)<=Date.now() ? 'Plazo vencido' : (labels[row.status] || row.status);
        const li=item(row.client_name+' · '+readable,date.format(new Date(row.starts_at))+' · '+clp.format(row.amount)+' · '+row.offer);
        const email=document.createElement('a');
        email.href='mailto:'+row.client_email;
        email.textContent=row.client_email;
        li.append(email);
        for(const payment of row.mpam_booking_payments){
          const p=document.createElement('p');
          p.textContent='Pago '+payment.payment_id+' · '+payment.status+(payment.issue?' · '+payment.issue:'');
          li.append(p);
        }
        return li;
      }));
      if(!data.bookings.length)reservations.append(item('Sin reservas','Aquí se registrarán las solicitudes y sus pagos.'));
      prev.hidden=page===1;
      next.hidden=!data.hasNext;
      status.textContent='Agenda actualizada.';
    }catch(error){
      status.textContent=error instanceof Error ? error.message : 'No se pudo cargar la agenda.';
    }finally{
      loading=false;
      prev.disabled=next.disabled=submit.disabled=false;
    }
  }
  prev.addEventListener('click',()=>void load(page-1));
  next.addEventListener('click',()=>void load(page+1));
  form.addEventListener('reset',event=>{event.preventDefault();editSlot();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(loading)return;
    loading=true;submit.disabled=true;
    status.textContent='Guardando horario…';
    try{
      const response=await fetch('/api/admin/booking/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        id:control('id').value || null,day:control('day').value,time:control('time').value,duration:Number(control('duration').value),enabled:control('enabled').checked,
      })});
      if(!response.ok)throw Error((await response.json()).error);
      editSlot();
      loading=false;
      await load(page);
    }catch(error){
      status.textContent=error instanceof Error ? error.message : 'No se pudo guardar el horario.';
    }finally{loading=false;submit.disabled=false;}
  });
  panel.addEventListener('booking:open',()=>void load());
  if(!panel.hidden)void load();
}
