import React from 'react';
import { Input } from '@/components/ui/input';

/**
 * CurrencyInput Component
 * Automatically formats currency as user types
 * Users type only digits, component handles decimal placement
 * Empty field shows blank (not $0.00)
 * 
 * Usage:
 * <CurrencyInput value={amount} onChange={(e) => setAmount(e.target.value)} />
 * 
 * Value is stored as a number (e.g., 10.88) and displayed as formatted currency ($10.88)
 */
export const CurrencyInput = React.forwardRef(({ value, onChange, ...props }, ref) => {
  const formatCurrency = (numericValue) => {
    if (numericValue === null || numericValue === undefined || numericValue === '') {
      return '';
    }
    
    const num = typeof numericValue === 'string' ? parseFloat(numericValue) : numericValue;
    
    if (isNaN(num)) {
      return '';
    }
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  const parseCurrencyInput = (input) => {
    if (!input || input === '$') return '';
    
    // Remove all non-digit characters
    const digitsOnly = input.replace(/\D/g, '');
    
    if (digitsOnly === '') return '';
    
    // Convert to cents then to dollars
    const cents = parseInt(digitsOnly, 10);
    const dollars = cents / 100;
    
    return dollars;
  };

  const handleChange = (e) => {
    const input = e?.target?.value || '';
    const numericValue = parseCurrencyInput(input);
    
    // Pass numeric value directly or as simple object
    onChange?.(numericValue);
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    const numericValue = parseCurrencyInput(pastedText);
    
    onChange?.(numericValue);
  };

  const handleFocus = (e) => {
    // Select all on focus for easy editing
    e.target.select();
  };

  // Format display value
  const displayValue = formatCurrency(value);

  return (
    <Input
      ref={ref}
      type="text"
      value={displayValue}
      onChange={handleChange}
      onPaste={handlePaste}
      onFocus={handleFocus}
      placeholder="$0.00"
      inputMode="numeric"
      {...props}
    />
  );
});

CurrencyInput.displayName = 'CurrencyInput';

/**
 * Utility function to format a number as currency for display
 */
export const formatCurrency = (value) => {
  if (value === null || value === undefined || value === '') {
    return '$0.00';
  }
  
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) {
    return '$0.00';
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

export default CurrencyInput;