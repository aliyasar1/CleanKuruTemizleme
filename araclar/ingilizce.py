"""index.html dosyasından en/index.html üretir ve yayin/ klasörünü günceller.
Türkçe sayfada bir yazı değişince: aşağıdaki sözlüğü güncelle, sonra  python araclar/ingilizce.py"""
import re, shutil, sys
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
S = {
'Çengelköy Kuru Temizleme ve Terzi | Clean, Üsküdar': 'Dry Cleaning & Tailor in Çengelköy, Istanbul | Clean',
"Çengelköy, Üsküdar'da kuru temizleme, ütü, terzi, lostra, perde ve halı yıkama. Ücretsiz servis. Her gün açık. 0546 422 05 15": 'Dry cleaning, ironing, tailoring, shoe care, curtain and carpet cleaning in Çengelköy, Üsküdar, Istanbul. Free pickup. Open every day.',
'Clean Kuru Temizleme & Terzi | Çengelköy': 'Clean Dry Cleaning & Tailor | Çengelköy, Istanbul',
'Kuru temizleme, ütü, terzi, lostra, perde ve halı yıkama. Ücretsiz servis.': 'Dry cleaning, ironing, tailoring, shoe care, curtain and carpet cleaning. Free pickup.',
'İçeriğe geç': 'Skip to content', 'Ana menü': 'Main menu', 'Hizmetler': 'Services', 'Servis': 'Pickup', 'İletişim': 'Contact', 'Menü': 'Menu',
"Çengelköy'de kuru temizleme ve terzi": 'Dry cleaning and tailor in Çengelköy',
'Kuru temizleme': 'Dry cleaning', 'Ütü': 'Ironing', 'Terzi': 'Tailoring', 'Lostra': 'Shoe care', 'Perde yıkama': 'Curtain cleaning', 'Halı yıkama': 'Carpet cleaning',
'Hassas kumaşa özenli bakım.': 'Careful with delicate fabrics.', 'Takım elbise · Gelinlik · Deri': 'Suits · Wedding dresses · Leather',
'Kırışıksız, giymeye hazır.': 'Crease-free and ready to wear.', 'Buharlı profesyonel ütü': 'Professional steam ironing',
'Üzerinize tam otursun.': 'Made to fit you.', 'Paça · Daraltma · Fermuar': 'Hems · Taking in · Zips',
'Ayakkabınız yeniden parlasın.': 'Bring back the shine.', 'Temizlik · Boya · Bakım': 'Cleaning · Dyeing · Care',
'Evinize ferah bir ışık.': 'Fresh light for your home.', 'Tül · Fon · Stor perde': 'Sheers · Drapes · Roller blinds',
'Kapınızdan alır, temiz getiririz.': 'Picked up dirty, brought back clean.', 'Alım · Yıkama · Teslim': 'Pickup · Cleaning · Delivery',
'Hemen ara': 'Call now', "WhatsApp'tan yaz": 'Message on WhatsApp', 'Hizmet seçin': 'Choose a service', 'Vitrini geç': 'Skip showcase',
'Hepsi tek adreste': 'All at one address',
"İhtiyacınız olanları işaretleyin, fişiniz hazırlansın. WhatsApp'tan ya da e-postayla gönderin, gelip alalım.": "Tick what you need and we'll fill in your ticket. Send it by WhatsApp or email and we'll come and collect.",
'Takım elbise, mont, kaban, gelinlik, deri, süet, şapka ve hassas kumaşlar. Organik kuru temizleme de yapıyoruz.': 'Suits, jackets, coats, wedding dresses, leather, suede, hats and delicate fabrics. Organic dry cleaning is also available.',
'Yorgan ve çamaşır': 'Duvets and laundry', 'Yorgan, nevresim ve günlük çamaşırlarınızın yıkanması.': 'Washing for duvets, bed linen and everyday laundry.',
'Gömlek, pantolon ve elbiseleriniz için buharlı profesyonel ütü.': 'Professional steam ironing for shirts, trousers and dresses.',
'Paça, daraltma, fermuar değişimi ve tadilat işleri.': 'Hems, taking in, zip replacement and alterations.',
'Ayakkabı ve botlarınız için temizlik, boya ve bakım.': 'Cleaning, dyeing and care for shoes and boots.',
'Tül, fon ve stor perdeleriniz temizlenip teslim edilir.': 'We clean your sheers, drapes and roller blinds and deliver them back.',
'Halılarınız servisimizle alınır, yıkanır ve geri getirilir.': 'We collect your carpets, wash them and bring them back.',
'Servis fişi': 'Pickup ticket', 'Tarih': 'Date', 'Henüz seçim yok': 'Nothing selected yet',
'Adınız': 'Your name', 'Adınız soyadınız': 'First and last name', 'Adresiniz': 'Your address', 'Mahalle, sokak, bina, daire': 'Area, street, building, flat',
'Ne zaman alalım?': 'When should we collect?', "Örn. yarın 18:00'den sonra": 'E.g. tomorrow after 18:00', 'Notunuz': 'Your note', 'Örn. 2 gömlek, 1 kaban': 'E.g. 2 shirts, 1 coat',
"Fişi WhatsApp'tan gönder": 'Send ticket on WhatsApp', 'E-posta ile gönder': 'Send by email', 'Servis ücretsizdir. Bilgileriniz sitede saklanmaz.': 'Pickup is free. Your details are not stored on this site.',
'Kapınızdan alıyoruz, ücretsiz': 'We collect from your door, free',
'Arayın ya da yazın': 'Call or message', 'Adresinizi ve size uygun saati söyleyin.': 'Tell us your address and a time that suits you.',
'Gelip alalım': 'We collect', 'Eşyalarınızı kapınızdan teslim alırız.': 'We pick up your items from your door.',
'Teslim edelim': 'We deliver', 'İşiniz bitince adresinize geri getiririz.': 'When they are ready, we bring them back to you.', 'Servis isteyin': 'Request a pickup',
"Çengelköy'deyiz": 'Find us in Çengelköy',
'Pazartesi': 'Monday', 'Salı': 'Tuesday', 'Çarşamba': 'Wednesday', 'Perşembe': 'Thursday', 'Cuma': 'Friday', 'Cumartesi': 'Saturday', 'Pazar': 'Sunday',
'Clean Kuru Temizleme haritadaki konumu': 'Clean on the map',
'Merak edilenler': 'Good to know', 'Konu seçin': 'Choose a topic', 'Cevabı burada yok mu?': "Can't find your answer?", "WhatsApp'tan sorun": 'Ask on WhatsApp',
'Servis ve sipariş': 'Pickup and orders', 'Bakım ipuçları': 'Care tips',
'Servis ücretli mi?': 'Is there a charge for pickup?', 'Hayır, servisimiz ücretsizdir.': 'No, our pickup service is free.',
'Nasıl servis isterim?': 'How do I request a pickup?', 'Yukarıdaki': 'Tick the services you need on the', 'servis fişinde': 'pickup ticket',
"istediğiniz hizmetleri işaretleyip WhatsApp'tan ya da e-postayla gönderin. İsterseniz 0546 422 05 15 numarasını da arayabilirsiniz. Adresinizi ve size uygun saati konuşalım, gelip alalım.": "above and send it by WhatsApp or email. You can also call +90 546 422 05 15. We'll agree on the address and time, then come and collect.",
'Dükkana kendim getirebilir miyim?': 'Can I drop my items off at the shop?', 'Elbette. Çengelköy, Albay Hüsamettin Ertürk Sk. 3/D adresindeyiz.': 'Of course. We are at Albay Hüsamettin Ertürk Sk. 3/D, Çengelköy.',
'Pazar günü açık mısınız?': 'Are you open on Sundays?', 'Evet, pazar günleri 10:00 – 20:00 arasında açığız. Diğer günler 08:00 – 21:00.': 'Yes, we are open 10:00 – 20:00 on Sundays and 08:00 – 21:00 on all other days.',
'Fiyat nasıl öğrenirim?': 'How do I get a price?', "Fiyat, parçaya ve yapılacak işe göre değişir. Bizi arayın ya da WhatsApp'tan parçanın fotoğrafını gönderin, bilgi verelim.": "Prices depend on the item and the work needed. Call us or send a photo of the item on WhatsApp and we'll let you know.",
'Hangi hizmetleri veriyorsunuz?': 'Which services do you offer?', 'Kuru temizleme, ütü, terzi, lostra, perde ve halı yıkama. Ayrıca gelinlik, deri, süet, şapka, yorgan, nevresim ve çamaşır temizliği yapıyoruz.': 'Dry cleaning, ironing, tailoring, shoe care, curtain and carpet cleaning. We also clean wedding dresses, leather, suede, hats, duvets, bed linen and laundry.',
'Gelinlik, deri ve süet temizliyor musunuz?': 'Do you clean wedding dresses, leather and suede?', "Evet. Kumaşın türünü ve varsa lekeleri görebilmemiz için önce WhatsApp'tan fotoğraf gönderebilir ya da parçayı dükkana getirebilirsiniz.": 'Yes. Send us a photo on WhatsApp first or bring the item to the shop, so we can check the fabric and any stains.',
'Yorgan, nevresim ve çamaşır alıyor musunuz?': 'Do you take duvets, bed linen and laundry?', 'Evet, üçünü de yıkıyoruz. Fişte “Yorgan ve çamaşır” seçeneğini işaretleyip notunuza ne göndereceğinizi yazın.': 'Yes, we wash all three. Tick “Duvets and laundry” on the ticket and tell us in the note what you are sending.',
'Kuru temizleme nedir, normal yıkamadan farkı ne?': 'What is dry cleaning and how is it different from washing?', 'Kuru temizlemede kumaş su yerine özel bir temizleme sıvısıyla temizlenir. Bu yüzden suda çekebilen, formu bozulabilen takım elbise, kaban ve hassas kumaşlar için tercih edilir.': 'Dry cleaning uses a special cleaning fluid instead of water. That makes it a good choice for suits, coats and delicate fabrics that could shrink or lose their shape in water.',
'Terzide neler yapılıyor?': 'What does the tailor do?',
'Temizlik ve tadilatı aynı anda verebilir miyim?': 'Can I order cleaning and alterations together?', 'Evet, ikisi de bizde yapılıyor. Fişte iki hizmeti birden işaretleyip notunuza ne istediğinizi yazmanız yeterli.': 'Yes, we do both. Tick both services on the ticket and write what you need in the note.',
'Kıyafetimin kuru temizlemelik olduğunu nasıl anlarım?': 'How do I know if a garment can be dry cleaned?', 'Bakım etiketine bakın. Daire işareti kuru temizlemeye uygun olduğunu, üzeri çarpılı daire ise uygun olmadığını gösterir. Emin olamazsanız etiketin fotoğrafını bize gönderin.': 'Check the care label. A circle means it can be dry cleaned; a crossed-out circle means it cannot. If you are not sure, send us a photo of the label.',
'Leke olunca ne yapmalıyım?': 'What should I do about a stain?', 'Ovalamayın ve sıcak su kullanmayın, leke kumaşa yerleşebilir. Temiz bir bezle hafifçe bastırıp fazlasını alın, bekletmeden getirin. Lekenin ne olduğunu söylemeniz işimizi kolaylaştırır.': "Don't rub it or use hot water, as that can set the stain. Blot it gently with a clean cloth and bring it in soon. It helps if you tell us what caused it.",
'Eşyamı vermeden önce ne yapmalıyım?': 'What should I do before handing over my items?', 'Ceplerini boşaltın, broş gibi takıları çıkarın. Leke, sökük ya da eksik düğme varsa bize gösterin ya da fişteki nota yazın.': 'Empty the pockets and remove brooches or pins. Show us any stains, loose seams or missing buttons, or mention them in the ticket note.',
'Temizlenen kıyafeti nasıl saklamalıyım?': 'How should I store cleaned clothes?', 'Naylon kılıfını çıkarıp havalanan bir dolapta, omzuna uygun bir askıda saklayın. Naylon içinde uzun süre kalan kumaş nem tutabilir.': 'Take off the plastic cover and keep the garment in an airy wardrobe on a hanger that fits its shoulders. Fabric left in plastic for a long time can trap moisture.',
'Temiz, ütülü, kapınızda.': 'Clean, pressed, at your door.', "Instagram'da takip edin": 'Follow us on Instagram', "TikTok'ta takip edin": 'Follow us on TikTok', 'Ara': 'Call', 'Yol tarifi': 'Directions',
}
# Çevrilmeden kalması gerekenler: marka adı, adres, telefon, saatler
AYNI = {'Instagram: @cleankurutemizleme', 'TikTok: @cleankurutemizleme', 'EN', 'English', 'Clean', 'WhatsApp', 'Kuru Temizleme &amp; Terzi', 'Çengelköy, Albay Hüsamettin Ertürk Sk. 3/D', '34680 Üsküdar / İstanbul', 'Clean Kuru Temizleme &amp; Terzi · Albay Hüsamettin Ertürk Sk. 3/D, Çengelköy', 'iletisim@cleankurutemizleme.com', '© 2026 Clean Kuru Temizleme &amp; Terzi ·', 'Powered by YGE Studio'}
h = (KOK / 'index.html').read_text(encoding='utf-8')
eksik, kullanilan = [], set()
def cevir(m):
    ham = m.group(2); t = ham.strip()
    if not re.search(r'[^\W\d_]', t) or t in AYNI: return m.group(0)
    if t not in S: eksik.append(t); return m.group(0)
    kullanilan.add(t); return m.group(1) + ham.replace(t, S[t].replace('&', '&amp;')) + m.group(3)
bas, govde = h.split('</head>', 1)
govde, son = govde.split('<script type="importmap">', 1)
bas = re.sub(r'(<title>)(.*?)(</title>)', cevir, bas)
bas = re.sub(r'((?:name="description"|og:title"|og:description") content=")(.*?)(">)', cevir, bas)
govde = re.sub(r'(>)([^<>]+)(<)', cevir, govde)
govde = re.sub(r'((?: placeholder| aria-label| title)=")([^"]*)(")', cevir, govde)
def yer(metin, a, b):
    if metin.count(a) < 1: sys.exit('Bulunamadı: ' + a)
    return metin.replace(a, b)
bas = yer(bas, '<html lang="tr">', '<html lang="en">')
bas = yer(bas, '<link rel="canonical" href="https://cleankurutemizleme.com/">', '<link rel="canonical" href="https://cleankurutemizleme.com/en/">')
bas = yer(bas, 'og:url" content="https://cleankurutemizleme.com/"', 'og:url" content="https://cleankurutemizleme.com/en/"')
bas = yer(bas, 'og:locale" content="tr_TR"', 'og:locale" content="en_GB"')
bas = yer(bas, "Çengelköy'de kuru temizleme, ütü, terzi, lostra, perde ve halı yıkama. Ücretsiz servis.", 'Dry cleaning, ironing, tailoring, shoe care, curtain and carpet cleaning in Çengelköy. Free pickup.')
bas = re.sub(r'<script id="dil-sec">.*?</script>\n', '', bas, flags=re.S)
govde = yer(govde, '<a class="dil" href="en/" lang="en" hreflang="en" data-dil="en" aria-label="English">EN</a>', '<a class="dil" href="../" lang="tr" hreflang="tr" data-dil="tr" aria-label="Türkçe">TR</a>')
govde = yer(govde, 'text=Merhaba%2C%20servis%20istiyorum.', 'text=Hello%2C%20I%20would%20like%20to%20request%20a%20pickup.')
govde = yer(govde, 'text=Merhaba%2C%20bir%20sorum%20var.', 'text=Hello%2C%20I%20have%20a%20question.')
govde = yer(govde, '&hl=tr&', '&hl=en&')
tum = re.sub(r'((?:href|src)=")(style\.css|site\.js|sahne\.js|logo\.png|favicon\.png|apple-touch-icon\.png)"', r'\1../\2"', bas + '</head>' + govde + '<script type="importmap">' + son)
if eksik: sys.exit('Çevirisi olmayan yazılar:\n- ' + '\n- '.join(eksik))
for k in S.keys() - kullanilan: print('Sözlükte artık kullanılmayan:', k)
for hedef in (KOK / 'en', KOK / 'yayin' / 'en'):
    hedef.mkdir(parents=True, exist_ok=True); (hedef / 'index.html').write_text(tum, encoding='utf-8')
for f in ('index.html', 'style.css', 'site.js', 'sahne.js', 'logo.png', 'favicon.png', 'apple-touch-icon.png', 'paylasim.jpg', 'robots.txt', 'sitemap.xml', 'googleab213c15b83728f1.html'):
    shutil.copy2(KOK / f, KOK / 'yayin' / f)
print('Tamam: en/index.html ve yayin/ güncellendi')
