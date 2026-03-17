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
  Zap,
  FileText,
  List
} from 'lucide-react';
import api from '@/lib/axios';

interface InputField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'enum' | 'date';
  required: boolean;
  placeholder: string;
  helpText: string;
  allowedValues: string[];
}

interface Rule {
  id?: string;
  condition: string;
  nextStepId: string | null;
  priority: number;
}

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
  rules?: Rule[];
}

interface WorkflowFormData {
  name: string;
  description: string;
  isActive: boolean;
  triggerType: 'manual' | 'webhook' | 'schedule' | 'event';
  inputSchema: InputField[];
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
    inputSchema?: InputField[];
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
    inputSchema: [],
    steps: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [activeInputIndex, setActiveInputIndex] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (workflow) {
      setFormData({
        name: workflow.name,
        description: workflow.description || '',
        isActive: workflow.isActive,
        triggerType: (workflow.triggerType as any) || 'manual',
        inputSchema: workflow.inputSchema || [],
        steps: workflow.steps.map((s: any) => ({
          id: s.id,
          name: s.name,
          stepType: s.stepType,
          order: s.order,
          config: typeof s.config === 'string' ? JSON.parse(s.config) : (s.config || s.metadata || {}),
          rules: s.rules || [],
        })),
      });
    } else {
      setFormData({
        name: '',
        description: '',
        isActive: true,
        triggerType: 'manual',
        inputSchema: [],
        steps: [],
      });
    }
  }, [workflow, isOpen]);

  const addInputField = () => {
    const newField: InputField = {
      name: `field${formData.inputSchema.length + 1}`,
      label: `Field ${formData.inputSchema.length + 1}`,
      type: 'string',
      required: false,
      placeholder: '',
      helpText: '',
      allowedValues: [],
    };
    setFormData({
      ...formData,
      inputSchema: [...formData.inputSchema, newField],
    });
    setActiveInputIndex(formData.inputSchema.length);
  };

  const removeInputField = (index: number) => {
    const newFields = formData.inputSchema.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      inputSchema: newFields,
    });
    if (activeInputIndex === index) {
      setActiveInputIndex(null);
    } else if (activeInputIndex !== null && activeInputIndex > index) {
      setActiveInputIndex(activeInputIndex - 1);
    }
  };

  const updateInputField = (index: number, updates: Partial<InputField>) => {
    const newFields = [...formData.inputSchema];
    newFields[index] = { ...newFields[index], ...updates };
    setFormData({
      ...formData,
      inputSchema: newFields,
    });
  };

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

  const addRule = (stepIndex: number) => {
    const step = formData.steps[stepIndex];
    const newRule: Rule = {
      condition: '',
      nextStepId: null,
      priority: step.rules?.length || 0,
    };
    const updatedSteps = [...formData.steps];
    updatedSteps[stepIndex] = {
      ...step,
      rules: [...(step.rules || []), newRule],
    };
    setFormData({
      ...formData,
      steps: updatedSteps,
    });
  };

  const removeRule = (stepIndex: number, ruleIndex: number) => {
    const step = formData.steps[stepIndex];
    const updatedRules = (step.rules || []).filter((_, i) => i !== ruleIndex);
    const updatedSteps = [...formData.steps];
    updatedSteps[stepIndex] = {
      ...step,
      rules: updatedRules,
    };
    setFormData({
      ...formData,
      steps: updatedSteps,
    });
  };

  const updateRule = (stepIndex: number, ruleIndex: number, updates: Partial<Rule>) => {
    const step = formData.steps[stepIndex];
    const updatedRules = [...(step.rules || [])];
    updatedRules[ruleIndex] = { ...updatedRules[ruleIndex], ...updates };
    const updatedSteps = [...formData.steps];
    updatedSteps[stepIndex] = {
      ...step,
      rules: updatedRules,
    };
    setFormData({
      ...formData,
      steps: updatedSteps,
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
        inputSchema: formData.inputSchema.map(field => ({
          name: field.name,
          type: field.type,
          required: field.required,
          allowed_values: field.type === 'enum' ? field.allowedValues : undefined,
          default_value: field.placeholder ? field.placeholder : undefined,
          description: field.helpText,
        })),
        steps: formData.steps.map((step, index) => ({
          name: step.name,
          stepType: step.stepType,
          order: index,
          config: step.config,
          rules: step.rules ? step.rules.map(rule => ({
            condition: rule.condition,
            nextStepId: rule.nextStepId,
            priority: rule.priority || 0,
          })) : undefined,
        })),
      };

      console.log('[WorkflowBuilder] Submitting workflow:', payload);

      if (workflow?.id) {
        await api.put(`/workflows/${workflow.id}`, payload);
        console.log('[WorkflowBuilder] Workflow updated successfully');
      } else {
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
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />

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
              className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {/* Basic Info */}
            <div className="space-y-5 mb-8">
              <div>
                <label className="input-label">
                  Workflow Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., User Onboarding Flow"
                  className="input-modern"
                />
                {errors.name && <p className="text-sm text-red-500 mt-1.5">{errors.name}</p>}
              </div>

              <div>
                <label className="input-label">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this workflow does..."
                  rows={2}
                  className="input-modern resize-none"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="input-label">
                    Trigger Type
                  </label>
                  <select
                    value={formData.triggerType}
                    onChange={(e) => setFormData({ ...formData, triggerType: e.target.value as any })}
                    className="input-modern"
                  >
                    <option value="manual">Manual</option>
                    <option value="webhook">Webhook</option>
                    <option value="schedule">Schedule</option>
                    <option value="event">Event-based</option>
                  </select>
                </div>

                <div className="flex items-end pb-1">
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

            {/* Input Schema Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-slate-500" />
                  Input Fields
                </h3>
                <button
                  onClick={addInputField}
                  className="btn-primary py-2 px-3 text-sm"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Field
                </button>
              </div>

              {formData.inputSchema.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2 font-medium">No input fields defined</p>
                  <p className="text-sm text-slate-400">
                    Add input fields to allow users to provide data when executing this workflow
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.inputSchema.map((field, index) => {
                    const isActive = activeInputIndex === index;
                    return (
                      <div
                        key={index}
                        className={`border rounded-xl transition-all ${
                          isActive
                            ? 'border-primary ring-2 ring-primary/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className="flex items-center gap-3 p-4 cursor-pointer"
                          onClick={() => setActiveInputIndex(isActive ? null : index)}
                        >
                          <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-xl">
                            <span className="text-sm font-bold text-primary">{index + 1}</span>
                          </div>

                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{field.label || field.name}</span>
                              <span className="text-xs px-2 py-0.5 bg-slate-100 rounded text-slate-600">{field.type}</span>
                              {field.required && (
                                <span className="text-xs px-1.5 py-0.5 bg-red-100 rounded text-red-600 font-medium">Required</span>
                              )}
                            </div>
                            {field.helpText && (
                              <p className="text-xs text-slate-500 mt-0.5">{field.helpText}</p>
                            )}
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeInputField(index);
                            }}
                            className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {isActive && (
                          <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Field Name (variable)</label>
                                <input
                                  type="text"
                                  value={field.name}
                                  onChange={(e) => updateInputField(index, { name: e.target.value })}
                                  placeholder="e.g., amount"
                                  className="input-modern"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Display Label</label>
                                <input
                                  type="text"
                                  value={field.label}
                                  onChange={(e) => updateInputField(index, { label: e.target.value })}
                                  placeholder="e.g., Amount"
                                  className="input-modern"
                                />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Type</label>
                                <select
                                  value={field.type}
                                  onChange={(e) => updateInputField(index, { type: e.target.value as any, allowedValues: e.target.value === 'enum' ? [] : field.allowedValues })}
                                  className="input-modern"
                                >
                                  <option value="string">Text</option>
                                  <option value="number">Number</option>
                                  <option value="boolean">Yes/No</option>
                                  <option value="enum">Select (enum)</option>
                                  <option value="date">Date</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Required</label>
                                <label className="flex items-center gap-2 cursor-pointer mt-2">
                                  <input
                                    type="checkbox"
                                    checked={field.required}
                                    onChange={(e) => updateInputField(index, { required: e.target.checked })}
                                    className="w-4 h-4 rounded border-slate-300 text-primary"
                                  />
                                  <span className="text-sm text-slate-700">Required field</span>
                                </label>
                              </div>
                              <div className="col-span-2">
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Help Text</label>
                                <input
                                  type="text"
                                  value={field.helpText}
                                  onChange={(e) => updateInputField(index, { helpText: e.target.value })}
                                  placeholder="Help text shown to user"
                                  className="input-modern"
                                />
                              </div>
                              <div className="col-span-2">
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">Placeholder</label>
                                <input
                                  type="text"
                                  value={field.placeholder}
                                  onChange={(e) => updateInputField(index, { placeholder: e.target.value })}
                                  placeholder="Example value"
                                  className="input-modern"
                                />
                              </div>
                              {field.type === 'enum' && (
                                <div className="col-span-2">
                                  <label className="text-xs font-medium text-slate-600 mb-1.5 block">Allowed Values (comma-separated)</label>
                                  <input
                                    type="text"
                                    value={field.allowedValues.join(', ')}
                                    onChange={(e) => updateInputField(index, { allowedValues: e.target.value.split(',').map(v => v.trim()).filter(Boolean) })}
                                    placeholder="e.g., High, Medium, Low"
                                    className="input-modern"
                                  />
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

            {/* Steps Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <List className="w-5 h-5 text-slate-500" />
                  Workflow Steps
                </h3>
                <button
                  onClick={addStep}
                  className="btn-primary py-2 px-3 text-sm"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Step
                </button>
              </div>

              {errors.steps && (
                <p className="text-sm text-red-500 mb-4">{errors.steps}</p>
              )}

              {formData.steps.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                  <Zap className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2 font-medium">No steps added yet</p>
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
                          className="flex items-center gap-3 p-4"
                          onClick={() => setActiveStepIndex(isActive ? null : index)}
                        >
                          <div className="flex flex-col gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveStep(index, 'up');
                              }}
                              disabled={index === 0}
                              className="p-1.5 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="w-4 h-4 text-slate-400" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                moveStep(index, 'down');
                              }}
                              disabled={index === formData.steps.length - 1}
                              className="p-1.5 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>

                          <div className="flex items-center justify-center w-9 h-9 bg-primary/10 rounded-xl">
                            <StepIcon className="w-5 h-5 text-primary" />
                          </div>

                          <div className="flex-1">
                            <input
                              type="text"
                              value={step.name}
                              onChange={(e) => updateStep(index, { name: e.target.value })}
                              onClick={(e) => e.stopPropagation()}
                              placeholder="Step name"
                              className="w-full font-semibold text-slate-900 bg-transparent border-none outline-none focus:ring-0"
                            />
                            {errors[`step_${index}_name`] && (
                              <p className="text-xs text-red-500">{errors[`step_${index}_name`]}</p>
                            )}
                          </div>

                          <select
                            value={step.stepType}
                            onChange={(e) => updateStep(index, { stepType: e.target.value as any })}
                            onClick={(e) => e.stopPropagation()}
                            className="input-modern w-auto py-2"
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
                          <div className="px-5 pb-5 pt-3 border-t border-slate-100 bg-slate-50 rounded-b-xl">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                <label className="text-xs font-medium text-slate-600 mb-1.5 block">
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
                                  className="input-modern"
                                />
                              </div>

                              {step.stepType === 'notification' && (
                                <>
                                  <div>
                                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">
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
                                      className="input-modern"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-slate-600 mb-1.5 block">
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
                                      className="input-modern"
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
                                      className="w-4 h-4 rounded border-slate-300 text-primary"
                                    />
                                    <span className="text-sm text-slate-700">
                                      Require manual approval before proceeding
                                    </span>
                                  </label>
                                </div>
                              )}

                              {step.stepType === 'task' && (
                                <div className="col-span-2">
                                  <label className="text-xs font-medium text-slate-600 mb-1.5 block">
                                    Task Configuration
                                  </label>
                                  <p className="text-sm text-slate-500">
                                    Task steps will execute custom logic. Configure task behavior in the advanced settings.
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Rules Section */}
                            <div className="mt-5 pt-5 border-t border-slate-200">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                  <AlertCircle className="w-4 h-4" />
                                  Routing Rules
                                </h4>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addRule(index);
                                  }}
                                  className="flex items-center gap-1 px-3 py-1.5 text-sm bg-slate-200 hover:bg-slate-300 rounded-lg text-slate-700 transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                  Add Rule
                                </button>
                              </div>

                              <p className="text-sm text-slate-500 mb-4">
                                Define rules to control which step executes next based on input values.
                                Use field names like: {formData.inputSchema.map(f => f.name).join(', ') || 'no fields defined'}
                              </p>

                              {(step.rules && step.rules.length > 0) ? (
                                <div className="space-y-3">
                                  {step.rules.map((rule, ruleIdx) => (
                                    <div key={ruleIdx} className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl">
                                      <div className="flex-1">
                                        <input
                                          type="text"
                                          value={rule.condition || ''}
                                          onChange={(e) => updateRule(index, ruleIdx, { condition: e.target.value })}
                                          placeholder='e.g., amount > 1000 OR priority == "High" OR DEFAULT'
                                          style={{ width: '100%', minWidth: '200px' }}
                                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                                        />
                                      </div>
                                      <span className="text-sm text-slate-400">→</span>
                                      <select
                                        value={rule.nextStepId || ''}
                                        onChange={(e) => updateRule(index, ruleIdx, { nextStepId: e.target.value || null })}
                                        className="input-modern w-auto"
                                      >
                                        <option value="">End Workflow</option>
                                        {formData.steps.filter((_, i) => i !== index).map((s, i) => (
                                          <option key={i} value={s.id || `step-${i}`}>
                                            Step {formData.steps.indexOf(s) + 1}: {s.name}
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          removeRule(index, ruleIdx);
                                        }}
                                        className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-slate-400 italic">
                                  No rules defined. Use DEFAULT rule as fallback to specify the next step.
                                </p>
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
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-sm text-red-600">{errors.submit}</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl">
            <button
              onClick={onClose}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? (
                <>
                  <div className="spinner spinner-sm mr-2"></div>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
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
