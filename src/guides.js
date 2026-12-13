import { mediaGuides } from './mediaGuides.js'
import { dataGuides } from './dataGuides.js'
import { interactiveGuides } from './interactiveGuides.js'

// Guide text is kept separate so the directory can load without the workbench code.
export const guides = {
  ...mediaGuides,
  ...dataGuides,
  ...interactiveGuides,
  'sprite-slicer': {
    en: {
      steps: [
        'Drop a sprite sheet into the workbench. Choose Grid if you know the column and row counts, or Frame size if you know the width and height in pixels.',
        'Set Margin for the outer border and Spacing for gaps between frames. Click a cell to pause there, then adjust playback speed from 1 to 30 FPS.',
        'Save the selected frame as a PNG, download all frames in a ZIP, or export the animation as a looping GIF.',
      ],
      keys: [['Space', 'Play or pause'], ['← / →', 'Step backward or forward one frame']],
      faq: [
        ['How are the frames ordered?', 'The slicer reads left to right, then top to bottom. A 4-column sheet with 2 rows produces 8 frames. The ZIP uses numbered filenames to keep that order.'],
        ['Why are edge pixels missing?', 'Only complete frames are included. Check that the frame dimensions, spacing and two outer margins add up to the full sheet size. A single sheet can contain up to 4,096 frames.'],
        ['Does the GIF keep transparency?', 'GIF supports fully opaque or fully transparent pixels. For soft shadows and translucent edges, use the PNG sequence in the ZIP.'],
      ],
    },
    tr: {
      steps: [
        'Sprite sayfasını çalışma alanına sürükleyin. Sütun ve satır sayısını biliyorsanız Izgara, piksel ölçülerini biliyorsanız Kare boyutu seçeneğini kullanın.',
        'Dış boşluğu Kenar, kareler arasındaki boşluğu Aralık ile ayarlayın. Bir kareye tıklayarak orada duraklatın. Oynatma hızını 1 ile 30 FPS arasında seçin.',
        'Seçili kareyi PNG, tüm kareleri ZIP veya döngülü animasyonu GIF olarak indirin.',
      ],
      keys: [['Boşluk', 'Oynat veya duraklat'], ['← / →', 'Önceki veya sonraki kareye geç']],
      faq: [
        ['Kareler nasıl sıralanır?', 'Kesici sayfayı soldan sağa ve yukarıdan aşağıya okur. 4 sütunlu ve 2 satırlı bir sayfadan 8 kare çıkar. ZIP içindeki dosyalar bu sıraya göre numaralandırılır.'],
        ['Kenardaki pikseller neden eksik?', 'Yalnızca tam kareler alınır. Kare boyutlarıyla aralıkların ve iki kenar boşluğunun toplamını kontrol edin. Bir sayfada en fazla 4.096 kare olabilir.'],
        ['GIF saydamlığı korur mu?', 'GIF pikselleri tamamen opak veya tamamen saydamdır. Yumuşak gölgeleri ve yarı saydam kenarları korumak için ZIP içindeki PNG karelerini kullanın.'],
      ],
    },
  },
  'pixel-art-scaler': {
    en: {
      steps: [
        'Choose a sprite, icon or pixel illustration from your device. A transparent PNG works well for game assets.',
        'Type an integer scale between 1× and 128×. For example, a 32 × 32 sprite at 8× becomes 256 × 256 pixels.',
        'Use 100% to inspect individual pixels or Fit to see the whole image. Check the output dimensions and download the PNG.',
      ],
      keys: [['S', 'Download the scaled PNG'], ['← / →', 'Adjust the focused scale slider by one step']],
      faq: [
        ['Why do edges stay crisp?', 'Nearest-neighbor scaling copies the nearest source pixel without blending adjacent colors. At 4×, each pixel becomes a solid 4 × 4 block.'],
        ['Does Fit change the exported image?', 'Fit changes only the preview. The output uses the selected scale and retains transparency. Reduce the scale if the result exceeds 32 megapixels or 16,384 pixels on either side.'],
      ],
    },
    tr: {
      steps: [
        'Cihazınızdan bir sprite, simge veya piksel çizimi seçin. Oyun görselleri için saydam PNG kullanabilirsiniz.',
        '1× ile 128× arasında tam sayı bir ölçek girin. Örneğin 32 × 32 piksellik bir sprite 8× büyütüldüğünde 256 × 256 piksel olur.',
        '%100 ile pikselleri, Sığdır ile görselin tamamını inceleyin. Çıktı boyutunu kontrol edip PNG dosyasını indirin.',
      ],
      keys: [['S', 'Büyütülmüş PNG dosyasını indir'], ['← / →', 'Odaktaki ölçek çubuğunu bir adım değiştir']],
      faq: [
        ['Kenarlar nasıl keskin kalır?', 'En yakın komşu yöntemi bitişik renkleri karıştırmadan en yakın kaynak pikseli kopyalar. 4× ölçekte her piksel 4 × 4 piksellik tek renkli bir blok olur.'],
        ['Sığdır seçeneği çıktıyı etkiler mi?', 'Sığdır yalnızca önizlemeyi değiştirir. Çıktı seçili ölçeği ve saydamlığı korur. Sonuç 32 megapikseli veya bir kenar 16.384 pikseli aşarsa ölçeği küçültün.'],
      ],
    },
  },
  'tile-tester': {
    en: {
      steps: [
        'Open a single texture tile. Enter 1 to 128 columns and rows independently. For a 5×2 grid, set Columns to 5 and Rows to 2.',
        'Show seam guides to locate the boundaries. Switch them off and inspect lines, colors and shapes that cross the edges at 100%.',
        'Try 5×5 to spot larger repeating patterns. Download the repeated PNG for a test in your game or editor.',
      ],
      keys: [['G', 'Toggle seam guides'], ['S', 'Download the repeated PNG']],
      faq: [
        ['Will the guides appear in the PNG?', 'The PNG contains only the repeated artwork at its original scale. A 64 × 64 texture repeated five times in each direction produces a 320 × 320 PNG.'],
        ['How do I fix a visible seam?', 'In your image editor, offset the tile by half its width and height with wrapping enabled. Repair the seams at the center, then reload the tile here to check the result.'],
      ],
    },
    tr: {
      steps: [
        'Tek bir doku karosu açın. Sütun ve satır için 1 ile 128 arasında ayrı değerler girin. Örneğin 5×2 için 5 sütun ve 2 satır seçin.',
        'Sınırları bulmak için birleşim çizgilerini açın. Ardından çizgileri kapatıp kenarlardan geçen çizgi, renk ve şekilleri %100 boyutta inceleyin.',
        'Büyük desen tekrarlarını görmek için 5×5 görünümü deneyin. Oyununuzda veya düzenleyicinizde denemek için döşenmiş PNG dosyasını indirin.',
      ],
      keys: [['G', 'Birleşim çizgilerini aç veya kapat'], ['S', 'Döşenmiş PNG dosyasını indir']],
      faq: [
        ['Kılavuz çizgileri PNG dosyasında görünür mü?', 'PNG yalnızca özgün ölçekte tekrarlanan görseli içerir. Her yönde beş kez tekrarlanan 64 × 64 bir doku, 320 × 320 piksellik bir PNG oluşturur.'],
        ['Görünür bir birleşim çizgisini nasıl düzeltirim?', 'Görsel düzenleyicinizde sarma özelliğini açıp dokuyu genişliğinin ve yüksekliğinin yarısı kadar kaydırın. Ortaya gelen birleşimleri düzeltip sonucu burada kontrol edin.'],
      ],
    },
  },
  'retro-sfx': {
    en: {
      steps: [
        'Choose Jump, Laser, Coin or Explosion to hear the starting sound. Each preset has its own pitch and volume changes over time.',
        'Select a waveform. Try Square for a bright arcade tone or Noise for a rough burst. Type the pitch, duration and volume or use the sliders, then press Play.',
        'Download WAV to save the current sound. Reset restores the selected preset without changing the other tools.',
      ],
      keys: [['1 / 2 / 3 / 4', 'Play Jump, Laser, Coin or Explosion'], ['Space', 'Play or stop the current sound']],
      faq: [
        ['What format does the generator export?', 'The WAV contains mono 8-bit PCM audio at 44.1 kHz. Playback uses the same samples as the download.'],
        ['Can I make a sound without a microphone?', 'Yes. The generator creates each sample in the browser and plays it with the Web Audio API. It never records sound.'],
      ],
    },
    tr: {
      steps: [
        'Başlangıç sesini dinlemek için Zıplama, Lazer, Altın veya Patlama efektini seçin. Her efektin frekansı ve ses düzeyi zaman içinde farklı biçimde değişir.',
        'Dalga biçimini seçin. Parlak bir oyun sesi için Kare, sert bir patlama için Gürültü seçeneğini deneyin. Frekans, süre ve ses düzeyini elle girin veya kaydırıcıları kullanın. Oynat düğmesine basın.',
        'Geçerli sesi kaydetmek için WAV indir düğmesini kullanın. Sıfırla ile seçilen efektin ilk ayarlarına dönebilirsiniz.',
      ],
      keys: [['1 / 2 / 3 / 4', 'Zıplama, Lazer, Altın veya Patlama efektini çal'], ['Boşluk', 'Geçerli sesi çal veya durdur']],
      faq: [
        ['Ses hangi biçimde kaydedilir?', 'WAV dosyası 44,1 kHz örnekleme hızında, tek kanallı 8 bit PCM ses içerir. Önizleme ile indirilen dosya aynı örnekleri kullanır.'],
        ['Mikrofon gerekir mi?', 'Hayır. Araç her ses örneğini tarayıcıda üretir ve Web Audio API ile çalar. Ses kaydı yapmaz.'],
      ],
    },
  },
  'json-base64': {
    en: {
      steps: [
        'Paste a JSON document or a text string into Input. The result updates as you type.',
        'Choose Format and set the indentation to 1–16 spaces or a tab, or Minify to remove extra whitespace. Encode and Decode convert between UTF-8 text and Base64.',
        'Copy or download the result. Use output as input puts the result back into the editor and selects the reverse operation.',
      ],
      keys: [['Ctrl / ⌘ + Enter', 'Copy output'], ['Ctrl / ⌘ + S', 'Download output']],
      faq: [
        ['Does formatting round long IDs?', 'The formatter validates JSON and changes only the whitespace outside strings. It preserves number literals and key order.'],
        ['Why can a Base64 string fail to decode?', 'The decoded bytes must be valid UTF-8 text. Encoded binary files, such as images, may fail this check. Standard and URL-safe Base64 alphabets are accepted.'],
      ],
    },
    tr: {
      steps: [
        'Girdi alanına JSON belgesi veya metin yapıştırın. Sonuç siz yazdıkça güncellenir.',
        'JSON belgesini okumak için Biçimlendir seçeneğini kullanın. Girinti için 1–16 boşluk veya sekme seçin. Gereksiz boşlukları kaldırmak için Küçült seçeneğini kullanın. Kodla ve Çöz ile UTF-8 metni ve Base64 arasında dönüşüm yapın.',
        'Sonucu kopyalayın veya indirin. Çıktıyı girdi olarak kullan düğmesi sonucu düzenleyiciye taşır ve ters işlemi seçer.',
      ],
      keys: [['Ctrl / ⌘ + Enter', 'Çıktıyı kopyala'], ['Ctrl / ⌘ + S', 'Çıktıyı indir']],
      faq: [
        ['Uzun kimlik numaraları yuvarlanır mı?', 'Biçimlendirici JSON verisini doğrular ve yalnızca metin dizelerinin dışındaki boşlukları değiştirir. Sayılar ve anahtar sırası korunur.'],
        ['Bir Base64 dizisi neden çözülemeyebilir?', 'Çözülen baytların geçerli UTF-8 metni olması gerekir. Görseller gibi ikili dosyalar bu denetimden geçemeyebilir. Standart ve URL uyumlu Base64 desteklenir.'],
      ],
    },
  },
  'color-palette': {
    en: {
      steps: [
        'Open an image or sprite and choose up to 32 dominant colors. Transparent areas are ignored.',
        'Choose HEX or RGB. Click a swatch to copy one value, or use Copy palette to copy the entire list.',
        'Click the color squares to choose custom text and background colors to see their contrast ratio and a sample of the pair together.',
      ],
      keys: [['C', 'Copy the whole palette'], ['Enter', 'Copy the focused swatch']],
      faq: [
        ['Why are there fewer colors than requested?', 'The slider sets a maximum. A two-color sprite still returns two colors. Large images are sampled at up to 512 pixels on the longest side, so very small details may be skipped.'],
        ['What do AA and AAA mean here?', 'The labels compare the selected pair against normal-text contrast thresholds. AA starts at 4.5:1 and AAA starts at 7:1. The rating uses the unrounded ratio.'],
      ],
    },
    tr: {
      steps: [
        'Bir görsel veya sprite açın ve en fazla 32 baskın renk seçin. Saydam alanlar hesaba katılmaz.',
        'HEX veya RGB biçimini seçin. Tek bir değeri kopyalamak için renk kutusuna, tüm liste için Paleti kopyala düğmesine tıklayın.',
        'Kontrast oranını ve renklerin birlikte nasıl göründüğünü incelemek için renk kutularına tıklayıp yazı ve arka plan renklerini seçin.',
      ],
      keys: [['C', 'Tüm paleti kopyala'], ['Enter', 'Odaktaki rengi kopyala']],
      faq: [
        ['Neden seçtiğimden daha az renk var?', 'Kaydırıcı üst sınırı belirler. İki renkli bir sprite iki renk verir. Büyük görsellerin uzun kenarı en fazla 512 piksel olacak şekilde örneklendiğinden küçük ayrıntılar atlanabilir.'],
        ['AA ve AAA etiketleri ne anlama gelir?', 'Etiketler, seçili renk çiftini normal boyutlu yazı için kontrast eşikleriyle karşılaştırır. AA için en az 4,5:1, AAA için en az 7:1 gerekir. Derece yuvarlanmamış oranla hesaplanır.'],
      ],
    },
  },
}
