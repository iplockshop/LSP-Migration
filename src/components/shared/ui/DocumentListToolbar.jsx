import React from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function DocumentListToolbar({
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search...",
  statusFilter,
  onStatusFilterChange,
  statusOptions = [],
  dateFilter,
  onDateFilterChange,
  sortBy,
  onSortChange,
  sortOptions = [],
  onNewClick,
  newButtonText = "New",
  tabs,
  activeTab,
  onTabChange,
}) {
  const dateOptions = [
    { value: 'all', label: 'All Dates' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'quarter', label: 'This Quarter' },
    { value: 'year', label: 'This Year' },
  ];

  return (
    <div className="sticky top-16 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 py-2">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search Input */}
          <div className="relative w-full max-w-[320px]">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
            <Input
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8 h-[32px] text-[13px] bg-gray-50 border-gray-200 focus:bg-white"
            />
          </div>

          {/* Status Filter */}
          {statusOptions.length > 0 && (
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="w-[110px] h-[32px] text-[13px] bg-gray-50 border-gray-200">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="text-[13px]">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Date Filter */}
          {onDateFilterChange && (
            <Select value={dateFilter} onValueChange={onDateFilterChange}>
              <SelectTrigger className="w-[110px] h-[32px] text-[13px] bg-gray-50 border-gray-200">
                <SelectValue placeholder="Date" />
              </SelectTrigger>
              <SelectContent>
                {dateOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="text-[13px]">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Sort By Dropdown */}
          {sortOptions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-[32px] text-[13px] bg-gray-50 border-gray-200 gap-1">
                  Sort
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {sortOptions.map(opt => (
                  <DropdownMenuItem
                    key={opt.value}
                    onClick={() => onSortChange(opt.value)}
                    className={`text-[13px] ${sortBy === opt.value ? 'bg-blue-50 text-blue-700' : ''}`}
                  >
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Tabs */}
          {tabs && tabs.length > 0 && (
            <div className="flex items-center gap-1 ml-auto mr-2">
              {tabs.map(tab => (
                <button
                  key={tab.value}
                  onClick={() => onTabChange(tab.value)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                    activeTab === tab.value
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.label} {tab.count !== undefined && `(${tab.count})`}
                </button>
              ))}
            </div>
          )}

          {/* New Button */}
          <Button
            onClick={onNewClick}
            size="sm"
            className="h-[32px] text-[13px] bg-blue-600 hover:bg-blue-700 ml-auto"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            {newButtonText}
          </Button>
        </div>
      </div>
    </div>
  );
}