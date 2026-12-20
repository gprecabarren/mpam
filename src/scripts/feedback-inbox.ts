type Status = 'pending' | 'approved' | 'rejected';
type FeedbackItem = { id: string; category: 'opinion' | 'suggestion'; message: string; created_at: string; author_name: string | null; status: Status };
const statusLabels: Record<Status,string> = { pending: 'Pendiente', approved: 'Publicado', rejected: 'Rechazado' };
const inbox = document.querySelector<HTMLElement>('[data-inbox]');
const list = inbox?.querySelector<HTMLOListElement>('[data-inbox-items]');
const inboxStatus = inbox?.querySelector<HTMLParagraphElement>('[data-inbox-status]');
const previous = inbox?.querySelector<HTMLButtonElement>('[data-inbox-previous]');
const next = inbox?.querySelector<HTMLButtonElement>('[data-inbox-next]');
const filters = inbox?.querySelector<HTMLSelectElement>('[data-inbox-filter]');
const format = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Santiago' });

if (inbox && list && inboxStatus && previous && next && filters) {
  let page = 1;
  let pending = false;

  const load = async (requestedPage: number) => {
    if (pending) return;
    pending = true;
    previous.disabled = next.disabled = filters.disabled = true;
    inboxStatus.textContent = 'Cargando comentarios…';
    try {
      const response = await fetch('/api/admin/feedback/?' + new URLSearchParams({page:String(requestedPage),status:filters.value}));
      const data = await response.json() as { items: FeedbackItem[]; hasNext: boolean; error?: string };
      if (!response.ok) throw new Error(data.error);
      page = requestedPage;
      list.replaceChildren(...data.items.map((item) => {
        const entry = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = (item.author_name || 'Envío anterior sin nombre') + ' · ' + (item.category === 'opinion' ? 'Opinión' : 'Sugerencia');
        const badge = document.createElement('span');
        badge.className = 'inbox-state';
        badge.dataset.state = item.status;
        badge.textContent = statusLabels[item.status];
        const time = document.createElement('time');
        time.dateTime = item.created_at;
        time.textContent = format.format(new Date(item.created_at));
        const message = document.createElement('p');
        message.textContent = item.message;
        const actions = document.createElement('div');
        actions.className = 'inbox-item-actions';
        const choices: [Status,string][] = [['approved','Aprobar y publicar'],['rejected','Rechazar'],['pending','Volver a pendiente']];
        for (const [status,label] of choices) {
          if (status === item.status) continue;
          const action = document.createElement('button');
          action.type = 'button';
          action.textContent = label;
          action.addEventListener('click', async () => {
            if (pending) return;
            if (status === 'approved' && !window.confirm('El comentario y el nombre se mostrarán en la página pública. ¿Publicar?')) return;
            pending = true;
            [...actions.querySelectorAll('button')].forEach((button) => { button.disabled = true; });
            inboxStatus.textContent = 'Guardando decisión…';
            try {
              const response = await fetch('/api/admin/feedback/', {
                method:'PATCH', headers:{'Content-Type':'application/json'},
                body:JSON.stringify({id:item.id,status,expected:item.status}),
              });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error);
              pending = false;
              await load(page);
              inboxStatus.textContent = status === 'approved' ? 'Comentario publicado.' : 'Decisión guardada.';
            } catch (error) {
              inboxStatus.textContent = error instanceof Error ? error.message : 'No se pudo guardar la decisión.';
            } finally {
              pending = false;
              [...actions.querySelectorAll('button')].forEach((button) => { button.disabled = false; });
            }
          });
          actions.append(action);
        }
        const metadata = document.createElement('div');
        metadata.append(title, badge, time);
        entry.append(metadata, message, actions);
        return entry;
      }));
      previous.hidden = page === 1;
      next.hidden = !data.hasNext;
      inboxStatus.textContent = data.items.length ? `Página ${page}` : 'Aún no hay comentarios en esta página.';
    } catch (error) {
      inboxStatus.textContent = error instanceof Error ? error.message : 'No se pudo cargar la bandeja.';
    } finally {
      pending = false;
      previous.disabled = next.disabled = filters.disabled = false;
    }
  };
  inbox.addEventListener('moderation:open', () => void load(1));
  if (!inbox.hidden) void load(1);
  filters.addEventListener('change', () => void load(1));
  previous.addEventListener('click', () => void load(page - 1));
  next.addEventListener('click', () => void load(page + 1));
}
