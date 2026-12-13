import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, FileImage, Redo2, RotateCcw, SlidersHorizontal, Undo2, Upload } from 'lucide-react'
import ZoomPreview from './ZoomPreview.jsx'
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

export function Workbench({
  lang, image, title, meta, controls, toolbar, className = '', preview, history, historyDisabled, onHistoryChange, children,
}) {
  const tr = lang === 'tr'
  const id = useId()
  const root = useRef(null)
  const output = useRef(null)
  const parameters = useRef(null)
  const picker = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [historyMessage, setHistoryMessage] = useState(null)
  const undo = tr ? 'Geri al' : 'Undo'
  const redo = tr ? 'Yinele' : 'Redo'
  const settings = tr ? 'Ayarlar' : 'Parameters'
  const outputLabel = tr ? 'Önizleme' : 'Preview'

  function changeHistory(direction) {
    if (!history || historyDisabled || !history[direction === 'undo' ? 'canUndo' : 'canRedo']) return
    onHistoryChange?.()
    history[direction]()
    setHistoryMessage(previous => ({ direction, count: (previous?.count ?? 0) + 1 }))
  }

  const historyKey = useEffectEvent(event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return
    const target = event.target
    if (!(target instanceof Element)) return
    if (target !== document.body && !root.current?.closest('main')?.contains(target)) return
    if (target.closest('input, textarea, select, [contenteditable]') && !target.hasAttribute('data-tool-history')) return
    const key = event.key.toLowerCase()
    if (key !== 'z' && (key !== 'y' || event.shiftKey)) return
    event.preventDefault()
    if (!event.repeat) changeHistory(event.shiftKey || key === 'y' ? 'redo' : 'undo')
  })

  const hasHistory = Boolean(history)
  useEffect(() => {
    if (!hasHistory) return
    window.addEventListener('keydown', historyKey)
    return () => window.removeEventListener('keydown', historyKey)
  }, [hasHistory])

  function jumpTo(ref) {
    ref.current.focus({ preventScroll: true })
    ref.current.scrollIntoView({ block: 'start' })
  }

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

  function content(view) {
    if (image && !image.source) return <span className="zoom-empty muted" role="status">{tr ? 'Yükleniyor…' : 'Loading…'}</span>
    return typeof children === 'function' ? children(view) : children
  }

  return <div className="workbench" ref={root} {...dropProps}>
    <section aria-labelledby={id + '-output-title'} id={id + '-output'} className="output" ref={output} tabIndex={-1}>
      <header className="panel-head flex items-center justify-between gap-2">
        <h2 className="micro" id={id + '-output-title'}>{title}</h2>
        <div className="panel-meta">{meta}</div>
        <button type="button" className="panel-jump" aria-controls={id + '-settings'}
          onClick={() => jumpTo(parameters)}>{settings}<ArrowDown size={14}/></button>
      </header>
      {preview
        ? <ZoomPreview lang={lang} label={title} className={className} {...preview}>{content}</ZoomPreview>
        : <div className={'viewport ' + className}>{content()}</div>}
      {toolbar && <div className="workbar">{toolbar}</div>}
    </section>
    <section aria-labelledby={id + '-settings-title'} id={id + '-settings'} className="parameters" ref={parameters} tabIndex={-1}>
      <header className="panel-head flex items-center gap-2">
        <h2 className="micro flex items-center gap-2" id={id + '-settings-title'}>
          <SlidersHorizontal size={16} className="text-brand" />{settings}
        </h2>
        {history && <div className="history-controls" role="group" aria-label={tr ? 'Değişiklik geçmişi' : 'Edit history'}>
          <button type="button" className="btn icon-only" aria-label={undo} title={undo}
            aria-keyshortcuts="Control+Z Meta+Z" aria-disabled={historyDisabled || !history.canUndo}
            onClick={() => changeHistory('undo')}><Undo2 size={17}/></button>
          <button type="button" className="btn icon-only" aria-label={redo} title={redo}
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" aria-disabled={historyDisabled || !history.canRedo}
            onClick={() => changeHistory('redo')}><Redo2 size={17}/></button>
        </div>}
        <button type="button" className="panel-jump" aria-controls={id + '-output'}
          onClick={() => jumpTo(output)}>{outputLabel}<ArrowUp size={14}/></button>
      </header>
      {history && <span className="sr-only" role="status">
        {historyMessage && <span key={historyMessage.count}>{historyMessage.direction === 'undo'
          ? (tr ? 'Değişiklik geri alındı.' : 'Change undone.')
          : (tr ? 'Değişiklik yinelendi.' : 'Change redone.')}</span>}
      </span>}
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
            <button className="btn icon-only" type="button"
              title={tr ? 'Örnek görsele dön' : 'Restore sample'}
              aria-label={tr ? 'Örnek görsele dön' : 'Restore sample'}
              aria-disabled={image.sample && !image.error}
              onClick={() => { if (!image.sample || image.error) image.select(null) }}><RotateCcw size={16}/></button>
          </div>
          <p className="mt-2.5 muted flex gap-1.5 items-center" role="status">
            <FileImage size={14} className="shrink-0"/>
            <span className="file-name">{image.sample ? (tr ? 'Örnek görsel' : 'Sample image') : image.name}
              {image.sample && <span className="drop-hint">{tr ? ' · Kendi dosyanızı sürükleyin' : ' · Drop your file here'}</span>}</span>
          </p>
          {image.error && <p role="alert" className="error mt-2">{image.error}</p>}
        </div>}
        {controls}
      </div>
    </section>
    {dragging && <div className="drop-cover"><Upload />{tr ? 'Görseli buraya bırakın' : 'Drop image here'}</div>}
  </div>
}
