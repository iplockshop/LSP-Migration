import React, { useState } from "react";
import { api } from "@/api/apiClient";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";

export default function EventAddForm({ time, date, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    eventTitle: '',
    startDateTime: `${format(date, 'yyyy-MM-dd')}T${time}`,
    endDateTime: '',
    eventLocation: '',
    attendees: [],
    eventType: '',
    notes: ''
  });

  const { data: users } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get("/users").then(res => res.data),
    initialData: [],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      type: 'event',
      title: formData.eventTitle,
      description: `Type: ${formData.eventType}\nLocation: ${formData.eventLocation}\nAttendees: ${formData.attendees.join(', ')}\nNotes: ${formData.notes}`,
      notes: formData.notes
    });
  };

  return (
    <div className="py-4">
      <h3 className="text-xl font-bold text-gray-900 mb-4 px-4">Add Event</h3>
      <form onSubmit={handleSubmit} className="space-y-6 px-4">
        <div className="space-y-1">
          <Label>Event Title *</Label>
          <Input
            value={formData.eventTitle}
            onChange={(e) => setFormData({ ...formData, eventTitle: e.target.value })}
            placeholder="e.g., Team Meeting"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label>Start Date & Time *</Label>
            <Input
              type="datetime-local"
              value={formData.startDateTime}
              onChange={(e) => setFormData({ ...formData, startDateTime: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1">
            <Label>End Date & Time</Label>
            <Input
              type="datetime-local"
              value={formData.endDateTime}
              onChange={(e) => setFormData({ ...formData, endDateTime: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label>Event Location (Optional)</Label>
          <Input
            value={formData.eventLocation}
            onChange={(e) => setFormData({ ...formData, eventLocation: e.target.value })}
            placeholder="Location or meeting link"
          />
        </div>

        <div className="space-y-1">
          <Label>Attendees</Label>
          <select
            multiple
            value={formData.attendees}
            onChange={(e) => setFormData({ 
              ...formData, 
              attendees: Array.from(e.target.selectedOptions, option => option.value)
            })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md h-32"
          >
            {users.map((user) => (
              <option key={user.id} value={user.full_name}>
                {user.full_name}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500">Hold Ctrl/Cmd to select multiple</p>
        </div>

        <div className="space-y-1">
          <Label>Event Type</Label>
          <select
            value={formData.eventType}
            onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="">Select type</option>
            <option value="meeting">Meeting</option>
            <option value="training">Training</option>
            <option value="maintenance">Maintenance</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="space-y-1">
          <Label>Notes</Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Additional notes..."
            rows={4}
          />
        </div>

        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" className="flex-1 bg-purple-500 hover:bg-purple-600">
            Add Event
          </Button>
        </div>
      </form>
    </div>
  );
}
