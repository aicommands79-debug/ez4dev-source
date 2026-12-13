import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { RotateCcw, Upload } from 'lucide-react'
import './imageTools.css'
import './mediaFields.css'

export const rasterTypes = 'image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp'

export async function openRaster(file) {
  if (!rasterTypes.split(',').includes(file.type)) throw new Error('format')
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('format')
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function fileSize(size) {
  if (size < 1024) return size + ' B'
  if (size < 1048576) return (size / 1024).toFixed(1) + ' KiB'
  return (size / 1048576).toFixed(2) + ' MiB'
}

export function MediaPicker({ t, label, accept = rasterTypes, multiple = false, caption, select, reset }) {
  const picker = useRef(null)
  const [dragging, setDragging] = useState(false)
  const choose = useEffectEvent(files => select(multiple ? [...files] : files[0]))
  useEffect(() => {
    const area = picker.current.closest('.workbench')
    function over(event) {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      setDragging(true)
    }
    function leave(event) {
      if (!area.contains(event.relatedTarget)) setDragging(false)
    }
    function drop(event) {
      setDragging(false)
      if (!event.dataTransfer.files.length) return
      event.preventDefault()
      choose(event.dataTransfer.files)
    }
    area.addEventListener('dragover', over)
    area.addEventListener('dragleave', leave)
    area.addEventListener('drop', drop)
    return () => {
      area.removeEventListener('dragover', over)
      area.removeEventListener('dragleave', leave)
      area.removeEventListener('drop', drop)
    }
  }, [])
  return <div className="image-picker">
    {dragging && <div className="drop-cover"><Upload/>{label}</div>}
    <input type="file" ref={picker} hidden accept={accept} multiple={multiple} aria-label={label}
      onChange={e => {
        const files = [...e.target.files]
        if (files.length) select(multiple ? files : files[0])
        e.target.value = ''
      }}/>
    <div className="flex gap-2">
      <button className="btn flex-1" onClick={() => picker.current.click()}><Upload size={16}/>{label}</button>
      <button className="btn icon-only" onClick={reset} aria-label={t('Restore sample', 'Örneğe dön')}
        title={t('Restore sample', 'Örneğe dön')}><RotateCcw size={16}/></button>
    </div>
    <p role="status" className="mt-2 muted file-name">{caption}</p>
  </div>
}

export function Comparison({ t, original, result }) {
  return <div className="media-comparison" role="status">
    <div><span className="label">{t('Original', 'Orijinal')}</span>
      <span className="image-size">{original != null ? fileSize(original) : '—'}</span></div>
    <div><span className="label">{t('Output', 'Çıktı')}</span>
      <span className="image-size">{result != null ? fileSize(result) : '—'}</span></div>
    <div><span className="label">{t('Change', 'Fark')}</span>
      <span className="image-size">{original && result
        ? (result > original ? '+' : '') + ((result / original - 1) * 100).toFixed(1) + '%' : '—'}</span></div>
  </div>
}

export function saveJson(data) {
  return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
}
