const keys = (copy, save) => [['Ctrl / ⌘ + Enter', copy], ['Ctrl / ⌘ + S', save]]

export const dataGuides = {
  'csv-json': {
    en: {
      steps: [
        'Choose a conversion direction. Paste a table or JSON array, or open a UTF-8 file.',
        'Select the delimiter. Choose Tab for TSV. Enable headers to use the first row as JSON property names.',
        'Check the row count, then copy or download the result. Use output as input reverses the conversion.',
      ],
      keys: keys('Copy the converted data', 'Download JSON, CSV or TSV'),
      faq: [
        ['Why is 001 still a string?', 'CSV cells stay as text so codes and leading zeros survive conversion.'],
        ['Which JSON structures work?', 'Use an array of flat objects or equal-length rows. Flatten nested arrays and objects first.'],
      ],
    },
    tr: {
      steps: [
        'Dönüştürme yönünü seçin. Bir tablo veya JSON dizisi yapıştırın ya da UTF-8 dosyası açın.',
        'Ayırıcıyı seçin. TSV için Sekme kullanın. Sütun adlarını JSON anahtarlarına dönüştürmek için ilk satırı başlık olarak kullanın.',
        'Satır sayısını kontrol edip sonucu kopyalayın veya indirin. Ters yönde dönüştürmek için Çıktıyı girdi olarak kullan düğmesine basın.',
      ],
      keys: keys('Dönüştürülen veriyi kopyala', 'JSON, CSV veya TSV dosyasını indir'),
      faq: [
        ['001 neden metin olarak kaldı?', 'CSV hücreleri metin olarak okunur. Böylece kodların başındaki sıfırlar korunur.'],
        ['Hangi JSON yapıları desteklenir?', 'Basit nesnelerden veya eşit uzunluktaki satırlardan oluşan bir dizi kullanın. İç içe dizileri ve nesneleri önce düzleştirin.'],
      ],
    },
  },
  'text-diff': {
    en: {
      steps: [
        'Paste the original and revised texts into their fields, or open a file for each version.',
        'Choose Text to compare lines directly. Choose Sorted JSON to ignore formatting and object key order.',
        'Review added (+) and removed (−) lines. Select Show changes only to hide unchanged lines before copying or saving.',
      ],
      keys: keys('Copy the comparison', 'Download the comparison as text'),
      faq: [
        ['Does sorting JSON reorder arrays?', 'Array items keep their original order. Only object keys are sorted, including keys in nested objects.'],
        ['Can I ignore indentation?', 'In Text mode, enable Ignore leading and trailing spaces. Spaces between words still count.'],
      ],
    },
    tr: {
      steps: [
        'İlk metni ve yeni metni ilgili alanlara yapıştırın veya her sürüm için bir dosya açın.',
        'Satırları doğrudan karşılaştırmak için Metin seçin. Sıralı JSON, biçim ve anahtar sırası farklarını yok sayar.',
        'Eklenen (+) ve silinen (−) satırları inceleyin. Kaydetmeden önce değişmeyen satırları gizlemek için Yalnızca farkları göster seçeneğini açın.',
      ],
      keys: keys('Karşılaştırmayı kopyala', 'Karşılaştırmayı metin dosyası olarak indir'),
      faq: [
        ['Sıralı JSON dizilerin sırasını değiştirir mi?', 'Dizi öğeleri sıralarını korur. Yalnızca nesnelerin anahtarları sıralanır. Bu işlem iç içe nesnelere de uygulanır.'],
        ['Girintileri yok sayabilir miyim?', 'Metin modunda satır başı ve sonu boşluklarını yok sayın. Sözcükler arasındaki boşluklar karşılaştırmaya dahil edilir.'],
      ],
    },
  },
  'markdown-preview': {
    en: {
      steps: [
        'Open a Markdown file or type in the editor. Start a heading with # followed by a space.',
        'Check the preview as you type. Enable Keep single line breaks to preserve line endings inside a paragraph.',
        'Select HTML to inspect the generated markup. Copy or download the HTML from either view.',
      ],
      keys: keys('Copy the generated HTML', 'Download the HTML file'),
      faq: [
        ['Why are images shown as labels?', 'The preview avoids loading external images. Exported HTML retains their addresses and can load them when opened.'],
        ['Can I embed raw HTML?', 'Raw tags appear as text. Use Markdown syntax for links, headings, tables and code blocks.'],
      ],
    },
    tr: {
      steps: [
        'Bir Markdown dosyası açın veya düzenleyiciye yazın. Başlık için satır başına # ve bir boşluk ekleyin.',
        'Yazarken önizlemeyi inceleyin. Paragraf içindeki satır sonlarını korumak için Tek satır sonlarını koru seçeneğini açın.',
        'Üretilen kodu incelemek için HTML görünümünü seçin. Her iki görünümde de HTML kodunu kopyalayabilir veya indirebilirsiniz.',
      ],
      keys: keys('Üretilen HTML kodunu kopyala', 'HTML dosyasını indir'),
      faq: [
        ['Görseller neden etiket olarak görünüyor?', 'Önizleme dış kaynaklı görselleri yüklemez. HTML dosyası görsel adreslerini korur ve açıldığında görselleri yükleyebilir.'],
        ['Ham HTML ekleyebilir miyim?', 'Ham etiketler metin olarak görünür. Bağlantılar, başlıklar, tablolar ve kod blokları için Markdown sözdizimini kullanın.'],
      ],
    },
  },
  'regex-tester': {
    en: {
      steps: [
        'Enter a JavaScript pattern without surrounding slashes. Select g for all matches or i to ignore case.',
        'Paste test text. Inspect the highlighted matches, their starting positions and capture groups.',
        'Choose Replace to try a replacement. Use $1 for the first capture or $<key> for a group named key.',
      ],
      keys: keys('Copy matches as JSON or copy the new text', 'Download the active result'),
      faq: [
        ['How many matches can I inspect?', 'The preview lists the first 100 matches. The JSON file contains all matches up to the 5,000-match limit.'],
        ['Why did the test stop?', 'The browser stops the worker after 1.5 seconds. Shorten the text or simplify repeated groups in your pattern.'],
      ],
    },
    tr: {
      steps: [
        'JavaScript desenini başına ve sonuna eğik çizgi koymadan yazın. Tüm eşleşmeler için g, harf boyutunu yok saymak için i seçin.',
        'Test metnini yapıştırın. Vurgulanan eşleşmeleri, başlangıç konumlarını ve yakalama gruplarını inceleyin.',
        'Yeni metni denemek için Değiştir seçeneğini açın. İlk grup için $1, key adlı grup için $<key> kullanın.',
      ],
      keys: keys('Eşleşmeleri JSON olarak veya yeni metni kopyala', 'Seçili sonucu indir'),
      faq: [
        ['Kaç eşleşme görebilirim?', 'Önizleme ilk 100 eşleşmeyi listeler. JSON dosyası 5.000 eşleşme sınırına kadar tüm sonuçları içerir.'],
        ['Test neden durdu?', 'Tarayıcı işlemi 1,5 saniye sonra durdurur. Metni kısaltın veya desendeki tekrarlanan grupları sadeleştirin.'],
      ],
    },
  },
}
