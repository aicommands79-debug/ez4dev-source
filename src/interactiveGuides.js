export const interactiveGuides = {
  'easing-editor': {
    en: {
      steps: [
        'Pick a preset and press Play. The horizontal axis shows elapsed time and the vertical axis shows animation progress.',
        'Drag either numbered point or type X1, Y1, X2 and Y2. Try raising Y1 above 1 to make the motion overshoot its target.',
        'Adjust the preview duration between 50 and 5,000 ms. Copy the cubic-bezier() value into your CSS transition or animation.',
      ],
      keys: [['← ↑ ↓ →', 'Move the focused point by 0.01'], ['Shift + ← ↑ ↓ →', 'Move the point by 0.1'], ['Enter', 'Jump from a point to its X field']],
      faq: [
        ['Why are the X values limited?', 'CSS requires both time coordinates to stay between 0 and 1. The editor accepts Y values from −2 to 3 for anticipation and overshoot.'],
        ['Does Copy CSS include the duration?', 'It copies the timing function. Set transition-duration or animation-duration separately to reuse the same curve at different speeds.'],
      ],
    },
    tr: {
      steps: [
        'Hazır bir eğri seçip Oynat düğmesine basın. Yatay eksen geçen zamanı, dikey eksen animasyonun ilerlemesini gösterir.',
        'Numaralı noktaları sürükleyin veya X1, Y1, X2 ve Y2 değerlerini girin. Hareketin hedefi aşması için Y1 değerini 1’in üzerine çıkarmayı deneyin.',
        'Önizleme süresini 50 ile 5.000 ms arasında ayarlayın. CSS kopyala ile cubic-bezier() değerini alıp geçişinizde veya animasyonunuzda kullanın.',
      ],
      keys: [['← ↑ ↓ →', 'Odaktaki noktayı 0,01 birim taşı'], ['Shift + ← ↑ ↓ →', 'Noktayı 0,1 birim taşı'], ['Enter', 'Noktadan X alanına geç']],
      faq: [
        ['X değerleri neden sınırlı?', 'CSS her iki zaman koordinatının da 0 ile 1 arasında olmasını gerektirir. Editör, ters yönde başlangıç ve hedef aşımı için −2 ile 3 arasında Y değerleri kabul eder.'],
        ['CSS kopyala süreyi de alır mı?', 'Düğme zamanlama işlevini kopyalar. Aynı eğriyi farklı hızlarda kullanmak için transition-duration veya animation-duration değerini ayrıca ayarlayın.'],
      ],
    },
  },
  'audio-trimmer': {
    en: {
      steps: [
        'Open a mono or stereo sound file, or try the two-second sample.',
        'Drag the brackets on the waveform or enter Start and End in milliseconds. For a one-second clip, try 500 and 1500 ms on the sample.',
        'Enable Loop and press Play to hear the join. Fine-tune the selection and download it as a 16-bit PCM WAV.',
      ],
      keys: [['← / →', 'Move the focused bracket by 1 ms'], ['Shift + ← / →', 'Move the bracket by 10 ms'], ['Page Up / Down', 'Move the bracket by 100 ms']],
      faq: [
        ['Which files can I open?', 'Use a format your browser can decode, such as WAV or MP3. The file limit is 24 MiB and the duration limit is five minutes.'],
        ['Why does the loop click?', 'A sudden jump between the last and first samples can cause a click. Zoom in and move each bracket toward a quiet point with a similar waveform height.'],
      ],
    },
    tr: {
      steps: [
        'Mono veya stereo bir ses dosyası açın ya da iki saniyelik örneği deneyin.',
        'Dalga üzerindeki ayraçları sürükleyin veya Başlangıç ve Bitiş değerlerini milisaniye olarak girin. Örnekte bir saniyelik bölüm için 500 ve 1500 ms değerlerini deneyin.',
        'Birleşim noktasını dinlemek için Döngü seçeneğini açıp Oynat düğmesine basın. Seçimi düzenleyip 16 bit PCM WAV olarak indirin.',
      ],
      keys: [['← / →', 'Odaktaki ayracı 1 ms kaydır'], ['Shift + ← / →', 'Ayracı 10 ms kaydır'], ['Page Up / Down', 'Ayracı 100 ms kaydır']],
      faq: [
        ['Hangi dosyaları açabilirim?', 'Tarayıcınızın çözebildiği WAV veya MP3 gibi bir biçim kullanın. Dosya boyutu en fazla 24 MiB, süre en fazla beş dakika olabilir.'],
        ['Döngüde neden tık sesi duyuyorum?', 'Son ve ilk ses örneği arasındaki ani fark tık sesine yol açabilir. Yakınlaştırıp ayraçları dalga yüksekliklerinin benzer olduğu sessiz noktalara taşıyın.'],
      ],
    },
  },
  'tiled-inspector': {
    en: {
      steps: [
        'Open a Tiled JSON map (.tmj or .json) with tile data stored as arrays or uncompressed Base64.',
        'Choose a layer to isolate its tiles or objects. The schematic uses tile coordinates. Green marks objects and red marks invalid global tile IDs (GIDs).',
        'Expand Object positions or inspect the first invalid references. Download the JSON report for a summary of all layers.',
      ],
      keys: [['↑ / ↓', 'Choose a layer in the layer list'], ['Space', 'Toggle the focused Grid button'], ['Enter', 'Expand or collapse the focused object list']],
      faq: [
        ['Why are the tile images missing?', 'The schematic shows tile IDs and object locations. External tilesets and textures stay unloaded. Without a tile count, the inspector cannot check the upper bound of a tileset.'],
        ['How large can a map be?', 'Open maps up to 8 MiB with up to one million cells, 512 layers and 10,000 objects. Groups and chunks with negative coordinates are supported.'],
      ],
    },
    tr: {
      steps: [
        'Karo verileri dizi veya sıkıştırılmamış Base64 biçiminde kayıtlı bir Tiled JSON haritası (.tmj veya .json) açın.',
        'Karoları veya nesneleri ayrı incelemek için bir katman seçin. Şema karo koordinatlarını kullanır. Yeşil nesneleri, kırmızı geçersiz genel karo kimliklerini (GID) gösterir.',
        'Nesne konumlarını açın veya ilk geçersiz başvuruları inceleyin. Tüm katmanların özeti için JSON raporunu indirin.',
      ],
      keys: [['↑ / ↓', 'Katman listesinden seçim yap'], ['Boşluk', 'Odaktaki Izgara düğmesini aç veya kapat'], ['Enter', 'Odaktaki nesne listesini aç veya kapat']],
      faq: [
        ['Karo görselleri neden görünmüyor?', 'Şema karo kimliklerini ve nesne konumlarını gösterir. Harici karo kümeleri ve dokular yüklenmez. Karo sayısı eksikse kümenin üst sınırı denetlenemez.'],
        ['Harita ne kadar büyük olabilir?', 'En fazla 8 MiB, bir milyon hücre, 512 katman ve 10.000 nesne desteklenir. Grupları ve negatif koordinatlı harita parçalarını da inceleyebilirsiniz.'],
      ],
    },
  },
  'qr-generator': {
    en: {
      steps: [
        'Enter text or a complete URL including https://. The QR preview updates as you type.',
        'Choose an error correction level. Adjust the pixels per module and leave at least four blank modules around the code.',
        'Download PNG for a fixed pixel size or SVG for scaling. Scan the result at its intended display or print size before sharing.',
      ],
      keys: [['← / →', 'Change the focused pixel slider by one step'], ['Home / End', 'Set the slider to 1 or 16 pixels per module'], ['Space', 'Select the focused error correction level']],
      faq: [
        ['Why does my text exceed capacity?', 'Longer messages and some Unicode characters need more space. Shorten the text or reduce error correction from H toward L.'],
        ['Why keep a white margin?', 'The quiet zone helps scanners distinguish the code from surrounding graphics. Keep it intact when cropping or placing the image.'],
      ],
    },
    tr: {
      steps: [
        'Bir metin veya https:// ile başlayan tam bir URL girin. QR önizlemesi siz yazarken güncellenir.',
        'Hata düzeltme seviyesini seçin. Modül başına piksel sayısını ayarlayın ve kodun çevresinde en az dört modül boşluk bırakın.',
        'Sabit piksel boyutu için PNG, ölçeklendirmek için SVG indirin. Paylaşmadan önce kodu ekranda veya baskıda kullanacağınız boyutta okutun.',
      ],
      keys: [['← / →', 'Odaktaki piksel çubuğunu bir adım değiştir'], ['Home / End', 'Modül başına piksel sayısını 1 veya 16 yap'], ['Boşluk', 'Odaktaki hata düzeltme seviyesini seç']],
      faq: [
        ['Metnim neden kapasiteyi aşıyor?', 'Uzun metinler ve bazı Unicode karakterleri daha fazla yer kaplar. Metni kısaltın veya hata düzeltme seviyesini H’den L’ye doğru azaltın.'],
        ['Beyaz kenar boşluğu neden gerekli?', 'Boşluk, okuyucunun kodu çevresindeki grafiklerden ayırmasına yardımcı olur. Görseli kırparken veya yerleştirirken bu alanı koruyun.'],
      ],
    },
  },
}
