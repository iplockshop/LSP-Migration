import React, { useState, useEffect } from "react";
import { Minus, Maximize2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (event) => {
      setMatches(event.matches);
    };

    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}

export default function DesktopModalWrapper({ children, onClose, title = "Form" }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [isMinimized, setIsMinimized] = useState(false);

  // Prevent body scroll
  useEffect(() => {
    if (!isDesktop) return;
    
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isDesktop]);

  // Handle minimize
  const handleMinimize = () => {
    setIsMinimized(true);
  };

  // Handle restore
  const handleRestore = () => {
    setIsMinimized(false);
  };

  // Handle close - only via explicit button
  const handleClose = () => {
    setIsMinimized(false);
    onClose();
  };

  // Mobile/tablet: render normally (full screen)
  if (!isDesktop) {
    return <>{children}</>;
  }

  // Minimized bar
  if (isMinimized) {
    return (
      <div className="fixed bottom-0 left-0 right-0 z-[10001] bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-2xl border-t border-blue-400">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0">
              <span className="text-xs font-semibold bg-white/20 px-2 py-1 rounded">
                {title}
              </span>
            </div>
            <p className="text-sm text-white/90 truncate">
              Click to restore - your data is preserved
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              onClick={handleRestore}
              size="sm"
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-0"
            >
              <Maximize2 className="w-4 h-4 mr-2" />
              Restore
            </Button>
            <Button
              onClick={handleClose}
              size="sm"
              variant="ghost"
              className="text-white hover:bg-white/20"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Desktop: modal with proper z-index and centering
  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/50 p-4"
      style={{ zIndex: 9998 }}
      // DISABLED: onClick={onClose} - prevent click-outside-to-close
    >
      <div 
        className="relative bg-white shadow-2xl rounded-xl w-full max-w-4xl overflow-hidden"
        style={{ zIndex: 9999, maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with minimize/close buttons */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleMinimize}
              className="h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              title="Minimize"
            >
              <Minus className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              title="Close"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <div className="overflow-y-auto" style={{ maxHeight: 'calc(90vh - 60px)' }}>
          {children}
        </div>
      </div>
    </div>
  );
}