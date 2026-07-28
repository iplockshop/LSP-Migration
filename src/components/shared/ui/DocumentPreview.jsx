import React, { useRef, useState, useEffect, useCallback } from "react";
import { ZoomOut, ZoomIn, Maximize, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

const DEFAULT_PAGE_WIDTH = 816; // 8.5in @ 96 DPI
const DEFAULT_PAGE_HEIGHT = 1056; // 11in @ 96 DPI
const MIN_SCALE = 0.25;
const MAX_SCALE = 3.0;
const ZOOM_STEP = 0.1;

export default function DocumentPreview({ children }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [contentSize, setContentSize] = useState({
    width: DEFAULT_PAGE_WIDTH,
    height: DEFAULT_PAGE_HEIGHT,
  });
  const hasFittedRef = useRef(false);

  // Observe the unscaled document size so the scaled wrapper matches it exactly.
  useEffect(() => {
    if (!contentRef.current) return;
    const el = contentRef.current;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0].contentRect;
      setContentSize({ width: cr.width, height: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitScale = useCallback(() => {
    const container = containerRef.current;
    if (!container || contentSize.width <= 0) return;
    const s = Math.min(1, container.clientWidth / contentSize.width);
    setScale(Math.max(MIN_SCALE, Math.min(MAX_SCALE, s)));
  }, [contentSize]);

  // Fit to width once the document has rendered.
  useEffect(() => {
    if (contentSize.width > 0 && !hasFittedRef.current) {
      fitScale();
      hasFittedRef.current = true;
    }
  }, [contentSize, fitScale]);

  const zoomOut = () =>
    setScale((s) => Math.max(MIN_SCALE, +(s - ZOOM_STEP).toFixed(2)));
  const zoomIn = () =>
    setScale((s) => Math.min(MAX_SCALE, +(s + ZOOM_STEP).toFixed(2)));
  const resetScale = () => setScale(1);

  const percent = Math.round(scale * 100);

  return (
    <div className="relative flex flex-col h-full w-full">
      {/* Floating zoom toolbar */}
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1.5 rounded-lg shadow-md border border-gray-200">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={zoomOut}
          aria-label="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </Button>
        <span className="min-w-[3rem] text-center text-sm font-medium text-gray-700">
          {percent}%
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={zoomIn}
          aria-label="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2 text-xs"
          onClick={fitScale}
          aria-label="Fit to width"
        >
          <Maximize className="w-3.5 h-3.5 mr-1" />
          Fit
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2 text-xs"
          onClick={resetScale}
          aria-label="Actual size"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1" />
          100%
        </Button>
      </div>

      {/* Pan/zoom viewport */}
      <div
        ref={containerRef}
        className="w-full h-full overflow-auto"
        style={{
          touchAction: "pan-x pan-y",
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "contain",
        }}
      >
        {/* Scaled clip wrapper sized exactly to the visual document dimensions */}
        <div
          style={{
            width: contentSize.width * scale,
            height: contentSize.height * scale,
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {/* Unscaled document content; transform scales it visually */}
          <div
            ref={contentRef}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "fit-content",
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
