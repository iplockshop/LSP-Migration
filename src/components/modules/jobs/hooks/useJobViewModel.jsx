/**
 * Job View Model (Custom Hook)
 * Contains all business logic for job management
 */

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { jobService } from '../services/jobService';
import { api } from '@/api/apiClient'; // UPDATED
import { useToast } from '../../../shared/ui/Toast';
import { safeAsync, handleApiError } from '../../../shared/utils/errorHandler';

export const useJobViewModel = () => {
  const queryClient = useQueryClient();
  const { success, error: showError } = useToast();
  const [user, setUser] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    job_name: '',
    customer_id: '',
    customer_name: '',
    job_address: '',
    job_nature: '',
    scheduled_date: new Date().toISOString().split('T')[0],
    scheduled_time: new Date().toTimeString().slice(0, 5),
    notes: ''
  });

  // Get current user (replaced Base44 auth)
  useEffect(() => {
    api.get('/auth/me')
      .then(res => setUser(res?.data || null))
      .catch(() => {});
  }, []);

  // Query: Get all jobs with error handling
  const {
    data: jobs,
    isLoading,
    error: queryError
  } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => safeAsync(() => jobService.getAllJobs(), 'Fetching jobs'),
    initialData: [],
    onError: (error) => {
      showError(handleApiError(error, 'Fetching jobs').message);
    }
  });

  // 🔥 SAFETY FIX — remove null, undefined, objects without id
  const safeJobs = Array.isArray(jobs)
    ? jobs.filter(job => job && job.id)
    : [];

  console.log("useJobViewModel raw jobs:", jobs);
  console.log("useJobViewModel safe jobs:", safeJobs);

  // Business Logic: Filter jobs by search term
  const filteredJobs = safeJobs.filter(job =>
    job.job_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.job_address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Business Logic: Get jobs by status
  const getJobsByStatus = (status) => {
    return safeJobs.filter(job => job.status === status);
  };

  // Business Logic: Calculate job statistics
  const jobStats = {
    total: safeJobs.length,
    scheduled: getJobsByStatus('scheduled').length,
    inProgress: getJobsByStatus('in_progress').length,
    completed: getJobsByStatus('completed').length,
    invoiced: getJobsByStatus('invoiced').length
  };

  // Mutation: Create job
  const createJobMutation = useMutation({
    mutationFn: (data) => safeAsync(
      () => jobService.createJob(data, user?.id),
      'Creating job'
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['schedule-entries'] });
      success('Job created successfully!');
      resetForm();
    },
    onError: (error) => {
      showError(handleApiError(error, 'Creating job').message);
    }
  });

  // Mutation: Update job
  const updateJobMutation = useMutation({
    mutationFn: ({ id, data }) => safeAsync(
      () => jobService.updateJob(id, data),
      'Updating job'
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      success('Job updated successfully!');
      setSelectedJob(null);
      resetForm();
    },
    onError: (error) => {
      showError(handleApiError(error, 'Updating job').message);
    }
  });

  // Mutation: Delete job
  const deleteJobMutation = useMutation({
    mutationFn: (id) => safeAsync(
      () => jobService.deleteJob(id),
      'Deleting job'
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      success('Job deleted successfully!');
    },
    onError: (error) => {
      showError(handleApiError(error, 'Deleting job').message);
    }
  });

  // Mutation: Complete job
  const completeJobMutation = useMutation({
    mutationFn: (job) => safeAsync(
      () => jobService.completeJob(job),
      'Completing job'
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      success('Job completed! Invoice created.');
    },
    onError: (error) => {
      showError(handleApiError(error, 'Completing job').message);
    }
  });

  // Helper: Reset form
  const resetForm = () => {
    setFormData({
      job_name: '',
      customer_id: '',
      customer_name: '',
      job_address: '',
      job_nature: '',
      scheduled_date: new Date().toISOString().split('T')[0],
      scheduled_time: new Date().toTimeString().slice(0, 5),
      notes: ''
    });
  };

  // Helper: Load job into form
  const loadJobIntoForm = (job) => {
    setFormData({
      job_name: job.job_name || '',
      customer_id: job.customer_id || '',
      customer_name: job.customer_name || '',
      job_address: job.job_address || '',
      job_nature: job.job_nature || '',
      scheduled_date: job.scheduled_date || new Date().toISOString().split('T')[0],
      scheduled_time: job.scheduled_time || new Date().toTimeString().slice(0, 5),
      notes: job.notes || ''
    });
  };

  return {
    // State
    jobs: filteredJobs,    // 🔥 NOW ALWAYS SAFE
    selectedJob,
    searchTerm,
    formData,
    jobStats,
    isLoading,
    hasError: !!queryError,
    user,

    // Setters
    setSelectedJob,
    setSearchTerm,
    setFormData,

    // Actions
    createJob: createJobMutation.mutate,
    updateJob: updateJobMutation.mutate,
    deleteJob: deleteJobMutation.mutate,
    completeJob: completeJobMutation.mutate,
    resetForm,
    loadJobIntoForm,

    // Loading states
    isCreating: createJobMutation.isLoading,
    isUpdating: updateJobMutation.isLoading,
    isDeleting: deleteJobMutation.isLoading,
    isCompleting: completeJobMutation.isLoading
  };
};
