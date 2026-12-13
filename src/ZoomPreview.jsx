import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import './zoomPreview.css'

const initialBox = { width: 0, height: 0 }
const initialScroll = { left: 0, top: 0, width: 0, height: 0 }
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

function pinchPoints(event, frame) {
  if (event.touches.length !== 2) return null
  const [a, b] = Array.from(event.touches)
  if (!frame.contains(a.target) || !frame.contains(b.target)) return null
  return {
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
    distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
  }
}

function useZoomGestures(frameRef, changeBy) {
  const zoomBy = useEffectEvent(changeBy)

  useEffect(() => {
    const frame = frameRef.current
    let fingers = null
    let gestureScale = 1

    function wheel(event) {
      if (!event.ctrlKey || !event.cancelable) return
      event.preventDefault()
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frame.clientHeight : 1
      const factor = Math.exp(-clamp(event.deltaY * units, -100, 100) * 0.008)
      zoomBy(factor, { x: event.clientX, y: event.clientY })
    }

    function touchStart(event) {
      fingers = pinchPoints(event, frame)
      if (fingers && event.cancelable) event.preventDefault()
    }

    function touchMove(event) {
      const next = pinchPoints(event, frame)
      if (!next || !event.cancelable) return
      event.preventDefault()
      if (fingers) zoomBy(next.distance / fingers.distance, fingers, next)
      fingers = next
    }

    function touchEnd() {
      fingers = null
    }

    // Desktop Safari sends trackpad pinches as gesture events.
    function gestureStart(event) {
      event.preventDefault()
      gestureScale = 1
    }

    function gestureChange(event) {
      event.preventDefault()
      if (fingers || !(event.scale > 0)) return
      const point = Number.isFinite(event.clientX) ? { x: event.clientX, y: event.clientY } : undefined
      zoomBy(event.scale / gestureScale, point)
      gestureScale = event.scale
    }

    const listeners = {
      wheel, touchstart: touchStart, touchmove: touchMove, touchend: touchEnd,
      touchcancel: touchEnd, gesturestart: gestureStart, gesturechange: gestureChange,
    }
    for (const [event, handler] of Object.entries(listeners)) {
      frame.addEventListener(event, handler, { passive: false })
    }
    return () => {
      for (const [event, handler] of Object.entries(listeners)) frame.removeEventListener(event, handler)
    }
  }, [frameRef])
}

export default function ZoomPreview({
  lang, label, className, width = 1, height = 1, initial = 'fit', kind = 'image', children,
}) {
  const tr = lang === 'tr'
  const hint = useId()
  const frameRef = useRef(null)
  const stageRef = useRef(null)
  const anchor = useRef(null)
  const drag = useRef(null)
  const suppressClick = useRef(false)
  const [choice, setChoice] = useState(initial)
  const [box, setBox] = useState(initialBox)
  const [scroll, setScroll] = useState(initialScroll)

  const text = kind === 'text'
  const waveform = kind === 'waveform'
  const fit = waveform || text || !box.width || !box.height ? 1 : Math.min(box.width / width, box.height / height)
  const min = text ? 0.8 : waveform ? 1 : Math.min(fit, 0.05)
  const max = text ? 3 : waveform ? 16 : Math.max(1, Math.min(Math.max(16, fit * 4), 2_000_000 / Math.max(width, height)))
  const scale = choice === 'fit' ? fit : clamp(choice, min, max)
  const stageWidth = Math.max(1, Math.floor((waveform ? box.width : width) * scale))
  const stageHeight = Math.max(1, Math.floor(height * scale))

  function readScroll() {
    const frame = frameRef.current
    const next = { left: frame.scrollLeft, top: frame.scrollTop, width: frame.clientWidth, height: frame.clientHeight }
    setScroll(previous => Object.keys(next).every(key => previous[key] === next[key]) ? previous : next)
  }

  useLayoutEffect(() => {
    const frame = frameRef.current
    function measure() {
      const next = { width: frame.offsetWidth, height: frame.offsetHeight }
      setBox(previous => next.width === previous.width && next.height === previous.height ? previous : next)
      readScroll()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    measure()
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const frame = frameRef.current
    const next = anchor.current
    anchor.current = null
    if (next) {
      const stage = stageRef.current
      frame.scrollLeft = Math.max(0, (frame.clientWidth - stage.offsetWidth) / 2) + stage.offsetWidth * next.x - next.toX
      frame.scrollTop = (text ? 0 : Math.max(0, (frame.clientHeight - stage.offsetHeight) / 2)) +
        stage.offsetHeight * next.y - next.toY
    } else if (!text) {
      frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2
      frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2
    }
    readScroll()
  }, [scale, stageWidth, stageHeight, box, text])

  function setZoom(next, from, to = from) {
    const frame = frameRef.current
    const rect = frame.getBoundingClientRect()
    const stage = stageRef.current
    const fromX = from ? from.x - rect.left : frame.clientWidth / 2
    const fromY = from ? from.y - rect.top : frame.clientHeight / 2
    const toX = to ? to.x - rect.left : fromX
    const toY = to ? to.y - rect.top : fromY
    const nextScale = next === 'fit' ? fit : next
    if (Math.abs(nextScale - scale) < 0.00001) {
      if (next !== choice) setChoice(next)
      if (from && to) frame.scrollBy(fromX - toX, fromY - toY)
      return
    }
    anchor.current = {
      x: clamp((frame.scrollLeft + fromX - Math.max(0, (frame.clientWidth - stage.offsetWidth) / 2)) / stage.offsetWidth, 0, 1),
      y: clamp((frame.scrollTop + fromY - (text ? 0 : Math.max(0, (frame.clientHeight - stage.offsetHeight) / 2))) / stage.offsetHeight, 0, 1),
      toX, toY,
    }
    setChoice(next)
  }

  function changeBy(factor, from, to) {
    setZoom(clamp(scale * factor, min, max), from, to)
  }

  useZoomGestures(frameRef, changeBy)

  function onKeyDown(event) {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
    const frame = event.currentTarget
    const dx = (Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')) * 48
    const dy = (Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')) * 48
    if (event.key === '+' || event.key === '=') changeBy(1.25)
    else if (event.key === '-') changeBy(0.8)
    else if (event.key === '0') setZoom(text ? 1 : 'fit')
    else if ((dx && frame.scrollWidth > frame.clientWidth) || (dy && frame.scrollHeight > frame.clientHeight)) {
      frame.scrollBy(dx, dy)
    } else return
    event.preventDefault()
  }

  function startDrag(event) {
    suppressClick.current = false
    const frame = event.currentTarget
    if (text || event.button !== 0 || event.pointerType === 'touch') return
    if (frame.scrollWidth <= frame.clientWidth && frame.scrollHeight <= frame.clientHeight) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: frame.scrollLeft, top: frame.scrollTop }
  }

  function moveDrag(event) {
    const start = drag.current
    if (start?.id !== event.pointerId) return
    if (!(event.buttons & 1)) {
      drag.current = null
      return
    }
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!suppressClick.current && Math.hypot(dx, dy) < 5) return
    const frame = event.currentTarget
    if (!suppressClick.current) frame.setPointerCapture(event.pointerId)
    suppressClick.current = true
    frame.scrollLeft = start.left - dx
    frame.scrollTop = start.top - dy
  }

  function stopDrag(event) {
    if (event.pointerId === drag.current?.id) drag.current = null
  }

  const zoomOut = tr ? 'Uzaklaştır' : 'Zoom out'
  const zoomIn = tr ? 'Yakınlaştır' : 'Zoom in'
  const pixelSize = tr ? 'Gerçek boyut (%100)' : 'Actual size (100%)'
  const percentage = Math.max(1, Math.round(scale * 100))
  const previewName = tr ? `${label} alanı` : `${label} area`
  const previewHint = tr
    ? 'İki parmakla veya Ctrl ve fare tekerleğiyle yakınlaştırın. + ve − tuşları yakınlaştırır, oklar kaydırır, 0 görünümü sıfırlar.'
    : 'Pinch or use Ctrl and the mouse wheel to zoom. Use plus and minus to zoom, arrow keys to pan, and 0 to reset the view.'

  return <div className="zoom-preview">
    <div className="zoom-tools" role="group" aria-label={tr ? 'Önizleme yakınlaştırma' : 'Preview zoom'}>
      <button type="button" className="btn icon-only" aria-label={zoomOut} title={zoomOut}
        aria-disabled={scale <= min + 0.00001} onClick={() => changeBy(0.8)}><Minus size={18}/></button>
      <span className="zoom-percent">
        <span className="sr-only">{tr ? 'Yakınlaştırma yüzdesi ' : 'Zoom percentage '}</span>
        {tr ? '%' + percentage : percentage + '%'}
      </span>
      <button type="button" className="btn icon-only" aria-label={zoomIn} title={zoomIn}
        aria-disabled={scale >= max - 0.00001} onClick={() => changeBy(1.25)}><Plus size={18}/></button>
      {!text && <button type="button" className="btn" aria-pressed={choice === 'fit'}
        onClick={() => setZoom('fit')}>{tr ? 'Sığdır' : 'Fit'}</button>}
      {!waveform && <button type="button" className="btn" aria-label={pixelSize} title={pixelSize}
        aria-pressed={choice === 1} onClick={() => setZoom(1)}>{tr ? '%100' : '100%'}</button>}
    </div>
    <div className={`viewport zoom-view ${className}`}>
      <div ref={frameRef} className={`zoom-scroll zoom-${kind}`} role="region" aria-label={previewName}
        aria-describedby={hint} tabIndex={0} data-scale={scale}
        onScroll={readScroll} onKeyDown={onKeyDown}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag}
        onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}
        onClickCapture={event => {
          if (!suppressClick.current) return
          suppressClick.current = false
          event.stopPropagation()
        }}>
        <div ref={stageRef} className="zoom-stage"
          style={text ? { '--preview-zoom': scale } : { width: stageWidth, height: waveform ? '100%' : stageHeight }}>
          {children({ ...scroll, stageWidth, stageHeight, scale })}
        </div>
      </div>
      <span className="sr-only" id={hint}>{previewHint}</span>
    </div>
  </div>
}
