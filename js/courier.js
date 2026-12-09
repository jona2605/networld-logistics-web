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
  const clearResult = () => {
    result.hidden = confirmLink.hidden = true;
    confirmLink.removeAttribute('href');
    error.hidden = true;
    weight.removeAttribute('aria-invalid');
    updateRate();
  };
  weight.addEventListener('input', clearResult);
  courierForm.noValidate = true;
  courierForm.addEventListener('submit', event => {
    event.preventDefault();
    clearResult();
    const raw = weight.value.trim();
    if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(raw) || Number(raw.replace(',', '.')) <= 0 || Number(raw.replace(',', '.')) > 999) {
      error.textContent = 'Ingresá un peso mayor que 0 y de hasta 999 lb, con un máximo de dos decimales. Si no conocés el peso o tu paquete excede ese rango, escribinos por WhatsApp.';
      error.hidden = false;
      weight.setAttribute('aria-invalid', 'true');
      weight.focus();
      return;
    }
    const pounds = Number(raw.replace(',', '.'));
    const rate = currentRate();
    updateRate(rate);
    const billablePounds = Math.ceil(pounds);
    const totalCents = billablePounds * rate.cents;
    const display = money.format(totalCents / 100);
    const msg = `Hola, CheroBox. Quiero confirmar un estimado de envío Miami → El Salvador. Peso aproximado: ${pounds} lb. Peso cobrado en este estimado: ${billablePounds} lb. Tarifa aplicada: ${money.format(rate.cents / 100)}/lb. Envío estimado: ${display} USD. Comparto el enlace o la descripción del producto:`;
    confirmLink.href = `https://wa.me/50374209546?text=${encodeURIComponent(msg)}`;
    total.textContent = `${display} USD`;
    billedWeight.textContent = `Peso para el cálculo: ${billablePounds} lb.`;
    result.hidden = confirmLink.hidden = false;
  });
  updateRate();
  courierForm.hidden = false;
}
