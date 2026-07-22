import React, { useState, useEffect, useRef } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, addDays, isToday, isSameDay, parseISO, setHours, setMinutes, addHours, addMinutes, startOfDay, differenceInMinutes } from "date-fns";
import { Plus, Trash2, Bell, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { BottomSheet } from "@/components/shared/ui/BottomSheet";

export default function Schedule() {
  const [user, setUser] = useState(null);
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [entryType, setEntryType] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [deleteEntry, setDeleteEntry] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [prefilledDateTime, setPrefilledDateTime] = useState(null);
  const [daysVisible, setDaysVisible] = useState(8);
  
  const headerScrollRef = useRef(null);
  const bodyScrollRef = useRef(null);
  const scrollIntervalRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const allDays = Array.from({ length: 30 }, (_, i) => addDays(new Date(), i - 10));
  const days = allDays;
  
  const zoomOut = () => setDaysVisible(prev => Math.min(prev + 1, 30));
  const zoomIn = () => setDaysVisible(prev => Math.max(prev - 1, 1));

  const startScrolling = (direction) => {
    const bodyEl = bodyScrollRef.current?.querySelector('.day-body-scroll-area');
    const headerEl = headerScrollRef.current?.querySelector('.day-header-scroll-area');
    if (!bodyEl || !headerEl) return;

    stopScrolling();

    scrollIntervalRef.current = setInterval(() => {
      bodyEl.scrollLeft += direction * 15;
      headerEl.scrollLeft += direction * 15;
    }, 16);
  };

  const stopScrolling = () => {
    if (scrollIntervalRef.current) {
      clearInterval(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  };

useEffect(() => {
  // No login required anymore — allow anonymous usage
  setUser({ anonymous: true });

  // Notification Permissions
  if ('Notification' in window) {
    setNotificationPermission(Notification.permission);

    if (Notification.permission === 'default') {
      Notification.requestPermission().then(permission => {
        setNotificationPermission(permission);
      });
    }
  }
}, []);


  // Sync horizontal scroll between header and body
  useEffect(() => {
    const headerEl = headerScrollRef.current?.querySelector('.day-header-scroll-area');
    const bodyEl = bodyScrollRef.current?.querySelector('.day-body-scroll-area');
    if (!headerEl || !bodyEl) return;

    let isTouching = false;
    let timeoutId = null;

    const startTouch = () => {
      isTouching = true;
      if (timeoutId) clearTimeout(timeoutId);
    };

    const endTouch = () => {
      timeoutId = setTimeout(() => {
        isTouching = false;
        bodyEl.scrollLeft = headerEl.scrollLeft;
      }, 120);
    };

    const syncScroll = (source, target) => {
      if (isTouching) return;
      target.scrollLeft = source.scrollLeft;
    };

    headerEl.addEventListener('scroll', () => syncScroll(headerEl, bodyEl), { passive: true });
    bodyEl.addEventListener('scroll', () => syncScroll(bodyEl, headerEl), { passive: true });

    headerEl.addEventListener('touchstart', startTouch, { passive: true });
    headerEl.addEventListener('touchmove', startTouch, { passive: true });
    headerEl.addEventListener('touchend', endTouch, { passive: true });

    bodyEl.addEventListener('touchstart', startTouch, { passive: true });
    bodyEl.addEventListener('touchmove', startTouch, { passive: true });
    bodyEl.addEventListener('touchend', endTouch, { passive: true });

    return () => {
      headerEl.removeEventListener('scroll', syncScroll);
      bodyEl.removeEventListener('scroll', syncScroll);
      headerEl.removeEventListener('touchstart', startTouch);
      headerEl.removeEventListener('touchmove', startTouch);
      headerEl.removeEventListener('touchend', endTouch);
      bodyEl.removeEventListener('touchstart', startTouch);
      bodyEl.removeEventListener('touchmove', startTouch);
      bodyEl.removeEventListener('touchend', endTouch);
    };
  }, []);

  // Scroll to center today on mount
  useEffect(() => {
    const bodyScrollableEl = bodyScrollRef.current?.querySelector('.day-body-scroll-area');
    const headerScrollableEl = headerScrollRef.current?.querySelector('.day-header-scroll-area');

    if (bodyScrollableEl) {
      const todayIndex = days.findIndex(day => isToday(day));
      if (todayIndex !== -1) {
        const dayWidth = window.innerWidth / daysVisible;
        const scrollPosition = Math.max(0, dayWidth * (todayIndex - (daysVisible / 2)));
        bodyScrollableEl.scrollLeft = scrollPosition;
        if (headerScrollableEl) {
          headerScrollableEl.scrollLeft = scrollPosition;
        }
      }
    }
  }, []);

    const { data: scheduleEntries = [] } = useQuery({
    queryKey: ['schedule-entries'],
    queryFn: () => api.get('/schedule-entries?sort=scheduled_time'),
    initialData: [],
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => api.get('/jobs?sort=-scheduled_date').then(data => Array.isArray(data) ? data : []),
    initialData: [],
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ['calendar-items'],
    queryFn: () => api.get('/calendar-items?sort=-created_date'),
    initialData: [],
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => api.get('/invoices?sort=-date'),
    initialData: [],
  });

  const { data: estimates = [] } = useQuery({
    queryKey: ['quotes'],
    queryFn: () => api.get('/quotes?sort=-date'),
    initialData: [],
  });

  const allEntries = React.useMemo(() => {
    const entries = [];

    scheduleEntries.forEach(entry => {
      entries.push({
        ...entry,
        source: 'schedule',
        displayType: entry.entry_type === 'client_job' ? 'Job' : 'Event'
      });
    });

    jobs.forEach(job => {
      if (job.scheduled_date) {
        const existsInSchedule = scheduleEntries.some(e => e.job_id_ref === job.id);
        if (!existsInSchedule) {
          const scheduledTime = job.scheduled_time 
            ? `${job.scheduled_date}T${job.scheduled_time}`
            : `${job.scheduled_date}T09:00:00`;
          
          entries.push({
            id: `job-${job.id}`,
            job_title: job.job_name,
            scheduled_time: scheduledTime,
            end_time: job.scheduled_time ? addHours(parseISO(scheduledTime), 2).toISOString() : null,
            address: job.job_address,
            client_name: job.customer_name,
            job_id_ref: job.id,
            entry_type: 'client_job',
            source: 'job',
            displayType: 'Job',
            status: job.status
          });
        }
      }
    });

    tasks.forEach(task => {
      if (task.start_time || task.due_date) {
        const scheduledTime = task.start_time || `${task.due_date}T09:00:00`;
        entries.push({
          id: `task-${task.id}`,
          job_title: task.title,
          scheduled_time: scheduledTime,
          end_time: task.end_time || null,
          all_day: !task.start_time && task.due_date,
          client_name: task.customer_name,
          address: task.job_name ? `Task for: ${task.job_name}` : '',
          entry_type: 'internal_event',
          source: 'task',
          displayType: task.task_type === 'order' ? 'Order' : 'Task',
          status: task.status,
          notes: task.description
        });
      }
    });

    invoices.forEach(invoice => {
      if (invoice.due_date && invoice.status !== 'paid') {
        entries.push({
          id: `invoice-${invoice.id}`,
          job_title: `Invoice ${invoice.invoice_number} Due`,
          scheduled_time: `${invoice.due_date}T17:00:00`,
          all_day: false,
          client_name: invoice.customer_name,
          address: `$${invoice.total?.toFixed(2) || '0.00'} due`,
          entry_type: 'internal_event',
          source: 'invoice',
          displayType: 'Invoice Due',
          status: invoice.status
        });
      }
    });

    estimates.forEach(estimate => {
      if (estimate.valid_until && estimate.status === 'sent') {
        entries.push({
          id: `estimate-${estimate.id}`,
          job_title: `Estimate ${estimate.quote_number} Expires`,
          scheduled_time: `${estimate.valid_until}T17:00:00`,
          all_day: false,
          client_name: estimate.customer_name,
          address: `$${estimate.total?.toFixed(2) || '0.00'}`,
          entry_type: 'internal_event',
          source: 'estimate',
          displayType: 'Estimate Expiry',
          status: estimate.status
        });
      }
    });

    return entries.sort((a, b) => {
      const timeA = new Date(a.scheduled_time);
      const timeB = new Date(b.scheduled_time);
      return timeA - timeB;
    });
  }, [scheduleEntries, jobs, tasks, invoices, estimates]);

  const isLoading = false;

    const createEntryMutation = useMutation({
    mutationFn: (data) => api.post('/schedule-entries', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-entries'] });
      setShowEntryForm(false);
      setEntryType(null);
      setEditingEntry(null);
      setPrefilledDateTime(null);
    }
  });

  const updateEntryMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/schedule-entries/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-entries'] });
      setShowEntryForm(false);
      setEntryType(null);
      setEditingEntry(null);
      setPrefilledDateTime(null);
    }
  });

  const deleteEntryMutation = useMutation({
    mutationFn: (id) => api.delete(`/schedule-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule-entries'] });
      setDeleteEntry(null);
    }
  });

  const getEntriesForDay = (day) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    return allEntries.filter(e => {
      if (!e.scheduled_time) return false;
      try {
        const entryStartDate = format(parseISO(e.scheduled_time), 'yyyy-MM-dd');
        const entryEndDate = e.end_time ? format(parseISO(e.end_time), 'yyyy-MM-dd') : entryStartDate;
        return dateStr >= entryStartDate && dateStr <= entryEndDate;
      } catch {
        return false;
      }
    });
  };

  // Get entries that START in a specific hour slot (only render once at start)
  const getEntriesStartingInSlot = (day, hour) => {
    const dayEntries = getEntriesForDay(day);
    return dayEntries.filter(e => {
      if (!e.scheduled_time || e.all_day) return false;
      try {
        const entryStart = parseISO(e.scheduled_time);
        const slotStart = setHours(setMinutes(day, 0), hour);
        const slotEnd = addHours(slotStart, 1);
        return entryStart >= slotStart && entryStart < slotEnd;
      } catch (error) {
        console.error("Error parsing date for entry:", e, error);
        return false;
      }
    });
  };

  // Calculate event positioning based on actual start/end times
  const getEventPosition = (entry) => {
    const entryStart = parseISO(entry.scheduled_time);
    const entryEnd = entry.end_time ? parseISO(entry.end_time) : addMinutes(entryStart, 30);
    const startMinutes = entryStart.getMinutes();
    const durationMinutes = differenceInMinutes(entryEnd, entryStart);
    const topOffset = startMinutes;
    const height = Math.max(durationMinutes, 15);
    return { topOffset, height, durationMinutes };
  };

  const getAllDayEntries = (day) => {
    const dayEntries = getEntriesForDay(day);
    return dayEntries.filter(e => e.all_day);
  };

  const timeSlots = Array.from({ length: 13 }, (_, i) => {
    const hour = i + 7;
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return {
      hour: hour,
      display: `${displayHour}${period}`
    };
  });

  const handleTimeSlotClick = (day, hour) => {
    const clickedDateTime = setHours(setMinutes(day, 0), hour);
    setPrefilledDateTime(clickedDateTime);
    setEditingEntry(null);
    setEntryType('internal_event');
    setShowEntryForm(true);
  };

  const handleEditEntry = (entry) => {
    if (entry.source === 'job') {
      navigate(`${createPageUrl('Jobs')}?id=${entry.job_id_ref}`);
    } else if (entry.source === 'task') {
      const taskId = entry.id.replace('task-', '');
      navigate(`${createPageUrl('Tasks')}?id=${taskId}`);
    } else if (entry.source === 'invoice') {
      const invoiceId = entry.id.replace('invoice-', '');
      navigate(`${createPageUrl('Invoices')}?id=${invoiceId}`);
    } else if (entry.source === 'estimate') {
      const estimateId = entry.id.replace('estimate-', '');
      navigate(`${createPageUrl('Estimates')}?id=${estimateId}`);
    } else {
      setEditingEntry(entry);
      setEntryType(entry.entry_type);
      setPrefilledDateTime(null);
      setShowEntryForm(true);
    }
  };

  const scrollToToday = () => {
    const bodyScrollableEl = bodyScrollRef.current?.querySelector('.day-body-scroll-area');
    const headerScrollableEl = headerScrollRef.current?.querySelector('.day-header-scroll-area');

    if (bodyScrollableEl) {
      const todayIndex = days.findIndex(day => isToday(day));
      if (todayIndex !== -1) {
        const dayWidth = window.innerWidth / daysVisible;
        const scrollPosition = Math.max(0, dayWidth * (todayIndex - (daysVisible / 2)));
        bodyScrollableEl.scrollTo({
          left: scrollPosition,
          behavior: 'smooth'
        });
        if (headerScrollableEl) {
          headerScrollableEl.scrollTo({
            left: scrollPosition,
            behavior: 'smooth'
          });
        }
      }
    }
  };

  const getEntryColor = (entry) => {
    if (entry.source === 'job' || entry.entry_type === 'client_job') {
      return 'bg-orange-100 border-orange-500';
    } else if (entry.source === 'task') {
      if (entry.displayType === 'Order') return 'bg-purple-100 border-purple-500';
      return 'bg-blue-100 border-blue-500';
    } else if (entry.source === 'invoice') {
      return 'bg-red-100 border-red-500';
    } else if (entry.source === 'estimate') {
      return 'bg-green-100 border-green-500';
    }
    return 'bg-blue-100 border-blue-500';
  };

  // Calculate day width based on screen size and zoom level
  const getDayWidth = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      return `${100 / daysVisible}vw`;
    }
    return '25vw';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Red Schedule Header - Below Global Navigation */}
      <div className="fixed top-16 left-0 right-0 z-40 bg-red-600 text-white shadow-md">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex-1 flex items-center justify-center">
            {/* Mobile title */}
            <h1 className="text-xl font-bold md:hidden">Schedule</h1>
            {/* Desktop title with zoom controls */}
            <div className="hidden md:flex items-center gap-3">
              <button
                className="w-10 h-10 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center"
                onMouseDown={() => startScrolling(-1)}
                onMouseUp={stopScrolling}
                onMouseLeave={stopScrolling}
                onTouchStart={() => startScrolling(-1)}
                onTouchEnd={stopScrolling}
              >
                ←
              </button>
              <button 
                className="w-10 h-10 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center font-bold"
                onClick={zoomIn}
              >
                –
              </button>
              <h1 className="text-xl font-bold">Schedule</h1>
              <button 
                className="w-10 h-10 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center font-bold"
                onClick={zoomOut}
              >
                +
              </button>
              <button
                className="w-10 h-10 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center"
                onMouseDown={() => startScrolling(1)}
                onMouseUp={stopScrolling}
                onMouseLeave={stopScrolling}
                onTouchStart={() => startScrolling(1)}
                onTouchEnd={stopScrolling}
              >
                →
              </button>
            </div>
          </div>
          <div className="absolute right-4 flex items-center gap-2">
            <button
              onClick={scrollToToday}
              className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
            >
              Today
            </button>
            <button 
              onClick={() => {
                if (notificationPermission !== 'granted') {
                  Notification.requestPermission().then(permission => {
                    setNotificationPermission(permission);
                    if (permission === 'granted') {
                      alert('Notifications enabled!');
                    }
                  });
                }
              }}
              className="p-2 rounded-lg hover:bg-red-700 transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {notificationPermission === 'granted' && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-green-400 rounded-full"></span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Header Row - Days */}
      <div 
        ref={headerScrollRef}
        className="fixed top-32 left-0 right-0 z-30 bg-white border-b border-gray-200"
        style={{ height: '100px' }}
      >
        <div className="flex h-full">
          {/* Empty space for time column */}
          <div className="flex-shrink-0 w-14 bg-gray-100 border-r border-gray-200"></div>
          
          {/* Days header - scrollable horizontally */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden scrollbar-hide day-header-scroll-area" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="inline-flex h-full" style={{ minWidth: '100%' }}>
              {days.map((day) => {
                const isCurrentDay = isToday(day);
                const allDayEntries = getAllDayEntries(day);
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayWidth = getDayWidth();

                return (
                  <div
                    key={dateStr}
                    className="inline-block h-full border-r border-gray-200"
                    style={{ 
                      width: dayWidth,
                      minWidth: dayWidth,
                      maxWidth: dayWidth
                    }}
                  >
                    <div className={`px-1 py-3 text-center ${
                      isCurrentDay ? 'bg-red-600 text-white' : 'bg-gray-50 text-gray-900'
                    }`}>
                      <div className="text-xs font-medium mb-1">
                        {format(day, 'EEE')}
                      </div>
                      <div className={`text-xl font-bold ${
                        isCurrentDay ? 'w-10 h-10 mx-auto rounded-full bg-white text-red-600 flex items-center justify-center' : ''
                      }`}>
                        {format(day, 'd')}
                      </div>
                      <div className="text-[10px] opacity-80 mt-1">
                        {format(day, 'MMM')}
                      </div>
                    </div>

                    {allDayEntries.length > 0 && (
                      <div className="px-1 py-1 bg-blue-50 overflow-y-auto" style={{ maxHeight: '40px' }}>
                        {allDayEntries.map(entry => (
                          <div
                            key={entry.id}
                            onClick={() => handleEditEntry(entry)}
                            className={`${getEntryColor(entry)} border-l-2 rounded p-1 mb-1 cursor-pointer hover:opacity-80 transition-colors`}
                          >
                            <p className="text-[9px] font-semibold text-gray-900 truncate">
                              {entry.job_title}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Body - Grid Layout with Time Column + Calendar */}
      <div 
        ref={bodyScrollRef}
        className="flex-1 overflow-auto scrollbar-hide"
        style={{ 
          paddingTop: '228px',
          paddingBottom: '80px',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div className="flex min-h-full">
          {/* Time Labels Column - Fixed on left, scrolls vertically */}
          <div className="flex-shrink-0 w-14 bg-white border-r border-gray-200 sticky left-0 z-10">
            {timeSlots.map((slot) => (
              <div
                key={slot.hour}
                className="border-b border-gray-300 px-1 py-1 text-[10px] text-gray-500 font-medium flex items-center justify-center"
                style={{ height: '60px' }}
              >
                {slot.display}
              </div>
            ))}
          </div>

          {/* Calendar Grid - Scrollable horizontally */}
          <div className="flex-1 overflow-x-auto scrollbar-hide day-body-scroll-area" style={{ WebkitOverflowScrolling: 'touch' }}>
            <div className="inline-flex" style={{ minWidth: '100%' }}>
              {days.map((day) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const dayWidth = getDayWidth();

                return (
                  <div
                    key={dateStr}
                    className="inline-block border-r border-gray-200"
                    style={{ 
                      width: dayWidth,
                      minWidth: dayWidth,
                      maxWidth: dayWidth
                    }}
                  >
                    {timeSlots.map((slot) => {
                      const slotEntries = getEntriesStartingInSlot(day, slot.hour);

                      return (
                        <div
                          key={`${dateStr}-${slot.hour}`}
                          className="border-b border-gray-300 hover:bg-gray-50 transition-colors cursor-pointer touch-manipulation active:bg-gray-100 relative"
                          style={{ height: '60px', minHeight: '44px' }}
                          onClick={(e) => {
                            if (!e.target.closest('.schedule-entry')) {
                              handleTimeSlotClick(day, slot.hour);
                            }
                          }}
                        >
                          {slotEntries.map((entry) => {
                            const pos = getEventPosition(entry);
                            return (
                              <div
                                key={entry.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditEntry(entry);
                                }}
                                className={`schedule-entry ${getEntryColor(entry)} border-l-2 rounded px-1 py-0.5 cursor-pointer hover:shadow-md transition-all active:scale-[0.98] absolute left-0 right-0 mx-0.5 overflow-hidden z-10`}
                                style={{
                                  top: `${pos.topOffset}px`,
                                  height: `${pos.height}px`,
                                  minHeight: '15px'
                                }}
                              >
                                <p className="text-[10px] font-semibold text-gray-900 truncate leading-tight">
                                  {entry.job_title}
                                </p>
                                {pos.height >= 25 && entry.client_name && (
                                  <p className="text-[9px] text-gray-600 truncate leading-tight">
                                    {entry.client_name}
                                  </p>
                                )}
                                {pos.height >= 40 && entry.address && (
                                  <p className="text-[8px] text-gray-500 truncate leading-tight">
                                    {entry.address}
                                  </p>
                                )}
                                {pos.height >= 55 && entry.displayType && (
                                  <span className="text-[8px] bg-white/50 px-1 rounded inline-block leading-tight">
                                    {entry.displayType}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          setPrefilledDateTime(null);
          setEditingEntry(null);
          setEntryType('internal_event');
          setShowEntryForm(true);
        }}
        className="fixed bottom-24 right-6 w-14 h-14 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition-all hover:scale-110 flex items-center justify-center z-40 active:scale-95"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Schedule Entry Form Bottom Sheet */}
      <BottomSheet
        open={showEntryForm}
        onOpenChange={setShowEntryForm}
        title={editingEntry ? "Edit Event" : "New Event"}
        showFooter={false}
        maxHeight="90vh"
      >
        <ScheduleEntryForm
          entryType={entryType}
          selectedDate={prefilledDateTime || (editingEntry?.scheduled_time ? parseISO(editingEntry.scheduled_time) : new Date())}
          user={user}
          entry={editingEntry}
          jobs={jobs}
          onSubmit={(data) => {
            if (editingEntry) {
              updateEntryMutation.mutate({ id: editingEntry.id, data });
            } else {
              createEntryMutation.mutate(data);
            }
          }}
          onCancel={() => {
            setShowEntryForm(false);
            setEntryType(null);
            setEditingEntry(null);
            setPrefilledDateTime(null);
          }}
        />
      </BottomSheet>

      <AlertDialog open={!!deleteEntry} onOpenChange={() => setDeleteEntry(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Schedule Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteEntry?.job_title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteEntry(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteEntry && deleteEntryMutation.mutate(deleteEntry.id)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        
        /* Touch-friendly tap states */
        .touch-manipulation {
          touch-action: manipulation;
          -webkit-tap-highlight-color: rgba(239, 68, 68, 0.1);
        }
      `}</style>
    </div>
  );
}

function ScheduleEntryForm({ entryType, selectedDate, user, entry, jobs, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    job_title: entry?.job_title || '',
    scheduled_time: entry?.scheduled_time || format(selectedDate, "yyyy-MM-dd'T'HH:mm"),
    end_time: entry?.end_time || format(addHours(selectedDate, 1), "yyyy-MM-dd'T'HH:mm"),
    all_day: entry?.all_day || false,
    address: entry?.address || '',
    client_name: entry?.client_name || '',
    alarm_enabled: entry?.alarm_enabled !== undefined ? entry.alarm_enabled : true,
    alarm_offset_mins: entry?.alarm_offset_mins || 30,
    entry_type: entryType || entry?.entry_type || 'internal_event',
    technician_ref: user?.id || '',
    job_id_ref: entry?.job_id_ref || '',
    notes: entry?.notes || ''
  });

  useEffect(() => {
    if (!entry) {
      setFormData(prev => ({
        ...prev,
        scheduled_time: format(selectedDate, "yyyy-MM-dd'T'HH:mm"),
        end_time: format(addHours(selectedDate, 1), "yyyy-MM-dd'T'HH:mm"),
        all_day: false,
        entry_type: entryType || 'internal_event',
      }));
    }
  }, [selectedDate, entry, entryType]);

  useEffect(() => {
    if (formData.scheduled_time && !formData.all_day) {
      const startDate = parseISO(formData.scheduled_time);
      const calculatedEndTime = addMinutes(startDate, 30);
      
      if (!entry || !formData.end_time || (entry.scheduled_time === formData.scheduled_time && entry.end_time === null)) {
        setFormData(prev => ({
          ...prev,
          end_time: format(calculatedEndTime, "yyyy-MM-dd'T'HH:mm")
        }));
      }
    }
  }, [formData.scheduled_time, formData.all_day, entry]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    let submitData = { ...formData, alarm_sent: false };

    if (formData.all_day) {
      const startDate = parseISO(formData.scheduled_time);
      const endDate = formData.end_time ? parseISO(formData.end_time) : startDate;
      
      const startOfDayISO = setMinutes(setHours(startDate, 0), 0).toISOString();
      const endOfDayISO = setMinutes(setHours(endDate, 23), 59).toISOString();
      
      submitData.scheduled_time = startOfDayISO;
      submitData.end_time = endOfDayISO;
    }
    
    onSubmit(submitData);
  };

  const isClientJob = formData.entry_type === 'client_job';

  return (
    <div className="py-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4 px-4">
        {entry ? 'Edit Entry' : (isClientJob ? 'Schedule Client Job' : 'Schedule Event')}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4 px-4">
        <div className="space-y-2">
          <Label>Title *</Label>
          <Input
            type="text"
            value={formData.job_title}
            onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
            required
          />
        </div>

        <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
          <Label htmlFor="all-day">All Day Event</Label>
          <input
            id="all-day"
            type="checkbox"
            checked={formData.all_day}
            onChange={(e) => setFormData({ ...formData, all_day: e.target.checked })}
            className="w-5 h-5 accent-red-600"
          />
        </div>

        {!formData.all_day ? (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Time *</Label>
              <Input
                type="datetime-local"
                value={formData.scheduled_time}
                onChange={(e) => {
                  const newStartTime = e.target.value;
                  const startDate = parseISO(newStartTime);
                  const calculatedEndTime = addMinutes(startDate, 30);
                  setFormData(prev => ({
                    ...prev,
                    scheduled_time: newStartTime,
                    end_time: format(calculatedEndTime, "yyyy-MM-dd'T'HH:mm")
                  }));
                }}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>End Time *</Label>
              <Input
                type="datetime-local"
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                required
              />
              <p className="text-xs text-gray-500">Auto-set to 30 min after start</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date *</Label>
              <Input
                type="date"
                value={formData.scheduled_time ? format(parseISO(formData.scheduled_time), 'yyyy-MM-dd') : ''}
                onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>End Date *</Label>
              <Input
                type="date"
                value={formData.end_time ? format(parseISO(formData.end_time), 'yyyy-MM-dd') : ''}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                required
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label>Type</Label>
          <Select
            value={formData.entry_type}
            onValueChange={(value) => setFormData({ ...formData, entry_type: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="client_job">Client Job</SelectItem>
              <SelectItem value="internal_event">Internal Event</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isClientJob && (
          <>
            <div className="space-y-2">
              <Label>Client Name *</Label>
              <Input
                type="text"
                value={formData.client_name}
                onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Address *</Label>
              <Input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Link to Project</Label>
              <Select
                value={formData.job_id_ref || ''}
                onValueChange={(value) => setFormData({ ...formData, job_id_ref: value === 'None' ? null : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a project..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="None">None</SelectItem>
                  {jobs.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.job_name} - {project.customer_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="alarm">Enable Reminder</Label>
            <input
              id="alarm"
              type="checkbox"
              checked={formData.alarm_enabled}
              onChange={(e) => setFormData({ ...formData, alarm_enabled: e.target.checked })}
              className="w-5 h-5 accent-red-600"
            />
          </div>

          {formData.alarm_enabled && (
            <div className="space-y-2">
              <Label>Minutes Before</Label>
              <Input
                type="number"
                min="5"
                max="120"
                value={formData.alarm_offset_mins}
                onChange={(e) => setFormData({ ...formData, alarm_offset_mins: parseInt(e.target.value) })}
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-red-600 hover:bg-red-700">
            {entry ? 'Update' : 'Save'}
          </Button>
        </div>
      </form>
    </div>
  );
}