import { bookingZone } from '../lib/booking-options';

type Slot={id:string;starts_at:string;ends_at:string;enabled:boolean};
type Reservation={
  id:string;starts_at:string;client_name:string;client_email:string;offer:string;amount:number;status:string;hold_until:string;
  payment_method:'mercadopago'|'transfer';transfer_reference:string|null;transfer_notified_at:string|null;transfer_reviewed_at:string|null;
  mpam_booking_payments:{payment_id:string;status:string;issue:string|null}[];
};
type Agenda={slots:Slot[];bookings:Reservation[];paymentReady:boolean;transferReady:boolean;mercadoPagoEnabled:boolean;
  transferEnabled:boolean;published:boolean;priced:boolean;duration:number;hasNext:boolean;error?:string};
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
  const filter=panel.querySelector<HTMLSelectElement>('[data-booking-filter]')!;
  const slotList=panel.querySelector<HTMLUListElement>('[data-booking-slots]')!;
  const reservations=panel.querySelector<HTMLUListElement>('[data-booking-reservations]')!;
  const prev=panel.querySelector<HTMLButtonElement>('[data-booking-prev]')!;
  const next=panel.querySelector<HTMLButtonElement>('[data-booking-next]')!;
  const submit=form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const cancel=form.querySelector<HTMLButtonElement>('[data-slot-cancel]')!;
  const title=form.querySelector<HTMLElement>('[data-slot-title]')!;
  const repeat=form.querySelector<HTMLElement>('[data-slot-repeat]')!;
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
    control('weeks').value='1';
    repeat.hidden=!!slot;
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

  function transferControls(row:Reservation) {
    const group=document.createElement('div');
    group.className='transfer-review';
    const verification=document.createElement('label');
    const checkbox=document.createElement('input');
    checkbox.type='checkbox';
    verification.append(checkbox,' Verifiqué el abono y el monto en el banco');
    const approve=document.createElement('button');
    approve.type='button';
    approve.className='primary';
    approve.textContent='Confirmar hora';
    approve.disabled=true;
    const reject=document.createElement('button');
    reject.type='button';
    reject.textContent='Rechazar aviso y liberar hora';
    const expired=Date.parse(row.hold_until)<=Date.now();
    checkbox.addEventListener('change',()=>{approve.disabled=!checkbox.checked;});
    const review=async (action:'approve'|'reject')=>{
      if(loading)return;
      loading=true;
      approve.disabled=reject.disabled=checkbox.disabled=true;
      status.textContent='Guardando revisión…';
      try {
        const response=await fetch('/api/admin/booking/',{method:'PATCH',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:row.id,action,verified:checkbox.checked})});
        if(!response.ok)throw Error((await response.json()).error);
        loading=false;
        await load(1,action==='approve'?'Hora confirmada.':'Aviso rechazado y horario liberado.');
      } catch(error) {
        status.textContent=error instanceof Error?error.message:'No se pudo guardar la revisión.';
      } finally {
        loading=false;
        approve.disabled=!checkbox.checked;
        reject.disabled=checkbox.disabled=false;
      }
    };
    approve.addEventListener('click',()=>void review('approve'));
    reject.addEventListener('click',()=>void review('reject'));
    if(!expired)group.append(verification,approve);
    group.append(reject);
    return group;
  }

  async function load(target=1,notice='Agenda actualizada.'){
    if(loading)return;
    loading=true;
    status.textContent='Cargando agenda…';
    prev.disabled=next.disabled=submit.disabled=filter.disabled=true;
    try{
      const response=await fetch('/api/admin/booking/?page='+target+'&filter='+filter.value);
      const data=await response.json() as Agenda;
      if(!response.ok)throw Error(data.error);
      page=target;
      defaultDuration=data.duration;
      if(!control('duration').value)control('duration').value=String(defaultDuration);
      const mercadoPago=data.paymentReady ? (data.mercadoPagoEnabled?'Mercado Pago conectado.':'Mercado Pago desactivado.'):'Mercado Pago pendiente de conexión.';
      const transfer=data.transferEnabled ? (data.transferReady?'Transferencia configurada.':'Completa los datos bancarios para habilitar la transferencia.'):'Transferencia desactivada.';
      payments.textContent=[data.published?'Agenda pública activa.':'Agenda pública desactivada.',mercadoPago,transfer,data.priced?'':'Falta indicar el precio de la consulta.'].filter(Boolean).join(' ');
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
        const transfer=row.payment_method==='transfer';
        const active=row.status==='held' && Date.parse(row.hold_until)>Date.now();
        const readable=row.status==='held' ? (active ? (transfer && row.transfer_notified_at?'Transferencia por verificar':labels.held) : 'Plazo vencido') :
          (transfer && row.status==='released'?'Aviso rechazado':(labels[row.status] || row.status));
        const li=item(row.client_name+' · '+readable,[date.format(new Date(row.starts_at)),clp.format(row.amount),row.offer,transfer?'Transferencia bancaria':'Mercado Pago'].join(' · '));
        const email=document.createElement('a');
        email.href='mailto:'+row.client_email;
        email.textContent=row.client_email;
        li.append(email);
        if(transfer && row.transfer_notified_at){
          const details=document.createElement('p');
          details.textContent='Operación '+row.transfer_reference+' · Aviso '+date.format(new Date(row.transfer_notified_at));
          li.append(details);
          if(!row.transfer_reviewed_at && row.status==='held') li.append(transferControls(row));
        }
        for(const payment of row.mpam_booking_payments){
          const p=document.createElement('p');
          p.textContent='Pago '+payment.payment_id+' · '+payment.status+(payment.issue?' · '+payment.issue:'');
          li.append(p);
        }
        return li;
      }));
      if(!data.bookings.length)reservations.append(item(filter.value==='transfers'?'Sin transferencias por revisar':'Sin reservas','Aquí se registrarán las solicitudes y sus pagos.'));
      prev.hidden=page===1;
      next.hidden=!data.hasNext;
      status.textContent=notice;
    }catch(error){
      status.textContent=error instanceof Error ? error.message : 'No se pudo cargar la agenda.';
    }finally{
      loading=false;
      prev.disabled=next.disabled=submit.disabled=filter.disabled=false;
    }
  }
  prev.addEventListener('click',()=>void load(page-1));
  next.addEventListener('click',()=>void load(page+1));
  filter.addEventListener('change',()=>void load());
  form.addEventListener('reset',event=>{event.preventDefault();editSlot();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(loading)return;
    loading=true;submit.disabled=true;
    status.textContent='Guardando horario…';
    try{
      const response=await fetch('/api/admin/booking/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        id:control('id').value || null,day:control('day').value,time:control('time').value,duration:Number(control('duration').value),
        weeks:Number(control('weeks').value),enabled:control('enabled').checked,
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
