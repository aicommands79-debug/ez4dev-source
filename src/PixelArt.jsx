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

function AtlasArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M1 2h29v27H1z"/>
    <path fill="var(--pixel-mid)" d="M2 3h16v14H2zm17 14h10v11H19z"/>
    <path fill="#9BC8FF" d="M19 3h10v13H19zM2 18h16v10H2z"/>
    <path fill="#fff" d="M8 5h4v2h2v2h2v2h-2v2h-2v2H8v-2H6v-2H4V9h2V7h2zM22 21h4v4h-4z"/>
    <path fill="#1542a8" d="M23 6h2v2h2v5h-6V8h2zM5 21h10v4H5z"/>
  </>
}

function ConvertArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M2 4h24v21H2z"/>
    <path fill="#9BC8FF" d="M3 5h22v19H3z"/>
    <path fill="white" d="M6 8h4v4H6z"/>
    <path fill="#2563EB" d="M3 21h2v-2h2v-2h2v-2h3v2h2v2h2v-4h2v-2h2v-2h2v2h2v2h1v9H3z"/>
    <path fill="var(--pixel-edge)" d="M20 18h4v2h2v2h2v2h2v2h-2v2h-2v2h-6v-3h-7v-6h7z"/>
    <path fill="#86bdff" d="M21 19h2v2h2v2h2v1h2v1h-2v2h-2v2h-4v-3h-7v-4h7z"/>
  </>
}

function TableArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M2 3h27v25H2z"/>
    <path fill="#2563EB" d="M3 4h25v6H3z"/>
    <path fill="#85bcff" d="M3 4h25v1H3zM3 11h6v16H3zm7 6h18v4H10z"/>
    <path fill="white" d="M10 11h18v5H10zm0 11h18v5H10z"/>
    <path fill="#153a8b" d="M3 16h25v1H3zm0 5h25v1H3zm15-10h1v16h-1z"/>
  </>
}

function PenArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M3 2h3v1h4v1h4v1h4v1h4v5h2v3h3v3h3v4h-3v3h-3v3h-3v3h-4v-3h-3v-3h-4v-2H6v-4H5v-4H4v-4H3z"/>
    <path fill="#75b3ff" d="M5 4h4v1h4v1h4v1h4v6h2v2h1v2h-3v2h-2v2h-2v2h-3v-2H7v-4H6v-4H5z"/>
    <path fill="#2563eb" d="M7 9h2v2h2v2h3v2h2v4h2v1h-2v2h-2v-2H8v-4H7zM16 24l9-9 4 4-10 10-4-4z"/>
    <path fill="#102959" d="M5 5h2v2h2v2h2v2h6v6h-6v-4h-1v-2H8V9H6V7H5z"/>
    <path fill="white" d="M13 13h2v2h-2zM17 24l8-8 1 1-8 8z"/>
  </>
}

function DiffArt() {
  return [0,1].map(n => <g key={n} transform={'translate(1 ' + (3+n*13) + ')'}>
    <path fill="var(--pixel-edge)" d="M0 0h29v12H0z"/>
    <path fill={n ? '#2563EB' : '#8ec4ff'} d="M1 1h27v10H1z"/>
    <path fill={n ? 'white' : '#112858'} d="M3 5h8v2H3zm11-1h11v1H14zm0 3h7v1h-7z"/>
    {!!n && <path fill="white" d="M6 2h2v8H6z"/>}
  </g>)
}

function CurveArt() {
  return <>
    <path fill="#80b6ff" d="M5 8h1v17H5zm20-4h1v18h-1z"/>
    <path fill="var(--pixel-mid)" d="M4 24h4v-2h2v-3h2v-3h2v-4h2V9h3V6h4V4h4v3h-3v2h-4v3h-2v3h-2v4h-2v3h-2v3h-2v2H4z"/>
    {[ [2,22],[22,2],[3,6],[23,20] ].map(([x,y],i) => <g key={x} transform={`translate(${x} ${y})`}>
      <rect width={i<2?7:5} height={i<2?7:5} fill="var(--pixel-edge)"/>
      <rect x="1" y="1" width={i<2?5:3} height={i<2?5:3} fill={i<2?'#2563EB':'#9bc8ff'}/>
    </g>)}
  </>
}

function TrimArt() {
  return <>
    <path fill="var(--pixel-pale)" d="M5 5h21v21H5z"/>
    <path fill="var(--pixel-mid)" d="M5 12h2v7H5zm3-4h2v15H8zm3-3h2v21h-2zm3 6h2v9h-2zm3 2h2v5h-2zm3-5h2v15h-2zm3 3h2v9h-2z"/>
    <path fill="#183d91" d="M1 2h6v2H4v23h3v2H1zm29 0v27h-6v-2h3V4h-3V2z"/>
    <path fill="#79b4ff" d="M1 2h1v27H1zm28 0h1v27h-1z"/>
  </>
}

function MapArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M1 6l10-4 9 4 10-4v23l-10 4-9-4-10 4z"/>
    <path fill="#97c5ff" d="M2 7l9-4v21l-9 4zM20 7l9-4v21l-9 4z"/>
    <path fill="#3678ee" d="M11 3l9 4v21l-9-4z"/>
    <path fill="#143473" d="M13 8h6v2h2v6h-2v2h-2v3h-2v-3h-2v-2h-2v-6h2zM4 21h3v2H4zm3-3h2v2H7zm15 2h3v2h-3zm3-3h2v2h-2z"/>
    <path fill="white" d="M14 11h4v4h-4z"/>
  </>
}

function MarkdownArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M0 5h31v21H0z"/>
    <path fill="#2563eb" d="M1 6h29v19H1z"/>
    <path fill="#91c2ff" d="M1 6h29v2H1z"/>
    <path fill="white" d="M4 10h3v2h2v2h2v-2h2v-2h3v11h-3v-6h-1v2H8v-2H7v6H4zm17 0h4v6h3v1h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-1v-1h-1v-1h3z"/>
  </>
}

function QrArt() {
  return <>
    {[[2,2],[18,2],[2,18]].map(([x,y],i) => <g key={i} transform={`translate(${x} ${y})`}>
      <path fill="var(--pixel-mid)" d="M0 0h11v11H0z"/>
      <path fill="var(--surface)" d="M2 2h7v7H2z"/>
      <path fill="var(--pixel-mid)" d="M4 4h3v3H4z"/>
    </g>)}
    <path fill="var(--pixel-mid)" d="M14 2h2v5h-2zm0 9h2v5h-2zM2 14h6v2H2zm8 0h2v2h-2zm8 0h6v2h-6zm8 0h3v6h-3zm-12 4h4v4h-2v3h-2zm6 0h4v6h-6v-2h2zm-6 9h6v2h-6zm8-1h4v-4h3v7h-7z"/>
  </>
}

function CameraArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M1 7h7V4h2V2h11v2h2v3h7v20H1z"/>
    <path fill="#2563EB" d="M2 8h7V5h2V3h9v2h2v3h7v18H2z"/>
    <path fill="#8bc3ff" d="M2 8h27v3H2zm9-5h9v2h-9z"/>
    <path fill="#102958" d="M10 10h11v2h2v10h-2v2H10v-2H8V12h2z"/>
    <path fill="#9bc8ff" d="M12 12h7v2h2v6h-2v2h-7v-2h-2v-6h2z"/>
    <path fill="#2563eb" d="M13 14h5v6h-5z"/>
    <path fill="white" d="M12 13h3v3h-3zm12-4h3v2h-3z"/>
  </>
}

function RegexArt() {
  return <>
    <path fill="var(--pixel-edge)" d="M2 19h9v9H2zM17 2h6v6h6v6h-5v2h2v2h2v3h-2v2h-3v-2h-2v-2h-2v2h-2v2h-3v-2h-2v-3h2v-2h2v-2h-5V8h6z"/>
    <path fill="#2563EB" d="M3 20h7v7H3zM18 3h4v6h6v4h-6v3h2v2h2v3h-3v-2h-2v-2h-2v2h-2v2h-3v-3h2v-2h2v-3h-6V9h6z"/>
    <path fill="#93c5ff" d="M3 20h7v2H3zM18 3h4v1h-4zm-6 6h16v1H12z"/>
  </>
}

const icons = {
  ATLAS: AtlasArt, CONVERT: ConvertArt, CSV: TableArt, SVG: PenArt, DIFF: DiffArt,
  EASING: CurveArt, TRIM: TrimArt, MAP: MapArt, MD: MarkdownArt, QR: QrArt, EXIF: CameraArt, REGEX: RegexArt,
  SLICER: SpriteArt, SCALER: ScalerArt, TILES: TileArt, SFX: SoundArt, FORMATTER: CodeArt, PALETTE: PaletteArt }

export function PixelIcon({ code }) {
  const Art = icons[code] ?? CodeArt
  return <svg className="pixel-icon" viewBox="0 0 31 31" aria-hidden="true" shapeRendering="crispEdges"><Art /></svg>
}
