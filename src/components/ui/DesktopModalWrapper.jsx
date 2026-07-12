import React, { useState, useEffect } from "react";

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

export default function DesktopModalWrapper({ children, onClose }) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  // Prevent body scroll and handle ESC key
  useEffect(() => {
    if (!isDesktop) return;
    
    document.body.style.overflow = 'hidden';
    
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    
    return () => {
      document.body.style.overflow = 'unset';
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isDesktop, onClose]);

  // Mobile/tablet: render normally (full screen)
  if (!isDesktop) {
    return <>{children}</>;
  }

  // Desktop: modal with proper z-index and centering
  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-black/50 p-4"
      style={{ zIndex: 9998 }}
      onClick={onClose}
    >
      <div 
        className="relative bg-white shadow-2xl rounded-xl w-full max-w-4xl overflow-hidden"
        style={{ zIndex: 9999, maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto" style={{ maxHeight: '90vh' }}>
          {children}
        </div>
      </div>
    </div>
  );
}