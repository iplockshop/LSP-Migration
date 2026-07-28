import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Minus, Maximize2, X } from "lucide-react";

export default function PersistentModal({
  open,
  onOpenChange,
  title,
  children,
  showCloseButton = true,
  showMinimizeButton = true,
  className = ""
}) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [minimizedTitle, setMinimizedTitle] = useState('');

  // Update minimized title when modal title changes
  useEffect(() => {
    if (title) {
      setMinimizedTitle(title);
    }
  }, [title]);

  // Handle close - only allow explicit close via button
  const handleClose = () => {
    setIsMinimized(false);
    onOpenChange(false);
  };

  // Handle minimize
  const handleMinimize = () => {
    setIsMinimized(true);
  };

  // Handle restore
  const handleRestore = () => {
    setIsMinimized(false);
  };

  // Prevent click-outside-to-close
  const handleOpenChange = (isOpen) => {
    // Only allow closing if explicitly set to false via close button
    // Ignore click-outside events
    if (!isOpen && open) {
      // User clicked outside - prevent close
      return;
    }
    onOpenChange(isOpen);
  };

  return (
    <>
      {/* Minimized Bar */}
      {isMinimized && (
        <div className="fixed bottom-0 left-0 right-0 z-[10001] bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-2xl border-t border-blue-400">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex-shrink-0">
                <span className="text-xs font-semibold bg-white/20 px-2 py-1 rounded">
                  {minimizedTitle || 'Form'}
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
      )}

      {/* Main Modal */}
      <Dialog open={open && !isMinimized} onOpenChange={handleOpenChange}>
        <DialogContent
          className={`flex flex-col gap-0 overflow-hidden p-0 [&>button]:hidden ${className}`}
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader className="flex flex-row items-center justify-between space-y-0 border-b px-4 py-3">
            <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
            <div className="flex items-center gap-1">
              {showMinimizeButton && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleMinimize}
                  className="h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  <Minus className="w-4 h-4" />
                </Button>
              )}
              {showCloseButton && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleClose}
                  className="h-8 w-8 text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </DialogHeader>
          <DialogDescription className="sr-only">
            {title ? `Preview and actions for ${title}` : "Document preview"}
          </DialogDescription>
          <div className="flex-1 min-h-0 min-w-0 overflow-auto p-4">
            {children}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
