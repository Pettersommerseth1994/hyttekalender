/* Felles data og logikk for designforslagene.
   Vanlige uker: partallsuker = P, oddetallsuker = RP (man–søn, helg følger uka).
   Ferier overstyrer uka. Hver blokk: [hvem, fra, til] – begge datoer inkludert. Aldri sammen.
   Test en annen dato: legg til ?dato=2026-12-22 i adressen. */
window.Hytte = (() => {
  const OWNERS = {
    P:  { name: 'Petter',            short: 'Petter' },
    RP: { name: 'Ragnhild & Preben', short: 'R & P' },
  };

  const HOLIDAYS = [
    { name: 'Jul/nyttår 26',  blocks: [['RP', '2026-12-20', '2026-12-27'], ['P',  '2026-12-28', '2027-01-03']] },
    { name: 'Vinterferie 27', blocks: [['RP', '2027-02-19', '2027-02-22'], ['P',  '2027-02-23', '2027-02-28']] },
    { name: 'Påske 27',       blocks: [['RP', '2027-03-19', '2027-03-23'], ['P',  '2027-03-24', '2027-03-29']] },
    { name: 'Høst 27',        blocks: [['P',  '2027-10-01', '2027-10-05'], ['RP', '2027-10-06', '2027-10-10']] },
  ];

  const DAY = 864e5;
  const WD = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  const WD_LONG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const MON = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];
  const MON_LONG = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];

  const parse = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const D = t => new Date(t);
  const wd = t => D(t).getUTCDay();
  const dom = t => D(t).getUTCDate();
  const mon = t => D(t).getUTCMonth();
  const yr = t => D(t).getUTCFullYear();
  const fmt = t => `${WD[wd(t)]} ${dom(t)}. ${MON[mon(t)]}`;
  const fmtLong = t => `${WD_LONG[wd(t)]} ${dom(t)}. ${MON_LONG[mon(t)]}`;
  const fmtRange = (a, b) => mon(a) === mon(b)
    ? `${dom(a)}.–${dom(b)}. ${MON[mon(b)]}`
    : `${dom(a)}. ${MON[mon(a)]} – ${dom(b)}. ${MON[mon(b)]}`;
  const isoWeek = t => {
    const thu = t + (3 - (wd(t) + 6) % 7) * DAY;
    return Math.floor((thu - Date.UTC(yr(thu), 0, 1)) / DAY / 7) + 1;
  };
  const mondayOf = t => t - ((wd(t) + 6) % 7) * DAY;
  const days = (a, b) => Math.round((b - a) / DAY) + 1;          // antall dager, begge inkludert
  const rel = n => n === 0 ? 'i dag' : n === 1 ? 'i morgen' : `om ${n} dager`;

  const holidays = HOLIDAYS.map(h => {
    const blocks = h.blocks.map(([who, f, t]) => ({ who, from: parse(f), to: parse(t) })).sort((a, b) => a.from - b.from);
    return { name: h.name, blocks, from: blocks[0].from, to: Math.max(...blocks.map(b => b.to)) };
  }).sort((a, b) => a.from - b.from);

  function ownerOn(t) {
    for (const h of holidays) for (const b of h.blocks) if (t >= b.from && t <= b.to) return { who: b.who, holiday: h };
    return { who: isoWeek(t) % 2 === 0 ? 'P' : 'RP', holiday: holidays.find(h => t >= h.from && t <= h.to) || null };
  }

  // Sammenhengende periode der samme part har hytta, rundt dato t.
  function runAt(t) {
    const who = ownerOn(t).who;
    let start = t, end = t;
    while (ownerOn(start - DAY).who === who) start -= DAY;
    while (ownerOn(end + DAY).who === who) end += DAY;
    return { who, start, end, holiday: holidays.find(h => h.from <= end && h.to >= start) || null };
  }
  function runsFrom(t, count) {
    const out = [];
    let r = runAt(t);
    while (out.length < count) { out.push(r); r = runAt(r.end + DAY); }
    return out;
  }
  function nextTurn(who) {
    let r = runAt(runAt(today).end + DAY);
    while (r.who !== who) r = runAt(r.end + DAY);
    return r;
  }

  const q = new URLSearchParams(location.search).get('dato');
  const now = new Date();
  const today = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? parse(q) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const horizon = Math.max(today + 84 * DAY, holidays.length ? holidays[holidays.length - 1].to : 0);

  return { OWNERS, holidays, DAY, WD, WD_LONG, MON, MON_LONG, parse, wd, dom, mon, yr, fmt, fmtLong, fmtRange,
           isoWeek, mondayOf, days, rel, ownerOn, runAt, runsFrom, nextTurn, today, horizon };
})();
