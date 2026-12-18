type FeedbackItem = { id: string; category: 'opinion' | 'suggestion'; message: string; created_at: string };
const inbox = document.querySelector<HTMLDetailsElement>('[data-inbox]');
const list = inbox?.querySelector<HTMLOListElement>('[data-inbox-items]');
const inboxStatus = inbox?.querySelector<HTMLParagraphElement>('[data-inbox-status]');
const previous = inbox?.querySelector<HTMLButtonElement>('[data-inbox-previous]');
const next = inbox?.querySelector<HTMLButtonElement>('[data-inbox-next]');
const format = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Santiago' });

if (inbox && list && inboxStatus && previous && next) {
  let page = 1;
  let pending = false;

  const load = async (requestedPage: number) => {
    if (pending) return;
    pending = true;
    previous.disabled = next.disabled = true;
    inboxStatus.textContent = 'Cargando comentarios…';
    try {
      const response = await fetch(`/api/admin/feedback/?page=${requestedPage}`);
      const data = await response.json() as { items: FeedbackItem[]; hasNext: boolean; error?: string };
      if (!response.ok) throw new Error(data.error);
      page = requestedPage;
      list.replaceChildren(...data.items.map((item) => {
        const entry = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = item.category === 'opinion' ? 'Opinión' : 'Sugerencia';
        const time = document.createElement('time');
        time.dateTime = item.created_at;
        time.textContent = format.format(new Date(item.created_at));
        const message = document.createElement('p');
        message.textContent = item.message;
        entry.append(title, time, message);
        return entry;
      }));
      previous.hidden = page === 1;
      next.hidden = !data.hasNext;
      inboxStatus.textContent = data.items.length ? `Página ${page}` : 'Aún no hay comentarios en esta página.';
    } catch (error) {
      inboxStatus.textContent = error instanceof Error ? error.message : 'No se pudo cargar la bandeja.';
    } finally {
      pending = false;
      previous.disabled = next.disabled = false;
    }
  };
  inbox.addEventListener('toggle', () => { if (inbox.open) void load(1); });
  previous.addEventListener('click', () => void load(page - 1));
  next.addEventListener('click', () => void load(page + 1));
}
