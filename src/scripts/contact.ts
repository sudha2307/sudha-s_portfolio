/**
 * "Hire me": a four-step questionnaire in a dialog.
 * Sends through Web3Forms; if that fails (offline, blocked), it opens the visitor's email app with the
 * message already written, so an enquiry is never lost.
 */
import { trapFocus } from './header';
import { handlers } from './router';
import { lenis } from './smooth';

const STEPS = 4;
const ROLE = 'Full-time or contract role';
const BUDGETS: Record<string, string[]> = {
  INR: ['Under ₹25,000', '₹25,000 – ₹75,000', '₹75,000 – ₹2 lakh', '₹2 lakh or more'],
  USD: ['Under $500', '$500 – $1,500', '$1,500 – $5,000', '$5,000 or more'],
};
const defaultCurrency = () => {
  try { return /Calcutta|Kolkata/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'INR' : 'USD'; } catch { return 'USD'; }
};

export function initContact() {
  const modal = document.getElementById('modal');
  const form = document.getElementById('reqForm') as HTMLFormElement | null;
  if (!modal || !form) return;
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const steps = [...form.querySelectorAll<HTMLFieldSetElement>('.qz')];
  const err = $('qzErr'), back = $('mBack'), send = $<HTMLButtonElement>('mSend'), sendLbl = $('mSendLbl');
  const formView = $('mForm'), done = $('mSuccess');
  let step = 1, opener: HTMLElement | null = null, lenisWasStopped = false;
  let lastInput: 'mouse' | 'key' = 'mouse';
  addEventListener('pointerdown', () => (lastInput = 'mouse'), true);
  addEventListener('keydown', () => (lastInput = 'key'), true);

  const val = (k: string) => (new FormData(form).get(k) ?? '').toString().trim();
  const isRole = () => val('service') === ROLE;

  /* ---------- steps ---------- */
  function setCurrency(c: string) {
    const b = BUDGETS[c] ?? BUDGETS.USD;
    form!.querySelector<HTMLInputElement>(`input[name=currency][value=${c}]`)!.checked = true;
    form!.querySelectorAll<HTMLElement>('[data-b]').forEach((s) => (s.textContent = b[+s.dataset.b!]));
  }
  function go(n: number, focus = false) {
    step = n;
    err.textContent = '';
    steps.forEach((s, i) => (s.hidden = i !== n - 1));
    $('qzStep').textContent = `${n} of ${STEPS}`;
    $('qzBar').style.width = `${(n / STEPS) * 100}%`;
    back.hidden = n === 1;
    sendLbl.textContent = n === STEPS ? 'Send enquiry' : 'Next';
    if (focus) {
      const s = steps[n - 1];
      (s.querySelector<HTMLInputElement>('.qc input:checked') ?? s.querySelector<HTMLInputElement>('.qc input, input, textarea'))?.focus({ preventScroll: true });
    }
  }
  const next = () => (step === 1 && isRole() ? 3 : step + 1); // a job enquiry has no budget question
  const prev = () => (step === 3 && isRole() ? 1 : step - 1);

  /** is this step answered well enough to carry on? */
  function check() {
    if (step === 1 && !val('service')) return fail('Pick the option closest to what you need.');
    if (step === 2 && !val('budget')) return fail('Choose a budget range (or "Not sure yet").');
    if (step === 3 && !val('timeline')) return fail('Choose when you would like to start.');
    if (step === 4) {
      for (const el of steps[3].querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
        if (el.checkValidity()) continue;
        el.focus();
        return fail(
          el.id === 'f-project' ? 'Tell me a little more about it (a sentence or two).'
            : el.id === 'f-email' ? 'Check your email address.'
              : el.id === 'f-phone' ? 'Check the phone number, or leave it empty.'
                : 'Add your name.',
        );
      }
    }
    return true;
  }
  function fail(msg: string) { err.textContent = msg; return false; }

  setCurrency(defaultCurrency());
  go(1);
  form.querySelectorAll<HTMLInputElement>('input[name=currency]').forEach((r) => r.addEventListener('change', () => setCurrency(r.value)));
  // picking an answer moves straight on (with the mouse or a tap; keyboard users choose with arrows, then Enter)
  form.addEventListener('change', (e) => {
    const name = (e.target as HTMLInputElement).name;
    if (!['service', 'budget', 'timeline'].includes(name) || lastInput !== 'mouse') return;
    setTimeout(() => { if (check()) go(next(), true); }, 180);
  });
  form.addEventListener('input', () => (err.textContent = ''));
  back.addEventListener('click', () => go(Math.max(1, prev()), true));

  /* ---------- sending ---------- */
  function message() {
    const budgetIdx = val('budget');
    const budget = isRole() ? 'n/a (job enquiry)' : budgetIdx === 'unsure' ? 'Not sure yet' : (BUDGETS[val('currency')] ?? BUDGETS.USD)[+budgetIdx];
    const subject = `New enquiry: ${val('service')} · ${budget} · ${val('name')}`;
    const fields = { Service: val('service'), Budget: budget, Start: val('timeline'), Name: val('name'), Email: val('email'), Phone: val('phone') || '—' };
    return { subject, budget, fields, project: val('project') };
  }
  let finished = false; // an enquiry was completed: the next opening starts fresh
  function showDone(title: string, text: string, alt: boolean) {
    finished = true;
    $('mOkT').textContent = title;
    $('mOkP').textContent = text;
    $('mOkAlt').hidden = !alt;
    formView.hidden = true;
    done.hidden = false;
    $('mOkT').focus();
  }
  function viaEmail() {
    const m = message();
    const body = `Hi Sudhakar,\n\n${m.project}\n\n${Object.entries(m.fields).map(([k, v]) => `${k}: ${v}`).join('\n')}`;
    location.href = `mailto:${form!.dataset.email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(body)}`;
    showDone('Almost there', 'Your email app has opened with your message ready. Press send there and I\'ll reply within one business day.', true);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!check()) return;
    if (step < STEPS) { go(next(), true); return; }
    if ((form.elements.namedItem('botcheck') as HTMLInputElement).checked) return; // a bot filled the trap
    const m = message();
    send.disabled = true;
    sendLbl.textContent = 'Sending…';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: form.dataset.key,
          subject: m.subject,
          from_name: 'Portfolio enquiry',
          replyto: val('email'),
          ...m.fields,
          Message: m.project,
          Page: location.href,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || `HTTP ${res.status}`);
      showDone('Message sent', `Thanks, ${val('name').split(' ')[0]}. I'll reply to ${val('email')} within one business day.`, false);
    } catch {
      viaEmail();
    } finally {
      send.disabled = false;
      sendLbl.textContent = step === STEPS ? 'Send enquiry' : 'Next';
    }
  });

  /* ---------- the dialog ---------- */
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else trapFocus(modal, e);
  };
  function open() {
    if (!modal!.hidden) return;
    opener = document.activeElement as HTMLElement;
    if (finished) { form!.reset(); setCurrency(defaultCurrency()); finished = false; }
    formView.hidden = false;
    done.hidden = true;
    go(1);
    modal!.hidden = false;
    requestAnimationFrame(() => modal!.classList.add('open'));
    lenisWasStopped = !!lenis?.isStopped;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey, true);
    setTimeout(() => steps[0].querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }), 60);
  }
  function close() {
    if (modal!.hidden) return;
    modal!.classList.remove('open');
    document.removeEventListener('keydown', onKey, true);
    document.documentElement.style.overflow = '';
    if (!lenisWasStopped) lenis?.start();
    setTimeout(() => (modal!.hidden = true), 400);
    opener?.focus?.({ preventScroll: true });
  }
  $('mClose').addEventListener('click', close);
  $('mDone').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  handlers.contact = open;
  if (location.hash === '#contact') addEventListener('intro:ready', () => setTimeout(open, 400), { once: true });
}
