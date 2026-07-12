import React from 'react';

const statusColors = {
  // Invoice statuses
  paid: { dot: 'bg-green-500', text: 'text-green-700' },
  sent: { dot: 'bg-blue-500', text: 'text-blue-700' },
  overdue: { dot: 'bg-red-500', text: 'text-red-700' },
  draft: { dot: 'bg-gray-400', text: 'text-gray-600' },
  cancelled: { dot: 'bg-gray-400', text: 'text-gray-500' },
  
  // Estimate statuses
  accepted: { dot: 'bg-green-500', text: 'text-green-700' },
  declined: { dot: 'bg-red-500', text: 'text-red-700' },
  expired: { dot: 'bg-orange-500', text: 'text-orange-700' },
  
  // Default
  default: { dot: 'bg-gray-400', text: 'text-gray-600' },
};

export default function StatusDot({ status }) {
  const normalizedStatus = status?.toLowerCase() || 'default';
  const colors = statusColors[normalizedStatus] || statusColors.default;
  
  const displayText = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown';
  
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${colors.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
      {displayText}
    </span>
  );
}