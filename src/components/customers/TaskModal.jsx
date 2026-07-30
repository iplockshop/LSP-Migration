import React, { useState, useEffect } from 'react';
import { BottomSheet, BottomSheetForm } from "@/components/shared/ui/BottomSheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function TaskModal({ open, onOpenChange, onClose, onSubmit, customer, isSubmitting }) {
  // Support both onOpenChange and onClose for flexibility
  const handleClose = (isOpen) => {
    if (!isOpen) {
      if (onClose) onClose();
      else if (onOpenChange) onOpenChange(false);
    } else if (onOpenChange) {
      onOpenChange(isOpen);
    }
  };
  const [taskData, setTaskData] = useState({
    title: '',
    task_type: 'general',
    description: '',
    due_date: '',
    priority: 'medium',
    status: 'todo'
  });

  useEffect(() => {
    if (open) {
      setTaskData({
        title: '',
        task_type: 'general',
        description: '',
        due_date: '',
        priority: 'medium',
        status: 'todo'
      });
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit({
        ...taskData,
        customer_id: customer?.id,
        customer_name: customer?.payee || `${customer?.first_name} ${customer?.last_name}`.trim()
      });
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleClose}
      title="Add Task"
      onSubmit={() => document.getElementById('task-form').requestSubmit()}
      submitLabel="Create Task"
      isSubmitting={isSubmitting}
      submitDisabled={!taskData.title.trim()}
    >
      <BottomSheetForm id="task-form" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label>Task Title *</Label>
          <Input
            value={taskData.title}
            onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
            placeholder="e.g., Order new parts"
            required
          />
        </div>

        <div className="space-y-2">
          <Label>Task Type</Label>
          <Select
            value={taskData.task_type}
            onValueChange={(value) => setTaskData({ ...taskData, task_type: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">📋 General Task</SelectItem>
              <SelectItem value="order">📦 Order</SelectItem>
              <SelectItem value="reminder">⏰ Reminder</SelectItem>
              <SelectItem value="follow_up">📞 Follow-up</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea
            value={taskData.description}
            onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
            placeholder="Additional details..."
            rows={3}
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Due Date</Label>
            <Input
              type="date"
              value={taskData.due_date}
              onChange={(e) => setTaskData({ ...taskData, due_date: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Priority</Label>
            <Select
              value={taskData.priority}
              onValueChange={(value) => setTaskData({ ...taskData, priority: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </BottomSheetForm>
    </BottomSheet>
  );
}