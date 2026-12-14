"use client"

import Link from "next/link"
import { 
  Server, Plus, Loader2, ExternalLink, ChevronDown, Trash2, Clock, 
  Calendar, RefreshCw, Cloud, Monitor, Globe, Copy, Dices, Eye, 
  EyeOff, Check, MemoryStick, Cpu, HardDrive, Wallet, Activity, 
  Code, Key, Terminal, Play, Square, RotateCw, Zap, Search, X, 
  Filter, Sparkles 
} from "lucide-react"
import { User, ServerData, VdsServer, locationFlags } from "../types"
import { formatBytes, formatUsedBytes, calculateRefund, formatTimeRemaining } from "../utils"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "sonner"
import { OtherServicesSection } from "./other-services-section-new"
import { StartupCommandModal } from "../modals/startup-command-modal"

// Генерация случайного пароля
function generatePassword(length: number = 16): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
  let password = "aA1!"
  for (let i = 4; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password.split('').sort(() => Math.random() - 0.5).join('')
}

// OS логотипы
const osLogos: Record<string, string> = {
  ubuntu: "https://cdn.simpleicons.org/ubuntu/E95420",
  debian: "https://cdn.simpleicons.org/debian/A81D33",
  centos: "https://raw.githubusercontent.com/devicons/devicon/master/icons/centos/centos-original.svg",
  windows: "https://raw.githubusercontent.com/devicons/devicon/master/icons/windows11/windows11-original.svg",
  freebsd: "https://cdn.simpleicons.org/freebsd/AB2B28",
  alma: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/AlmaLinux_Icon_Logo.svg/960px-AlmaLinux_Icon_Logo.svg.png",
  almalinux: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/AlmaLinux_Icon_Logo.svg/960px-AlmaLinux_Icon_Logo.svg.png",
  rocky: "https://cdn.simpleicons.org/rockylinux/10B981",
  oracle: "https://www.svgrepo.com/show/448245/oracle.svg",
}

function getOsLogo(osName: string): string | null {
  const nameLower = osName.toLowerCase()
  for (const [key, url] of Object.entries(osLogos)) {
    if (nameLower.includes(key)) return url
  }
  return null
}

interface ServersTabProps {
  user: User
  servers: ServerData[]
  vdsServers: VdsServer[]
  loadingServers: boolean
  loadingVds: boolean
  expandedServerId: string | null
  setExpandedServerId: (id: string | null) => void
  onDeleteClick: (server: ServerData) => void
  onRenewServer?: (serverId: string) => Promise<void>
  renewingServerId?: string | null
  osImages?: Array<{ vmManagerId: number; name: string }>
  onReinstallVds?: (hostId: number, osId: number, password: string) => Promise<void>
  reinstallingVdsId?: number | null
  onRenewVds?: (hostId: number) => Promise<void>
  renewingVdsId?: number | null
  onPowerAction?: (serverId: string, signal: 'start' | 'stop' | 'restart') => Promise<void>
  powerActionLoading?: string | null
}

export function ServersTab({
  user,
  servers,
  vdsServers,
  loadingServers,
  loadingVds,
  expandedServerId,
  setExpandedServerId,
  onDeleteClick,
  onRenewServer,
  renewingServerId,
  osImages,
  onReinstallVds,
  reinstallingVdsId,
  onRenewVds,
  renewingVdsId,
  onPowerAction,
  powerActionLoading,
}: ServersTabProps) {
  const [expandedVdsId, setExpandedVdsId] = useState<string | null>(null)
  const [openingPanelId, setOpeningPanelId] = useState<number | null>(null)
  const [otherServicesCount, setOtherServicesCount] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const totalServers = servers.length + vdsServers.length + otherServicesCount
  const isLoading = loadingServers || loadingVds

  const activeCount = servers.filter(s => s.status === 'ACTIVE').length + vdsServers.filter(s => s.status === 'ACTIVE' || s.status === 'running').length
  const totalMonthlySpend = servers.reduce((acc, s) => acc + s.plan.price, 0) + vdsServers.reduce((acc, s) => acc + (s.price || 0), 0)

  const [categoriesConfig, setCategoriesConfig] = useState<Array<{ key: string; name: string }>>([])

  useEffect(() => {
    fetch('/api/public/plans')
      .then(r => r.json())
      .then(d => {
        if (d.categories && Array.isArray(d.categories)) {
          setCategoriesConfig(d.categories)
        }
      })
      .catch(() => {})
  }, [])
  const [startupModalServer, setStartupModalServer] = useState<ServerData | null>(null)

  // Password change modal state (moved to parent level)
  const [passwordModalVds, setPasswordModalVds] = useState<VdsServer | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [isGeneratingNew, setIsGeneratingNew] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [isClosingPasswordModal, setIsClosingPasswordModal] = useState(false)

  // Reinstall modal state (moved to parent level)
  const [reinstallModalVds, setReinstallModalVds] = useState<VdsServer | null>(null)
  const [reinstallOs, setReinstallOs] = useState<number | null>(null)
  const [reinstallPassword, setReinstallPassword] = useState('')
  const [showReinstallPassword, setShowReinstallPassword] = useState(false)
  const [isGeneratingReinstall, setIsGeneratingReinstall] = useState(false)
  const [isClosingReinstallModal, setIsClosingReinstallModal] = useState(false)
  const [openOsDropdown, setOpenOsDropdown] = useState<string | null>(null)
  const reinstallDropdownRef = useRef<HTMLDivElement>(null)

  // Close OS dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (reinstallDropdownRef.current && !reinstallDropdownRef.current.contains(e.target as HTMLElement)) {
        setOpenOsDropdown(null)
      }
    }
    if (openOsDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openOsDropdown])

  // Генерация пароля для смены
  const generateAnimatedNewPassword = useCallback(() => {
    setIsGeneratingNew(true)
    setNewPassword('')
    
    const targetPassword = generatePassword()
    let currentIndex = 0
    
    const interval = setInterval(() => {
      if (currentIndex <= targetPassword.length) {
        setNewPassword(targetPassword.slice(0, currentIndex))
        currentIndex++
      } else {
        clearInterval(interval)
        setIsGeneratingNew(false)
      }
    }, 30)
  }, [])

  // Генерация пароля для переустановки
  const generateAnimatedReinstallPassword = useCallback(() => {
    setIsGeneratingReinstall(true)
    setReinstallPassword('')
    
    const targetPassword = generatePassword()
    let currentIndex = 0
    
    const interval = setInterval(() => {
      if (currentIndex <= targetPassword.length) {
        setReinstallPassword(targetPassword.slice(0, currentIndex))
        currentIndex++
      } else {
        clearInterval(interval)
        setIsGeneratingReinstall(false)
      }
    }, 30)
  }, [])

  // Закрытие модалки пароля
  const closePasswordModal = useCallback(() => {
    setIsClosingPasswordModal(true)
    setTimeout(() => {
      setPasswordModalVds(null)
      setNewPassword('')
      setShowNewPassword(false)
      setIsClosingPasswordModal(false)
    }, 150)
  }, [])

  // Закрытие модалки переустановки
  const closeReinstallModal = useCallback(() => {
    setIsClosingReinstallModal(true)
    setTimeout(() => {
      setReinstallModalVds(null)
      setReinstallOs(null)
      setReinstallPassword('')
      setShowReinstallPassword(false)
      setOpenOsDropdown(null)
      setIsClosingReinstallModal(false)
    }, 150)
  }, [])

  // Смена пароля VDS
  const handleChangePassword = useCallback(async () => {
    if (!passwordModalVds || newPassword.length < 8 || changingPassword) return
    
    setChangingPassword(true)
    try {
      const res = await fetch(`/api/user/vds/${passwordModalVds.vmmanager6_host_id}/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword })
      })
      const data = await res.json()
      
      if (res.ok && data.success) {
        toast.success('Пароль успешно изменён!')
        closePasswordModal()
      } else {
        toast.error(data.error || 'Не удалось изменить пароль')
      }
    } catch (error) {
      console.error('Password change error:', error)
      toast.error('Ошибка при смене пароля')
    } finally {
      setChangingPassword(false)
    }
  }, [newPassword, passwordModalVds, closePasswordModal, changingPassword])

  // Открыть панель VMManager через SSO
  const openVdsPanel = useCallback(async (hostId: number) => {
    setOpeningPanelId(hostId)
    try {
      const res = await fetch(`/api/user/vds/${hostId}/panel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await res.json()
      
      if (res.ok && data.panelUrl) {
        window.open(data.panelUrl, '_blank')
      } else {
        toast.error(data.error || 'Не удалось открыть панель')
      }
    } catch (error) {
      console.error('Panel open error:', error)
      toast.error('Ошибка при открытии панели')
    } finally {
      setOpeningPanelId(null)
    }
  }, [])

  const filteredServers = servers.filter(s => {
    const q = searchQuery.trim().toLowerCase()
    const matchesSearch = !q || 
      s.name.toLowerCase().includes(q) || 
      s.plan.name.toLowerCase().includes(q)
    const matchesCat = categoryFilter === "ALL" || (s.plan?.category || 'MINECRAFT') === categoryFilter
    return matchesSearch && matchesCat
  })

  const filteredVds = vdsServers.filter(v => {
    const q = searchQuery.trim().toLowerCase()
    const ipStr = v.ip_address || (v.ip_addresses && v.ip_addresses[0]) || ""
    const matchesSearch = !q || 
      v.name.toLowerCase().includes(q) || 
      ipStr.includes(q) ||
      (v.planName && v.planName.toLowerCase().includes(q))
    const matchesCat = categoryFilter === "ALL" || categoryFilter === "VDS"
    return matchesSearch && matchesCat
  })

  const showOtherServices = categoryFilter === "ALL" || categoryFilter === "OTHER"
  const hasResults = filteredServers.length > 0 || filteredVds.length > 0 || (showOtherServices && otherServicesCount > 0)

  return (
    <>
      <div className="max-w-6xl mx-auto pb-8 animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
        
        {/* Заголовок страницы и действия */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-card-foreground tracking-tight">Мои серверы</h1>
            <div className="flex items-center gap-2 mt-2.5 flex-wrap font-mono">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted border border-border text-xs text-muted-foreground">
                <Server className="size-3.5 text-muted-foreground" />
                <span>Всего: <strong className="text-card-foreground">{totalServers}</strong></span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted border border-border text-xs text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 font-semibold">{activeCount}</span> онлайн
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted border border-border text-xs text-muted-foreground">
                <Wallet className="size-3.5 text-muted-foreground" />
                <span>Расход: <strong className="text-card-foreground">{totalMonthlySpend} ₽/мес</strong></span>
              </span>
            </div>
          </div>
          
          <Link 
            href="/client/create"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all shadow-md shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Создать сервер</span>
          </Link>
        </div>

        {/* Панель поиска и фильтрации */}
        {totalServers > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Поисковая строка */}
            <div className="relative flex-1">
              <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по названию или тарифу..."
                className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-card border border-border text-xs text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:bg-surface transition-all font-mono"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Вкладки категорий */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {(() => {
                const dynamicTabs = categoriesConfig.map(c => ({
                  key: c.key,
                  label: c.name,
                  count: c.key === "VDS" 
                    ? vdsServers.length 
                    : servers.filter(s => (s.plan?.category || '').toUpperCase() === c.key.toUpperCase()).length
                }))

                const knownKeys = new Set(["ALL", "OTHER", ...categoriesConfig.map(c => c.key.toUpperCase())])
                const extraServerCats = Array.from(new Set(servers.map(s => (s.plan?.category || 'MINECRAFT').toUpperCase())))
                  .filter(k => !knownKeys.has(k))
                  .map(k => ({
                    key: k,
                    label: k,
                    count: servers.filter(s => (s.plan?.category || '').toUpperCase() === k).length
                  }))

                const allTabs = [
                  { key: "ALL", label: "Все", count: totalServers },
                  ...dynamicTabs,
                  ...extraServerCats,
                  ...(vdsServers.length > 0 && !categoriesConfig.some(c => c.key === "VDS") ? [{ key: "VDS", label: "VDS", count: vdsServers.length }] : []),
                  ...(otherServicesCount > 0 ? [{ key: "OTHER", label: "Другие", count: otherServicesCount }] : []),
                ]

                return allTabs.filter(t => t.count > 0 || t.key === "ALL").map((tab) => {
                  const isActive = categoryFilter === tab.key
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setCategoryFilter(tab.key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-mono transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "bg-primary text-primary-foreground font-semibold shadow-sm scale-[1.02]"
                          : "bg-muted hover:bg-accent border border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-muted text-foreground font-bold' : 'bg-muted text-muted-foreground'}`}>
                        {tab.count}
                      </span>
                    </button>
                  )
                })
              })()}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Пустое состояние - если вообще нет серверов */}
            {totalServers === 0 && (
              <div className="rounded-3xl border border-dashed border-border bg-card p-10 sm:p-14 text-center space-y-3 backdrop-blur-xl">
                <div className="size-14 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground mx-auto">
                  <Server className="size-7" />
                </div>
                <h2 className="font-heading text-lg font-bold text-card-foreground">У вас пока нет активных серверов</h2>
                <p className="text-muted-foreground text-xs max-w-md mx-auto">
                  Создайте свой первый игровой сервер или VDS инстанс за пару минут.
                </p>
                <div className="pt-2">
                  <Link 
                    href="/client/create"
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-md"
                  >
                    <Plus className="size-4" />
                    Создать первый сервер
                  </Link>
                </div>
              </div>
            )}

            {/* Если поиск не дал результатов */}
            {totalServers > 0 && !hasResults && (
              <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
                <p className="font-semibold text-card-foreground text-sm">Ничего не найдено</p>
                <p className="mt-1">По запросу «{searchQuery}» нет совпадающих серверов.</p>
                <button
                  type="button"
                  onClick={() => { setSearchQuery(""); setCategoryFilter("ALL") }}
                  className="mt-3 text-emerald-400 hover:underline font-mono"
                >
                  Сбросить фильтры
                </button>
              </div>
            )}

            {/* VDS серверы */}
            {filteredVds.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <Cloud className="size-4 text-blue-400" />
                  <span>VDS инстансы ({filteredVds.length})</span>
                </div>
                {filteredVds.map((vds) => (
                  <VdsCard
                    key={vds.id}
                    vds={vds}
                    isExpanded={expandedVdsId === vds.id}
                    onToggle={() => setExpandedVdsId(expandedVdsId === vds.id ? null : vds.id)}
                    openingPanelId={openingPanelId}
                    onOpenPanel={openVdsPanel}
                    onRenew={onRenewVds}
                    renewingId={renewingVdsId}
                    userBalance={user.balance}
                    onChangePassword={() => setPasswordModalVds(vds)}
                    onReinstallClick={() => setReinstallModalVds(vds)}
                    reinstallingId={reinstallingVdsId}
                  />
                ))}
              </div>
            )}

            {/* Другие сервисы (Dedicated, Домены, StorageBox) */}
            {showOtherServices && (
              <OtherServicesSection 
                userBalance={user.balance}
                onBalanceUpdate={async () => {
                  const res = await fetch('/api/auth/me')
                  if (res.ok) {
                    const data = await res.json()
                  }
                }}
                onServicesLoaded={(count) => setOtherServicesCount(count)}
              />
            )}

            {/* Группировка серверов по категориям */}
            {(() => {
              const presentCategories = Array.from(new Set(filteredServers.map(s => s.plan?.category || 'MINECRAFT')))
              
              return presentCategories.map((catKey) => {
                const catServers = filteredServers.filter(s => (s.plan?.category || 'MINECRAFT') === catKey)
                if (catServers.length === 0) return null
                
                const catInfo = categoriesConfig.find(c => c.key === catKey)
                const catName = catInfo?.name || (catKey === 'MINECRAFT' ? 'Игровые серверы' : catKey === 'CODING' ? 'Coding серверы' : catKey)
                const isCoding = catKey === 'CODING'

                return (
                  <div key={catKey} className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {catKey === 'MINECRAFT' ? <Server className="size-4 text-emerald-400" /> : catKey === 'CODING' ? <Code className="size-4 text-purple-400" /> : <Zap className="size-4 text-amber-400" />}
                      <span>{catName} ({catServers.length})</span>
                    </div>
                    {catServers.map((server) => {
                      const isExpanded = expandedServerId === server.id
                      return (
                        <ServerCard
                          key={server.id}
                          server={server}
                          user={user}
                          isExpanded={isExpanded}
                          onToggle={() => setExpandedServerId(isExpanded ? null : server.id)}
                          onDeleteClick={() => onDeleteClick(server)}
                          onRenewServer={onRenewServer}
                          isRenewing={renewingServerId === server.id}
                          isCoding={isCoding}
                          onStartupClick={() => setStartupModalServer(server)}
                          onPowerAction={onPowerAction}
                          powerActionLoading={powerActionLoading}
                        />
                      )
                    })}
                  </div>
                )
              })
            })()}
          </div>
        )}
      </div>

      {/* Модальное окно смены пароля VDS - на уровне всего экрана */}
      {passwordModalVds && (
        <div 
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm ${isClosingPasswordModal ? 'animate-out fade-out duration-150' : 'animate-in fade-in duration-200'}`} 
          onClick={closePasswordModal}
        >
          <div 
            className={`bg-card border border-border rounded-2xl p-6 w-full max-w-md mx-4 ${isClosingPasswordModal ? 'animate-out zoom-out-95 duration-150' : 'animate-in zoom-in-95 duration-200'}`} 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="size-10 rounded-xl bg-muted border border-border text-muted-foreground flex items-center justify-center">
                <Key className="size-5 text-blue-500" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Смена пароля</h3>
                <p className="text-xs text-muted-foreground">Сервер: {passwordModalVds.name}</p>
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4">
              Введите новый пароль root для вашего VDS сервера.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
                  <Key className="size-4" />
                  Новый пароль
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Минимум 8 символов"
                      disabled={isGeneratingNew}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground font-mono transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(newPassword).then(() => toast.success('Скопировано!'))}
                    disabled={!newPassword}
                    className="size-10 shrink-0 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center justify-center transition-all disabled:opacity-50"
                    title="Скопировать"
                  >
                    <Copy className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={generateAnimatedNewPassword}
                    disabled={isGeneratingNew}
                    className={`size-10 shrink-0 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center justify-center transition-all duration-300 ${isGeneratingNew ? 'animate-spin' : 'hover:rotate-180'}`}
                    title="Сгенерировать пароль"
                  >
                    <Dices className="size-4" />
                  </button>
                </div>
                {newPassword && (
                  <p className={`text-xs mt-1.5 transition-all duration-300 ${newPassword.length >= 8 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {newPassword.length >= 8 ? '✓ Пароль достаточно длинный' : `Ещё ${8 - newPassword.length} символов`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={closePasswordModal}
                className="flex-1 rounded-lg border border-border py-2 text-sm font-medium text-foreground hover:bg-muted/50 transition-all duration-200"
              >
                Отмена
              </button>
              <button
                onClick={handleChangePassword}
                disabled={newPassword.length < 8 || changingPassword}
                className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all duration-200 disabled:opacity-50"
              >
                {changingPassword ? (
                  <Loader2 className="size-4 animate-spin mx-auto" />
                ) : (
                  'Сменить пароль'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно переустановки ОС - на уровне всего экрана */}
      {reinstallModalVds && (
        <div 
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm ${isClosingReinstallModal ? 'animate-out fade-out duration-150' : 'animate-in fade-in duration-200'}`} 
          onClick={closeReinstallModal}
        >
          <div 
            className={`bg-card border border-border rounded-2xl p-6 w-full max-w-lg mx-4 ${isClosingReinstallModal ? 'animate-out zoom-out-95 duration-150' : 'animate-in zoom-in-95 duration-200'}`} 
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="size-10 rounded-xl bg-muted border border-border text-muted-foreground flex items-center justify-center">
                <RefreshCw className="size-5 text-amber-500" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Переустановка ОС</h3>
                <p className="text-xs text-muted-foreground">Сервер: {reinstallModalVds.name}</p>
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground mb-4">
              Все данные на сервере будут удалены. Это действие необратимо.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
                  <Monitor className="size-4" />
                  Операционная система
                </label>
                {osImages && osImages.length > 0 ? (
                  <div ref={reinstallDropdownRef} className="grid grid-cols-2 gap-2">
                    {(() => {
                      const groups: Record<string, typeof osImages> = {}
                      osImages.forEach(os => {
                        const name = os.name.toLowerCase()
                        let group = "Другие"
                        if (name.includes("ubuntu")) group = "Ubuntu"
                        else if (name.includes("debian")) group = "Debian"
                        else if (name.includes("centos")) group = "CentOS"
                        else if (name.includes("alma")) group = "AlmaLinux"
                        else if (name.includes("rocky")) group = "Rocky Linux"
                        else if (name.includes("windows")) group = "Windows"
                        if (!groups[group]) groups[group] = []
                        groups[group].push(os)
                      })
                      
                      const osColors: Record<string, { bg: string, border: string, selected: string }> = {
                        "Ubuntu": { bg: "from-orange-500/20 to-orange-500/5", border: "border-orange-500/30", selected: "ring-orange-500/30" },
                        "Debian": { bg: "from-red-500/20 to-red-500/5", border: "border-red-500/30", selected: "ring-red-500/30" },
                        "CentOS": { bg: "from-purple-500/20 to-purple-500/5", border: "border-purple-500/30", selected: "ring-purple-500/30" },
                        "AlmaLinux": { bg: "from-blue-500/20 to-blue-500/5", border: "border-blue-500/30", selected: "ring-blue-500/30" },
                        "Rocky Linux": { bg: "from-emerald-500/20 to-emerald-500/5", border: "border-emerald-500/30", selected: "ring-emerald-500/30" },
                        "Windows": { bg: "from-cyan-500/20 to-cyan-500/5", border: "border-cyan-500/30", selected: "ring-cyan-500/30" },
                        "Другие": { bg: "from-gray-500/20 to-gray-500/5", border: "border-gray-500/30", selected: "ring-gray-500/30" }
                      }
                      
                      const groupOrder = ["Ubuntu", "Debian", "CentOS", "AlmaLinux", "Rocky Linux", "Windows", "Другие"]
                      const sortedGroups = groupOrder.filter(g => groups[g]?.length > 0)
                      
                      return sortedGroups.map(groupName => {
                        const versions = groups[groupName].sort((a, b) => b.name.localeCompare(a.name))
                        const isSelected = versions.some(v => v.vmManagerId === reinstallOs)
                        const selectedVersion = versions.find(v => v.vmManagerId === reinstallOs)
                        const logo = getOsLogo(groupName)
                        const colors = osColors[groupName] || osColors["Другие"]
                        const isOpen = openOsDropdown === groupName
                        
                        return (
                          <div 
                            key={groupName}
                            className={`relative rounded-xl border p-3 transition-all duration-200 ${
                              isSelected 
                                ? `bg-gradient-to-br ${colors.bg} ${colors.border} ring-2 ${colors.selected}` 
                                : `border-border/50 bg-card/30 hover:bg-card/50 hover:border-border`
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute top-2 right-2 size-5 rounded-full bg-foreground flex items-center justify-center">
                                <Check className="size-2.5 text-background" />
                              </div>
                            )}
                            
                            <div className="flex items-center gap-2.5 mb-2.5">
                              <div className={`size-10 rounded-lg flex items-center justify-center ${isSelected ? 'bg-muted' : 'bg-muted/50'}`}>
                                {logo ? <img src={logo} alt={groupName} className="size-6 object-contain" /> : <Monitor className="size-5 text-muted-foreground" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm text-foreground truncate">{groupName}</h4>
                                <p className="text-[10px] text-muted-foreground">{versions.length} {versions.length === 1 ? 'версия' : versions.length < 5 ? 'версии' : 'версий'}</p>
                              </div>
                            </div>
                            
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenOsDropdown(isOpen ? null : groupName)}
                                className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-medium transition-all ${
                                  isSelected 
                                    ? 'border-foreground/20 bg-background/60 text-foreground' 
                                    : 'border-border/50 bg-background/40 text-muted-foreground hover:text-foreground hover:border-border'
                                }`}
                              >
                                <span className="truncate">
                                  {selectedVersion 
                                    ? (selectedVersion.name.replace(/ubuntu|debian|centos|almalinux|rocky linux|windows/gi, '').trim() || selectedVersion.name)
                                    : 'Выбрать версию'}
                                </span>
                                <ChevronDown className={`size-3.5 shrink-0 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                              </button>
                              
                              {isOpen && (
                                <div className="absolute z-50 w-full mt-1 rounded-lg border border-border/50 bg-card shadow-lg overflow-hidden">
                                  <div className="max-h-32 overflow-y-auto">
                                    {versions.map(v => {
                                      const versionName = v.name.replace(/ubuntu|debian|centos|almalinux|rocky linux|windows/gi, '').trim() || v.name
                                      const isVersionSelected = v.vmManagerId === reinstallOs
                                      return (
                                        <button
                                          key={v.vmManagerId}
                                          type="button"
                                          onClick={() => {
                                            setReinstallOs(v.vmManagerId)
                                            setOpenOsDropdown(null)
                                          }}
                                          className={`w-full flex items-center justify-between px-2.5 py-2 text-xs transition-colors ${
                                            isVersionSelected 
                                              ? 'bg-foreground/10 text-foreground font-medium' 
                                              : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                          }`}
                                        >
                                          <span>{versionName}</span>
                                          {isVersionSelected && <Check className="size-3 text-foreground" />}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })
                    })()}
                  </div>
                ) : (
                  <div className="rounded-lg border border-border/50 bg-card/30 px-3 py-2.5 text-sm text-muted-foreground">Нет доступных ОС</div>
                )}
              </div>
              
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
                  <Key className="size-4" />
                  Новый пароль root
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showReinstallPassword ? "text" : "password"}
                      value={reinstallPassword}
                      onChange={(e) => setReinstallPassword(e.target.value)}
                      placeholder="Минимум 8 символов"
                      disabled={isGeneratingReinstall}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-10 text-sm text-foreground font-mono transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowReinstallPassword(!showReinstallPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showReinstallPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={generateAnimatedReinstallPassword}
                    disabled={isGeneratingReinstall}
                    className={`size-10 shrink-0 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted/50 flex items-center justify-center transition-all duration-300 ${isGeneratingReinstall ? 'animate-spin' : 'hover:rotate-180'}`}
                    title="Сгенерировать пароль"
                  >
                    <Dices className="size-4" />
                  </button>
                </div>
                {reinstallPassword && (
                  <p className={`text-xs mt-1.5 transition-all duration-300 ${reinstallPassword.length >= 8 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {reinstallPassword.length >= 8 ? '✓ Пароль достаточно длинный' : `Ещё ${8 - reinstallPassword.length} символов`}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={closeReinstallModal}
                className="flex-1 rounded-lg border border-border py-2 text-sm font-medium text-foreground hover:bg-muted/50 transition-all duration-200"
              >
                Отмена
              </button>
              <button
                onClick={async () => {
                  if (reinstallOs && reinstallPassword.length >= 8 && onReinstallVds && reinstallModalVds) {
                    await onReinstallVds(reinstallModalVds.vmmanager6_host_id, reinstallOs, reinstallPassword)
                    closeReinstallModal()
                  }
                }}
                disabled={!reinstallOs || reinstallPassword.length < 8 || reinstallingVdsId === reinstallModalVds?.vmmanager6_host_id}
                className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all duration-200 disabled:opacity-50"
              >
                {reinstallingVdsId === reinstallModalVds?.vmmanager6_host_id ? (
                  <Loader2 className="size-4 animate-spin mx-auto" />
                ) : (
                  'Переустановить'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Модальное окно настройки команды запуска */}
      {startupModalServer && (
        <StartupCommandModal
          serverId={startupModalServer.id}
          serverName={startupModalServer.name}
          currentPreset={startupModalServer.startupPreset}
          currentCommand={startupModalServer.startupCommand}
          onClose={() => setStartupModalServer(null)}
          onSuccess={() => {
            // Reload servers
            window.location.reload()
          }}
        />
      )}
    </>
  )
}

// VDS Card Component
interface VdsCardProps {
  vds: VdsServer
  isExpanded: boolean
  onToggle: () => void
  openingPanelId: number | null
  onOpenPanel: (hostId: number) => void
  onRenew?: (hostId: number) => Promise<void>
  renewingId?: number | null
  userBalance?: number
  onChangePassword?: () => void
  onReinstallClick?: () => void
  reinstallingId?: number | null
}

function VdsCard({ vds, isExpanded, onToggle, openingPanelId, onOpenPanel, onRenew, renewingId, userBalance, onChangePassword, onReinstallClick, reinstallingId }: VdsCardProps) {
  const [copied, setCopied] = useState(false)
  const [showIp, setShowIp] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  
  const statusConfig: Record<string, { color: string; label: string }> = {
    running: { color: 'emerald', label: 'Работает' },
    active: { color: 'emerald', label: 'Активен' },
    stopped: { color: 'red', label: 'Остановлен' },
    suspended: { color: 'amber', label: 'Приостановлен' },
    installing: { color: 'blue', label: 'Установка' },
    creating: { color: 'blue', label: 'Создание' },
    pending: { color: 'amber', label: 'Ожидание' },
  }
  
  const status = statusConfig[vds.status?.toLowerCase()] || { color: 'muted', label: vds.status || 'Неизвестно' }
  const osName = vds.osName || ''
  const osLogo = getOsLogo(osName)
  const isCreating = vds.status?.toLowerCase() === 'creating' || vds.status?.toLowerCase() === 'installing'
  const credentialsBlocked = !!vds.manual && vds.status?.toLowerCase() === 'suspended'
  const ipAddress = vds.ip_addresses?.[0] || vds.ip_address || (isCreating ? 'Назначается...' : '—')

  const copyIp = () => {
    if (ipAddress !== '—' && ipAddress !== 'Назначается...') {
      navigator.clipboard.writeText(ipAddress)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
      isExpanded 
        ? 'border-border bg-card shadow-2xl ring-1 ring-ring' 
        : 'border-border bg-card backdrop-blur-xl hover:border-border hover:bg-muted'
    }`}>
      <div className="flex items-center gap-4 p-4 sm:p-5 cursor-pointer" onClick={onToggle}>
        <div className={`size-11 sm:size-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
          isExpanded 
            ? 'bg-muted text-foreground border border-border' 
            : 'bg-muted text-muted-foreground border border-border'
        }`}>
          {osLogo ? (
            <img src={osLogo} alt="" className="size-6 object-contain" />
          ) : (
            <Cloud className="size-5" />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <h3 className="font-heading font-bold text-card-foreground text-sm sm:text-base truncate">{vds.name}</h3>
            <div className={`shrink-0 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-${status.color}-500/10 text-${status.color}-400 border border-${status.color}-500/20`}>
              <span className={`size-1.5 rounded-full bg-${status.color}-500 ${status.color === 'emerald' ? 'animate-pulse' : ''}`} />
              {status.label}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            <span className="font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted border border-border text-[11px]">
              {vds.planName || 'VDS'}
            </span>
            {vds.cpuModel && (
              <span className="inline-flex items-center text-[11px] text-muted-foreground font-medium truncate max-w-[180px]" title={vds.cpuModel}>
                {vds.cpuModel}
              </span>
            )}
            {vds.ram && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                <MemoryStick className="size-3 text-purple-400" />
                {vds.ram} GB
              </span>
            )}
            {vds.cpu && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                <Cpu className="size-3 text-blue-400" />
                {vds.cpu}c
              </span>
            )}
            {vds.disk && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                <HardDrive className="size-3 text-emerald-400" />
                {vds.disk} GB
              </span>
            )}
            <span className="text-muted-foreground">•</span>
            <span 
              className={`font-mono text-[11px] cursor-pointer transition-all duration-300 ${showIp ? 'text-foreground' : 'text-muted-foreground blur-[4px] hover:blur-[2px]'}`}
              onClick={(e) => { e.stopPropagation(); setShowIp(!showIp) }}
              title={showIp ? 'Скрыть IP' : 'Показать IP'}
            >
              {ipAddress}
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); setShowIp(!showIp) }}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              {showIp ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
            </button>
          </div>
        </div>
        
        <div className="flex items-center gap-2 shrink-0">
          {vds.vmmanager6_host_id && (
            <button 
              onClick={(e) => {
                e.stopPropagation()
                onOpenPanel(vds.vmmanager6_host_id)
              }}
              disabled={openingPanelId === vds.vmmanager6_host_id}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              {openingPanelId === vds.vmmanager6_host_id ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ExternalLink className="size-3.5" />
              )}
              <span className="hidden sm:inline">Панель</span>
            </button>
          )}
          <div className={`size-8 rounded-xl flex items-center justify-center transition-all bg-muted hover:bg-accent ${
            isExpanded ? 'text-card-foreground' : 'text-muted-foreground'
          }`}>
            <ChevronDown className={`size-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
          </div>
        </div>
      </div>

      {/* Развернутое состояние */}
      <div className={`border-t border-border bg-muted overflow-hidden transition-all duration-300 ${
        isExpanded ? 'max-h-[800px] opacity-100 p-4 sm:p-5 space-y-4' : 'max-h-0 opacity-0 p-0'
      }`}>
        {/* Tier 1: Параметры VDS */}
        <div>
          <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
            Ресурсы виртуального сервера
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <Cpu className="size-3.5 text-muted-foreground" />
                Процессор
              </span>
              <p className="font-semibold text-card-foreground text-sm font-mono">{vds.cpu ? `${vds.cpu} vCPU` : '—'}</p>
              {vds.cpuModel && (
                <p className="text-[10px] text-muted-foreground font-mono truncate" title={vds.cpuModel}>{vds.cpuModel}</p>
              )}
            </div>
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <MemoryStick className="size-3.5 text-muted-foreground" />
                Память RAM
              </span>
              <p className="font-semibold text-card-foreground text-sm font-mono">{vds.ram ? `${vds.ram} GB` : '—'}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <HardDrive className="size-3.5 text-muted-foreground" />
                NVMe Диск
              </span>
              <p className="font-semibold text-card-foreground text-sm font-mono">{vds.disk ? `${vds.disk} GB` : '—'}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                <Globe className="size-3.5 text-amber-400" />
                Канал сети
              </span>
              <p className="font-semibold text-card-foreground text-sm font-mono">1 Гбит/с</p>
            </div>
          </div>
        </div>

        {/* Tier 2: Сеть, ОС и Период */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
            <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider block">
              Сеть и доступ
            </span>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">IP адрес</span>
              <div className="flex items-center gap-1.5">
                <span className={`font-mono font-medium ${showIp ? 'text-card-foreground' : 'text-muted-foreground blur-[4px]'}`}>
                  {ipAddress}
                </span>
                <button
                  onClick={() => setShowIp(!showIp)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showIp ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                </button>
                {ipAddress !== '—' && ipAddress !== 'Назначается...' && showIp && (
                  <button
                    onClick={copyIp}
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Скопировать"
                  >
                    {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Операционная система</span>
              <span className="font-medium text-card-foreground flex items-center gap-1.5 font-mono">
                {osLogo && <img src={osLogo} alt="" className="size-3.5 object-contain" />}
                <span>{osName || '—'}</span>
              </span>
            </div>
            {vds.manual && credentialsBlocked && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-[11px] text-red-400">
                Доступ приостановлен администратором. Обратитесь в поддержку.
              </div>
            )}
            {vds.manual && !credentialsBlocked && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Root-логин</span>
                  <span className="font-mono font-medium text-card-foreground">{vds.rootLogin || 'root'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Root-пароль</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-mono font-medium truncate ${showPassword ? 'text-card-foreground' : 'text-muted-foreground'}`}>
                      {showPassword ? (vds.rootPassword || '—') : '••••••••••'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                      title={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    >
                      {showPassword ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                    </button>
                    {showPassword && vds.rootPassword && (
                      <button
                        type="button"
                        onClick={() => { navigator.clipboard.writeText(vds.rootPassword || ''); toast.success('Пароль скопирован') }}
                        className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                        title="Скопировать пароль"
                      >
                        <Copy className="size-3" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
            <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider block">
              Период аренды
            </span>
            {vds.expiresAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Активен до</span>
                <span className="font-semibold text-card-foreground font-mono">
                  {new Date(vds.expiresAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Статус инстанса</span>
              <span className="text-card-foreground font-medium flex items-center gap-1 font-mono">
                <span className={`size-1.5 rounded-full bg-${status.color}-500`} />
                {status.label}
              </span>
            </div>
          </div>
        </div>

        {/* Tier 3: Панель действий */}
        <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {vds.vmmanager6_host_id && (
              <button 
                onClick={() => onOpenPanel(vds.vmmanager6_host_id)}
                disabled={openingPanelId === vds.vmmanager6_host_id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {openingPanelId === vds.vmmanager6_host_id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ExternalLink className="size-3.5" />
                )}
                <span>Открыть панель</span>
              </button>
            )}

            {vds.vmmanager6_host_id && onReinstallClick && (
              <button 
                onClick={onReinstallClick}
                disabled={reinstallingId === vds.vmmanager6_host_id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-muted border border-border hover:border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:text-foreground hover:bg-accent transition-all disabled:opacity-50 cursor-pointer font-mono"
              >
                {reinstallingId === vds.vmmanager6_host_id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5 text-amber-400" />
                )}
                <span>Переустановить ОС</span>
              </button>
            )}

            {vds.vmmanager6_host_id && onChangePassword && (
              <button 
                onClick={onChangePassword}
                className="inline-flex items-center gap-1.5 rounded-xl bg-muted border border-border hover:border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer font-mono"
              >
                <Key className="size-3.5 text-blue-400" />
                <span>Сменить пароль</span>
              </button>
            )}

            {vds.vmmanager6_host_id && onRenew && vds.price !== undefined && (
              <button 
                onClick={() => onRenew(vds.vmmanager6_host_id)}
                disabled={renewingId === vds.vmmanager6_host_id || (vds.price > 0 && userBalance !== undefined && userBalance < vds.price)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-muted border border-border hover:border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:text-foreground hover:bg-accent transition-all disabled:opacity-50 cursor-pointer font-mono"
              >
                {renewingId === vds.vmmanager6_host_id ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5 text-emerald-400" />
                )}
                <span>Продлить {vds.price > 0 ? `(${vds.price} ₽)` : '(бесплатно)'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Server Card Component (Pterodactyl)
interface ServerCardProps {
  server: ServerData
  user: User
  isExpanded: boolean
  onToggle: () => void
  onDeleteClick: () => void
  onRenewServer?: (serverId: string) => Promise<void>
  isRenewing?: boolean
  isCoding?: boolean
  onStartupClick?: () => void
  onPowerAction?: (serverId: string, signal: 'start' | 'stop' | 'restart') => Promise<void>
  powerActionLoading?: string | null
}

function ServerCard({
  server,
  user,
  isExpanded,
  onToggle,
  onDeleteClick,
  onRenewServer,
  isRenewing,
  isCoding = false,
  onStartupClick,
  onPowerAction,
  powerActionLoading,
}: ServerCardProps) {
  const isOff = server.status === 'OFF' || server.status === 'STOPPED'
  const isInstalling = server.status === 'INSTALLING'
  const isSuspended = server.status === 'SUSPENDED'
  const isDeleted = server.status === 'DELETED'

  const res = server.currentResources
  const usedRam = res ? formatUsedBytes(res.memory_bytes) : (isOff ? '0 МБ' : null)
  const usedCpu = res ? `${res.cpu_absolute.toFixed(2)}%` : (isOff ? '0%' : null)
  const usedDisk = res ? formatUsedBytes(res.disk_bytes) : null

  const planRamBytes = server.plan.ram * 1024 * 1024
  const planDiskBytes = server.plan.disk * 1024 * 1024

  const ramPercent = res && planRamBytes > 0
    ? Math.min(100, Math.round((res.memory_bytes / planRamBytes) * 100))
    : 0
  const cpuPercent = res && server.plan.cpu > 0
    ? Math.min(100, Math.round((res.cpu_absolute / server.plan.cpu) * 100))
    : (res ? Math.min(100, Math.round(res.cpu_absolute)) : 0)
  const diskPercent = res && planDiskBytes > 0
    ? Math.min(100, Math.round((res.disk_bytes / planDiskBytes) * 100))
    : 0

  const statusConfig = {
    ACTIVE: { color: 'emerald', label: 'Онлайн' },
    INSTALLING: { color: 'amber', label: 'Установка' },
    SUSPENDED: { color: 'amber', label: 'Отключен' },
    OFF: { color: 'red', label: 'Выключен' },
    RESTARTING: { color: 'blue', label: 'Перезагружается' },
    DELETED: { color: 'gray', label: 'Удален' },
  }
  
  const status = statusConfig[server.status as keyof typeof statusConfig] || { color: 'muted', label: 'Ожидание' }

  return (
    <div className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
      isExpanded 
        ? 'border-border bg-card shadow-2xl ring-1 ring-ring' 
        : 'border-border bg-card backdrop-blur-xl hover:border-border hover:bg-muted'
    }`}>
      <div className="flex items-center gap-4 p-4 sm:p-5 cursor-pointer" onClick={onToggle}>
        <div className={`size-11 sm:size-12 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
          isExpanded 
            ? 'bg-muted text-foreground border border-border' 
            : 'bg-muted text-muted-foreground border border-border'
        }`}>
          {isCoding ? (
            <Code className="size-5" />
          ) : (
            <Server className="size-5" />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <h3 className="font-heading font-bold text-card-foreground text-sm sm:text-base truncate">{server.name}</h3>
            <div className={`shrink-0 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-${status.color}-500/10 text-${status.color}-400 border border-${status.color}-500/20`}>
              <span className={`size-1.5 rounded-full bg-${status.color}-500 ${status.color === 'emerald' ? 'animate-pulse' : ''}`} />
              {status.label}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap text-xs font-mono">
            <span className="font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted border border-border text-[11px]">
              {server.plan.name}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
              <MemoryStick className="size-3 text-purple-400" />
              {formatBytes(server.plan.ram)}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
              <Cpu className="size-3 text-blue-400" />
              {server.plan.cpu}%
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
              <HardDrive className="size-3 text-emerald-400" />
              {formatBytes(server.plan.disk)}
            </span>
            {(server.location || server.node) && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                {(server.location?.countryCode || server.node?.countryCode) && locationFlags[server.location?.countryCode || server.node?.countryCode || ''] && (
                  <img src={locationFlags[server.location?.countryCode || server.node?.countryCode || '']} alt="" className="size-3.5 rounded-sm" />
                )}
                <span>{server.location?.name || server.node?.locationName || server.node?.name}</span>
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2 shrink-0">
          {server.pterodactylIdentifier ? (
            <a 
              href={`${process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}/server/${server.pterodactylIdentifier}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm cursor-pointer"
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">Панель</span>
            </a>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground font-mono">
              <Loader2 className="size-3.5 animate-spin" />
            </div>
          )}
          <div className={`size-8 rounded-xl flex items-center justify-center transition-all bg-muted hover:bg-accent ${
            isExpanded ? 'text-card-foreground' : 'text-muted-foreground'
          }`}>
            <ChevronDown className={`size-4 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
          </div>
        </div>
      </div>

      {/* Развернутое состояние */}
      <div className={`border-t border-border bg-muted overflow-hidden transition-all duration-300 ${
        isExpanded ? 'max-h-[800px] opacity-100 p-4 sm:p-5 space-y-4' : 'max-h-0 opacity-0 p-0'
      }`}>
        {/* Tier 1: Живой мониторинг ресурсов с прогресс-барами */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="size-3.5 text-muted-foreground" />
              Ресурсы инстанса
            </span>
            {server.status === 'ACTIVE' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* RAM */}
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <MemoryStick className="size-3.5 text-muted-foreground" />
                  Память
                </span>
                <span className="font-semibold text-card-foreground font-mono">
                  {usedRam || "0 МБ"} <span className="text-muted-foreground font-normal">/ {formatBytes(server.plan.ram)}</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${ramPercent > 85 ? 'bg-red-500' : 'bg-emerald-400'}`}
                  style={{ width: `${isOff ? 0 : Math.max(3, ramPercent)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                <span>Использование</span>
                <span className="font-semibold tabular-nums text-muted-foreground">{isOff ? '0%' : `${ramPercent}%`}</span>
              </div>
            </div>

            {/* CPU */}
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <Cpu className="size-3.5 text-muted-foreground" />
                  Процессор
                </span>
                <span className="font-semibold text-card-foreground font-mono">
                  {usedCpu || "0%"} <span className="text-muted-foreground font-normal">/ {server.plan.cpu}%</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${cpuPercent > 85 ? 'bg-red-500' : 'bg-emerald-400'}`}
                  style={{ width: `${isOff ? 0 : Math.max(3, cpuPercent)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                <span>Нагрузка</span>
                <span className="font-semibold tabular-nums text-muted-foreground">{isOff ? '0%' : `${cpuPercent}%`}</span>
              </div>
            </div>

            {/* Disk */}
            <div className="rounded-xl border border-border bg-surface p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5 font-medium">
                  <HardDrive className="size-3.5 text-muted-foreground" />
                  NVMe Диск
                </span>
                <span className="font-semibold text-card-foreground font-mono">
                  {usedDisk || "0 МБ"} <span className="text-muted-foreground font-normal">/ {formatBytes(server.plan.disk)}</span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${diskPercent > 85 ? 'bg-red-500' : 'bg-emerald-400'}`}
                  style={{ width: `${isOff ? 0 : Math.max(3, diskPercent)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
                <span>Занято</span>
                <span className="font-semibold tabular-nums text-muted-foreground">{isOff ? '0%' : `${diskPercent}%`}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tier 2: Инфо о тарифе и биллинге */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
            <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider block">
              Параметры инстанса
            </span>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Тариф</span>
              <span className="font-semibold text-card-foreground font-mono">{server.plan.name} ({server.plan.price} ₽/мес)</span>
            </div>
            {(server.location || server.node) && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Локация</span>
                <span className="font-medium text-card-foreground flex items-center gap-1.5 font-mono">
                  {(server.location?.countryCode || server.node?.countryCode) && locationFlags[server.location?.countryCode || server.node?.countryCode || ''] && (
                    <img src={locationFlags[server.location?.countryCode || server.node?.countryCode || '']} alt="" className="size-3.5 rounded-sm" />
                  )}
                  {server.location?.name || server.node?.locationName || server.node?.name}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Защита</span>
              <span className="text-emerald-400 font-mono font-medium">Game Anti-DDoS L3-L7</span>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
            <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider block">
              Период и биллинг
            </span>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Дата оплаты</span>
              <span className="font-semibold text-card-foreground font-mono">
                {server.expiresAt 
                  ? new Date(server.expiresAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Осталось</span>
              <span className="font-semibold tabular-nums text-card-foreground font-mono">{formatTimeRemaining(server)}</span>
            </div>
            {calculateRefund(server) > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Возврат при отказе</span>
                <span className="text-emerald-400 font-semibold font-mono">{calculateRefund(server)} ₽</span>
              </div>
            )}
          </div>
        </div>

        {/* Tier 3: Панель действий */}
        <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {server.pterodactylIdentifier && (
              <a 
                href={`${process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}/server/${server.pterodactylIdentifier}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm cursor-pointer"
              >
                <ExternalLink className="size-3.5" />
                <span>Открыть панель</span>
              </a>
            )}

            {/* Управление питанием */}
            {onPowerAction && (server.pterodactylIdentifier || server.pterodactylId) && !isSuspended && !isDeleted && (
              <>
                {isInstalling ? (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-400">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Установка...</span>
                  </div>
                ) : isOff ? (
                  <button
                    onClick={() => onPowerAction(server.id, 'start')}
                    disabled={Boolean(powerActionLoading)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {powerActionLoading === `${server.id}-start` ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Play className="size-3.5 fill-current" />
                    )}
                    <span>Запустить</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onPowerAction(server.id, 'restart')}
                      disabled={Boolean(powerActionLoading) || server.status === 'RESTARTING'}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 px-3.5 py-2 text-xs font-semibold text-amber-400 hover:bg-amber-500/25 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {powerActionLoading === `${server.id}-restart` ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <RotateCw className="size-3.5" />
                      )}
                      <span>Перезагрузить</span>
                    </button>
                    <button
                      onClick={() => onPowerAction(server.id, 'stop')}
                      disabled={Boolean(powerActionLoading) || server.status === 'RESTARTING'}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 border border-red-500/30 px-3.5 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/25 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {powerActionLoading === `${server.id}-stop` ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Square className="size-3.5 fill-current" />
                      )}
                      <span>Остановить</span>
                    </button>
                  </>
                )}
              </>
            )}

            {!server.plan.isFree && onRenewServer && (
              <button
                onClick={() => onRenewServer(server.id)}
                disabled={isRenewing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-muted border border-border hover:border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:text-foreground hover:bg-accent transition-all disabled:opacity-50 cursor-pointer font-mono"
              >
                {isRenewing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5 text-muted-foreground" />
                )}
                <span>Продлить ({server.plan.price + (server.node?.priceModifier ?? 0)} ₽)</span>
              </button>
            )}

            {!isCoding && onStartupClick && (
              <button
                onClick={onStartupClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-muted border border-border hover:border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer font-mono"
              >
                <Terminal className="size-3.5 text-muted-foreground" />
                <span>Команда запуска</span>
              </button>
            )}
          </div>

          {/* Удаление */}
          <button
            onClick={onDeleteClick}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/20 hover:border-red-500/40 transition-all cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>Удалить сервер</span>
          </button>
        </div>
      </div>
    </div>
  )
}
