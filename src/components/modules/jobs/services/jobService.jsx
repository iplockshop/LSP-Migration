/**
 * Job Service - Data Access Layer
 * Handles all API calls related to jobs
 */

import { api } from "@/api/apiClient";

export const jobService = {
  /**
   * Get all jobs
   */
  async getAllJobs(sortBy = '-created_date') {
    const jobs = await api.get(`/jobs?sort=${sortBy}`);
    return Array.isArray(jobs) ? jobs : [];
  },

  /**
   * Get job by ID
   */
  async getJobById(id) {
    const jobs = await api.get(`/jobs`);
    return Array.isArray(jobs) ? jobs.find(job => job.id === id) : null;
  },

  /**
   * Create new job with schedule entry
   */
  async createJob(jobData, userId) {
    // Step 1: Create job
    const job = await api.post(`/jobs`, {
      job_name: jobData.job_name,
      customer_id: jobData.customer_id,
      customer_name: jobData.customer_name,
      job_address: jobData.job_address,
      job_nature: jobData.job_nature,
      scheduled_date: jobData.scheduled_date,
      scheduled_time: jobData.scheduled_time,
      status: jobData.status || 'scheduled',
      notes: jobData.notes || ''
    });

    // Step 2: Create schedule entry automatically
    const scheduledDateTime = new Date(`${jobData.scheduled_date}T${jobData.scheduled_time}`);

    await api.post(`/schedule-entries`, {
      job_title: jobData.job_name,
      scheduled_time: scheduledDateTime.toISOString(),
      address: jobData.job_address,
      client_name: jobData.customer_name,
      job_id_ref: job.id,
      alarm_enabled: true,
      alarm_offset_mins: 30,
      technician_ref: userId,
      entry_type: 'client_job',
      notes: jobData.job_nature || ''
    });

    return job;
  },

  /**
   * Update existing job
   */
  async updateJob(id, jobData) {
    const updated = await api.put(`/jobs/${id}`, jobData);
    return updated;
  },

  /**
   * Delete job
   */
  async deleteJob(id) {
    await api.delete(`/jobs/${id}`);
    return true;
  },

  /**
   * Complete job and create invoice
   */
  async completeJob(job) {
    // Update job status
    const updatedJob = await api.put(`/jobs/${job.id}`, {
      ...job,
      status: 'completed',
      completion_time: new Date().toISOString()
    });

    // Create draft invoice
    const invoice = await api.post(`/invoices`, {
      customer_id: job.customer_id,
      customer_name: job.customer_name,
      customer_email: job.customer_email || '',
      customer_phone: job.customer_phone || '',
      customer_address: job.customer_address || '',
      job_location: job.job_address || '',
      source_job_ref: job.id,
      date: new Date().toISOString().split('T')[0],
      items: [],
      status: 'draft',
      invoice_number: `INV-${Date.now()}`,
      subtotal: 0,
      tax_amount: 0,
      total: 0,
      tax_rate: 8.625
    });

    // Link invoice to job
    await api.put(`/jobs/${job.id}`, {
      ...updatedJob,
      invoice_id: invoice.id,
      status: 'invoiced'
    });

    return invoice;
  },

  /**
   * Get jobs by status
   */
  async getJobsByStatus(status) {
    const jobs = await this.getAllJobs();
    return jobs.filter(job => job.status === status);
  },

  /**
   * Get jobs by customer
   */
  async getJobsByCustomer(customerId) {
    const jobs = await this.getAllJobs();
    return jobs.filter(job => job.customer_id === customerId);
  }
};
