import React, { useState } from 'react';
import { BottomSheet, BottomSheetForm } from "@/components/shared/ui/BottomSheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ReminderModal({ open, onOpenChange, onClose, onSubmit, customer }) {
  // Support both onOpenChange and onClose for flexibility
  const handleClose = (isOpen) => {
    if (!isOpen) {
      if (onClose) onClose();
      else if (onOpenChange) onOpenChange(false);
    } else if (onOpenChange) {
      onOpenChange(isOpen);
    }
  };
  const [reminderData, setReminderData] = useState({
    title: '',
    reminder_date: '',
    reminder_time: '09:00',
    notes: '',
    alarm_enabled: true,
    alarm_offset_mins: 15
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit({
        ...reminderData,
        customer_id: customer?.id,
        customer_name: customer?.payee || `${customer?.first_name} ${customer?.last_name}`.trim()
      });
    }
    setReminderData({
      title: '',
      reminder_date: '',
      reminder_time: '09:00',
      notes: '',
      alarm_enabled: true,
      alarm_offset_mins: 15
    });
    handleClose(false);
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleClose}
      title="Add Reminder"
      onSubmit={() => document.getElementById('reminder-form').requestSubmit()}
      submitLabel="Create Reminder"
    >
      <BottomSheetForm id="reminder-form" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label>Reminder Title *</Label>
          <Input
            value={reminderData.title}
            onChange={(e) => setReminderData({ ...reminderData, title: e.target.value })}
            placeholder="e.g., Follow up on quote"
            required
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Date *</Label>
            <Input
              type="date"
              value={reminderData.reminder_date}
              onChange={(e) => setReminderData({ ...reminderData, reminder_date: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Time *</Label>
            <Input
              type="time"
              value={reminderData.reminder_time}
              onChange={(e) => setReminderData({ ...reminderData, reminder_time: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Notes</Label>
          <Textarea
            value={reminderData.notes}
            onChange={(e) => setReminderData({ ...reminderData, notes: e.target.value })}
            placeholder="Additional details..."
            rows={3}
          />
        </div>
      </BottomSheetForm>
    </BottomSheet>
  );
}