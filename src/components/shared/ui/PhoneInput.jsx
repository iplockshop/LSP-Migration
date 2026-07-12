import React from 'react';
import { Input } from '@/components/ui/input';

/**
 * PhoneInput (SAFE VERSION)
 * - Formats phone number
 * - Preserves event-based onChange
 * - DOES NOT break existing forms
 */
export const PhoneInput = React.forwardRef(
  ({ value, onChange, ...props }, ref) => {

    const formatPhoneNumber = (input) => {
      if (!input) return '';

      let cleaned = String(input).replace(/\D/g, '');

      if (cleaned.startsWith('1') && cleaned.length === 11) {
        cleaned = cleaned.slice(1);
      }

      cleaned = cleaned.slice(0, 10);

      if (cleaned.length <= 3) {
        return `(${cleaned}`;
      } else if (cleaned.length <= 6) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
      } else {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
      }
    };

    const handleChange = (e) => {
      const formatted = formatPhoneNumber(e.target.value);

      // 🔴 CRITICAL: re-emit a synthetic event
      onChange?.({
        ...e,
        target: {
          ...e.target,
          value: formatted
        }
      });
    };

    const handlePaste = (e) => {
      e.preventDefault();
      const text = e.clipboardData.getData('text') || '';
      const formatted = formatPhoneNumber(text);

      onChange?.({
        ...e,
        target: {
          ...e.target,
          value: formatted
        }
      });
    };

    return (
      <Input
        ref={ref}
        type="tel"
        value={formatPhoneNumber(value || '')}
        onChange={handleChange}
        onPaste={handlePaste}
        placeholder="(555) 123-4567"
        maxLength={14}
        inputMode="numeric"
        {...props}
      />
    );
  }
);

PhoneInput.displayName = 'PhoneInput';

export default PhoneInput;
