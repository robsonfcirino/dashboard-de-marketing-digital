import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

export interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon | string
  color?: 'indigo' | 'blue' | 'cyan' | 'amber' | 'purple' | 'emerald' | 'teal' | 'rose'
  trend?: {
    value: number
    isPositive: boolean
    label?: string
  }
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = 'indigo',
  trend,
}: KpiCardProps) {
  const colorMap = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    cyan: 'bg-cyan-50 text-cyan-600 border-cyan-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    teal: 'bg-teal-50 text-teal-600 border-teal-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
  }

  return (
    <Card className="border-slate-200 shadow-sm hover:border-slate-300 hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
            {title}
          </p>
          {Icon && typeof Icon !== 'string' && (
            <div
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                colorMap[color] || colorMap.indigo,
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-2">
          <h3 className="text-xl font-extrabold tracking-tight text-slate-900 truncate">{value}</h3>
          {trend && (
            <span
              className={cn(
                'text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                trend.isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
              )}
            >
              {trend.isPositive ? '+' : ''}
              {trend.value}%
            </span>
          )}
        </div>

        {subtitle && <p className="mt-1 text-[11px] text-slate-500 truncate">{subtitle}</p>}
      </CardContent>
    </Card>
  )
}

export default KpiCard
