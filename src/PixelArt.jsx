// Small integer coordinates keep the illustrations aligned to their pixel grids.
export function Mascot() {
  return <svg className="mascot" aria-hidden="true" viewBox="0 0 43 29" shapeRendering="crispEdges">
    <g fill="var(--pixel-mid)">
      <path d="M4 7h1v2h2v1H5v2H4v-2H2V9h2zM37 2h1v2h2v1h-2v2h-1V5h-2V4h2z"/>
      <path opacity=".5" d="M33 9h1v1h-1zM7 21h1v1H7zm31-5h1v2h2v1h-2v2h-1v-2h-2v-1h2zM9 3h1v1H9z"/>
    </g>
    <path fill="var(--pixel-pale)" d="M8 27h25v1H8z"/>
    <g fill="var(--pixel-edge)">
      <path d="M18 1h4v4h-1v2h7v1h2v2h1v3h2v7h-2v2h-2v1h-2v2h2v3h-7v-4h-4v4h-7v-3h2v-2h-2v-1H9v-2H7v-7h2v-3h1V8h2V7h7V5h-1z"/>
      <path fill="#2563EB" d="M19 2h2v2h-2zM12 8h16v1h2v12h-2v1H12v-1h-2V9h2zM8 14h1v5H8zm23 0h1v5h-1zM14 24h3v3h-5v-1h2zm9 0h3v2h2v1h-5z"/>
      <path fill="#80BCFF" d="M12 8h15v1H12zm-2 2h1v4h-1zm1-1h1v1h-1zm8-7h1v1h-1zm-5 22h2v1h-2zm9 0h2v1h-2z"/>
      <path fill="#1444BC" d="M10 19h2v1h16v-1h1v-8h1v10h-2v1H12v-1h-2z"/>
      <path d="M13 11h14v1h1v7h-1v1H13v-1h-1v-7h1z"/>
      <path fill="#FFFFFF" d="M15 13h2v1h1v1h1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h-1v-1h-1z"/>
      <path className="terminal-cursor" fill="#FFF" d="M20 17h5v1h-5z"/>
    </g>
  </svg>
}

function SpriteArt() {
  return <>
    <path fill="var(--pixel-mid)" d="M1 2h7v1H2v6H1zm22 0h7v7h-1V3h-6zM1 22h1v6h6v1H1zm28 0h1v7h-7v-1h6z"/>
    <path fill="var(--pixel-edge)" d="M11 5h9v2h3v3h2v3h1v12h-4v-2h-3v2h-7v-2H9v2H5V13h1v-3h2V7h3z"/>
    <path fill="#2563EB" d="M12 6h7v2h3v3h2v3h1v10h-2v-2h-5v2h-5v-2H8v2H6V14h1v-3h2V8h3z"/>
    <path fill="#7DB7FF" d="M12 6h7v1h-7v2h-2v2H9v3H8v3H6v-3h1v-3h2V8h3z"/>
    <path fill="#1645B9" d="M23 14h2v10h-2v-2h-5v2h-5v-2H8v2H6v-3h14v-1h2v-2h1z"/>
    <path fill="white" d="M9 12h5v6H9zm8 0h5v6h-5z"/>
    <path fill="#101F40" d="M11 14h3v3h-3zm8 0h3v3h-3z"/>
  </>
}

function ScalerArt() {
  return <>
    <path fill="var(--pixel-pale)" d="M3 6h20v21H3z"/>
    <path fill="var(--pixel-mid)" d="M2 5h4v1H3v3H2zm6 0h3v1H8zm5 0h3v1h-3zM2 11h1v3H2zm0 5h1v3H2zm20 0h1v3h-1zm0 5h1v3h-1zm0 5h1v2h-3v-1h2zm-7 1h3v1h-3z"/>
    <path fill="var(--pixel-edge)" d="M1 18h11v11H1zM19 2h11v11h-5V10h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1V9h1V8h1V7h-1z"/>
    <path fill="#2563EB" d="M2 19h9v9H2zM20 3h9v9h-3V8h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1V9h1V8h1V7h1V6h-3z"/>
    <path fill="#8DC6FF" d="M2 19h9v1H3v7H2zM20 3h9v1h-9z"/>
  </>
}

function TileArt() {
  return [0,1,2,3].map(i => <g key={i} transform={`translate(${i % 2 * 14 + 2} ${Math.floor(i / 2) * 14 + 2})`}>
    <path fill="var(--pixel-edge)" d="M0 0h12v12H0z"/>
    <path fill={i === 1 || i === 2 ? '#A4CCFF' : '#2563EB'} d="M1 1h10v10H1z"/>
    <path fill="white" opacity=".64" d="M1 1h10v1H2v5H1z"/>
    <path fill="#143B9A" opacity=".5" d="M1 9h8V6h2v5H1z"/>
  </g>)
}

function SoundArt() {
  return [4,10,18,10,26,16,8,20,12,4].map((height, i) =>
    <g key={i} transform={`translate(${1 + i * 3} ${15 - height / 2})`}>
      <rect width="2" height={height} fill="var(--pixel-mid)"/>
      <rect width="2" height={height * .24} fill="#89BDFF"/>
      <rect y={height - 2} width="2" height="2" fill="var(--pixel-edge)"/>
    </g>)
}

function CodeArt() {
  return <>
    {[false,true].map(flip => <g key={String(flip)} transform={flip ? 'translate(31 0) scale(-1 1)' : ''}>
      <path fill="var(--pixel-edge)" d="M7 3h4v5H9v5H8v1H7v3h1v1h1v5h2v5H7v-1H5v-2H4v-6H3v-1H1v-5h2v-1h1V6h1V4h2z"/>
      <path fill="#3477FA" d="M7 4h3v3H8v5H7v2H5v3h2v2h1v5h2v3H7v-1H6v-2H5v-6H4v-1H2v-3h2v-1h1V7h1V5h1z"/>
    </g>)}
    <path fill="var(--pixel-mid)" d="M10 14h3v3h-3zm4 0h3v3h-3zm4 0h3v3h-3z"/>
  </>
}

function PaletteArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M3 2h11v9l6-6 8 8-6 6h8v11H6v-1H4v-2H3z"/>
    <path fill="#A0C6FF" d="M11 20h18v9H11z"/>
    <path fill="#507BEE" d="M21 20h4v9h-4z"/>
    <path fill="var(--pixel-edge)" d="M5 20L20 5l8 8-16 16H6z"/>
    <path fill="#73A6FF" d="M8 19L20 7l6 6-15 15z"/>
    <path fill="#2350C5" d="M12 15l6 6-4 4-6-6z"/>
    <path fill="#B6DEFF" d="M20 7l6 6-3 3-6-6z"/>
    <path fill="var(--pixel-edge)" d="M3 2h11v25h-1v2h-2v1H6v-1H4v-2H3z"/>
    <path fill="#2563EB" d="M4 3h9v24h-1v1h-2v1H7v-1H5v-1H4z"/>
    <path fill="#72B2FF" d="M4 3h9v5H4z"/>
    <path fill="#1444BC" d="M4 14h9v6H4z"/>
    <path fill="#F1F6FF" d="M4 20h9v7h-1v1h-2v1H7v-1H5v-1H4z"/>
    <path fill="#123678" d="M7 23h3v3H7z"/>
  </>
}

const icons = { SLICER: SpriteArt, SCALER: ScalerArt, TILES: TileArt, SFX: SoundArt, FORMATTER: CodeArt, PALETTE: PaletteArt }

export function PixelIcon({ code }) {
  const Art = icons[code] ?? CodeArt
  return <svg className="pixel-icon" viewBox="0 0 31 31" aria-hidden="true" shapeRendering="crispEdges"><Art /></svg>
}
