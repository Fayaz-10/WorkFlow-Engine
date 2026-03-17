'use client';

import React from 'react';
import { FileQuestion, Inbox, Plus, Search } from 'lucide-react';
import Link from 'next/link';

interface EmptyStateProps {
  icon?: 'inbox' | 'search' | 'file';
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
}

const icons = {
  inbox: Inbox,
  search: Search,
  file: FileQuestion,
};

export function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
  const Icon = icons[icon];

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in-up">
      <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mb-6 transition-transform">
        <Icon className="w-10 h-10 text-slate-400" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-3">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 text-center max-w-sm mb-8 leading-relaxed">
          {description}
        </p>
      )}
      {action && (
        action.href ? (
          <Link
            href={action.href}
            className="btn-primary gap-2"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            className="btn-primary gap-2"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </button>
        )
      )}
    </div>
  );
}

export default EmptyState;
