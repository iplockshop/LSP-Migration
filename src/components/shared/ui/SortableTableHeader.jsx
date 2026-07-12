import React from 'react';
import { TableHead } from "@/components/ui/table";
import { ChevronUp, ChevronDown } from "lucide-react";

export default function SortableTableHeader({
  children,
  sortKey,
  currentSort,
  currentDirection,
  onSort,
  className = "",
  align = "left",
}) {
  const isActive = currentSort === sortKey;
  
  const handleClick = () => {
    if (!sortKey) return;
    
    let newDirection = 'asc';
    if (isActive) {
      if (currentDirection === 'asc') newDirection = 'desc';
      else if (currentDirection === 'desc') newDirection = null;
    }
    onSort(sortKey, newDirection);
  };

  const alignClass = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <TableHead
      onClick={sortKey ? handleClick : undefined}
      className={`
        text-[11px] font-semibold uppercase tracking-wide text-gray-500
        ${sortKey ? 'cursor-pointer hover:text-gray-900 hover:bg-gray-100 select-none' : ''}
        ${alignClass}
        ${className}
        py-2 px-3
      `}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''}`}>
        <span>{children}</span>
        {sortKey && (
          <span className={`inline-flex flex-col -space-y-1 ${isActive ? 'opacity-100' : 'opacity-30'}`}>
            <ChevronUp className={`w-2.5 h-2.5 ${isActive && currentDirection === 'asc' ? 'text-blue-600' : 'text-gray-400'}`} />
            <ChevronDown className={`w-2.5 h-2.5 ${isActive && currentDirection === 'desc' ? 'text-blue-600' : 'text-gray-400'}`} />
          </span>
        )}
      </div>
    </TableHead>
  );
}