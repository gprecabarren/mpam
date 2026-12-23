import { displayChileanPhone, type BookingBlock } from '../lib/booking-contact';
import { reservationSection } from '../lib/admin-booking-view';

const endpoint='/api/admin/booking-management/';

async function requestChange(payload: {action:'delete';id:string} | (BookingBlock & {action:'block'|'unblock'})) {
  const response=await fetch(endpoint,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
  });
  const result=await response.json() as {error?:string;receiptPending?:boolean};
  if (!response.ok) throw new Error(result.error || 'No se pudo guardar el cambio.');
  return result;
}

function report(node:HTMLElement,message:string,error=false) {
  node.textContent=message;
  node.dataset.error=String(error);
}

const management=document.querySelector<HTMLElement>('[data-booking-management]');
if (management) {
  const status=management.querySelector<HTMLElement>('[data-management-status]')!;
  for (const button of management.querySelectorAll<HTMLButtonElement>('[data-block-channel]')) {
    button.addEventListener('click',async()=>{
      const wasBlocked=button.dataset.blocked==='true';
      const label=button.dataset.blockLabel!;
      button.disabled=true;
      report(status,'Guardando…');
      try {
        await requestChange({action:wasBlocked?'unblock':'block',channel:button.dataset.blockChannel as BookingBlock['channel'],value:button.dataset.blockValue!});
        button.dataset.blocked=String(!wasBlocked);
        button.textContent=(wasBlocked?'Bloquear ':'Desbloquear ')+label;
        report(status,wasBlocked?'Contacto habilitado para nuevas reservas.':'Contacto bloqueado para nuevas reservas.');
      } catch(error) {
        report(status,error instanceof Error?error.message:'No se pudo guardar el bloqueo.',true);
      } finally {button.disabled=false;}
    });
  }

  const dialog=management.querySelector<HTMLDialogElement>('[data-delete-dialog]')!;
  const dialogStatus=dialog.querySelector<HTMLElement>('[data-delete-status]')!;
  const form=dialog.querySelector<HTMLFormElement>('form')!;
  const confirmButton=form.querySelector<HTMLButtonElement>('[value="delete"]')!;
  management.querySelector('[data-open-delete]')!.addEventListener('click',()=>dialog.showModal());
  form.addEventListener('submit',async event=>{
    if (event.submitter!==confirmButton) return;
    event.preventDefault();
    confirmButton.disabled=true;
    report(dialogStatus,'Eliminando la reserva…');
    try {
      const result=await requestChange({action:'delete',id:management.dataset.bookingManagement!});
      const destination=new URL(reservationSection,location.origin);
      destination.searchParams.set('reserva','eliminada');
      if (result.receiptPending) destination.searchParams.set('archivo','pendiente');
      location.replace(destination);
    } catch(error) {
      report(dialogStatus,error instanceof Error?error.message:'No se pudo eliminar la reserva.',true);
      confirmButton.disabled=false;
    }
  });
}

const blocks=document.querySelector<HTMLDetailsElement>('[data-booking-blocks]');
if (blocks) {
  const status=blocks.querySelector<HTMLElement>('[data-management-status]')!;
  const list=blocks.querySelector<HTMLUListElement>('[data-blocked-contacts]')!;
  const more=blocks.querySelector<HTMLButtonElement>('[data-blocks-next]')!;
  let page=0;
  let loading=false;

  function render(block: BookingBlock) {
    const row=document.createElement('li');
    const value=document.createElement('span');
    value.textContent=block.channel==='phone' ? displayChileanPhone(block.value) : block.value;
    const button=document.createElement('button');
    button.type='button';
    button.textContent='Desbloquear';
    button.setAttribute('aria-label','Desbloquear '+value.textContent);
    button.addEventListener('click',async()=>{
      button.disabled=true;
      try {
        await requestChange({...block,action:'unblock'});
        await load(1);
        report(status,'Contacto desbloqueado.');
      } catch(error) {
        button.disabled=false;
        report(status,error instanceof Error?error.message:'No se pudo desbloquear el contacto.',true);
      }
    });
    row.append(value,button);
    return row;
  }

  async function load(nextPage:number) {
    if (loading) return;
    loading=true;
    more.disabled=true;
    report(status,'Cargando contactos…');
    try {
      const response=await fetch(endpoint+'?page='+nextPage);
      const data=await response.json() as {blocks:BookingBlock[];hasNext:boolean;error?:string};
      if (!response.ok) throw new Error(data.error);
      if (nextPage===1) list.replaceChildren();
      list.append(...data.blocks.map(render));
      page=nextPage;
      more.hidden=!data.hasNext;
      report(status,list.children.length?'':'Aún no hay contactos bloqueados.');
    } catch(error) {
      report(status,error instanceof Error?error.message:'No se pudieron cargar los contactos.',true);
    } finally {loading=false;more.disabled=false;}
  }

  blocks.addEventListener('toggle',()=>{ if (blocks.open) void load(1); });
  more.addEventListener('click',()=>void load(page+1));
}
