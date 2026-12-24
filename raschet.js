// Расчёт на странице товара. Тот же счёт, что в schet.py, колонка «Официально»; сверяет их stranitsy_test.py.
// KODY (ставки кодов этой страницы) и KURS (Банк России) вписывает в страницу stranitsy.py.
const SBOR = [[200000, 1231], [450000, 2462], [1200000, 4924], [2700000, 13541], [4200000, 18465], [5500000, 21344], [10000000, 49240], [Infinity, 73860]]

function raschet(z, k, kurs) {  // рубли за всю партию
  const ves = z.ves * z.sht, doroga = ves * z.perevozka
  const stoimost = z.yuan * z.sht * kurs.CNY + doroga  // таможенная: берём всю дорогу, хотя считают до границы
  const poTsene = stoimost * k.protsent / 100, poEdinitsam = k.evro * kurs.EUR * (k.kg ? ves : z.sht)
  const poshlina = k.max ? Math.max(poTsene, poEdinitsam) : poTsene + poEdinitsam
  const stroki = [
    ['Товар', z.yuan * z.kurs * z.sht], ['Перевозка', doroga], ['Пошлина, ' + k.stavka, poshlina], ['НДС на ввозе', (stoimost + poshlina) * z.nds / 100],
    ['Таможенный сбор', k.sbor || SBOR.find(s => stoimost <= s[0])[1]], ['Технологический сбор с 27.12.2026', k.teh * z.sht], ['Декларация и брокер', z.deklaratsiya],
    ['Маркировка', z.znak && (z.znak + z.nakleyka) * z.sht]]
  const sebestoimost = stroki.reduce((summa, s) => summa + s[1], 0), komissiya = z.tsena * z.sht * z.komissiya / 100
  return { stroki, sebestoimost, komissiya, ostatok: z.tsena * z.sht - komissiya - sebestoimost }
}

if (typeof document === 'undefined') module.exports = raschet
else {
  const blok = document.getElementById('raschet'), zagolovok = blok.querySelector('h2'), forma = document.getElementById('dengi'), schet = document.getElementById('schet')
  const el = (tag, svoistva = {}, ...deti) => { const e = Object.assign(document.createElement(tag), svoistva); e.append(...deti); return e }
  const rub = n => Math.round(n) ? new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(n) + ' ₽' : '—'

  function schitat() {
    const z = Object.fromEntries([...forma.elements].filter(p => p.name).map(p => [p.name, Math.max(0, +p.value.replace(/\s/g, '').replace(',', '.') || 0)]))
    const net = [['yuan', 'цену в Китае'], ['ves', 'вес'], ['sht', 'количество']].filter(p => !z[p[0]]).map(p => p[1])
    if (net.length) return schet.replaceChildren(el('p', { className: 'tihiy', style: 'margin-top:16px', textContent: 'Впишите ' + net.join(', ') + ', и появится расчёт.' }))
    const o = raschet(z, KODY[zagolovok.id], KURS)
    const ryad = (imya, summa, klass = '') => el('tr', { className: klass }, el('th', { scope: 'row', textContent: imya }),
      ...[summa / z.sht, summa].map(n => el('td', { className: n < 0 ? 'minus' : '', textContent: rub(n) })))
    const telo = el('tbody', {}, ...o.stroki.filter(s => s[1] || s[0].startsWith('Пошлина')).map(s => ryad(...s)), ryad('Себестоимость', o.sebestoimost, 'itog'))
    if (z.tsena) telo.append(ryad('Комиссия площадки', o.komissiya), ryad('Остаётся', o.ostatok, 'itog'))
    schet.replaceChildren(
      el('table', {}, el('thead', {}, el('tr', {}, ...['Официальный ввоз', 'На штуку', 'На партию'].map(t => el('th', { scope: 'col', textContent: t })))), telo),
      el('p', { className: 'tihiy', style: 'margin-top:12px', textContent: 'Без налога с продаж, рекламы, возвратов, экосбора и сертификатов. НДС на ввозе посчитан как расход. Таможенный сбор — ставки 2026 года.' }))
  }

  function otkryt() {  // код — в адресе страницы, после решётки
    const kod = location.hash.slice(1)
    blok.hidden = !KODY[kod]
    if (blok.hidden) return
    zagolovok.id = kod  // нажали тот же код ещё раз — браузер сам прокрутит сюда
    zagolovok.textContent = 'Расчёт для кода ' + kod.replace(/(....)(..)(...)(.)/, '$1 $2 $3 $4')
    const { znak } = KODY[kod]  // день, с которого маркируют весь код; sv пишет сегодня как 2026-12-22
    forma.znak.selectedIndex = +!!(znak && znak <= new Date().toLocaleDateString('sv'))
    schitat()
    zagolovok.scrollIntoView()
  }
  addEventListener('hashchange', otkryt)
  forma.oninput = schitat
  forma.onsubmit = e => e.preventDefault()
  otkryt()
}
