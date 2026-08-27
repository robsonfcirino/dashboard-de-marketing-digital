import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Layout from '@/components/Layout'

export default function LayoutContainer() {
  const [periodDays, setPeriodDays] = useState<7 | 30 | 90>(30)

  return <Layout periodDays={periodDays} onPeriodChange={setPeriodDays} />
}
