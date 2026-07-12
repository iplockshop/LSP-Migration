import React, { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Eye, Edit2, FileText, MoreHorizontal } from "lucide-react";
import { format } from "date-fns";
import SortableTableHeader from "../shared/ui/SortableTableHeader";
import HexagonAvatar from "./HexagonAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function CustomerDesktopTable({
  customers,
  invoices = [],
  onView,
  onEdit,
  onCreateInvoice,
  onDelete,
}) {
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');

  const handleSort = (key, direction) => {
    if (direction === null) {
      setSortBy('name');
      setSortDirection('asc');
    } else {
      setSortBy(key);
      setSortDirection(direction);
    }
  };

  // Compute customer stats from invoices
  const customerStats = useMemo(() => {
    const stats = {};
    customers.forEach(c => {
      stats[c.id] = {
        invoiceCount: 0,
        outstandingBalance: 0,
        lastInvoiceDate: null,
      };
    });

    invoices.forEach(inv => {
      if (inv.customer_id && stats[inv.customer_id]) {
        stats[inv.customer_id].invoiceCount++;
        const balance = (inv.total || 0) - (inv.amount_paid || 0);
        if (balance > 0) {
          stats[inv.customer_id].outstandingBalance += balance;
        }
        const invDate = new Date(inv.date);
        if (!stats[inv.customer_id].lastInvoiceDate || invDate > stats[inv.customer_id].lastInvoiceDate) {
          stats[inv.customer_id].lastInvoiceDate = invDate;
        }
      }
    });

    return stats;
  }, [customers, invoices]);

  // Sort customers
  const sortedCustomers = useMemo(() => {
    const sorted = [...customers];
    sorted.sort((a, b) => {
      let aVal, bVal;
      const aStats = customerStats[a.id] || {};
      const bStats = customerStats[b.id] || {};

      switch (sortBy) {
        case 'name':
          aVal = (a.payee || `${a.first_name || ''} ${a.last_name || ''}`).toLowerCase();
          bVal = (b.payee || `${b.first_name || ''} ${b.last_name || ''}`).toLowerCase();
          break;
        case 'phone':
          aVal = a.work_phone || a.mobile_phone || '';
          bVal = b.work_phone || b.mobile_phone || '';
          break;
        case 'email':
          aVal = a.email || '';
          bVal = b.email || '';
          break;
        case 'location':
          aVal = `${a.city || ''} ${a.state || ''}`.toLowerCase();
          bVal = `${b.city || ''} ${b.state || ''}`.toLowerCase();
          break;
        case 'lastActivity':
          aVal = aStats.lastInvoiceDate || new Date(0);
          bVal = bStats.lastInvoiceDate || new Date(0);
          break;
        case 'invoiceCount':
          aVal = aStats.invoiceCount || 0;
          bVal = bStats.invoiceCount || 0;
          break;
        case 'balance':
          aVal = aStats.outstandingBalance || 0;
          bVal = bStats.outstandingBalance || 0;
          break;
        default:
          aVal = (a.payee || '').toLowerCase();
          bVal = (b.payee || '').toLowerCase();
      }

      if (aVal instanceof Date && bVal instanceof Date) {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      if (typeof aVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    });
    return sorted;
  }, [customers, sortBy, sortDirection, customerStats]);

  const getCityState = (customer) => {
    const parts = [customer.city, customer.state].filter(Boolean);
    return parts.join(', ') || '—';
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto"
      style={{ maxHeight: 'calc(100vh - 180px)' }}
    >
      <table className="w-full">
        <thead className="sticky top-0 z-10 bg-gray-50 border-b border-gray-200 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
          <tr>
            <SortableTableHeader 
              sortKey="name" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
              className="min-w-[200px]"
            >
              Customer
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="phone" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
            >
              Phone
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="email" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
              className="min-w-[180px]"
            >
              Email
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="location" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
            >
              Location
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="lastActivity" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
            >
              Last Invoice
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="invoiceCount" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
              align="right"
            >
              Invoices
            </SortableTableHeader>
            <SortableTableHeader 
              sortKey="balance" 
              currentSort={sortBy} 
              currentDirection={sortDirection} 
              onSort={handleSort}
              align="right"
            >
              Balance
            </SortableTableHeader>
            <SortableTableHeader align="center">
              Actions
            </SortableTableHeader>
          </tr>
        </thead>
        <tbody>
          {sortedCustomers.map((customer, index) => {
            const stats = customerStats[customer.id] || {};
            const displayName = customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || 'Unnamed';
            const phone = customer.work_phone || customer.mobile_phone || '—';
            const email = customer.email || '—';
            const hasBalance = stats.outstandingBalance > 0;

            return (
              <tr
                key={customer.id}
                className={`
                  ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                  hover:bg-blue-50/50 transition-colors group cursor-pointer
                `}
                style={{ height: '48px' }}
                onClick={() => onView(customer)}
              >
                {/* Customer Name */}
                <td className="py-2 px-3">
                  <div className="flex items-center gap-3">
                    <HexagonAvatar name={displayName} size={32} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-gray-900 truncate">
                        {displayName}
                      </p>
                      {customer.organization && (
                        <p className="text-[11px] text-gray-500 truncate">
                          {customer.organization}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                {/* Phone */}
                <td className="py-2 px-3 text-[13px] text-gray-600">
                  {phone}
                </td>

                {/* Email */}
                <td className="py-2 px-3 text-[13px] text-gray-600 max-w-[200px] truncate">
                  {email}
                </td>

                {/* Location */}
                <td className="py-2 px-3 text-[13px] text-gray-600">
                  {getCityState(customer)}
                </td>

                {/* Last Invoice Date */}
                <td className="py-2 px-3 text-[13px] text-gray-600">
                  {stats.lastInvoiceDate 
                    ? format(stats.lastInvoiceDate, 'M/d/yy')
                    : '—'
                  }
                </td>

                {/* Invoice Count */}
                <td className="py-2 px-3 text-[13px] text-gray-900 text-right font-medium">
                  {stats.invoiceCount || 0}
                </td>

                {/* Outstanding Balance */}
                <td className={`py-2 px-3 text-[13px] font-medium text-right ${hasBalance ? 'text-red-600' : 'text-gray-400'}`}>
                  {hasBalance ? `$${stats.outstandingBalance.toFixed(2)}` : '—'}
                </td>

                {/* Actions */}
                <td className="py-2 px-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => onView(customer)}
                      title="View"
                    >
                      <Eye className="w-3.5 h-3.5 text-gray-500" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => onEdit(customer)}
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-7 w-7 p-0" 
                      onClick={() => onCreateInvoice(customer)}
                      title="Create Invoice"
                    >
                      <FileText className="w-3.5 h-3.5 text-green-600" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                          <MoreHorizontal className="w-3.5 h-3.5 text-gray-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem 
                          onClick={() => onDelete(customer)} 
                          className="text-[13px] text-red-600"
                        >
                          Delete Customer
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            );
          })}
          {sortedCustomers.length === 0 && (
            <tr>
              <td colSpan={8} className="text-center py-12 text-gray-500 text-[13px]">
                No customers found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}