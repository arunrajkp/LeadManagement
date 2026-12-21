import React from 'react';
import { Sparkles, TrendingUp } from 'lucide-react';
import { LeadStage, LeadType, STAGE_META } from '../types';

export const StageBadge: React.FC<{ stage: LeadStage; size?: 'sm' | 'md' }> = ({
  stage,
  size = 'sm',
}) => {
  const meta = STAGE_META[stage];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        meta.bgClass
      } ${meta.textClass} ${meta.borderClass} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {stage}
    </span>
  );
};

export const LeadTypeBadge: React.FC<{ type: LeadType }> = ({ type }) => {
  if (type === 'Upselling') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 whitespace-nowrap dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
        <TrendingUp className="h-3 w-3" />
        Upsell
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 whitespace-nowrap dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
      <Sparkles className="h-3 w-3" />
      New
    </span>
  );
};
