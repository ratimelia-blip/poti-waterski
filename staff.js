/* Staff page — a coach or driver sees only their own bookings (the database enforces this) and their notifications. */
(() => {
const { auth, db, rpc, equipText, i18n, fmt, todayIso, iso, esc, pad, waLink, phoneWa } = window.PW;
const ui = window.PW.ui;
const $ = s => document.querySelector(s);
const t = k => i18n.t(k);
const X = {
  ka: { boatLbl: 'კატერი', boatPick: 'აირჩიე კატერი', boatSaved: 'კატერი მიბმულია', boatCleared: 'კატერი მოხსნილია', errBoatBusy: 'ეს კატერი ამ დროს დაკავებულია', tabMine: 'ჩემი ჯავშნები', tabDay: 'დღის გრაფიკი', tabStats: 'სტატისტიკა', take: 'ავიღებ', give: 'დათმობა', mineLbl: 'შენ', freeLbl: 'მწვრთნელი არ ჰყავს', noCoachLbl: 'მწვრთნელის გარეშე', bookedAt: 'დაჯავშნა', dayEmpty: 'ამ დღეს ჯავშანი არ არის.',
    sHours: 'ნავარჯიშები', sSess: 'ვარჯიში', sRiders: 'მხედარი', sEarned: 'გამომუშავებული (ხელზე)', sPaid: 'გადახდილი ამ თვეში', sDebt: 'დავალიანება (ჯამში)', sAdv: 'ავანსი (ზედმეტად გადახდილი)', sByRide: 'დისციპლინების მიხედვით', sList: 'ვარჯიშები',
    sNoRate: 'განაკვეთი ჯერ არ არის მითითებული — თანხები 0-ს აჩვენებს. სთხოვე მფლობელს.', sNone: 'ამ თვეში ჩატარებული ვარჯიში არ არის.', okTake: 'ჯავშანი შენზეა', okGive: 'ჯავშანი დათმე',
    e_taken: 'უკვე სხვა მწვრთნელს აქვს', e_busy: 'ამ დროს სხვა ჯავშანი გაქვს', e_ride: 'ეს დისციპლინა შენთვის არ არის მითითებული', e_past: 'ვარჯიში უკვე დაიწყო', e_nocoach: 'მომხმარებელმა მწვრთნელის გარეშე აირჩია', e_cust: 'მომხმარებელმა თავად აგირჩია — დათმობა მფლობელის გავლით', h: 'სთ' },
  en: { boatLbl: 'Boat', boatPick: 'Pick the boat', boatSaved: 'Boat set', boatCleared: 'Boat removed', errBoatBusy: 'That boat is busy at this time', tabMine: 'My bookings', tabDay: 'Day schedule', tabStats: 'Statistics', take: 'Take it', give: 'Give back', mineLbl: 'You', freeLbl: 'No coach yet', noCoachLbl: 'No coach wanted', bookedAt: 'Booked', dayEmpty: 'No bookings this day.',
    sHours: 'Coached', sSess: 'sessions', sRiders: 'riders', sEarned: 'Earned (net)', sPaid: 'Paid this month', sDebt: 'Owed to you (total)', sAdv: 'Advance (overpaid)', sByRide: 'By discipline', sList: 'Sessions',
    sNoRate: 'Your pay rate isn’t set yet — amounts show 0. Ask the owner.', sNone: 'No sessions this month.', okTake: 'The booking is yours', okGive: 'You gave the booking back',
    e_taken: 'Another coach already has it', e_busy: 'You have another booking at that time', e_ride: 'This discipline isn’t set for you', e_past: 'It has already started', e_nocoach: 'The customer chose no coach', e_cust: 'The customer chose you — ask the owner to change it', h: 'h' },
  ru: { boatLbl: 'Катер', boatPick: 'Выберите катер', boatSaved: 'Катер выбран', boatCleared: 'Катер снят', errBoatBusy: 'Этот катер занят в это время', tabMine: 'Мои брони', tabDay: 'График дня', tabStats: 'Статистика', take: 'Взять', give: 'Отдать', mineLbl: 'Вы', freeLbl: 'Без тренера', noCoachLbl: 'Тренер не нужен', bookedAt: 'Забронировано', dayEmpty: 'В этот день броней нет.',
    sHours: 'Проведено', sSess: 'тренировок', sRiders: 'райдеров', sEarned: 'Заработано (на руки)', sPaid: 'Выплачено в этом месяце', sDebt: 'Долг вам (всего)', sAdv: 'Аванс (переплата)', sByRide: 'По дисциплинам', sList: 'Тренировки',
    sNoRate: 'Ставка ещё не указана — суммы показывают 0. Спросите владельца.', sNone: 'В этом месяце тренировок нет.', okTake: 'Бронь ваша', okGive: 'Вы отдали бронь',
    e_taken: 'Уже у другого тренера', e_busy: 'У вас другая бронь в это время', e_ride: 'Эта дисциплина вам не назначена', e_past: 'Уже началось', e_nocoach: 'Клиент выбрал без тренера', e_cust: 'Клиент выбрал вас — изменить может владелец', h: 'ч' } };
['ka', 'en', 'ru'].forEach(l => Object.assign(window.DICT[l], X[l]));
i18n.init(window.DICT, ['ka', 'en', 'ru']);

const state = { boats: [], tab: 'mine', day: null, mon: null, sched: [], stats: null, me: null, kind: null, rows: [], lakes: [], coaches: [], notes: [], range: 'week', lastSeen: null };
const toMin = q => +q.slice(0, 2) * 60 + +q.slice(3, 5);
const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const addQ = (q, n) => fromMin(toMin(q) + 15 * n);
const durText = n => t('durText')(Math.floor(n / 4), (n % 4) * 15);
const rideName = id => (t('rides')[id] || [id])[0];
const lakeName = id => { const l = state.lakes.find(x => x.id === id); return l ? (l['name_' + i18n.lang] || (i18n.lang !== 'ka' && l.name_en) || l.name_ka) : ''; };
const groupsText = gr => (gr || []).map(g => `${g.n} × ${t('levels')[g.l] || ''}`).join(', ');
function merge(rows) {
  const out = [], by = {};
  rows.forEach(b => {
    const k = b.group_id || b.id;
    if (!by[k]) { by[k] = { ...b, dur: 1, end: addQ(b.time, 1) }; out.push(by[k]); }
    else { const g = by[k]; g.dur++; if (b.time < g.time) g.time = b.time; const e = addQ(b.time, 1); if (e > g.end) g.end = e; }
  });
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

async function start() {
  const p = await ui.init({ staffLink: false, onSignIn: () => start(), onSignOut: () => start() });
  if (!auth.session) return gate(t('staffSignIn'), true);
  const uid = auth.session.user.id;
  let kind = p && (p.role === 'coach' || p.role === 'driver') ? p.role : null;
  if (!kind && p && p.role === 'owner') { const c = await db(`coaches?user_id=eq.${uid}&select=id`).catch(() => []); if (c.length) kind = 'coach'; }   // an owner who also coaches
  if (!kind) return gate(t('staffOnly'), false);
  state.kind = kind;
  const [me, lakes, coaches] = await Promise.all([
    db(`${kind === 'coach' ? 'coaches' : 'drivers'}?user_id=eq.${uid}&select=id,name,user_id,active`).catch(() => []),
    db('lakes?select=id,name_ka,name_en,name_ru,active,driver_id&order=sort.asc').catch(() => []),
    db('coaches?select=id,name').catch(() => []),
    db('boats?select=id,name,active&order=sort.asc').catch(() => []),
  ]).then(r => { state.boats = r[3] || []; return r; });
  state.me = me[0] || null; state.lakes = lakes; state.coaches = coaches;
  if (!state.me) return gate(t('staffNotLinked'), false);
  $('#stGate').hidden = true; $('#stBody').hidden = false; $('#bellBtn').hidden = false;
  $('#stRole').textContent = `🗓 ${t('role_' + kind)} · Poti Lake Club`;
  $('#stTabsSec').hidden = kind !== 'coach'; renderTabs();
  $('#stHello').textContent = t('staffHello')(state.me.name);
  await load();
  clearInterval(state.timer); state.timer = setInterval(load, 30000);
}
function gate(msg, btn) { $('#stBody').hidden = true; $('#stGate').hidden = false; $('#stGateMsg').textContent = msg; $('#stSignIn').hidden = !btn; $('#bellBtn').hidden = true; }
$('#stSignIn').addEventListener('click', () => ui.open('in', () => start()));

async function load() {
  // a coach sees their own bookings; every driver sees all live bookings (any driver may use either lake)
  const mine = state.kind === 'coach' ? `coach_id=eq.${state.me.id}` : `status=neq.cancelled`, from = iso(new Date(Date.now() - 30 * 864e5));
  try {
    const [rows, notes] = await Promise.all([
      db(`bookings?select=id,ride,date,time,riders,rider_groups,level,name,phone,notes,status,lake_id,boat_id,coach_id,driver_id,equip_sets,equip_items,group_id&${mine}&date=gte.${from}&status=neq.cancelled&order=date.asc,time.asc&limit=5000`),
      db(`notifications?select=*&user_id=eq.${auth.session.user.id}&order=created_at.desc&limit=60`),
    ]);
    const before = new Set(state.notes.map(n => n.id));
    state.rows = rows; state.notes = notes;
    if (state.lastSeen !== null) notes.filter(n => !before.has(n.id) && !n.read_at).forEach(osNotify);
    state.lastSeen = Date.now();
  } catch (e) { if (e.status === 401) { await auth.signOut(); return start(); } }
  render();
  if (state.tab === 'day') loadDay(); if (state.tab === 'stats' && !state.stats) loadStats();
}
// optional system notification while the page is open
function osNotify(n) {
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(noteTitle(n), { body: noteBody(n), tag: n.id }); } catch {}
}
const noteTitle = n => t('nt_' + n.kind);
const noteBody = n => { const d = n.data || {}; return `${n.kind === 'remind' && d.need_lake ? '🌊 ' + t('remindPick') + ' · ' : ''}${d.date ? fmt(d.date, 'long') : ''} · ${d.from || ''}–${d.to || ''} · ${rideName(d.ride)}${d.lake ? ' · ' + d.lake : ''}${d.name ? ' · ' + d.name : ''}`; };

function render() {
  const today = todayIso(), all = merge(state.rows), up = all.filter(b => b.date >= today);
  const wkEnd = iso(new Date(Date.now() + 7 * 864e5));
  const hrsWeek = up.filter(b => b.date <= wkEnd && b.status === 'confirmed').reduce((a, b) => a + b.dur / 4, 0);
  const pending = up.filter(b => b.status === 'new').length;
  const todayN = up.filter(b => b.date === today).length, needLake = up.filter(b => !b.lake_id).length;
  $('#stNeed').hidden = !needLake; $('#stNeed').textContent = needLake ? t('stNeedLake')(needLake) : '';
  $('#stKpis').innerHTML = [[t('stToday'), todayN], [t('stWeekH'), hrsWeek.toLocaleString('ka-GE')], [t('stPending'), pending], [t('stTotalUp'), up.length]]
    .map(([k, v]) => `<div class="kpi"><small>${esc(k)}</small><b>${esc(String(v))}</b></div>`).join('');
  $('#stRange').innerHTML = ['today', 'week', 'all', 'past'].map(r => `<button type="button" class="chip${state.range === r ? ' on' : ''}" data-range="${r}">${esc(t('stR_' + r))}</button>`).join('');
  let list = state.range === 'past' ? all.filter(b => b.date < today).reverse() : up;
  if (state.range === 'today') list = up.filter(b => b.date === today);
  if (state.range === 'week') list = up.filter(b => b.date <= wkEnd);
  const days = {}; list.forEach(b => (days[b.date] = days[b.date] || []).push(b));
  $('#stDays').innerHTML = Object.keys(days).length ? Object.entries(days).map(([d, items]) => `<div class="st-day"><h3>${esc(fmt(d, 'long'))}${d === today ? ` <span class="badge new">${esc(t('today'))}</span>` : ''}</h3>
    ${items.map(b => { const coach = state.coaches.find(c => c.id === b.coach_id); const wa = waLink(phoneWa(b.phone));
      return `<article class="st-bk st-${b.status}">
        <div class="st-time"><b>${esc(b.time)}</b><span>${esc(b.end)}</span><small>${esc(durText(b.dur))}</small></div>
        <div class="st-info"><b>${esc(rideName(b.ride))}</b>${b.date < today && b.lake_id ? ` <span class="lake-chip">${esc(lakeName(b.lake_id))}</span>` : ''}
          <span>${esc(t('rider')(b.riders))}${b.rider_groups ? ' — ' + esc(groupsText(b.rider_groups)) : ''}${equipText(b) ? ' · 🏄 ' + esc(equipText(b)) : ''}</span>
          <span class="muted">${esc(b.name)} · <a href="tel:${esc(String(b.phone).replace(/\s/g, ''))}">${esc(b.phone)}</a>${wa ? ` · <a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${state.kind === 'driver' && coach ? ' · 🎓 ' + esc(coach.name) : ''}</span>
          ${b.notes ? `<span class="st-notes">“${esc(b.notes)}”</span>` : ''}
          ${b.date >= today ? `<label class="st-lake${b.lake_id ? '' : ' unset'}"><span>🌊 ${esc(t('lakeLabel'))}</span><select data-lakesel="${b.id}"><option value="">${esc(t('lakePick'))}</option>${state.lakes.filter(l => l.active !== false || l.id === b.lake_id).map(l => `<option value="${l.id}" ${l.id === b.lake_id ? 'selected' : ''}>${esc(lakeName(l.id))}</option>`).join('')}</select></label>` : ''}
          ${state.kind === 'driver' && b.date >= today && state.boats.length ? `<label class="st-lake${b.boat_id ? '' : ' unset'}"><span>🚤 ${esc(t('boatLbl'))}</span><select data-boatsel="${b.id}"><option value="">${esc(t('boatPick'))}</option>${state.boats.filter(x => x.active !== false || x.id === b.boat_id).map(x => `<option value="${x.id}" ${x.id === b.boat_id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : ''}</div>
        <span class="badge ${b.status === 'new' ? 'new' : 'confirmed'}">${esc(t(b.status === 'new' ? 'st_new' : 'st_confirmed'))}</span>
      </article>`; }).join('')}</div>`).join('') : `<p class="cm-empty">${esc(t('stNone2'))}</p>`;
  const unread = state.notes.filter(n => !n.read_at).length;
  $('#bellCount').hidden = !unread; $('#bellCount').textContent = unread;
  const sb = document.getElementById('staffBadge'); if (sb) { sb.hidden = !unread; sb.textContent = unread; }
  renderNotes();
}
function renderNotes() {
  $('#ntList').innerHTML = state.notes.length ? state.notes.map(n => `<div class="nt nt-${n.kind}${n.read_at ? '' : ' unread'}">
      <span class="nt-ic" aria-hidden="true">${{ new: '🆕', confirmed: '✅', cancelled: '✖️', assigned: '🎓', remind: '⏰' }[n.kind] || '🔔'}</span>
      <div><b>${esc(noteTitle(n))}</b><span>${esc(noteBody(n))}</span><small class="muted">${esc(fmt(new Date(n.created_at), 'short') + ' ' + new Date(n.created_at).toTimeString().slice(0, 5))}</small></div>
    </div>`).join('') : `<p class="muted">${esc(t('notifNone'))}</p>`;
  $('#ntAllRead').hidden = !state.notes.some(n => !n.read_at);
}
$('#bellBtn').addEventListener('click', () => {
  $('#notifModal').showModal();
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
});
$('#ntAllRead').addEventListener('click', async () => {
  try { await db(`notifications?user_id=eq.${auth.session.user.id}&read_at=is.null`, { method: 'PATCH', body: { read_at: new Date().toISOString() }, prefer: 'return=minimal' }); } catch {}
  load();
});
$('#stDays').addEventListener('change', async e => {
  const bs = e.target.closest('[data-boatsel]');
  if (bs) {   // the driver takes the booking with this boat: its fuel and oil are counted from the booking length
    bs.disabled = true;
    try { await rpc('staff_set_boat', { p_booking: bs.dataset.boatsel, p_boat: bs.value || null }); ui.toast(t(bs.value ? 'boatSaved' : 'boatCleared'), 'ok'); }
    catch (x) { ui.toast(t(x.code === 'PW015' ? 'errBoatBusy' : 'errNet'), 'err'); }
    return load();
  }
  const sel = e.target.closest('[data-lakesel]'); if (!sel) return;
  sel.disabled = true;
  try { await rpc('staff_set_lake', { p_booking: sel.dataset.lakesel, p_lake: sel.value || null }); ui.toast(t(sel.value ? 'lakeSaved' : 'lakeCleared'), 'ok'); }
  catch (x) { ui.toast(t(x.code === 'PW011' ? 'errLakeBusy' : 'errNet'), 'err'); }
  load();
});
$('#stRange').addEventListener('click', e => { const b = e.target.closest('[data-range]'); if (b) { state.range = b.dataset.range; render(); } });

/* ---------- tabs (coach): my bookings · day schedule · statistics ---------- */
function renderTabs() {
  $('#stTabs').innerHTML = ['mine', 'day', 'stats'].map(k => `<button type="button" role="tab" class="chip${state.tab === k ? ' on' : ''}" aria-selected="${state.tab === k}" data-tab="${k}">${esc(t('tab' + k[0].toUpperCase() + k.slice(1)))}</button>`).join('');
  $('#stPaneMine').hidden = state.tab !== 'mine'; $('#stPaneDay').hidden = state.tab !== 'day'; $('#stPaneStats').hidden = state.tab !== 'stats';
}
$('#stTabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  state.tab = b.dataset.tab; renderTabs();
  if (state.tab === 'day') loadDay(); if (state.tab === 'stats') loadStats();
});
const hm = d => new Date(d).toLocaleTimeString('en-GB', { timeZone: 'Asia/Tbilisi', hour: '2-digit', minute: '2-digit' });
const nav = (label, key, canNext = true) => `<button type="button" class="pm-nav" data-${key}="-1" aria-label="‹">‹</button><b class="pm-cur">${esc(label)}</b><button type="button" class="pm-nav" data-${key}="1" aria-label="›" ${canNext ? '' : 'disabled'}>›</button>`;

/* day schedule: every booking of the day (no customer names), who coaches it; a coach can take a free one */
async function loadDay() {
  state.day = state.day || todayIso();
  $('#stDayNav').innerHTML = nav(fmt(state.day, 'long'), 'dstep');
  try { state.sched = await rpc('coach_day', { d: state.day }); } catch { state.sched = []; }
  renderDay();
}
function renderDay() {
  const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Tbilisi' }).slice(0, 16);
  $('#stSched').innerHTML = state.sched.length ? state.sched.map(b => {
    const end = addQ(b.start_t, b.quarters), past = `${state.day} ${b.start_t}` <= now, mine = b.coach_id === state.me.id;
    const who = mine ? `<span class="badge confirmed">🎓 ${esc(t('mineLbl'))}</span>` : b.coach_id ? `<span class="badge">🎓 ${esc(b.coach_name || '')}</span>` : b.no_coach ? `<span class="badge">${esc(t('noCoachLbl'))}</span>` : `<span class="badge new">${esc(t('freeLbl'))}</span>`;
    const act = past ? '' : mine && b.coach_self ? `<button type="button" class="btn-small ghost" data-give="${b.gid}">${esc(t('give'))}</button>` : !b.coach_id && !b.no_coach ? `<button type="button" class="btn-small" data-take="${b.gid}">${esc(t('take'))}</button>` : '';
    return `<article class="st-bk${mine ? ' st-mine' : ''}${past ? ' st-past' : ''}">
      <div class="st-time"><b>${esc(b.start_t)}</b><span>${esc(end)}</span><small>${esc(durText(b.quarters))}</small></div>
      <div class="st-info"><b>${esc(rideName(b.ride))}</b>${b.lake_id ? ` <span class="lake-chip">${esc(lakeName(b.lake_id))}</span>` : ''}
        <span>${esc(t('rider')(b.riders))}${b.rider_groups ? ' — ' + esc(groupsText(b.rider_groups)) : ''}</span>
        <small class="muted">${esc(t('bookedAt'))}: ${esc(fmt(new Date(b.booked_at), 'short'))} ${esc(hm(b.booked_at))}</small></div>
      <div class="st-act">${who}${act}</div></article>`;
  }).join('') : `<p class="cm-empty">${esc(t('dayEmpty'))}</p>`;
}
document.addEventListener('click', async e => {
  const st = e.target.closest('[data-dstep]');
  if (st) { const d = new Date(state.day + 'T12:00:00'); d.setDate(d.getDate() + +st.dataset.dstep); state.day = iso(d); return loadDay(); }
  const ms = e.target.closest('[data-mstep]');
  if (ms && !ms.disabled) { const m = new Date(state.mon + 'T12:00:00'); m.setDate(1); m.setMonth(m.getMonth() + +ms.dataset.mstep); state.mon = iso(m); return loadStats(); }
  const b = e.target.closest('[data-take],[data-give]'); if (!b) return;
  const take = 'take' in b.dataset; b.disabled = true;
  try { await rpc('coach_claim', { g: take ? b.dataset.take : b.dataset.give, take }); ui.toast(t(take ? 'okTake' : 'okGive'), 'ok'); state.stats = null; }
  catch (x) { ui.toast(t({ PW022: 'e_taken', PW001: 'e_busy', PW024: 'e_ride', PW021: 'e_past', PW023: 'e_nocoach', PW025: 'e_cust' }[x.code] || 'errNet'), 'err'); }
  loadDay(); load();
});

/* statistics: own month (hours, by discipline, money) — the database counts only this coach's confirmed past bookings */
async function loadStats() {
  const m0 = todayIso().slice(0, 8) + '01'; state.mon = state.mon || m0;
  $('#stMonNav').innerHTML = nav(fmt(state.mon, 'month'), 'mstep', state.mon < m0);
  try { state.stats = await rpc('my_coach_stats', { p_month: state.mon }); } catch { state.stats = null; }
  renderStats();
}
function renderStats() {
  const s = state.stats, box = $('#stStats'); if (!s) { box.innerHTML = `<p class="cm-empty">${esc(t('errNet'))}</p>`; return; }
  const money = v => '₾' + (+v || 0).toLocaleString('ka-GE', { maximumFractionDigits: 2 });
  const m = s.month || {}, tot = s.total || {}, list = s.list || [], hrs = v => `${(+v || 0).toLocaleString('ka-GE')} ${t('h')}`;
  const by = {}; list.forEach(x => { const r = by[x.ride] = by[x.ride] || { mins: 0, n: 0 }; r.mins += x.mins; r.n++; });
  const debt = +tot.debt || 0;
  box.innerHTML = `${s.rate_set ? '' : `<p class="st-need">${esc(t('sNoRate'))}</p>`}
    <div class="st-kpis">
      <div class="kpi"><small>${esc(t('sHours'))}</small><b>${esc(hrs(m.hours))}</b><small>${esc(`${m.sessions || 0} ${t('sSess')} · ${m.riders || 0} ${t('sRiders')}`)}</small></div>
      <div class="kpi"><small>${esc(t('sEarned'))}</small><b>${esc(money(m.net))}</b></div>
      <div class="kpi"><small>${esc(t('sPaid'))}</small><b>${esc(money(m.paid))}</b></div>
      <div class="kpi${debt > 0 ? ' warn' : ''}"><small>${esc(t(debt < 0 ? 'sAdv' : 'sDebt'))}</small><b>${esc(money(Math.abs(debt)))}</b></div>
    </div>
    ${list.length ? `<h3>${esc(t('sByRide'))}</h3><div class="tbl-wrap"><table class="sg-table"><tbody>${Object.entries(by).sort((a, b) => b[1].mins - a[1].mins).map(([r, v]) => `<tr><td><b>${esc(rideName(r))}</b></td><td>${esc(hrs(v.mins / 60))}</td><td>${v.n} ${esc(t('sSess'))}</td></tr>`).join('')}</tbody></table></div>
    <h3>${esc(t('sList'))}</h3><div class="tbl-wrap"><table class="sg-table"><tbody>${list.map(x => `<tr><td>${esc(fmt(x.date, 'short'))}</td><td>${esc(x.from)}–${esc(addQ(x.from, x.mins / 15))}</td><td>${esc(rideName(x.ride))}</td><td>${esc(t('rider')(x.riders))}</td></tr>`).join('')}</tbody></table></div>`
    : `<p class="cm-empty">${esc(t('sNone'))}</p>`}`;
}

function applyLang(l) { i18n.set(l); i18n.apply(); document.title = `${t('staffPage')} — Poti Lake Club`; ui.refresh(); if (state.me) { $('#stHello').textContent = t('staffHello')(state.me.name); render(); renderTabs(); if (state.tab === 'day') loadDay(); if (state.tab === 'stats') loadStats(); } }
$('.lang').addEventListener('click', e => { const l = e.target.dataset.lang; if (l) applyLang(l); });
const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
i18n.set(i18n.lang); i18n.apply(); document.title = `${t('staffPage')} — Poti Lake Club`;
start();
})();
