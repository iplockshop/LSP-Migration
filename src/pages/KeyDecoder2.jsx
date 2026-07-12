import { useEffect, useMemo, useRef, useState } from "react"
import carKeys from "@/data/keys/car_keys.json"

// If you later add standard keys JSON, you can import it and plug it in.
// import standardKeys from "@/data/keys/Standart_keys.json"

export default function KeyDecoder() {
  /* =========================================================
     CONFIG / THEME (match your HTML look)
  ========================================================= */
  const THEME = {
    bg: "#0f172a",
    panel: "#111827",
    accent: "#38bdf8",
    text: "#e5e7eb",
    border: "#1f2933",
    red: "#ef4444",
    green: "#22c55e",
    yellow: "#facc15",
    pink: "#ff4da6",
  }

  const TIP_OFFSET = 12 // similar to main.py arrow tip offset in your HTML

  /* =========================================================
     REFS
  ========================================================= */
  const fileInputRef = useRef(null)
  const canvasRef = useRef(null)
  const containerRef = useRef(null)

  /* =========================================================
     DATA: use car_keys.json as the DB
  ========================================================= */
  const DB_CAR = useMemo(() => {
    // ensure array
    return Array.isArray(carKeys) ? carKeys : []
  }, [])

  // Group by make -> keyways
  const carMakes = useMemo(() => {
    const set = new Set(DB_CAR.map((k) => k.make).filter(Boolean))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [DB_CAR])

  const [activeTab, setActiveTab] = useState("Automotive") // Automotive | TypeMFG | Search (UI only)
  const [keyCategory, setKeyCategory] = useState("Car Keys") // Car Keys | Standard Keys (UI)
  const [mfg, setMfg] = useState(carMakes[0] || "")
  const [keyway, setKeyway] = useState("")
  const [panEnabled, setPanEnabled] = useState(true)

  const availableKeyways = useMemo(() => {
    const list = DB_CAR.filter((k) => k.make === mfg).map((k) => k.keyway).filter(Boolean)
    return Array.from(new Set(list)).sort((a, b) => a.localeCompare(b))
  }, [DB_CAR, mfg])

  useEffect(() => {
    // keep keyway valid when switching make
    if (!availableKeyways.length) {
      setKeyway("")
      return
    }
    if (!keyway || !availableKeyways.includes(keyway)) {
      setKeyway(availableKeyways[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mfg, availableKeyways.join("|")])

  const [selectedKey, setSelectedKey] = useState(null)
  const [decodeDisplay, setDecodeDisplay] = useState("Decode: —")

  /* =========================================================
     MAIN STATE (port of your HTML state object)
  ========================================================= */
  const stateRef = useRef({
    img: null,
    x: 50,
    y: 40,
    scale: 1.0,
    angle: 0,

    // guide lines
    depthLevels: 4,
    refYTop: 90,
    greenYTop: 160,
    refYBot: 300,
    greenYBot: 230,

    // spacing + shoulder
    redX: 220,
    spacingOffset: 0,
    spacingScale: 1.0,

    // points
    pointsTop: [],
    pointsBot: [],
    selectedCut: 0,
    selectedSide: "top", // top | bottom

    // key data
    currentSpaces: [],
    currentSides: "single", // single | double

    // drag
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
  })

  /* =========================================================
     CANVAS: resize observer + draw loop
  ========================================================= */
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const resize = () => {
      const rect = container.getBoundingClientRect()
      canvas.width = Math.max(1, Math.floor(rect.width))
      canvas.height = Math.max(1, Math.floor(rect.height))
      draw()
    }

    const ro = new ResizeObserver(resize)
    ro.observe(container)
    resize()

    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* =========================================================
     HELPERS (drawing)
  ========================================================= */
  function drawLine(ctx, x1, y1, x2, y2, c, w) {
    ctx.beginPath()
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }

  function drawArrow(ctx, x, y, c, direction) {
    // direction: 'down' | 'up'
    const dir = direction === "down" ? 1 : -1
    ctx.beginPath()
    ctx.strokeStyle = c
    ctx.lineWidth = 2
    ctx.moveTo(x, y - 14 * dir)
    ctx.lineTo(x, y + 12 * dir)
    ctx.lineTo(x - 12, y)
    ctx.moveTo(x, y + 12 * dir)
    ctx.lineTo(x + 12, y)
    ctx.stroke()
  }

  function drawDepthBox(ctx, x, y, txt, strokeColor) {
    ctx.fillStyle = "#020617"
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 1
    ctx.fillRect(x - 12, y - 10, 24, 20)
    ctx.strokeRect(x - 12, y - 10, 24, 20)
    ctx.fillStyle = "white"
    ctx.textAlign = "center"
    ctx.font = "10px Arial"
    ctx.fillText(txt, x, y + 4)
  }

  function drawGrid(ctx, canvasW, yStart, yEnd, label, colorShallow, colorDeep) {
    const s = stateRef.current
    const steps = Math.max(1, (s.depthLevels || 4) - 1)
    const total = yEnd - yStart

    for (let i = 0; i < (s.depthLevels || 4); i++) {
      const y = yStart + (total * i) / steps
      const color = i === 0 ? colorShallow : i === steps ? colorDeep : "#64748b"
      drawLine(ctx, 0, y, canvasW, y, color, 1)
      ctx.fillStyle = "#e5e7eb"
      ctx.font = "10px Arial"
      ctx.textAlign = "left"
      ctx.fillText(label + i, 5, y - 5)
    }
  }

  function calcDepthIdx(y, ref, green, reversed = false) {
    const s = stateRef.current
    const total = Math.abs(green - ref)
    const px = reversed ? ref - y : y - ref
    const step = total / Math.max(1, (s.depthLevels || 4) - 1)
    const idx = Math.max(0, Math.min((s.depthLevels || 4) - 1, Math.round(px / step)))
    return idx
  }

  /* =========================================================
     DRAW (ported from your HTML)
  ========================================================= */
  function draw() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    const s = stateRef.current

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // image draw
    if (s.img) {
      ctx.save()
      ctx.translate(s.x + (s.img.width * s.scale) / 2, s.y + (s.img.height * s.scale) / 2)
      ctx.rotate((s.angle * Math.PI) / 180)
      ctx.drawImage(
        s.img,
        -(s.img.width * s.scale) / 2,
        -(s.img.height * s.scale) / 2,
        s.img.width * s.scale,
        s.img.height * s.scale
      )
      ctx.restore()
    }

    // depth grids
    drawGrid(ctx, canvas.width, s.refYTop, s.greenYTop, "D", THEME.accent, THEME.green)
    if (s.currentSides === "double") {
      drawGrid(ctx, canvas.width, s.refYBot, s.greenYBot, "B", THEME.accent, THEME.green)
    }

    // spacing lines + arrows
    if (s.currentSpaces && s.currentSpaces.length > 0) {
      const maxS = Math.max(...s.currentSpaces)
      const baseScale = (400 / maxS) * s.spacingScale

      s.currentSpaces.forEach((sp, i) => {
        const SAFE_OFFSET = 30
        const firstCutX = s.redX + SAFE_OFFSET + s.spacingOffset
        const x = firstCutX + (maxS - sp) * baseScale

        // yellow spacing line
        drawLine(ctx, x, 0, x, canvas.height, "rgba(250, 204, 21, 0.4)", 2)

        // top arrow
        const isSelT = s.selectedCut === i && s.selectedSide === "top"
        drawArrow(ctx, x, s.pointsTop[i], isSelT ? "#00ffff" : THEME.pink, "down")
        const depthT = calcDepthIdx(s.pointsTop[i] + TIP_OFFSET, s.refYTop, s.greenYTop, false)
        const TOP_LABEL_OFFSET = 50
        drawDepthBox(
        ctx,
        x,
        s.refYTop - TOP_LABEL_OFFSET,
        `D${depthT}`,
        THEME.accent
        )

        // bottom arrow
        if (s.currentSides === "double") {
          const isSelB = s.selectedCut === i && s.selectedSide === "bottom"
          drawArrow(ctx, x, s.pointsBot[i], isSelB ? "#00ffff" : THEME.pink, "up")
          const depthB = calcDepthIdx(s.pointsBot[i] - TIP_OFFSET, s.refYBot, s.greenYBot, true)
          const BOT_LABEL_OFFSET = 50
            drawDepthBox(
            ctx,
            x,
            s.refYBot + BOT_LABEL_OFFSET,
            `B${depthB}`,
            THEME.green
            )
        }
      })
    }

    // red shoulder line
    drawLine(ctx, s.redX, 0, s.redX, canvas.height, THEME.red, 3)
  }

  /* =========================================================
     APPLY KEY (from car_keys.json)
  ========================================================= */
function applyKey() {
  const found = DB_CAR.find(
    (k) => k.make === mfg && k.keyway === keyway
  )
  if (!found) return

  setSelectedKey(found)

  const s = stateRef.current

  s.currentSides = found.sides === 2 ? "double" : "single"
  s.currentSpaces = Array.isArray(found.spacingA) ? found.spacingA : []
  s.depthLevels = found.depthLevels || 4

  const cuts = found.cuts || s.currentSpaces.length

  // 🔥 FORCE START POSITION
  s.selectedCut = 0
  s.selectedSide = "top"

  // 🔥 RESET ALL ARROWS RELATIVE TO CUT #0

s.pointsTop = new Array(cuts).fill(s.refYTop)   // start at D0 line
s.pointsBot = new Array(cuts).fill(s.refYBot)   // start at B0 line

  setDecodeDisplay("Decode: —")
  draw()
}

  /* =========================================================
     DECODE
  ========================================================= */
  function decode() {
    const s = stateRef.current
    if (!selectedKey) return

    let topCode = ""
    for (const y of s.pointsTop) {
      topCode += String(calcDepthIdx(y + TIP_OFFSET, s.refYTop, s.greenYTop, false) + 1)
    }

    let result = `Decode: ${topCode}`
    if (s.currentSides === "double") {
      let botCode = ""
      for (const y of s.pointsBot) {
        botCode += String(calcDepthIdx(y - TIP_OFFSET, s.refYBot, s.greenYBot, true) + 1)
      }
      result = `Top: ${topCode} | Bot: ${botCode}`
    }
    setDecodeDisplay(result)
  }

  /* =========================================================
     IMAGE OPS
  ========================================================= */
  function openFilePicker() {
    fileInputRef.current?.click()
  }

  function handleImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        stateRef.current.img = img
        draw()
      }
      img.src = String(ev.target?.result || "")
    }
    reader.readAsDataURL(file)
  }

  function rotateImg(deg) {
    stateRef.current.angle += deg
    draw()
  }

  function rotateFine(deg) {
    stateRef.current.angle += deg
    draw()
  }

  function mirrorImg() {
    // quick mirror: flip scale X by drawing mirrored image next time
    // simplest: create an offscreen mirrored image
    const s = stateRef.current
    if (!s.img) return

    const off = document.createElement("canvas")
    off.width = s.img.width
    off.height = s.img.height
    const octx = off.getContext("2d")
    octx.translate(off.width, 0)
    octx.scale(-1, 1)
    octx.drawImage(s.img, 0, 0)

    const mirrored = new Image()
    mirrored.onload = () => {
      s.img = mirrored
      draw()
    }
    mirrored.src = off.toDataURL("image/png")
  }

  /* =========================================================
     MOVE / ZOOM / GUIDES / CUT ADJUST
  ========================================================= */
  function moveImg(dx, dy) {
    stateRef.current.x += dx
    stateRef.current.y += dy
    draw()
  }

  function updateZoom(v) {
    stateRef.current.scale = Number(v) / 100
    draw()
  }

  function adjGuide(prop, val) {
    stateRef.current[prop] += val
    draw()
  }

  function moveSelectedCut(dir) {
  const s = stateRef.current

  const levels = Math.max(2, s.depthLevels || 4)

  if (s.selectedSide === "top") {
    const total = s.greenYTop - s.refYTop
    const step = total / (levels - 1)

    let idx = Math.round((s.pointsTop[s.selectedCut] - s.refYTop) / step)
    idx = Math.max(0, Math.min(levels - 1, idx + dir))

    s.pointsTop[s.selectedCut] = s.refYTop + idx * step
  } else {
    const total = s.refYBot - s.greenYBot
    const step = total / (levels - 1)

    let idx = Math.round((s.refYBot - s.pointsBot[s.selectedCut]) / step)
    idx = Math.max(0, Math.min(levels - 1, idx + dir))

    s.pointsBot[s.selectedCut] = s.refYBot - idx * step
  }

  draw()
}

  /* =========================================================
     CANVAS MOUSE (drag pan OR move cut)
  ========================================================= */
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const onDown = (e) => {
      const s = stateRef.current
      s.isDragging = true
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top
      s.dragStartX = mx
      s.dragStartY = my

      // find closest cut column, select it
      if (s.currentSpaces?.length) {
        const maxS = Math.max(...s.currentSpaces)
        const baseScale = (400 / maxS) * s.spacingScale

        let best = { i: -1, dist: Infinity, which: "top" }

        s.currentSpaces.forEach((sp, i) => {
            const SAFE_OFFSET = 30
            const firstCutX = s.redX + SAFE_OFFSET + s.spacingOffset
            const x = firstCutX + (maxS - sp) * baseScale
          const dx = Math.abs(mx - x)
          if (dx < 25) {
            // pick side by y proximity
            const dTop = Math.abs(my - (s.pointsTop[i] ?? my))
            const dBot = Math.abs(my - (s.pointsBot[i] ?? my))
            const which = s.currentSides === "double" && dBot < dTop ? "bottom" : "top"
            const dist = dx + Math.min(dTop, dBot) * 0.02
            if (dist < best.dist) best = { i, dist, which }
          }
        })

        if (best.i >= 0) {
          s.selectedCut = best.i
          s.selectedSide = best.which
        }
      }

      draw()
    }

    const onMove = (e) => {
      const s = stateRef.current
      if (!s.isDragging) return
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top

      const dx = mx - s.dragStartX
      const dy = my - s.dragStartY

      // If pan enabled and shift NOT held => pan image
      // If shift held OR pan disabled => move selected cut
      if (panEnabled && !e.shiftKey) {
        s.x += dx
        s.y += dy
      } else {
        if (s.selectedSide === "top") s.pointsTop[s.selectedCut] = my
        else s.pointsBot[s.selectedCut] = my
      }

      s.dragStartX = mx
      s.dragStartY = my
      draw()
    }

    const onUp = () => {
      stateRef.current.isDragging = false
    }

    canvas.addEventListener("mousedown", onDown)
    canvas.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)

    return () => {
      canvas.removeEventListener("mousedown", onDown)
      canvas.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [panEnabled])

  /* =========================================================
     UI: right panel output text
  ========================================================= */
  const dataOutputText = useMemo(() => {
    if (!selectedKey) {
      return "Depths:\nSide A Spaces:\nSide B Spaces:"
    }
    const depths = Array.isArray(selectedKey.depths) ? selectedKey.depths.join(", ") : "—"
    const a = Array.isArray(selectedKey.spacingA) ? selectedKey.spacingA.join(", ") : "—"
    const b = Array.isArray(selectedKey.spacingB) ? selectedKey.spacingB.join(", ") : "—"
    return `Depths:\n${depths}\n\nSide A Spaces:\n${a}\n\nSide B Spaces:\n${b}`
  }, [selectedKey])

  /* =========================================================
     RENDER
  ========================================================= */
  return (
    <div className="kdp-root">
      <style>{`
/* ================= ROOT ================= */
.kdp-root {
  position: relative;
  height: calc(100vh - 64px); /* main app header */
  background: ${THEME.bg};
  color: ${THEME.text};

  display: flex;              /* 🔥 REQUIRED */
  flex-direction: column;     /* 🔥 REQUIRED */

  overflow: hidden;
}

/* ================= HEADER (APP INTERNAL) ================= */
.kdp-header {
  height: 50px;
  background: ${THEME.panel};
  display: flex;
  align-items: center;
  padding: 0 12px;
  justify-content: space-between;
  border-bottom: 1px solid ${THEME.border};
  gap: 10px;
  flex: 0 0 auto;
}

.kdp-header .left {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}

/* ================= MAIN GRID ================= */
.kdp-main {
  position: relative;
  flex: 1;
  overflow: hidden;

  /* 🔥 CRITICAL */
  min-height: 0;
}

/* ================= LEFT PANEL ================= */
.kdp-sidebar {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;

  width: 180px; /* SAME width as before */

  background: ${THEME.panel};
  padding: 10px;
  border-right: 1px solid ${THEME.border};

  display: flex;
  flex-direction: column;
  overflow: hidden;

  z-index: 20;
}

/* ================= CENTER COLUMN ================= */
.kdp-center {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  padding-left: 180px;
  padding-right: 280px;

  /* 🔥 THIS IS WHY YOU DIDN’T SEE THE FOOTER GROW */
  padding-bottom: 280px; /* SAME AS FOOTER HEIGHT */
}

.kdp-canvasWrap canvas {
  width: 100%;
  height: 100%;
}

.kdp-center-header {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  background: ${THEME.panel};
  border-bottom: 1px solid ${THEME.border};
  flex: 0 0 auto;
}

/* ================= RIGHT PANEL ================= */
.kdp-right {
  position: absolute;
  top: 0;
  bottom: 0;
  right: 0;

  width: 280px; /* SAME width as before */

  background: ${THEME.panel};
  padding: 10px;
  border-left: 1px solid ${THEME.border};

  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;

  z-index: 20;
}

/* ================= FOOTER CONTROLS ================= */

/* ================= COMMON UI ================= */
.kdp-btn {
  background: #1f2933;
  color: ${THEME.text};
  border: 1px solid #334155;
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  margin: 2px 0;
  font-size: 12px;
  transition: 0.2s;
  white-space: nowrap;
}

.kdp-btn:hover {
  background: ${THEME.accent};
  color: #020617;
}

.kdp-section {
  color: #93c5fd;
  font-weight: bold;
  font-size: 11px;
  margin: 12px 0 6px 0;
  text-transform: uppercase;
}

.kdp-select,
.kdp-input {
  width: 100%;
  background: #0b1220;
  border: 1px solid ${THEME.border};
  color: white;
  padding: 6px;
  margin-bottom: 8px;
  border-radius: 4px;
  box-sizing: border-box;
  font-size: 13px;
}

/* ================= TABS ================= */
.kdp-tabsRow {
  display: flex;
  gap: 2px;
  margin-bottom: 10px;
}

.kdp-tabBtn {
  flex: 1;
  padding: 8px;
  border-radius: 4px;
  border: 1px solid #334155;
  font-size: 12px;
  cursor: pointer;
  background: #1f2933;
  color: ${THEME.text};
}

.kdp-tabBtn.active {
  background: ${THEME.bg};
  border-color: ${THEME.accent};
}

/* ================= OUTPUT ================= */
.kdp-output {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-size: 13px;
  background: #0b1220;
  padding: 10px;
  border-radius: 4px;
  flex: 1;
  overflow: hidden;
  white-space: pre-wrap;
  color: ${THEME.text};
  border: 1px solid ${THEME.border};
}

.kdp-decode {
  color: ${THEME.accent};
  font-size: 18px;
  font-weight: 700;
  white-space: nowrap;
}

/* ================= DPAD ================= */
.kdp-dpad {
  display: grid;
  grid-template-rows: auto auto auto;
  justify-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.kdp-dpad-mid {
  display: flex;
  gap: 8px;
}

.kdp-dpad-btn {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: #1f2933;
  border: 1px solid #334155;
  color: #e5e7eb;
  font-size: 18px;
  cursor: pointer;
}

.kdp-dpad-btn:hover {
  background: ${THEME.accent};
  color: #020617;
}

.kdp-dpad-ok {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: ${THEME.accent};
  border: 1px solid #334155;
  color: #020617;
  font-weight: 900;
  cursor: pointer;
}

/* ================= FOOTER CTRL GROUP ================= */
.kdp-ctrlGroup {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 10px;
  min-width: 90px;
  gap: 4px;
}

.kdp-ctrlBtns {
  display: flex;
  gap: 4px;
}

.kdp-smallBtn {
  background: #1f2933;
  color: ${THEME.text};
  border: 1px solid #334155;
  padding: 6px 10px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

.kdp-smallBtn:hover {
  background: ${THEME.accent};
  color: #020617;
}

/* ================= KEY IMAGE ================= */
.kdp-keyPreview {
  background: #020617;
  border: 1px solid #334155;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 6px;
  max-height: 220px;
}

.kdp-keyPreview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.kdp-keyPlaceholder {
  font-size: 12px;
  color: #64748b;
  text-align: center;
}
`}</style>

<div className="kdp-center-header">
  <button className="kdp-btn" onClick={openFilePicker}>Open</button>
  <button className="kdp-btn" onClick={decode}>Decode</button>
  <button className="kdp-btn" onClick={() => rotateImg(90)}>Rotate CW</button>
  <button className="kdp-btn" onClick={() => rotateImg(-90)}>Rotate CCW</button>
  <button className="kdp-btn" onClick={mirrorImg}>Mirror</button>

  <div className="kdp-decode">{decodeDisplay}</div>
</div>
    
      {/* ================= MAIN ================= */}
      <div className="kdp-main">
        {/* LEFT SIDEBAR */}
        <aside className="kdp-sidebar">
          <div className="kdp-section">Move Image</div>

<div className="kdp-dpad">
  <button className="kdp-dpad-btn" onClick={() => moveImg(0, -10)}>▲</button>

  <div className="kdp-dpad-mid">
    <button className="kdp-dpad-btn" onClick={() => moveImg(-10, 0)}>◀</button>
    <button className="kdp-dpad-ok" onClick={() => { /* later: snap */ }}>OK</button>
    <button className="kdp-dpad-btn" onClick={() => moveImg(10, 0)}>▶</button>
  </div>

  <button className="kdp-dpad-btn" onClick={() => moveImg(0, 10)}>▼</button>
</div>

          <div className="section-label">Select Cut</div>
            <div className="kdp-section">Select Cut</div>

            <button
            className="kdp-btn"
            onClick={() => {
                const s = stateRef.current
                s.selectedCut = Math.max(0, s.selectedCut - 1)
                draw()
            }}
            >
            ◀ Prev Cut
            </button>

            <button
            className="kdp-btn"
            onClick={() => {
                const s = stateRef.current
                const max = (s.pointsTop?.length || 1) - 1
                s.selectedCut = Math.min(max, s.selectedCut + 1)
                draw()
            }}
            >
            Next Cut ▶
            </button>

          <button className="kdp-btn" onClick={() => moveImg(-10, 0)}>Left</button>
          <button className="kdp-btn" onClick={() => moveImg(10, 0)}>Right</button>

          <div className="kdp-section">Zoom</div>
          <input
            className="kdp-input"
            type="range"
            min="30"
            max="250"
            defaultValue="100"
            onInput={(e) => updateZoom(e.target.value)}
          />
          <label className="kdp-inlineCheck">
            <input
              type="checkbox"
              checked={panEnabled}
              onChange={(e) => setPanEnabled(e.target.checked)}
            />
            Enable Drag Pan
          </label>

          <div className="kdp-section">Fine Rotate</div>
          <button className="kdp-btn" onClick={() => rotateFine(-1)}>Rotate -1°</button>
          <button className="kdp-btn" onClick={() => rotateFine(1)}>Rotate +1°</button>
          <button className="kdp-btn" onClick={() => rotateFine(-5)}>Rotate -5°</button>
          <button className="kdp-btn" onClick={() => rotateFine(5)}>Rotate +5°</button>

          <div className="kdp-section">Adjust Cut</div>
            <button onClick={() => moveSelectedCut(-1)}>Up</button>
            <button onClick={() => moveSelectedCut(1)}>Down</button>
          <div className="kdp-section">Quick Info</div>
          <div style={{ fontSize: 12, lineHeight: 1.4, color: THEME.text }}>
            Drag on canvas:
            <br />• Pan image (if enabled)
            <br />• Hold <b>Shift</b> to move selected cut
          </div>
        </aside>

        {/* CANVAS */}
        <div className="kdp-center">
  
  <main className="kdp-canvasWrap" ref={containerRef}>
    <canvas ref={canvasRef} />
  </main>
  
      {/* ================= FOOTER CONTROLS ================= */}
      <footer className="kdp-footer">
        <CtrlGroup label="Top Blue Y" onMinus={() => adjGuide("refYTop", -2)} onPlus={() => adjGuide("refYTop", 2)} />
        <CtrlGroup label="Top Green Y" onMinus={() => adjGuide("greenYTop", -2)} onPlus={() => adjGuide("greenYTop", 2)} />
        <CtrlGroup label="Bot Blue Y" onMinus={() => adjGuide("refYBot", -2)} onPlus={() => adjGuide("refYBot", 2)} />
        <CtrlGroup label="Bot Green Y" onMinus={() => adjGuide("greenYBot", -2)} onPlus={() => adjGuide("greenYBot", 2)} />
        <CtrlGroup label="Red X (Shoulder)" onMinus={() => adjGuide("redX", -2)} onPlus={() => adjGuide("redX", 2)} />
        <CtrlGroup label="Yellow X (Spaces)" onMinus={() => adjGuide("spacingOffset", -2)} onPlus={() => adjGuide("spacingOffset", 2)} />
        <CtrlGroup
          label="Spacing Scale"
          onMinus={() => adjGuide("spacingScale", -0.01)}
          onPlus={() => adjGuide("spacingScale", 0.01)}
        />
      </footer>
</div>


        {/* RIGHT PANEL */}
       {/* RIGHT PANEL */}
<aside className="kdp-right">

  {/* TOP — KEY SELECTION */}
  <div>
    <div className="kdp-section">Step 1: Select Correct Key Type</div>

    <div className="kdp-tabsRow">
      <button
        className={`kdp-tabBtn ${activeTab === "Automotive" ? "active" : ""}`}
        onClick={() => setActiveTab("Automotive")}
      >
        Automotive
      </button>
      <button
        className={`kdp-tabBtn ${activeTab === "TypeMFG" ? "active" : ""}`}
        onClick={() => setActiveTab("TypeMFG")}
      >
        Type / MFG
      </button>
      <button
        className={`kdp-tabBtn ${activeTab === "Search" ? "active" : ""}`}
        onClick={() => setActiveTab("Search")}
      >
        Search
      </button>
    </div>

    <div className="kdp-tabsRow">
      <button
        className={`kdp-tabBtn ${keyCategory === "Car Keys" ? "active" : ""}`}
        onClick={() => setKeyCategory("Car Keys")}
      >
        Car Keys
      </button>
      <button
        className={`kdp-tabBtn ${keyCategory === "Standard Keys" ? "active" : ""}`}
        onClick={() => setKeyCategory("Standard Keys")}
      >
        Standard Keys
      </button>
    </div>

    <label style={{ fontSize: 12 }}>Select Manufacturer:</label>
    <select
      className="kdp-select"
      value={mfg}
      onChange={(e) => setMfg(e.target.value)}
    >
      {carMakes.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>

    <label style={{ fontSize: 12 }}>Select Keyway:</label>
    <select
      className="kdp-select"
      value={keyway}
      onChange={(e) => setKeyway(e.target.value)}
    >
      {availableKeyways.map((k) => (
        <option key={k} value={k}>
          {k}
        </option>
      ))}
    </select>

    <button
      className="kdp-btn"
      style={{
        width: "100%",
        background: THEME.accent,
        color: "black",
        fontWeight: 800,
        padding: "10px",
        border: `1px solid ${THEME.border}`,
        marginTop: 4,
      }}
      onClick={applyKey}
    >
      Apply Key
    </button>
  </div>

  {/* MIDDLE — KEY BLANK IMAGE */}
  <div className="kdp-keyPreview">
    {selectedKey?.templateImage ? (
  <img
    src={`/keys/images/${selectedKey.templateImage}`}
    alt={`${selectedKey.make} ${selectedKey.keyway}`}
    style={{
      maxWidth: "100%",
      maxHeight: "160px",
      objectFit: "contain"
    }}
  />
) : (
  <div className="kdp-keyPlaceholder">
    No key image
  </div>
)}

  </div>

  {/* BOTTOM — DATA OUTPUT */}
  <div>
    <div className="kdp-section">Key Data Output</div>
    <div className="kdp-output">{dataOutputText}</div>
  </div>

</aside>

      </div>

    </div>
  )

  /* =========================================================
     SMALL COMPONENT (kept inside same file)
  ========================================================= */
  function CtrlGroup({ label, onMinus, onPlus }) {
    return (
      <div className="kdp-ctrlGroup">
        <span>{label}</span>
        <div className="kdp-ctrlBtns">
          <button className="kdp-smallBtn" onClick={onMinus}>
            -
          </button>
          <button className="kdp-smallBtn" onClick={onPlus}>
            +
          </button>
        </div>
      </div>
    )
  }
}
