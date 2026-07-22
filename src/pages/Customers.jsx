import React, { useState, useRef, useEffect } from "react";
import { api } from "@/api/apiClient"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Search, Plus, MapPin, Edit2, Trash2, X } from "lucide-react";
import CustomerForm from "../components/customers/CustomerForm";
import CustomerDetailView from "../components/customers/CustomerDetailView";
import CustomerDesktopTable from "../components/customers/CustomerDesktopTable";
import DesktopModalWrapper from "../components/ui/DesktopModalWrapper";
import { BottomSheet } from "@/components/shared/ui/BottomSheet";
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
import HexagonAvatar from "../components/customers/HexagonAvatar";
import { formatDistanceToNow } from "date-fns";
import { createPageUrl } from "@/utils";
import { useNavigate } from "react-router-dom";

export default function Customers() {
  const [showForm, setShowForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Sync with desktop search from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSearch = urlParams.get('search');
    if (urlSearch) {
      setSearchTerm(urlSearch);
    }
    
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const search = params.get('search') || '';
      setSearchTerm(search);
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [showDropdown, setShowDropdown] = useState(false);
  const [swipedCustomerId, setSwipedCustomerId] = useState(null);
  const [swipeDirection, setSwipeDirection] = useState(null);
  const [deleteCustomer, setDeleteCustomer] = useState(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const searchInputRef = useRef(null);
  const dropdownRef = useRef(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  // Get currently logged-in user (for permissions + desktop features)
const { data: user } = useQuery({
  queryKey: ['current-user'],
  queryFn: () => api.auth.me(),
  initialData: null,
});


  // Check for desktop viewport
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          searchInputRef.current && !searchInputRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

 const { data: customers = [], isLoading } = useQuery({
  queryKey: ['customers'],
  queryFn: () => api.get("/customers").then(data => Array.isArray(data) ? data : []),
});


  const { data: invoices } = useQuery({
  queryKey: ['invoices'],
  queryFn: () => api.get("/invoices"),
  initialData: [],
});

const createMutation = useMutation({
  mutationFn: (data) => api.post("/customers", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    setShowForm(false);
  },
});

  const updateMutation = useMutation({
  mutationFn: ({ id, data }) => api.put(`/customers/${id}`, data),
  onSuccess: (updatedCustomer) => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    setShowForm(false);
    setEditingCustomer(null);
    // Refresh viewing customer if it was the one being edited
    if (viewingCustomer && viewingCustomer.id === updatedCustomer?.id) {
      setViewingCustomer(updatedCustomer);
    }
  },
});

const deleteMutation = useMutation({
  mutationFn: (id) => api.delete(`/customers/${id}`),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['customers'] });
    setDeleteCustomer(null);
    setSwipedCustomerId(null);
  },
});

  const handleSubmit = async (data) => {
    if (editingCustomer) {
      try {
        const updated = await api.put(`/customers/${editingCustomer.id}`, data);
        queryClient.invalidateQueries({ queryKey: ['customers'] });
        setShowForm(false);
        setEditingCustomer(null);
        // Update viewing customer if it was the one edited
        if (viewingCustomer && viewingCustomer.id === editingCustomer.id) {
          setViewingCustomer(updated);
        }
      } catch (error) {
        console.error('Failed to update customer:', error);
        alert('Failed to update customer: ' + error.message);
      }
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setShowForm(true);
    setViewingCustomer(null);
    setSwipedCustomerId(null);
  };

  const handleDeleteConfirm = () => {
    if (deleteCustomer) {
      deleteMutation.mutate(deleteCustomer.id);
    }
  };

  const handleTouchStart = (e, customerId) => {
    const touch = e.touches[0];
    setSwipeStart({ x: touch.clientX, y: touch.clientY, customerId });
  };

  const [swipeStart, setSwipeStart] = useState(null);

  const handleTouchMove = (e, customerId) => {
    if (!swipeStart || swipeStart.customerId !== customerId) return;
    
    const touch = e.touches[0];
    const deltaX = touch.clientX - swipeStart.x;
    const deltaY = Math.abs(touch.clientY - swipeStart.y);
    
    // Only detect horizontal swipes
    if (deltaY < 30 && Math.abs(deltaX) > 50) {
      if (deltaX > 0) {
        // Swipe right - Edit
        setSwipedCustomerId(customerId);
        setSwipeDirection('right');
      } else {
        // Swipe left - Delete
        setSwipedCustomerId(customerId);
        setSwipeDirection('left');
      }
    }
  };

  const handleTouchEnd = () => {
    setSwipeStart(null);
  };

  // Smart search across multiple fields
  const filteredCustomers = customers.filter(c => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const searchFields = [
      c.payee,
      c.first_name,
      c.last_name,
      c.organization,
      c.email,
      c.work_phone,
      c.mobile_phone,
      c.city,
      c.state,
    ].filter(Boolean).join(' ').toLowerCase();
    return searchFields.includes(term);
  });

  // Handle creating invoice for customer
  const handleCreateInvoice = (customer) => {
    const url = createPageUrl('Invoices') + `?action=new&customerId=${customer.id}`;
    navigate(url);
  };

  const getTimeAgo = (date) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return '';
    }
  };

  const getPrimaryAddress = (customer) => {
    const mainAddress = [customer.street, customer.city, customer.state, customer.zip]
      .filter(Boolean)
      .join(', ');
    
    if (mainAddress) return mainAddress;
    
    if (customer.job_locations && customer.job_locations.length > 0) {
      return customer.job_locations[0].address;
    }
    
    return '';
  };

  const handleSelectCustomer = (customer) => {
    setSearchTerm(customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim());
    setShowDropdown(false);
    setViewingCustomer(customer);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    );
  }

  // Desktop layout
  if (isDesktop) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Desktop Toolbar */}
        <div className="sticky top-16 z-40 bg-white border-b border-gray-200 shadow-sm">
          <div className="px-4 py-2">
            <div className="flex items-center gap-3">
              {/* Search Input */}
              <div className="relative w-full max-w-[400px]">
                <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
                <Input
                  placeholder="Search name, phone, email, company, city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 h-[32px] text-[13px] bg-gray-50 border-gray-200 focus:bg-white"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="ml-auto text-[13px] text-gray-500">
                {filteredCustomers.length} customer{filteredCustomers.length !== 1 ? 's' : ''}
              </div>

              {/* New Button */}
              <Button
                onClick={() => {
                  setEditingCustomer(null);
                  setShowForm(true);
                }}
                size="sm"
                className="h-[32px] text-[13px] bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                New Customer
              </Button>
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="p-4">
          <CustomerDesktopTable
            customers={filteredCustomers}
            invoices={invoices}
            onView={(customer) => setViewingCustomer(customer)}
            onEdit={handleEdit}
            onCreateInvoice={handleCreateInvoice}
            onDelete={(customer) => setDeleteCustomer(customer)}
          />
        </div>

        {/* Customer Detail Dialog */}
        {viewingCustomer && (
          <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
            <CustomerDetailView 
              customer={viewingCustomer} 
              onEdit={() => handleEdit(viewingCustomer)}
              onUpdate={(updatedCustomer) => {
                queryClient.invalidateQueries({ queryKey: ['customers'] });
                if (updatedCustomer) {
                  setViewingCustomer(updatedCustomer);
                }
              }}
              onBack={() => setViewingCustomer(null)}
            />
          </div>
        )}

        {/* Customer Form */}
        {showForm && (
          <DesktopModalWrapper
            onClose={() => {
              setShowForm(false);
              setEditingCustomer(null);
            }}
          >
            <CustomerForm
              customer={editingCustomer}
              onSubmit={handleSubmit}
              onCancel={() => {
                setShowForm(false);
                setEditingCustomer(null);
              }}
            />
          </DesktopModalWrapper>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deleteCustomer} onOpenChange={(open) => { if (!open) setDeleteCustomer(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Client?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete <strong>{deleteCustomer?.payee}</strong>? 
                This will permanently delete the client and all associated data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteCustomer(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleDeleteConfirm}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // Mobile layout (existing)
  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Red Header */}
      <div className="bg-red-600 text-white px-4 py-4 shadow-md sticky top-0 z-40">
        <div className="flex items-center justify-between mb-3">
          <button className="p-2 hover:bg-red-700 rounded-lg transition-colors">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold">Clients</h1>
          <button 
            className="p-2 hover:bg-red-700 rounded-lg transition-colors"
            onClick={() => {
              setEditingCustomer(null);
              setShowForm(true);
            }}
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
        
        {/* Search with Dropdown - Always visible */}
        <div className="relative">
          <div className="relative">
            <Input
              ref={searchInputRef}
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              className="bg-white text-gray-900 pr-10"
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setShowDropdown(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          
          {/* Dropdown List */}
          {showDropdown && (
            <div 
              ref={dropdownRef}
              className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 max-h-64 overflow-y-auto z-50"
            >
              {filteredCustomers.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  No clients found
                </div>
              ) : (
                filteredCustomers.slice(0, 20).map((customer) => (
                  <button
                    key={customer.id}
                    onClick={() => handleSelectCustomer(customer)}
                    className="w-full text-left px-4 py-3 hover:bg-gray-100 border-b border-gray-100 last:border-b-0 flex items-center gap-3"
                  >
                    <HexagonAvatar 
                      name={customer.payee || `${customer.first_name} ${customer.last_name}`} 
                      size={36} 
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || 'Unnamed'}
                      </p>
                      {customer.organization && (
                        <p className="text-xs text-gray-500 truncate">{customer.organization}</p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Client List */}
      <div className="pb-20">
        {filteredCustomers.map((customer, index) => {
          const primaryAddress = getPrimaryAddress(customer);
          const isSwiped = swipedCustomerId === customer.id;
          
          return (
            <div key={customer.id} className="relative overflow-hidden">
              {/* Swipe Action Buttons (Background) */}
              {isSwiped && (
                <div className="absolute inset-0 flex items-center justify-between px-4 z-0">
                  {swipeDirection === 'right' && (
                    <div className="bg-blue-500 text-white px-6 py-4 rounded-lg flex items-center gap-2">
                      <Edit2 className="w-5 h-5" />
                      <span className="font-semibold">Edit</span>
                    </div>
                  )}
                  {swipeDirection === 'left' && (
                    <div className="ml-auto bg-red-500 text-white px-6 py-4 rounded-lg flex items-center gap-2">
                      <Trash2 className="w-5 h-5" />
                      <span className="font-semibold">Delete</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Main Customer Row */}
              <div
                onTouchStart={(e) => handleTouchStart(e, customer.id)}
                onTouchMove={(e) => handleTouchMove(e, customer.id)}
                onTouchEnd={handleTouchEnd}
                onClick={() => {
                  if (isSwiped) {
                    if (swipeDirection === 'right') {
                      handleEdit(customer);
                    } else if (swipeDirection === 'left') {
                      setDeleteCustomer(customer);
                    }
                  } else {
                    setViewingCustomer(customer);
                  }
                }}
                className={`relative z-10 bg-white flex items-center gap-4 px-4 py-4 hover:bg-gray-50 transition-all cursor-pointer ${
                  isSwiped ? (swipeDirection === 'right' ? 'translate-x-24' : '-translate-x-24') : ''
                }`}
              >
                <HexagonAvatar name={customer.payee || `${customer.first_name} ${customer.last_name}`} size={56} />
                
                <div className="flex-1 text-left min-w-0">
                  <p className="font-semibold text-gray-900 text-base truncate">
                    {customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || 'Unnamed Client'}
                  </p>
                  {customer.organization && (
                    <p className="text-sm text-gray-600 truncate mt-0.5">
                      {customer.organization}
                    </p>
                  )}
                  {primaryAddress && (
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-gray-400 flex-shrink-0" />
                      <p className="text-xs text-gray-500 truncate">
                        {primaryAddress}
                      </p>
                    </div>
                  )}
                </div>
                
                <div className="text-xs text-gray-400 whitespace-nowrap ml-2">
                  {getTimeAgo(customer.created_date)}
                </div>
              </div>
              
              {index < filteredCustomers.length - 1 && (
                <div className="border-b border-gray-200 mx-4" />
              )}
            </div>
          );
        })}
        
        {filteredCustomers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500">
            <p className="text-lg font-medium">No clients found</p>
            <p className="text-sm mt-1">Add your first client to get started</p>
          </div>
        )}
      </div>

      {/* Customer Detail Dialog */}
      {viewingCustomer && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <CustomerDetailView 
            customer={viewingCustomer} 
            onEdit={() => handleEdit(viewingCustomer)}
            onUpdate={(updatedCustomer) => {
              queryClient.invalidateQueries({ queryKey: ['customers'] });
              // Refresh the viewingCustomer with latest data
              if (updatedCustomer) {
                setViewingCustomer(updatedCustomer);
              }
            }}
            onBack={() => setViewingCustomer(null)}
          />
        </div>
      )}

      {/* Customer Form - Bottom Sheet for Mobile */}
      <BottomSheet
        open={showForm}
        onOpenChange={setShowForm}
        title={editingCustomer ? "Edit Client" : "New Client"}
        showFooter={false}
        maxHeight="90vh"
      >
        <CustomerForm
          customer={editingCustomer}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingCustomer(null);
          }}
        />
      </BottomSheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteCustomer} onOpenChange={(open) => { if (!open) setDeleteCustomer(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Client?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteCustomer?.payee}</strong>? 
              This will permanently delete the client and all associated data. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteCustomer(null);
              setSwipedCustomerId(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}