import { useState, useEffect, useMemo } from 'react';
import { api } from "@/api/apiClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Check, ChevronRight, Key, StickyNote } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Mail, Phone, MapPin, Edit2, ArrowLeft, MoreVertical, MessageSquare, FileText, ClipboardList, Bell, CheckSquare, Plus, Building2, Calendar } from "lucide-react";
import { format } from "date-fns";
import { safeJsonArray } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import JobLocationsTab from "./JobLocationsTab";
import KeyCodesTab from "./KeyCodesTab";
import HexagonAvatar from "./HexagonAvatar";
import ReminderModal from "./ReminderModal";
import TaskModal from "./TaskModal";

export default function CustomerDetailView({ customer, onEdit, onUpdate, onBack }) {
  const keyCodes = useMemo(() => safeJsonArray(customer?.key_codes), [customer?.key_codes]);
  const [activeTab, setActiveTab] = useState(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [showJobLocationModal, setShowJobLocationModal] = useState(false);
  const [newJobLocation, setNewJobLocation] = useState({ location_name: '', address: '' });
  const queryClient = useQueryClient();

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  const updateCustomerMutation = useMutation({
    mutationFn: (data) => api.put(`/customers/${customer.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      if (onUpdate) onUpdate();
    },
  });

  const handleAddNote = () => {
    if (!newNote.trim()) return;
    
    const existingNotes = customer.notes || '';
    const timestamp = format(new Date(), 'MMM d, yyyy h:mm a');
    const updatedNotes = existingNotes 
      ? `${existingNotes}\n\n--- ${timestamp} ---\n${newNote.trim()}`
      : `--- ${timestamp} ---\n${newNote.trim()}`;
    
    updateCustomerMutation.mutate({
  ...customer,
  notes: updatedNotes,
});

    setNewNote('');
    setShowNoteModal(false);
  };

  const handleAddJobLocation = () => {
    if (!newJobLocation.location_name.trim() || !newJobLocation.address.trim()) return;
    
    const existingLocations = customer.job_locations || [];
    const updatedLocations = [...existingLocations, {
      ...newJobLocation,
      date_added: new Date().toISOString().split('T')[0]
    }];
    
    updateCustomerMutation.mutate({
  ...customer,
  job_locations: updatedLocations,
});

    setNewJobLocation({ location_name: '', address: '' });
    setShowJobLocationModal(false);
  };

  const { data: invoices } = useQuery({
    queryKey: ['customer-invoices', customer.id],
    queryFn: () => api.get(`/invoices?customer_id=${customer.id}`),
    initialData: [],
  });
  const customerInvoices = useMemo(() => {
  return invoices.filter(inv => inv.customer_id === customer.id);
}, [invoices, customer.id]);

  const { data: quotes } = useQuery({
    queryKey: ['customer-quotes', customer.id],
    queryFn: () => api.get(`/quotes?customer_id=${customer.id}`),
    initialData: [],
  });

  const customerTasks = useMemo(() => {
    return safeJsonArray(customer?.tasks);
  }, [customer?.tasks]);

  const sortedTasks = useMemo(() => {
  if (!customerTasks || customerTasks.length === 0) return [];
  return [...customerTasks].sort((a, b) => {
    if (a.status === 'completed' && b.status !== 'completed') return 1;
    if (a.status !== 'completed' && b.status === 'completed') return -1;
    if (a.due_date && b.due_date) return new Date(a.due_date) - new Date(b.due_date);
    if (a.due_date && !b.due_date) return -1;
    if (!a.due_date && b.due_date) return 1;
    return new Date(b.created_date) - new Date(a.created_date);
  });
}, [customerTasks]);


  const saveCustomerTasksMutation = useMutation({
    mutationFn: (updatedTasks) => api.put(`/customers/${customer.id}`, { tasks: JSON.stringify(updatedTasks) }),
    onSuccess: (data, updatedTasks) => {
      setShowTaskModal(false);
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      if (onUpdate) onUpdate({ ...customer, tasks: JSON.stringify(updatedTasks) });
    },
    onError: (error) => {
      console.error('Failed to save tasks:', error);
      alert('Failed to save task: ' + (error?.message || 'Unknown error'));
    },
  });

  const handleCreateTask = (taskData) => {
    const newTask = {
      ...taskData,
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      customer_id: customer.id,
      customer_name: customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim(),
      created_date: new Date().toISOString().split('T')[0]
    };
    const updatedTasks = [...customerTasks, newTask];
    saveCustomerTasksMutation.mutate(updatedTasks);
  };

  const handleToggleTaskComplete = (task) => {
    const newStatus = task.status === 'completed' ? 'todo' : 'completed';
    const updatedTasks = customerTasks.map(t =>
      t.id === task.id
        ? { ...t, status: newStatus, completed_date: newStatus === 'completed' ? new Date().toISOString() : null }
        : t
    );
    saveCustomerTasksMutation.mutate(updatedTasks);
  };

  const handleDeleteTask = (taskId) => {
    if (confirm('Are you sure you want to delete this task?')) {
      const updatedTasks = customerTasks.filter(t => t.id !== taskId);
      saveCustomerTasksMutation.mutate(updatedTasks);
    }
  };

  const { data: reminders } = useQuery({
    queryKey: ['customer-reminders', customer.id],
    queryFn: () => api.get(`/reminders?customer_id=${customer.id}`),
    initialData: [],
  });

  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'locations', label: 'Locations' },
    { id: 'keycodes', label: 'Key Codes' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'estimates', label: 'Estimates' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'notes', label: 'Notes' },
  ];

  const handleSendSMS = () => {
    const phoneNumber = customer.mobile_phone || customer.work_phone;
    if (phoneNumber) {
      const cleanNumber = phoneNumber.replace(/\D/g, '');
      window.location.href = `sms:${cleanNumber}`;
    } else {
      alert('No mobile number available for this client');
    }
  };

  const customerName = customer.payee || `${customer.first_name || ''} ${customer.last_name || ''}`.trim() || 'Unnamed Client';
  const primaryPhone = customer.work_phone || customer.mobile_phone;
  const primaryLocation = customer.job_locations?.[0];
  const upcomingTasks = sortedTasks.filter(t => t.status !== 'completed').slice(0, 3);

  function ClientOverview() {
    return (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {/* Contact Info Card */}
              <PreviewCard 
                title="Contact Information" 
                icon={<Phone className="w-4 h-4" />}
                onViewMore={() => setActiveTab('profile')}
              >
                <div className="space-y-2 text-sm">
                  {(customer.first_name || customer.last_name) && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Name</span>
                      <span className="font-medium">{[customer.first_name, customer.last_name].filter(Boolean).join(' ')}</span>
                    </div>
                  )}
                  {primaryPhone && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Phone</span>
                      <a href={`tel:${primaryPhone}`} className="font-medium text-blue-600 hover:underline">{primaryPhone}</a>
                    </div>
                  )}
                  {customer.email && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Email</span>
                      <a href={`mailto:${customer.email}`} className="font-medium text-blue-600 hover:underline truncate max-w-[180px]">{customer.email}</a>
                    </div>
                  )}
                  {customer.id_number && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Tax ID</span>
                      <span className="font-medium">{customer.id_number}</span>
                    </div>
                  )}
                </div>
              </PreviewCard>

              {/* Primary Job Location */}
              <PreviewCard 
                title="Primary Location" 
                icon={<MapPin className="w-4 h-4" />}
                onViewMore={() => setActiveTab('locations')}
                count={customer.job_locations?.length || 0}
              >
                {primaryLocation ? (
                  <div className="text-sm">
                    <p className="font-medium text-gray-900">{primaryLocation.location_name}</p>
                    <p className="text-gray-600 mt-1">{primaryLocation.address}</p>
                    {primaryLocation.contact_person && (
                      <p className="text-gray-500 mt-1 text-xs">Contact: {primaryLocation.contact_person}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">No locations added</p>
                )}
              </PreviewCard>

              {/* Key Codes Preview */}
              <PreviewCard 
                title="Key Codes" 
                icon={<Key className="w-4 h-4" />}
                onViewMore={() => setActiveTab('keycodes')}
                count={keyCodes.length}
              >
                {keyCodes.length > 0 ? (
                    <div className="space-y-2">
                      {keyCodes.slice(0, 2).map((code, idx) => (
                            <div key={idx} className="text-sm flex justify-between items-center">
                        <span className="text-gray-600 truncate max-w-[150px]">{code.details}</span>
                        <code className="bg-gray-100 px-2 py-0.5 rounded text-xs font-mono">{code.code_value}</code>
                      </div>
                    ))}
                    {keyCodes.length > 2 && (
                      <p className="text-xs text-gray-400">+{keyCodes.length - 2} more</p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">No key codes saved</p>
                )}
              </PreviewCard>

              {/* Recent Invoices */}
              <PreviewCard 
                title="Recent Invoices" 
                icon={<FileText className="w-4 h-4" />}
                onViewMore={() => setActiveTab('invoices')}
                count={customerInvoices.length}
              >
                {customerInvoices.length > 0 ? (
                  <div className="space-y-2">
                    {customerInvoices.slice(0, 4).map((inv) => (
                      <Link 
                        key={inv.id} 
                        to={`${createPageUrl("Invoices")}?id=${inv.id}`}
                        className="flex justify-between items-center text-sm hover:bg-gray-50 -mx-2 px-2 py-1 rounded transition-colors"
                      >
                        <div>
                          <span className="font-medium text-gray-900">#{inv.invoice_number}</span>
                          <span className="text-gray-400 ml-2 text-xs">{format(new Date(inv.date), 'M/d/yy')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">${inv.total?.toFixed(0)}</span>
                          <Badge className={`text-[10px] px-1.5 py-0 ${
                            inv.status === 'paid' ? 'bg-green-100 text-green-700' :
                            inv.status === 'overdue' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>{inv.status}</Badge>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">No invoices yet</p>
                )}
              </PreviewCard>

              {/* Recent Estimates */}
              <PreviewCard 
                title="Recent Estimates" 
                icon={<ClipboardList className="w-4 h-4" />}
                onViewMore={() => setActiveTab('estimates')}
                count={quotes.length}
              >
                {quotes.length > 0 ? (
                  <div className="space-y-2">
                    {quotes.slice(0, 4).map((q) => (
                      <Link 
                        key={q.id} 
                        to={`${createPageUrl("Estimates")}?id=${q.id}`}
                        className="flex justify-between items-center text-sm hover:bg-gray-50 -mx-2 px-2 py-1 rounded transition-colors"
                      >
                        <div>
                          <span className="font-medium text-gray-900">#{q.quote_number}</span>
                          <span className="text-gray-400 ml-2 text-xs">{format(new Date(q.date), 'M/d/yy')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">${q.total?.toFixed(0)}</span>
                          <Badge className={`text-[10px] px-1.5 py-0 ${
                            q.status === 'accepted' ? 'bg-green-100 text-green-700' :
                            q.status === 'declined' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>{q.status}</Badge>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">No estimates yet</p>
                )}
              </PreviewCard>

              {/* Upcoming Tasks */}
              <PreviewCard 
                title="Upcoming Tasks" 
                icon={<CheckSquare className="w-4 h-4" />}
                onViewMore={() => setActiveTab('tasks')}
                count={sortedTasks.filter(t => t.status !== 'completed').length}
              >
                {upcomingTasks.length > 0 ? (
                  <div className="space-y-2">
                    {upcomingTasks.map((task) => (
                      <div key={task.id} className="flex items-start gap-2 text-sm">
                        <button
                          onClick={() => handleToggleTaskComplete(task)}
                          className="mt-0.5 w-4 h-4 rounded border border-gray-300 hover:border-green-500 flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{task.title}</p>
                          {task.due_date && (
                            <p className={`text-xs ${new Date(task.due_date) < new Date() ? 'text-red-600' : 'text-gray-400'}`}>
                              Due {format(new Date(task.due_date), 'MMM d')}
                            </p>
                          )}
                        </div>
                        <Badge className={`text-[10px] px-1.5 py-0 ${
                          task.priority === 'high' ? 'bg-red-100 text-red-700' :
                          task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>{task.priority}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">No pending tasks</p>
                )}
              </PreviewCard>

              {/* Notes Preview */}
              <PreviewCard 
                title="Notes" 
                icon={<StickyNote className="w-4 h-4" />}
                onViewMore={() => setActiveTab('notes')}
                className="lg:col-span-2 xl:col-span-1"
              >
                {customer.notes ? (
                  <p className="text-sm text-gray-600 line-clamp-4 whitespace-pre-wrap">{customer.notes}</p>
                ) : (
                  <p className="text-gray-400 text-sm italic">No notes added</p>
                )}
              </PreviewCard>
            </div>
    );
  }

  // Desktop Layout
  if (isDesktop) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Compact Header */}
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <HexagonAvatar name={customerName} size={48} />
                <div>
                  <h1 className="text-xl font-bold">{customerName}</h1>
                  <div className="flex items-center gap-4 text-sm text-red-100">
                    {primaryPhone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {primaryPhone}
                      </span>
                    )}
                    {customer.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {customer.email}
                      </span>
                    )}
                    {customer.organization && (
                      <span className="flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" /> {customer.organization}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Button 
                  onClick={handleSendSMS}
                  size="sm"
                  className="bg-white text-red-600 hover:bg-red-50"
                >
                  <MessageSquare className="w-4 h-4 mr-1" /> SMS
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="ghost" className="text-white hover:bg-white/10">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem asChild>
                      <Link to={`${createPageUrl("Invoices")}?action=new&customerId=${customer.id}`} className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600" /> New Invoice
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={`${createPageUrl("Estimates")}?action=new&customerId=${customer.id}`} className="flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-green-600" /> New Estimate
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowJobLocationModal(true)}>
                      <MapPin className="w-4 h-4 text-blue-600 mr-2" /> Add Location
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowTaskModal(true)}>
                      <CheckSquare className="w-4 h-4 text-orange-600 mr-2" /> Add Task
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onEdit}>
                      <Edit2 className="w-4 h-4 text-gray-600 mr-2" /> Edit Customer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Grid or Tab Content */}
        <div className="p-6">
          {activeTab === null ? (
            /* Preview Dashboard */
            <ClientOverview />
          ) : (
            /* Full Tab Content */
            <div>
              <button
                onClick={() => setActiveTab(null)}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Overview
              </button>
              {renderTabContent()}
            </div>
          )}

          {/* Tab Navigation */}
          {activeTab === null && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-colors"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {renderModals()}
      </div>
    );
  }

  // Mobile Layout (original)
  function renderTabContent() {
    switch(activeTab) {
      case 'profile':
        return (
          <div className="space-y-4">
            <Card className="border-0 shadow-sm">
              <CardHeader className="border-b border-gray-100 pb-3">
                <CardTitle className="text-lg font-bold text-gray-900">Contact Details</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {(customer.first_name || customer.last_name) && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Name</p>
                    <p className="text-base text-gray-700">
                      {[customer.first_name, customer.last_name].filter(Boolean).join(' ')}
                    </p>
                  </div>
                )}
                {customer.work_phone && (
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-1">Mobile</p>
                      <p className="text-base text-gray-700">{customer.work_phone}</p>
                    </div>
                    <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                      <Phone className="w-5 h-5" />
                    </button>
                  </div>
                )}
                {customer.email && (
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-1">Email</p>
                      <p className="text-base text-gray-700">{customer.email}</p>
                    </div>
                    <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                      <Mail className="w-5 h-5" />
                    </button>
                  </div>
                )}
                {customer.id_number && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Tax Exemption Number</p>
                    <p className="text-base text-gray-700">{customer.id_number}</p>
                  </div>
                )}
                {customer.organization && (
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">Company Information</p>
                    <p className="text-base text-gray-700">{customer.organization}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {(customer.street || customer.city || customer.state || customer.zip) && (
              <Card className="border-0 shadow-sm">
                <CardHeader className="border-b border-gray-100 pb-3">
                  <CardTitle className="text-lg font-bold text-gray-900">Billing Address</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {customer.street && <p className="text-base text-gray-700">{customer.street}</p>}
                      {customer.city && <p className="text-base text-gray-700">{customer.city}</p>}
                      {(customer.state || customer.zip) && (
                        <p className="text-base text-gray-700">
                          {[customer.state, customer.zip].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                    <button className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                      <MapPin className="w-5 h-5" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button 
              onClick={onEdit}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-6 text-base font-semibold"
            >
              <Edit2 className="w-5 h-5 mr-2" />
              Edit Client Information
            </Button>
          </div>
        );
      case 'locations':
        return <JobLocationsTab customer={customer} onUpdate={onUpdate} />;
      case 'keycodes':
        return <KeyCodesTab customer={customer} onUpdate={onUpdate} invoices={invoices} />;
      case 'invoices':
        return (
          <div className="space-y-3">
            {invoices.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="py-12 text-center">
                  <p className="text-gray-500 mb-4">No invoices found for this client</p>
                  <Link to={`${createPageUrl("Invoices")}?action=new&customerId=${customer.id}`}>
                    <Button className="bg-red-600 hover:bg-red-700">
                      <FileText className="w-4 h-4 mr-2" />
                      Create First Invoice
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : 
            (
               customerInvoices.map((invoice) => (
                <Link key={invoice.id} to={`${createPageUrl("Invoices")}?id=${invoice.id}`}>
                  <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-semibold text-gray-900">Invoice #{invoice.invoice_number}</p>
                          <p className="text-sm text-gray-500">{format(new Date(invoice.date), 'MMM d, yyyy')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-gray-900">${invoice.total?.toFixed(2)}</p>
                          <Badge className={
                            invoice.status === 'paid' ? 'bg-green-100 text-green-700' :
                            invoice.status === 'overdue' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }>{invoice.status}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            )}
          </div>
        );
      case 'estimates':
        return (
          <div className="space-y-3">
            {quotes.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="py-12 text-center">
                  <p className="text-gray-500 mb-4">No estimates found for this client</p>
                  <Link to={`${createPageUrl("Estimates")}?action=new&customerId=${customer.id}`}>
                    <Button className="bg-red-600 hover:bg-red-700">
                      <ClipboardList className="w-4 h-4 mr-2" />
                      Create First Estimate
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              quotes.map((quote) => (
                <Link key={quote.id} to={`${createPageUrl("Estimates")}?id=${quote.id}`}>
                  <Card className="border-0 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-semibold text-gray-900">Estimate #{quote.quote_number}</p>
                          <p className="text-sm text-gray-500">{format(new Date(quote.date), 'MMM d, yyyy')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-gray-900">${quote.total?.toFixed(2)}</p>
                          <Badge className={
                            quote.status === 'accepted' ? 'bg-green-100 text-green-700' :
                            quote.status === 'declined' ? 'bg-red-100 text-red-700' :
                            'bg-blue-100 text-blue-700'
                          }>{quote.status}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            )}
          </div>
        );
      case 'tasks':
        return (
          <div className="space-y-3">
            <Button 
              className="w-full bg-orange-600 hover:bg-orange-700"
              onClick={() => setShowTaskModal(true)}
            >
              <CheckSquare className="w-4 h-4 mr-2" />
              Add New Task
            </Button>
            
            {sortedTasks.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="py-12 text-center">
                  <p className="text-gray-500">No tasks for this client yet</p>
                </CardContent>
              </Card>
            ) : (
              sortedTasks.map((task) => (
                <Card key={task.id} className={`border-0 shadow-sm ${task.status === 'completed' ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => handleToggleTaskComplete(task)}
                        className={`mt-1 w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                          task.status === 'completed' 
                            ? 'bg-green-500 border-green-500 text-white' 
                            : 'border-gray-300 hover:border-green-500'
                        }`}
                      >
                        {task.status === 'completed' && <Check className="w-3 h-3" />}
                      </button>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={`font-semibold text-gray-900 ${task.status === 'completed' ? 'line-through' : ''}`}>
                            {task.title}
                          </p>
                          <Badge className={
                            task.priority === 'high' ? 'bg-red-100 text-red-700' :
                            task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }>{task.priority}</Badge>
                        </div>
                        
                        {task.description && (
                          <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                        )}
                        
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-500">
                          {task.due_date && (
                            <span className={`${new Date(task.due_date) < new Date() && task.status !== 'completed' ? 'text-red-600 font-medium' : ''}`}>
                              Due: {format(new Date(task.due_date), 'MMM d, yyyy')}
                            </span>
                          )}
                          {task.created_date && (
                            <span>Created: {format(new Date(task.created_date), 'MMM d, yyyy')}</span>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 mt-2">
                          <Badge className={
                            task.status === 'completed' ? 'bg-green-100 text-green-700' :
                            task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }>{task.status?.replace('_', ' ') || 'todo'}</Badge>
                          
                          {task.task_type && task.task_type !== 'general' && (
                            <Badge variant="outline" className="text-xs">
                              {task.task_type === 'order' ? '📦' : task.task_type === 'reminder' ? '⏰' : '📞'} {task.task_type}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        );
      case 'notes':
        return (
          <div className="space-y-4">
            <Button 
              onClick={() => setShowNoteModal(true)}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Note
            </Button>
            
            <Card className="border-0 shadow-sm">
              <CardContent className="p-4">
                {customer.notes ? (
                  <p className="text-gray-700 whitespace-pre-wrap">{customer.notes}</p>
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-gray-500">No notes for this client yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        );
      default:
        return null;
    }
  }

  function renderModals() {
    return (
      <>
        <ReminderModal
          open={showReminderModal}
          onOpenChange={setShowReminderModal}
          customer={customer}
        />

        <TaskModal
          open={showTaskModal}
          onOpenChange={setShowTaskModal}
          customer={customer}
          onSubmit={handleCreateTask}
          isSubmitting={saveCustomerTasksMutation.isPending}
        />

        <Dialog open={showNoteModal} onOpenChange={setShowNoteModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Note</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Note</Label>
                <Textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Enter your note here..."
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNoteModal(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddNote}
                className="bg-red-600 hover:bg-red-700"
                disabled={!newNote.trim()}
              >
                Save Note
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showJobLocationModal} onOpenChange={setShowJobLocationModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Job Location</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Location Name *</Label>
                <Input
                  value={newJobLocation.location_name}
                  onChange={(e) => setNewJobLocation({ ...newJobLocation, location_name: e.target.value })}
                  placeholder="e.g., Main Office, Building A"
                />
              </div>
              <div className="space-y-2">
                <Label>Full Address *</Label>
                <Textarea
                  value={newJobLocation.address}
                  onChange={(e) => setNewJobLocation({ ...newJobLocation, address: e.target.value })}
                  placeholder="Enter full address"
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowJobLocationModal(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleAddJobLocation}
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!newJobLocation.location_name.trim() || !newJobLocation.address.trim()}
              >
                Save Location
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 overflow-y-auto">
      {/* Mobile Red Header */}
      <div className="bg-red-600 text-white px-4 py-6 lg:hidden">
        <div className="flex items-center justify-between mb-4">
          <button onClick={onBack} className="p-2 hover:bg-red-700 rounded-lg transition-colors">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button className="p-2 hover:bg-red-700 rounded-lg transition-colors">
            <MoreVertical className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-col items-center">
          <HexagonAvatar name={customerName} size={80} />
          <h1 className="text-2xl font-bold mt-3">{customerName}</h1>
          {customer.organization && (
            <p className="text-red-100 text-sm mt-1">{customer.organization}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 mt-6">
          <button 
            onClick={handleSendSMS}
            className="bg-white text-red-600 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-red-50 transition-colors"
          >
            <MessageSquare className="w-5 h-5" />
            Send SMS
          </button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="bg-red-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-red-800 transition-colors">
                <MoreVertical className="w-5 h-5" />
                More Actions
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem asChild>
                <Link to={`${createPageUrl("Invoices")}?action=new&customerId=${customer.id}`} className="flex items-center gap-3 cursor-pointer">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span className="font-medium">Generate New Invoice</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={`${createPageUrl("Estimates")}?action=new&customerId=${customer.id}`} className="flex items-center gap-3 cursor-pointer">
                  <ClipboardList className="w-4 h-4 text-green-600" />
                  <span className="font-medium">Generate New Estimate</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowJobLocationModal(true)}>
                <MapPin className="w-4 h-4 text-blue-600 mr-3" />
                <span className="font-medium">Add Job Location</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowTaskModal(true)}>
                <CheckSquare className="w-4 h-4 text-orange-600 mr-3" />
                <span className="font-medium">Set Up a New Task</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowReminderModal(true)}>
                <Bell className="w-4 h-4 text-purple-600 mr-3" />
                <span className="font-medium">Set Up a Reminder</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Mobile Tabs */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10 lg:hidden">
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex min-w-max px-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-shrink-0 px-6 py-4 text-sm font-semibold whitespace-nowrap transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-red-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label.toUpperCase()}
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Tab Content */}
      <div className="p-4 overflow-y-auto lg:hidden" style={{ maxHeight: 'calc(100vh - 250px)' }}>
        {activeTab !== null && (
          <button
            onClick={() => setActiveTab(null)}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Overview
          </button>
        )}
        {activeTab === null ? <ClientOverview /> : renderTabContent()}
      </div>

      {renderModals()}

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
}

// Preview Card Component
function PreviewCard({ title, icon, children, onViewMore, count, className = '' }) {
  return (
    <Card className={`border border-gray-200 shadow-sm hover:shadow-md transition-shadow ${className}`}>
      <CardHeader className="py-3 px-4 border-b border-gray-100 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">{icon}</span>
          <CardTitle className="text-sm font-semibold text-gray-700">{title}</CardTitle>
          {count !== undefined && count > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-gray-100 text-gray-600">
              {count}
            </Badge>
          )}
        </div>
        <button 
          onClick={onViewMore}
          className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
        >
          View <ChevronRight className="w-3 h-3" />
        </button>
      </CardHeader>
      <CardContent className="p-4">
        {children}
      </CardContent>
    </Card>
  );
}