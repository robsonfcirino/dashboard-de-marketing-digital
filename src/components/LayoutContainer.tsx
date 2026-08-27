import { useState, useEffect } from 'react'
import { Layout } from './Layout'
import { Outlet } from 'react-router-dom'

export default function LayoutContainer() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}
export { LayoutContainer }
