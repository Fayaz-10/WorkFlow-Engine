'use client';

import React from 'react';
import { CheckCircle, XCircle, Clock, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

interface TimelineEvent {
  id: string;
  title: string;
  description?: string;
  timestamp: string;
  status: 'pending' | 'running' | 'success' | 'error' | 'warning' | 'skipped';
  details?: string;
}

interface TimelineProps {
  events: TimelineEvent[];
  currentStepId?: string;
}

const statusIcons = {
  pending: Clock,
  running: Loader2,
  success: CheckCircle,
  error: XCircle,
  warning: AlertCircle,
  skipped: Clock,
};

const statusStyles = {
  pending: {
    icon: 'text-slate-400 bg-slate-100',
    line: 'bg-slate-200',
    text: 'text-slate-500',
  },
  running: {
    icon: 'text-indigo-600 bg-indigo-100 animate-pulse',
    line: 'bg-indigo-200',
    text: 'text-indigo-600',
  },
  success: {
    icon: 'text-green-600 bg-green-100',
    line: 'bg-green-200',
    text: 'text-green-700',
  },
  error: {
    icon: 'text-red-600 bg-red-100',
    line: 'bg-red-200',
    text: 'text-red-700',
  },
  warning: {
    icon: 'text-yellow-600 bg-yellow-100',
    line: 'bg-yellow-200',
    text: 'text-yellow-700',
  },
  skipped: {
    icon: 'text-slate-400 bg-slate-100',
    line: 'bg-slate-200',
    text: 'text-slate-400',
  },
};

export function Timeline({ events, currentStepId }: TimelineProps) {
  return (
    <div className="relative">
      {events.map((event, index) => {
        const Icon = statusIcons[event.status];
        const styles = statusStyles[event.status];
        const isLast = index === events.length - 1;

        return (
          <div key={event.id} className="relative flex gap-4 pb-8 last:pb-0">
            {/* Timeline line */}
            {!isLast && (
              <div 
                className={`absolute left-5 top-10 bottom-0 w-0.5 ${styles.line}`}
                style={{ transform: 'translateX(0.5rem)' }}
              />
            )}

            {/* Icon */}
            <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${styles.icon}`}>
              <Icon className={`w-5 h-5 ${event.status === 'running' ? 'animate-spin' : ''}`} />
            </div>

            {/* Content */}
            <div className="flex-1 pt-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className={`font-semibold ${styles.text}`}>{event.title}</h4>
                {currentStepId === event.id && (
                  <span className="px-2 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-700 rounded-full">
                    Current
                  </span>
                )}
              </div>
              {event.description && (
                <p className="text-sm text-slate-600 mb-1">{event.description}</p>
              )}
              {event.details && (
                <p className="text-xs text-slate-500">{event.details}</p>
              )}
              <p className="text-xs text-slate-400 mt-2">
                {new Date(event.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface ExecutionFlowProps {
  steps: Array<{
    id: string;
    name: string;
    stepType: string;
    status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  }>;
  currentStepId?: string;
}

const stepTypeColors = {
  task: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-200' },
  approval: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  notification: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200' },
};

export function ExecutionFlow({ steps, currentStepId }: ExecutionFlowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map((step, index) => {
        const colors = stepTypeColors[step.stepType as keyof typeof stepTypeColors] || stepTypeColors.task;
        const isActive = step.id === currentStepId;
        const isCompleted = step.status === 'completed';
        const isFailed = step.status === 'failed';

        return (
          <React.Fragment key={step.id}>
            <div 
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all duration-200
                ${colors.bg} ${colors.border}
                ${isActive ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}
                ${isFailed ? 'bg-red-100 border-red-300' : ''}
                ${isCompleted && !isActive ? 'opacity-75' : ''}
              `}
            >
              <div className="w-6 h-6 rounded-full bg-white/50 flex items-center justify-center text-xs font-bold">
                {isFailed ? (
                  <XCircle className="w-4 h-4 text-red-600" />
                ) : isCompleted ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : isActive ? (
                  <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                ) : (
                  <span className="text-slate-500">{index + 1}</span>
                )}
              </div>
              <span className={`font-medium text-sm ${colors.text}`}>
                {step.name}
              </span>
              <span className="text-xs px-1.5 py-0.5 bg-white/50 rounded text-slate-600">
                {step.stepType}
              </span>
            </div>
            {index < steps.length - 1 && (
              <ArrowRight className="w-4 h-4 text-slate-400" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default Timeline;
