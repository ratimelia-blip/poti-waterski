/* Owner page — boat running costs.
   Settings per boat (engine 2/4-stroke, fuel l/h and price, oil) sit under each boat in "Coaches, boats & lakes".
   When a driver picks the boat for a booking, the database freezes that booking's fuel and oil (boat_usage).
   "Statistics" shows the month's costs per boat, counting only bookings that already took place and weren't cancelled. */
(() => {
const { db, i18n, fmt, iso, todayIso, esc } = window.PW;
const ui = window.PW.ui;
const $ = s => document.querySelector(s);
const S = () => window.ownerState;
const T = {
  ka: { set: '⛽ ხარჯების პარამეტრები', eng: 'ძრავი', s2: '2-ტაქტიანი', s4: '4-ტაქტიანი', fuel: 'საწვავი, ლ / სთ', fuelP: 'საწვავის ფასი, ₾ / ლ', mix: 'ზეთი, % საწვავიდან', every: 'ზეთის შეცვლა ყოველ, სთ', perChange: 'ზეთი ერთ შეცვლაზე, ლ', oilP: 'ზეთის ფასი, ₾ / ლ', last: 'ზეთი ბოლოს შეიცვალა', today: 'დღეს შეიცვალა', saved: 'შენახულია',
    title: 'კატერის ხარჯები', hint: 'ითვლება ამ თვის ჩატარებული ჯავშნები, რომლებზეც მძღოლმა კატერი აირჩია. ხარჯი ჯავშნის ხანგრძლივობით ითვლება.', boat: 'კატერი', hours: 'მუშაობა', fuelC: 'საწვავი', oilC: 'ზეთი', total: 'სულ', sum: 'ჯამი', none: 'ამ თვეში ხარჯი ჯერ არ არის.', h: 'სთ', l: 'ლ',
    left: h => `ზეთის შეცვლამდე: ${h} სთ`, due: h => `⚠️ ზეთი შესაცვლელია (${h} სთ გადაცილებულია)`, noSet: 'პარამეტრები არ არის შევსებული — ხარჯი 0-ს აჩვენებს' },
  en: { set: '⛽ Running cost settings', eng: 'Engine', s2: '2-stroke', s4: '4-stroke', fuel: 'Fuel, l / h', fuelP: 'Fuel price, ₾ / l', mix: 'Oil, % of fuel', every: 'Change oil every, h', perChange: 'Oil per change, l', oilP: 'Oil price, ₾ / l', last: 'Last oil change', today: 'Changed today', saved: 'Saved',
    title: 'Boat running costs', hint: 'Counts this month’s past bookings where the driver picked the boat. Costs follow the booking length.', boat: 'Boat', hours: 'Running', fuelC: 'Fuel', oilC: 'Oil', total: 'Total', sum: 'Total', none: 'No costs this month yet.', h: 'h', l: 'l',
    left: h => `Oil change in: ${h} h`, due: h => `⚠️ Oil change overdue (${h} h over)`, noSet: 'Settings not filled in — costs show 0' },
  ru: { set: '⛽ Параметры расходов', eng: 'Двигатель', s2: '2-тактный', s4: '4-тактный', fuel: 'Топливо, л / ч', fuelP: 'Цена топлива, ₾ / л', mix: 'Масло, % от топлива', every: 'Замена масла каждые, ч', perChange: 'Масла на замену, л', oilP: 'Цена масла, ₾ / л', last: 'Последняя замена масла', today: 'Заменено сегодня', saved: 'Сохранено',
    title: 'Расходы катеров', hint: 'Считаются прошедшие брони месяца, где водитель выбрал катер. Расход — по длительности брони.', boat: 'Катер', hours: 'Работа', fuelC: 'Топливо', oilC: 'Масло', total: 'Итого', sum: 'Итого', none: 'В этом месяце расходов пока нет.', h: 'ч', l: 'л',
    left: h => `До замены масла: ${h} ч`, due: h => `⚠️ Пора менять масло (просрочено на ${h} ч)`, noSet: 'Параметры не заполнены — расход 0' } };
const x = k => (T[i18n.lang] || T.en)[k];
const num = v => (+v || 0).toLocaleString('ka-GE', { maximumFractionDigits: 1 });
const gel = v => '₾' + (+v || 0).toLocaleString('ka-GE', { maximumFractionDigits: 2 });
let costs = null, usage = null; const opened = new Set();   // settings panels stay open across the page's refreshes
async function loadData() {
  [costs, usage] = await Promise.all([db('boat_costs?select=*').catch(() => []), db('boat_usage?select=*&order=date.asc&limit=20000').catch(() => [])]);
  costs = Object.fromEntries(costs.map(c => [c.boat_id, c]));
  settings(); dash();
}

/* settings under each boat */
function settings() {
  const st = S(), list = $('#boatList'); if (!st || !list || !costs) return;
  st.boats.forEach(b => {
    const li = list.querySelector(`[data-bname="${b.id}"]`)?.closest('li'); if (!li || li.querySelector('.bc-set')) return;
    const c = costs[b.id] || { engine_stroke: 4 }, two = +c.engine_stroke === 2, f = (k, lbl, step = '0.1') => `<label><span>${esc(x(lbl))}</span><input type="number" min="0" step="${step}" data-bc="${k}" value="${c[k] ?? ''}" placeholder="—"></label>`;
    const box = document.createElement('details'); box.className = 'bc-set'; box.dataset.boat = b.id;
    box.innerHTML = `<summary>${esc(x('set'))}</summary><div class="bc-grid">
      <label><span>${esc(x('eng'))}</span><select data-bc="engine_stroke"><option value="4" ${two ? '' : 'selected'}>${esc(x('s4'))}</option><option value="2" ${two ? 'selected' : ''}>${esc(x('s2'))}</option></select></label>
      ${f('fuel_lph', 'fuel')}${f('fuel_price', 'fuelP', '0.01')}
      ${two ? f('oil_mix_pct', 'mix') : f('oil_change_hours', 'every', '1') + f('oil_change_l', 'perChange')}
      ${f('oil_price', 'oilP', '0.01')}
      ${two ? '' : `<label><span>${esc(x('last'))}</span><input type="date" data-bc="oil_changed_on" value="${c.oil_changed_on || ''}"></label><button type="button" class="btn-small" data-bctoday="${b.id}">${esc(x('today'))}</button>`}
    </div>`;
    box.open = opened.has(b.id);
    box.addEventListener('toggle', () => { if (box.open) opened.add(b.id); else opened.delete(b.id); });
    li.append(box);
  });
}
async function save(boat, patch) {
  const body = { ...(costs[boat] || { engine_stroke: 4 }), ...patch, boat_id: boat };
  try { await db('boat_costs', { method: 'POST', body, prefer: 'resolution=merge-duplicates,return=minimal' }); costs[boat] = body; ui.toast(x('saved'), 'ok'); }
  catch { ui.toast(i18n.t('errNet'), 'bad'); }
}
document.addEventListener('change', async e => {
  const el = e.target.closest('.bc-set [data-bc]'); if (!el) return;
  const boat = el.closest('.bc-set').dataset.boat, k = el.dataset.bc;
  const v = k === 'oil_changed_on' ? (el.value || null) : k === 'engine_stroke' ? +el.value : el.value === '' ? null : Math.max(0, +el.value);
  await save(boat, { [k]: v });
  if (k === 'engine_stroke') { el.closest('.bc-set').remove(); settings(); }
  dash();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-bctoday]'); if (!b) return;
  await save(b.dataset.bctoday, { oil_changed_on: todayIso() });
  const i = b.parentNode.querySelector('[data-bc="oil_changed_on"]'); if (i) i.value = todayIso();
  dash();
});

/* statistics: the month's costs per boat */
function dash() {
  const st = S(), anchor = document.querySelector('.view[data-view="dash"] .st-svc'); if (!st || !anchor || !usage) return;
  let box = $('#boatCosts'); if (!box) { box = document.createElement('div'); box.id = 'boatCosts'; box.className = 'panel mt'; anchor.after(box); }
  const off = window.ownerStOff || 0, now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth() + off, 1), a = iso(m0), z = iso(new Date(m0.getFullYear(), m0.getMonth() + 1, 0)), today = todayIso();
  const live = new Set(st.bookings.filter(b => b.status !== 'cancelled').map(b => b.group_id || b.id));
  const done = usage.filter(u => live.has(u.gid) && u.date <= today);
  const rows = st.boats.map(b => {
    const m = done.filter(u => u.boat_id === b.id && u.date >= a && u.date <= z), sum = k => m.reduce((s, u) => s + +u[k], 0);
    const c = costs[b.id], r = { b, h: sum('minutes') / 60, fl: sum('fuel_l'), fc: sum('fuel_cost'), ol: sum('oil_l'), oc: sum('oil_cost'), note: '' };
    if (c && +c.engine_stroke === 4 && +c.oil_change_hours > 0 && c.oil_changed_on) {
      const since = done.filter(u => u.boat_id === b.id && u.date >= c.oil_changed_on).reduce((s, u) => s + u.minutes, 0) / 60, left = +c.oil_change_hours - since;
      r.note = left > 0 ? x('left')(num(left)) : x('due')(num(-left));
    }
    if (!c || !+c.fuel_lph) r.note = x('noSet');
    return r;
  }).filter(r => r.h > 0 || r.b.active);
  const tot = k => rows.reduce((s, r) => s + r[k], 0);
  box.innerHTML = `<h2>🚤 ${esc(x('title'))} · ${esc(fmt(m0, 'month'))}</h2><p class="st-sub muted">${esc(x('hint'))}</p>
    ${rows.some(r => r.h > 0) ? `<div class="tbl-wrap"><table class="sg-table bc-table"><thead><tr><th>${esc(x('boat'))}</th><th>${esc(x('hours'))}</th><th>${esc(x('fuelC'))}</th><th>${esc(x('oilC'))}</th><th>${esc(x('total'))}</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.b.name)}</b>${r.note ? `<small class="muted bc-note">${esc(r.note)}</small>` : ''}</td><td>${num(r.h)} ${esc(x('h'))}</td><td>${num(r.fl)} ${esc(x('l'))}<small class="muted"> · ${gel(r.fc)}</small></td><td>${num(r.ol)} ${esc(x('l'))}<small class="muted"> · ${gel(r.oc)}</small></td><td><b>${gel(r.fc + r.oc)}</b></td></tr>`).join('')}
      <tr class="pay-sec"><td>${esc(x('sum'))}</td><td>${num(tot('h'))} ${esc(x('h'))}</td><td>${num(tot('fl'))} ${esc(x('l'))} · ${gel(tot('fc'))}</td><td>${num(tot('ol'))} ${esc(x('l'))} · ${gel(tot('oc'))}</td><td><b>${gel(tot('fc') + tot('oc'))}</b></td></tr>
      </tbody></table></div>` : `<p class="empty">${esc(x('none'))}</p>${rows.filter(r => r.note).map(r => `<small class="muted bc-note">${esc(r.b.name)}: ${esc(r.note)}</small>`).join('')}`}`;
}

const prev = window.ownerExtra && window.ownerExtra.render;
window.ownerExtra = { ...(window.ownerExtra || {}), dash, render(st) { if (prev) prev(st); loadData(); } };
})();
