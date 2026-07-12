import React from "react";
import { Briefcase, FileText, Bell, CalendarPlus } from "lucide-react";

export default function EventTypeSelector({ onSelect, onClose }) {
  const eventTypes = [
    {
      id: 'reminder',
      label: 'Set Up a New Reminder',
      icon: Bell,
      color: 'bg-yellow-500',
    },
    {
      id: 'estimate',
      label: 'Schedule Estimate',
      icon: FileText,
      color: 'bg-blue-500',
    },
    {
      id: 'job',
      label: 'Schedule Job',
      icon: Briefcase,
      color: 'bg-orange-500',
    },
    {
      id: 'event',
      label: 'Add Event',
      icon: CalendarPlus,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="py-4">
      <h3 className="text-lg font-bold text-gray-900 mb-4 px-4">What would you like to add?</h3>
      <div className="space-y-2">
        {eventTypes.map((type) => {
          const Icon = type.icon;
          return (
            <button
              key={type.id}
              onClick={() => onSelect(type.id)}
              className="w-full flex items-center gap-4 px-4 py-4 hover:bg-gray-50 transition-colors group"
            >
              <div className={`w-12 h-12 rounded-full ${type.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <span className="text-base font-medium text-gray-900 text-left">{type.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}