const panel = document.querySelector<HTMLElement>('[data-public-booking]');

if (panel?.querySelector('[data-public-calendar]')) {
  const status = panel.querySelector<HTMLElement>('[data-booking-calendar-status]')!;
  let pending: AbortController | undefined;

  async function openDate(url: URL, updateHistory: boolean, focus: boolean) {
    pending?.abort();
    const request = new AbortController();
    pending = request;
    status.hidden = true;
    panel!.setAttribute('aria-busy', 'true');
    try {
      const response = await fetch(url, { signal: request.signal, cache: 'no-store' });
      if (!response.ok) throw new Error();
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const selectors = ['[data-public-calendar]', '[data-booking-error]', '[data-booking-date]'];
      const form = panel!.querySelector<HTMLFormElement>('.booking-form');
      const nextForm = page.querySelector<HTMLFormElement>('.booking-form');
      if (form && nextForm) selectors.push('[data-booking-hours]', '[data-booking-methods]');
      const fragments = selectors.map(selector => ({
        current: panel!.querySelector(selector),
        next: page.querySelector(selector),
      }));
      if (!!form !== !!nextForm || fragments.some(({current, next}) => !current || !next)) {
        url.hash = 'calendario-agenda';
        location.assign(url);
        return;
      }
      if (request.signal.aborted) return;
      const top = window.scrollY;
      for (const {current, next} of fragments) current!.replaceChildren(...next!.childNodes);
      if (form && nextForm) {
        const date = form.elements.namedItem('day') as HTMLInputElement;
        date.value = (nextForm.elements.namedItem('day') as HTMLInputElement).value;
        form.hidden = nextForm.hidden;
        form.dispatchEvent(new Event('agenda:fecha'));
      }
      if (updateHistory) {
        url.hash = '';
        history.pushState(null, '', url);
      }
      if (focus) panel!.querySelector<HTMLElement>('[data-public-calendar] [aria-current="date"]')?.focus({preventScroll:true});
      if (window.scrollY !== top) window.scrollTo({top, behavior:'instant'});
    } catch {
      if (request.signal.aborted) return;
      status.textContent = 'No pudimos actualizar el calendario. Vuelve a elegir la fecha.';
      status.hidden = false;
    } finally {
      if (pending === request) panel!.removeAttribute('aria-busy');
    }
  }

  panel.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-public-calendar] a');
    if (!link) return;
    event.preventDefault();
    void openDate(new URL(link.href), true, true);
  });
  window.addEventListener('popstate', () => void openDate(new URL(location.href), false, false));
}
