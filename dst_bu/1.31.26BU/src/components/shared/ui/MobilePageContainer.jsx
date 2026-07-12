
/**
 * Mobile Page Container - Wrapper for all pages to ensure consistent mobile-first layout
 */
import React from 'react';

export const MobilePageContainer = ({ children, className = '' }) => {
  return (
    <div className={`min-h-screen p-4 md:p-6 pb-24 md:pb-8 ${className}`} style={{
      background: 'linear-gradient(135deg, #F5F7FA 0%, #E8EAED 100%)'
    }}>
      {children}
    </div>
  );
};

// Touch-friendly button wrapper
export const TouchButton = ({ children, className = '', ...props }) => {
  return (
    <button
      className={`
        min-h-[44px] min-w-[44px]
        px-4 py-2.5
        text-base
        font-medium
        rounded-lg
        active:scale-95
        transition-all
        duration-150
        tap-highlight
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

// Touch-friendly input wrapper
export const TouchInput = ({ className = '', ...props }) => {
  return (
    <input
      className={`
        h-12
        px-4
        text-base
        rounded-lg
        border-2
        focus:border-blue-500
        focus:ring-2
        focus:ring-blue-200
        transition-all
        ${className}
      `}
      {...props}
    />
  );
};

// Mobile-optimized card
export const MobileCard = ({ children, className = '', onClick, ...props }) => {
  const Component = onClick ? 'button' : 'div';
  
  return (
    <Component
      onClick={onClick}
      className={`locksmith-card rounded-xl transition-all ${onClick ? 'cursor-pointer hover:shadow-lg active:scale-[0.98]' : ''} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};

// Floating Action Button (FAB) for mobile
export const FloatingActionButton = ({ onClick, icon: Icon, label, className = '' }) => {
  return (
    <button
      onClick={onClick}
      className={`fixed bottom-24 md:bottom-8 right-6 w-14 h-14 md:w-16 md:h-16 gold-cta text-white rounded-full hover:scale-110 active:scale-95 flex flex-col items-center justify-center z-50 transition-all shadow-xl ${className}`}
      aria-label={label}
      title={label}
    >
      <Icon className="w-7 h-7 md:w-8 md:h-8" strokeWidth={2.5} />
    </button>
  );
};
