import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import DashboardContent from '@/components/dashboard/DashboardContent'

export default function Index() {
  const context = useOutletContext<{ periodDays?: 7 | 30 | 90 }>()
  const periodDays = context?.periodDays || 30

  return <DashboardContent periodDays={periodDays} />
}
