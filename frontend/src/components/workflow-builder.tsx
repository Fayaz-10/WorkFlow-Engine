'use client';

import { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  GripVertical, 
  Save, 
  Play,
  Settings,
  CheckCircle,
  Clock,
  Bell,
  Mail,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Zap
} from 'lucide-react';
import api from '@/lib/axios';

interface Step {
  id?: string;
  name: string;
  stepType: 'task' | 'approval' | 'notification';
  order: number;
  config: {
    description?: string;
    emailTo?: string;
    template?: string;
    delaySeconds?: number;
    approvalRequired?: boolean;
  };
}

interface WorkflowFormData {
  name: string;
  description: string;
  isActive: boolean;
  triggerType: 'manual' | 'webhook' | 'schedule' | 'event';
  steps: Step[];
}

interface WorkflowBuilderProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  workflow?: {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
    triggerType: string;
    steps: Step[];
  };
}

const stepTypeIcons = {
  task: Zap,
  approval: CheckCircle,
  notification: Bell,
};

const stepTypeLabels = {
  task: 'Task',
  approval: 'Approval',
  notification: 'Notification',
};

export function WorkflowBuilder({ isOpen, onClose, onSuccess, workflow }: WorkflowBuilderProps) {
  const [formData, setFormData] = useState<WorkflowFormData>({
    name: '',
    description: '',
    isActive: true,
    triggerType: 'manual',
    steps: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (workflow) {
      setFormData({
        name: workflow.name,
        description: workflow.description || '',
        isActive: workflow.isActive,
        triggerType: (workflow.triggerType as any) || 'manual',
        steps: workflow.steps.map((s: any) => ({
          id: s.id,
          name: s.name,
          stepType: s.stepType,
          order: s.order,
          config: typeof s.config === 'string' ? JSON.parse(s.config) : (s.config || s.metadata || {}),
        })),
      });
    } else {
      setFormData({
        name: '',
        description: '',
        isActive: true,
        triggerType: 'manual',
        steps: [],
      });
    }
  }, [workflow, isOpen]);

  const addStep = () => {
    const newStep: Step = {
      name: `Step ${formData.steps.length + 1}`,
      stepType: 'task',
      order: formData.steps.length,
      config: {},
    };
    setFormData({
      ...formData,
      steps: [...formData.steps, newStep],
    });
    setActiveStepIndex(formData.steps.length);
  };

  const removeStep = (index: number) => {
    const newSteps = formData.steps.filter((_, i) => i !== index);
    const reorderedSteps = newSteps.map((step, i) => ({ ...step, order: i }));
    setFormData({
      ...formData,
      steps: reorderedSteps,
    });
    if (activeStepIndex === index) {
      setActiveStepIndex(null);
    } else if (activeStepIndex !== null && activeStepIndex > index) {
      setActiveStepIndex(activeStepIndex - 1);
    }
  };

  const updateStep = (index: number, updates: Partial<Step>) => {
    const newSteps = [...formData.steps];
    newSteps[index] = { ...newSteps[index], ...updates };
    setFormData({
      ...formData,
      steps: newSteps,
    });
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === formData.steps.length - 1)
    ) {
      return;
    }

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const newSteps = [...formData.steps];
    [newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]];
    const reorderedSteps = newSteps.map((step, i) => ({ ...step, order: i }));
    setFormData({
      ...formData,
      steps: reorderedSteps,
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Workflow name is required';
    }

    if (formData.steps.length === 0) {
      newErrors.steps = 'At least one step is required';
    }

    formData.steps.forEach((step, index) => {
      if (!step.name.trim()) {
        newErrors[`step_${index}_name`] = `Step ${index + 1} name is required`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        isActive: formData.isActive,
        triggerType: formData.triggerType,
        steps: formData.steps.map((step, index) => ({
          name: step.name,
          stepType: step.stepType,
          order: index,
          config: step.config,
        })),
      };

      console.log('[WorkflowBuilder] Submitting workflow:', payload);

      if (workflow?.id) {
        // Update existing workflow
        await api.put(`/workflows/${workflow.id}`, payload);
        console.log('[WorkflowBuilder] Workflow updated successfully');
      } else {
        // Create new workflow
        await api.post('/workflows', payload);
        console.log('[WorkflowBuilder] Workflow created successfully');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('[WorkflowBuilder] Error:', err);
      const message = err.response?.data?.message || err.response?.data?.error || 'Failed to save workflow';
      setErrors({ submit: message });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {workflow ? 'Edit Workflow' : 'Create Workflow'}
              </h2>
              <p className="text-sm text-slate-500">
                Define your workflow with steps and actions
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {/* Basic Info */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Workflow Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., User Onboarding Flow"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                  rows={2}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Trigger Type
                  </label>
                  <select
                    value={formData.triggerType}
                    onChange={(e) => setFormData({ ...formData, triggerType: e.target.value as any })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  >
                    <option value="manual">Manual</option>
                    <option value="webhook">Webhook</option>
                    <option value="schedule">Schedule</option>
                    <option value="event">Event-based</option>
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                    />
                    <span className="text-sm text-slate-700">Active</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Steps Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900">Workflow Steps</h3>
                <button
                  onClick={addStep}
                  className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Step
                </button>
              </div>

              {errors.steps && (
                <p className="text-sm text-red-500 mb-4">{errors.steps}</p>
              )}

              {formData.steps.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                  <Zap className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 mb-2">No steps added yet</p>
                  <p className="text-sm text-slate-400">
                    Add steps to define your workflow execution order
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.steps.map((step, index) => {
                    const StepIcon = stepTypeIcons[step.stepType];
                    const isActive = activeStepIndex === index;

                    return (
                      <div
                        key={index}
                        className={`border rounded-xl transition-all ${
                          isActive
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {/* Step Header */}
                        <div
                          className="flex items-center gap-3 p-4 cursor-pointer"
                          onClick={() => setActiveStepIndex(isActive ? null : index)}
                        >
                          <div className="flex flex-col gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveStep(index, 'up');
                              }}
                              disabled={index === 0}
                              className="p-1 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-3 h-3 text-slate-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveStep(index, 'down');
                              }}
                              disabled={index === formData.steps.length - 1}
                              className="p-1 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-3 h-3 text-slate-400" />
                            </button>
                          </div>

                          <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-full">
                            <span className="text-sm font-semibold text-primary">{index + 1}</span>
                          </div>

                          <div className="flex-1">
                            <input
                              type="text"
                              value={step.name}
                              onChange={(e) => updateStep(index, { name: e.target.value })}
                              onClick={(e) => e.stopPropagation()}
                              placeholder="Step name"
                              className="w-full font-medium text-slate-900 bg-transparent border-none outline-none focus:ring-0"
                            />
                            {errors[`step_${index}_name`] && (
                              <p className="text-xs text-red-500">{errors[`step_${index}_name`]}</p>
                            )}
                          </div>

                          <select
                            value={step.stepType}
                            onChange={(e) => updateStep(index, { stepType: e.target.value as any })}
                            onClick={(e) => e.stopPropagation()}
                            className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                          >
                            <option value="task">Task</option>
                            <option value="approval">Approval</option>
                            <option value="notification">Notification</option>
                          </select>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeStep(index);
                            }}
                            className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Step Config */}
                        {isActive && (
                          <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50 rounded-b-xl">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                <label className="block text-xs font-medium text-slate-600 mb-1">
                                  Step Description
                                </label>
                                <input
                                  type="text"
                                  value={step.config.description || ''}
                                  onChange={(e) =>
                                    updateStep(index, {
                                      config: { ...step.config, description: e.target.value },
                                    })
                                  }
                                  placeholder="Describe what this step does..."
                                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                />
                              </div>

                              {step.stepType === 'notification' && (
                                <>
                                  <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">
                                      Email To
                                    </label>
                                    <input
                                      type="email"
                                      value={step.config.emailTo || ''}
                                      onChange={(e) =>
                                        updateStep(index, {
                                          config: { ...step.config, emailTo: e.target.value },
                                        })
                                      }
                                      placeholder="recipient@example.com"
                                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">
                                      Template
                                    </label>
                                    <input
                                      type="text"
                                      value={step.config.template || ''}
                                      onChange={(e) =>
                                        updateStep(index, {
                                          config: { ...step.config, template: e.target.value },
                                        })
                                      }
                                      placeholder="Email template name"
                                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                                    />
                                  </div>
                                </>
                              )}

                              {step.stepType === 'approval' && (
                                <div className="col-span-2">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={step.config.approvalRequired || false}
                                      onChange={(e) =>
                                        updateStep(index, {
                                          config: { ...step.config, approvalRequired: e.target.checked },
                                        })
                                      }
                                      className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/20"
                                    />
                                    <span className="text-sm text-slate-700">
                                      Require manual approval before proceeding
                                    </span>
                                  </label>
                                </div>
                              )}

                              {step.stepType === 'task' && (
                                <div className="col-span-2">
                                  <label className="block text-xs font-medium text-slate-600 mb-1">
                                    Task Configuration
                                  </label>
                                  <p className="text-xs text-slate-500">
                                    Task steps will execute custom logic. Configure task behavior in the advanced settings.
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {errors.submit && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{workflow ? 'Update Workflow' : 'Create Workflow'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkflowBuilder;