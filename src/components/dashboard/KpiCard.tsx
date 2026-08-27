import { useEffect, useState } from 'react'
import {
  DollarSign,
  Users,
  MousePointerClick,
  Target,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ResponsiveContainer, AreaChart, Area } from 'recharts'
import { formatCurrencyBRL, formatCompactNumber, formatNumberBR } from '@/lib/excel/formatters'

import { MessageSquare, Globe } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: number
  previousValue: number
  type: 'currency' | 'compact' | 'number' | 'cpc'
  icon: 'cost' | 'reach' | 'clicks' | 'cpc' | 'conversas' | 'lpv'
  sparklineData: Array<{ val: number }>
  color: string
}

export function KpiCard({
  title,
  value,
  previousValue,
  type,
  icon,
  sparklineData,
  color,
}: KpiCardProps) {
  // Animated count-up simulation
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    let start = 0
    const duration = 600
    const steps = 30
    const increment = value / steps
    const stepTime = duration / steps

    const timer = setInterval(() => {
      start += increment
      if (start >= value) {
        setDisplayValue(value)
        clearInterval(timer)
      } else {
        setDisplayValue(start)
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [value])

  // Calculate percentage delta
  let deltaPercent: number | null = null
  if (previousValue > 0) {
    deltaPercent = ((value - previousValue) / previousValue) * 100
  }

  // Value formatting
  const formattedValue = () => {
    if (type === 'currency') return formatCurrencyBRL(displayValue)
    if (type === 'compact') return formatCompactNumber(Math.round(displayValue))
    if (type === 'cpc') return formatCurrencyBRL(displayValue)
    return formatNumberBR(Math.round(displayValue))
  }

  const renderIcon = () => {
    switch (icon) {
      case 'cost':
        return <DollarSign className="h-5 w-5 text-indigo-600" />
      case 'reach':
        return <Users className="h-5 w-5 text-blue-600" />
      case 'clicks':
        return <MousePointerClick className="h-5 w-5 text-amber-600" />
      case 'cpc':
        return <Target className="h-5 w-5 text-emerald-600" />
      case 'conversas':
        return <MessageSquare className="h-5 w-5 text-emerald-600" />
      case 'lpv':
        return <Globe className="h-5 w-5 text-violet-600" />
    }
  }

  return (
    <Card className="bg-white border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {title}
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 border border-slate-100">
            {renderIcon()}
          </div>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tracking-tight text-slate-900 font-mono">
            {formattedValue()}
          </div>

          {/* Delta Chip */}
          <div>
            {deltaPercent !== null ? (
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold font-mono ${
                  deltaPercent > 0
                    ? icon === 'cpc'
                      ? 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                    : deltaPercent < 0
                      ? icon === 'cpc'
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                        : 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'bg-slate-50 text-slate-500 border border-slate-200'
                }`}
              >
                {deltaPercent > 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : deltaPercent < 0 ? (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                ) : (
                  <Minus className="h-3.5 w-3.5" />
                )}
                {Math.abs(deltaPercent).toFixed(1)}%
              </span>
            ) : (
              <span className="text-xs text-slate-400 font-mono">—</span>
            )}
          </div>
        </div>

        {/* Mini Sparkline */}
        <div className="mt-4 h-9 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparklineData}>
              <defs>
                <linearGradient id={`spark-${icon}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="val"
                stroke={color}
                strokeWidth={2}
                fill={`url(#spark-${icon})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
