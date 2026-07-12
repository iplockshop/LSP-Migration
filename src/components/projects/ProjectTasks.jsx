import React, { useState } from 'react';
import { api } from "@/api/apiClient"
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Edit2, X, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { format, isPast, isToday } from "date-fns";

export default function ProjectTasks({ project }) {
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'pending',
    priority: 'medium',
    due_date: '',
    created_date: new Date().toISOString().split('T')[0],
    notes: ''
  });
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: (data) => api.put(`/projects/${project.id}`, data).then(res => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowForm(false);
      setEditingIndex(null);
      resetForm();
    },
  });

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      status: 'pending',
      priority: 'medium',
      due_date: '',
      created_date: new Date().toISOString().split('T')[0],
      notes: ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const existingTasks = project.tasks || [];
    
    let updatedTasks;
    if (editingIndex !== null) {
      updatedTasks = [...existingTasks];
      updatedTasks[editingIndex] = formData;
    } else {
      updatedTasks = [...existingTasks, formData];
    }

    updateMutation.mutate({ tasks: updatedTasks });
  };

  const handleToggleComplete = (index) => {
    const existingTasks = [...(project.tasks || [])];
    const task = existingTasks[index];
    
    existingTasks[index] = {
      ...task,
      status: task.status === 'completed' ? 'pending' : 'completed',
      completed_date: task.status === 'completed' ? null : new Date().toISOString().split('T')[0]
    };

    updateMutation.mutate({ tasks: existingTasks });
  };

  const handleEdit = (task, index) => {
    setFormData(task);
    setEditingIndex(index);
    setShowForm(true);
  };

  const handleDelete = (index) => {
    if (confirm('Are you sure you want to delete this task?')) {
      const updatedTasks = project.tasks.filter((_, i) => i !== index);
      updateMutation.mutate({ tasks: updatedTasks });
    }
  };

  const getPriorityColor = (priority) => {
    return priority === 'high' ? 'bg-red-100 text-red-700' :
           priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
           'bg-blue-100 text-blue-700';
  };

  const getStatusIcon = (status) => {
    return status === 'completed' ? <CheckCircle2 className="w-5 h-5 text-green-600" /> :
           status === 'in_progress' ? <Clock className="w-5 h-5 text-blue-600" /> :
           <AlertCircle className="w-5 h-5 text-gray-400" />;
  };

  const isOverdue = (task) => {
    return task.due_date && task.status !== 'completed' && isPast(new Date(task.due_date)) && !isToday(new Date(task.due_date));
  };

  const isDueToday = (task) => {
    return task.due_date && task.status !== 'completed' && isToday(new Date(task.due_date));
  };

  const pendingTasks = (project.tasks || []).filter(t => t.status !== 'completed');
  const completedTasks = (project.tasks || []).filter(t => t.status === 'completed');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-lg">Project Tasks</h3>
        <Button
          onClick={() => {
            resetForm();
            setEditingIndex(null);
            setShowForm(true);
          }}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {showForm && (
        <Card className="border-slate-200">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-slate-900">
                  {editingIndex !== null ? 'Edit Task' : 'New Task'}
                </h4>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowForm(false);
                    setEditingIndex(null);
                    resetForm();
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Task Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Order deadbolts, Request access code"
                  required
                />
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value })}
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

                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Task details..."
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional notes..."
                  rows={2}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setEditingIndex(null);
                    resetForm();
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                  {editingIndex !== null ? 'Update' : 'Add'} Task
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {(!project.tasks || project.tasks.length === 0) ? (
        <div className="text-center py-12 text-slate-500 border border-dashed border-slate-300 rounded-lg">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-400" />
          <p>No tasks added yet</p>
          <p className="text-sm mt-1">Click "Add Task" to create your first task</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingTasks.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-700 mb-3">Active Tasks ({pendingTasks.length})</h4>
              <div className="space-y-2">
                {pendingTasks.map((task, index) => {
                  const taskIndex = project.tasks.findIndex(t => t === task);
                  return (
                    <Card key={taskIndex} className={`border ${
                      isOverdue(task) ? 'border-red-300 bg-red-50' :
                      isDueToday(task) ? 'border-yellow-300 bg-yellow-50' :
                      'border-slate-200'
                    }`}>
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={task.status === 'completed'}
                            onCheckedChange={() => handleToggleComplete(taskIndex)}
                            className="mt-1"
                          />
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h5 className="font-semibold text-slate-900">{task.title}</h5>
                                {task.description && (
                                  <p className="text-sm text-slate-600 mt-1">{task.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={getPriorityColor(task.priority)}>
                                  {task.priority}
                                </Badge>
                                {getStatusIcon(task.status)}
                              </div>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-slate-500">
                              {task.due_date && (
                                <span className={
                                  isOverdue(task) ? 'text-red-600 font-semibold' :
                                  isDueToday(task) ? 'text-yellow-600 font-semibold' :
                                  ''
                                }>
                                  Due: {format(new Date(task.due_date), 'MMM d, yyyy')}
                                  {isOverdue(task) && ' (Overdue!)'}
                                  {isDueToday(task) && ' (Today!)'}
                                </span>
                              )}
                              {task.notes && (
                                <span>• {task.notes}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(task, taskIndex)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(taskIndex)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {completedTasks.length > 0 && (
            <div>
              <h4 className="font-semibold text-slate-700 mb-3">Completed Tasks ({completedTasks.length})</h4>
              <div className="space-y-2 opacity-60">
                {completedTasks.map((task, index) => {
                  const taskIndex = project.tasks.findIndex(t => t === task);
                  return (
                    <Card key={taskIndex} className="border-slate-200">
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={true}
                            onCheckedChange={() => handleToggleComplete(taskIndex)}
                            className="mt-1"
                          />
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h5 className="font-semibold text-slate-900 line-through">{task.title}</h5>
                                {task.completed_date && (
                                  <p className="text-sm text-green-600 mt-1">
                                    Completed: {format(new Date(task.completed_date), 'MMM d, yyyy')}
                                  </p>
                                )}
                              </div>
                              <CheckCircle2 className="w-5 h-5 text-green-600" />
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(taskIndex)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}