// Нужен ли «Честный знак» в день den. Группы товаров — из markirovka.txt: дома их присылает программа, на странице проверки они в kody.json.
// День берём у посетителя, поэтому ответ меняется сам, когда подходит срок. Проверяет stranitsy_test.py.
function znak(gruppy, den = new Date().toLocaleDateString('sv')) {  // sv пишет дату как 2026-12-22
  const ru = d => d.split('-').reverse().join('.')
  const idut = gruppy.filter(g => g.s && g.s <= den).sort((a, b) => a.chast - b.chast), opyty = gruppy.filter(g => g.opyt)
  const budut = gruppy.filter(g => g.s > den).sort((a, b) => a.s === b.s ? a.chast - b.chast : a.s < b.s ? -1 : 1), pervaya = budut[0]
  const nuzhen = idut.some(g => !g.chast)
  const itog = nuzhen ? 'нужен' : idut.length ? 'нужен для части товаров'
    : pervaya ? 'сейчас не нужен, ' + (pervaya.chast ? 'для части товаров ' : '') + 'начнётся с ' + ru(pervaya.s)
    : opyty.some(g => g.opyt >= den) ? 'не нужен, идёт добровольный эксперимент' : 'не нужен'
  const ostatki = g => g.opyt ? (g.opyt < den ? ' Срок вышел, сверьтесь с сайтом «Честного знака».' : '')
    : !g.ostatki ? ' Про остатки сверьтесь с сайтом «Честного знака».'
    : g.ostatki.startsWith('до ') ? ' Ввезённое раньше можно продавать без кода ' + g.ostatki + '.'
    : g.ostatki === 'нельзя' || g.ostatki < den ? ' Остатки без кода продавать уже нельзя.'
    : ' Ввезённое раньше можно продавать в розницу без кода по ' + ru(g.ostatki) + '.'
  return { nuzhen, itog, stroki: [...idut, ...budut, ...opyty].map(g => g.tekst + '.' + ostatki(g)) }
}

if (typeof document === 'undefined') module.exports = znak
else if (document.getElementById('proverka')) {
  const forma = document.getElementById('proverka'), otvet = document.getElementById('otvet')
  const abzats = (textContent, className = '') => Object.assign(document.createElement('p'), { textContent, className })
  let baza

  async function proverit() {
    const kod = forma.kod.value.replace(/\D/g, '')
    if (kod.length < 4 || kod.length > 10) return otvet.replaceChildren(abzats('В коде ТН ВЭД 10 цифр. Знаете только первые — впишите хотя бы четыре.', 'vazhno'))
    try {
      if (!baza) {
        otvet.replaceChildren(abzats('Открываю справочник…', 'tihiy'))
        baza = await fetch('kody.json').then(r => r.ok ? r.json() : Promise.reject())
      }
    } catch { return otvet.replaceChildren(abzats('Справочник не загрузился. Проверьте связь и нажмите ещё раз.', 'vazhno')) }
    const kody = Object.keys(baza.kody).filter(k => k.startsWith(kod)), nomera = [...new Set(kody.flatMap(k => baza.kody[k][1]))]
    if (!kody.length) return otvet.replaceChildren(abzats('Такого кода в ТН ВЭД нет, проверьте цифры.', 'vazhno'))
    // вписали начало кода — группа, которая есть не у всех кодов с этим началом, касается только части товаров
    const z = znak(nomera.map(i => ({ ...baza.gruppy[i], chast: baza.gruppy[i].chast || !kody.every(k => baza.kody[k][1].includes(i)) })))
    const [pozitsiya, ...dalshe] = baza.kody[kody[0]][0].map(i => baza.stroki[i])
    otvet.replaceChildren(
      abzats('«Честный знак» ' + z.itog, 'itogo'),
      ...z.stroki.map(t => abzats(t)),
      ...(nomera.length ? [] : [abzats('В перечнях обязательной маркировки ' + (kody[1] ? 'этих кодов' : 'этого кода') + ' нет.')]),
      abzats(kod.replace(/^(....)(..?)?(..?.?)?(.)?$/, (_, ...c) => c.slice(0, 4).filter(Boolean).join(' ')) + ' — ' + (pozitsiya.length > 160 ? pozitsiya.slice(0, 160) + '…' : pozitsiya)
        + (kody[1] ? '' : dalshe.map(s => ' → ' + s).join('')), 'tihiy'),
      ...(kody[1] ? [abzats('Кодов с таким началом — ' + kody.length + '. Впишите все 10 цифр, ответ будет точнее.', 'tihiy')] : []))
  }

  forma.onsubmit = e => {
    e.preventDefault()
    const kod = forma.kod.value.replace(/\D/g, '')
    if (!kod || kod === location.hash.slice(1)) proverit(); else location.hash = kod  // код в адресе — ссылку на ответ можно послать
  }
  addEventListener('hashchange', otkryt)
  function otkryt() {
    if (!location.hash) return
    forma.kod.value = location.hash.slice(1)
    proverit()
  }
  otkryt()
}
