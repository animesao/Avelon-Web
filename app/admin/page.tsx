"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { notify } from "@/lib/notify"
import { 
  Settings, Users, Server, CreditCard, Database, RefreshCw,
  CheckCircle, XCircle, Plus, Trash2, Edit, Save, X, Eye, EyeOff,
  Globe, Cpu, HardDrive, MemoryStick, Link2, Unlink, Home, Search,
  Zap, Shield, Wallet, AlertCircle,
  Activity, Cloud, Mail, FileText, BarChart3, Heart, Target,
  Bell, Clock, Code, ChevronDown, Check, Archive, Radio, Gift, Headphones, Sliders, ArrowRightLeft, ExternalLink, Ban, ShieldCheck
} from "lucide-react"
import { AdminHeader } from "./_components/admin-header"
import { AdminExpiringTab } from "./_components/admin-expiring-tab"
import { AdminUserCard } from "./_components/admin-user-card"
import { AdminNotificationsTab } from "./_components/admin-notifications-tab"
import { SettingsTab } from "@/components/admin/settings-tab"
import { UserLimitsModal } from "@/components/admin/user-limits-modal"
import { CustomSelect } from "@/components/admin/custom-select"
import { StatusSelect } from "@/components/ui/status-select"
import { AdminLogsTable } from "./_components/admin-logs-table"
import { ServiceManager } from "./_components/service-manager"
import { AdminPromosTab } from "./_components/admin-promos-tab"
import { AdminLocationsTab } from "./_components/admin-locations-tab"
import { AdminPlansTab } from "./_components/admin-plans-tab"
import { AdminVdsStockTab } from "./_components/admin-vds-stock-tab"
import { AdminSupportDesk } from "@/components/admin/admin-support-desk"
import { DURATION_UNITS, formatDurationRu } from "@/lib/duration"
import { isStaffRole, roleLabel } from "@/lib/roles"

type Tab = "dashboard" | "users" | "servers" | "expiring" | "plans" | "vds-stock" | "locations" | "promos" | "pterodactyl" | "vmmanager" | "dedicated" | "domains" | "storagebox" | "status" | "support" | "smtp" | "logs" | "notifications" | "settings"

interface User {
  id: string
  email: string
  name: string | null
  balance: number
  role: string
  pterodactylId: number | null
  emailVerified: boolean
  isBanned?: boolean
  banReason?: string | null
  createdAt: string
  _count: { servers: number; transactions: number }
}

interface Egg {
  id: string
  pterodactylId: number
  nestId: number
  nestName: string | null
  name: string
  description: string | null
  dockerImage: string | null
  isActive: boolean
  _count: { servers: number; plans: number }
}

interface Node {
  id: string
  pterodactylId: number
  name: string
  fqdn: string | null
  locationName: string | null
  countryCode: string | null
  memory: number | null
  disk: number | null
  isActive: boolean
  isFree: boolean
  allowCreation: boolean
  priceModifier: number
  nodeType: 'MINECRAFT' | 'CODING' | 'ALL'
  _count: { servers: number }
}

interface Plan {
  id: string
  name: string
  slug: string
  description: string | null
  category: string
  ram: number
  cpu: number
  disk: number
  databases: number
  backups: number
  allocations: number
  discount?: number
  price: number
  isFree: boolean
  eggId: string | null
  egg: Egg | null
  mobIcon: string | null
  customIcon?: string | null
  isActive: boolean
  sortOrder: number
  _count: { servers: number }
  eggOptions?: { id: string; eggId: string; egg: Egg }[]
  // VDS fields
  vmPresetId?: number | null
  vmClusterId?: number | null
  vmNodeId?: number | null
  vmNodeStrategy?: string | null
  vmIpPoolId?: number | null
  vdsCustomSpecs?: string | null
  supportedLanguages?: string | null
  billingPeriods?: string | null
  durationValue?: number | null
  durationUnit?: string | null
  renewalValue?: number | null
  renewalUnit?: string | null
}

interface ServerData {
  id: string
  name: string
  status: string
  pterodactylId: number | null
  pterodactylIdentifier: string | null
  expiresAt: string | null
  createdAt: string
  user: { id: string; email: string; name: string | null }
  plan: { id: string; name: string; price: number }
  node: { id: string; name: string; locationName: string | null } | null
  egg: { id: string; name: string } | null
}

interface PromoCode {
  id: string
  code: string
  type: 'DISCOUNT' | 'BALANCE'
  value: number
  maxUses: number | null
  usedCount: number
  minAmount: number | null
  expiresAt: string | null
  isActive: boolean
  createdAt: string
  _count: { usages: number }
}

interface ServiceStatus {
  id: string
  name: string
  type: 'WEB' | 'GAME' | 'NODE' | 'ROUTER'
  isSystem: boolean
  url: string | null
  nodeId: string | null
  node: Node | null
  isOnline: boolean
  lastCheck: string
  responseTime: number | null
  sortOrder: number
  history: { isOnline: boolean; responseTime: number | null; checkedAt: string }[]
}

export default function AdminPage() {
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [adminRole, setAdminRole] = useState<string>("ADMIN")
  const [activeTab, setActiveTab] = useState<Tab>("dashboard")
  const [pterodactylConnected, setPterodactylConnected] = useState<boolean | null>(null)
  const [pterodactylError, setPterodactylError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [users, setUsers] = useState<User[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [servers, setServers] = useState<ServerData[]>([])
  const [eggs, setEggs] = useState<Egg[]>([])
  const [nodes, setNodes] = useState<Node[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [showNewPromo, setShowNewPromo] = useState(false)
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null)
  const [globalDiscount, setGlobalDiscount] = useState(0)
  const [snowEnabled, setSnowEnabled] = useState(false)
  const [maintenanceMode, setMaintenanceMode] = useState(false)
  const [serverCreationDisabled, setServerCreationDisabled] = useState(false)
  const [vdsCoreLimit, setVdsCoreLimit] = useState(100)
  const [vdsCurrentCores, setVdsCurrentCores] = useState(0)
  const [serviceStatuses, setServiceStatuses] = useState<ServiceStatus[]>([])
  const [checkingStatuses, setCheckingStatuses] = useState(false)
  const [showNewStatus, setShowNewStatus] = useState(false)
  const [editingStatus, setEditingStatus] = useState<ServiceStatus | null>(null)
  const [syncingStatuses, setSyncingStatuses] = useState(false)
  
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [cardUser, setCardUser] = useState<User | null>(null)
  const [usersPage, setUsersPage] = useState(1)
  const [limitsUser, setLimitsUser] = useState<User | null>(null)
  const [grantUser, setGrantUser] = useState<User | null>(null)
  const [grantPlanId, setGrantPlanId] = useState("")
  const [grantDays, setGrantDays] = useState("30")
  const [grantName, setGrantName] = useState("")
  const [grantLoading, setGrantLoading] = useState(false)
  const [editingUserForm, setEditingUserForm] = useState({ name: '', email: '', newPassword: '', balance: 0, role: 'USER' })
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [showNewPlan, setShowNewPlan] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [newStatusType, setNewStatusType] = useState('NODE')
  const [newStatusNodeId, setNewStatusNodeId] = useState('')
  const [newStatusName, setNewStatusName] = useState('')
  const [editStatusNodeId, setEditStatusNodeId] = useState('')
  const [editNodeActive, setEditNodeActive] = useState('true')
  const [editNodeAllowCreation, setEditNodeAllowCreation] = useState('true')
  const [editPromoType, setEditPromoType] = useState<'DISCOUNT' | 'BALANCE'>('DISCOUNT')
  const [planDurationUnit, setPlanDurationUnit] = useState('DAYS')
  const [planRenewalUnit, setPlanRenewalUnit] = useState('DAYS')
  const [editingNode, setEditingNode] = useState<Node | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setUsersPage(1)
  }, [searchQuery])

  useEffect(() => {
    if (editingStatus) {
      setEditStatusNodeId(editingStatus.nodeId || '')
    }
  }, [editingStatus])

  useEffect(() => {
    if (editingNode) {
      setEditNodeActive(editingNode.isActive ? 'true' : 'false')
      setEditNodeAllowCreation(editingNode.allowCreation !== false ? 'true' : 'false')
    }
  }, [editingNode])

  useEffect(() => {
    if (editingPromo) {
      setEditPromoType(editingPromo.type)
    }
  }, [editingPromo])

  useEffect(() => {
    if (editingPlan) {
      setPlanDurationUnit(editingPlan.durationUnit || 'DAYS')
      setPlanRenewalUnit(editingPlan.renewalUnit || editingPlan.durationUnit || 'DAYS')
    }
  }, [editingPlan])

  // Server transfer states
  const [transferModalServer, setTransferModalServer] = useState<ServerData | null>(null)
  const [transferTargetNodeId, setTransferTargetNodeId] = useState<string>('')
  const [transferLoading, setTransferLoading] = useState<boolean>(false)

  // Bulk transfer states
  const [bulkTransferModalOpen, setBulkTransferModalOpen] = useState<boolean>(false)
  const [bulkStatusFilter, setBulkStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [bulkSearchQuery, setBulkSearchQuery] = useState<string>('')
  const [bulkFromNodeId, setBulkFromNodeId] = useState<string>('all')
  const [bulkTargetNodeId, setBulkTargetNodeId] = useState<string>('')
  const [bulkSelectedServerIds, setBulkSelectedServerIds] = useState<string[]>([])
  const [bulkTransferLoading, setBulkTransferLoading] = useState<boolean>(false)

  useEffect(() => {
    if (showNewStatus || editingStatus || editingNode || editingPromo || transferModalServer || bulkTransferModalOpen || cardUser) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [showNewStatus, editingStatus, editingNode, editingPromo, transferModalServer, bulkTransferModalOpen, cardUser])
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('')
  const [selectedNodeType, setSelectedNodeType] = useState<'MINECRAFT' | 'CODING' | 'ALL'>('MINECRAFT')
  
  // SMTP state
  const [smtpSettings, setSmtpSettings] = useState({
    host: '',
    port: '2525',
    user: '',
    password: '',
    from: '',
    secure: false,
  })
  const [smtpTestEmail, setSmtpTestEmail] = useState('')
  const [smtpTesting, setSmtpTesting] = useState(false)
  const [smtpSaving, setSmtpSaving] = useState(false)

  // VMManager state
  const [vmConnected, setVmConnected] = useState<boolean | null>(null)
  const [vmError, setVmError] = useState<string | null>(null)
  const [vmSyncing, setVmSyncing] = useState(false)
  const [vmHosts, setVmHosts] = useState<any[]>([])
  const [vmNodes, setVmNodes] = useState<any[]>([])
  const [vmOsImages, setVmOsImages] = useState<any[]>([])
  const [vmClusters, setVmClusters] = useState<any[]>([])
  const [vmPresets, setVmPresets] = useState<any[]>([])
  const [vmIpPools, setVmIpPools] = useState<any[]>([])
  const [vmRentals, setVmRentals] = useState<any[]>([])
  const [vmExpiredCount, setVmExpiredCount] = useState(0)
  const [vmActionLoading, setVmActionLoading] = useState<number | null>(null)
  const [discordWebhook, setDiscordWebhook] = useState('')
  
  // Plan form state for VDS category
  const [planCategory, setPlanCategory] = useState<string>('MINECRAFT')
  
  // Plan form select states
  const [planFormPreset, setPlanFormPreset] = useState<string>('')
  const [planFormCluster, setPlanFormCluster] = useState<string>('')
  const [planFormNode, setPlanFormNode] = useState<string>('')
  const [planFormNodeStrategy, setPlanFormNodeStrategy] = useState<string>('auto')
  const [planFormIpPool, setPlanFormIpPool] = useState<string>('')
  const [planFormStatus, setPlanFormStatus] = useState<string>('true')
  const [planFormVdsType, setPlanFormVdsType] = useState<string>('STANDARD') // VDS или PROMO
  const [planFormVdsLocation, setPlanFormVdsLocation] = useState<string>('DE') // DE или RU
  const [planFormCpuModel, setPlanFormCpuModel] = useState<string>('') // Модель процессора
  const [planFormCity, setPlanFormCity] = useState<string>('') // Город
  const [planFormCountry, setPlanFormCountry] = useState<string>('') // Страна
  const [planFormLanguages, setPlanFormLanguages] = useState<string[]>([])
  const [planFormPeriods, setPlanFormPeriods] = useState<number[]>([1, 7, 30, 60, 90])
  const [showPeriodSettings, setShowPeriodSettings] = useState<boolean>(false)

  const AVAILABLE_LANGUAGES = [
    { id: 'nodejs', name: 'Node.js', icon: '/nodejs.png' },
    { id: 'python', name: 'Python', icon: '/python.png' },
    { id: 'java', name: 'Java', badge: '☕' },
    { id: 'go', name: 'Go', badge: '🐹' },
    { id: 'rust', name: 'Rust', badge: '🦀' },
    { id: 'php', name: 'PHP', badge: '🐘' },
    { id: 'csharp', name: 'C# / .NET', badge: '🔷' },
    { id: 'bun', name: 'Bun', badge: '🥟' },
  ]

  const AVAILABLE_PERIODS = [
    { days: 1, label: '1 день' },
    { days: 3, label: '3 дня' },
    { days: 7, label: '7 дней (1 нед)' },
    { days: 14, label: '14 дней (2 нед)' },
    { days: 30, label: '1 месяц (30 дн)' },
    { days: 60, label: '2 месяца (60 дн)' },
    { days: 90, label: '3 месяца (90 дн)' },
    { days: 180, label: '6 месяцев (180 дн)' },
    { days: 365, label: '1 год (365 дн)' },
  ]

  const navItems = [
    { id: "dashboard" as Tab, icon: Home, label: "Обзор" },
    { id: "users" as Tab, icon: Users, label: "Пользователи" },
    { id: "servers" as Tab, icon: Server, label: "Серверы" },
    { id: "plans" as Tab, icon: CreditCard, label: "Тарифы" },
    { id: "pterodactyl" as Tab, icon: Database, label: "Pterodactyl" },
    { id: "dedicated" as Tab, icon: HardDrive, label: "Дедики" },
    { id: "domains" as Tab, icon: Globe, label: "Домены" },
    { id: "storagebox" as Tab, icon: HardDrive, label: "StorageBox" },
    { id: "status" as Tab, icon: Activity, label: "Статус" },
    { id: "support" as Tab, icon: Headphones, label: "Поддержка" },
    { id: "smtp" as Tab, icon: Mail, label: "SMTP" },
    { id: "logs" as Tab, icon: FileText, label: "Логи" },
    { id: "notifications" as Tab, icon: Bell, label: "Уведомления" },
    { id: "settings" as Tab, icon: Settings, label: "Настройки" },
  ]

  const checkPterodactyl = async () => {
    setPterodactylConnected(null)
    setPterodactylError(null)
    try {
      const res = await fetch('/api/admin/pterodactyl/test')
      const data = await res.json()
      setPterodactylConnected(data.connected)
      if (!data.connected && data.error) {
        setPterodactylError(data.error)
        notify.error('Pterodactyl: ' + data.error)
      } else if (data.connected) {
        notify.success('Pterodactyl подключён!')
      }
    } catch (e) { 
      setPterodactylConnected(false)
      setPterodactylError(String(e))
      notify.error('Ошибка проверки: ' + e)
    }
  }

  const syncPterodactyl = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/admin/pterodactyl/sync', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        notify.success(`Синхронизировано: ${data.synced.eggs.total} ядер, ${data.synced.nodes.total} нод`)
        loadEggs(); loadNodes()
        fetch('/api/admin/status/sync', { method: 'POST' }).then(() => loadServiceStatuses()).catch(() => {})
      } else notify.error('Ошибка: ' + (data.error || 'Unknown'))
    } catch (e) { notify.error('Ошибка синхронизации: ' + e) }
    setSyncing(false)
  }

  const loadUsers = async () => { try { const r = await fetch('/api/admin/users'); const d = await r.json(); if (Array.isArray(d)) { setUsers(d); return true } } catch {} return false }
  const loadPlans = async () => {
    try {
      const r = await fetch('/api/admin/plans')
      const d = await r.json()
      const list = Array.isArray(d) ? d : Array.isArray(d?.plans) ? d.plans : null
      if (list) {
        setPlans([...list].sort((a: Plan, b: Plan) => a.sortOrder - b.sortOrder))
        return true
      }
    } catch {}
    return false
  }
  const loadServers = async () => {
    try {
      const r = await fetch('/api/admin/servers', { cache: 'no-store' })
      if (!r.ok) {
        console.error('loadServers failed:', r.status)
        try { notify.error('Не удалось обновить список серверов (' + r.status + ')') } catch {}
        return false
      }
      const d = await r.json()
      if (Array.isArray(d)) { setServers(d); return true }
      console.error('loadServers: unexpected response shape', d)
      try { notify.error('Не удалось обновить список серверов') } catch {}
      return false
    } catch (e) {
      console.error('loadServers error:', e)
      try { notify.error('Ошибка обновления списка серверов') } catch {}
      return false
    }
  }
  const loadEggs = async () => { try { const r = await fetch('/api/admin/eggs'); const d = await r.json(); if (Array.isArray(d)) { setEggs(d); return true } } catch {} return false }
  const loadNodes = async () => { try { const r = await fetch('/api/admin/nodes'); const d = await r.json(); if (Array.isArray(d)) { setNodes(d); return true } } catch {} return false }
  const loadPromos = async () => { try { const r = await fetch('/api/admin/promos'); if (r.ok) { const d = await r.json(); setPromos(Array.isArray(d) ? d : []); return true } } catch {} return false }
  const loadGlobalDiscount = async () => { try { const r = await fetch('/api/admin/settings'); if (r.ok) { const d = await r.json(); const disc = d.find((s: { key: string }) => s.key === 'globalDiscount'); setGlobalDiscount(disc ? parseFloat(disc.value) : 0); const snow = d.find((s: { key: string }) => s.key === 'snowEnabled'); setSnowEnabled(snow?.value === 'true'); const maintenance = d.find((s: { key: string }) => s.key === 'maintenanceMode'); setMaintenanceMode(maintenance?.value === 'true'); const serverDisabled = d.find((s: { key: string }) => s.key === 'serverCreationDisabled'); setServerCreationDisabled(serverDisabled?.value === 'true'); const coreLimit = d.find((s: { key: string }) => s.key === 'vdsCoreLimit'); setVdsCoreLimit(coreLimit ? parseInt(coreLimit.value) : 100); return true } } catch {} return false }
  const loadServiceStatuses = async () => { try { const r = await fetch('/api/admin/status'); if (r.ok) { const d = await r.json(); setServiceStatuses(Array.isArray(d) ? d : []); return true } } catch {} return false }
  const initServiceStatuses = async () => { try { await fetch('/api/admin/status/init', { method: 'POST' }); await loadServiceStatuses() } catch {} }
  const checkAllStatuses = async () => { setCheckingStatuses(true); try { const r = await fetch('/api/admin/status/check', { method: 'POST' }); if (r.ok) { await loadServiceStatuses(); notify.success('Статусы проверены') } } catch { notify.error('Ошибка проверки') } setCheckingStatuses(false) }
  const syncStatuses = async () => { setSyncingStatuses(true); try { const r = await fetch('/api/admin/status/sync', { method: 'POST' }); if (r.ok) { const d = await r.json(); await loadServiceStatuses(); notify.success(`Синхронизировано: ${d.count} статусов`) } else { notify.error('Ошибка синхронизации') } } catch { notify.error('Ошибка синхронизации') } setSyncingStatuses(false) }

  // Автосинхронизация и проверка статусов каждые 8 секунд при открытой вкладке "Статус"
  useEffect(() => {
    if (activeTab === "promos") loadPromos()
    if (activeTab === "plans") loadPlans()
    if (activeTab !== "status") return
    loadServiceStatuses()

    const interval = setInterval(async () => {
      try {
        await fetch('/api/admin/status/check', { method: 'POST' })
        await loadServiceStatuses()
      } catch {}
    }, 8000)

    return () => clearInterval(interval)
  }, [activeTab])

  // VMManager functions
  const checkVmManager = async () => {
    setVmConnected(null)
    setVmError(null)
    try {
      const res = await fetch('/api/admin/vmmanager/test')
      const data = await res.json()
      setVmConnected(data.connected)
      if (!data.connected && data.error) {
        setVmError(data.error)
        notify.error('VMManager: ' + data.error)
      } else if (data.connected) {
        notify.success('VMManager подключён!')
      }
    } catch (e) {
      setVmConnected(false)
      setVmError(String(e))
      notify.error('Ошибка проверки VMManager: ' + e)
    }
  }

  const syncVmManager = async () => {
    setVmSyncing(true)
    try {
      const res = await fetch('/api/admin/vmmanager/sync', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        console.log('[Admin] VMManager sync data:', data.data)
        
        const hosts = Array.isArray(data.data?.hosts) ? data.data.hosts : []
        const nodes = Array.isArray(data.data?.nodes) ? data.data.nodes : []
        const osImages = Array.isArray(data.data?.osImages) ? data.data.osImages : []
        
        console.log('[Admin] Sync setting hosts:', hosts.length)
        console.log('[Admin] Sync setting nodes:', nodes.length)
        console.log('[Admin] Sync setting osImages:', osImages.length)
        
        setVmHosts(hosts)
        setVmNodes(nodes)
        setVmOsImages(osImages)
        notify.success(`Синхронизировано: ${data.synced?.hosts || 0} серверов, ${data.synced?.nodes || 0} нод, ${data.synced?.osImages || 0} ОС`)
      } else {
        notify.error('Ошибка: ' + (data.error || 'Unknown'))
      }
    } catch (e) {
      notify.error('Ошибка синхронизации: ' + e)
    }
    setVmSyncing(false)
  }

  const loadVmHosts = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager')
      if (r.ok) {
        const d = await r.json()
        const hosts = Array.isArray(d.hosts) ? d.hosts : []
        
        // Логирование для отладки дисков
        if (hosts.length > 0) {
          console.log('[Admin] VDS Hosts disk data:', hosts.map((h: any) => ({
            id: h.id,
            name: h.name,
            disk: h.disk,
            diskInGB: h.disk ? Math.round(h.disk / 1024) : 0
          })))
        }
        
        setVmHosts(hosts)
        setVmExpiredCount(typeof d.expiredCount === 'number' ? d.expiredCount : 0)
      } else {
        // При ошибке не сбрасываем данные, но логируем
        console.error('[Admin] Failed to load VM hosts:', r.status)
      }
    } catch (e) {
      console.error('[Admin] Error loading VM hosts:', e)
    }
  }

  const loadVmRentals = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager/rentals')
      if (r.ok) {
        const d = await r.json()
        setVmRentals(Array.isArray(d) ? d : [])
      }
    } catch (e) {
      console.error('[Admin] Error loading VM rentals:', e)
    }
  }

  const loadVmNodes = async () => {
    try {
      console.log('[Admin] Loading VM nodes...')
      const r = await fetch('/api/admin/vmmanager/nodes')
      console.log('[Admin] VM nodes response status:', r.status)
      
      if (r.ok) {
        const d = await r.json()
        console.log('[Admin] VM nodes response data:', d)
        console.log('[Admin] VM nodes is array:', Array.isArray(d))
        console.log('[Admin] VM nodes length:', Array.isArray(d) ? d.length : 'not array')
        
        const nodes = Array.isArray(d) ? d : []
        setVmNodes(nodes)
        console.log('[Admin] Set VM nodes:', nodes.length, 'nodes')
        
        // Additional debug: log each node
        nodes.forEach((node: any, index: number) => {
          console.log(`[Admin] Node ${index + 1}:`, {
            id: node.id,
            name: node.name,
            cluster: node.cluster,
            is_active: node.is_active
          })
        })
        
        return true
      } else {
        const errorData = await r.text()
        console.error('[Admin] VM nodes API error:', r.status, errorData)
        setVmNodes([])
        return false
      }
    } catch (e) {
      console.error('[Admin] Error loading VM nodes:', e)
      setVmNodes([])
      return false
    }
  }

  const loadVmOsImages = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager/os-images')
      if (r.ok) {
        const d = await r.json()
        setVmOsImages(Array.isArray(d) ? d : [])
      }
    } catch (e) {
      console.error('[Admin] Error loading VM OS images:', e)
    }
  }

  const loadVmClusters = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager/clusters')
      if (r.ok) {
        const d = await r.json()
        setVmClusters(Array.isArray(d) ? d : [])
      }
    } catch (e) {
      console.error('[Admin] Error loading VM clusters:', e)
    }
  }

  const loadVmPresets = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager/presets')
      if (r.ok) {
        const d = await r.json()
        setVmPresets(Array.isArray(d) ? d : [])
      }
    } catch (e) {
      console.error('[Admin] Error loading VM presets:', e)
    }
  }

  const loadVmIpPools = async () => {
    try {
      const r = await fetch('/api/admin/vmmanager/ip-pools')
      if (r.ok) {
        const d = await r.json()
        setVmIpPools(Array.isArray(d) ? d : [])
      } else {
        // IP pools могут быть недоступны из-за прав - это нормально
        console.log('[Admin] IP pools not available (may require admin rights in VMManager)')
        setVmIpPools([])
      }
    } catch (e) {
      console.log('[Admin] IP pools not available:', e)
      setVmIpPools([])
    }
  }

  const loadDiscordWebhook = async () => {
    try {
      const r = await fetch('/api/admin/settings')
      if (r.ok) {
        const d = await r.json()
        const webhook = d.find((s: { key: string }) => s.key === 'discordWebhook')
        setDiscordWebhook(webhook?.value || '')
      }
    } catch {}
  }

  const saveDiscordWebhook = async (url: string) => {
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'discordWebhook', value: url })
      })
      if (r.ok) {
        notify.success('Discord Webhook saved')
      }
    } catch {}
  }

  const vmServerAction = async (hostId: number, action: string, reason?: string) => {
    if (action === 'delete' && !confirm('Удалить VDS сервер? Это действие необратимо.')) return
    if (action === 'ban' && !reason) {
      reason = prompt('Введите причину блокировки:') || undefined
      if (!reason) return
    }
    
    setVmActionLoading(hostId)
    try {
      const r = await fetch('/api/admin/vmmanager', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, hostId, reason })
      })
      const d = await r.json()
      if (r.ok) {
        notify.success(d.message || 'Действие выполнено')
        // Небольшая задержка для синхронизации данных
        setTimeout(() => {
          loadVmHosts()
          loadVmRentals()
        }, 500)
      } else {
        notify.error(d.error || 'Ошибка')
      }
    } catch (e) {
      notify.error('Ошибка: ' + e)
    }
    setVmActionLoading(null)
  }

  const processExpiredRentals = async () => {
    if (!confirm('Приостановить все серверы с истёкшей арендой?')) return
    try {
      const r = await fetch('/api/admin/vmmanager/expired', { method: 'POST' })
      const d = await r.json()
      if (r.ok) {
        notify.success(d.message)
        loadVmHosts()
        loadVmRentals()
      } else {
        notify.error(d.error || 'Ошибка')
      }
    } catch (e) {
      notify.error('Ошибка: ' + e)
    }
  }

  // SMTP functions
  const loadSmtpSettings = async () => {
    try {
      const r = await fetch('/api/admin/smtp')
      if (r.ok) {
        const d = await r.json()
        setSmtpSettings({
          host: d.host || '',
          port: d.port || '2525',
          user: d.user || '',
          password: d.password || '',
          from: d.from || '',
          secure: d.secure === 'true',
        })
      }
    } catch {}
  }

  const saveSmtpSettings = async () => {
    setSmtpSaving(true)
    try {
      const r = await fetch('/api/admin/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(smtpSettings),
      })
      if (r.ok) {
        notify.success('SMTP настройки сохранены')
      } else {
        notify.error('Ошибка сохранения')
      }
    } catch {
      notify.error('Ошибка сохранения')
    }
    setSmtpSaving(false)
  }

  const testSmtp = async () => {
    if (!smtpTestEmail) {
      notify.error('Введите email для теста')
      return
    }
    setSmtpTesting(true)
    try {
      const r = await fetch('/api/admin/smtp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testEmail: smtpTestEmail }),
      })
      const d = await r.json()
      if (r.ok) {
        notify.success('Тестовое письмо отправлено!')
      } else {
        notify.error(d.error || 'Ошибка отправки')
      }
    } catch {
      notify.error('Ошибка отправки')
    }
    setSmtpTesting(false)
  }

  const [planCategoryFilter, setPlanCategoryFilter] = useState<string>("ALL")
  const [categoriesConfig, setCategoriesConfig] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([])
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [editingCategoryList, setEditingCategoryList] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([])
  const [newCatName, setNewCatName] = useState('')
  const [newCatKey, setNewCatKey] = useState('')

  const loadCategoriesConfig = async () => {
    try {
      const res = await fetch('/api/admin/categories')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.categories)) {
          setCategoriesConfig(data.categories)
        }
      }
    } catch {}
  }

  const saveCategoriesConfig = async (newConfig: Array<{ key: string; name: string; visible: boolean; order: number }>) => {
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'planCategories', value: JSON.stringify(newConfig) })
      })
      if (res.ok) {
        setCategoriesConfig(newConfig)
        setShowCategoryModal(false)
        notify.success('Категории успешно сохранены')
      } else {
        notify.error('Ошибка сохранения категорий')
      }
    } catch {
      notify.error('Ошибка сети')
    }
  }

  const togglePlanActive = async (plan: Plan) => {
    try {
      const res = await fetch('/api/admin/plans', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: plan.id, isActive: !plan.isActive }),
      })
      if (res.ok) {
        notify.success(plan.isActive ? 'Тариф скрыт' : 'Тариф включён')
        loadPlans()
      } else {
        const d = await res.json()
        notify.error(d.error || 'Ошибка изменения статуса тарифа')
      }
    } catch {
      notify.error('Ошибка сети')
    }
  }

  const toggleNodeActive = async (node: Node) => {
    try {
      const res = await fetch('/api/admin/nodes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: node.id, isActive: !node.isActive }),
      })
      if (res.ok) {
        notify.success(node.isActive ? 'Локация/узел скрыт' : 'Локация/узел включён')
        loadNodes()
      } else {
        const d = await res.json()
        notify.error(d.error || 'Ошибка изменения статуса ноды')
      }
    } catch {
      notify.error('Ошибка сети')
    }
  }

  const refreshAllData = async () => {
    try {
      const results = await Promise.all([loadUsers(), loadServers(), loadPlans(), loadEggs(), loadNodes()])
      const successCount = results.filter(r => r).length
      if (successCount === results.length) {
        notify.success(`Все данные обновлены (${successCount}/${results.length})`)
      } else {
        notify.success(`Обновлено ${successCount}/${results.length} источников`)
      }
    } catch {
      notify.error('Ошибка при обновлении данных')
    }
  }

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me')
        if (!res.ok) {
          setIsAuthorized(false)
          router.push('/client')
          return
        }
        const data = await res.json()
        const role = data.user?.role
        if (!isStaffRole(role)) {
          setIsAuthorized(false)
          router.push('/client')
          return
        }
        setAdminRole(role)
        setIsAuthorized(true)

        if (role === 'SUPPORT') {
          setActiveTab('support')
          return
        }

        checkPterodactyl(); loadUsers(); loadPlans(); loadCategoriesConfig(); loadServers(); loadEggs(); loadNodes(); loadPromos(); loadGlobalDiscount(); initServiceStatuses(); loadSmtpSettings(); checkVmManager(); loadVmHosts(); loadVmRentals(); loadVmNodes(); loadVmOsImages(); loadVmClusters(); loadVmPresets(); loadVmIpPools(); loadVdsCurrentCores(); loadDiscordWebhook()
      } catch {
        setIsAuthorized(false)
        router.push('/client')
      }
    }
    checkAuth()
  }, [router])

  const deleteUser = async (userId: string) => {
    if (!confirm('Удалить пользователя? Это действие необратимо.')) return
    try {
      const r = await fetch('/api/admin/users', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId }) })
      if (r.ok) { loadUsers(); notify.success('Пользователь удалён') }
      else { const d = await r.json(); notify.error(d.error || 'Ошибка при удалении') }
    } catch { notify.error('Ошибка при удалении') }
  }

  const toggleUserBan = async (user: User) => {
    const next = !user.isBanned
    let reason = user.banReason || ''

    if (next) {
      const input = prompt(`Причина блокировки ${user.email}:`, reason)
      if (input === null) return
      reason = input.trim()
      if (!confirm(`Заблокировать пользователя ${user.email}? Он не сможет войти в аккаунт.`)) return
    } else {
      if (!confirm(`Разблокировать пользователя ${user.email}?`)) return
    }

    try {
      const r = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, isBanned: next, banReason: next ? reason : null }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        notify.success(next ? 'Пользователь заблокирован' : 'Пользователь разблокирован')
        await loadUsers()
      } else {
        notify.error(d.error || 'Не удалось изменить блокировку')
      }
    } catch {
      notify.error('Ошибка сети')
    }
  }

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < 12; i++) password += chars.charAt(Math.floor(Math.random() * chars.length))
    return password
  }

  const handleEditUserOpen = (user: User) => {
    setEditingUser(user)
    setEditingUserForm({ name: user.name || '', email: user.email, newPassword: '', balance: user.balance, role: user.role })
  }

  const handleSaveUser = async () => {
    if (!editingUser) return
    try {
      const updateData: any = {}
      if (editingUserForm.name !== editingUser.name) updateData.name = editingUserForm.name
      if (editingUserForm.email !== editingUser.email) updateData.email = editingUserForm.email
      if (editingUserForm.newPassword) updateData.password = editingUserForm.newPassword
      if (editingUserForm.balance !== editingUser.balance) updateData.balance = editingUserForm.balance
      if (adminRole === 'ADMIN' && editingUserForm.role !== editingUser.role) updateData.role = editingUserForm.role
      
      if (Object.keys(updateData).length === 0) {
        notify.error('Нет изменений')
        return
      }
      
      const r = await fetch('/api/admin/users', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: editingUser.id, ...updateData }) })
      if (r.ok) { 
        loadUsers()
        setEditingUser(null)
        setEditingUserForm({ name: '', email: '', newPassword: '', balance: 0, role: 'USER' })
        notify.success('Пользователь обновлён')
      } else {
        const d = await r.json()
        notify.error(d.error || 'Ошибка при обновлении')
      }
    } catch { notify.error('Ошибка при обновлении') }
  }

  const verifyUserEmail = async (userId: string) => {
    if (!confirm('Верифицировать email пользователя?')) return
    try {
      const r = await fetch('/api/admin/users', { 
        method: 'PATCH', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ userId, emailVerified: true }) 
      })
      if (r.ok) { 
        loadUsers()
        notify.success('Email верифицирован')
      } else {
        const d = await r.json()
        notify.error(d.error || 'Ошибка при верификации')
      }
    } catch { notify.error('Ошибка при верификации') }
  }

  const savePlan = async (plan: Partial<Plan> & { id?: string; allowedEggIds?: string[] }) => {
    try {
      const r = await fetch('/api/admin/plans', { method: plan.id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(plan) })
      if (r.ok) { loadPlans(); setEditingPlan(null); setShowNewPlan(false); notify.success(plan.id ? 'План обновлён' : 'План создан') }
    } catch {}
  }


  const deletePlan = async (id: string) => {
    if (!confirm('Удалить тариф?')) return
    try { const r = await fetch(`/api/admin/plans?id=${id}`, { method: 'DELETE' }); const d = await r.json(); if (r.ok) { loadPlans(); notify.success('План удалён') } else notify.error(d.error) } catch {}
  }

  // Админ видит оставшиеся дни и может продлить сервер (добавить дни / задать дату).
  const renewServer = async (serverId: string, name: string, currentExpiresAt: string | null) => {
    const current = currentExpiresAt ? new Date(currentExpiresAt) : null
    const hint = current && current.getTime() > Date.now()
      ? `Сейчас истекает ${current.toISOString().slice(0, 10)} (осталось ${Math.ceil((current.getTime() - Date.now()) / 86400000)} дн.).`
      : 'Сервер не активен / без даты.'
    const answer = window.prompt(
      `Продлить сервер "${name}".\n${hint}\n\nСколько дней добавить? (число; можно отрицательное; или введите дату ГГГГ-ММ-ДД)`,
      '30'
    )
    if (answer === null) return
    const trimmed = answer.trim()
    let newExpiresAt: Date
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      newExpiresAt = new Date(trimmed + 'T23:59:59.000Z')
      if (isNaN(newExpiresAt.getTime())) { try { notify.error('Неверная дата') } catch {}; return }
    } else {
      const addDays = parseInt(trimmed, 10)
      if (isNaN(addDays)) { try { notify.error('Введите число дней или дату') } catch {}; return }
      const base = current && current.getTime() > Date.now() ? current.getTime() : Date.now()
      newExpiresAt = new Date(base + addDays * 86400000)
    }
    try {
      const r = await fetch('/api/admin/servers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: serverId, expiresAt: newExpiresAt.toISOString() })
      })
      if (r.ok) {
        await loadServers()
        try { notify.success(`Сервер "${name}" продлён до ${newExpiresAt.toISOString().slice(0, 10)}`) } catch {}
      } else {
        const d = await r.json().catch(() => ({}))
        try { notify.error('Не удалось продлить: ' + (d.error || r.status)) } catch {}
      }
    } catch (e) {
      console.error('renewServer error:', e)
      try { notify.error('Ошибка продления сервера') } catch {}
    }
  }

  // Выдать тариф пользователю без оплаты.
  // VDS без пресета VMManager6 — берётся готовый сервер со склада.
  const grantPlanToUser = async () => {
    if (!grantUser || !grantPlanId) { notify.error('Выберите тариф'); return }
    setGrantLoading(true)
    try {
      const r = await fetch('/api/admin/servers/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: grantUser.id,
          planId: grantPlanId,
          days: parseInt(grantDays, 10) || 30,
          name: grantName.trim() || undefined,
        }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        notify.success(d.message || 'Тариф выдан')
        setGrantUser(null)
        setGrantPlanId('')
        setGrantName('')
        setGrantDays('30')
        await loadServers()
        await loadUsers()
      } else {
        notify.error(d.error || d.message || 'Не удалось выдать тариф')
      }
    } catch (e) {
      console.error('grantPlanToUser error:', e)
      notify.error('Ошибка сети')
    } finally {
      setGrantLoading(false)
    }
  }

  const serverAction = async (serverId: string, action: string, force: boolean = false) => {
    if (action === 'delete' && !confirm('Удалить сервер (пометить как удалённый и отключить)?')) return
    if (action === 'force_delete' && !confirm('Полностью и навсегда удалить этот сервер из базы данных биллинга?')) return
    if (action === 'purge_deleted' && !confirm('Вы уверены, что хотите навсегда удалить ВСЕ серверы со статусом "Удален" из базы данных биллинга?')) return
    try {
      const r = await fetch('/api/admin/servers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ serverId, action, force }) })
      const d = await r.json()
      if (r.ok) { 
        loadServers()
        notify.success(
          action === 'suspend' 
            ? 'Сервер приостановлен' 
            : action === 'unsuspend' 
            ? 'Сервер возобновлён' 
            : action === 'sync_pterodactyl'
            ? (d.message || 'Синхронизировано с Pterodactyl')
            : action === 'purge_deleted'
            ? (d.message || 'Удалённые серверы очищены из БД')
            : action === 'force_delete'
            ? 'Сервер полностью удалён из базы данных'
            : 'Сервер удалён'
        ) 
      }
      else { notify.error(d.error || 'Ошибка действия') }
    } catch {
      notify.error('Ошибка сети при выполнении действия')
    }
  }

  const handleTransferServer = async (serverId: string, targetNodeId: string) => {
    if (!targetNodeId) {
      notify.error('Выберите целевую ноду для переноса')
      return
    }
    setTransferLoading(true)
    try {
      const r = await fetch('/api/admin/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'transfer', serverId, targetNodeId }),
      })
      const d = await r.json()
      if (r.ok) {
        notify.success(d.message || 'Перенос сервера запущен')
        setTransferModalServer(null)
        setTransferTargetNodeId('')
        loadServers()
      } else {
        notify.error(d.error || 'Ошибка при переносе сервера')
      }
    } catch {
      notify.error('Ошибка сети при переносе сервера')
    } finally {
      setTransferLoading(false)
    }
  }

  const handleBulkTransfer = async () => {
    if (!bulkTargetNodeId) {
      notify.error('Выберите целевую ноду для переноса')
      return
    }
    if (bulkSelectedServerIds.length === 0) {
      notify.error('Выберите хотя бы один сервер для переноса')
      return
    }
    const targetNodeObj = nodes.find(n => n.id === bulkTargetNodeId)
    const targetName = targetNodeObj?.name || 'целевую ноду'
    if (!confirm(`Запустить перенос ${bulkSelectedServerIds.length} серверов на ноду "${targetName}"?`)) {
      return
    }
    setBulkTransferLoading(true)
    try {
      const r = await fetch('/api/admin/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk_transfer',
          targetNodeId: bulkTargetNodeId,
          serverIds: bulkSelectedServerIds,
        }),
      })
      const d = await r.json()
      if (r.ok) {
        notify.success(d.message || `Успешно перенесено ${d.migrated || 0} серверов на ноду "${targetName}"`)
        setBulkTransferModalOpen(false)
        setBulkSelectedServerIds([])
        loadServers()
      } else {
        notify.error(d.error || 'Ошибка при массовом переносе')
      }
    } catch {
      notify.error('Ошибка сети при массовом переносе')
    } finally {
      setBulkTransferLoading(false)
    }
  }

  const deleteNode = async (id: string, force: boolean = false) => {
    const node = nodes.find(n => n.id === id)
    if (!node) return
    
    if (node._count.servers > 0 && !force) {
      if (!confirm(`На узле ${node._count.servers} серверов. Удалить узел и пометить все сервера как удалённые?`)) return
      force = true
    } else if (!confirm(`Удалить узел "${node.name}"?`)) return
    
    try {
      const r = await fetch(`/api/admin/nodes?id=${id}&force=${force}`, { method: 'DELETE' })
      const d = await r.json()
      if (r.ok) { 
        loadNodes()
        loadServers()
        notify.success(d.message || 'Узел удалён') 
      } else { 
        notify.error(d.error || 'Ошибка при удалении') 
      }
    } catch { notify.error('Ошибка при удалении узла') }
  }

  const updateNode = async (id: string, data: any) => {
    try { const r = await fetch('/api/admin/nodes', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...data }) }); if (r.ok) { loadNodes(); setEditingNode(null); notify.success('Нода обновлена') } } catch {}
  }

  const toggleEgg = async (id: string, isActive: boolean) => {
    try { await fetch('/api/admin/eggs', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, isActive }) }); loadEggs(); notify.success(isActive ? 'Ядро активировано' : 'Ядро деактивировано') } catch {}
  }

  const savePromo = async (promo: Partial<PromoCode>) => {
    try { const r = await fetch('/api/admin/promos', { method: promo.id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(promo) }); if (r.ok) { loadPromos(); setShowNewPromo(false); setEditingPromo(null); notify.success(promo.id ? 'Промокод обновлён' : 'Промокод создан') } else { const d = await r.json(); notify.error(d.error || 'Ошибка') } } catch {}
  }

  const deletePromo = async (id: string) => {
    if (!confirm('Удалить промокод?')) return
    try { const r = await fetch(`/api/admin/promos?id=${id}`, { method: 'DELETE' }); if (r.ok) { loadPromos(); notify.success('Промокод удалён') } } catch {}
  }

  const saveGlobalDiscount = async (discount: number) => {
    try { const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'globalDiscount', value: discount.toString() }) }); if (r.ok) { setGlobalDiscount(discount); notify.success('Скидка сохранена') } } catch {}
  }

  const saveSnowEnabled = async (enabled: boolean) => {
    try { const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'snowEnabled', value: enabled.toString() }) }); if (r.ok) { setSnowEnabled(enabled); notify.success(enabled ? 'Снег включён' : 'Снег выключен') } } catch {}
  }

  const saveMaintenanceMode = async (enabled: boolean) => {
    try { const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'maintenanceMode', value: enabled.toString() }) }); if (r.ok) { setMaintenanceMode(enabled); notify.success(enabled ? 'Технические работы включены' : 'Технические работы выключены') } } catch {}
  }

  const saveServerCreationDisabled = async (disabled: boolean) => {
    try { const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'serverCreationDisabled', value: disabled.toString() }) }); if (r.ok) { setServerCreationDisabled(disabled); notify.success(disabled ? 'Создание серверов отключено' : 'Создание серверов включено') } } catch {}
  }

  const saveVdsCoreLimit = async (limit: number) => {
    try { const r = await fetch('/api/admin/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: 'vdsCoreLimit', value: limit.toString() }) }); if (r.ok) { setVdsCoreLimit(limit); notify.success('Лимит ядер VDS сохранён') } } catch {}
  }

  const loadVdsCurrentCores = async () => {
    try { const r = await fetch('/api/admin/vmmanager/cores'); if (r.ok) { const d = await r.json(); setVdsCurrentCores(d.totalCores || 0) } } catch {}
  }

  const formatBytes = (mb: number) => {
    if (mb >= 1024) {
      const gb = mb / 1024
      return Number.isInteger(gb) ? `${gb} GB` : `${gb.toFixed(1)} GB`
    }
    return `${mb} MB`
  }
  const statusColors: Record<string, string> = { 
    PENDING: 'bg-amber-500/20 text-amber-500', 
    INSTALLING: 'bg-amber-500/20 text-amber-500', 
    ACTIVE: 'bg-emerald-500/20 text-emerald-500', 
    SUSPENDED: 'bg-amber-500/20 text-amber-500', 
    OFF: 'bg-red-500/20 text-red-500',
    RESTARTING: 'bg-blue-500/20 text-blue-500',
    DELETED: 'bg-gray-500/20 text-muted-foreground' 
  }
  const statusLabels: Record<string, string> = {
    PENDING: 'Ожидание',
    INSTALLING: 'Установка',
    ACTIVE: 'Онлайн',
    SUSPENDED: 'Отключен',
    OFF: 'Выключен',
    RESTARTING: 'Перезагружается',
    DELETED: 'Удален'
  }
  const activeServers = servers.filter(s => s.status !== 'DELETED').length
  const totalRevenue = servers.filter(s => s.status === 'ACTIVE').reduce((acc, s) => acc + s.plan.price, 0)
  const filteredUsers = users.filter(u => !searchQuery || u.email.toLowerCase().includes(searchQuery.toLowerCase()) || u.name?.toLowerCase().includes(searchQuery.toLowerCase()))
  const USERS_PER_PAGE = 20
  const usersPageCount = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE))
  const safeUsersPage = Math.min(usersPage, usersPageCount)
  const pagedUsers = filteredUsers.slice((safeUsersPage - 1) * USERS_PER_PAGE, safeUsersPage * USERS_PER_PAGE)

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Проверка доступа...</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        role={adminRole}
      />

      {/* Основной контент */}
      <main className="lg:pl-72 min-w-0 min-h-screen pb-12">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">Обзор</h1>
                <p className="text-muted-foreground">Пользователи • Серверы • Тарифы • Ежемесячно</p>
              </div>
              <button 
                onClick={refreshAllData}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-foreground hover:bg-accent/80 transition-colors"
              >
                <RefreshCw className="size-4" />
                Обновить
              </button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="relative size-40 mb-3">
                  <svg className="size-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-border" />
                    <circle 
                      cx="60" 
                      cy="60" 
                      r="54" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="6" 
                      strokeDasharray={`${(users.length / 1000) * 339.29} 339.29`}
                      className="text-blue-500 transition-all duration-500"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Users className="size-5 text-blue-500 mb-1" />
                    <p className="text-2xl font-black text-foreground">{users.length}</p>
                    <p className="text-xs font-bold text-blue-500">{Math.min(Math.round((users.length / 1000) * 100), 100)}%</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">пользователей</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="relative size-40 mb-3">
                  <svg className="size-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-border" />
                    <circle 
                      cx="60" 
                      cy="60" 
                      r="54" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="6" 
                      strokeDasharray={`${(activeServers / 500) * 339.29} 339.29`}
                      className="text-emerald-500 transition-all duration-500"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Server className="size-5 text-emerald-500 mb-1" />
                    <p className="text-2xl font-black text-foreground">{activeServers}</p>
                    <p className="text-xs font-bold text-emerald-500">{Math.min(Math.round((activeServers / 500) * 100), 100)}%</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">серверов</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="relative size-40 mb-3">
                  <svg className="size-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-border" />
                    <circle 
                      cx="60" 
                      cy="60" 
                      r="54" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="6" 
                      strokeDasharray={`${(plans.filter(p => p.isActive).length / 50) * 339.29} 339.29`}
                      className="text-violet-500 transition-all duration-500"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <CreditCard className="size-5 text-violet-500 mb-1" />
                    <p className="text-2xl font-black text-foreground">{plans.filter(p => p.isActive).length}</p>
                    <p className="text-xs font-bold text-violet-500">{Math.min(Math.round((plans.filter(p => p.isActive).length / 50) * 100), 100)}%</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">тарифов</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm flex flex-col items-center justify-center">
                <div className="relative size-40 mb-3">
                  <svg className="size-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-border" />
                    <circle 
                      cx="60" 
                      cy="60" 
                      r="54" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="6" 
                      strokeDasharray={`${Math.min((totalRevenue / 100000) * 339.29, 339.29)} 339.29`}
                      className="text-amber-500 transition-all duration-500"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Wallet className="size-5 text-amber-500 mb-1" />
                    <p className="text-2xl font-black text-foreground">{(totalRevenue / 1000).toFixed(0)}K</p>
                    <p className="text-xs font-bold text-amber-500">{Math.min(Math.round((totalRevenue / 100000) * 100), 100)}%</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">ежемесячно</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Платящих клиентов</span>
                  <Users className="size-4 text-blue-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{users.filter(u => u._count.servers > 0).length}</p>
                <p className="text-xs text-muted-foreground mt-1">{Math.round((users.filter(u => u._count.servers > 0).length / users.length) * 100)}% от всех</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Всего выручка</span>
                  <Wallet className="size-4 text-amber-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{(totalRevenue * 12).toLocaleString()} ₽</p>
                <p className="text-xs text-muted-foreground mt-1">в год</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Активных серверов</span>
                  <Server className="size-4 text-emerald-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{servers.filter(s => s.status === 'ACTIVE').length}</p>
                <p className="text-xs text-muted-foreground mt-1">{Math.round((servers.filter(s => s.status === 'ACTIVE').length / servers.filter(s => s.status !== 'DELETED').length) * 100)}% активных</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Средний тариф</span>
                  <CreditCard className="size-4 text-violet-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{servers.filter(s => s.status === 'ACTIVE').length > 0 ? Math.round(totalRevenue / servers.filter(s => s.status === 'ACTIVE').length) : 0} ₽</p>
                <p className="text-xs text-muted-foreground mt-1">в месяц</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Ядра</span>
                  <Zap className="size-4 text-yellow-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{eggs.filter(e => e.isActive).length}</p>
                <p className="text-xs text-muted-foreground mt-1">активных / {eggs.length}</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground font-medium">Ноды</span>
                  <Globe className="size-4 text-cyan-500" />
                </div>
                <p className="text-2xl font-bold text-foreground">{nodes.filter(n => n.isActive).length}</p>
                <p className="text-xs text-muted-foreground mt-1">активных / {nodes.length}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">Pterodactyl</span>
                  <Shield className="size-4 text-muted-foreground" />
                </div>
                <div className="flex items-center gap-2">
                  <div className={`size-2 rounded-full ${pterodactylConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="text-sm text-foreground">{pterodactylConnected ? 'Подключено' : 'Отключено'}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">Ожидающих серверов</span>
                  <RefreshCw className="size-4 text-muted-foreground" />
                </div>
                <p className="text-xl font-bold text-foreground">{servers.filter(s => s.status === 'PENDING' || s.status === 'INSTALLING').length}</p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">Приостановленных</span>
                  <AlertCircle className="size-4 text-muted-foreground" />
                </div>
                <p className="text-xl font-bold text-foreground">{servers.filter(s => s.status === 'SUSPENDED').length}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <h3 className="font-medium text-foreground">Последние серверы</h3>
                <button onClick={() => setActiveTab("servers")} className="text-sm text-primary hover:underline">Все →</button>
              </div>
              <div className="divide-y divide-border">
                {servers.slice(0, 5).map((server) => (
                  <div key={server.id} className="px-5 py-3 flex items-center justify-between hover:bg-accent/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-lg bg-accent flex items-center justify-center">
                        <Server className="size-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{server.name}</p>
                        <p className="text-xs text-muted-foreground">{server.user.email}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full ${statusColors[server.status]}`}>{server.status}</span>
                  </div>
                ))}
                {servers.length === 0 && <div className="px-5 py-8 text-center text-muted-foreground">Нет серверов</div>}
              </div>
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">{filteredUsers.length} пользователей</h1>
                <p className="text-sm text-muted-foreground">Всего: {users.length}</p>
              </div>
              <button onClick={() => { loadUsers(); notify.success('Список пользователей обновлён') }} className="size-9 rounded-xl bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                <RefreshCw className="size-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Поиск по email или имени..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-accent/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:bg-accent focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
            
            <div className="space-y-2">
              {pagedUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between px-4 py-3 rounded-lg border border-border bg-card/50 hover:bg-card hover:border-primary/30 transition-all group">
                  <button
                    onClick={() => setCardUser(user)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                    title="Открыть карточку клиента"
                  >
                    <div className="size-9 rounded-lg flex items-center justify-center text-muted-foreground flex-shrink-0 border border-border">
                      {['ADMIN', 'CURATOR', 'SUPPORT'].includes(user.role) ? <ShieldCheck className="size-4 text-muted-foreground" /> : <Users className="size-4 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{user.name || user.email}</p>
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        {user.isBanned && (
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 font-bold flex-shrink-0"
                            title={user.banReason || 'Пользователь заблокирован'}
                          >
                            BAN
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-4 mx-4 text-xs text-muted-foreground flex-shrink-0">
                    <div className="flex items-center gap-1">
                      <Wallet className="size-3.5 text-muted-foreground" />
                      <span className="font-medium text-foreground">{user.balance.toFixed(2)} ₽</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Server className="size-3.5 text-muted-foreground" />
                      <span className="font-medium text-foreground">{user._count.servers}</span>
                    </div>
                    {user.pterodactylId && (
                      <div className="flex items-center gap-1">
                        <Database className="size-3.5 text-muted-foreground" />
                        <span className="font-medium text-foreground">{user.pterodactylId}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1" title={user.emailVerified ? "Email подтвержден" : "Email не подтвержден"}>
                      {user.emailVerified ? (
                        <CheckCircle className="size-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="size-3.5 text-red-500" />
                      )}
                    </div>
                    <div>
                      <span className={`text-xs px-2 py-1 rounded font-medium ${
                        user.role === 'ADMIN'
                          ? 'bg-red-500/20 text-red-500'
                          : user.role === 'CURATOR'
                            ? 'bg-violet-500/20 text-violet-400'
                            : user.role === 'SUPPORT'
                              ? 'bg-sky-500/20 text-sky-400'
                              : 'bg-emerald-500/20 text-emerald-500'
                      }`}>{user.role}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => setCardUser(user)}
                      className="size-8 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
                      title="Карточка клиента"
                    >
                      <Eye className="size-4" />
                    </button>
                    <button 
                      onClick={() => setLimitsUser(user)} 
                      className="size-8 rounded-lg hover:bg-primary/20 flex items-center justify-center text-muted-foreground hover:text-primary transition-all" 
                      title="Лимиты и квоты аккаунта"
                    >
                      <Sliders className="size-4" />
                    </button>
                    <button
                      onClick={() => {
                        setGrantUser(user)
                        setGrantPlanId('')
                        setGrantDays('30')
                        setGrantName('')
                      }}
                      className="size-8 rounded-lg hover:bg-emerald-500/20 flex items-center justify-center text-card-foreground hover:text-emerald-500 transition-all"
                      title="Выдать тариф"
                    >
                      <Gift className="size-4" />
                    </button>
                    {(adminRole === 'ADMIN' || user.role === 'USER') && (
                      <button onClick={() => handleEditUserOpen(user)} className="size-8 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-all" title="Редактировать">
                        <Edit className="size-4" />
                      </button>
                    )}
                    {!user.emailVerified && (
                      <button onClick={() => verifyUserEmail(user.id)} className="size-8 rounded-lg hover:bg-emerald-500/20 flex items-center justify-center text-card-foreground hover:text-emerald-500 transition-all" title="Верифицировать email">
                        <Mail className="size-4" />
                      </button>
                    )}
                    {user.role !== 'ADMIN' && (adminRole === 'ADMIN' || user.role === 'USER') && (
                      <button
                        onClick={() => toggleUserBan(user)}
                        className={`size-8 rounded-lg flex items-center justify-center transition-all ${user.isBanned ? 'hover:bg-emerald-500/20 text-emerald-500' : 'hover:bg-red-500/20 text-muted-foreground hover:text-red-500'}`}
                        title={user.isBanned ? 'Разблокировать' : 'Заблокировать'}
                      >
                        {user.isBanned ? <ShieldCheck className="size-4" /> : <Ban className="size-4" />}
                      </button>
                    )}
                    {(adminRole === 'ADMIN' || user.role === 'USER') && (
                      <button onClick={() => deleteUser(user.id)} className="size-8 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-card-foreground hover:text-red-500 transition-all" title="Удалить">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {filteredUsers.length === 0 && (
              <div className="rounded-2xl border border-border/80 bg-card/80 px-5 py-12 text-center text-muted-foreground">
                <Users className="size-12 mx-auto mb-3 opacity-50" />
                <p>Пользователи не найдены</p>
              </div>
            )}

            {filteredUsers.length > 0 && usersPageCount > 1 && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <p className="text-xs text-muted-foreground">
                  Страница {safeUsersPage} из {usersPageCount} • показано {pagedUsers.length} из {filteredUsers.length}
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                    disabled={safeUsersPage <= 1}
                    className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-accent disabled:opacity-40 transition-all"
                  >
                    Назад
                  </button>
                  {Array.from({ length: usersPageCount }, (_, i) => i + 1)
                    .filter((page) => page === 1 || page === usersPageCount || Math.abs(page - safeUsersPage) <= 2)
                    .map((page, index, list) => (
                      <span key={page} className="flex items-center gap-1.5">
                        {index > 0 && page - list[index - 1] > 1 && (
                          <span className="text-xs text-muted-foreground px-1">…</span>
                        )}
                        <button
                          onClick={() => setUsersPage(page)}
                          className={`size-7 rounded-lg text-xs font-semibold transition-all ${
                            page === safeUsersPage
                              ? "bg-foreground text-background"
                              : "border border-border bg-card text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    ))}
                  <button
                    onClick={() => setUsersPage((p) => Math.min(usersPageCount, p + 1))}
                    disabled={safeUsersPage >= usersPageCount}
                    className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-accent disabled:opacity-40 transition-all"
                  >
                    Вперёд
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "servers" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">{activeServers} серверов</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Активных: {activeServers} • Всего записей в БД: {servers.length}
                  {servers.some(s => s.status === 'DELETED') && (
                    <span className="text-amber-500 font-medium"> • В архиве удалённых: {servers.filter(s => s.status === 'DELETED').length}</span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    setBulkStatusFilter('all')
                    setBulkSearchQuery('')
                    const firstNode = nodes[0]?.id || 'all'
                    const secondNode = nodes.find(n => n.id !== firstNode)?.id || ''
                    setBulkFromNodeId(firstNode)
                    setBulkTargetNodeId(secondNode)
                    setBulkSelectedServerIds([])
                    setBulkTransferModalOpen(true)
                  }} 
                  className="h-9 px-3.5 rounded-xl bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white transition-all text-xs font-medium flex items-center gap-1.5 border border-blue-500/20 shadow-sm cursor-pointer"
                  title="Массовый перенос группы серверов между нодами Pterodactyl"
                >
                  <ArrowRightLeft className="size-3.5" />
                  <span>Миграция серверов</span>
                </button>
                {servers.some(s => s.status === 'DELETED') && (
                  <button 
                    onClick={() => serverAction('', 'purge_deleted')} 
                    className="h-9 px-3.5 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all text-xs font-medium flex items-center gap-1.5 border border-red-500/20 shadow-sm"
                    title="Полностью удалить все серверы со статусом 'Удален' из базы данных"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Очистить удалённые ({servers.filter(s => s.status === 'DELETED').length})</span>
                  </button>
                )}
                <button 
                  onClick={() => { void loadServers() }} 
                  className="size-9 rounded-xl bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                  title="Обновить список серверов"
                >
                  <RefreshCw className="size-4" />
                </button>
              </div>
            </div>
            
            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-accent/30">
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Сервер</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Владелец</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Тариф</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Нода</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Статус</th>
                    <th className="px-5 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Дней</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {servers.filter(s => !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.user.email.toLowerCase().includes(searchQuery.toLowerCase())).map((server) => (
                    <tr key={server.id} className="hover:bg-accent/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-lg bg-accent flex items-center justify-center">
                            <Server className="size-4 text-muted-foreground" />
                          </div>
                          <span className="text-sm font-medium text-foreground">{server.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{server.user.email}</td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{server.plan.name}</td>
                      <td className="px-5 py-3 text-sm text-muted-foreground">{server.node?.name || '—'}</td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full ${statusColors[server.status]}`}>{statusLabels[server.status] || server.status}</span>
                      </td>
                      <td className="px-5 py-3">
                        {(() => {
                          if (!server.expiresAt) return <span className="text-xs text-muted-foreground">—</span>
                          const ms = new Date(server.expiresAt).getTime() - Date.now()
                          const days = Math.ceil(ms / 86400000)
                          const expired = days < 0
                          const soon = days >= 0 && days <= 3
                          return (
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-medium tabular-nums ${expired ? 'text-red-500' : soon ? 'text-amber-500' : 'text-emerald-500'}`}>
                                {expired ? `истёк ${-days} дн.` : `${days} дн.`}
                              </span>
                              <button
                                onClick={() => renewServer(server.id, server.name, server.expiresAt)}
                                className="text-[11px] px-2 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                                title="Продлить сервер (добавить дни)"
                              >+дни</button>
                            </div>
                          )
                        })()}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {(server.status === 'ACTIVE' || server.status === 'OFF') && (
                            <button onClick={() => serverAction(server.id, 'suspend')} className="text-xs px-2.5 py-1.5 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 transition-colors">Suspend</button>
                          )}
                          {server.status === 'SUSPENDED' && (
                            <button onClick={() => serverAction(server.id, 'unsuspend')} className="text-xs px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors">Unsuspend</button>
                          )}
                          {server.status !== 'DELETED' && (
                            <>
                              <button 
                                onClick={() => {
                                  setTransferModalServer(server)
                                  const otherNode = nodes.find(n => n.id !== server.node?.id && n.isActive)
                                  setTransferTargetNodeId(otherNode?.id || '')
                                }} 
                                className="text-xs px-2.5 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors flex items-center gap-1 font-medium cursor-pointer"
                                title="Перенести этот сервер на другую ноду"
                              >
                                <ArrowRightLeft className="size-3" />
                                <span>Перенести</span>
                              </button>
                              <button
                                onClick={() => serverAction(server.id, 'sync_pterodactyl')}
                                className="size-7 rounded-lg bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
                                title="Синхронизировать ноду и статус из Pterodactyl"
                              >
                                <RefreshCw className="size-3" />
                              </button>
                            </>
                          )}
                          {server.status !== 'DELETED' ? (
                            <>
                              <button onClick={() => serverAction(server.id, 'delete')} className="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors" title="Мягкое удаление (удалить из Pterodactyl)">Delete</button>
                              <button onClick={() => serverAction(server.id, 'force_delete')} className="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors" title="Полное удаление из базы данных">Force</button>
                            </>
                          ) : (
                            <button 
                              onClick={() => serverAction(server.id, 'force_delete')} 
                              className="text-xs px-2.5 py-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white transition-colors flex items-center gap-1.5 font-medium border border-red-500/30"
                              title="Удалить навсегда из базы данных биллинга"
                            >
                              <Trash2 className="size-3" />
                              <span>Удалить из БД</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}


        {activeTab === "expiring" && (
          <AdminExpiringTab />
        )}

        {activeTab === "plans" && (
          <AdminPlansTab />
        )}
        {activeTab === "vds-stock" && (
          <AdminVdsStockTab />
        )}
        {activeTab === "locations" && (
          <AdminLocationsTab />
        )}

        {activeTab === "promos" && (
          <AdminPromosTab promos={promos} onRefresh={loadPromos} />
        )}

        {activeTab === "pterodactyl" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="font-heading text-2xl font-bold text-foreground">Pterodactyl Panel</h1>
              <div className="flex gap-2">
                <button onClick={checkPterodactyl} className="px-4 py-2 rounded-xl bg-accent text-foreground text-sm hover:bg-accent/80 transition-colors">Проверить</button>
                <button onClick={syncPterodactyl} disabled={syncing || !pterodactylConnected} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 disabled:opacity-50 transition-colors">
                  <RefreshCw className={`size-4 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Синхронизация...' : 'Синхронизировать'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-sm">
              {pterodactylConnected === null ? (
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-accent/50 w-fit">
                  <RefreshCw className="size-5 text-muted-foreground animate-spin" />
                  <span className="text-muted-foreground">Проверка подключения...</span>
                </div>
              ) : pterodactylConnected ? (
                <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-emerald-500/10 w-fit">
                  <CheckCircle className="size-5 text-emerald-500" />
                  <span className="text-emerald-500">Подключено к Pterodactyl Panel</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-red-500/10 w-fit">
                    <XCircle className="size-5 text-red-500" />
                    <span className="text-red-500">Нет подключения</span>
                  </div>
                  {pterodactylError && (
                    <div className="px-4 py-2 rounded-xl bg-red-500/5 border border-red-500/20">
                      <p className="text-xs text-red-400 font-mono break-all">{pterodactylError}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <h3 className="font-medium text-foreground">Ноды</h3>
                <span className="text-xs text-muted-foreground">{nodes.length} всего</span>
              </div>
              <div className="divide-y divide-border">
                {nodes.map((node) => (
                  <div key={node.id} className={`px-5 py-4 flex items-center justify-between hover:bg-accent/20 transition-colors ${!node.isActive ? 'opacity-50' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className="size-10 rounded-xl bg-accent flex items-center justify-center">
                        <Globe className="size-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{node.name}</p>
                        <p className="text-xs text-muted-foreground">{node.locationName || 'Unknown'} • {node.fqdn || 'No FQDN'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-sm">
                        <p className="text-muted-foreground">{node.memory ? formatBytes(node.memory) : '—'}</p>
                        <p className="text-xs text-muted-foreground">+{node.priceModifier} ₽</p>
                      </div>
                      {node.countryCode && (
                        <span className="text-xs font-medium bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{node.countryCode.toUpperCase()}</span>
                      )}
                      {node.nodeType === 'ALL' && (
                        <span className="text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-1 rounded hidden sm:inline">Minecraft + Coding</span>
                      )}
                      {node.nodeType === 'MINECRAFT' && (
                        <span className="text-xs font-medium bg-emerald-500/10 text-emerald-400 px-2 py-1 rounded hidden sm:inline">Minecraft</span>
                      )}
                      {node.nodeType === 'CODING' && (
                        <span className="text-xs font-medium bg-blue-500/10 text-blue-400 px-2 py-1 rounded hidden sm:inline">Coding</span>
                      )}
                      <span className="text-xs text-muted-foreground bg-accent px-2 py-1 rounded">{node._count.servers}</span>
                      <button 
                        onClick={() => toggleNodeActive(node)} 
                        title={node.isActive ? 'Скрыть узел/локацию' : 'Показать узел/локацию'}
                        className={`size-8 rounded-lg flex items-center justify-center transition-colors ${node.isActive ? 'hover:bg-amber-500/20 text-card-foreground hover:text-amber-500' : 'hover:bg-emerald-500/20 text-emerald-400'}`}
                      >
                        {node.isActive ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                      <button onClick={() => { setEditingNode(node); setSelectedCountryCode(node.countryCode || ''); setSelectedNodeType(node.nodeType || 'MINECRAFT') }} className="size-8 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                        <Edit className="size-4" />
                      </button>
                      <button onClick={() => deleteNode(node.id)} className="size-8 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-card-foreground hover:text-red-500 transition-colors" title="Удалить узел">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                <h3 className="font-medium text-foreground">Ядра / Eggs</h3>
                <span className="text-xs text-muted-foreground">{eggs.length} всего</span>
              </div>
              <div className="divide-y divide-border">
                {eggs.map((egg) => (
                  <div key={egg.id} className={`px-5 py-3 flex items-center justify-between hover:bg-accent/20 transition-colors ${!egg.isActive ? 'opacity-50' : ''}`}>
                    <div>
                      <p className="font-medium text-foreground">{egg.name}</p>
                      <p className="text-xs text-muted-foreground">{egg.nestName || `Nest #${egg.nestId}`} • ID: {egg.pterodactylId}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{egg._count.plans} тарифов • {egg._count.servers} серверов</span>
                      <button onClick={() => toggleEgg(egg.id, !egg.isActive)} className={`size-8 rounded-lg transition-colors ${egg.isActive ? 'hover:bg-red-500/20 text-red-500' : 'hover:bg-emerald-500/20 text-emerald-500'}`}>
                        {egg.isActive ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "vmmanager" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">VmManager</h1>
                <p className="text-sm text-muted-foreground">Управление VDS серверами</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={checkVmManager}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-foreground hover:bg-accent/80 transition-colors"
                >
                  <RefreshCw className="size-4" />
                  Проверить
                </button>
                <button
                  onClick={syncVmManager}
                  disabled={vmSyncing}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 transition-colors"
                >
                  <Database className={`size-4 ${vmSyncing ? 'animate-spin' : ''}`} />
                  {vmSyncing ? 'Синхронизация...' : 'Синхронизировать'}
                </button>
              </div>
            </div>

            {/* Connection Status */}
            <div className={`rounded-2xl p-5 ${vmConnected === true ? 'bg-emerald-500/10 border border-emerald-500/20' : vmConnected === false ? 'bg-red-500/10 border border-red-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`size-3 rounded-full ${vmConnected === true ? 'bg-emerald-500' : vmConnected === false ? 'bg-red-500' : 'bg-amber-500 animate-pulse'}`} />
                  <span className={`font-heading font-medium ${vmConnected === true ? 'text-emerald-500' : vmConnected === false ? 'text-red-500' : 'text-amber-500'}`}>
                    {vmConnected === true ? 'VMManager6 подключён' : vmConnected === false ? 'Ошибка подключения' : 'Проверка...'}
                  </span>
                </div>
                {vmError && <span className="text-sm text-red-400">{vmError}</span>}
              </div>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                    <Server className="size-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{vmHosts.length}</p>
                    <p className="text-xs text-muted-foreground">VDS серверов</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Cpu className="size-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{vmNodes.length}</p>
                    <p className="text-xs text-muted-foreground">Нод</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <HardDrive className="size-5 text-violet-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{vmOsImages.length}</p>
                    <p className="text-xs text-muted-foreground">ОС образов</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                    <AlertCircle className="size-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{vmExpiredCount}</p>
                    <p className="text-xs text-muted-foreground">Истёкших аренд</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Expired Rentals Warning */}
            {vmExpiredCount > 0 && (
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="size-5 text-amber-500" />
                    <span className="text-amber-500 font-medium">{vmExpiredCount} серверов с истёкшей арендой</span>
                  </div>
                  <button
                    onClick={processExpiredRentals}
                    className="px-4 py-2 rounded-xl bg-amber-500 text-white text-sm font-medium hover:bg-amber-600 transition-colors"
                  >
                    Приостановить все
                  </button>
                </div>
              </div>
            )}

            {/* VDS Servers Table */}
            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="font-heading font-bold text-foreground">VDS Серверы</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-accent/30">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Имя</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Владелец</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Статус</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">CPU</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">RAM</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Диск</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Нода</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">Действия</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vmHosts.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">
                          Нет VDS серверов
                        </td>
                      </tr>
                    ) : (
                      vmHosts.map((host) => (
                        <tr key={host.id} className="border-b border-border hover:bg-accent/20 transition-colors">
                          <td className="px-4 py-3 text-sm text-foreground font-mono">{host.id}</td>
                          <td className="px-4 py-3 text-sm text-foreground">{host.name}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{host.ownerEmail || <span className="text-muted-foreground/50">—</span>}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              host.status === 'running' || host.status === 'active' ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30' :
                              host.status === 'stopped' || host.status === 'off' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                              host.status === 'suspended' || host.status === 'paused' ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30' :
                              host.status === 'installing' || host.status === 'creating' ? 'bg-blue-500/20 text-blue-500 border border-blue-500/30' :
                              host.status === 'error' || host.status === 'failed' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                              'bg-gray-500/20 text-muted-foreground border border-gray-500/30'
                            }`}>
                              <span className={`size-1.5 rounded-full ${
                                host.status === 'running' || host.status === 'active' ? 'bg-emerald-500 animate-pulse' :
                                host.status === 'stopped' || host.status === 'off' ? 'bg-red-500' :
                                host.status === 'suspended' || host.status === 'paused' ? 'bg-amber-500' :
                                host.status === 'installing' || host.status === 'creating' ? 'bg-blue-500 animate-pulse' :
                                host.status === 'error' || host.status === 'failed' ? 'bg-red-500' :
                                'bg-gray-500'
                              }`} />
                              {host.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{host.cpu ? `${host.cpu} ядер` : '-'}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{host.ram ? `${Math.round(host.ram / 1024)} GB` : '-'}</td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {host.disk ? (
                              host.disk > 1024 
                                ? `${Math.round(host.disk / 1024)} GB` 
                                : `${host.disk} MB`
                            ) : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">{typeof host.node === 'object' ? host.node?.name || host.node?.id : host.node || '-'}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              {vmActionLoading === host.id ? (
                                <RefreshCw className="size-4 animate-spin text-muted-foreground" />
                              ) : (
                                <>
                                  <button
                                    onClick={() => vmServerAction(host.id, 'start')}
                                    className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-card-foreground hover:text-emerald-500 transition-colors"
                                    title="Запустить"
                                  >
                                    <Zap className="size-4" />
                                  </button>
                                  <button
                                    onClick={() => vmServerAction(host.id, 'stop')}
                                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-card-foreground hover:text-red-500 transition-colors"
                                    title="Остановить"
                                  >
                                    <XCircle className="size-4" />
                                  </button>
                                  <button
                                    onClick={() => vmServerAction(host.id, 'restart')}
                                    className="p-1.5 rounded-lg hover:bg-blue-500/20 text-card-foreground hover:text-blue-500 transition-colors"
                                    title="Перезапустить"
                                  >
                                    <RefreshCw className="size-4" />
                                  </button>
                                  <button
                                    onClick={() => vmServerAction(host.id, 'suspend')}
                                    className="p-1.5 rounded-lg hover:bg-amber-500/20 text-card-foreground hover:text-amber-500 transition-colors"
                                    title="Приостановить"
                                  >
                                    <Shield className="size-4" />
                                  </button>
                                  <button
                                    onClick={() => vmServerAction(host.id, 'delete')}
                                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-card-foreground hover:text-red-500 transition-colors"
                                    title="Удалить"
                                  >
                                    <Trash2 className="size-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Rentals Table */}
            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="font-heading font-bold text-foreground">Аренды VDS</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-accent/30">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Пользователь</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Тариф</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Цена</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Статус</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Истекает</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Автопродление</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vmRentals.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                          Нет аренд
                        </td>
                      </tr>
                    ) : (
                      vmRentals.map((rental) => (
                        <tr key={rental.id} className="border-b border-border hover:bg-accent/20 transition-colors">
                          <td className="px-4 py-3 text-sm text-foreground font-mono">{rental.vmmanager6_host_id}</td>
                          <td className="px-4 py-3 text-sm text-foreground">{rental.user_email || rental.user_id}</td>
                          <td className="px-4 py-3 text-sm text-foreground">{rental.plan_name}</td>
                          <td className="px-4 py-3 text-sm text-foreground">{rental.rental_price} ₽</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                              rental.status === 'active' ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30' :
                              rental.status === 'suspended' ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30' :
                              rental.status === 'banned' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                              rental.status === 'deleted' ? 'bg-gray-500/20 text-muted-foreground border border-gray-500/30' :
                              'bg-gray-500/20 text-muted-foreground border border-gray-500/30'
                            }`}>
                              <span className={`size-1.5 rounded-full ${
                                rental.status === 'active' ? 'bg-emerald-500 animate-pulse' :
                                rental.status === 'suspended' ? 'bg-amber-500' :
                                rental.status === 'banned' ? 'bg-red-500' :
                                'bg-gray-500'
                              }`} />
                              {rental.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {new Date(rental.expires_at).toLocaleDateString('ru-RU')}
                          </td>
                          <td className="px-4 py-3">
                            {rental.auto_renew ? (
                              <CheckCircle className="size-4 text-emerald-500" />
                            ) : (
                              <XCircle className="size-4 text-muted-foreground" />
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Nodes & OS Images */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Nodes */}
              <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h3 className="font-heading font-bold text-foreground">Ноды VMManager</h3>
                </div>
                <div className="p-4 space-y-2">
                  {vmNodes.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Нет нод</p>
                  ) : (
                    vmNodes.map((node) => (
                      <div key={node.id} className="flex items-center justify-between p-3 rounded-xl bg-accent/30">
                        <div className="flex items-center gap-3">
                          <div className={`size-2 rounded-full ${node.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          <div>
                            <p className="text-sm font-medium text-foreground">{node.name}</p>
                            <p className="text-xs text-muted-foreground">{node.host}</p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">ID: {node.id}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* OS Images */}
              <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <h3 className="font-heading font-bold text-foreground">ОС Образы</h3>
                  <button
                    onClick={async () => {
                      try {
                        const r = await fetch('/api/admin/vmmanager/os-images', { method: 'POST' })
                        const d = await r.json()
                        if (r.ok) {
                          notify.success(`Синхронизировано: ${d.created} новых, ${d.updated} обновлено`)
                          loadVmOsImages()
                        } else {
                          notify.error(d.error || 'Ошибка синхронизации')
                        }
                      } catch { notify.error('Ошибка синхронизации') }
                    }}
                    className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-foreground transition-colors"
                  >
                    Синхронизировать
                  </button>
                </div>
                <div className="p-4 space-y-2 max-h-80 overflow-y-auto">
                  {vmOsImages.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Нет образов</p>
                  ) : (
                    vmOsImages.map((os) => (
                      <div key={os.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors ${os.isActive ? 'bg-accent/30' : 'bg-red-500/5 border border-red-500/20'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`size-2 rounded-full ${os.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          <div>
                            <p className="text-sm font-medium text-foreground">{os.name}</p>
                            <p className="text-xs text-muted-foreground">VM ID: {os.vmManagerId}</p>
                          </div>
                        </div>
                        <button
                          onClick={async () => {
                            try {
                              const r = await fetch('/api/admin/vmmanager/os-images', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: os.id, isActive: !os.isActive })
                              })
                              if (r.ok) {
                                loadVmOsImages()
                                notify.success(os.isActive ? 'ОС отключена' : 'ОС включена')
                              }
                            } catch { notify.error('Ошибка') }
                          }}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            os.isActive 
                              ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' 
                              : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                          }`}
                        >
                          {os.isActive ? 'Отключить' : 'Включить'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Clusters (Locations) */}
            <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h3 className="font-heading font-bold text-foreground">Кластеры (Локации)</h3>
                <button
                  onClick={async () => {
                    try {
                      const r = await fetch('/api/admin/vmmanager/clusters', { method: 'POST' })
                      const d = await r.json()
                      if (r.ok) {
                        notify.success(`Синхронизировано: ${d.created} новых, ${d.updated} обновлено`)
                        loadVmClusters()
                      } else {
                        notify.error(d.error || 'Ошибка синхронизации')
                      }
                    } catch { notify.error('Ошибка синхронизации') }
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-foreground transition-colors"
                >
                  Синхронизировать
                </button>
              </div>
              <div className="p-4 space-y-2">
                {vmClusters.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Нет кластеров. Нажмите "Синхронизировать"</p>
                ) : (
                  vmClusters.map((cluster) => (
                    <div key={cluster.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors ${cluster.isActive ? 'bg-accent/30' : 'bg-red-500/5 border border-red-500/20'}`}>
                      <div className="flex items-center gap-3">
                        <div className={`size-2 rounded-full ${cluster.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        {cluster.countryCode && (
                          <img src={`/${cluster.countryCode}.png`} alt="" className="size-5 rounded-sm" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-foreground">{cluster.name}</p>
                          <p className="text-xs text-muted-foreground">VM ID: {cluster.vmManagerId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <CustomSelect
                          size="sm"
                          value={cluster.countryCode || ''}
                          onChange={async (val) => {
                            try {
                              const r = await fetch('/api/admin/vmmanager/clusters', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: cluster.id, countryCode: val || null })
                              })
                              if (r.ok) {
                                loadVmClusters()
                                notify.success('Флаг обновлён')
                              }
                            } catch { notify.error('Ошибка') }
                          }}
                          className="w-28"
                          placeholder="Флаг"
                          options={[
                            { value: "", label: "Без флага" },
                            { value: "de", label: "🇩🇪 DE" },
                            { value: "fi", label: "🇫🇮 FI" },
                            { value: "nl", label: "🇳🇱 NL" },
                            { value: "ru", label: "🇷🇺 RU" },
                            { value: "fr", label: "🇫🇷 FR" },
                          ]}
                        />
                        <button
                          onClick={async () => {
                            try {
                              const r = await fetch('/api/admin/vmmanager/clusters', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ id: cluster.id, isActive: !cluster.isActive })
                              })
                              if (r.ok) {
                                loadVmClusters()
                                notify.success(cluster.isActive ? 'Кластер отключён' : 'Кластер включён')
                              }
                            } catch { notify.error('Ошибка') }
                          }}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                            cluster.isActive 
                              ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' 
                              : 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                          }`}
                        >
                          {cluster.isActive ? 'Отключить' : 'Включить'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Лимит ядер VDS */}
            <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-heading font-bold text-foreground">Лимит ядер VDS</h3>
                  <p className="text-sm text-muted-foreground mt-1">Используется: {vdsCurrentCores} / {vdsCoreLimit}</p>
                </div>
                <button 
                  onClick={() => { loadVdsCurrentCores(); notify.success('Данные обновлены') }} 
                  className="p-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <RefreshCw className="size-4 text-muted-foreground" />
                </button>
              </div>
              <div className="h-3 rounded-full bg-muted overflow-hidden">
                <div 
                  className={`h-full transition-all rounded-full ${
                    vdsCurrentCores >= vdsCoreLimit ? 'bg-red-500' : 
                    vdsCurrentCores >= vdsCoreLimit * 0.8 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min((vdsCurrentCores / vdsCoreLimit) * 100, 100)}%` }}
                />
              </div>
              <div className="flex gap-3 mt-4">
                <input
                  type="number"
                  value={vdsCoreLimit}
                  onChange={(e) => setVdsCoreLimit(parseInt(e.target.value) || 0)}
                  min="0"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-accent border border-border text-sm text-foreground focus:outline-none"
                />
                <button
                  onClick={() => saveVdsCoreLimit(vdsCoreLimit)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
                >
                  <Save className="size-4" />
                  Сохранить
                </button>
              </div>
            </div>

            {/* Discord Webhook */}
            <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm">
              <h3 className="font-heading font-bold text-foreground mb-2">Discord Webhook</h3>
              <p className="text-sm text-muted-foreground mb-4">Уведомления о созданных VDS</p>
              <div className="flex gap-3">
                <input
                  type="url"
                  value={discordWebhook}
                  onChange={(e) => setDiscordWebhook(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  onClick={() => saveDiscordWebhook(discordWebhook)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
                >
                  <Save className="size-4" />
                  Сохранить
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "status" && (
          <div className="space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">Статус сервисов</h1>
                <p className="text-sm text-muted-foreground">Мониторинг доступности • Перетаскивайте для изменения порядка</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-accent/40 px-2.5 py-2 rounded-xl border border-border/40">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Автообновление: 8с
                </span>
                <button onClick={() => { setNewStatusName(''); setNewStatusNodeId(''); setShowNewStatus(true) }} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-sm hover:bg-accent transition-colors">
                  <Plus className="size-4" />
                  Добавить
                </button>
                <button 
                  onClick={async () => {
                    try {
                      const r = await fetch('/api/admin/status/fill-history', { method: 'POST' })
                      if (r.ok) {
                        const d = await r.json()
                        notify.success(`Создано ${d.created} записей за ${d.days} дней`)
                      } else {
                        notify.error('Ошибка заполнения')
                      }
                    } catch { notify.error('Ошибка') }
                  }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-sm hover:bg-accent transition-colors"
                >
                  <Database className="size-4" />
                  Заполнить историю
                </button>
                <button onClick={syncStatuses} disabled={syncingStatuses} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-sm hover:bg-accent disabled:opacity-50 transition-colors">
                  <Database className={`size-4 ${syncingStatuses ? 'animate-spin' : ''}`} />
                  {syncingStatuses ? 'Синхронизация...' : 'Синхронизация'}
                </button>
                <button onClick={checkAllStatuses} disabled={checkingStatuses} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 disabled:opacity-50 transition-colors">
                  <RefreshCw className={`size-4 ${checkingStatuses ? 'animate-spin' : ''}`} />
                  {checkingStatuses ? 'Проверка...' : 'Проверить все'}
                </button>
              </div>
            </div>

            {(() => {
              const allOnline = serviceStatuses.every(s => s.isOnline)
              return (
                <div className={`rounded-2xl p-5 ${allOnline ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`size-3 rounded-full ${allOnline ? 'bg-emerald-500' : 'bg-red-500'}`} />
                      <span className={`font-heading font-medium ${allOnline ? 'text-emerald-500' : 'text-red-500'}`}>
                        {allOnline ? 'Все системы работают' : 'Есть проблемы'}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      Онлайн: <span className="font-medium text-foreground">{serviceStatuses.filter(s => s.isOnline).length}/{serviceStatuses.length}</span>
                    </span>
                  </div>
                </div>
              )
            })()}

            {(() => {
              const nodeStatuses = serviceStatuses.filter(s => s.type === 'NODE')
              const routerStatuses = serviceStatuses.filter(s => s.type === 'ROUTER')
              const webStatuses = serviceStatuses.filter(s => s.type === 'WEB' || s.type === 'GAME')
              const nodesOnline = nodeStatuses.filter(s => s.isOnline).length
              const routersOnline = routerStatuses.filter(s => s.isOnline).length
              const webOnline = webStatuses.filter(s => s.isOnline).length

              const handleDragStart = (e: React.DragEvent, status: ServiceStatus) => {
                e.dataTransfer.setData('statusId', status.id)
                e.dataTransfer.setData('statusType', status.type)
              }

              const handleDragOver = (e: React.DragEvent) => {
                e.preventDefault()
              }

              const handleDrop = async (e: React.DragEvent, targetStatus: ServiceStatus) => {
                e.preventDefault()
                const draggedId = e.dataTransfer.getData('statusId')
                const draggedType = e.dataTransfer.getData('statusType')
                
                if (draggedId === targetStatus.id) return
                if (draggedType !== targetStatus.type) {
                  notify.error('Можно перемещать только внутри одной категории')
                  return
                }

                const categoryStatuses = serviceStatuses.filter(s => s.type === targetStatus.type)
                const draggedIndex = categoryStatuses.findIndex(s => s.id === draggedId)
                const targetIndex = categoryStatuses.findIndex(s => s.id === targetStatus.id)

                if (draggedIndex === -1 || targetIndex === -1) return

                const newOrder = [...categoryStatuses]
                const [removed] = newOrder.splice(draggedIndex, 1)
                newOrder.splice(targetIndex, 0, removed)

                const updates = newOrder.map((s, i) => ({ id: s.id, sortOrder: i }))
                
                try {
                  const r = await fetch('/api/admin/status/reorder', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ updates })
                  })
                  if (r.ok) {
                    loadServiceStatuses()
                    notify.success('Порядок обновлён')
                  }
                } catch {
                  notify.error('Ошибка обновления порядка')
                }
              }

              const StatusItem = ({ status }: { status: ServiceStatus }) => (
                <div 
                  key={status.id} 
                  draggable
                  onDragStart={(e) => handleDragStart(e, status)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, status)}
                  className="flex items-center justify-between px-4 py-3 hover:bg-muted/20 transition-colors cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-4 flex items-center justify-center text-muted-foreground/50">
                      <svg className="size-3" viewBox="0 0 10 16" fill="currentColor">
                        <circle cx="2" cy="2" r="1.5" />
                        <circle cx="8" cy="2" r="1.5" />
                        <circle cx="2" cy="8" r="1.5" />
                        <circle cx="8" cy="8" r="1.5" />
                        <circle cx="2" cy="14" r="1.5" />
                        <circle cx="8" cy="14" r="1.5" />
                      </svg>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {status.node?.name || status.name}
                    </span>
                    {typeof status.responseTime === 'number' && !isNaN(status.responseTime) && (
                      <span className="text-xs text-muted-foreground">{status.responseTime} мс</span>
                    )}
                    {status.isSystem && <span className="text-xs px-1.5 py-0.5 rounded bg-accent text-muted-foreground">sys</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setEditingStatus(status)} className="size-7 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
                      <Edit className="size-3.5" />
                    </button>
                    {!status.isSystem && (
                      <button
                        onClick={async () => {
                          if (!confirm('Удалить?')) return
                          try {
                            const r = await fetch(`/api/admin/status?id=${status.id}`, { method: 'DELETE' })
                            if (r.ok) { loadServiceStatuses(); notify.success('Удалено') }
                          } catch {}
                        }}
                        className="size-7 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-red-500 transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                    {status.isOnline ? (
                      <CheckCircle className="size-4 text-emerald-500" />
                    ) : (
                      <XCircle className="size-4 text-red-500" />
                    )}
                  </div>
                </div>
              )
              
              return (
                <div className="rounded-2xl border border-border/80 bg-card/80/50 backdrop-blur-sm overflow-hidden">
                  {/* Nodes section */}
                  <div>
                    <div className="flex items-center justify-between p-4 border-b border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-lg bg-muted/50 flex items-center justify-center">
                          <Server className="size-4 text-muted-foreground" />
                        </div>
                        <span className="font-medium text-foreground">Узлы</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          nodesOnline === nodeStatuses.length 
                            ? 'bg-emerald-500/10 text-emerald-500' 
                            : 'bg-red-500/10 text-red-500'
                        }`}>
                          {nodesOnline === nodeStatuses.length ? 'АКТИВНЫ' : 'ПРОБЛЕМЫ'} {nodesOnline}/{nodeStatuses.length}
                        </span>
                      </div>
                    </div>
                    
                    <div className="divide-y divide-border/50">
                      {nodeStatuses.map((status) => <StatusItem key={status.id} status={status} />)}
                      {nodeStatuses.length === 0 && (
                        <div className="px-4 py-6 text-sm text-muted-foreground text-center">Нет узлов</div>
                      )}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-border/50" />

                  {/* Routers section */}
                  <div>
                    <div className="flex items-center justify-between p-4 border-b border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-lg bg-muted/50 flex items-center justify-center">
                          <Zap className="size-4 text-muted-foreground" />
                        </div>
                        <span className="font-medium text-foreground">Роутеры</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          routersOnline === routerStatuses.length 
                            ? 'bg-emerald-500/10 text-emerald-500' 
                            : 'bg-red-500/10 text-red-500'
                        }`}>
                          {routersOnline === routerStatuses.length ? 'АКТИВНЫ' : 'ПРОБЛЕМЫ'} {routersOnline}/{routerStatuses.length}
                        </span>
                      </div>
                    </div>
                    
                    <div className="divide-y divide-border/50">
                      {routerStatuses.map((status) => <StatusItem key={status.id} status={status} />)}
                      {routerStatuses.length === 0 && (
                        <div className="px-4 py-6 text-sm text-muted-foreground text-center">Нет роутеров</div>
                      )}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-border/50" />

                  {/* Web section */}
                  <div>
                    <div className="flex items-center justify-between p-4 border-b border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-lg bg-muted/50 flex items-center justify-center">
                          <Globe className="size-4 text-muted-foreground" />
                        </div>
                        <span className="font-medium text-foreground">Веб-сервисы</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          webOnline === webStatuses.length 
                            ? 'bg-emerald-500/10 text-emerald-500' 
                            : 'bg-red-500/10 text-red-500'
                        }`}>
                          {webOnline === webStatuses.length ? 'АКТИВНЫ' : 'ПРОБЛЕМЫ'} {webOnline}/{webStatuses.length}
                        </span>
                      </div>
                    </div>
                    
                    <div className="divide-y divide-border/50">
                      {webStatuses.map((status) => <StatusItem key={status.id} status={status} />)}
                      {webStatuses.length === 0 && (
                        <div className="px-4 py-6 text-sm text-muted-foreground text-center">Нет сервисов</div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {mounted && showNewStatus && createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
            <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="font-medium text-foreground">Новый статус</h2>
                <button onClick={() => setShowNewStatus(false)} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                  <X className="size-4" />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const form = e.target as HTMLFormElement
                  const formData = new FormData(form)
                  try {
                    const r = await fetch('/api/admin/status', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        name: formData.get('name'),
                        type: formData.get('type'),
                        url: formData.get('url') || null,
                        nodeId: formData.get('nodeId') || null,
                        routerIp: formData.get('routerIp') || null,
                        routerPort: formData.get('routerPort') ? parseInt(formData.get('routerPort') as string) : null,
                      }),
                    })
                    if (r.ok) {
                      loadServiceStatuses()
                      setShowNewStatus(false)
                      setNewStatusName('')
                      setNewStatusNodeId('')
                      notify.success('Статус создан')
                    }
                  } catch {}
                }}
                className="p-5 space-y-4"
              >
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Название</label>
                  <input 
                    type="text" 
                    name="name" 
                    value={newStatusName} 
                    onChange={(e) => setNewStatusName(e.target.value)} 
                    required 
                    placeholder="Например: Node-01 или WEB"
                    className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Тип</label>
                  <input type="hidden" name="type" value={newStatusType} />
                  <CustomSelect
                    value={newStatusType}
                    onChange={setNewStatusType}
                    options={[
                      { value: "NODE", label: "Узел (Node)" },
                      { value: "WEB", label: "Веб-сайт" },
                      { value: "GAME", label: "Игровая панель" },
                      { value: "ROUTER", label: "Роутер" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">URL (для WEB)</label>
                  <input type="url" name="url" placeholder="https://example.com" className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">IP адрес (для ROUTER)</label>
                  <input type="text" name="routerIp" placeholder="192.168.1.1" className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Порт пинга (для ROUTER)</label>
                  <input type="number" name="routerPort" placeholder="80" className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Узел (для NODE)</label>
                  <input type="hidden" name="nodeId" value={newStatusNodeId} />
                  <CustomSelect
                    value={newStatusNodeId}
                    onChange={(val) => {
                      setNewStatusNodeId(val)
                      if (val && !newStatusName) {
                        const sel = nodes.find(n => n.id === val)
                        if (sel) setNewStatusName(sel.name)
                      }
                    }}
                    placeholder="Не выбран"
                    clearable={true}
                    options={[
                      { value: "", label: "Не выбран" },
                      ...nodes.map((node) => ({
                        value: node.id,
                        label: node.name
                      }))
                    ]}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowNewStatus(false)} className="flex-1 px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">Отмена</button>
                  <button type="submit" className="flex-1 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors">Создать</button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        {mounted && editingStatus && createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
            <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <h2 className="font-medium text-foreground">Редактировать статус</h2>
                <button onClick={() => setEditingStatus(null)} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                  <X className="size-4" />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const form = e.target as HTMLFormElement
                  const formData = new FormData(form)
                  try {
                    const r = await fetch('/api/admin/status', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        id: editingStatus.id,
                        name: formData.get('name'),
                        url: formData.get('url') || null,
                        nodeId: formData.get('nodeId') || null,
                        sortOrder: parseInt(formData.get('sortOrder') as string) || 0,
                      }),
                    })
                    if (r.ok) {
                      loadServiceStatuses()
                      setEditingStatus(null)
                      notify.success('Статус обновлён')
                    }
                  } catch {}
                }}
                className="p-5 space-y-4"
              >
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Название</label>
                  <input type="text" name="name" required defaultValue={editingStatus.name} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Тип</label>
                  <input type="text" disabled value={editingStatus.type === 'WEB' ? 'Веб-сайт' : editingStatus.type === 'GAME' ? 'Pterodactyl Panel' : 'Игровой узел'} className="w-full px-3 py-2 rounded-lg bg-muted/30 border border-border text-sm text-muted-foreground" />
                </div>
                {editingStatus.type === 'WEB' && (
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">URL</label>
                    <input type="url" name="url" placeholder="https://example.com" defaultValue={editingStatus.url || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                )}
                {editingStatus.type === 'NODE' && (
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Узел</label>
                    <input type="hidden" name="nodeId" value={editStatusNodeId} />
                    <CustomSelect
                      value={editStatusNodeId}
                      onChange={setEditStatusNodeId}
                      placeholder="Не выбран"
                      clearable={true}
                      options={[
                        { value: "", label: "Не выбран" },
                        ...nodes.map((node) => ({
                          value: node.id,
                          label: node.name
                        }))
                      ]}
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Порядок сортировки</label>
                  <input type="number" name="sortOrder" defaultValue={editingStatus.sortOrder} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setEditingStatus(null)} className="flex-1 px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">Отмена</button>
                  <button type="submit" className="flex-1 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors">Сохранить</button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        {activeTab === "smtp" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-heading text-2xl font-bold text-foreground">SMTP</h1>
                <p className="text-muted-foreground">Настройки почтового сервера для отправки писем</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* SMTP Settings */}
              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm">
                <h2 className="font-medium text-foreground mb-4 flex items-center gap-2">
                  <Mail className="size-5" />
                  Настройки сервера
                </h2>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">SMTP Хост</label>
                      <input
                        type="text"
                        value={smtpSettings.host}
                        onChange={(e) => setSmtpSettings({ ...smtpSettings, host: e.target.value })}
                        placeholder="smtp.example.com"
                        className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Порт</label>
                      <input
                        type="text"
                        value={smtpSettings.port}
                        onChange={(e) => setSmtpSettings({ ...smtpSettings, port: e.target.value })}
                        placeholder="587"
                        className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Пользователь (Email)</label>
                    <input
                      type="email"
                      value={smtpSettings.user}
                      onChange={(e) => setSmtpSettings({ ...smtpSettings, user: e.target.value })}
                      placeholder="noreply@example.com"
                      className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Пароль</label>
                    <input
                      type="password"
                      value={smtpSettings.password}
                      onChange={(e) => setSmtpSettings({ ...smtpSettings, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">От кого (From)</label>
                    <input
                      type="text"
                      value={smtpSettings.from}
                      onChange={(e) => setSmtpSettings({ ...smtpSettings, from: e.target.value })}
                      placeholder="AyeroNode <noreply@ayeronode.pw>"
                      className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={smtpSettings.secure}
                      onChange={(e) => setSmtpSettings({ ...smtpSettings, secure: e.target.checked })}
                      className="size-4 rounded border-border"
                    />
                    <span className="text-sm text-muted-foreground">SSL/TLS (порт 465)</span>
                  </label>

                  <button
                    onClick={saveSmtpSettings}
                    disabled={smtpSaving}
                    className="w-full px-4 py-2.5 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {smtpSaving ? (
                      <>
                        <RefreshCw className="size-4 animate-spin" />
                        Сохранение...
                      </>
                    ) : (
                      <>
                        <Save className="size-4" />
                        Сохранить настройки
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Test SMTP */}
              <div className="rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm">
                <h2 className="font-medium text-foreground mb-4 flex items-center gap-2">
                  <Zap className="size-5" />
                  Тестирование
                </h2>

                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Отправьте тестовое письмо, чтобы проверить настройки SMTP.
                  </p>

                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Email для теста</label>
                    <input
                      type="email"
                      value={smtpTestEmail}
                      onChange={(e) => setSmtpTestEmail(e.target.value)}
                      placeholder="test@example.com"
                      className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>

                  <button
                    onClick={testSmtp}
                    disabled={smtpTesting || !smtpTestEmail}
                    className="w-full px-4 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                  >
                    {smtpTesting ? (
                      <>
                        <RefreshCw className="size-4 animate-spin" />
                        Отправка...
                      </>
                    ) : (
                      <>
                        <Mail className="size-4" />
                        Отправить тестовое письмо
                      </>
                    )}
                  </button>

                  <div className="mt-6 p-4 rounded-xl bg-muted/30 border border-border">
                    <h3 className="text-sm font-medium text-foreground mb-2">Используется для:</h3>
                    <ul className="text-xs text-muted-foreground space-y-1">
                      <li>• Восстановление пароля</li>
                      <li>• Уведомления о платежах</li>
                      <li>• Уведомления об истечении серверов</li>
                      <li>• Приветственные письма</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "support" && (
          <AdminSupportDesk />
        )}

        {activeTab === "logs" && (
          <AdminLogsTable />
        )}

        {activeTab === "dedicated" && (
          <ServiceManager serviceType="dedicated" users={users} />
        )}

        {activeTab === "domains" && (
          <ServiceManager serviceType="domain" users={users} />
        )}

        {activeTab === "storagebox" && (
          <ServiceManager serviceType="storagebox" users={users} />
        )}

        {activeTab === "notifications" && (
          <AdminNotificationsTab />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            plans={plans}
            eggs={eggs}
            promos={promos}
            globalDiscount={globalDiscount}
            snowEnabled={snowEnabled}
            maintenanceMode={maintenanceMode}
            serverCreationDisabled={serverCreationDisabled}
            onLoadPlans={loadPlans}
            onLoadPromos={loadPromos}
          />
        )}
        </div>
      </main>


      {(editingPlan || showNewPlan) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[85vh] overflow-hidden rounded-2xl bg-card border border-border shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">{editingPlan ? 'Редактировать тариф' : 'Новый тариф'}</h2>
              <button onClick={() => { setEditingPlan(null); setShowNewPlan(false) }} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <X className="size-4" />
              </button>
            </div>

            <div className="overflow-y-auto max-h-[calc(85vh-120px)] px-5 py-4">
              <form
                id="plan-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  const form = e.target as HTMLFormElement
                  const formData = new FormData(form)
                  const allowedEggIds = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="allowedEggs"]:checked')).map(cb => cb.value)
                  const category = formData.get('category') as string
                  
                  // VDS-специфичные поля
                  const vmPresetIdStr = formData.get('vmPresetId') as string
                  const vmClusterIdStr = formData.get('vmClusterId') as string
                  const vmNodeIdStr = formData.get('vmNodeId') as string
                  const vmNodeStrategy = formData.get('vmNodeStrategy') as string
                  const vmIpPoolIdStr = formData.get('vmIpPoolId') as string
                  
                  // VDS кастомные спецификации
                  let vdsCustomSpecs = null
                  if (category === 'VDS') {
                    const cpuModel = formData.get('cpuModel') as string
                    const city = formData.get('city') as string
                    const country = formData.get('country') as string
                    const vdsType = formData.get('vdsType') as string
                    const vdsLocation = formData.get('vdsLocation') as string
                    
                    vdsCustomSpecs = JSON.stringify({
                      cpuModel: cpuModel || '',
                      city: city || '',
                      country: country || '',
                      vdsType: vdsType || 'STANDARD',
                      vdsLocation: vdsLocation || 'DE'
                    })
                  }
                  
                  savePlan({
                    id: editingPlan?.id,
                    name: formData.get('name') as string,
                    slug: formData.get('slug') as string,
                    description: formData.get('description') as string || null,
                    category,
                    ram: parseInt(formData.get('ram') as string),
                    cpu: parseInt(formData.get('cpu') as string),
                    disk: parseInt(formData.get('disk') as string),
                    databases: parseInt(formData.get('databases') as string) || 1,
                    backups: parseInt(formData.get('backups') as string) || 3,
                    allocations: parseInt(formData.get('allocations') as string) || 1,
                    price: parseFloat(formData.get('price') as string),
                    discount: parseInt(formData.get('discount') as string) || 0,
                    isFree: formData.get('isFree') === 'on',
                    mobIcon: formData.get('mobIcon') as string || null,
                    customIcon: formData.get('customIcon') as string || null,
                    isActive: (formData.get('isActive') as string) === 'true',
                    sortOrder: parseInt(formData.get('sortOrder') as string) || 0,
                    allowedEggIds,
                    // VDS fields
                    vmPresetId: vmPresetIdStr ? parseInt(vmPresetIdStr) : null,
                    vmClusterId: vmClusterIdStr ? parseInt(vmClusterIdStr) : null,
                    vmNodeId: vmNodeIdStr ? parseInt(vmNodeIdStr) : null,
                    vmNodeStrategy: vmNodeStrategy || 'auto',
                    vmIpPoolId: vmIpPoolIdStr ? parseInt(vmIpPoolIdStr) : null,
                    vdsCustomSpecs,
                    supportedLanguages: JSON.stringify(planFormLanguages),
                    billingPeriods: JSON.stringify(planFormPeriods),
                    durationValue: parseInt(formData.get('durationValue') as string) || 30,
                    durationUnit: (formData.get('durationUnit') as string) || 'DAYS',
                    renewalValue: parseInt(formData.get('renewalValue') as string) || 30,
                    renewalUnit: (formData.get('renewalUnit') as string) || 'DAYS',
                  })
                }}
                className="space-y-4"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Название</label>
                    <input type="text" name="name" required defaultValue={editingPlan?.name || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Slug</label>
                    <input type="text" name="slug" required defaultValue={editingPlan?.slug || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Категория</label>
                    <input type="hidden" name="category" value={planCategory} />
                    <CustomSelect
                      options={categoriesConfig.map(cat => ({
                        value: cat.key,
                        label: cat.name,
                        icon: cat.key === 'MINECRAFT' ? (
                          <div className="size-4 bg-green-500 rounded-sm flex items-center justify-center text-white text-xs font-bold">M</div>
                        ) : cat.key === 'CODING' ? (
                          <div className="size-4 bg-blue-500 rounded-sm flex items-center justify-center text-white text-xs font-bold">C</div>
                        ) : cat.key === 'VDS' ? (
                          <Cloud className="size-4 text-purple-500" />
                        ) : cat.key === 'DEDICATED' ? (
                          <HardDrive className="size-4 text-amber-500" />
                        ) : cat.key === 'DOMAIN' ? (
                          <Globe className="size-4 text-cyan-500" />
                        ) : (
                          <Server className="size-4 text-indigo-500" />
                        )
                      }))}
                      value={planCategory}
                      onChange={setPlanCategory}
                      placeholder="Выберите категорию"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Цена (₽)</label>
                    <input type="number" name="price" required min="0" step="0.01" defaultValue={editingPlan?.price ?? 0} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Скидка (%)</label>
                    <input type="number" name="discount" min="0" max="99" defaultValue={editingPlan?.discount ?? 0} placeholder="0" className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Порядок</label>
                    <input type="number" name="sortOrder" defaultValue={editingPlan?.sortOrder || 0} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                  </div>
                </div>

                {/* Срок аренды и продления */}
                <div className="p-3.5 rounded-xl bg-accent/30 border border-border/60 space-y-3">
                  <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Clock className="size-3.5 text-purple-400" />
                    Настройка срока аренды и продления
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">
                        Срок первичной аренды (по умолчанию)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          name="durationValue"
                          min="1"
                          required
                          defaultValue={editingPlan?.durationValue ?? 30}
                          placeholder="30"
                          className="w-20 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none"
                        />
                        <div className="flex-1">
                          <input type="hidden" name="durationUnit" value={planDurationUnit} />
                          <CustomSelect
                            size="sm"
                            value={planDurationUnit}
                            onChange={setPlanDurationUnit}
                            options={DURATION_UNITS.map(u => ({
                              value: u.key,
                              label: u.label
                            }))}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-muted-foreground mb-1">
                        Срок одного продления
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          name="renewalValue"
                          min="1"
                          required
                          defaultValue={editingPlan?.renewalValue ?? editingPlan?.durationValue ?? 30}
                          placeholder="30"
                          className="w-20 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground focus:outline-none"
                        />
                        <div className="flex-1">
                          <input type="hidden" name="renewalUnit" value={planRenewalUnit} />
                          <CustomSelect
                            size="sm"
                            value={planRenewalUnit}
                            onChange={setPlanRenewalUnit}
                            options={DURATION_UNITS.map(u => ({
                              value: u.key,
                              label: u.label
                            }))}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* VDS-специфичные поля */}
                {planCategory === 'VDS' && (
                  <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 space-y-3">
                    <p className="text-xs text-blue-400 font-medium flex items-center gap-1.5">
                      <Cloud className="size-3.5" />
                      Настройки VMManager6
                    </p>
                    <input type="hidden" name="vmPresetId" value={planFormPreset} />
                    <input type="hidden" name="vmClusterId" value={planFormCluster} />
                    <input type="hidden" name="vmNodeId" value={planFormNode} />
                    <input type="hidden" name="vmNodeStrategy" value={planFormNodeStrategy} />
                    <input type="hidden" name="vmIpPoolId" value={planFormIpPool} />
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1.5">Пресет</label>
                        <CustomSelect
                          options={[
                            { value: '', label: 'Не выбран', icon: <XCircle className="size-4 text-muted-foreground" /> },
                            ...vmPresets.map((preset: any) => {
                              const totalDiskMib = preset.disks?.reduce((sum: number, disk: any) => sum + (disk.size_mib || 0), 0) || 0
                              const totalDiskGib = Math.round(totalDiskMib / 1024)
                              return {
                                value: preset.id.toString(),
                                label: preset.name,
                                sublabel: `${preset.cpu_number} vCPU • ${preset.ram_mib >= 1024 ? (Number.isInteger(preset.ram_mib / 1024) ? preset.ram_mib / 1024 : (preset.ram_mib / 1024).toFixed(1)) + ' GB' : preset.ram_mib + ' MB'} RAM • ${totalDiskGib} GB SSD`,
                                icon: <Server className="size-4 text-blue-500" />
                              }
                            })
                          ]}
                          value={planFormPreset}
                          onChange={setPlanFormPreset}
                          placeholder="Выберите пресет"
                          searchable={true}
                          clearable={true}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1.5">Кластер</label>
                        <CustomSelect
                          options={[
                            { value: '', label: 'Не выбран', icon: <XCircle className="size-4 text-muted-foreground" /> },
                            ...vmClusters.filter((c: any) => c.isActive).map((cluster: any) => ({
                              value: cluster.vmManagerId.toString(),
                              label: cluster.name,
                              icon: <Globe className="size-4 text-green-500" />
                            }))
                          ]}
                          value={planFormCluster}
                          onChange={(value) => {
                            setPlanFormCluster(value)
                            // Сбрасываем выбранную ноду при смене кластера
                            setPlanFormNode('')
                          }}
                          placeholder="Выберите кластер"
                          searchable={true}
                          clearable={true}
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1.5">Нода</label>
                        {/* Debug info */}
                        {(() => {
                          console.log('[Admin] Rendering node selector:', {
                            vmNodesLength: vmNodes.length,
                            vmNodesData: vmNodes.map(n => ({ id: n.id, name: n.name, cluster: n.cluster })),
                            planFormCluster,
                            filteredNodesCount: vmNodes.filter((node: any) => !planFormCluster || node.cluster?.toString() === planFormCluster).length
                          })
                          
                          const filteredNodes = vmNodes.filter((node: any) => {
                            const matches = !planFormCluster || node.cluster?.toString() === planFormCluster
                            console.log(`[Admin] Node filter: ${node.name} (cluster: ${node.cluster}) matches cluster ${planFormCluster}: ${matches}`)
                            return matches
                          })
                          
                          console.log('[Admin] Filtered nodes count:', filteredNodes.length)
                          console.log('[Admin] Filtered nodes:', filteredNodes.map(n => ({ id: n.id, name: n.name, cluster: n.cluster })))
                          
                          return null
                        })()}
                        <CustomSelect
                          options={[
                            { value: '', label: 'Авто', icon: <Zap className="size-4 text-amber-500" /> },
                            ...vmNodes
                              .filter((node: any) => {
                                const matches = !planFormCluster || node.cluster?.toString() === planFormCluster
                                console.log(`[Admin] Node filter: ${node.name} (cluster: ${node.cluster}) matches cluster ${planFormCluster}: ${matches}`)
                                return matches
                              })
                              .map((node: any) => ({
                                value: node.id.toString(),
                                label: node.name,
                                sublabel: `${node.is_active ? 'Активна' : 'Неактивна'} • Кластер ${node.cluster || 'N/A'}`,
                                icon: <Server className="size-4 text-blue-500" />
                              }))
                          ]}
                          value={planFormNode}
                          onChange={setPlanFormNode}
                          placeholder="Выберите ноду"
                          searchable={true}
                          clearable={true}
                          disabled={!planFormCluster}
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1.5">IP Pool</label>
                        <CustomSelect
                          options={[
                            { value: '', label: 'Авто', icon: <Zap className="size-4 text-amber-500" /> },
                            ...vmIpPools.map((pool: any) => ({
                              value: pool.id.toString(),
                              label: pool.name,
                              sublabel: `${pool.family} • ${pool.available} свободно`,
                              icon: <Globe className="size-4 text-blue-500" />
                            }))
                          ]}
                          value={planFormIpPool}
                          onChange={setPlanFormIpPool}
                          placeholder="Выберите IP Pool"
                          searchable={true}
                          clearable={true}
                        />
                      </div>
                    </div>
                    
                    {/* Стратегия выбора ноды */}
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Стратегия выбора ноды</label>
                      <CustomSelect
                        options={[
                          { value: 'auto', label: 'Автоматически', sublabel: 'Умный выбор на основе нагрузки и здоровья', icon: <Zap className="size-4 text-amber-500" /> },
                          { value: 'load-balanced', label: 'Балансировка нагрузки', sublabel: 'Выбор ноды с наименьшей нагрузкой', icon: <BarChart3 className="size-4 text-blue-500" /> },
                          { value: 'health-based', label: 'По здоровью', sublabel: 'Выбор самой здоровой ноды', icon: <Heart className="size-4 text-green-500" /> },
                          { value: 'specific', label: 'Конкретная нода', sublabel: 'Использовать только выбранную ноду', icon: <Target className="size-4 text-red-500" /> }
                        ]}
                        value={planFormNodeStrategy}
                        onChange={setPlanFormNodeStrategy}
                        placeholder="Выберите стратегию"
                        searchable={false}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Выберите пресет ИЛИ кластер. Пресет определяет конфигурацию VM.
                    </p>
                    
                    {/* Дополнительные настройки VDS */}
                    <div className="pt-3 border-t border-border/50 space-y-3">
                      <p className="text-xs text-blue-400 font-medium">Дополнительные параметры</p>
                      
                      {/* Тип VDS и Локация */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1.5">Тип VDS</label>
                          <input type="hidden" name="vdsType" value={planFormVdsType} />
                          <CustomSelect
                            options={[
                              { value: 'STANDARD', label: 'VDS', icon: <Cloud className="size-4 text-blue-500" /> },
                              { value: 'PROMO', label: 'VDS PROMO', icon: <Zap className="size-4 text-amber-500" /> }
                            ]}
                            value={planFormVdsType}
                            onChange={(val) => {
                              setPlanFormVdsType(val)
                              // Если выбран PROMO, автоматически ставим Германию
                              if (val === 'PROMO') {
                                setPlanFormVdsLocation('DE')
                              }
                            }}
                            placeholder="Выберите тип"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1.5">Локация</label>
                          <input type="hidden" name="vdsLocation" value={planFormVdsLocation} />
                          <CustomSelect
                            options={
                              planFormVdsType === 'PROMO' 
                                ? [{ value: 'DE', label: 'Germany', icon: <img src="/de.png" className="size-4 rounded" /> }]
                                : [
                                    { value: 'DE', label: 'Germany', icon: <img src="/de.png" className="size-4 rounded" /> },
                                    { value: 'RU', label: 'Russia', icon: <img src="/ru.png" className="size-4 rounded" /> }
                                  ]
                            }
                            value={planFormVdsLocation}
                            onChange={setPlanFormVdsLocation}
                            placeholder="Выберите локацию"
                            disabled={planFormVdsType === 'PROMO'}
                          />
                        </div>
                      </div>
                      
                      {/* Процессор */}
                      <div>
                        <label className="block text-xs text-muted-foreground mb-1.5">Модель процессора</label>
                        <input 
                          type="text" 
                          name="cpuModel" 
                          value={planFormCpuModel}
                          onChange={(e) => setPlanFormCpuModel(e.target.value)}
                          placeholder="Intel i5-12500A" 
                          className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" 
                        />
                      </div>
                      
                      {/* Город и Страна */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1.5">Город</label>
                          <input 
                            type="text" 
                            name="city" 
                            value={planFormCity}
                            onChange={(e) => setPlanFormCity(e.target.value)}
                            placeholder="Frankfurt" 
                            className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" 
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-muted-foreground mb-1.5">Страна</label>
                          <input 
                            type="text" 
                            name="country" 
                            value={planFormCountry}
                            onChange={(e) => setPlanFormCountry(e.target.value)}
                            placeholder="Germany" 
                            className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" 
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* RAM/CPU/Disk - только для Minecraft/Coding */}
                {planCategory !== 'VDS' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">RAM (MB)</label>
                      <input type="number" name="ram" required min="128" defaultValue={editingPlan?.ram || 1024} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">CPU (%)</label>
                      <input type="number" name="cpu" required min="10" defaultValue={editingPlan?.cpu || 100} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Диск (MB)</label>
                      <input type="number" name="disk" required min="1024" defaultValue={editingPlan?.disk || 10240} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                  </div>
                )}

                {/* Скрытые поля для VDS с дефолтными значениями */}
                {planCategory === 'VDS' && (
                  <>
                    <input type="hidden" name="ram" value="0" />
                    <input type="hidden" name="cpu" value="0" />
                    <input type="hidden" name="disk" value="0" />
                    <input type="hidden" name="databases" value="0" />
                    <input type="hidden" name="backups" value="0" />
                    <input type="hidden" name="allocations" value="0" />
                  </>
                )}

                {/* БД, Бэкапы и Порты - только для Minecraft/Coding */}
                {planCategory !== 'VDS' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">БД</label>
                      <input type="number" name="databases" min="0" defaultValue={editingPlan?.databases ?? 1} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Бэкапы</label>
                      <input type="number" name="backups" min="0" defaultValue={editingPlan?.backups ?? 3} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Порты</label>
                      <input type="number" name="allocations" min="1" defaultValue={editingPlan?.allocations ?? 1} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Статус</label>
                      <input type="hidden" name="isActive" value={planFormStatus} />
                      <StatusSelect
                        options={[
                          { value: 'true', label: 'Активен', color: 'green' },
                          { value: 'false', label: 'Неактивен', color: 'red' }
                        ]}
                        value={planFormStatus}
                        onChange={setPlanFormStatus}
                        placeholder="Выберите статус"
                      />
                    </div>
                  </div>
                )}

                {/* Статус - для VDS отдельно */}
                {(planCategory === 'VDS' || editingPlan?.category === 'VDS') && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Статус</label>
                      <input type="hidden" name="isActive" value={planFormStatus} />
                      <StatusSelect
                        options={[
                          { value: 'true', label: 'Активен', color: 'green' },
                          { value: 'false', label: 'Неактивен', color: 'red' }
                        ]}
                        value={planFormStatus}
                        onChange={setPlanFormStatus}
                        placeholder="Выберите статус"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Кастомная иконка (URL)</label>
                      <input type="text" name="customIcon" placeholder="https://example.com/icon.png" defaultValue={editingPlan?.customIcon || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                  </div>
                )}

                {/* Иконки - только для Minecraft/Coding */}
                {planCategory !== 'VDS' && editingPlan?.category !== 'VDS' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Иконка mobIcon</label>
                      <input type="text" name="mobIcon" placeholder="Например: diamond" defaultValue={editingPlan?.mobIcon || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1.5">Кастомная иконка (URL)</label>
                      <input type="text" name="customIcon" placeholder="https://example.com/icon.png" defaultValue={editingPlan?.customIcon || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input type="checkbox" name="isFree" id="isFree" defaultChecked={editingPlan?.isFree || false} className="size-4 rounded border-border" />
                  <label htmlFor="isFree" className="text-xs text-muted-foreground cursor-pointer">Бесплатный тариф</label>
                </div>

                {/* Ядра - только для Minecraft/Coding */}
                {planCategory !== 'VDS' && editingPlan?.category !== 'VDS' && (
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1.5">Ядра</label>
                    <div className="max-h-32 overflow-y-auto rounded-lg bg-accent/50 border border-border">
                      {eggs.filter(e => e.isActive).length === 0 ? (
                        <p className="text-muted-foreground text-xs p-3 text-center">Нет активных ядер</p>
                      ) : (
                        eggs.filter(e => e.isActive).map((egg) => (
                          <label key={egg.id} className="flex items-center gap-2 px-3 py-2 hover:bg-accent cursor-pointer text-sm">
                            <input type="checkbox" name="allowedEggs" value={egg.id} defaultChecked={editingPlan?.eggOptions?.some(opt => opt.eggId === egg.id) || false} className="size-3.5 rounded border-border" />
                            <span className="text-foreground">{egg.name}</span>
                            {egg.nestName && <span className="text-xs text-muted-foreground">({egg.nestName})</span>}
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border">
              <button type="button" onClick={() => { setEditingPlan(null); setShowNewPlan(false) }} className="px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">Отмена</button>
              <button type="submit" form="plan-form" className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors">
                <Save className="size-3.5" />
                {editingPlan ? 'Сохранить' : 'Создать'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mounted && editingUser && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Редактировать пользователя</h2>
              <button onClick={() => setEditingUser(null)} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Имя</label>
                <input
                  type="text"
                  value={editingUserForm.name}
                  onChange={(e) => setEditingUserForm({ ...editingUserForm, name: e.target.value })}
                  placeholder="Оставить пусто для удаления"
                  className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Email</label>
                <input
                  type="email"
                  value={editingUserForm.email}
                  onChange={(e) => setEditingUserForm({ ...editingUserForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Баланс (₽)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingUserForm.balance}
                  onChange={(e) => setEditingUserForm({ ...editingUserForm, balance: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Роль</label>
                {adminRole === "ADMIN" ? (
                  <CustomSelect
                    value={editingUserForm.role}
                    onChange={(val) => setEditingUserForm({ ...editingUserForm, role: val })}
                    options={[
                      { value: "USER", label: "USER (Пользователь)", icon: <Users className="size-3.5 text-blue-400" /> },
                      { value: "SUPPORT", label: "SUPPORT (Саппорт)", icon: <Headphones className="size-3.5 text-sky-400" /> },
                      { value: "CURATOR", label: "CURATOR (Куратор)", icon: <ShieldCheck className="size-3.5 text-violet-400" /> },
                      { value: "ADMIN", label: "ADMIN (Администратор)", icon: <Shield className="size-3.5 text-rose-400" /> }
                    ]}
                  />
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                    <Shield className="size-3.5" />
                    <span>{roleLabel(editingUserForm.role)}</span>
                    <span className="text-[10px] font-mono text-muted-foreground/70 ml-auto">только ADMIN</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Новый пароль</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editingUserForm.newPassword}
                    onChange={(e) => setEditingUserForm({ ...editingUserForm, newPassword: e.target.value })}
                    placeholder="Оставить пусто без изменений"
                    className="flex-1 px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingUserForm({ ...editingUserForm, newPassword: generateRandomPassword() })}
                    className="px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground hover:bg-accent/80 transition-colors"
                  >
                    Генерировать
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleSaveUser}
                  className="flex-1 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors"
                >
                  Сохранить
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {mounted && editingNode && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Редактировать ноду</h2>
              <button onClick={() => setEditingNode(null)} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <X className="size-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.target as HTMLFormElement
                const formData = new FormData(form)
                const isFreeCheckbox = form.querySelector('input[id="nodeFree"]') as HTMLInputElement
                const priceModifierValue = formData.get('priceModifier') as string
                updateNode(editingNode.id, { priceModifier: priceModifierValue ? parseFloat(priceModifierValue) : 0, isActive: (formData.get('isActive') as string) === 'true', countryCode: selectedCountryCode, isFree: isFreeCheckbox?.checked || false, allowCreation: (formData.get('allowCreation') as string) === 'true', nodeType: selectedNodeType })
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Название</label>
                <input type="text" disabled value={editingNode.name} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-muted-foreground" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Наценка (₽)</label>
                <input 
                  type="number" 
                  name="priceModifier" 
                  step="0.01" 
                  defaultValue={editingNode.priceModifier}
                  disabled={editingNode.isFree}
                  className={`w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none transition-colors ${
                    editingNode.isFree 
                      ? 'bg-muted/30 text-muted-foreground cursor-not-allowed' 
                      : 'bg-accent text-foreground'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Локация</label>
                <div className="flex gap-1.5">
                  {[
                    { code: '', label: 'Нет' },
                    { code: 'ru', label: 'RU' },
                    { code: 'de', label: 'DE' },
                    { code: 'fr', label: 'FR' },
                    { code: 'nl', label: 'NL' },
                    { code: 'ua', label: 'UA' },
                    { code: 'br', label: 'BR' },
                    { code: 'fi', label: 'FI' },
                  ].map(({ code, label }) => (
                    <button
                      key={code}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        setSelectedCountryCode(code)
                      }}
                      className={`px-3 py-1.5 rounded border-2 transition-all text-xs font-medium ${
                        selectedCountryCode === code
                          ? 'border-blue-500 bg-blue-500/20 text-blue-400'
                          : 'border-border hover:border-border/70 text-muted-foreground'
                      }`}
                    >
                      {code === '' ? label : <img src={code === 'fi' ? '/finland.png' : `/${code}.png`} alt={label} className="w-6 h-4 object-cover rounded" />}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Статус</label>
                  <input type="hidden" name="isActive" value={editNodeActive} />
                  <CustomSelect
                    value={editNodeActive}
                    onChange={setEditNodeActive}
                    options={[
                      { value: "true", label: "Активна" },
                      { value: "false", label: "Неактивна" }
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Создание</label>
                  <input type="hidden" name="allowCreation" value={editNodeAllowCreation} />
                  <CustomSelect
                    value={editNodeAllowCreation}
                    onChange={setEditNodeAllowCreation}
                    options={[
                      { value: "true", label: "Разрешено" },
                      { value: "false", label: "Запрещено" }
                    ]}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs text-muted-foreground">Узел для (можно выбрать оба)</label>
                  {selectedNodeType === 'ALL' && (
                    <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                      Универсальный
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedNodeType === 'CODING') setSelectedNodeType('ALL')
                      else if (selectedNodeType === 'ALL') setSelectedNodeType('CODING')
                      else setSelectedNodeType('MINECRAFT')
                    }}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                      selectedNodeType === 'MINECRAFT' || selectedNodeType === 'ALL'
                        ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500'
                        : 'bg-accent border-2 border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>Minecraft</span>
                    {(selectedNodeType === 'MINECRAFT' || selectedNodeType === 'ALL') && (
                      <span className="text-xs">✓</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedNodeType === 'MINECRAFT') setSelectedNodeType('ALL')
                      else if (selectedNodeType === 'ALL') setSelectedNodeType('MINECRAFT')
                      else setSelectedNodeType('CODING')
                    }}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                      selectedNodeType === 'CODING' || selectedNodeType === 'ALL'
                        ? 'bg-blue-500/20 text-blue-400 border-2 border-blue-500'
                        : 'bg-accent border-2 border-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>Coding</span>
                    {(selectedNodeType === 'CODING' || selectedNodeType === 'ALL') && (
                      <span className="text-xs">✓</span>
                    )}
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <div className="relative">
                  <input 
                    type="checkbox" 
                    id="nodeFree" 
                    defaultChecked={editingNode.isFree || false}
                    onChange={(e) => {
                      const hiddenInput = document.querySelector('input[name="isFree"]') as HTMLInputElement
                      if (hiddenInput) hiddenInput.value = e.target.checked ? 'on' : ''
                    }}
                    className="appearance-none size-4 rounded-full border border-border bg-muted/30 checked:bg-primary checked:border-border transition-colors" 
                  />
                  <svg className="absolute inset-0 size-4 text-foreground pointer-events-none hidden checked:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-xs text-muted-foreground">Бесплатный узел</span>
                <input type="hidden" name="isFree" defaultValue={editingNode.isFree ? 'on' : ''} />
              </label>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingNode(null)} className="flex-1 px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">Отмена</button>
                <button type="submit" className="flex-1 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors">Сохранить</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {mounted && editingPromo && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-medium text-foreground">Редактировать промокод</h2>
              <button onClick={() => setEditingPromo(null)} className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                <X className="size-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.target as HTMLFormElement
                const formData = new FormData(form)
                savePromo({
                  id: editingPromo.id,
                  code: formData.get('code') as string,
                  type: formData.get('type') as 'DISCOUNT' | 'BALANCE',
                  value: parseFloat(formData.get('value') as string),
                  maxUses: formData.get('maxUses') ? parseInt(formData.get('maxUses') as string) : null,
                  expiresAt: formData.get('expiresAt') as string || null,
                })
              }}
              className="p-5 space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Код</label>
                  <input type="text" name="code" required defaultValue={editingPromo.code} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground uppercase focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Тип</label>
                  <input type="hidden" name="type" value={editPromoType} />
                  <CustomSelect
                    value={editPromoType}
                    onChange={(val) => setEditPromoType(val as any)}
                    options={[
                      { value: "DISCOUNT", label: "Скидка (%)" },
                      { value: "BALANCE", label: "Баланс (₽)" }
                    ]}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Значение</label>
                  <input type="number" name="value" required min="0" step="0.01" defaultValue={editingPromo.value} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">Макс. использований</label>
                  <input type="number" name="maxUses" min="1" defaultValue={editingPromo.maxUses || ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Истекает</label>
                <input type="datetime-local" name="expiresAt" defaultValue={editingPromo.expiresAt ? new Date(editingPromo.expiresAt).toISOString().slice(0, 16) : ''} className="w-full px-3 py-2 rounded-lg bg-accent border border-border text-sm text-foreground focus:outline-none" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setEditingPromo(null)} className="flex-1 px-4 py-2 text-sm rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">Отмена</button>
                <button type="submit" className="flex-1 px-4 py-2 text-sm rounded-lg bg-foreground text-background hover:bg-foreground/90 transition-colors">Сохранить</button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Выдача тарифа пользователю */}
      {mounted && grantUser && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                  <Gift className="size-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold text-foreground">Выдать тариф</h3>
                  <p className="text-xs text-muted-foreground">Без списания с баланса</p>
                </div>
              </div>
              <button
                onClick={() => setGrantUser(null)}
                className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="rounded-xl bg-accent/40 border border-border/50 p-3 text-xs space-y-1">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Пользователь</span>
                <span className="text-foreground font-medium truncate">{grantUser.email}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Баланс</span>
                <span className="text-foreground font-mono">{grantUser.balance.toFixed(2)} ₽</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Тариф</label>
                <CustomSelect
                  size="md"
                  options={plans.filter(p => p.isActive).map(p => ({
                    value: p.id,
                    label: `${p.name} — ${p.category} — ${p.price} ₽`
                  }))}
                  value={grantPlanId}
                  onChange={setGrantPlanId}
                />
                {grantPlanId && (() => {
                  const p = plans.find(x => x.id === grantPlanId)
                  if (!p) return null
                  if (p.category === 'VDS') {
                    return (
                      <p className={`text-[11px] ${p.vmPresetId ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {p.vmPresetId
                          ? 'У тарифа задан пресет VMManager6 — выдача недоступна. Создайте VDS-тариф без пресета.'
                          : 'Ручной VDS: будет выдан готовый сервер со склада.'}
                      </p>
                    )
                  }
                  return (
                    <p className="text-[11px] text-muted-foreground">
                      Будет создан реальный сервер в Pterodactyl. Баланс не списывается.
                    </p>
                  )
                })()}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Срок, дней</label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={grantDays}
                    onChange={e => setGrantDays(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Имя сервера</label>
                  <input
                    value={grantName}
                    onChange={e => setGrantName(e.target.value)}
                    placeholder="Например, Promo-1"
                    className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setGrantUser(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm text-muted-foreground hover:bg-accent transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={() => void grantPlanToUser()}
                disabled={grantLoading || !grantPlanId}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-semibold hover:bg-emerald-500/90 disabled:opacity-50 transition-colors"
              >
                {grantLoading ? <RefreshCw className="size-4 animate-spin" /> : <Gift className="size-4" />}
                {grantLoading ? 'Выдача...' : 'Выдать тариф'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Модальное окно одиночного переноса сервера */}
      {mounted && transferModalServer && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                  <ArrowRightLeft className="size-4" />
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold text-foreground">Перенос сервера</h3>
                  <p className="text-xs text-muted-foreground">Миграция на другую ноду Pterodactyl</p>
                </div>
              </div>
              <button 
                onClick={() => setTransferModalServer(null)}
                className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-accent/40 border border-border/50 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Сервер:</span>
                  <span className="font-semibold text-foreground">{transferModalServer.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Владелец:</span>
                  <span className="text-foreground">{transferModalServer.user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Тариф:</span>
                  <span className="text-foreground">{transferModalServer.plan.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Текущая нода:</span>
                  <span className="font-mono text-amber-400">
                    {transferModalServer.node?.name || 'Не привязана'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Целевая нода для переноса:
                </label>
                <CustomSelect
                  value={transferTargetNodeId}
                  onChange={(val) => setTransferTargetNodeId(val)}
                  options={nodes
                    .filter(n => n.id !== transferModalServer.node?.id)
                    .map(n => ({
                      value: n.id,
                      label: `${n.name} (ID: ${n.pterodactylId}) • ${n.locationName || 'Локация не указана'}`
                    }))
                  }
                  placeholder="Выберите целевую ноду"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>Внимание</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-400/90">
                  Pterodactyl автоматически создаст архив сервера, перенесет его на выбранную ноду, выделит свободный порт и запустит сервер. В процессе миграции сервер будет временно недоступен.
                </p>
              </div>

              <div className="flex items-center justify-between px-1 text-[11px]">
                {transferModalServer.pterodactylId && (
                  <a
                    href={`https://panel.ayeronode.pw/admin/servers/view/${transferModalServer.pterodactylId}/manage`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 underline"
                  >
                    <ExternalLink className="size-3" />
                    <span>Открыть в Pterodactyl Admin</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    setTransferLoading(true)
                    try {
                      const r = await fetch('/api/admin/servers', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: 'sync_pterodactyl', serverId: transferModalServer.id })
                      })
                      const d = await r.json()
                      if (r.ok) {
                        notify.success(d.message || 'Синхронизировано с Pterodactyl')
                        setTransferModalServer(null)
                        loadServers()
                      } else {
                        notify.error(d.error || 'Ошибка синхронизации')
                      }
                    } catch {
                      notify.error('Ошибка синхронизации')
                    } finally {
                      setTransferLoading(false)
                    }
                  }}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground text-[11px] cursor-pointer"
                  title="Синхронизировать ноду из Pterodactyl"
                >
                  <RefreshCw className="size-3" />
                  <span>Синхронизировать ноду</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setTransferModalServer(null)} 
                disabled={transferLoading}
                className="flex-1 px-4 py-2.5 text-xs font-semibold rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                Отмена
              </button>
              <button 
                type="button" 
                onClick={() => handleTransferServer(transferModalServer.id, transferTargetNodeId)}
                disabled={transferLoading || !transferTargetNodeId}
                className="flex-1 px-4 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                {transferLoading ? (
                  <>
                    <RefreshCw className="size-3.5 animate-spin" />
                    <span>Запуск переноса...</span>
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="size-3.5" />
                    <span>Начать перенос</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Модальное окно массовой миграции серверов */}
      {mounted && bulkTransferModalOpen && createPortal(
        (() => {
          // Вычисляем базовый список не удаленных серверов с Pterodactyl ID
          const allEligibleNonDeleted = servers.filter(s => s.status !== 'DELETED' && s.pterodactylId)
          const totalActiveCount = allEligibleNonDeleted.filter(s => s.status === 'ACTIVE').length
          const totalInactiveCount = allEligibleNonDeleted.filter(s => s.status !== 'ACTIVE').length

          // Фильтруем серверы по выбранным параметрам
          const bulkFilteredServers = allEligibleNonDeleted.filter(server => {
            // Фильтр активности
            if (bulkStatusFilter === 'active' && server.status !== 'ACTIVE') return false
            if (bulkStatusFilter === 'inactive' && server.status === 'ACTIVE') return false

            // Фильтр по исходной ноде
            if (bulkFromNodeId && bulkFromNodeId !== 'all' && server.node?.id !== bulkFromNodeId) return false

            // Поисковый запрос
            if (bulkSearchQuery.trim()) {
              const q = bulkSearchQuery.toLowerCase()
              const matchesName = server.name?.toLowerCase().includes(q)
              const matchesEmail = server.user?.email?.toLowerCase().includes(q)
              const matchesNode = server.node?.name?.toLowerCase().includes(q)
              if (!matchesName && !matchesEmail && !matchesNode) return false
            }

            return true
          })

          // Серверы, готовые к переносу (не находящиеся уже на целевой ноде)
          const bulkCanMigrateServers = bulkFilteredServers.filter(s => !bulkTargetNodeId || s.node?.id !== bulkTargetNodeId)

          const handleSwapNodes = () => {
            if (bulkFromNodeId !== 'all' && bulkTargetNodeId) {
              const prevFrom = bulkFromNodeId
              const prevTarget = bulkTargetNodeId
              setBulkFromNodeId(prevTarget)
              setBulkTargetNodeId(prevFrom)
              setBulkSelectedServerIds([])
            } else if (bulkTargetNodeId) {
              const prevTarget = bulkTargetNodeId
              const other = nodes.find(n => n.id !== prevTarget)
              setBulkFromNodeId(prevTarget)
              setBulkTargetNodeId(other?.id || '')
              setBulkSelectedServerIds([])
            }
          }

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="w-full max-w-xl rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6 shadow-sm shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
                {/* Заголовок */}
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <ArrowRightLeft className="size-4" />
                    </div>
                    <div>
                      <h3 className="font-heading text-base font-bold text-foreground">Массовый перенос серверов</h3>
                      <p className="text-xs text-muted-foreground">Перенос группы серверов между нодами Pterodactyl</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setBulkTransferModalOpen(false)}
                    className="size-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent flex items-center justify-center cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  {/* Выборка по активности: Все / Активные / Неактивные */}
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Выборка серверов по активности:
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-accent/30 rounded-xl border border-border/50">
                      <button
                        type="button"
                        onClick={() => {
                          setBulkStatusFilter('all')
                          setBulkSelectedServerIds([])
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          bulkStatusFilter === 'all'
                            ? 'bg-card text-foreground shadow-sm border border-border'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <span>Все серверы</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-accent text-muted-foreground font-mono">
                          {allEligibleNonDeleted.length}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setBulkStatusFilter('active')
                          setBulkSelectedServerIds([])
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          bulkStatusFilter === 'active'
                            ? 'bg-card text-emerald-500 shadow-sm border border-border'
                            : 'text-muted-foreground hover:text-emerald-500'
                        }`}
                      >
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        <span>Активные</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 font-mono">
                          {totalActiveCount}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setBulkStatusFilter('inactive')
                          setBulkSelectedServerIds([])
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          bulkStatusFilter === 'inactive'
                            ? 'bg-card text-amber-500 shadow-sm border border-border'
                            : 'text-muted-foreground hover:text-amber-500'
                        }`}
                      >
                        <span className="size-1.5 rounded-full bg-amber-500" />
                        <span>Неактивные</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-mono">
                          {totalInactiveCount}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Исходная нода + Кнопка Swap (Наоборот) + Целевая нода */}
                  <div className="grid grid-cols-[1fr,auto,1fr] items-end gap-2">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Исходная нода (откуда):
                      </label>
                      <CustomSelect
                        value={bulkFromNodeId}
                        onChange={(val) => {
                          setBulkFromNodeId(val)
                          setBulkSelectedServerIds([])
                        }}
                        options={[
                          {
                            value: 'all',
                            label: `Все ноды (${
                              bulkStatusFilter === 'active' 
                                ? `${totalActiveCount} акт.` 
                                : bulkStatusFilter === 'inactive' 
                                ? `${totalInactiveCount} неакт.` 
                                : `${allEligibleNonDeleted.length} всего`
                            })`,
                            sublabel: 'Перенос со всех нод'
                          },
                          ...nodes.map(n => {
                            const nodeCount = allEligibleNonDeleted.filter(s => {
                              if (s.node?.id !== n.id) return false
                              if (bulkStatusFilter === 'active') return s.status === 'ACTIVE'
                              if (bulkStatusFilter === 'inactive') return s.status !== 'ACTIVE'
                              return true
                            }).length
                            return {
                              value: n.id,
                              label: `${n.name} (${nodeCount} ${bulkStatusFilter === 'inactive' ? 'неакт.' : bulkStatusFilter === 'active' ? 'акт.' : 'серв.'})`,
                              sublabel: `ID: ${n.pterodactylId}`
                            }
                          })
                        ]}
                      />
                    </div>

                    {/* Кнопка смены мест (Наоборот S2 ⇄ S3) */}
                    <div className="pb-0.5">
                      <button
                        type="button"
                        onClick={handleSwapNodes}
                        className="size-9 rounded-xl border border-border bg-accent/40 hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-all cursor-pointer hover:scale-105 active:scale-95 shadow-sm"
                        title="Поменять ноды местами (например, с S2 на S3 или наоборот)"
                      >
                        <ArrowRightLeft className="size-4" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Целевая нода (куда):
                      </label>
                      <CustomSelect
                        value={bulkTargetNodeId}
                        onChange={(val) => {
                          setBulkTargetNodeId(val)
                          setBulkSelectedServerIds(prev => prev.filter(id => {
                            const s = servers.find(x => x.id === id)
                            return s && s.node?.id !== val
                          }))
                        }}
                        options={nodes
                          .filter(n => bulkFromNodeId === 'all' || n.id !== bulkFromNodeId)
                          .map(n => ({
                            value: n.id,
                            label: `${n.name} (ID: ${n.pterodactylId})`
                          }))}
                        placeholder="Выберите целевую ноду"
                      />
                    </div>
                  </div>

                  {/* Подсказка при выборе неактивных серверов */}
                  {bulkStatusFilter === 'inactive' && (
                    <div className="text-[11px] text-amber-500/90 bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded-xl flex items-center gap-2">
                      <AlertCircle className="size-3.5 shrink-0" />
                      <span>
                        Выбран режим неактивных серверов (выключенные и приостановленные). Вы можете выбрать конкретную ноду (например, S2) и целевую ноду (S3), либо нажать кнопку стрелок для смены направления.
                      </span>
                    </div>
                  )}

                  {/* Список серверов и поиск */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="font-semibold text-foreground">
                          Серверы для переноса:
                        </label>
                        {bulkCanMigrateServers.length > 0 && (
                          <span className="text-[11px] text-muted-foreground">
                            (выбрано <span className="font-bold text-primary">{bulkSelectedServerIds.length}</span> из {bulkCanMigrateServers.length})
                          </span>
                        )}
                      </div>

                      {bulkCanMigrateServers.length > 0 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const canMigrateIds = bulkCanMigrateServers.map(s => s.id)
                              if (bulkSelectedServerIds.length === canMigrateIds.length) {
                                setBulkSelectedServerIds([])
                              } else {
                                setBulkSelectedServerIds(canMigrateIds)
                              }
                            }}
                            className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                          >
                            {bulkSelectedServerIds.length === bulkCanMigrateServers.length
                              ? 'Снять выбор'
                              : `Выбрать все (${bulkCanMigrateServers.length})`}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Поиск если серверов больше 4 */}
                    {bulkFilteredServers.length > 4 && (
                      <div className="relative">
                        <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="text"
                          value={bulkSearchQuery}
                          onChange={(e) => setBulkSearchQuery(e.target.value)}
                          placeholder="Поиск по названию сервера, владельцу или ноде..."
                          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-border bg-accent/20 focus:outline-none focus:border-primary placeholder:text-muted-foreground/60 transition-colors"
                        />
                        {bulkSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setBulkSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                          >
                            <X className="size-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Контейнер со списком */}
                    <div className="max-h-60 overflow-y-auto space-y-1 rounded-xl border border-border bg-accent/20 p-2 divide-y divide-border/30">
                      {bulkFilteredServers.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground text-xs space-y-1">
                          <p className="font-medium">Серверы по выбранным фильтрам не найдены</p>
                          <p className="text-[11px] text-muted-foreground/60">
                            {bulkStatusFilter === 'active' && 'На выбранной ноде нет активных (онлайн) серверов'}
                            {bulkStatusFilter === 'inactive' && 'На выбранной ноде нет неактивных серверов'}
                            {bulkStatusFilter === 'all' && 'На этой ноде нет серверов'}
                          </p>
                        </div>
                      ) : (
                        bulkFilteredServers.map(server => {
                          const isAlreadyOnTarget = Boolean(bulkTargetNodeId && server.node?.id === bulkTargetNodeId)
                          const isChecked = bulkSelectedServerIds.includes(server.id)

                          return (
                            <label
                              key={server.id}
                              className={`flex items-center justify-between p-2 rounded-xl transition-all ${
                                isAlreadyOnTarget
                                  ? 'opacity-40 bg-accent/10 cursor-not-allowed'
                                  : isChecked
                                  ? 'bg-primary/10 border border-primary/20 cursor-pointer'
                                  : 'hover:bg-accent/40 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={isAlreadyOnTarget}
                                  onChange={(e) => {
                                    if (isAlreadyOnTarget) return
                                    if (e.target.checked) {
                                      setBulkSelectedServerIds(prev => [...prev, server.id])
                                    } else {
                                      setBulkSelectedServerIds(prev => prev.filter(id => id !== server.id))
                                    }
                                  }}
                                  className="rounded border-border text-primary focus:ring-0 size-4 cursor-pointer disabled:cursor-not-allowed shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="font-medium text-foreground truncate">{server.name}</p>
                                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-accent text-muted-foreground font-mono shrink-0">
                                      {server.node?.name || 'Без ноды'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-muted-foreground truncate">
                                    {server.user?.email || 'Без владельца'} • {server.plan?.name || 'Тариф'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                {isAlreadyOnTarget ? (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent text-muted-foreground italic">
                                    уже на целевой ноде
                                  </span>
                                ) : (
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                    server.status === 'ACTIVE'
                                      ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                      : server.status === 'SUSPENDED'
                                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                      : server.status === 'OFF'
                                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                      : 'bg-accent text-muted-foreground'
                                  }`}>
                                    {statusLabels[server.status] || server.status}
                                  </span>
                                )}
                              </div>
                            </label>
                          )
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Нижняя панель с кнопками */}
                <div className="flex items-center justify-between pt-2 border-t border-border gap-2">
                  <div className="text-[11px] text-muted-foreground">
                    {bulkSelectedServerIds.length > 0 ? (
                      <span>
                        К переносу: <strong className="text-foreground">{bulkSelectedServerIds.length}</strong> серв.
                      </span>
                    ) : (
                      <span>Выберите серверы для запуска миграции</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => setBulkTransferModalOpen(false)} 
                      disabled={bulkTransferLoading}
                      className="px-4 py-2 text-xs font-semibold rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                    >
                      Отмена
                    </button>
                    <button 
                      type="button" 
                      onClick={handleBulkTransfer}
                      disabled={bulkTransferLoading || !bulkTargetNodeId || bulkSelectedServerIds.length === 0}
                      className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-primary/20 cursor-pointer"
                    >
                      {bulkTransferLoading ? (
                        <>
                          <RefreshCw className="size-3.5 animate-spin" />
                          <span>Перенос ({bulkSelectedServerIds.length})...</span>
                        </>
                      ) : (
                        <>
                          <ArrowRightLeft className="size-3.5" />
                          <span>Перенести ({bulkSelectedServerIds.length})</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })(),
        document.body
      )}

      {mounted && cardUser && (
        <AdminUserCard
          user={cardUser}
          onClose={() => setCardUser(null)}
          onChanged={() => { loadUsers() }}
          onOpenLimits={(user) => setLimitsUser(user as User)}
          onEdit={(user) => handleEditUserOpen(user as User)}
        />
      )}

      {mounted && limitsUser && (
        <UserLimitsModal
          user={limitsUser}
          plans={plans}
          onClose={() => setLimitsUser(null)}
        />
      )}
    </div>
  )
}
