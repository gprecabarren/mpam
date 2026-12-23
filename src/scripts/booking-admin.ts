import { bookingZone } from '../lib/booking-options';
import { addDays, calendarDayLabel, calendarMonth, chileDay } from '../lib/booking-calendar';

type Slot={id:string;starts_at:string;ends_at:string;enabled:boolean;is_demo:boolean};
type Agenda={slots:Slot[];paymentReady:boolean;transferReady:boolean;mercadoPagoEnabled:boolean;demo:boolean;
  transferEnabled:boolean;published:boolean;priced:boolean;duration:number;error?:string};
const panel=document.querySelector<HTMLElement>('[data-booking-admin]');
const time=new Intl.DateTimeFormat('en-GB',{timeZone:bookingZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
if(panel){
  const form=panel.querySelector<HTMLFormElement>('[data-booking-slot]')!;
  const status=panel.querySelector<HTMLElement>('[data-booking-admin-status]')!;
  const payments=panel.querySelector<HTMLElement>('[data-booking-payment-status]')!;
  const slotList=panel.querySelector<HTMLUListElement>('[data-booking-slots]')!;
  const submit=form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const cancel=form.querySelector<HTMLButtonElement>('[data-slot-cancel]')!;
  const title=form.querySelector<HTMLElement>('[data-slot-title]')!;
  const repeat=form.querySelector<HTMLElement>('[data-slot-repeat]')!;
  const addSlot=panel.querySelector<HTMLButtonElement>('[data-add-slot]')!;
  const grid=panel.querySelector<HTMLElement>('[data-calendar-days]')!;
  const monthLabel=panel.querySelector<HTMLElement>('[data-calendar-month]')!;
  const selectedLabel=panel.querySelector<HTMLElement>('[data-calendar-selection]')!;
  const prevMonth=panel.querySelector<HTMLButtonElement>('[data-calendar-prev]')!;
  const nextMonth=panel.querySelector<HTMLButtonElement>('[data-calendar-next]')!;
  const mode=panel.querySelector<HTMLSelectElement>('[data-calendar-mode]')!;
  const copyForm=panel.querySelector<HTMLFormElement>('[data-calendar-copy]')!;
  const copyDate=copyForm.querySelector<HTMLInputElement>('input[name="target"]')!;
  const copyButton=copyForm.querySelector<HTMLButtonElement>('button')!;
  const control=(name:string)=>form.elements.namedItem(name) as HTMLInputElement;
  const today=chileDay();
  const lastDay=addDays(today,120);
  let selectedDay=today;
  let month=today.slice(0,7);
  let slots:Slot[]=[];
  let modeInitialized=false;
  let defaultDuration=45;
  let loading=false;
  copyDate.min=control('day').min=today;
  copyDate.max=control('day').max=lastDay;

  function editSlot(slot?:Slot){
    control('id').value=slot?.id || '';
    control('day').value=slot ? chileDay(new Date(slot.starts_at)) : selectedDay;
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

  function renderCalendar() {
    const calendar=calendarMonth(month);
    const byDay=new Map<string,Slot[]>();
    for(const slot of slots) {
      if(slot.is_demo !== (mode.value==='demo'))continue;
      const key=chileDay(new Date(slot.starts_at));
      const list=byDay.get(key) ?? [];
      list.push(slot);
      byDay.set(key,list);
    }
    monthLabel.textContent=calendar.label;
    prevMonth.disabled=calendar.previous<today.slice(0,7);
    nextMonth.disabled=calendar.next>lastDay.slice(0,7);
    grid.replaceChildren(...calendar.cells.map(key=>{
      if(!key || key<today || key>lastDay) {
        const empty=document.createElement('span');
        empty.className='calendar-day';
        empty.textContent=key ? String(Number(key.slice(-2))) : '';
        return empty;
      }
      const dayButton=document.createElement('button');
      const count=byDay.get(key)?.length ?? 0;
      dayButton.className='calendar-day';
      dayButton.type='button';
      dayButton.dataset.day=key;
      dayButton.textContent=String(Number(key.slice(-2)));
      dayButton.setAttribute('aria-pressed',String(key===selectedDay));
      dayButton.setAttribute('aria-label',calendarDayLabel(key)+(count?`, ${count} ${count===1?'horario':'horarios'}`:', sin horarios'));
      if(count) {
        const small=document.createElement('small');
        small.textContent=String(count);
        dayButton.append(small);
        dayButton.dataset.available='';
      }
      dayButton.addEventListener('click',()=>{
        selectedDay=key;
        editSlot();
        renderCalendar();
        grid.querySelector<HTMLElement>(`[data-day="${key}"]`)?.focus();
      });
      return dayButton;
    }));
    const selectedSlots=byDay.get(selectedDay) ?? [];
    selectedLabel.textContent=calendarDayLabel(selectedDay);
    copyForm.hidden=!selectedSlots.length;
    slotList.replaceChildren(...selectedSlots.map(slot=>{
      const li=item(time.format(new Date(slot.starts_at))+'–'+time.format(new Date(slot.ends_at)),slot.enabled?'Visible':'Oculto');
      const edit=document.createElement('button');
      edit.type='button';
      edit.textContent='Editar horario';
      edit.addEventListener('click',()=>editSlot(slot));
      li.append(edit);
      return li;
    }));
    if(!selectedSlots.length)slotList.append(item('Sin horarios','Agrega una hora disponible para este día.'));
  }

  function shiftMonth(direction:'previous'|'next') {
    month=calendarMonth(month)[direction];
    selectedDay=month===today.slice(0,7) ? today : month+'-01';
    editSlot();
    renderCalendar();
  }

  async function load(notice='Agenda actualizada.'){
    if(loading)return;
    loading=true;
    status.textContent='Cargando agenda…';
    submit.disabled=copyButton.disabled=true;
    try{
      const response=await fetch('/api/admin/booking/');
      const data=await response.json() as Agenda;
      if(!response.ok)throw Error(data.error);
      defaultDuration=data.duration;
      slots=data.slots;
      if(!modeInitialized){
        mode.value=data.demo?'demo':'real';
        modeInitialized=true;
      }
      if(!control('id').value) editSlot();
      const mercadoPago=data.paymentReady ? (data.mercadoPagoEnabled?'Mercado Pago conectado.':'Mercado Pago desactivado.'):'Mercado Pago pendiente de conexión.';
      const transfer=data.transferEnabled ? (data.transferReady?'Transferencia configurada.':'Completa los datos bancarios para habilitar la transferencia.'):'Transferencia desactivada.';
      payments.textContent=[data.published?(data.demo?'Agenda pública en modo demostración.':'Agenda pública activa.'):'Agenda pública desactivada.',mercadoPago,transfer,data.priced?'':'Falta indicar el precio de la consulta.'].filter(Boolean).join(' ');
      renderCalendar();
      status.textContent=notice;
    }catch(error){
      status.textContent=error instanceof Error ? error.message : 'No se pudo cargar la agenda.';
    }finally{
      loading=false;
      submit.disabled=copyButton.disabled=false;
    }
  }
  prevMonth.addEventListener('click',()=>shiftMonth('previous'));
  nextMonth.addEventListener('click',()=>shiftMonth('next'));
  mode.addEventListener('change',()=>{editSlot();renderCalendar();});
  addSlot.addEventListener('click',()=>{editSlot();control('time').focus();});
  copyForm.addEventListener('submit',async event=>{
    event.preventDefault();
    if(loading)return;
    loading=true;copyButton.disabled=true;
    status.textContent='Copiando horarios…';
    const target=copyDate.value;
    try {
      const response=await fetch('/api/admin/booking/',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({source:selectedDay,target,demo:mode.value==='demo'})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error);
      selectedDay=target;
      month=target.slice(0,7);
      copyDate.value='';
      editSlot();
      loading=false;
      await load(`${data.count} ${data.count===1?'horario copiado':'horarios copiados'}.`);
    } catch(error) {
      status.textContent=error instanceof Error?error.message:'No se pudieron copiar los horarios.';
    } finally {loading=false;copyButton.disabled=false;}
  });
  form.addEventListener('reset',event=>{event.preventDefault();editSlot();});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(loading)return;
    loading=true;submit.disabled=true;
    status.textContent='Guardando horario…';
    try{
      const response=await fetch('/api/admin/booking/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
        id:control('id').value || null,day:control('day').value,time:control('time').value,duration:Number(control('duration').value),
        weeks:Number(control('weeks').value),enabled:control('enabled').checked,demo:mode.value==='demo',
      })});
      if(!response.ok)throw Error((await response.json()).error);
      selectedDay=control('day').value;
      month=selectedDay.slice(0,7);
      editSlot();
      loading=false;
      await load('Horario guardado.');
    }catch(error){
      status.textContent=error instanceof Error ? error.message : 'No se pudo guardar el horario.';
    }finally{loading=false;submit.disabled=false;}
  });
  panel.addEventListener('booking:open',()=>void load());
  if(!panel.hidden)void load();
}
