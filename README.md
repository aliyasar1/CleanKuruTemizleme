# Clean Kuru Temizleme & Terzi

Çengelköy'deki dükkanın web sitesi. Düz HTML, CSS ve JavaScript; derleme gerekmez.

- `index.html`: Türkçe sayfa
- `en/index.html`: İngilizce sayfa, elle düzenlenmez
- `sahne.js`: 3D vitrin, `site.js`: menü, servis fişi, sorular
- `yayin/`: aynı dosyaların elle yükleme için kopyası (depoya girmez)

Bir yazı değişince `araclar/ingilizce.py` içindeki sözlük güncellenir, sonra:

    python araclar/ingilizce.py

Bu komut İngilizce sayfayı ve `yayin/` klasörünü yeniler.
