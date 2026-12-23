import { adminDate, adminPesos, contactReservation, reservationCode, reservationPath, reservationStatus, type Reservation } from '../lib/admin-booking-view';

const list = document.querySelector<HTMLElement>('[data-reservation-list]');
if (list) {
  const status = list.querySelector<HTMLElement>('[data-reservation-status]')!;
  const cards = list.querySelector<HTMLOListElement>('[data-reservation-cards]')!;
  const template = list.querySelector<HTMLTemplateElement>('[data-reservation-template]')!;
  const filter = list.querySelector<HTMLSelectElement>('[data-reservation-filter]')!;
  const prev = list.querySelector<HTMLButtonElement>('[data-reservation-prev]')!;
  const next = list.querySelector<HTMLButtonElement>('[data-reservation-next]')!;
  const refresh = list.querySelector<HTMLButtonElement>('[data-reservation-refresh]')!;
  let page = 1;
  let loading = false;

  function row(reservation: Reservation) {
    const card = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
    const values = {
      code: (reservation.mpam_slots?.is_demo ? 'Demostración · ' : '')+'Reserva '+reservationCode(reservation.id),
      name: reservation.client_name,
      offer: reservation.offer,
      date: adminDate.format(new Date(reservation.starts_at)),
      price: adminPesos.format(reservation.amount)+' CLP',
      method: reservation.payment_method==='transfer'?'Transferencia bancaria':'Mercado Pago',
    };
    Object.entries(values).forEach(([field,value])=>{card.querySelector('[data-row-'+field+']')!.textContent=value;});
    const state=card.querySelector<HTMLElement>('[data-row-state]')!;
    const current=reservationStatus(reservation);
    state.textContent=current.text;
    state.dataset.tone=current.tone;
    const details=card.querySelector<HTMLAnchorElement>('[data-row-link]')!;
    details.href=reservationPath(reservation.id);
    details.setAttribute('aria-label','Ver reserva de '+reservation.client_name);
    card.querySelector<HTMLElement>('[data-row-proof]')!.hidden=!reservation.receipt_uploaded_at;
    const links=contactReservation(reservation);
    for (const link of card.querySelectorAll<HTMLAnchorElement>('[data-contact-channel]')) {
      const href=links[link.dataset.contactChannel as keyof typeof links];
      link.hidden=!href;
      if (href) {
        link.href=href;
        link.setAttribute('aria-label',link.dataset.contactAction+reservation.client_name);
      }
    }
    return card;
  }

  async function load(destination=page) {
    if (loading) return;
    loading=true;
    prev.disabled=next.disabled=refresh.disabled=filter.disabled=true;
    status.dataset.error='false';
    status.textContent='Cargando reservas…';
    try {
      const query=new URLSearchParams({view:'reservations',page:String(destination),filter:filter.value});
      const response=await fetch('/api/admin/booking/?'+query);
      const data=await response.json() as {bookings:Reservation[];hasNext:boolean;error?:string};
      if (!response.ok) throw new Error(data.error);
      page=destination;
      cards.replaceChildren(...data.bookings.map(row));
      cards.hidden=!data.bookings.length;
      prev.hidden=page===1;
      next.hidden=!data.hasNext;
      status.textContent=data.bookings.length ? 'Página '+page+' · '+data.bookings.length+(data.bookings.length===1?' reserva':' reservas') :
        filter.value==='transfers' ? 'No hay transferencias pendientes de revisión.' :
        filter.value==='paid' ? 'Aún no hay horas confirmadas.' : 'Aún no hay reservas en esta agenda.';
    } catch (error) {
      status.dataset.error='true';
      status.textContent=error instanceof Error && error.message ? error.message : 'No se pudo cargar la lista.';
    } finally {
      loading=false;
      prev.disabled=next.disabled=refresh.disabled=filter.disabled=false;
    }
  }
  filter.addEventListener('change',()=>void load(1));
  prev.addEventListener('click',()=>void load(page-1));
  next.addEventListener('click',()=>void load(page+1));
  refresh.addEventListener('click',()=>void load());
  list.addEventListener('bookings:open',()=>void load());
  if (!list.hidden) void load();
}
