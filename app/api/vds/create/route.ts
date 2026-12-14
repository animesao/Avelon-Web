import { NextRequest, NextResponse } from "next/server"
import { getAuthUser } from "@/lib/auth"
import { canUserOrderPlan } from "@/lib/limits"
import { prisma } from "@/lib/db"
import { getVmManager } from "@/vm6/VmManager"
import { getVMManager6API } from "@/vm6/vmmanager6"
import { sendVdsCreatedEmail, sendVmManagerAccountEmail } from "@/lib/email"
import { getNodeSelectionService, NodeSelectionOptions } from "@/lib/node-selection"
import { encryptPassword, decryptPassword } from "@/lib/pterodactyl-password"
import { assignVdsStock, countAvailableVdsStock } from "@/lib/vds-stock"

// Discord webhook - уведомление о созданной VM
async function sendDiscordNotification(data: {
  userName: string
  userEmail: string
  planName: string
  planPrice: number
  osName: string
  serverName: string
  vmId: number
  ipAddress?: string
}) {
  try {
    const webhookUrl = await prisma.adminSettings.findUnique({
      where: { key: 'discordWebhook' }
    })
    
    if (!webhookUrl?.value) return

    await fetch(webhookUrl.value, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        content: '@everyone',
        embeds: [{
          title: 'New VDS Created',
          color: 0x10B981,
          fields: [
            { name: 'User', value: `${data.userName || 'No name'}\n${data.userEmail}`, inline: true },
            { name: 'Plan', value: `${data.planName}\n${data.planPrice} RUB`, inline: true },
            { name: 'OS', value: data.osName, inline: true },
            { name: 'Server Name', value: data.serverName, inline: true },
            { name: 'VM ID', value: String(data.vmId), inline: true },
            { name: 'IP', value: data.ipAddress || 'Назначается...', inline: true },
          ],
          timestamp: new Date().toISOString()
        }]
      })
    })
  } catch (e) {
    console.error('[Discord Webhook] Error:', e)
  }
}

// Фоновая задача для ожидания готовности VM и отправки email
async function waitForVmAndSendEmail(
  vmId: number,
  userEmail: string,
  serverName: string,
  osName: string,
  password: string,
  userName: string,
  planName: string,
  planPrice: number,
  planCpu: number,
  planRamMib: number,
  planDiskMib: number
) {
  const vmAPI = getVMManager6API()
  const panelUrl = process.env.VMMANAGER6_PANEL_URL || 'https://vmmanager.space'
  const maxAttempts = 60 // 5 минут (60 * 5 сек)
  const pollInterval = 5000 // 5 секунд
  
  console.log(`[VDS Email] Starting to wait for VM ${vmId} to be ready...`)
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const host = await vmAPI.getVm(vmId)
      
      let ipAddress: string | null = null
      
      if (Array.isArray(host.ip4) && host.ip4.length > 0) {
        const ip = host.ip4[0]
        ipAddress = (ip as any).ip || (ip as any).ip_addr || (ip as any).name || null
      }
      
      if (!ipAddress) {
        try {
          const ipv4List = await vmAPI.getVmIPv4(vmId)
          if (ipv4List.length > 0) {
            ipAddress = (ipv4List[0] as any).ip || (ipv4List[0] as any).ip_addr || ipv4List[0].name || null
          }
        } catch {}
      }
      
      const cpu = host.cpu_number || host.cpu || planCpu
      const ram = host.ram_mib || host.ram || planRamMib
      
      let disk = 0
      if (typeof host.disk === 'object' && host.disk) {
        disk = (host.disk as any).disk_mib || (host.disk as any).size_mib || 0
      } else if (host.disk_info) {
        disk = host.disk_info.disk_mib || host.disk_info.size_mib || 0
      }
      if (disk === 0) {
        disk = planDiskMib
      }
      
      const isReady = ipAddress && (host.state === 'active' || host.state === 'running')
      
      console.log(`[VDS Email] Attempt ${attempt + 1}: state=${host.state}, ip=${ipAddress}, cpu=${cpu}, ram=${ram}, disk=${disk}`)
      
      if (isReady) {
        console.log(`[VDS Email] VM ${vmId} is ready! Sending email to ${userEmail}`)
        
        await sendVdsCreatedEmail(userEmail, {
          serverName,
          ipAddress,
          osName,
          password,
          ram: Math.round(ram / 1024), // MiB to GB
          cpu,
          disk: Math.round(disk / 1024), // MiB to GB
          panelUrl: `${panelUrl}/vm/host/${vmId}`
        })
        
        // Отправляем Discord с IP
        await sendDiscordNotification({
          userName,
          userEmail,
          planName,
          planPrice,
          osName,
          serverName,
          vmId,
          ipAddress: ipAddress || undefined
        })
        
        console.log(`[VDS Email] Email sent successfully for VM ${vmId}`)
        return
      }
      
    } catch (error) {
      console.error(`[VDS Email] Error checking VM ${vmId}:`, error)
    }
    
    // Ждём перед следующей попыткой
    await new Promise(resolve => setTimeout(resolve, pollInterval))
  }
  
  console.error(`[VDS Email] Timeout waiting for VM ${vmId} to be ready`)
}

// POST - создать VDS сервер
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { planId, osId, name, password, locationId } = body

    // Получаем план до валидации: для ручных VDS ОС и пароль не нужны —
    // готовый сервер с данными доступа выдаётся со склада.
    if (!planId || !name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId }
    })

    if (!plan || plan.category !== "VDS" || !plan.isActive) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 })
    }

    const isManual = !plan.vmPresetId

    // Валидация
    if (!isManual && (!osId || !password)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!isManual && password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 })
    }

    if (name.length < 2 || name.length > 10) {
      return NextResponse.json({ error: "Name must be 2-10 characters" }, { status: 400 })
    }

    // Проверка модульных лимитов пользователя на тариф VDS
    const limitCheck = await canUserOrderPlan(user.id, plan.id)
    if (!limitCheck.allowed) {
      return NextResponse.json({ 
        error: limitCheck.reason || "Превышен лимит на заказ этого тарифа" 
      }, { status: 400 })
    }

    let osImage: any = null
    if (!isManual) {
      osImage = await prisma.vdsOsImage.findFirst({
        where: { vmManagerId: osId, isActive: true }
      })

      if (!osImage) {
        return NextResponse.json({ error: "OS not available" }, { status: 400 })
      }
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id }
    })

    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    let serverLocation: any = null
    let locationPriceModifier = 0
    if (locationId) {
      serverLocation = await prisma.serverLocation.findUnique({
        where: { id: locationId }
      })
      if (!serverLocation || !serverLocation.isActive) {
        return NextResponse.json({ error: "Выбранная локация недоступна или отключена" }, { status: 400 })
      }
      locationPriceModifier = serverLocation.priceModifier || 0

      // Проверка поддерживаемых категорий локации
      if (serverLocation.categories) {
        try {
          const allowedCats = JSON.parse(serverLocation.categories)
          if (Array.isArray(allowedCats) && allowedCats.length > 0 && !allowedCats.includes(plan.category)) {
            return NextResponse.json({ error: `Локация "${serverLocation.name}" не поддерживает категорию "${plan.category}"` }, { status: 400 })
          }
        } catch {}
      }

      // Проверка доступности конкретного тарифа для локации
      if (serverLocation.planIds) {
        try {
          const allowedPlans = JSON.parse(serverLocation.planIds)
          if (Array.isArray(allowedPlans) && allowedPlans.length > 0 && !allowedPlans.includes(plan.id)) {
            return NextResponse.json({ error: `Локация "${serverLocation.name}" недоступна для этого тарифа` }, { status: 400 })
          }
        } catch {}
      }
    }

    const effectivePrice = Math.max(0, plan.price + locationPriceModifier)

    if (dbUser.balance < effectivePrice) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 })
    }

    // ── Ручной VDS: выдаём готовый сервер со склада ──────────────────────────
    // Тариф без пресета VMManager6 не создаёт VM автоматически. Админ заранее
    // добавляет готовые VDS (IP/root-пароль) в «VDS склад», а покупка забирает
    // одну свободную позицию.
    if (isManual) {
      const available = await countAvailableVdsStock(plan.id)
      if (available === 0) {
        return NextResponse.json({
          error: 'Нет свободных VDS в наличии. Попробуйте позже или выберите другой тариф.'
        }, { status: 409 })
      }

      const deduct = await prisma.user.updateMany({
        where: { id: user.id, balance: { gte: effectivePrice } },
        data: { balance: { decrement: effectivePrice } }
      })

      if (deduct.count === 0) {
        return NextResponse.json({ error: "Insufficient balance" }, { status: 400 })
      }

      try {
        const { vds: vdsServer, stock, days } = await assignVdsStock({
          planId: plan.id,
          userId: user.id,
          name,
          days: plan.durationValue || 30,
          paidAmount: effectivePrice,
          locationId: serverLocation?.id || null,
        })

        await prisma.transaction.create({
          data: {
            userId: user.id,
            type: 'VDS_PAYMENT',
            amount: -effectivePrice,
            description: `VDS со склада: ${name} (${plan.name})`,
            serverId: vdsServer.id,
            status: 'COMPLETED',
            method: 'MANUAL'
          }
        })

        try {
          const { sendVdsCreatedEmail } = await import('@/lib/email')
          await sendVdsCreatedEmail(user.email, {
            serverName: name,
            ipAddress: stock.ipAddress,
            osName: stock.osName || 'VDS',
            password: decryptPassword(stock.rootPassword),
            ram: Math.round(plan.ram / 1024),
            cpu: plan.cpu,
            disk: Math.round(plan.disk / 1024),
            panelUrl: '/client/servers'
          })
        } catch (emailError) {
          console.error('[VDS Create] Email error:', emailError)
        }

        return NextResponse.json({
          success: true,
          manual: true,
          message: 'VDS выдан. Данные доступа доступны в разделе «Серверы».',
          server: {
            id: vdsServer.id,
            name: vdsServer.name,
            status: vdsServer.status,
            ipAddress: stock.ipAddress,
            expiresAt: vdsServer.expiresAt,
            days
          }
        })
      } catch (error) {
        // Возвращаем деньги, если склад не смог выдать сервер
        await prisma.user.update({
          where: { id: user.id },
          data: { balance: { increment: effectivePrice } }
        }).catch(e => console.error('[VDS Create] Refund failed:', e))

        console.error('[VDS Create] Manual stock error:', error)
        return NextResponse.json({
          error: error instanceof Error ? error.message : 'Не удалось выдать VDS со склада'
        }, { status: 409 })
      }
    }

    const vmManager = getVmManager()

    // Получаем cluster и node для VMManager планов с использованием умного выбора и локации
    let clusterId: number | undefined = serverLocation?.vmClusterId || plan.vmClusterId || undefined
    let nodeId: number | undefined = serverLocation?.vmNodeId || undefined
    let validIpPools: number[] = []

    console.log('[VDS Create] 🎯 Starting node selection for plan:', {
      planId: plan.id,
      planName: plan.name,
      vmClusterId: plan.vmClusterId,
      vmNodeId: plan.vmNodeId,
      vmNodeStrategy: plan.vmNodeStrategy,
      vmPresetId: plan.vmPresetId
    })

    try {
      const nodeSelectionService = getNodeSelectionService()
      
      const selectionOptions: NodeSelectionOptions = {
        clusterId: clusterId,
        strategy: (serverLocation?.vmStrategy || plan.vmNodeStrategy || 'auto') as any,
        specificNodeId: serverLocation?.vmNodeId || plan.vmNodeId || undefined,
        requireActiveOnly: true
      }

      console.log('[VDS Create] 📋 Node selection options:', selectionOptions)

      const selectionResult = await nodeSelectionService.selectNode(selectionOptions)
      
      nodeId = selectionResult.nodeId
      clusterId = selectionResult.clusterId
      validIpPools = selectionResult.validIpPools
      
      console.log('[VDS Create] ✅ Node selection result:', {
        nodeId,
        clusterId,
        validIpPools,
        reason: selectionResult.selectionReason,
        healthScore: selectionResult.healthScore,
        loadScore: selectionResult.loadScore
      })

      const isCompatible = await nodeSelectionService.validateNodeClusterCompatibility(nodeId, clusterId)
      if (!isCompatible) {
        throw new Error(`Selected node ${nodeId} is not compatible with cluster ${clusterId}`)
      }
      
      console.log('[VDS Create] ✅ Node-cluster compatibility validated')

    } catch (error) {
      console.error('[VDS Create] ❌ Node selection error:', error)
      console.error('[VDS Create] Error stack:', error instanceof Error ? error.stack : 'No stack')
      return NextResponse.json({ 
        error: `Ошибка выбора сервера: ${error instanceof Error ? error.message : 'Неизвестная ошибка'}` 
      }, { status: 500 })
    }

    let ipPoolIds: number[] | undefined
    
    try {
      if (serverLocation?.vmIpPoolId) {
        ipPoolIds = [serverLocation.vmIpPoolId]
        console.log('[VDS Create] Using IP pool from serverLocation:', serverLocation.vmIpPoolId)
      } else if (validIpPools.length > 0) {
        if (clusterId === 9 && validIpPools.includes(5)) {
          ipPoolIds = [5]
          console.log('[VDS Create] Cluster 9 (RU) - using validated pool 5')
        } else if (plan.vmIpPoolId && validIpPools.includes(plan.vmIpPoolId)) {
          ipPoolIds = [plan.vmIpPoolId]
          console.log('[VDS Create] Using validated IP pool from plan:', plan.vmIpPoolId)
        } else {
          ipPoolIds = [validIpPools[0]]
          console.log('[VDS Create] Using first validated IP pool:', validIpPools[0])
        }
      } else {
        ipPoolIds = undefined
        console.log('[VDS Create] No validated pools found, VMManager6 will auto-select')
      }
    } catch (error) {
      console.error('[VDS Create] Error selecting IP pool:', error)
      ipPoolIds = undefined
      console.log('[VDS Create] IP pool selection failed, VMManager6 will auto-select')
    }

    console.log('[VDS Create] 🚀 Final VM creation params:', {
      name, 
      osId, 
      preset: plan.vmPresetId,
      cluster: clusterId, 
      node: nodeId,
      ipv4Pool: ipPoolIds, 
      ipv4Number: 1,
      validatedPools: validIpPools,
      userEmail: dbUser.email
    })

    // Финальная проверка совместимости перед созданием VM
    if (clusterId && nodeId) {
      const nodeSelectionService = getNodeSelectionService()
      console.log('[VDS Create] 🔍 Running final compatibility check...')
      const finalCompatibilityCheck = await nodeSelectionService.validateNodeClusterCompatibility(nodeId, clusterId)
      if (!finalCompatibilityCheck) {
        console.error('[VDS Create] ❌ Final compatibility check failed:', { nodeId, clusterId })
        return NextResponse.json({ 
          error: `Критическая ошибка: выбранный сервер ${nodeId} не совместим с кластером ${clusterId}. Обратитесь в поддержку.` 
        }, { status: 500 })
      }
      console.log('[VDS Create] ✅ Final compatibility check passed')
    } else {
      console.warn('[VDS Create] ⚠️ Skipping final compatibility check - missing cluster or node ID')
    }

    // Атомарно списываем баланс перед созданием VM
    const deductStandard = await prisma.user.updateMany({
      where: { id: dbUser.id, balance: { gte: effectivePrice } },
      data: { balance: { decrement: effectivePrice } }
    })

    if (deductStandard.count === 0) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 })
    }

    const { vm, rental, vmAccountPassword, isFirstVds } = await vmManager.createVmWithRental(
      dbUser.id,
      {
        name,
        osId,
        password,
        preset: plan.vmPresetId || undefined,
        cluster: clusterId,
        node: nodeId,
        ipv4Pool: ipPoolIds,
        ipv4Number: 1,
      },
      {
        planName: plan.name,
        price: effectivePrice,
        days: 30,
        autoRenew: true
      },
      dbUser.email
    ).catch(async error => {
      console.error('[VDS Create] VM creation failed:', error)
      // Возвращаем средства при ошибке
      await prisma.user.update({
        where: { id: dbUser.id },
        data: { balance: { increment: effectivePrice } }
      })
      
      // Проверяем специфичные ошибки VMManager6
      const errorMessage = error.message || error.toString()
      
      if (errorMessage.includes('Selected pools are not connected to the cluster')) {
        throw new Error(`Ошибка конфигурации: IP пулы не подключены к кластеру ${clusterId}. Обратитесь в поддержку.`)
      } else if (errorMessage.includes('node') && errorMessage.includes('cluster')) {
        throw new Error(`Ошибка совместимости: сервер ${nodeId} не совместим с кластером ${clusterId}. Обратитесь в поддержку.`)
      } else if (errorMessage.includes('insufficient resources')) {
        throw new Error('Недостаточно ресурсов на выбранном сервере. Попробуйте позже.')
      } else if (errorMessage.includes('preset')) {
        throw new Error(`Ошибка конфигурации плана: пресет ${plan.vmPresetId} недоступен.`)
      } else {
        throw new Error(`Ошибка создания VDS: ${errorMessage}`)
      }
    })

    // Если это первая покупка VDS, отправляем данные VmManager аккаунта
    if (isFirstVds) {
      console.log('[VDS Create] First VDS purchase detected, sending VmManager credentials')
      await sendVmManagerAccountEmail(dbUser.email, {
        vmEmail: dbUser.email,
        vmPassword: vmAccountPassword
      }).catch(err => {
        console.error('[VDS Create] Failed to send VmManager credentials email:', err)
      })
    }

    await prisma.transaction.create({
      data: {
        userId: dbUser.id,
        amount: -effectivePrice,
        type: "PAYMENT",
        description: `VDS: ${name} (${plan.name})`,
        status: "COMPLETED"
      }
    })

    // Синхронизация с таблицей VdsServer в базе данных MySQL
    try {
      const vdsExpiresAt = new Date()
      vdsExpiresAt.setDate(vdsExpiresAt.getDate() + 30)

      await prisma.vdsServer.upsert({
        where: { vmManagerId: vm.id },
        update: {
          name,
          userId: dbUser.id,
          planId: plan.id,
          locationId: serverLocation?.id || null,
          vmManagerUuid: String(vm.id),
          clusterId: clusterId ? String(clusterId) : null,
          osImageId: String(osId),
          status: 'ACTIVE',
          rootPassword: encryptPassword(password),
          expiresAt: vdsExpiresAt,
          paidAmount: effectivePrice
        },
        create: {
          name,
          userId: dbUser.id,
          planId: plan.id,
          locationId: serverLocation?.id || null,
          vmManagerId: vm.id,
          vmManagerUuid: String(vm.id),
          clusterId: clusterId ? String(clusterId) : null,
          osImageId: String(osId),
          status: 'ACTIVE',
          rootPassword: encryptPassword(password),
          expiresAt: vdsExpiresAt,
          paidAmount: effectivePrice
        }
      })
    } catch (dbSyncErr) {
      console.warn('[VDS Create] Failed to mirror VDS to Prisma VdsServer:', dbSyncErr)
    }

    let planCpu = 1
    let planRamMib = 1024
    let planDiskMib = 10240
    
    try {
      const vmAPI = getVMManager6API()
      const preset = await vmAPI.getPreset(plan.vmPresetId!)
      planCpu = preset.cpu_number || 1
      planRamMib = preset.ram_mib || 1024
      planDiskMib = preset.disks?.reduce((sum, disk) => sum + (disk.size_mib || 0), 0) || 10240
      console.log('[VDS Create] Preset specs:', { cpu: planCpu, ram: planRamMib, disk: planDiskMib })
    } catch (e) {
      console.warn('[VDS Create] Could not get preset specs:', e)
    }

    waitForVmAndSendEmail(
      vm.id,
      dbUser.email,
      name,
      osImage.name,
      password,
      dbUser.name || '',
      plan.name,
      plan.price,
      planCpu,
      planRamMib,
      planDiskMib
    ).catch(err => console.error('[VDS Email] Background task error:', err))

    return NextResponse.json({
      success: true,
      message: 'VDS создан и устанавливается. Данные придут на почту после готовности.',
      server: {
        id: vm.id,
        name: vm.name,
        status: vm.status || 'installing',
        ipAddresses: vm.ip_addresses || [],
        rental
      }
    })

  } catch (error) {
    console.error("[VDS Create] Error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error creating VDS" },
      { status: 500 }
    )
  }
}
