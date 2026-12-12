import { lazy } from 'react'

// Each entry supplies the index, hover preview, navigation and routed workspace.
export const tools = [
  {
    id: '01', slug: 'sprite-slicer', code: 'SLICER',
    component: lazy(() => import('./tools/Slicer.jsx')),
    en: {
      category: 'Sprite', title: 'Sprite Sheet Slicer & Previewer',
      description: 'Split a sprite sheet into frames, check the animation at different speeds, then export a looping GIF or a ZIP of individual PNGs.',
      features: ['Grid slicing', 'Live FPS', 'Frame stepping'],
      input: 'PNG / WebP / JPG', output: 'PNG / ZIP / GIF',
    },
    tr: {
      category: 'Sprite', title: 'Sprite Kesici ve Önizleyici',
      description: 'Sprite sayfasını karelere bölün, animasyonu farklı hızlarda izleyin. Döngülü GIF veya PNG karelerini içeren bir ZIP indirin.',
      features: ['Izgara kesimi', 'Canlı FPS', 'Kare geçişi'],
      input: 'PNG / WebP / JPG', output: 'PNG / ZIP / GIF',
    },
  },
  {
    id: '02', slug: 'pixel-art-scaler', code: 'SCALER',
    component: lazy(() => import('./tools/Scaler.jsx')),
    en: {
      category: 'Image', title: 'Pixel Art Scaler',
      description: 'Enlarge pixel art up to 128× with nearest-neighbor scaling. Keep every edge sharp, preserve transparency and download a full-size PNG.',
      features: ['1× – 128×', 'Nearest neighbor', 'Alpha channel'],
      input: 'PNG / WebP / JPG', output: 'PNG',
    },
    tr: {
      category: 'Görsel', title: 'Piksel Sanatı Büyütücü',
      description: 'En yakın komşu yöntemiyle piksel çizimlerinizi 128 kata kadar büyütün. Keskin kenarları ve saydamlığı koruyarak tam boyutlu PNG indirin.',
      features: ['1× – 128×', 'En yakın komşu', 'Alfa kanalı'],
      input: 'PNG / WebP / JPG', output: 'PNG',
    },
  },
  {
    id: '03', slug: 'tile-tester', code: 'TILES',
    component: lazy(() => import('./tools/Tile.jsx')),
    en: {
      category: 'Texture', title: 'Seamless Tile Tester',
      description: 'Repeat a texture in a custom grid such as 5×2 or 7×7. Toggle the guides to spot broken edges, gaps and obvious repeating patterns before using it in a game.',
      features: ['5×2 / 7×7', 'Seam guides', 'Live preview'],
      input: 'PNG / WebP / JPG', output: 'PNG',
    },
    tr: {
      category: 'Doku', title: 'Kesintisiz Döşeme Testi',
      description: 'Bir dokuyu 5×2 veya 7×7 gibi istediğiniz bir düzende tekrarlayın. Kılavuzları açıp kapatarak kenar hatalarını, boşlukları ve tekrarlayan desenleri inceleyin.',
      features: ['5×2 / 7×7', 'Kılavuz çizgileri', 'Canlı önizleme'],
      input: 'PNG / WebP / JPG', output: 'PNG',
    },
  },
  {
    id: '04', slug: 'retro-sfx', code: 'SFX',
    component: lazy(() => import('./tools/Audio.jsx')),
    en: {
      category: 'Audio', title: '8-Bit Retro SFX Generator',
      description: 'Make jump, laser, coin and explosion effects for your game. Shape the waveform and pitch, play the result and save an 8-bit WAV.',
      features: ['4 presets', 'Web Audio', '44.1 kHz'],
      input: 'Synth settings', output: 'WAV',
    },
    tr: {
      category: 'Ses', title: '8-Bit Retro Ses Üretici',
      description: 'Oyununuz için zıplama, lazer, altın ve patlama sesleri üretin. Dalga biçimini ve perdeyi ayarlayın, dinleyin ve 8 bit WAV olarak kaydedin.',
      features: ['4 hazır ses', 'Web Audio', '44,1 kHz'],
      input: 'Ses ayarları', output: 'WAV',
    },
  },
  {
    id: '05', slug: 'json-base64', code: 'FORMATTER',
    component: lazy(() => import('./tools/Formatter.jsx')),
    en: {
      category: 'JSON', title: 'JSON / Base64 Dev Formatter',
      description: 'Format or minify JSON and catch syntax errors as you type. Switch to Base64 to encode UTF-8 text or turn an encoded string back into text.',
      features: ['Indentation', 'Minify', 'Encode / decode'],
      input: 'JSON / Text', output: 'JSON / Base64 / Text',
    },
    tr: {
      category: 'JSON', title: 'JSON / Base64 Biçimlendirici',
      description: 'JSON verisini biçimlendirin veya küçültün, yazarken sözdizimi hatalarını görün. UTF-8 metinlerini Base64 ile kodlayın veya kodlarını çözün.',
      features: ['Girinti', 'Küçültme', 'Kodlama / çözme'],
      input: 'JSON / Metin', output: 'JSON / Base64 / Metin',
    },
  },
  {
    id: '06', slug: 'color-palette', code: 'PALETTE',
    component: lazy(() => import('./tools/Palette.jsx')),
    en: {
      category: 'Color', title: 'Color Palette & Contrast Extractor',
      description: 'Extract the dominant colors from an image or sprite. Copy individual HEX or RGB values and check the contrast between two colors.',
      features: ['2–32 colors', 'HEX / RGB', 'Contrast ratio'],
      input: 'PNG / WebP / JPG', output: 'HEX / RGB',
    },
    tr: {
      category: 'Renk', title: 'Renk Paleti ve Kontrast Analizi',
      description: 'Bir görselin veya sprite’ın baskın renklerini çıkarın. HEX veya RGB değerlerini kopyalayın ve iki renk arasındaki kontrastı ölçün.',
      features: ['2–32 renk', 'HEX / RGB', 'Kontrast oranı'],
      input: 'PNG / WebP / JPG', output: 'HEX / RGB',
    },
  },
]
