export const mediaGuides = {
  'sprite-atlas': {
    en: {
      steps: [
        'Select up to 256 sprites or drop the files into the workbench. Add more files or remove individual frames from the list.',
        'Set the transparent padding around each sprite. Enable power-of-two dimensions if your engine requires texture sizes such as 256 × 512.',
        'Download atlas.png and atlas.json together. If you change the layout, download both files again to keep their coordinates in sync.',
      ],
      keys: [['S', 'Download the atlas PNG from the focused preview'], ['← / →', 'Adjust the focused padding slider by one pixel']],
      faq: [
        ['How do I read a frame?', 'Look up the filename under frames. Its frame object gives x and y from the top-left corner of the atlas, plus width w and height h in pixels. Padding is excluded.'],
        ['Why is export unavailable?', 'The atlas can be up to 16 megapixels with up to 8,192 pixels on either side. Reduce the padding, turn off power-of-two sizing or remove sprites.'],
      ],
    },
    tr: {
      steps: [
        'En fazla 256 sprite seçin veya dosyaları çalışma alanına bırakın. Yeni dosya ekleyebilir ya da listeden tek tek kare kaldırabilirsiniz.',
        'Her sprite’ın çevresindeki saydam boşluğu ayarlayın. Oyun motorunuz 256 × 512 gibi ölçüler gerektiriyorsa ikinin kuvveti boyutları seçin.',
        'atlas.png ve atlas.json dosyalarını birlikte indirin. Düzeni değiştirirseniz koordinatların eşleşmesi için iki dosyayı da yeniden indirin.',
      ],
      keys: [['S', 'Önizleme odaktayken atlası PNG olarak indir'], ['← / →', 'Odaktaki kenar boşluğu çubuğunu bir piksel değiştir']],
      faq: [
        ['Kare koordinatlarını nasıl okurum?', 'frames altında dosya adını bulun. frame nesnesinde x ve y atlasın sol üst köşesine göre konumu, w genişliği, h yüksekliği piksel cinsinden verir. Kenar boşluğu bu ölçülere dahil değildir.'],
        ['Neden indiremiyorum?', 'Atlas en fazla 16 megapiksel, her kenar en fazla 8.192 piksel olabilir. Kenar boşluğunu azaltın, ikinin kuvveti boyutlar seçeneğini kapatın veya birkaç sprite kaldırın.'],
      ],
    },
  },
  'image-converter': {
    en: {
      steps: [
        'Choose an image and select PNG, JPEG, WebP or AVIF as the output format.',
        'Enter the width or height in pixels. The other dimension follows the source aspect ratio. For JPEG, WebP and AVIF, adjust quality from 1 to 100.',
        'Switch between Original and Converted to inspect edges and fine details. Compare the file sizes and download the converted image.',
      ],
      keys: [['S', 'Download the converted image from the focused preview'], ['← / →', 'Adjust the focused quality slider by one step']],
      faq: [
        ['Which formats keep transparency?', 'PNG, WebP and AVIF support transparency. JPEG fills transparent areas with white. Animated inputs produce a single still image.'],
        ['Why did the dimensions change?', 'The converter fits large sources within 16 megapixels and 8,192 pixels per side. Compare the source dimensions with the width and height fields before saving.'],
      ],
    },
    tr: {
      steps: [
        'Bir görsel seçin. Çıktı biçimini PNG, JPEG, WebP veya AVIF olarak ayarlayın.',
        'Genişliği veya yüksekliği piksel olarak girin. Diğer ölçü en boy oranına göre hesaplanır. JPEG, WebP ve AVIF için kaliteyi 1 ile 100 arasında ayarlayın.',
        'Kenarları ve ince ayrıntıları incelemek için Orijinal ile Dönüştürülen arasında geçiş yapın. Dosya boyutlarını karşılaştırıp çıktıyı indirin.',
      ],
      keys: [['S', 'Önizleme odaktayken dönüştürülen görseli indir'], ['← / →', 'Odaktaki kalite çubuğunu bir adım değiştir']],
      faq: [
        ['Hangi biçimler saydamlığı korur?', 'PNG, WebP ve AVIF saydamlığı destekler. JPEG saydam alanları beyazla doldurur. Hareketli görsellerden tek bir sabit kare çıkar.'],
        ['Boyutlar neden değişti?', 'Araç büyük görselleri en fazla 16 megapiksel ve kenar başına 8.192 piksel olacak şekilde küçültür. İndirmeden önce kaynak ölçülerini genişlik ve yükseklik alanlarıyla karşılaştırın.'],
      ],
    },
  },
  'svg-optimizer': {
    en: {
      steps: [
        'Choose an SVG file up to 2 MiB or paste its markup into SVG source.',
        'Set decimal precision from 0 to 8. Try multiple passes to simplify the drawing further and compare the byte counts.',
        'Zoom in on curves, strokes and lettering. Increase precision if the shapes change, then copy the optimized markup or download the SVG.',
      ],
      keys: [['S', 'Download the optimized SVG from the focused preview'], ['↑ / ↓', 'Adjust the focused decimal precision field']],
      faq: [
        ['Why does the preview look different?', 'Rounding coordinates can change small shapes. The optimizer also removes scripts and foreignObject elements. Use the original if the drawing depends on them.'],
        ['Why was my SVG rejected?', 'Check for unclosed tags, external resources and custom XML entities. Keep definitions inside the SVG and refer to them with local IDs such as #shape.'],
      ],
    },
    tr: {
      steps: [
        'En fazla 2 MiB boyutunda bir SVG dosyası seçin veya kodu SVG kaynak kodu alanına yapıştırın.',
        'Ondalık basamak sayısını 0 ile 8 arasında seçin. Çizimi daha da sadeleştirmek için Birden çok geçiş seçeneğini deneyip dosya boyutlarını karşılaştırın.',
        'Eğrileri, çizgileri ve yazıları yakınlaştırıp inceleyin. Şekiller değişiyorsa basamak sayısını artırın. Sonucu kopyalayın veya SVG dosyasını indirin.',
      ],
      keys: [['S', 'Önizleme odaktayken küçültülen SVG dosyasını indir'], ['↑ / ↓', 'Odaktaki ondalık basamak sayısını değiştir']],
      faq: [
        ['Önizleme neden farklı görünüyor?', 'Koordinatları yuvarlamak küçük şekilleri değiştirebilir. Araç ayrıca betikleri ve foreignObject öğelerini siler. Çizim bunlara bağlıysa özgün dosyayı kullanın.'],
        ['SVG dosyam neden kabul edilmedi?', 'Kapanmamış etiketleri, harici kaynakları ve özel XML varlıklarını kontrol edin. Tanımları SVG içinde tutup #shape gibi yerel kimliklerle çağırın.'],
      ],
    },
  },
  'exif-reader': {
    en: {
      steps: [
        'Choose a JPEG, PNG, TIFF, HEIC or AVIF photo to replace the simulated example with its embedded EXIF fields.',
        'Search for a field name or value such as ISO, camera model or GPS. Clear the search to see all available fields.',
        'Uncheck Include GPS fields to omit location tags. Review the visible fields and download them as JSON.',
      ],
      keys: [['S', 'Download the visible fields as JSON from the focused preview'], ['Space', 'Toggle the focused GPS checkbox']],
      faq: [
        ['Why are some fields missing?', 'Cameras store different tags. Location recording may have been off, and messaging apps or image editors can strip metadata. Try the original camera file.'],
        ['Does hiding GPS remove it from the photo?', 'The filter affects the displayed fields and the JSON export. The photo stays unchanged. Check other visible fields for sensitive details before sharing the JSON.'],
      ],
    },
    tr: {
      steps: [
        'Örnek verilerin yerine kendi EXIF alanlarınızı görmek için JPEG, PNG, TIFF, HEIC veya AVIF biçiminde bir fotoğraf seçin.',
        'ISO, kamera modeli veya GPS gibi bir alan adı ya da değer arayın. Tüm alanları görmek için aramayı temizleyin.',
        'Konum etiketlerini çıkarmak için GPS alanlarını dahil et seçeneğini kapatın. Görünen alanları inceleyip JSON olarak indirin.',
      ],
      keys: [['S', 'Önizleme odaktayken görünen alanları JSON olarak indir'], ['Boşluk', 'Odaktaki GPS seçeneğini aç veya kapat']],
      faq: [
        ['Bazı alanlar neden eksik?', 'Kameralar farklı etiketler kaydeder. Konum kaydı kapalı olabilir. Mesajlaşma veya düzenleme uygulamaları üst verileri silebilir. Kameradaki özgün dosyayı deneyin.'],
        ['GPS alanlarını gizlemek konumu fotoğraftan siler mi?', 'Filtre ekrandaki alanları ve JSON çıktısını etkiler. Fotoğraf değişmez. JSON dosyasını paylaşmadan önce diğer alanlarda kişisel bilgi olup olmadığını kontrol edin.'],
      ],
    },
  },
}
