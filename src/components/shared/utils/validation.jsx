/**
 * Validation Utilities
 * Centralized validation functions for all modules
 */

export const validators = {
  /**
   * Required field validator
   */
  required: (value, fieldName = 'This field') => {
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      return `${fieldName} is required`;
    }
    return null;
  },

  /**
   * Email validator
   */
  email: (value, fieldName = 'Email') => {
    if (!value) return null; // Optional field
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return `${fieldName} must be a valid email address`;
    }
    return null;
  },

  /**
   * Phone number validator
   */
  phone: (value, fieldName = 'Phone number') => {
    if (!value) return null; // Optional field
    // Remove all non-digit characters
    const digits = value.replace(/\D/g, '');
    if (digits.length < 10) {
      return `${fieldName} must be at least 10 digits`;
    }
    return null;
  },

  /**
   * Positive number validator
   */
  positiveNumber: (value, fieldName = 'This field') => {
    if (value === null || value === undefined || value === '') {
      return `${fieldName} is required`;
    }
    const num = parseFloat(value);
    if (isNaN(num)) {
      return `${fieldName} must be a valid number`;
    }
    if (num < 0) {
      return `${fieldName} must be positive`;
    }
    return null;
  },

  /**
   * Date validator
   */
  date: (value, fieldName = 'Date') => {
    if (!value) {
      return `${fieldName} is required`;
    }
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return `${fieldName} must be a valid date`;
    }
    return null;
  },

  /**
   * Time validator (HH:MM format)
   */
  time: (value, fieldName = 'Time') => {
    if (!value) {
      return `${fieldName} is required`;
    }
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(value)) {
      return `${fieldName} must be in HH:MM format`;
    }
    return null;
  },

  /**
   * Min length validator
   */
  minLength: (value, min, fieldName = 'This field') => {
    if (!value) return null;
    if (value.length < min) {
      return `${fieldName} must be at least ${min} characters`;
    }
    return null;
  },

  /**
   * Max length validator
   */
  maxLength: (value, max, fieldName = 'This field') => {
    if (!value) return null;
    if (value.length > max) {
      return `${fieldName} must be no more than ${max} characters`;
    }
    return null;
  },

  /**
   * URL validator
   */
  url: (value, fieldName = 'URL') => {
    if (!value) return null;
    try {
      new URL(value);
      return null;
    } catch {
      return `${fieldName} must be a valid URL`;
    }
  },

  /**
   * Number range validator
   */
  range: (value, min, max, fieldName = 'This field') => {
    const num = parseFloat(value);
    if (isNaN(num)) {
      return `${fieldName} must be a valid number`;
    }
    if (num < min || num > max) {
      return `${fieldName} must be between ${min} and ${max}`;
    }
    return null;
  }
};

/**
 * Job validation schema
 * Customer is now optional - temp_customer_name/phone can be used for quick scheduling
 */
export const validateJob = (data) => {
  const errors = {};

  errors.job_name = validators.required(data.job_name, 'Job name');
  errors.job_address = validators.required(data.job_address, 'Job address');
  errors.scheduled_date = validators.date(data.scheduled_date, 'Scheduled date');
  errors.scheduled_time = validators.time(data.scheduled_time, 'Scheduled time');

  // Check if job name is too short
  if (!errors.job_name) {
    errors.job_name = validators.minLength(data.job_name, 3, 'Job name');
  }

  // Remove null errors
  Object.keys(errors).forEach(key => {
    if (!errors[key]) delete errors[key];
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Customer validation schema
 */
export const validateCustomer = (data) => {
  const errors = {};

  errors.payee = validators.required(data.payee, 'Customer name');
  
  if (data.email) {
    errors.email = validators.email(data.email);
  }

  if (data.work_phone) {
    errors.work_phone = validators.phone(data.work_phone, 'Work phone');
  }

  if (data.mobile_phone) {
    errors.mobile_phone = validators.phone(data.mobile_phone, 'Mobile phone');
  }

  if (data.zip) {
    errors.zip = validators.minLength(data.zip, 5, 'ZIP code');
  }

  // Remove null errors
  Object.keys(errors).forEach(key => {
    if (!errors[key]) delete errors[key];
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Invoice validation schema
 */
export const validateInvoice = (data) => {
  const errors = {};

  errors.customer_id = validators.required(data.customer_id, 'Customer');
  errors.customer_name = validators.required(data.customer_name, 'Customer name');
  errors.date = validators.date(data.date, 'Invoice date');

  if (data.due_date) {
    errors.due_date = validators.date(data.due_date, 'Due date');
    
    // Check if due date is before invoice date
    if (!errors.date && !errors.due_date) {
      const invoiceDate = new Date(data.date);
      const dueDate = new Date(data.due_date);
      if (dueDate < invoiceDate) {
        errors.due_date = 'Due date cannot be before invoice date';
      }
    }
  }

  // Validate items
  if (!data.items || data.items.length === 0) {
    errors.items = 'At least one line item is required';
  } else {
    data.items.forEach((item, index) => {
      if (!item.product_name || item.product_name.trim() === '') {
        errors[`item_${index}_name`] = 'Item name is required';
      }
      if (item.quantity === null || item.quantity === undefined || item.quantity <= 0) {
        errors[`item_${index}_quantity`] = 'Quantity must be greater than 0';
      }
      if (item.unit_price === null || item.unit_price === undefined || item.unit_price < 0) {
        errors[`item_${index}_price`] = 'Price cannot be negative';
      }
    });
  }

  if (data.tax_rate !== null && data.tax_rate !== undefined) {
    errors.tax_rate = validators.range(data.tax_rate, 0, 100, 'Tax rate');
  }

  // Remove null errors
  Object.keys(errors).forEach(key => {
    if (!errors[key]) delete errors[key];
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Estimate validation schema
 */
export const validateEstimate = (data) => {
  const errors = {};

  errors.customer_id = validators.required(data.customer_id, 'Customer');
  errors.customer_name = validators.required(data.customer_name, 'Customer name');
  errors.date = validators.date(data.date, 'Estimate date');

  if (data.valid_until) {
    errors.valid_until = validators.date(data.valid_until, 'Valid until date');
    
    // Check if valid until date is before estimate date
    if (!errors.date && !errors.valid_until) {
      const estimateDate = new Date(data.date);
      const validUntil = new Date(data.valid_until);
      if (validUntil < estimateDate) {
        errors.valid_until = 'Valid until date cannot be before estimate date';
      }
    }
  }

  // Validate items
  if (!data.items || data.items.length === 0) {
    errors.items = 'At least one line item is required';
  } else {
    data.items.forEach((item, index) => {
      if (!item.product_name || item.product_name.trim() === '') {
        errors[`item_${index}_name`] = 'Item name is required';
      }
      if (item.quantity === null || item.quantity === undefined || item.quantity <= 0) {
        errors[`item_${index}_quantity`] = 'Quantity must be greater than 0';
      }
      if (item.unit_price === null || item.unit_price === undefined || item.unit_price < 0) {
        errors[`item_${index}_price`] = 'Price cannot be negative';
      }
    });
  }

  // Remove null errors
  Object.keys(errors).forEach(key => {
    if (!errors[key]) delete errors[key];
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Expense validation schema
 */
export const validateExpense = (data) => {
  const errors = {};

  errors.expense_date = validators.date(data.expense_date, 'Expense date');
  errors.description = validators.required(data.description, 'Description');
  errors.amount = validators.positiveNumber(data.amount, 'Amount');
  errors.category = validators.required(data.category, 'Category');

  // Remove null errors
  Object.keys(errors).forEach(key => {
    if (!errors[key]) delete errors[key];
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

/**
 * Generic form validator
 */
export const validateForm = (data, schema) => {
  const errors = {};

  Object.keys(schema).forEach(field => {
    const rules = schema[field];
    const value = data[field];

    for (const rule of rules) {
      const error = rule.validate(value, rule.fieldName || field);
      if (error) {
        errors[field] = error;
        break; // Stop at first error for this field
      }
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};