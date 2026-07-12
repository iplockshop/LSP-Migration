import { useEffect, useMemo, useRef, useState } from "react"
import carKeys from "@/data/keys/car_keys.json"
import KeyForm from "../components/modules/key-data/KeyForm";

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
  const EMPTY_KEY = {
  id: crypto.randomUUID(),
  make: "",
  keyway: "",
  spacingA: [],
  spacingB: [],
  sides: 1,
  depthLevels: 4,
  templateImage: "",
};
  const [activeTab, setActiveTab] = useState("Automotive") // Automotive | TypeMFG | Search (UI only)
  const [keyCategory, setKeyCategory] = useState("Car Keys") // Car Keys | Standard Keys (UI)
  const [mfg, setMfg] = useState(carMakes[0] || "")
  const [keyway, setKeyway] = useState("")
  const [panEnabled, setPanEnabled] = useState(true)
  const [showDbManager, setShowDbManager] = useState(false);
 const [dbList, setDbList] = useState(() =>
  (Array.isArray(carKeys) ? carKeys : []).map((k) => ({
    ...k,
    id: k.id ?? crypto.randomUUID(),
    spacingA: Array.isArray(k.spacingA) ? [...k.spacingA] : [],
    spacingB: Array.isArray(k.spacingB) ? [...k.spacingB] : [],
  }))
);

  const [editingKey, setEditingKey] = useState(null)
  const [showKeyForm, setShowKeyForm] = useState(false)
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
    redX: 50,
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
  const dir = direction === "down" ? 1 : -1;
  ctx.beginPath();
  ctx.strokeStyle = c;
  ctx.lineWidth = 2;
  
  // The 'y' passed here is now the exact TIP of the arrow
  // We draw the vertical stem backwards from the tip
  ctx.moveTo(x, y); 
  ctx.lineTo(x, y - (24 * dir)); 
  
  // Draw the "V" head at the tip
  ctx.moveTo(x, y);
  ctx.lineTo(x - 12, y - (12 * dir));
  ctx.moveTo(x, y);
  ctx.lineTo(x + 12, y - (12 * dir));
  
  ctx.stroke();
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
        // This allows the spacingOffset to move the lines left/right relative to the Red Shoulder
        const x = s.redX + s.spacingOffset + ((maxS - sp) * baseScale);
        // yellow spacing line
        drawLine(ctx, x, 0, x, canvas.height, "rgba(250, 204, 21, 0.4)", 2)

        // top arrow
        const isSelT = s.selectedCut === i && s.selectedSide === "top"
        drawArrow(ctx, x, s.pointsTop[i], isSelT ? "#00ffff" : THEME.pink, "down")
        const depthT = calcDepthIdx(s.pointsTop[i], s.refYTop, s.greenYTop, false);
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
          const depthB = calcDepthIdx(s.pointsBot[i], s.refYBot, s.greenYBot, true);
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

// 🔥 RESET ALL ARROWS SO THE TIP TOUCHES THE D0/B0 LINE
// For Top: Arrow moves UP by 12px so tip is on the line
// For Bottom: Arrow moves DOWN by 12px so tip is on the line
s.pointsTop = new Array(cuts).fill(s.refYTop - TIP_OFFSET); 
s.pointsBot = new Array(cuts).fill(s.refYBot + TIP_OFFSET);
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
      topCode += String(calcDepthIdx(y, s.refYTop, s.greenYTop, false) + 1);
    }

    let result = `Decode: ${topCode}`
    if (s.currentSides === "double") {
      let botCode = ""
      for (const y of s.pointsBot) {
        botCode += String(calcDepthIdx(y, s.refYBot, s.greenYBot, true) + 1);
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
            const x = s.redX + s.spacingOffset + ((maxS - sp) * baseScale);            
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
        .kdp-root {
        position: relative;
        min-height: 100vh;
        background: ${THEME.bg};
        color: ${THEME.text};
        display: flex;
        flex-direction: column;
        overflow-x: hidden;
        overflow-y: auto;
        }
@media (max-width: 768px) {
  .kdp-main {
    flex-direction: column;
    height: auto;
  }

  .kdp-sidebar,
  .kdp-right {
    width: 100%;
  }

  .kdp-center {
    min-height: 260px;
  }
}

        /* HEADER */
        .kdp-center-header {
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: ${THEME.panel};
          border-bottom: 1px solid ${THEME.border};
          flex: 0 0 auto;
        }

        /* MAIN CONTENT AREA */
        /* MAIN CONTENT AREA */
.kdp-main {
  display: flex;
  /* Changed from 350px to 450px to make it 1 inch longer */
  flex: 0 0 450px; 
  height: 450px;
  overflow: hidden;
}
        
        /* DATABASE MODAL (New) */
            .db-overlay {
            position: fixed;
            top: 0; left: 0;
            width: 100vw; height: 100vh;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            }
            .db-modal {
            background: #111827;
            width: 90%;
            height: 85%;
            border: 1px solid #334155;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            padding: 20px;
            }
            .db-table-scroll { flex: 1; overflow-y: auto; margin-top: 15px; }
            .db-table { width: 100%; border-collapse: collapse; font-size: 11px; }
            .db-table th { background: #1f2933; position: sticky; top: 0; padding: 10px; }
            .db-table td { padding: 8px; border-bottom: 1px solid #1f2933; text-align: center; }

        /* LEFT SIDEBAR */
        .kdp-sidebar {
          width: 200px;
          background: ${THEME.panel};
          padding: 10px;
          border-right: 1px solid ${THEME.border};
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          scrollbar-width: thin;
        }

        /* CENTER CANVAS */
        .kdp-center {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: black;
          position: relative;
        }
        .kdp-canvasWrap {
          flex: 1;
          width: 100%;
          height: 100%;
        }

        /* FOOTER (Inside Center) */
        .kdp-footer {
        height: 55px; /* Reduced from 60px */
        flex-wrap: nowrap; /* Keep them in one line if possible */
        background: ${THEME.panel};
        border-top: 3px solid ${THEME.border};
        display: flex;
        align-items: center;
        justify-content: space-around;
        padding: 0 5px;
        overflow-x: auto;
        }
        
        /* RIGHT PANEL */
        .kdp-right {
          width: 280px;
          background: ${THEME.panel};
          padding: 10px;
          border-left: 1px solid ${THEME.border};
          display: flex;
          flex-direction: column;
          gap: 8px;
          overflow-y: auto;
          scrollbar-width: thin;
        }

        /* COMMON COMPONENTS */
        .kdp-btn {
          background: #1f2933;
          color: ${THEME.text};
          border: 1px solid #334155;
          padding: 6px 8px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 11px;
          transition: 0.2s;
        }
        .kdp-btn:hover { background: ${THEME.accent}; color: black; }

        .kdp-section {
          color: #93c5fd;
          font-weight: bold;
          font-size: 10px;
          margin: 10px 0 5px 0;
          text-transform: uppercase;
        }

        .kdp-select, .kdp-input {
          width: 100%;
          background: #0b1220;
          border: 1px solid ${THEME.border};
          color: white;
          padding: 4px;
          margin-bottom: 5px;
          border-radius: 4px;
          font-size: 12px;
        }

        .kdp-tabsRow { display: flex; gap: 2px; margin-bottom: 5px; }
        .kdp-tabBtn {
          flex: 1; font-size: 10px; padding: 5px;
          background: #1f2933; color: white; border: 1px solid #334155; cursor: pointer;
        }
        .kdp-tabBtn.active { background: ${THEME.accent}; color: black; }

        .kdp-output {
          font-family: monospace; font-size: 11px;
          background: #0b1220; padding: 8px; border-radius: 4px;
          flex: 1; border: 1px solid ${THEME.border}; color: ${THEME.text};
        }

        .kdp-decode { color: ${THEME.accent}; font-size: 16px; font-weight: bold; }

        .kdp-dpad { display: grid; grid-template-rows: repeat(3, auto); justify-items: center; gap: 4px; }
        .kdp-dpad-mid { display: flex; gap: 4px; }
        .kdp-dpad-btn { width: 35px; height: 35px; background: #1f2933; border: 1px solid #444; color: white; border-radius: 5px; cursor: pointer;}
        
        .kdp-ctrlGroup { display: flex; flex-direction: column; align-items: center; font-size: 9px; }
        .kdp-ctrlBtns { display: flex; gap: 2px; }
        .kdp-smallBtn { background: #1f2933; border: 1px solid #444; color: white; padding: 2px 6px; cursor: pointer; }

        .kdp-keyPreview { 
            background: #020617; 
            border: 1px solid #334155; 
            height: 90px; /* Reduced from 120px */
            display: flex; 
            align-items: center; 
            justify-content: center; 
            }
      `}</style>

      {/* HEADER */}
      <div className="kdp-center-header">
        <input type="file" ref={fileInputRef} hidden onChange={handleImage} />
        <button className="kdp-btn" onClick={openFilePicker}>Open</button>
        <button className="kdp-btn" onClick={decode}>Decode</button>
        <button className="kdp-btn" onClick={() => rotateImg(90)}>Rot CW</button>
        <button className="kdp-btn" onClick={() => rotateImg(-90)}>Rot CCW</button>
        <button className="kdp-btn" onClick={mirrorImg}>Mirror</button>
        <div className="kdp-decode">{decodeDisplay}</div>
      </div>

      <div className="kdp-main">
        {/* LEFT SIDEBAR */}
        <aside className="kdp-sidebar">
          <div className="kdp-section">Image Nav</div>
          <div className="kdp-dpad">
            <button className="kdp-dpad-btn" onClick={() => moveImg(0, -10)}>▲</button>
            <div className="kdp-dpad-mid">
              <button className="kdp-dpad-btn" onClick={() => moveImg(-10, 0)}>◀</button>
              <button className="kdp-dpad-btn" style={{background: THEME.accent}} onClick={applyKey}>OK</button>
              <button className="kdp-dpad-btn" onClick={() => moveImg(10, 0)}>▶</button>
            </div>
            <button className="kdp-dpad-btn" onClick={() => moveImg(0, 10)}>▼</button>
          </div>

          <div className="kdp-section">Zoom & Pan</div>
          <input type="range" className="kdp-input" min="30" max="250" defaultValue="100" onInput={(e) => updateZoom(e.target.value)} />
          <label style={{fontSize: '10px'}}><input type="checkbox" checked={panEnabled} onChange={(e) => setPanEnabled(e.target.checked)} /> Enable Pan</label>

          <div className="kdp-section">Cut Control</div>
          <div className="kdp-tabsRow">
            <button className="kdp-btn" style={{flex: 1}} onClick={() => { stateRef.current.selectedCut = Math.max(0, stateRef.current.selectedCut - 1); draw(); }}>Prev</button>
            <button className="kdp-btn" style={{flex: 1}} onClick={() => { const max = (stateRef.current.pointsTop?.length || 1) - 1; stateRef.current.selectedCut = Math.min(max, stateRef.current.selectedCut + 1); draw(); }}>Next</button>
          </div>
          <div className="kdp-tabsRow">
            <button className="kdp-btn" style={{flex: 1}} onClick={() => moveSelectedCut(-1)}>Move Up</button>
            <button className="kdp-btn" style={{flex: 1}} onClick={() => moveSelectedCut(1)}>Move Down</button>
          </div>
           <div className="kdp-section">Fine Rotate</div>
          <div className="kdp-tabsRow">
            <button className="kdp-btn" onClick={() => rotateFine(-1)}>-1°</button>
            <button className="kdp-btn" onClick={() => rotateFine(1)}>+1°</button>
            <button className="kdp-btn" onClick={() => rotateFine(-5)}>-5°</button>
            <button className="kdp-btn" onClick={() => rotateFine(5)}>+5°</button>
          </div>
        </aside>

        {/* CENTER CANVAS */}
        <div className="kdp-center">
          <div className="kdp-canvasWrap" ref={containerRef}>
            <canvas ref={canvasRef} />
          </div>
          <footer className="kdp-footer">
            <CtrlGroup label="T-Blue" onMinus={() => adjGuide("refYTop", -2)} onPlus={() => adjGuide("refYTop", 2)} />
            <CtrlGroup label="T-Green" onMinus={() => adjGuide("greenYTop", -2)} onPlus={() => adjGuide("greenYTop", 2)} />
            <CtrlGroup label="B-Blue" onMinus={() => adjGuide("refYBot", -2)} onPlus={() => adjGuide("refYBot", 2)} />
            <CtrlGroup label="B-Green" onMinus={() => adjGuide("greenYBot", -2)} onPlus={() => adjGuide("greenYBot", 2)} />
            <CtrlGroup label="Shoulder" onMinus={() => adjGuide("redX", -2)} onPlus={() => adjGuide("redX", 2)} />
            <CtrlGroup label="Spacing" onMinus={() => adjGuide("spacingScale", -0.01)} onPlus={() => adjGuide("spacingScale", 0.01)} />
            <CtrlGroup label="Yellow X" onMinus={() => adjGuide("spacingOffset", -2)} onPlus={() => adjGuide("spacingOffset", 2)} />
           
          </footer>
        </div>

        {/* RIGHT PANEL */}
        <aside className="kdp-right">
          <div className="kdp-section">Selection</div>
          <div className="kdp-tabsRow">
            {["Automotive", "TypeMFG", "Search"].map(t => (
              <button key={t} className={`kdp-tabBtn ${activeTab === t ? "active" : ""}`} onClick={() => setActiveTab(t)}>{t}</button>
            ))}
          </div>
          
          <select className="kdp-select" value={mfg} onChange={(e) => setMfg(e.target.value)}>
            {carMakes.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select className="kdp-select" value={keyway} onChange={(e) => setKeyway(e.target.value)}>
            {availableKeyways.map(k => <option key={k} value={k}>{k}</option>)}
          </select>

          <button className="kdp-btn" style={{background: THEME.accent, color: 'black', fontWeight: 'bold'}} onClick={applyKey}>Apply Keyway</button>

          <div className="kdp-keyPreview">
            {selectedKey?.templateImage ? (
                <img src={`/keys/images/${selectedKey.templateImage}`} alt="Key Template" style={{maxWidth: '100%', maxHeight: '100%'}} />
            ) : <span style={{fontSize: '10px'}}>No Preview</span>}
          </div>

          {/* KEY DATA HEADER WITH BUTTON ON SAME LINE */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px' }}>
            <div className="kdp-section" style={{ margin: 0 }}>Key Data</div>
            <button 
                className="kdp-btn" 
                style={{ 
                padding: '2px 8px', 
                background: '#1d4ed8', 
                fontSize: '10px' 
                }} 
                onClick={() => setShowDbManager(true)}
            >
                📂 Manage DB
            </button>
            </div>
          <div className="kdp-output">{dataOutputText}</div>
        </aside>
      </div>
    
 {showKeyForm && editingKey && (
  <KeyForm
    data={editingKey}
    THEME={THEME}
    onSave={(updated) => {
      setDbList((prev) => {
        const exists = prev.some((k) => k.id === updated.id);

        return exists
          ? prev.map((k) => (k.id === updated.id ? updated : k))
          : [...prev, updated]; // 👈 ADD NEW KEY
      });

      setShowKeyForm(false);
      setEditingKey(null);
    }}
    onCancel={() => {
      setShowKeyForm(false);
      setEditingKey(null);
    }}
  />
)}

</div>
  )

  function CtrlGroup({ label, onMinus, onPlus }) {
    return (
      <div className="kdp-ctrlGroup">
        <span>{label}</span>
        <div className="kdp-ctrlBtns">
          <button className="kdp-smallBtn" onClick={onMinus}>-</button>
          <button className="kdp-smallBtn" onClick={onPlus}>+</button>
        </div>
        {showDbManager && (
        <div className="db-overlay">
            <div className="db-modal">
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <h2 style={{color: THEME.accent}}>Key Database Manager</h2>
                <button className="kdp-btn" onClick={() => setShowDbManager(false)}>Close ✖</button>
            </div>
            
            {/* ADD NEW KEY SECTION */}
            <div style={{display:'grid', gridTemplateColumns:'repeat(4, 1fr) auto', gap:'10px', background:'#1f2933', padding:'10px', borderRadius:'5px', marginTop:'10px'}}>
                <input className="kdp-input" placeholder="Make (Toyota)" id="new-make" />
                <input className="kdp-input" placeholder="Keyway (TR47)" id="new-keyway" />
                <input className="kdp-input" placeholder="Spaces (846, 791...)" id="new-spaces" />
                <input type="file" className="kdp-input" id="new-img" />
               <button
                className="kdp-btn"
                style={{ background: THEME.green, color: "black" }}
                onClick={() => {
                    setEditingKey({ ...EMPTY_KEY });
                    setShowKeyForm(true);
                }}
                >
                + Add Key
                </button>

            </div>

            <div className="db-table-scroll">
                <table className="db-table">
                <thead>
                    <tr>
                    <th>Make</th>
                    <th>Keyway</th>
                    <th>Spaces (Side A)</th>
                    <th>Sides</th>
                    <th>Image</th>
                    <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                {dbList.map((k, i) => (
                    <tr key={k.id ?? i}>
                    {/* MAKE */}
                    <td
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) => {
                        const value = e.target.innerText.trim();
                        setDbList(prev =>
                            prev.map(row =>
                            row.id === k.id ? { ...row, make: value } : row
                            )
                        );
                        }}
                    >
                        {k.make}
                    </td>

                    {/* KEYWAY */}
                    <td
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) => {
                        const value = e.target.innerText.trim();
                        setDbList(prev =>
                            prev.map(row =>
                            row.id === k.id ? { ...row, keyway: value } : row
                            )
                        );
                        }}
                    >
                        {k.keyway}
                    </td>

                    {/* SPACING SIDE A */}
                    <td
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) => {
                        const value = e.target.innerText
                            .split(",")
                            .map(n => parseInt(n.trim()))
                            .filter(n => !isNaN(n));

                        setDbList(prev =>
                            prev.map(row =>
                            row.id === k.id ? { ...row, spacingA: value } : row
                            )
                        );
                        }}
                    >
                        {Array.isArray(k.spacingA) ? k.spacingA.join(", ") : ""}
                    </td>

                    {/* SIDES */}
                    <td>{k.sides}</td>

                    {/* IMAGE */}
                    <td>{k.templateImage || "None"}</td>

                    {/* ACTIONS */}
                    <td>
                        <button
                        className="kdp-btn"
                        style={{ background: "#2563eb" }}
                        onClick={() => {
                            setEditingKey({ ...k }); // clone
                            setShowKeyForm(true);
                        }}
                        >
                        Edit
                        </button>
                    </td>
                    </tr>
                ))}
                </tbody>

                </table>

            </div>
            </div>
        </div>
        )}
      </div>
    )
  }
}