import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import { Search, Plus, Eye, Edit2, Briefcase, MapPin, Calendar, ChevronRight, MoreHorizontal, Trash2 } from "lucide-react";
import { format, startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear } from "date-fns";
import DocumentListToolbar from "@/components/shared/ui/DocumentListToolbar";
import SortableTableHeader from "@/components/shared/ui/SortableTableHeader";
import StatusDot from "@/components/shared/ui/StatusDot";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const JobListView = ({
  jobs,
  onViewJob,
  onEditJob,
  onDeleteJob,
  onCompleteJob,
  onCreateNew,
  isDeleting,
  isCompleting
}) => {

  // 🔥 SAFETY FIX — prevents undefined.id crashes
  const safeJobs = Array.isArray(jobs)
    ? jobs.filter(job => job && job.id)
    : [];

  console.log("JobListView received jobs:", jobs);
  console.log("JobListView safeJobs:", safeJobs);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('scheduled_date');
  const [sortDirection, setSortDirection] = useState('desc');
  const [activeTab, setActiveTab] = useState('all');

  // ------------------------------
  // SORT HANDLER (fix for error)
  // ------------------------------
  const handleSort = (key, direction) => {
    // If direction becomes null → reset to default
    if (direction === null) {
      setSortBy('scheduled_date');
      setSortDirection('desc');
      return;
    }

    setSortBy(key);
    setSortDirection(direction);
  };
  
  // Sync with desktop search from URL
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSearch = urlParams.get('search');
    if (urlSearch) {
      setSearchTerm(urlSearch);
    }
    
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const search = params.get('search') || '';
      setSearchTerm(search);
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'invoiced':
        return 'bg-purple-100 text-purple-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const filterByDate = (job, filter) => {
    if (filter === 'all') return true;
    const jobDate = job.scheduled_date ? new Date(job.scheduled_date) : null;
    if (!jobDate) return filter === 'all';
    const today = startOfDay(new Date());
    
    switch (filter) {
      case 'today': return jobDate >= today;
      case 'week': return jobDate >= startOfWeek(today);
      case 'month': return jobDate >= startOfMonth(today);
      case 'quarter': return jobDate >= startOfQuarter(today);
      case 'year': return jobDate >= startOfYear(today);
      default: return true;
    }
  };

  const filteredAndSortedJobs = useMemo(() => {
    let filtered = safeJobs.filter(job => {
      const searchLower = (searchTerm || '').toLowerCase();
      const matchesSearch = !searchTerm || 
        job.job_name?.toLowerCase().includes(searchLower) ||
        job.customer_name?.toLowerCase().includes(searchLower) ||
        job.job_address?.toLowerCase().includes(searchLower);
      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
      const matchesDate = filterByDate(job, dateFilter);
      
      // Tab filter
      if (activeTab === 'active') {
        return matchesSearch && matchesStatus && matchesDate && 
          ['scheduled', 'in_progress'].includes(job.status);
      } else if (activeTab === 'completed') {
        return matchesSearch && matchesStatus && matchesDate && 
          ['completed', 'invoiced'].includes(job.status);
      }
      return matchesSearch && matchesStatus && matchesDate;
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal, bVal;
      switch (sortBy) {
        case 'scheduled_date':
          aVal = a.scheduled_date ? new Date(a.scheduled_date) : new Date(0);
          bVal = b.scheduled_date ? new Date(b.scheduled_date) : new Date(0);
          break;
        case 'job_name':
          aVal = a.job_name || '';
          bVal = b.job_name || '';
          break;
        case 'customer':
          aVal = a.customer_name || '';
          bVal = b.customer_name || '';
          break;
        case 'status':
          aVal = a.status || '';
          bVal = b.status || '';
          break;
        default:
          aVal = a.scheduled_date ? new Date(a.scheduled_date) : new Date(0);
          bVal = b.scheduled_date ? new Date(b.scheduled_date) : new Date(0);
      }
      
      if (typeof aVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
    });

    return filtered;
  }, [safeJobs, searchTerm, statusFilter, dateFilter, activeTab, sortBy, sortDirection]);

  const activeCount = safeJobs.filter(j => ['scheduled', 'in_progress'].includes(j.status)).length;
  const completedCount = safeJobs.filter(j => ['completed', 'invoiced'].includes(j.status)).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <DocumentListToolbar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search jobs, customers, locations..."
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: 'all', label: 'All Status' },
          { value: 'scheduled', label: 'Scheduled' },
          { value: 'in_progress', label: 'In Progress' },
          { value: 'completed', label: 'Completed' },
          { value: 'invoiced', label: 'Invoiced' },
          { value: 'cancelled', label: 'Cancelled' },
        ]}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        sortBy={sortBy}
        onSortChange={(val) => {
          setSortBy(val);
          setSortDirection('desc');
        }}
        sortOptions={[
          { value: 'scheduled_date', label: 'Date' },
          { value: 'job_name', label: 'Job Name' },
          { value: 'customer', label: 'Customer' },
          { value: 'status', label: 'Status' },
        ]}
        tabs={[
          { value: 'all', label: 'All', count: safeJobs.length },
          { value: 'active', label: 'Active', count: activeCount },
          { value: 'completed', label: 'Done', count: completedCount },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onNewClick={onCreateNew}
        newButtonText="New Job"
      />

      {/* Desktop Table */}
      <div className="hidden md:block px-4 pb-4">
        <div 
          className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto"
          style={{ maxHeight: 'calc(100vh - 200px)' }}
        >
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <tr>
                <SortableTableHeader
                  sortKey="scheduled_date"
                  currentSort={sortBy}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                >
                  Date
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="job_name"
                  currentSort={sortBy}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                >
                  Job Name
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="customer"
                  currentSort={sortBy}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                  className="min-w-[180px]"
                >
                  Customer
                </SortableTableHeader>
                <SortableTableHeader>
                  Location
                </SortableTableHeader>
                <SortableTableHeader
                  sortKey="status"
                  currentSort={sortBy}
                  currentDirection={sortDirection}
                  onSort={handleSort}
                >
                  Status
                </SortableTableHeader>
                <SortableTableHeader align="center">
                  Actions
                </SortableTableHeader>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedJobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-gray-500 text-[13px]">
                    No jobs found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSortedJobs.map((job, index) => (
                  <TableRow
                    key={job.id}
                    className={`
                      ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                      hover:bg-blue-50/50 transition-colors group cursor-pointer
                    `}
                    style={{ height: '48px' }}
                    onClick={() => onViewJob(job)}
                  >
                    <TableCell className="py-2 px-3 text-[13px] text-gray-600">
                      {job.scheduled_date ? format(new Date(job.scheduled_date), 'M/d/yy') : '—'}
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] font-medium text-blue-600">
                      {job.job_name}
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] font-medium text-gray-900 max-w-[200px] truncate">
                      {job.customer_name}
                    </TableCell>
                    <TableCell className="py-2 px-3 text-[13px] text-gray-600 max-w-[200px] truncate">
                      {job.job_address || '—'}
                    </TableCell>
                    <TableCell className="py-2 px-3">
                      <Badge className={`${getStatusBadgeClass(job.status)} text-[11px] px-2 py-0.5`}>
                        {job.status?.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className="py-2 px-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => onViewJob(job)}
                        >
                          <Eye className="w-3.5 h-3.5 text-gray-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => onEditJob(job)}
                        >
                          <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5 text-gray-500" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            {job.status !== 'completed' && job.status !== 'invoiced' && (
                              <DropdownMenuItem
                                onClick={() => onCompleteJob(job)}
                                className="text-[13px]"
                              >
                                Complete Job
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => onDeleteJob(job.id)}
                              className="text-[13px] text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden px-4 pb-4 space-y-3">
        {filteredAndSortedJobs.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">No jobs found</p>
            <p className="text-sm text-gray-500 mb-4">
              {searchTerm || statusFilter !== 'all' 
                ? 'Try adjusting your filters' 
                : 'Create your first job to get started'}
            </p>
            {!searchTerm && statusFilter === 'all' && (
              <Button
                onClick={onCreateNew}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create First Job
              </Button>
            )}
          </div>
        ) : (
          filteredAndSortedJobs.map((job) => (
            <div
              key={job.id}
              onClick={() => onViewJob(job)}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer active:bg-gray-50"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {job.job_name}
                  </h3>
                  <p className="text-sm text-gray-600 truncate">
                    {job.customer_name}
                  </p>
                </div>
                <Badge className={`${getStatusBadgeClass(job.status)} flex-shrink-0 ml-2`}>
                  {job.status?.replace('_', ' ')}
                </Badge>
              </div>
              
              <div className="space-y-1 text-sm text-gray-600 mt-3">
                {job.job_address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="truncate">{job.job_address}</span>
                  </div>
                )}
                {job.scheduled_date && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span>
                      {format(new Date(job.scheduled_date), 'MMM d, yyyy')}
                      {job.scheduled_time && ` at ${job.scheduled_time}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-end mt-3 pt-3 border-t border-gray-100">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewJob(job);
                  }}
                  className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                >
                  View Details
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
