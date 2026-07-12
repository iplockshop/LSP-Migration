/**
 * Estimate Service - Data Access Layer
 * Handles all API calls related to estimates/quotes
 */

import { api } from "@/api/apiClient";

export const estimateService = {
  /**
   * Get all estimates
   */
  async getAllEstimates(sortBy = '-date') {
    return await api.get("/quotes");
  },

  /**
   * Get estimate by ID
   */
  async getEstimateById(id) {
    const estimates = await api.get("/quotes");
    return estimates.find(estimate => estimate.id === id);
  },

  /**
   * Create new estimate WITH TRUE AUTO-INCREMENTING NUMBERS
   * Finds highest existing estimate number and adds 1
   */
  async createEstimate(estimateData) {
    // -------------------------
    // STEP 1 — Determine next estimate number
    // -------------------------
    let maxNumber = 0;
    const existing = await api.get("/quotes");

    existing.forEach(est => {
      if (est.quote_number && est.quote_number.startsWith("EST-")) {
        const num = parseInt(est.quote_number.replace("EST-", ""), 10);
        if (!isNaN(num) && num > maxNumber) {
          maxNumber = num;
        }
      }
    });

    const finalEstimateNumber = `EST-${maxNumber + 1}`;

    // -------------------------
    // STEP 2 — Create new estimate record
    // -------------------------
    return await api.post("/quotes", {
      quote_number: finalEstimateNumber,
      customer_id: estimateData.customer_id,
      customer_name: estimateData.customer_name,
      customer_email: estimateData.customer_email || '',
      customer_phone: estimateData.customer_phone || '',
      customer_address: estimateData.customer_address || '',
      job_location: estimateData.job_location || '',
      job_location_name: estimateData.job_location_name || '',
      date: estimateData.date || new Date().toISOString().split('T')[0],
      valid_until: estimateData.valid_until || '',
      items: estimateData.items || [],
      subtotal: estimateData.subtotal || 0,
      tax_rate: estimateData.tax_rate || 8.625,
      tax_amount: estimateData.tax_amount || 0,
      tax_exempt: estimateData.tax_exempt || false,
      total: estimateData.total || 0,
      status: estimateData.status || 'draft',
      notes: estimateData.notes || ''
    });
  },

  /**
   * Update existing estimate
   */
  async updateEstimate(id, estimateData) {
    return await api.put(`/quotes/${id}`, estimateData);
  },

  /**
   * Delete estimate — ALLOWED ONLY IF not accepted
   */
  async deleteEstimate(id) {
    const estimate = await this.getEstimateById(id);

    if (!estimate) {
      throw new Error("Estimate not found.");
    }

    if (estimate.status === 'accepted') {
      throw new Error("Cannot delete an accepted estimate.");
    }

    return await api.delete(`/quotes/${id}`);
  },

  /**
   * Convert estimate to invoice
   */
  async convertToInvoice(estimate) {
    // Create invoice from estimate
    const invoiceData = {
      customer_id: estimate.customer_id,
      customer_name: estimate.customer_name,
      customer_email: estimate.customer_email,
      customer_phone: estimate.customer_phone,
      customer_address: estimate.customer_address,
      job_location: estimate.job_location,
      job_location_name: estimate.job_location_name,
      date: new Date().toISOString().split('T')[0],
      due_date: '',
      items: estimate.items,
      subtotal: estimate.subtotal,
      tax_rate: estimate.tax_rate,
      tax_amount: estimate.tax_amount,
      tax_exempt: estimate.tax_exempt,
      total: estimate.total,
      status: 'draft',
      notes: estimate.notes,
      invoice_number: `INV-${Date.now()}`,
      project_id: estimate.project_id
    };
    
    const newInvoice = await api.post("/invoices", invoiceData);
    
    // Update estimate status to accepted
    await this.updateEstimate(estimate.id, {
      ...estimate,
      status: 'accepted'
    });
    
    return newInvoice;
  },

  /**
   * Get estimates by status
   */
  async getEstimatesByStatus(status) {
    const estimates = await this.getAllEstimates();
    return estimates.filter(estimate => estimate.status === status);
  },

  /**
   * Calculate estimate totals
   */
  calculateTotals(items, taxRate, taxExempt) {
    const subtotal = items.reduce((sum, item) => sum + (item.total || 0), 0);
    const taxAmount = taxExempt ? 0 : (subtotal * (taxRate / 100));
    const total = subtotal + taxAmount;
    
    return { subtotal, taxAmount, total };
  }
};
