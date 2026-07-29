/**
 * Mobile Page Container - Optimized for Locksmith Pro
 * Ensures consistent mobile-first layout and prevents "squashed" views.
 */
import React from 'react';

// 1. Main Page Wrapper
export const MobilePageContainer = ({ children, className = '', title }) => {
  return (
    <div 
      className={`min-h-screen flex flex-col w-full max-w-[100vw] overflow-x-hidden pb-24 ${className}`} 
      style={{
        background: 'linear-gradient(135deg, #F5F7FA 0%, #E8EAED 100%)',
        boxSizing: 'border-box'
      }}
    >
      {/* Optional Header - if title is provided */}
      {title && (
        <header className="bg-white/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 border-b border-gray-200">
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        </header>
      )}

      {/* Content Area */}
      <main className="flex-1 w-full p-4 space-y-4">
        {children}
      </main>
    </div>
  );
};

// 2. Touch-friendly button wrapper (Native App Feel)
export const TouchButton = ({ children, className = '', ...props }) => {
  return (
    <button
      className={`
        min-h-[48px] min-w-[48px]
        px-6 py-3
        text-base
        font-semibold
        rounded-xl
        shadow-sm
        active:scale-95
        active:opacity-90
        transition-all
        duration-150
        flex items-center justify-center
        tap-highlight
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

// 3. Touch-friendly input wrapper
export const TouchInput = ({ className = '', ...props }) => {
  return (
    <input
      className={`
        w-full
        h-14
        px-4
        text-base
        rounded-xl
        border-2
        bg-white
        border-gray-200
        focus:border-blue-500
        focus:ring-4
        focus:ring-blue-100
        transition-all
        appearance-none
        ${className}
      `}
      {...props}
    />
  );
};

// 4. Mobile-optimized card (The "Base44" look)
export const MobileCard = ({ children, className = '', onClick, ...props }) => {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      className={`
        bg-white
        w-full
        block
        text-left
        min-w-0
        max-w-full
        overflow-hidden
        rounded-2xl
        p-5
        shadow-sm
        border border-gray-100
        transition-all
        ${onClick ? 'cursor-pointer hover:shadow-md active:scale-[0.98] active:bg-gray-50' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};

// 5. Floating Action Button (FAB)
export const FloatingActionButton = ({ onClick, icon: Icon, label, className = '' }) => {
  return (
    <button
      onClick={onClick}
      className={`
        fixed bottom-28 right-6 
        w-16 h-16 
        bg-slate-900 
        text-white 
        rounded-full 
        flex items-center justify-center 
        z-50 
        shadow-2xl 
        active:scale-90 
        transition-transform
        ${className}
      `}
      aria-label={label}
      title={label}
    >
      {Icon && <Icon className="w-8 h-8" strokeWidth={2.5} />}
    </button>
  );
};