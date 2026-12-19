"use client"

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { 
  Search, Filter, Calendar, User, Shield, Activity, ChevronLeft, ChevronRight,
  Eye, RefreshCw, Download, Trash2, X, Globe, Laptop, Code2, Server, Wallet, Settings
} from 'lucide-react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { ActionSelect } from '@/components/ui/action-select'
import { UserSelect } from '@/components/ui/user-select'

interface AdminLog {
  id: string
  action: string
  description: string
  ipAddress: string | null
  userAgent: string | null
  metadata: string | null
  createdAt: string
  user: {
    id: string
    email: string
    name: string | null
  } | null
  admin: {
    id: string
    email: string
    name: string | null
  } | null
}

interface LogsResponse {
  logs: AdminLog[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

const actionLabels: Record<string, string> = {
  USER_LOGIN: 'Вход пользователя',
  USER_LOGOUT: 'Выход пользователя',
  USER_REGISTER: 'Регистрация',
  BALANCE_ADD: 'Пополнение баланса',
  BALANCE_SUBTRACT: 'Списание баланса',
  SERVER_CREATE: 'Создание сервера',
  SERVER_DELETE: 'Удаление сервера',
  SERVER_SUSPEND: 'Приостановка сервера',
  SERVER_UNSUSPEND: 'Возобновление сервера',
  VDS_CREATE: 'Создание VDS',
  VDS_DELETE: 'Удаление VDS',
  VDS_SUSPEND: 'Приостановка VDS',
  VDS_UNSUSPEND: 'Возобновление VDS',
  DEDICATED_CREATE: 'Создание дедика',
  DEDICATED_DELETE: 'Удаление дедика',
  DEDICATED_SUSPEND: 'Приостановка дедика',
  DEDICATED_UNSUSPEND: 'Возобновление дедика',
  DOMAIN_CREATE: 'Регистрация домена',
  DOMAIN_DELETE: 'Удаление домена',
  DOMAIN_SUSPEND: 'Приостановка домена',
  DOMAIN_UNSUSPEND: 'Возобновление домена',
  STORAGEBOX_CREATE: 'Создание StorageBox',
  STORAGEBOX_DELETE: 'Удаление StorageBox',
  STORAGEBOX_SUSPEND: 'Приостановка StorageBox',
  STORAGEBOX_UNSUSPEND: 'Возобновление StorageBox',
  ADMIN_LOGIN: 'Вход администратора',
  ADMIN_LOGOUT: 'Выход администратора',
  SETTINGS_UPDATE: 'Изменение настроек',
  PLAN_CREATE: 'Создание тарифа',
  PLAN_UPDATE: 'Изменение тарифа',
  PLAN_DELETE: 'Удаление тарифа',
  USER_UPDATE: 'Изменение пользователя',
  USER_DELETE: 'Удаление пользователя',
  LOCATION_CREATE: 'Создание локации',
  LOCATION_UPDATE: 'Изменение локации',
  LOCATION_DELETE: 'Удаление локации',
  PTERODACTYL_ACCOUNT_CREATE: 'Создание аккаунта Pterodactyl',
  PTERODACTYL_ACCOUNT_LINK: 'Привязка аккаунта Pterodactyl',
  PTERODACTYL_PASSWORD_RESET: 'Сброс пароля Pterodactyl',
  PTERODACTYL_ACCOUNT_DELETE: 'Удаление аккаунта Pterodactyl',
  PTERODACTYL_ACTION_FAILED: 'Ошибка операции Pterodactyl',
}

const actionColors: Record<string, string> = {
  USER_LOGIN: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  USER_LOGOUT: 'bg-zinc-500/10 text-muted-foreground border-zinc-500/20',
  USER_REGISTER: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  BALANCE_ADD: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  BALANCE_SUBTRACT: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  SERVER_CREATE: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  SERVER_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  SERVER_SUSPEND: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  SERVER_UNSUSPEND: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  VDS_CREATE: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  VDS_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  VDS_SUSPEND: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  VDS_UNSUSPEND: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  DEDICATED_CREATE: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  DEDICATED_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  DOMAIN_CREATE: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  STORAGEBOX_CREATE: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  ADMIN_LOGIN: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  SETTINGS_UPDATE: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  PLAN_CREATE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  PLAN_UPDATE: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  PLAN_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  USER_UPDATE: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  USER_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  LOCATION_CREATE: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  LOCATION_UPDATE: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  LOCATION_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  PTERODACTYL_ACCOUNT_CREATE: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  PTERODACTYL_ACCOUNT_LINK: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  PTERODACTYL_PASSWORD_RESET: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  PTERODACTYL_ACCOUNT_DELETE: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  PTERODACTYL_ACTION_FAILED: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
}

export function AdminLogsTable() {
  const [logs, setLogs] = useState<AdminLog[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedLog, setSelectedLog] = useState<AdminLog | null>(null)
  const [purgeDays, setPurgeDays] = useState<number>(30)
  const [isPurging, setIsPurging] = useState(false)
  const [showPurgeModal, setShowPurgeModal] = useState(false)

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0
  })
  
  const [filters, setFilters] = useState({
    action: '',
    userId: '',
    adminId: '',
    search: ''
  })

  const loadLogs = async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...(filters.action && { action: filters.action }),
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.adminId && { adminId: filters.adminId }),
        ...(filters.search.trim() && { search: filters.search.trim() }),
      })

      const res = await fetch(`/api/admin/logs?${params}`)
      if (res.ok) {
        const data: LogsResponse = await res.json()
        setLogs(data.logs || [])
        setPagination(data.pagination || { page: 1, limit: 50, total: 0, pages: 0 })
      }
    } catch (error) {
      console.error('Error loading logs:', error)
    }
    setLoading(false)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLogs(1)
    }, 250)
    return () => clearTimeout(timer)
  }, [filters.search, filters.action, filters.userId, filters.adminId])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd.MM.yyyy HH:mm:ss', { locale: ru })
  }

  const getActionIcon = (action: string) => {
    if (action.includes('LOGIN')) return <User className="size-4" />
    if (action.includes('BALANCE')) return <Wallet className="size-4" />
    if (action.includes('ADMIN')) return <Shield className="size-4" />
    if (action.includes('PTERODACTYL')) return <Server className="size-4" />
    if (action.includes('SERVER') || action.includes('VDS') || action.includes('DEDICATED')) return <Server className="size-4" />
    if (action.includes('LOCATION')) return <Globe className="size-4" />
    if (action.includes('SETTINGS')) return <Settings className="size-4" />
    return <Activity className="size-4" />
  }

  const exportLogsAsJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute("href", dataStr)
    downloadAnchor.setAttribute("download", `admin-logs-${new Date().toISOString().slice(0, 10)}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  const handlePurgeLogs = async () => {
    if (!purgeDays || purgeDays < 1) return
    setIsPurging(true)
    try {
      const res = await fetch(`/api/admin/logs?days=${purgeDays}`, { method: 'DELETE' })
      if (res.ok) {
        setShowPurgeModal(false)
        await loadLogs(1)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsPurging(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Шапка раздела с кнопками действий */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Activity className="size-6 text-primary" />
            Детальные логи системы
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Полный журнал действий пользователей, администраторов, платежей и изменений тарифов
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => loadLogs(pagination.page)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card border border-border/70 hover:bg-muted/30 text-xs font-semibold text-foreground transition-all shadow-sm"
            title="Обновить журнал"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Обновить</span>
          </button>

          <button
            onClick={exportLogsAsJson}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card border border-border/70 hover:bg-muted/30 text-xs font-semibold text-foreground transition-all shadow-sm disabled:opacity-50"
            title="Скачать текущие логи в JSON"
          >
            <Download className="size-3.5" />
            <span>Экспорт JSON</span>
          </button>

          <button
            onClick={() => setShowPurgeModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-xs font-semibold text-rose-400 transition-all shadow-sm"
            title="Очистить устаревшие логи"
          >
            <Trash2 className="size-3.5" />
            <span>Очистка</span>
          </button>
        </div>
      </div>

      {/* Панель фильтров */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 bg-card/40 backdrop-blur-md rounded-2xl border border-border/60 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Поиск по описанию, email, IP..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-background/80 border border-border/80 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <ActionSelect
          value={filters.action}
          onChange={(value) => handleFilterChange('action', value)}
          placeholder="Все типы действий"
        />

        <UserSelect
          value={filters.userId}
          onChange={(value) => handleFilterChange('userId', value)}
          placeholder="Все пользователи"
          type="users"
        />

        <UserSelect
          value={filters.adminId}
          onChange={(value) => handleFilterChange('adminId', value)}
          placeholder="Все администраторы"
          type="admins"
        />
      </div>

      {/* Таблица логов */}
      <div className="bg-card/40 backdrop-blur-md rounded-2xl border border-border/60 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/30 border-b border-border/50 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Время</th>
                <th className="py-3.5 px-4">Действие</th>
                <th className="py-3.5 px-4">Описание события</th>
                <th className="py-3.5 px-4">Пользователь</th>
                <th className="py-3.5 px-4">Админ</th>
                <th className="py-3.5 px-4">IP / Клиент</th>
                <th className="py-3.5 px-4 text-right">Детали</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="size-5 animate-spin text-primary" />
                      <span className="text-xs">Загрузка журнала событий...</span>
                    </div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Activity className="size-6 text-muted-foreground/40" />
                      <span className="text-sm font-medium">События не найдены</span>
                      <span className="text-xs text-muted-foreground">Попробуйте изменить параметры фильтра</span>
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const hasMeta = Boolean(log.metadata && log.metadata !== '{}')
                  return (
                    <tr 
                      key={log.id} 
                      className="hover:bg-accent/40 transition-colors group cursor-pointer"
                      onClick={() => setSelectedLog(log)}
                    >
                      {/* Время */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted-foreground font-mono">
                        {formatDate(log.createdAt)}
                      </td>

                      {/* Действие (бейдж) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium shadow-xs"
                          style={{
                            backgroundColor: 'rgba(255, 255, 255, 0.03)',
                          }}
                        >
                          <div className={`p-1 rounded-md border ${actionColors[log.action] || 'bg-zinc-500/10 text-muted-foreground border-zinc-500/20'}`}>
                            {getActionIcon(log.action)}
                          </div>
                          <span className="text-foreground">
                            {actionLabels[log.action] || log.action}
                          </span>
                        </div>
                      </td>

                      {/* Описание */}
                      <td className="py-3.5 px-4 text-xs font-medium text-foreground max-w-sm sm:max-w-md break-words">
                        {log.description}
                      </td>

                      {/* Пользователь */}
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {log.user ? (
                          <div>
                            <div className="font-semibold text-foreground">
                              {log.user.name || log.user.email.split('@')[0]}
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {log.user.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60">—</span>
                        )}
                      </td>

                      {/* Администратор */}
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {log.admin ? (
                          <div>
                            <div className="font-semibold text-primary flex items-center gap-1">
                              <Shield className="size-3" />
                              {log.admin.name || log.admin.email.split('@')[0]}
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {log.admin.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60">—</span>
                        )}
                      </td>

                      {/* IP и User-Agent */}
                      <td className="py-3.5 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        <div className="font-mono text-foreground">{log.ipAddress || '—'}</div>
                        {log.userAgent && (
                          <div className="text-[10px] text-muted-foreground/70 max-w-[120px] truncate" title={log.userAgent}>
                            {log.userAgent}
                          </div>
                        )}
                      </td>

                      {/* Кнопка "Детали" */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedLog(log)
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                            hasMeta 
                              ? "bg-primary/10 border-primary/30 text-primary hover:bg-primary/20" 
                              : "bg-muted/30 border-border/50 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                          }`}
                        >
                          <Eye className="size-3" />
                          <span>{hasMeta ? "JSON" : "Инфо"}</span>
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Пагинация */}
        {pagination.pages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-border/50 bg-muted/10 text-xs text-muted-foreground">
            <div>
              Показано {logs.length} из {pagination.total} записей (страница {pagination.page} из {pagination.pages})
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => loadLogs(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-1.5 rounded-lg bg-card border border-border/70 hover:bg-muted/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                title="Предыдущая"
              >
                <ChevronLeft className="size-4" />
              </button>
              
              <span className="px-3 py-1 font-semibold text-foreground bg-card rounded-lg border border-border/60">
                {pagination.page}
              </span>

              <button
                onClick={() => loadLogs(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages}
                className="p-1.5 rounded-lg bg-card border border-border/70 hover:bg-muted/40 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                title="Следующая"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Модальное окно просмотра деталей лога */}
      {selectedLog && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
          onClick={() => setSelectedLog(null)}
        >
          <div 
            className="w-full max-w-2xl my-auto rounded-3xl border border-border/70 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
            style={{ backgroundColor: "#0d0f17" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Заголовок модалки */}
            <div className="flex items-center justify-between p-5 border-b border-border/60 bg-muted/20">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl border ${actionColors[selectedLog.action] || 'bg-zinc-500/10 text-muted-foreground border-zinc-500/20'}`}>
                  {getActionIcon(selectedLog.action)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {actionLabels[selectedLog.action] || selectedLog.action}
                  </h3>
                  <p className="text-xs text-muted-foreground font-mono">
                    ID: {selectedLog.id} • {formatDate(selectedLog.createdAt)}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedLog(null)}
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Тело модалки */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Описание */}
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Описание события
                </label>
                <div className="mt-1 p-3 rounded-xl bg-background/80 border border-border/60 text-sm font-medium text-foreground">
                  {selectedLog.description}
                </div>
              </div>

              {/* Участники */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-background/80 border border-border/60 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <User className="size-3.5" /> Пользователь
                  </span>
                  {selectedLog.user ? (
                    <div>
                      <div className="text-xs font-bold text-foreground">{selectedLog.user.name || "Без имени"}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{selectedLog.user.email}</div>
                      <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5">UID: {selectedLog.user.id}</div>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">—</div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-background/80 border border-border/60 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Shield className="size-3.5 text-primary" /> Администратор
                  </span>
                  {selectedLog.admin ? (
                    <div>
                      <div className="text-xs font-bold text-primary">{selectedLog.admin.name || "Админ"}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{selectedLog.admin.email}</div>
                      <div className="text-[10px] text-muted-foreground/60 font-mono mt-0.5">AID: {selectedLog.admin.id}</div>
                    </div>
                  ) : (
                    <div className="text-xs text-muted-foreground">—</div>
                  )}
                </div>
              </div>

              {/* Сеть и клиент */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-background/80 border border-border/60 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Globe className="size-3.5" /> IP Адрес
                  </span>
                  <div className="text-xs font-mono font-medium text-foreground">
                    {selectedLog.ipAddress || 'Не зафиксирован'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-background/80 border border-border/60 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Laptop className="size-3.5" /> User-Agent
                  </span>
                  <div className="text-xs font-mono text-muted-foreground break-all">
                    {selectedLog.userAgent || 'Не указан'}
                  </div>
                </div>
              </div>

              {/* Метаданные (JSON) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Code2 className="size-3.5" /> Детализированные метаданные (JSON)
                  </label>
                  {selectedLog.metadata && (
                    <span className="text-[10px] text-emerald-400 font-mono">
                      Вложенный объект
                    </span>
                  )}
                </div>

                <pre className="p-4 rounded-xl bg-black/80 border border-border/80 text-xs font-mono text-emerald-300 overflow-x-auto max-h-56 leading-relaxed">
                  {selectedLog.metadata ? (
                    (() => {
                      try {
                        return JSON.stringify(JSON.parse(selectedLog.metadata), null, 2)
                      } catch {
                        return selectedLog.metadata
                      }
                    })()
                  ) : (
                    <span className="text-muted-foreground/60">// Нет дополнительных метаданных для этой записи</span>
                  )}
                </pre>
              </div>
            </div>

            {/* Подвал модалки */}
            <div className="p-4 border-t border-border/60 bg-muted/20 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 rounded-xl bg-foreground text-background font-semibold text-xs hover:opacity-90 transition-opacity"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Модальное окно очистки устаревших логов */}
      {showPurgeModal && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
          onClick={() => setShowPurgeModal(false)}
        >
          <div 
            className="w-full max-w-md my-auto rounded-3xl border border-border/70 shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200"
            style={{ backgroundColor: "#0d0f17" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <Trash2 className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Очистка журнала событий</h3>
                <p className="text-xs text-muted-foreground">Удаление устаревших записей из базы данных</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Выберите период давности. Все записи системных логов старше указанного количества дней будут безвозвратно удалены.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Удалить логи старше:
              </label>
              <select
                value={purgeDays}
                onChange={(e) => setPurgeDays(Number(e.target.value))}
                className="w-full px-3 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value={7}>7 дней (1 неделя)</option>
                <option value={14}>14 дней (2 недели)</option>
                <option value={30}>30 дней (1 месяц)</option>
                <option value={60}>60 дней (2 месяца)</option>
                <option value={90}>90 дней (3 месяца)</option>
                <option value={180}>180 дней (полгода)</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
              <button
                onClick={() => setShowPurgeModal(false)}
                className="px-4 py-2 rounded-xl bg-card border border-border/70 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all"
              >
                Отмена
              </button>

              <button
                onClick={handlePurgeLogs}
                disabled={isPurging}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {isPurging ? <RefreshCw className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                <span>Удалить записи</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
