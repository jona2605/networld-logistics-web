import { trackEvent } from './tracking.js';

trackEvent('view_courier', { line: 'cherobox' });

document.querySelectorAll('.courier-accordions details').forEach((item, index) => {
  item.addEventListener('toggle', () => {
    if (item.open) trackEvent('click_courier_faq', { question_index: index + 1, question: item.querySelector('summary')?.textContent.trim() });
  });
});

// Estimate only: no data is submitted to the site, and WhatsApp opens a draft.
const courierForm = document.querySelector('#form-cotizador');
if (courierForm) {
  const weight = document.querySelector('#peso-cotizador');
  const rateLine = document.querySelector('#tarifa-cotizador');
  const minus = document.querySelector('#restar-cotizador');
  const plus = document.querySelector('#sumar-cotizador');
  const error = document.querySelector('#error-cotizador');
  const result = document.querySelector('#resultado-cotizador');
  const total = document.querySelector('#total-cotizador');
  const billedWeight = document.querySelector('#libras-cobradas-cotizador');
  const confirmLink = document.querySelector('#confirmar-cotizador');
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const localMonth = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', timeZone: 'America/El_Salvador' });
  function currentRate(date = new Date()) {
    const parts = Object.fromEntries(localMonth.formatToParts(date).map(({type, value}) => [type, value]));
    const seasonal = parts.year === '2026' && parts.month === '12';
    return { cents: seasonal ? 699 : 599, seasonal };
  }
  const updateRate = ({ cents, seasonal } = currentRate()) => {
    rateLine.textContent = seasonal
      ? `${money.format(cents / 100)}/lb · Tarifa de temporada hasta el 31 de diciembre de 2026.`
      : `${money.format(cents / 100)}/lb · Tarifa estándar.`;
  };
  const readPounds = () => {
    const raw = weight.value.trim();
    const value = Number(raw.replace(',', '.'));
    return /^\d{1,7}(?:[.,]\d{1,2})?$/.test(raw) && value > 0 && value <= 999 ? value : null;
  };
  const render = (showErrors = true) => {
    const pounds = readPounds();
    const invalid = pounds === null && !!weight.value.trim() && showErrors;
    minus.disabled = pounds === null || pounds <= 0.5;
    plus.disabled = pounds === 999;
    error.hidden = !invalid;
    if (invalid) {
      error.textContent = 'Ingresá un peso mayor que 0 y hasta 999 lb, con un máximo de dos decimales.';
      weight.setAttribute('aria-invalid', 'true');
    } else {
      weight.removeAttribute('aria-invalid');
    }
    if (pounds === null) {
      updateRate();
      result.hidden = confirmLink.hidden = true;
      confirmLink.removeAttribute('href');
      return false;
    }
    const rate = currentRate();
    updateRate(rate);
    const billablePounds = Math.ceil(pounds);
    const totalCents = billablePounds * rate.cents;
    const display = money.format(totalCents / 100);
    const msg = `Hola, CheroBox. Quiero confirmar un estimado de envío Miami → El Salvador. Peso aproximado: ${pounds} lb. Peso cobrado en este estimado: ${billablePounds} lb. Tarifa aplicada: ${money.format(rate.cents / 100)}/lb. Envío estimado: ${display} USD. Comparto el enlace o la descripción del producto:`;
    confirmLink.href = `https://wa.me/50374209546?text=${encodeURIComponent(msg)}`;
    const changed = total.textContent !== `${display} USD`;
    total.textContent = `${display} USD`;
    billedWeight.textContent = `Peso para el cálculo: ${billablePounds} lb.`;
    result.hidden = confirmLink.hidden = false;
    if (changed && typeof result.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      result.getAnimations().forEach(animation => animation.cancel());
      result.animate([{opacity: 0.7, transform: 'translateY(3px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 220, easing: 'ease-out'});
    }
    return true;
  };
  const nudge = direction => {
    const pounds = readPounds();
    const next = Math.min(999, Math.max(0.5, Math.round(((pounds ?? 0) + direction * 0.5) * 100) / 100));
    weight.value = String(next);
    render();
    if ((direction < 0 && minus.disabled) || (direction > 0 && plus.disabled)) weight.focus();
  };
  courierForm.noValidate = true;
  courierForm.addEventListener('submit', event => { event.preventDefault(); render(); });
  weight.addEventListener('input', () => render(!/[.,]$/.test(weight.value)));
  weight.addEventListener('blur', () => render());
  minus.addEventListener('click', () => nudge(-1));
  plus.addEventListener('click', () => nudge(1));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(false); });
  confirmLink.addEventListener('click', event => { if (!render()) event.preventDefault(); });
  render(false);
  courierForm.hidden = false;
}
