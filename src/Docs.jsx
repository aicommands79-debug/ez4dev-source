import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { guides } from './guides.js'
import './docs.css'

export function Guide({ tool, lang }) {
  const tr = lang === 'tr'
  const guide = guides[tool.slug]?.[lang]
  if (!guide) return null
  const shortcuts = [
    ...guide.keys,
    ['Ctrl / ⌘ + Z', tr ? 'Son düzenlemeyi geri al' : 'Undo the last edit'],
    ['Ctrl / ⌘ + Shift + Z', tr ? 'Geri alınan düzenlemeyi yinele' : 'Redo the last undone edit'],
    ['+ / − / 0', tr ? 'Odaktaki önizlemeyi yakınlaştır, uzaklaştır veya sıfırla' : 'Zoom in, out or reset the focused preview'],
  ]
  return <article className="guide">
    <div className="instructions">
      <h2>{tr ? 'Nasıl kullanılır?' : 'How to use'}</h2>
      <ol>
        {guide.steps.map((step, i) => <li key={i}>
          <span aria-hidden="true" className="micro text-brand">{String(i+1).padStart(2,'0')}</span>
          <p>{step}</p>
        </li>)}
      </ol>
    </div>
    <section className="shortcuts">
      <h2>{tr ? 'Kısayollar' : 'Shortcuts'}</h2>
      <dl>
        {shortcuts.map(([keys, action]) => <div key={keys}>
          <dt><kbd>{keys}</kbd></dt><dd>{action}</dd>
        </div>)}
      </dl>
      <p className="gesture-note">{tr
        ? 'Önizleme alanında iki parmağınızı açıp kapatın veya Ctrl tuşuna basarak fare tekerleğini kullanın. Büyütülen görünümü kaydırarak veya ok tuşlarıyla taşıyabilirsiniz.'
        : 'Pinch in the preview or hold Ctrl while scrolling to zoom. Scroll or use the arrow keys to move around the enlarged view.'}</p>
    </section>
    <section className="questions">
      <h2>{tr ? 'Sık sorulan sorular' : 'FAQ'}</h2>
      {guide.faq.map(([question, answer], i) => <details key={i}>
        <summary>{question}<Plus size={17}/></summary>
        <p>{answer}</p>
      </details>)}
    </section>
  </article>
}

function About({tr}) {
  return tr ? <>
    <h1>ez4dev hakkında</h1>
    <p>ez4dev, oyun ve web geliştiricilerinin sık yaptığı küçük işler için ücretsiz tarayıcı araçları sunar. Hesap açmanız veya bir program kurmanız gerekmez.</p>
    <h2>İhtiyacınız olan aracı bulun</h2>
    <p><Link to="/tools">Araçlar</Link> sayfasında ada, işleve veya dosya türüne göre arayın. Kategori düğmeleriyle sonuçları daraltın. Bir araç açtığınızda üstteki menüden başka bir araca geçebilirsiniz.</p>
    <h2>Oyun görselleri ve sesleri</h2>
    <p>Bir <Link to="/tool/sprite-slicer">sprite sayfasını karelere ayırın</Link>, <Link to="/tool/pixel-art-scaler">piksel çizimini büyütün</Link> veya <Link to="/tool/tile-tester">dokunun birleşimlerini inceleyin</Link>. Ses için <Link to="/tool/retro-sfx">8 bit efekt üreticisini</Link> açıp kendi WAV dosyanızı oluşturun.</p>
    <h2>Veri ve renk</h2>
    <p><Link to="/tool/json-base64">JSON ve Base64 aracı</Link> metin verilerini düzenler ve dönüştürür. <Link to="/tool/color-palette">Renk aracı</Link> bir görselden HEX ve RGB değerlerini çıkarır, seçili iki renk arasındaki kontrastı hesaplar.</p>
    <p><Link to="/tool/csv-json">Tabloları JSON’a dönüştürün</Link>, <Link to="/tool/text-diff">dosya sürümlerini karşılaştırın</Link> veya <Link to="/tool/markdown-preview">Markdown belgelerinizi önizleyin</Link>.</p>
    <h2>Topluluk</h2>
    <p><Link to="/community">İncelenmiş dış araçları</Link> keşfedin, <Link to="/blog">blogu</Link> okuyun veya <Link to="/forum">forumda</Link> bir konu açın. Yazmak ve kendi aracınızı incelemeye göndermek için bir hesap ve herkese açık profil gerekir.</p>
    <h2>Yerel çalışma</h2>
    <p>Yerleşik araçlar dosyalarınızı ve metinlerinizi kendi tarayıcınızda işler. Ayrıntılar için <Link to="/privacy">gizlilik sayfasına</Link> bakın.</p>
  </> : <>
    <h1>About ez4dev</h1>
    <p>ez4dev is a collection of free browser tools for everyday game and web development. Open a tool and try the sample, or start with your own files. No account or installation is required.</p>
    <h2>Find a tool</h2>
    <p>Search the <Link to="/tools">tools catalog</Link> by name, task or file type. Select a category to narrow the results. Inside a workspace, use the tool switcher to jump to another tool.</p>
    <h2>Game art and sound</h2>
    <p><Link to="/tool/sprite-slicer">Slice a sprite sheet</Link>, <Link to="/tool/pixel-art-scaler">enlarge pixel art</Link> or <Link to="/tool/tile-tester">check a texture for seams</Link>. For sound, open the <Link to="/tool/retro-sfx">8-bit effects generator</Link> to tune and save a WAV file.</p>
    <h2>Data and color</h2>
    <p>The <Link to="/tool/json-base64">JSON and Base64 formatter</Link> prepares data for reading or reuse. The <Link to="/tool/color-palette">palette tool</Link> extracts HEX and RGB values and checks the contrast between any two colors in the palette.</p>
    <p><Link to="/tool/csv-json">Turn tables into JSON</Link>, <Link to="/tool/text-diff">compare file versions</Link> or <Link to="/tool/markdown-preview">preview a Markdown document</Link>.</p>
    <h2>Community</h2>
    <p>Browse <Link to="/community">reviewed external tools</Link>, read the <Link to="/blog">blog</Link> or start a discussion in the <Link to="/forum">forum</Link>. Posting and submitting a tool for review require an account and a public profile.</p>
    <h2>Local processing</h2>
    <p>Built-in tools process your files and text inside your browser. Read the <Link to="/privacy">privacy policy</Link> for details.</p>
  </>
}

function Privacy({tr}) {
  return tr ? <>
    <h1>Gizlilik politikası</h1>
    <h2>Dosyalar ve metinler</h2>
    <p>Yerleşik ez4dev araçları seçtiğiniz dosyaları, fotoğraf üst verilerini, metinleri ve sesleri tarayıcınızda işler. Bu içerikleri sunucuya göndermez. Araç değiştirdiğinizde veya sayfayı yenilediğinizde çalışmalarınız kaybolabilir. Saklamak istediğiniz sonuçları indirin veya kopyalayın.</p>
    <p>Araç kataloğundaki aramalarınız ve filtreleriniz adres çubuğunda görünür. Bağlantıyı paylaştığınızda bu değerler de paylaşılır. Sayfayı bu adresle yüklediğinizde barındırma hizmeti bu değerleri alabilir.</p>
    <p>Markdown önizlemesi dış görselleri yüklemez. İndirdiğiniz HTML dosyasını açarsanız tarayıcınız dosyadaki görsel adreslerine istek gönderebilir.</p>
    <h2>Hesap ve topluluk verileri</h2>
    <p>Supabase Auth, e-posta ile kayıt, giriş ve parola kurtarma işlemlerini yürütür. Oturum bilgileri tarayıcınızda saklanır. Paylaşılan bir cihazda işiniz bitince hesabınızdan çıkın.</p>
    <p>Toplulukta arama yaptığınızda arama metni ve filtreler Supabase’e gönderilir. Profilinize yazdığınız bilgiler, forum konuları, yanıtlar ve yorumlar herkese açıktır. Hesap e-postanızı profilinizde göstermeyiz. Herkese açık alanlara özel bilgi yazmayın.</p>
    <p>Kaydettiğiniz araç taslakları Supabase’de saklanır. İncelemeye gönderdiğiniz bilgileri yöneticiler görür. Onaylanan araç bilgileri ve yayımlanan blog yazıları herkese açılır. İçerik bildirimlerini yöneticiler inceler. Yönetim kararları özel bir işlem günlüğünde saklanır.</p>
    <p>Topluluk araçları ve dış görseller bağlantı olarak gösterilir. Bir bağlantıyı açtığınızda ilgili sitenin gizlilik uygulamaları geçerlidir. Yerleşik araçların dosya işleme kuralları bu siteleri kapsamaz.</p>
    <h2>Tarayıcı depolaması</h2>
    <p>Kaydedilmemiş bazı metinleri, bağlantı kesilirse veya tekrar giriş yapmanız gerekirse geri getirmek için açık sekmede hesabınıza göre saklarız. Bu sekmede çıkış yaptığınızda yerel taslaklarınız temizlenir.</p>
    <p>Dil ve tema tercihleriniz tarayıcınızın yerel depolama alanında saklanır. Bu ayarları sıfırlamak için tarayıcınızdan site verilerini temizleyebilirsiniz. Kopyala düğmeleri yalnızca isteğiniz üzerine cihazınızın panosuna yazar.</p>
    <h2>Site ve yazı tipleri</h2>
    <p>Tarayıcınız site dosyalarını barındırma hizmetinden, yazı tiplerini ise Google Fonts üzerinden ister. Bu bağlantılar sırasında ilgili sağlayıcılar IP adresiniz ve tarayıcı bilgileriniz gibi standart istek verilerini alabilir.</p>
    <h2>Reklam ve analiz</h2>
    <p>Ana sayfadaki reklam alanı boş bir yer tutucudur. Bu sürümde reklam ağı, izleme çerezi veya analiz betiği kullanılmaz.</p>
  </> : <>
    <h1>Privacy policy</h1>
    <h2>Files and text</h2>
    <p>Built-in ez4dev tools process selected files, photo metadata, text and audio in your browser. They never send this content to a server. Switching tools or reloading the page can clear your work. Download or copy any results you want to keep.</p>
    <p>Catalog searches and filters appear in the address bar. They are included when you share a catalog link and may reach the web host when you load that address.</p>
    <p>The Markdown preview does not load remote images. Opening an exported HTML file can cause your browser to request the images referenced in that file.</p>
    <h2>Accounts and community data</h2>
    <p>Supabase Auth handles email registration, sign-in and password recovery. Your browser stores session data. Sign out when you finish on a shared device.</p>
    <p>Community searches send your query and filters to Supabase. Public profile fields, topics, replies and comments are visible to everyone. Your account email is excluded from your public profile. Avoid posting private information in public fields.</p>
    <p>Saved tool drafts are stored in Supabase. Moderators can see submissions you send for review. Approved tool listings and published articles are public. Moderators review reports and their decisions are recorded in a private log.</p>
    <p>Community tools and external images appear as links. Opening a link takes you to another site with its own privacy practices. Local file processing applies to ez4dev’s built-in tools.</p>
    <h2>Browser storage</h2>
    <p>Some unsaved text is stored by account in this tab to help restore your work after a connection loss or sign-in. Signing out in this tab clears its local drafts for your account.</p>
    <p>Your language and theme preferences are saved in local storage. Clear site data in your browser to reset them. Copy controls write results to the device clipboard only when you request it.</p>
    <h2>Site and font requests</h2>
    <p>Your browser requests site files from the web host and typefaces from Google Fonts. These providers can receive standard request data such as your IP address and browser information when those connections are made.</p>
    <h2>Advertising and analytics</h2>
    <p>The advertisement space on the homepage is an empty placeholder. This version runs no ad network, tracking cookies or analytics scripts.</p>
  </>
}

export function InfoPage({ page, lang }) {
  const tr = lang === 'tr'
  return <article className="info-page">
    {page === 'about' ? <About tr={tr}/> : page === 'privacy' ? <Privacy tr={tr}/> :
      <h1>404 / {tr ? 'Sayfa bulunamadı' : 'Page not found'}</h1>}
  </article>
}
