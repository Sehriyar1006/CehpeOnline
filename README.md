# Cephe Online (Netlify sürümü)

Sunucu tabanlı çok oyunculu strateji oyunu. Oyun kuralları `lib/engine.mjs` içinde **sunucuda** çalışır,
tarayıcı yalnızca işlem talebi gönderir. Oyun durumu Netlify Blobs'ta saklanır.

## Kurulum (Git ya da CLI ile; sürükle-bırak fonksiyonları çalıştırmaz)
1. Bu klasörü bir GitHub deposuna yükle, Netlify'da "Add new site > Import from Git" ile bağla.
   Build komutu boş, publish dizini `public` (netlify.toml bunu zaten tanımlıyor).
   Ya da: `npm i -g netlify-cli && npm install && netlify login && netlify deploy --prod`
2. Önce yerelde dene: `npm install && npx netlify dev` -> http://localhost:8888
3. Ortam değişkeni gerekmez. Blobs, Netlify'da otomatik yapılandırılır.
4. Testler: `npm test` (motor birim testleri)

## Mimari
- `public/index.html`: istemci (harita, yakınlaştırma/kaydırma, paneller). 1,5 sn'de bir sunucudan durum çeker.
- `netlify/functions/api.mjs`: `/api?op=create|join|start|state|act`. Her istek odayı yükler, sunucu saatine göre
  oyunu ilerletir (çevrimdışıyken de), işlemi doğrular, koşullu yazma (`onlyIfMatch`) ile kaydeder.
- İşlem kimliği (`a.id`) oyuncu başına saklanır: aynı işlem iki kez uygulanmaz.
- Oyuncu belirteci (token) tarayıcıda saklanır: bağlantı koparsa aynı oyuncu olarak geri dönülür.

## Test raporu
Çalıştırılan: 30 motor testi (`npm test`) + 13 API uçtan uca testi (sahte Blobs deposuyla, geçici ortamda). Hepsi geçti.
Motor testleri: harita boyutu, RLE kayıt, kapasite/üretim hızı ayrımı, şehir kaybı, yükseltme maliyeti, çift işlem engeli,
filo seviye 1/2/5/10 füze sayısı, yetersiz stok, SAM 2 hak + dolum, fabrika (ham madde yokken durma, gelir),
müttefik limanla ticaret ve liman sahibine ücret. Ağır durumda ölçüm: tik başına ~1,6 ms, kayıt ~6 KB.

## Test edilmedi / bilinen sınırlar
- Gerçek Netlify ortamında ve gerçek tarayıcıda/cihazlarda çalıştırılmadı. Blobs API'si (onlyIfMatch, consistency)
  paketin tip tanımlarıyla doğrulandı, canlıda denenmedi. İstemci arayüzü yalnızca sözdizimi açısından kontrol edildi.
- WebSocket yok: Netlify Functions kalıcı bağlantıyı desteklemiyor. "Gerçek zamanlı" = 1,5 sn yoklama (polling).
  Çok istek yapar, ücretsiz kotayı hızlı tüketebilir.
- Harita 10x alan (444x284) ve aynı tohumla eski kıtaları korur ama gerçek dünya ülkeleri/koordinatları yoktur (rastgele harita).
- Gemi geliştirme (nakliye gemisi seviyesi) yok. "Filo" kıyıya kurulan, füze atan bir yapıdır. SAM yalnızca nükleerleri durdurur.
- Ticaret: yalnızca kendi ve müttefik limanları arasında; maliyet = liman sahibine 0,3 altın/birim, süre modellenmedi.
- Bir istekte en fazla 20 dakikalık çevrimdışı ilerleme hesaplanır. Denge (maliyetler, hızlar) oynanarak ayarlanmadı.
- Botlar basit: saldırır ve şehir kurar; fabrika, filo, SAM kullanmaz.
