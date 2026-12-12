import { useEffect, useRef, useState } from 'react'
import { FileImage, RotateCcw, SlidersHorizontal, Upload } from 'lucide-react'
import './workbench.css'

export function download(blob, filename) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export function canvasBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed')), 'image/png')
  })
}

const formats = ['png', 'jpeg', 'webp', 'gif', 'avif', 'bmp'].map(ext => 'image/' + ext)

export function useImage(demoSrc, lang) {
  const [file, setFile] = useState(null)
  const [loaded, setLoaded] = useState(null)
  const [failure, setFailure] = useState(null)

  useEffect(() => {
    if (!file && typeof demoSrc !== 'string') {
      setLoaded({source: demoSrc, name: 'sample', sample: true})
      return
    }
    const url = file ? URL.createObjectURL(file) : demoSrc
    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth * img.naturalHeight > 64 * 1024 * 1024) {
        setFailure('size')
        return
      }
      setLoaded({source: img, name: file?.name.replace(/\.[^.]+$/, '') || 'sample', sample: !file})
    }
    img.onerror = () => setFailure('format')
    img.src = url
    return () => {
      img.onload = img.onerror = null
      if (file) URL.revokeObjectURL(url)
    }
  }, [demoSrc, file])

  function select(nextFile) {
    if (nextFile && !formats.includes(nextFile.type)) {
      setFailure('format')
      return
    }
    setFailure(null)
    setFile(nextFile)
  }
  const messages = lang === 'tr' ? {
    format: 'Görsel açılamadı. PNG, JPEG, WebP, GIF, AVIF veya BMP deneyin.',
    size: 'Görsel çok büyük. En fazla 64 megapiksellik bir görsel seçin.',
  } : {
    format: 'Could not open this image. Try PNG, JPEG, WebP, GIF, AVIF or BMP.',
    size: 'Image too large. Choose an image up to 64 megapixels.',
  }
  return {
    source: loaded?.source ?? null,
    name: loaded?.name ?? 'sample',
    sample: loaded?.sample ?? true,
    error: messages[failure],
    select
  }
}

export function Workbench({ lang, image, title, meta, controls, toolbar, className = '', children }) {
  const tr = lang === 'tr'
  const picker = useRef(null)
  const [dragging, setDragging] = useState(false)
  const dropProps = image ? {
    onDragOver(event) {
      event.preventDefault()
      if (event.dataTransfer.types.includes('Files')) setDragging(true)
    },
    onDragLeave(event) {
      if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
    },
    onDrop(event) {
      event.preventDefault()
      setDragging(false)
      const file = event.dataTransfer.files[0]
      if (file) image.select(file)
    }
  } : {}

  return <div className="workbench" {...dropProps}>
    <section aria-label={title} className="output">
      <header className="panel-head flex items-center justify-between gap-2">
        <h2 className="micro">{title}</h2>
        <div className="panel-meta">{meta}</div>
      </header>
      <div className={'viewport ' + className}>
        {(!image || image.source) ? children : <span className="muted">{tr ? 'Yükleniyor…' : 'Loading…'}</span>}
      </div>
      {toolbar && <div className="workbar">{toolbar}</div>}
    </section>
    <section className="parameters">
      <header className="panel-head flex items-center gap-2">
        <SlidersHorizontal size={16} className="text-brand" />
        <h2 className="micro">{tr ? 'Ayarlar' : 'Parameters'}</h2>
      </header>
      <div className="controls">
        {image && <div className="image-picker">
          <input type="file" ref={picker} hidden accept={formats.join(',')}
            aria-label={tr ? 'Görsel seç' : 'Choose image'}
            onChange={event => {
              const picked = event.target.files[0]
              if (picked) image.select(picked)
              event.target.value = ''
            }} />
          <div className="flex items-center gap-2">
            <button type="button" className="btn flex-1" onClick={() => picker.current.click()}>
              <Upload size={16}/>{tr ? 'Görsel yükle' : 'Upload image'}
            </button>
            {(!image.sample || image.error) && <button className="btn icon-only" type="button"
              title={tr ? 'Örnek görsele dön' : 'Restore sample'}
              aria-label={tr ? 'Örnek görsele dön' : 'Restore sample'}
              onClick={() => image.select(null)}><RotateCcw size={16}/></button>}
          </div>
          <p className="mt-2.5 muted flex gap-1.5 items-center">
            <FileImage size={14} className="shrink-0"/>
            <span className="truncate">{image.sample
              ? (tr ? 'Örnek görsel · Kendi dosyanızı sürükleyin' : 'Sample image · Drop your file here')
              : image.name}</span>
          </p>
          {image.error && <p role="alert" className="error mt-2">{image.error}</p>}
        </div>}
        {controls}
      </div>
    </section>
    {dragging && <div className="drop-cover"><Upload />{tr ? 'Görseli buraya bırakın' : 'Drop image here'}</div>}
  </div>
}
