
/**
 * Calendar Items Page - Manage all tasks and events
 */

import React, { useState, useEffect } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"; // This import will be implicitly removed as Dialog is replaced
import { Plus, CheckSquare, Package, Clock, Phone, Filter, Calendar } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useToast } from "../components/shared/ui/Toast";
import TaskForm from "../components/tasks/TaskForm";
import { MobilePageContainer, MobileCard, FloatingActionButton } from "../components/shared/ui/MobilePageContainer";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocation } from "react-router-dom";
import navigationService from '../components/shared/utils/navigationService';
import { BottomSheet } from "../components/shared/ui/BottomSheet";

const parseOrderSubtasks = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export default function Tasks() {
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const action = urlParams.get('action');
  const itemType = urlParams.get('type');
  const fromJob = urlParams.get('fromJob');

  useEffect(() => {
    if (action === 'new') {
      const prefillData = navigationService.getPrefillData('task_prefill');
      if (prefillData) {
        setEditingItem(prefillData);
        setShowForm(true);
        navigationService.clearPrefillData('task_prefill');
      } else if (itemType === 'order') {
        setEditingItem({ task_type: 'order' });
        setShowForm(true);
      } else {
        setEditingItem(null);
        setShowForm(true);
      }
    }
  }, [action, itemType]);

    const { data: items, isLoading } = useQuery({
    queryKey: ['calendar-items'],
    queryFn: () => api.get('/calendar-items?sort=-created_date'),
    initialData: [],
  });

  const createItemMutation = useMutation({
    mutationFn: async (itemData) => {
      const item = await api.post('/calendar-items', itemData);
      
// Auto-sync placeholder (Google sync disabled during migration)
if (itemData.start_time && itemData.end_time) {

  if (api.functions?.invoke) {
    try {
      await api.functions.invoke('createGoogleCalendarEvent', {
        taskTitle: itemData.title,
        startTime: itemData.start_time,
        endTime: itemData.end_time,
        description: itemData.description || ''
      });
    } catch (err) {
      console.warn('Google Calendar sync skipped:', err);
    }
  } else {
    console.log('Google Calendar sync disabled — no functions API available yet.');
  }
}
      
      if (itemData.task_type === 'order' && itemData.order_subtasks) {
        const orderSubtasks = parseOrderSubtasks(itemData.order_subtasks);
        for (const subtask of orderSubtasks) {
          if (subtask.paid && !subtask.expense_id) {
            try {
                    const expense = await api.post('/expenses', {
                expense_date: subtask.order_date || new Date().toISOString().split('T')[0],
                description: `Order: ${subtask.item_name} from ${subtask.vendor}`,
                amount: subtask.cost,
                category: 'materials',
                linked_job_id: itemData.job_id || '',
                linked_job_name: itemData.job_name || '',
                customer_id: itemData.customer_id || '',
                customer_name: itemData.customer_name || '',
                status: 'paid',
                notes: `Auto-generated from item: ${itemData.title}${subtask.notes ? '\n' + subtask.notes : ''}`
              });
              
              subtask.expense_id = expense.id;
            } catch (err) {
              console.error('Failed to create expense for subtask:', err);
            }
          }
        }
        
        await api.put(`/calendar-items/${item.id}`, {
          ...item,
          order_subtasks: orderSubtasks
        });
      }
      
      return item;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar-items'] });
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      success('Item created successfully!');
      setShowForm(false);
      setEditingItem(null);
      navigationService.clearPrefillData('task_prefill');
    },
    onError: () => {
      error('Failed to create item. Please try again.');
    }
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      if (data.task_type === 'order' && data.order_subtasks) {
        const orderSubtasks = parseOrderSubtasks(data.order_subtasks);
        data.order_subtasks = orderSubtasks;
        for (const subtask of orderSubtasks) {
          if (subtask.paid && !subtask.expense_id) {
            try {
              const expense = await api.post('/expenses', {
                expense_date: subtask.order_date || new Date().toISOString().split('T')[0],
                description: `Order: ${subtask.item_name} from ${subtask.vendor}`,
                amount: subtask.cost,
                category: 'materials',
                linked_job_id: data.job_id || '',
                linked_job_name: data.job_name || '',
                customer_id: data.customer_id || '',
                customer_name: data.customer_name || '',
                status: 'paid',
                notes: `Auto-generated from item: ${data.title}${subtask.notes ? '\n' + subtask.notes : ''}`
              });
              
              subtask.expense_id = expense.id;
            } catch (err) {
              console.error('Failed to create expense for subtask:', err);
            }
          }
        }
      }
      
      return await api.put(`/calendar-items/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar-items'] });
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      success('Item updated successfully!');
      setShowForm(false);
      setEditingItem(null);
      navigationService.clearPrefillData('task_prefill');
    },
    onError: () => {
      error('Failed to update item. Please try again.');
    }
  });

  const handleSubmit = (itemData) => {
    if (editingItem?.id) {
      updateItemMutation.mutate({ id: editingItem.id, data: itemData });
    } else {
      createItemMutation.mutate(itemData);
    }
  };

  const getItemTypeIcon = (type) => {
    const icons = {
      general: CheckSquare,
      order: Package,
      reminder: Clock,
      follow_up: Phone
    };
    return icons[type] || CheckSquare;
  };

  const getItemTypeColor = (type) => {
    const colors = {
      general: 'bg-blue-100 text-blue-700',
      order: 'bg-purple-100 text-purple-700',
      reminder: 'bg-amber-100 text-amber-700',
      follow_up: 'bg-green-100 text-green-700'
    };
    return colors[type] || colors.general;
  };

  const getStatusColor = (status) => {
    const colors = {
      todo: 'bg-gray-100 text-gray-700',
      in_progress: 'bg-blue-100 text-blue-700',
      completed: 'bg-green-100 text-green-700'
    };
    return colors[status] || colors.todo;
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'bg-green-100 text-green-700',
      medium: 'bg-yellow-100 text-yellow-700',
      high: 'bg-red-100 text-red-700'
    };
    return colors[priority] || colors.medium;
  };

  const filteredItems = items.filter(item => {
    const typeMatch = filterType === 'all' || item.task_type === filterType;
    const statusMatch = filterStatus === 'all' || item.status === filterStatus;
    return typeMatch && statusMatch;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <MobilePageContainer>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Calendar Items</h1>
        <p className="text-gray-600">Manage your tasks, events, and orders</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Type
          </label>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="general">📋 General</SelectItem>
              <SelectItem value="order">📦 Order</SelectItem>
              <SelectItem value="reminder">⏰ Reminder</SelectItem>
              <SelectItem value="follow_up">📞 Follow-up</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
            <Filter className="w-4 h-4" />
            Status
          </label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        className="grid grid-flow-col auto-cols-[minmax(260px,85vw)] overflow-x-auto snap-x snap-mandatory gap-4 pb-4 px-2 touch-pan-x [&>*]:snap-center"
        style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}
      >
        {filteredItems.length === 0 ? (
          <MobileCard className="p-8 text-center">
            <CheckSquare className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-900 mb-1">No items found</h3>
            <p className="text-gray-600 text-sm mb-4">
              {filterType !== 'all' || filterStatus !== 'all' 
                ? 'Try adjusting your filters' 
                : 'Create your first item to get started'}
            </p>
            {filterType === 'all' && filterStatus === 'all' && (
              <Button 
                onClick={() => setShowForm(true)}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create First Item
              </Button>
            )}
          </MobileCard>
        ) : (
          filteredItems.map((item) => {
            const ItemIcon = getItemTypeIcon(item.task_type || 'general');
            const orderSubtasks = parseOrderSubtasks(item.order_subtasks);
            const totalOrderValue = orderSubtasks.reduce((sum, s) => sum + (s.cost || 0), 0);
            const paidOrderCount = orderSubtasks.filter(s => s.paid).length;
            
            return (
              <MobileCard 
                key={item.id}
                onClick={() => {
                  setEditingItem(item);
                  setShowForm(true);
                }}
                className="border-l-4"
                style={{ borderLeftColor: item.status === 'completed' ? '#10b981' : '#3b82f6' }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <ItemIcon className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1 text-base">
                          {item.title || 'Untitled Item'}
                        </h3>
                        {item.description && (
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 mb-2">
                          <Badge className={getItemTypeColor(item.task_type || 'general')}>
                            {(item.task_type || 'general').replace(/_/g, ' ')}
                          </Badge>
                          <Badge className={getStatusColor(item.status || 'todo')}>
                            {(item.status || 'todo').replace(/_/g, ' ')}
                          </Badge>
                          <Badge className={getPriorityColor(item.priority || 'medium')}>
                            {item.priority || 'medium'}
                          </Badge>
                        </div>
                        {item.customer_name && (
                          <p className="text-xs text-gray-500">
                            Customer: {item.customer_name}
                          </p>
                        )}
                        {item.job_name && (
                          <p className="text-xs text-gray-500">
                            Job: {item.job_name}
                          </p>
                        )}
                        {item.start_time && (
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(parseISO(item.start_time), 'MMM d, yyyy h:mm a')}
                            {item.end_time && ` - ${format(parseISO(item.end_time), 'h:mm a')}`}
                          </p>
                        )}
                        {!item.start_time && item.due_date && (
                          <p className="text-xs text-gray-500">
                            Due: {format(parseISO(item.due_date), 'MMM d, yyyy')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {item.task_type === 'order' && orderSubtasks.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">
                          📦 {orderSubtasks.length} item(s)
                        </span>
                        <span className="font-semibold text-purple-600">
                          ${totalOrderValue.toFixed(2)}
                        </span>
                      </div>
                      {paidOrderCount > 0 && (
                        <div className="mt-1 text-xs text-green-600">
                          ✅ {paidOrderCount} of {orderSubtasks.length} items paid
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </MobileCard>
            );
          })
        )}
      </div>

      <FloatingActionButton
        onClick={() => {
          setEditingItem(null);
          setShowForm(true);
        }}
        icon={Plus}
        label="Create Item"
      />

      <BottomSheet
        open={showForm}
        onOpenChange={setShowForm}
        title={editingItem?.id ? "Edit Calendar Item" : fromJob ? "Add Item to Job" : "Create New Item"}
        showFooter={false}
        maxHeight="90vh"
      >
        <TaskForm
          task={editingItem}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingItem(null);
            navigationService.clearPrefillData('task_prefill');
          }}
        />
      </BottomSheet>
    </MobilePageContainer>
  );
}
