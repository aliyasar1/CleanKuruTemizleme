// Menü, servis fişi ve bugünün çalışma saati
(function () {
  const en = document.documentElement.lang === 'en';
  const L = en
    ? { menu: 'Menu', kapat: 'Close', bos: 'Nothing selected yet', gonder: 'Send ticket', selam: 'Hello, I would like to request a pickup.', konu: 'Pickup request', yerel: 'en-GB' }
    : { menu: 'Menü', kapat: 'Kapat', bos: 'Henüz seçim yok', gonder: 'Fişi gönder', selam: 'Merhaba, servis istiyorum.', konu: 'Servis talebi', yerel: 'tr-TR' };
  document.querySelector('.dil').addEventListener('click', (e) => {
    try { localStorage.setItem('dil', e.currentTarget.dataset.dil); } catch (err) {}
  });

  const gun = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })).getDay();
  const satir = document.querySelector('#hours tr[data-day="' + gun + '"]');
  if (satir) satir.className = 'today';

  // Telefon menüsü
  const dugme = document.querySelector('.menu'), nav = document.querySelector('nav');
  const ac = (acik) => {
    document.body.classList.toggle('menu-acik', acik);
    dugme.setAttribute('aria-expanded', acik);
    dugme.textContent = acik ? L.kapat : L.menu;
  };
  dugme.addEventListener('click', () => {
    const acik = !document.body.classList.contains('menu-acik');
    ac(acik);
    if (acik) nav.querySelector('a').focus();
  });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) ac(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-acik')) { ac(false); dugme.focus(); } });

  // Merak edilenler: konu düğmeleri (JavaScript yoksa bütün sorular görünür)
  const gruplar = [...document.querySelectorAll('.grup')], konular = document.querySelector('.konular');
  const goster = (i) => {
    gruplar.forEach((g, k) => { g.hidden = k !== i; });
    [...konular.children].forEach((d, k) => d.setAttribute('aria-pressed', k === i));
    gruplar[i].querySelector('details').open = true;
  };
  gruplar.forEach((g, i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.textContent = g.querySelector('h3').textContent;
    d.addEventListener('click', () => goster(i));
    konular.append(d);
  });
  konular.hidden = false;
  document.querySelector('.sorular').classList.add('sekmeli');
  goster(0);

  // Servis fişi: seçilenler WhatsApp mesajına dönüşür, siteye hiçbir şey kaydedilmez
  const kutular = [...document.querySelectorAll('.rows input')];
  const alan = Object.fromEntries(['ad', 'adres', 'zaman', 'not'].map((i) => [i, document.getElementById(i)]));
  const liste = document.querySelector('.fis ul'), bar = document.querySelector('.bar [data-wa]');
  document.querySelector('.fis time').textContent = new Date().toLocaleDateString(L.yerel, { timeZone: 'Europe/Istanbul' });
  function yaz() {
    const isaretli = kutular.filter((k) => k.checked), ad = isaretli.map((k) => k.labels[0].textContent);
    const sec = isaretli.map((k) => k.value); // personel için her zaman Türkçe
    liste.replaceChildren(...(ad.length ? ad : [L.bos]).map((s) => {
      const li = document.createElement('li'); li.textContent = s; if (!ad.length) li.className = 'bos'; return li;
    }));
    // Mesajı müşteri kendi numarasından gönderir, bu yüzden onun ağzından yazılır.
    // Yıldızlar WhatsApp'ta kalın yazıya döner.
    const v = Object.fromEntries(Object.entries(alan).map(([k, e]) => [k, e.value.replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim()]));
    const dolu = sec.length || Object.values(v).some(Boolean);
    const eksik = [!v.adres && 'adresimi', !v.zaman && 'uygun olduğum saati'].filter(Boolean).join(' ve ');
    const bilgi = [v.ad && '*Adım:* ' + v.ad, v.adres && '*Adresim:* ' + v.adres, v.zaman && '*Uygun olduğum zaman:* ' + v.zaman].filter(Boolean);
    const m = !dolu ? [L.selam] : [
      ...(en ? ['Hello, I speak English.'] : []),
      'Merhaba, web sitenizden yazıyorum. Eşyalarımı kapımdan almanızı rica ediyorum.',
      ...(bilgi.length ? ['', ...bilgi] : []),
      ...(sec.length ? ['', '*Yaptırmak istediklerim:*', ...sec.map((s) => '• ' + s)] : []),
      ...(v.not ? ['', '*Notum:* ' + v.not] : []),
      '',
      ...(eksik ? [eksik[0].toLocaleUpperCase('tr') + eksik.slice(1) + ' buradan yazacağım.'] : []),
      'Teşekkürler.',
    ];
    document.querySelectorAll('[data-wa]').forEach((a) => { a.href = 'https://wa.me/905464220515?text=' + encodeURIComponent(m.join('\n')); });
    // E-postada kalın yazı olmadığı için yıldızlar atılır
    const konu = !dolu ? L.konu : 'Servis talebi' + (v.ad ? ' - ' + v.ad : '');
    document.querySelector('[data-posta]').href = 'mailto:iletisim@cleankurutemizleme.com?subject=' + encodeURIComponent(konu) + '&body=' + encodeURIComponent(m.join('\r\n').replace(/\*/g, ''));
    bar.textContent = sec.length ? L.gonder + ' (' + sec.length + ')' : 'WhatsApp';
  }
  kutular.forEach((k) => k.addEventListener('change', yaz));
  Object.values(alan).forEach((e) => e.addEventListener('input', yaz));
  yaz();
})();
