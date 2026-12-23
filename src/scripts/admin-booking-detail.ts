const review = document.querySelector<HTMLFormElement>('[data-review-reservation]');
if (review) {
  const status=review.querySelector<HTMLElement>('[data-review-status]')!;
  const confirmation=review.elements.namedItem('verified') as HTMLInputElement|null;
  const approval=review.querySelector<HTMLButtonElement>('[value="approve"]');
  const rejection=review.querySelector<HTMLButtonElement>('[value="reject"]');
  let busy=false;
  const enable=()=>{
    if (approval) approval.disabled=busy || !confirmation?.checked;
    if (rejection) rejection.disabled=busy;
  };
  confirmation?.addEventListener('change',enable);
  review.addEventListener('submit',async event=>{
    event.preventDefault();
    const action=(event.submitter as HTMLButtonElement|null)?.value;
    if (busy || (action!=='approve' && action!=='reject')) return;
    busy=true;
    enable();
    status.dataset.error='false';
    status.textContent='Guardando revisión…';
    try {
      const response=await fetch('/api/admin/booking/',{
        method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:review.dataset.reviewReservation,action,verified:!!confirmation?.checked}),
      });
      const result=await response.json();
      if (!response.ok) throw new Error(result.error);
      const next=new URL(location.href);
      next.searchParams.delete('revision');
      next.searchParams.set('resultado',action==='approve'?'confirmado':'rechazado');
      next.hash='';
      location.replace(next);
    } catch(error) {
      status.dataset.error='true';
      status.textContent=error instanceof Error ? error.message : 'No se pudo guardar la revisión.';
    } finally {busy=false;enable();}
  });
}
