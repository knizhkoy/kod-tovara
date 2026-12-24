// Экосбор: что из перечня № 2414 стоит под кодом, почём килограмм и сколько выйдет за вес.
// Данные готовит ekosbor.py: дома их присылает программа, на странице проверки перечень лежит в kody.json, а ставки — в самой странице. Проверяет stranitsy_test.py.
// stroki — [группа, начало кода ТН ВЭД, 1 — код указан целиком, ОКПД2, название]; gruppy — {номер: [название, ₽ за кг в 2025, 2026 и 2027 году]}; opyt — коды, за которые платят до выпуска
const rubli = n => (Math.round(n * 100 + 1e-6) / 100).toLocaleString('ru-RU', { minimumFractionDigits: 2 }) + '\u00a0₽'

function ekosbor(kod, { stroki, gruppy, opyt }, den = new Date().toLocaleDateString('sv')) {  // kod — цифры ТН ВЭД, можно первые, или ОКПД2 с точками
  const okpd = kod.includes('.'), nachalo = s => okpd && s.length > 8 ? s.replace(/0+$/, '') : s  // ОКПД2 …110 — это и …111–119
  const kluch = s => nachalo(s[okpd ? 3 : 1]), moy = nachalo(kod)
  const svoi = stroki.filter(s => moy.startsWith(kluch(s)) || kluch(s).startsWith(moy)).sort((a, b) => kluch(b).length - kluch(a).length)  // точный код — выше
  const tsena = god => {
    const vse = svoi.map(s => gruppy[s[0]][god - 2024]), min = Math.min(...vse), max = Math.max(...vse)
    return (min < max ? 'от ' + rubli(min).slice(0, -2) + ' до ' : '') + rubli(max)
  }
  const poImeni = {}  // полиэтилен — это группы 22 и 24, цена у них одна: показываем вместе
  for (const s of svoi) (poImeni[gruppy[s[0]][0]] ||= []).push(s)
  const vazhno = []
  if (!okpd && den < '2027-09-01' && opyt.some(n => kod.startsWith(n) || n.startsWith(kod))) vazhno.push('Код в эксперименте: ввозите товар не из ЕАЭС до 1 сентября 2027 года — экосбор платят и отчёт сдают до выпуска с таможни.')
  if (svoi.some(s => s[0] === '5' && s[1].startsWith('40'))) vazhno.push('Новые шины без сертификата по ГОСТ Р 51893-2024 — в 18 раз дороже. В таблице ставок этот множитель записан у всей группы 5, а методика оставляет его только шинам. Везёте другую резину — спросите Росприроднадзор.')
  return {
    tseny: svoi.length ? [tsena(2026), tsena(2027)] : null,
    tselikom: !okpd && svoi.some(s => s[2] && kod.startsWith(s[1])),
    gruppy: Object.entries(poImeni).map(([imya, v]) => {
      const est = new Set(v.map(s => s[3]))
      // «Люстры» уже включают «Люстры с лампами накаливания»: подвид показываем, только если общего названия в группе нет
      const glavnye = v.filter(s => s[3].endsWith('0') || !est.has(s[3].slice(0, -1) + '0'))
      return { imya, nomera: [...new Set(v.map(s => s[0]))], nazvaniya: [...new Map(glavnye.map(s => [s[3] + s[4], [s[3], s[4]]])).values()] }
    }),
    vazhno
  }
}

function sbor(ves, gruppy, god) {  // ves — {группа: кг}; в отчёте вес пишут целыми килограммами
  const stroki = Object.entries(ves).map(([n, kg]) => [n, Math.round(kg), Math.round(kg) * gruppy[n][god - 2024]]).filter(s => s[1])
  return { stroki, vsego: stroki.reduce((summa, s) => summa + s[2], 0) }
}

if (typeof document === 'undefined') module.exports = Object.assign(ekosbor, { sbor })
else if (document.getElementById('ekoschet')) {
  const forma = document.getElementById('proverka'), otvet = document.getElementById('otvet'), raschet = document.getElementById('ekoschet'), schet = document.getElementById('schet')
  const el = (tag, svoistva = {}, ...deti) => { const e = Object.assign(document.createElement(tag), svoistva); e.append(...deti); return e }
  const abzats = (textContent, className = '') => el('p', { textContent, className })
  const skazat = tekst => otvet.replaceChildren(abzats(tekst, 'vazhno'))
  let imena, stroki  // названия кодов ТН ВЭД общие со страницей «Честного знака»

  function vpisano() {
    const s = forma.kod.value.trim().replace(/,/g, '.')
    return s.replace(/^\d\d\.\d/.test(s) ? /[^\d.]/g : /\D/g, '')
  }

  async function proverit() {
    const kod = vpisano(), okpd = kod.includes('.')
    if (!okpd && (kod.length < 4 || kod.length > 10)) return skazat('В коде ТН ВЭД 10 цифр, хватит и первых четырёх. ОКПД2 пишите с точками, например 27.51.23.110.')
    try {
      if (!stroki) {
        otvet.replaceChildren(abzats('Открываю перечень…', 'tihiy'))
        ;[imena, stroki] = await Promise.all(['../znak/kody.json', 'kody.json'].map(f => fetch(f).then(r => r.ok ? r.json() : Promise.reject())))
      }
    } catch { return skazat('Перечень не загрузился. Проверьте связь и нажмите ещё раз.') }
    const kody = okpd ? [] : Object.keys(imena.kody).filter(k => k.startsWith(kod))
    if (!okpd && !kody.length) return skazat('Такого кода в ТН ВЭД нет, проверьте цифры. ОКПД2 пишите с точками, например 27.51.23.110.')
    const o = ekosbor(kod, { stroki, gruppy: GRUPPY, opyt: OPYT }), nomera = o.gruppy.flatMap(g => g.nomera), vidno = o.gruppy.length > 2 ? 2 : 6
    const punkt = ([okpd, imya]) => el('li', {}, imya + ' ', el('span', { className: 'tihiy nomer', textContent: okpd }))
    const [pozitsiya, ...dalshe] = kody.length ? imena.kody[kody[0]][0].map(i => imena.stroki[i]) : []
    otvet.replaceChildren(
      abzats(o.tseny ? `Если товар в списке ниже — ${o.tseny[0]} за кг за 2026 год, ${o.tseny[1]} за 2027-й` : okpd ? 'Такого ОКПД2 в перечне нет' : 'За сам товар экосбора нет, только за упаковку', 'itogo'),
      ...o.vazhno.map(t => abzats(t, 'vazhno')),
      ...(o.tseny ? [] : [abzats((okpd ? 'Если цифры верные, за сам товар не платят.' : 'В перечне ' + (kody[1] ? 'этих кодов' : 'этого кода') + ' нет.') + ' За упаковку ввезённого товара платят всё равно, впишите её вес ниже.')]),
      ...o.gruppy.flatMap(g => [
        el('h3', { textContent: `${g.nomera[1] ? 'Группы' : 'Группа'} ${g.nomera.join(', ')}. ${g.imya}` + (o.gruppy[1] ? ` — ${rubli(GRUPPY[g.nomera[0]][2])}, за 2027-й ${rubli(GRUPPY[g.nomera[0]][3])}` : '') }),
        el('ul', {}, ...g.nazvaniya.slice(0, vidno).map(punkt)),
        ...(g.nazvaniya[vidno] ? [el('details', {}, el('summary', { textContent: 'Ещё ' + (g.nazvaniya.length - vidno) }), el('ul', {}, ...g.nazvaniya.slice(vidno).map(punkt)))] : [])]),
      ...(o.tseny && kody.length === 1 ? [abzats(o.tselikom
        ? 'Код указан в перечне целиком. Если вашего товара среди названий нет, случай спорный: спросите Росприроднадзор письменно.'
        : 'Код указан с пометкой «из»: за другие товары с этим кодом не платят.')] : []),
      ...(nomera.some(n => n > 16) ? [abzats('Это упаковка: впишите её вес ниже, в строку своего материала.')] : []),
      ...(pozitsiya ? [abzats(kod.replace(/^(....)(..?)?(..?.?)?(.)?$/, (_, ...c) => c.slice(0, 4).filter(Boolean).join(' ')) + ' — ' + (pozitsiya.length > 160 ? pozitsiya.slice(0, 160) + '…' : pozitsiya)
        + (kody[1] ? '' : dalshe.map(s => ' → ' + s).join('')), 'tihiy')] : []),
      ...(kody[1] ? [abzats('Кодов с таким началом — ' + kody.length + '. Впишите все 10 цифр, ответ будет точнее.', 'tihiy')] : []))
    const tovarnye = nomera.filter(n => n < 17)
    raschet.gruppa.value = tovarnye.length === 1 ? tovarnye[0] : ''  // групп несколько — цена разная, выбирает человек
    schitat()
  }

  function schitat() {
    const chislo = p => Math.max(0, +p.value.replace(/\s/g, '').replace(',', '.') || 0), god = +raschet.god.value, ves = {}
    if (raschet.gruppa.value) ves[raschet.gruppa.value] = chislo(raschet.ves)
    for (const p of raschet.elements) if (+p.name) ves[p.name] = chislo(p)
    const o = sbor(ves, GRUPPY, god)
    const bezGruppy = chislo(raschet.ves) && !raschet.gruppa.value ? [abzats('Вес товара в сумму не вошёл: выберите группу. Нет товара в перечне — за него не платят, только за упаковку.', 'vazhno')] : []
    if (!o.stroki.length) return schet.replaceChildren(...(bezGruppy.length ? bezGruppy : [abzats('Впишите вес, и появится сумма.', 'tihiy')]))
    const ryad = (imya, kg, n, klass = '') => el('tr', { className: klass }, el('th', { scope: 'row', textContent: imya }), el('td', { textContent: kg.toLocaleString('ru-RU') }), el('td', { className: 'nomer', textContent: rubli(n) }))
    schet.replaceChildren(
      ...bezGruppy,
      el('table', {}, el('thead', {}, el('tr', {}, ...['Экосбор за ' + god + ' год', 'Кг', 'Сумма'].map(textContent => el('th', { scope: 'col', textContent })))),
        el('tbody', {}, ...o.stroki.map(([n, kg, s]) => ryad(GRUPPY[n][0], kg, s)), ryad('Всего', '', o.vsego, 'itog'))),
      el('p', { style: 'margin-top:12px', textContent: god === 2025 ? 'Срок за 2025 год вышел 15 апреля 2026 года.' : `Отчёт и деньги — до 15 апреля ${god + 1} года.` }),
      ...(god === 2027 && o.stroki.some(s => s[0] > 16) ? [abzats('За упаковку взяты коэффициенты из действующего текста. Есть проект: оставить на 2027 год прежние, тогда выйдет меньше.', 'tihiy')] : []))
  }

  forma.onsubmit = e => {
    e.preventDefault()
    const kod = vpisano()
    if (!kod || kod === location.hash.slice(1)) proverit(); else location.hash = kod  // код в адресе — ссылку на ответ можно послать
  }
  addEventListener('hashchange', otkryt)
  function otkryt() {
    if (!location.hash) return
    forma.kod.value = location.hash.slice(1)
    proverit()
  }
  // до 15 апреля отчитываются за прошлый год
  const segodnya = new Date()
  raschet.god.value = Math.min(segodnya.getFullYear() - (segodnya < new Date(segodnya.getFullYear(), 3, 16)), 2027)
  raschet.oninput = schitat
  raschet.onsubmit = e => e.preventDefault()
  schitat()
  otkryt()
}
