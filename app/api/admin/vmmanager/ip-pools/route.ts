/**
 * VMManager IP Pools API
 * Управление IP пулами для VDS
 */

import { NextRequest, NextResponse } from 'next/server'
import { requireAdminAuth } from '@/lib/auth-admin'
import { getVmManager } from '@/vm6/VmManager'

// GET - получить список IP пулов из VMManager6
export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  if (!process.env.VMMANAGER6_EMAIL || !process.env.VMMANAGER6_PASSWORD) {
    return NextResponse.json([])
  }

  try {
    const vm = getVmManager()
    const ipPools = await vm.getIPPools()
    
    return NextResponse.json(ipPools)
  } catch (error) {
    console.error('[Admin VMManager] Error fetching IP pools:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch IP pools' },
      { status: 500 }
    )
  }
}
