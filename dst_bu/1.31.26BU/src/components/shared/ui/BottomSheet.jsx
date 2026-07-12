import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

/**
 * Unified Bottom Sheet Component for all forms
 * Provides consistent mobile-friendly slide-up form experience
 * On desktop (lg+), displays as centered modal dialog
 */
export function BottomSheet({ 
  open, 
  onOpenChange, 
  title, 
  children, 
  onSubmit,
  onCancel,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  isSubmitting = false,
  showFooter = true,
  maxHeight = "85vh",
  className = "",
  submitDisabled = false
}) {
  // Ensure onOpenChange is always a function
  const handleOpenChange = typeof onOpenChange === 'function' 
    ? onOpenChange 
    : () => {};
  const [isDesktop, setIsDesktop] = React.useState(false);

  React.useEffect(() => {
    const checkScreenSize = () => {
      setIsDesktop(window.innerWidth >= 1024); // lg breakpoint
    };
    
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Desktop: Centered Modal Dialog
  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange} modal={false}>
        <DialogContent className={`max-w-2xl max-h-[90vh] overflow-visible flex flex-col ${className}`}>
          <DialogHeader className="border-b pb-4">
            <DialogTitle className="text-xl font-bold text-gray-900">
              {title}
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-y-auto flex-1 py-6">
            {children}
          </div>

          {showFooter && (
            <div className="border-t pt-4 mt-auto">
              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel || (() => handleOpenChange(false))}
                  className="min-w-[100px]"
                  disabled={isSubmitting}
                >
                  {cancelLabel}
                </Button>
                <Button
                  type="button"
                  onClick={onSubmit}
                  className="min-w-[100px] bg-red-600 hover:bg-red-700 text-white"
                  disabled={isSubmitting || submitDisabled}
                >
                  {isSubmitting ? 'Saving...' : submitLabel}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  // Mobile/Tablet: Bottom Sheet
  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent 
          side="bottom"
          className={`rounded-t-3xl p-0 border-0 z-[9000] ${className}`}
          style={{ 
            maxHeight,
            height: 'auto',
          }}
        >
             {/* Drag Handle */}
        <div className="absolute top-0 left-0 right-0 flex justify-center pt-3 pb-2 bg-white rounded-t-3xl">
          <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
        </div>

        {/* Header */}
        <SheetHeader className="px-6 pt-10 pb-4 border-b border-gray-200 bg-white rounded-t-3xl sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-xl font-bold text-gray-900">
              {title}
            </SheetTitle>
            <button
              onClick={() => handleOpenChange(false)}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </SheetHeader>

        {/* Scrollable Content */}
        <div 
          className="overflow-y-auto px-6 py-6"
          style={{ 
            maxHeight: `calc(${maxHeight} - 180px)`,
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {children}
        </div>

        {/* Fixed Footer with Actions */}
        {showFooter && (
          <div className="sticky bottom-0 left-0 right-0 px-6 py-4 bg-white border-t border-gray-200 rounded-b-3xl safe-area-bottom">
            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel || (() => handleOpenChange(false))}
                className="flex-1 h-12 text-base"
                disabled={isSubmitting}
              >
                {cancelLabel}
              </Button>
              <Button
                type="button"
                onClick={onSubmit}
                className="flex-1 h-12 text-base bg-red-600 hover:bg-red-700 text-white"
                disabled={isSubmitting || submitDisabled}
              >
                {isSubmitting ? 'Saving...' : submitLabel}
              </Button>
            </div>
          </div>
        )}

        <style jsx>{`
          @supports (padding: max(0px)) {
            .safe-area-bottom {
              padding-bottom: max(1rem, env(safe-area-inset-bottom));
            }
          }
        `}</style>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Form wrapper component for use inside BottomSheet
 * Handles form submission properly
 */
export function BottomSheetForm({ 
  children, 
  onSubmit, 
  className = "",
  id
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(e);
  };

  return (
    <form id={id} onSubmit={handleSubmit} className={`space-y-4 ${className}`}>
      {children}
    </form>
  );
}

export default BottomSheet;