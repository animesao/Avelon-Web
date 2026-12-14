"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { notify } from "@/lib/notify"
import { 
  Globe2, Plus, Trash2, Edit, Save, X, Search, RefreshCw,
  Server, Cpu, Database, Check, Layers, AlertCircle,
  ExternalLink, ArrowUpDown, ChevronRight, CheckCircle2,
  XCircle, Sliders, ShieldCheck, Zap, Activity, Info, Star
} from "lucide-react"
import { CustomSelect } from "@/components/admin/custom-select"
import { AdminCategoryModal } from "@/components/admin/admin-category-modal"

export interface ServerLocationData {
  id: string
  name: string
  slug: string
  countryCode: string
  city: string | null
  datacenter: string | null
  flag: string | null
  description: string | null
  pingHost: string | null
  priceModifier: number
  isActive: boolean
  isFeatured: boolean
  sortOrder: number
  categories: string | null
  planIds: string | null
  pteroStrategy: string
  pteroNodeIds: string | null
  pteroLocationId: number | null
  vmClusterId: number | null
  vmIpPoolId: number | null
  vmNodeId: number | null
  vmStrategy: string | null
  createdAt: string
  updatedAt: string
  _count?: {
    servers: number
    vdsServers: number
  }
  parsedCategories?: string[]
  parsedPlanIds?: string[]
  parsedPteroNodeIds?: string[]
  linkedNodes?: Array<{ id: string; name: string; countryCode: string | null }>
  linkedPlans?: Array<{ id: string; name: string; category: string; price: number }>
  linkedCluster?: { id: string; vmManagerId: number; name: string }
}

interface AvailableNode {
  id: string
  pterodactylId: number
  name: string
  locationName: string | null
  countryCode: string | null
  isActive: boolean
  nodeType: string
  _count?: { servers: number }
}

interface AvailableCluster {
  id: string
  vmManagerId: number
  name: string
  countryCode: string | null
  isActive: boolean
}

interface AvailablePlan {
  id: string
  name: string
  category: string
  price: number
  isActive: boolean
}

export interface LocationCategoryConfig {
  key: string
  name: string
  visible?: boolean
  order?: number
}

const PRESET_COUNTRIES = [
  { code: "de", name: "Германия", flag: "/de.png" },
  { code: "ru", name: "Россия", flag: "/ru.png" },
  { code: "fi", name: "Финляндия", flag: "/finland.png" },
  { code: "nl", name: "Нидерланды", flag: "/nl.png" },
  { code: "fr", name: "Франция", flag: "/fr.png" },
  { code: "ua", name: "Украина", flag: "/ua.png" },
  { code: "br", name: "Бразилия", flag: "/br.png" },
  { code: "us", name: "США", flag: "/flags/us.svg" },
]

export function AdminLocationsTab() {
  const [mounted, setMounted] = useState(false)
  const [locations, setLocations] = useState<ServerLocationData[]>([])
  const [availableNodes, setAvailableNodes] = useState<AvailableNode[]>([])
  const [availableClusters, setAvailableClusters] = useState<AvailableCluster[]>([])
  const [availablePlans, setAvailablePlans] = useState<AvailablePlan[]>([])
  const [availableCategories, setAvailableCategories] = useState<LocationCategoryConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState<string>("ALL")
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL")

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [showCategoryModal, setShowCategoryModal] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [showModal])
  const [editingLocation, setEditingLocation] = useState<ServerLocationData | null>(null)
  const [modalTab, setModalTab] = useState<"general" | "plans" | "ptero" | "vm">("general")
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Form state
  const [formName, setFormName] = useState("")
  const [formSlug, setFormSlug] = useState("")
  const [formCountryCode, setFormCountryCode] = useState("de")
  const [formCity, setFormCity] = useState("")
  const [formDatacenter, setFormDatacenter] = useState("")
  const [formFlag, setFormFlag] = useState("/de.png")
  const [formDescription, setFormDescription] = useState("")
  const [formPingHost, setFormPingHost] = useState("")
  const [formPriceModifier, setFormPriceModifier] = useState<number | string>(0)
  const [formSortOrder, setFormSortOrder] = useState<number | string>(0)
  const [formIsActive, setFormIsActive] = useState(true)
  const [formIsFeatured, setFormIsFeatured] = useState(false)

  // Category and plans assignment
  const [formAllCategories, setFormAllCategories] = useState(true)
  const [formCategories, setFormCategories] = useState<string[]>(["MINECRAFT", "CODING", "VDS"])
  const [formAllPlans, setFormAllPlans] = useState(true)
  const [formPlanIds, setFormPlanIds] = useState<string[]>([])
  const [planSearch, setPlanSearch] = useState("")

  // Pterodactyl assignment
  const [formPteroStrategy, setFormPteroStrategy] = useState<"AUTO" | "SPECIFIC">("AUTO")
  const [formPteroNodeIds, setFormPteroNodeIds] = useState<string[]>([])
  const [formPteroLocationId, setFormPteroLocationId] = useState<number | string>("")

  // VMManager assignment
  const [formVmClusterId, setFormVmClusterId] = useState<number | string>("")
  const [formVmIpPoolId, setFormVmIpPoolId] = useState<number | string>("")
  const [formVmNodeId, setFormVmNodeId] = useState<number | string>("")
  const [formVmStrategy, setFormVmStrategy] = useState("auto")

  const fetchLocations = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/locations")
      if (res.ok) {
        const data = await res.json()
        setLocations(data.locations || [])
        setAvailableNodes(data.availableNodes || [])
        setAvailableClusters(data.availableClusters || [])
        setAvailablePlans(data.availablePlans || [])
        if (data.availableCategories && Array.isArray(data.availableCategories)) {
          setAvailableCategories(data.availableCategories)
        }
      } else {
        const err = await res.json()
        notify.error(err.error || "Не удалось загрузить каталог локаций")
      }
    } catch (e: any) {
      notify.error("Ошибка соединения при загрузке локаций")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLocations()
  }, [])

  const generateSlugFromName = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^\w\-]+/g, "")
      .replace(/\-\-+/g, "-")
      .replace(/^-+/, "")
      .replace(/-+$/, "")
  }

  const handleCountrySelect = (code: string) => {
    setFormCountryCode(code)
    const match = PRESET_COUNTRIES.find(c => c.code === code)
    if (match) {
      setFormFlag(match.flag)
    }
  }

  const openCreateModal = () => {
    setEditingLocation(null)
    setModalTab("general")
    setFormName("")
    setFormSlug("")
    setFormCountryCode("de")
    setFormCity("")
    setFormDatacenter("")
    setFormFlag("/de.png")
    setFormDescription("")
    setFormPingHost("")
    setFormPriceModifier(0)
    setFormSortOrder(locations.length + 1)
    setFormIsActive(true)
    setFormIsFeatured(false)

    setFormAllCategories(true)
    setFormCategories(availableCategories.map(c => c.key))
    setFormAllPlans(true)
    setFormPlanIds([])

    setFormPteroStrategy("AUTO")
    setFormPteroNodeIds(availableNodes.map(n => n.id))
    setFormPteroLocationId("")

    setFormVmClusterId(availableClusters.length > 0 ? availableClusters[0].vmManagerId : "")
    setFormVmIpPoolId("")
    setFormVmNodeId("")
    setFormVmStrategy("auto")

    setShowModal(true)
  }

  const openEditModal = (loc: ServerLocationData) => {
    setEditingLocation(loc)
    setModalTab("general")
    setFormName(loc.name)
    setFormSlug(loc.slug)
    setFormCountryCode(loc.countryCode)
    setFormCity(loc.city || "")
    setFormDatacenter(loc.datacenter || "")
    setFormFlag(loc.flag || "/de.png")
    setFormDescription(loc.description || "")
    setFormPingHost(loc.pingHost || "")
    setFormPriceModifier(loc.priceModifier || 0)
    setFormSortOrder(loc.sortOrder || 0)
    setFormIsActive(loc.isActive)
    setFormIsFeatured(loc.isFeatured)

    const cats = loc.parsedCategories || []
    setFormAllCategories(cats.length === 0)
    setFormCategories(cats.length > 0 ? cats : availableCategories.map(c => c.key))

    const pIds = loc.parsedPlanIds || []
    setFormAllPlans(pIds.length === 0)
    setFormPlanIds(pIds)

    setFormPteroStrategy((loc.pteroStrategy as any) || "AUTO")
    setFormPteroNodeIds(loc.parsedPteroNodeIds || [])
    setFormPteroLocationId(loc.pteroLocationId ?? "")

    setFormVmClusterId(loc.vmClusterId ?? "")
    setFormVmIpPoolId(loc.vmIpPoolId ?? "")
    setFormVmNodeId(loc.vmNodeId ?? "")
    setFormVmStrategy(loc.vmStrategy || "auto")

    setShowModal(true)
  }

  const handleToggleActive = async (loc: ServerLocationData, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await fetch(`/api/admin/locations/${loc.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !loc.isActive }),
      })
      if (res.ok) {
        notify.success(`Статус локации "${loc.name}" изменён`)
        setLocations(prev =>
          prev.map(item => (item.id === loc.id ? { ...item, isActive: !item.isActive } : item))
        )
      } else {
        const err = await res.json()
        notify.error(err.error || "Не удалось обновить статус")
      }
    } catch {
      notify.error("Ошибка при обновлении")
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      notify.error("Укажите название локации")
      setModalTab("general")
      return
    }

    setSaving(true)
    try {
      const payload: any = {
        name: formName.trim(),
        slug: formSlug.trim() || generateSlugFromName(formName),
        countryCode: formCountryCode.trim().toLowerCase(),
        city: formCity.trim() || null,
        datacenter: formDatacenter.trim() || null,
        flag: formFlag.trim() || `/flags/${formCountryCode.toLowerCase()}.svg`,
        description: formDescription.trim() || null,
        pingHost: formPingHost.trim() || null,
        priceModifier: Number(formPriceModifier) || 0,
        sortOrder: Number(formSortOrder) || 0,
        isActive: formIsActive,
        isFeatured: formIsFeatured,
        categories: formAllCategories ? null : formCategories,
        planIds: formAllPlans ? null : formPlanIds,
        pteroStrategy: formPteroStrategy,
        pteroNodeIds: formPteroStrategy === "SPECIFIC" ? formPteroNodeIds : [],
        pteroLocationId: formPteroLocationId ? Number(formPteroLocationId) : null,
        vmClusterId: formVmClusterId ? Number(formVmClusterId) : null,
        vmIpPoolId: formVmIpPoolId ? Number(formVmIpPoolId) : null,
        vmNodeId: formVmNodeId ? Number(formVmNodeId) : null,
        vmStrategy: formVmStrategy,
      }

      const url = editingLocation
        ? `/api/admin/locations/${editingLocation.id}`
        : `/api/admin/locations`
      const method = editingLocation ? "PUT" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        notify.success(
          editingLocation
            ? `Локация "${formName}" успешно обновлена`
            : `Локация "${formName}" создана`
        )
        setShowModal(false)
        fetchLocations()
      } else {
        const err = await res.json()
        notify.error(err.error || "Ошибка при сохранении локации")
      }
    } catch (e: any) {
      notify.error("Ошибка сохранения")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Вы действительно хотите удалить локацию "${name}"? Серверы будут отвязаны.`)) {
      return
    }

    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/locations/${id}`, { method: "DELETE" })
      if (res.ok) {
        notify.success(`Локация "${name}" удалена`)
        setLocations(prev => prev.filter(l => l.id !== id))
      } else {
        const err = await res.json()
        notify.error(err.error || "Не удалось удалить локацию")
      }
    } catch {
      notify.error("Ошибка удаления локации")
    } finally {
      setDeletingId(null)
    }
  }

  // Toggle Category in modal
  const toggleCategory = (cat: string) => {
    if (formCategories.includes(cat)) {
      if (formCategories.length === 1) {
        notify.error("Локация должна поддерживать хотя бы одну категорию")
        return
      }
      setFormCategories(formCategories.filter(c => c !== cat))
    } else {
      setFormCategories([...formCategories, cat])
    }
  }

  // Toggle Plan ID in modal
  const togglePlanId = (id: string) => {
    if (formPlanIds.includes(id)) {
      setFormPlanIds(formPlanIds.filter(pId => pId !== id))
    } else {
      setFormPlanIds([...formPlanIds, id])
    }
  }

  // Toggle Node ID in modal
  const toggleNodeId = (id: string) => {
    if (formPteroNodeIds.includes(id)) {
      setFormPteroNodeIds(formPteroNodeIds.filter(nId => nId !== id))
    } else {
      setFormPteroNodeIds([...formPteroNodeIds, id])
    }
  }

  // Filters
  const filteredLocations = locations.filter(loc => {
    if (search.trim()) {
      const s = search.toLowerCase()
      const match =
        loc.name.toLowerCase().includes(s) ||
        loc.slug.toLowerCase().includes(s) ||
        loc.countryCode.toLowerCase().includes(s) ||
        (loc.city && loc.city.toLowerCase().includes(s)) ||
        (loc.datacenter && loc.datacenter.toLowerCase().includes(s))
      if (!match) return false
    }

    if (filterCategory !== "ALL") {
      const cats = loc.parsedCategories || []
      if (cats.length > 0 && !cats.includes(filterCategory)) return false
    }

    if (filterStatus === "ACTIVE" && !loc.isActive) return false
    if (filterStatus === "INACTIVE" && loc.isActive) return false

    return true
  })

  // Statistics
  const totalLocations = locations.length
  const activeLocations = locations.filter(l => l.isActive).length
  const totalServersInLocations = locations.reduce(
    (acc, l) => acc + (l._count?.servers || 0) + (l._count?.vdsServers || 0),
    0
  )
  const connectedNodesCount = availableNodes.length

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Верхний заголовок и кнопки действий */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/40 backdrop-blur-xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
              Инфраструктура биллинга
            </span>
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
            Каталог локаций и дата-центров
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Гибкая настройка точек присутствия, стран, модификаторов цен и привязка к нодам Pterodactyl и кластерам VMmanager.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchLocations}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 bg-accent/30 hover:bg-accent text-xs font-medium text-foreground transition-all cursor-pointer"
            title="Обновить данные"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Обновить</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCategoryModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 bg-accent/30 hover:bg-accent text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <Layers className="size-3.5" />
            <span>Категории</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background font-semibold text-xs shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Добавить локацию</span>
          </button>
        </div>
      </div>

      {/* Информационные карточки статистики */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Всего локаций</span>
            <Globe2 className="size-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{totalLocations}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Точек присутствия</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Активных</span>
            <CheckCircle2 className="size-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">{activeLocations}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Доступно клиентам</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Физических нод</span>
            <Server className="size-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{connectedNodesCount}</div>
          <p className="text-[10px] text-muted-foreground mt-1">В пуле Pterodactyl</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Серверов развернуто</span>
            <Activity className="size-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{totalServersInLocations}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Игровых и VDS</p>
        </div>
      </div>

      {/* Панель фильтров и поиска */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border/50 bg-card/30 p-3">
        <div className="relative flex-1">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Поиск по названию, стране, городу или дата-центру..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-4 py-1.5 rounded-xl bg-background/50 border border-border/40 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Фильтр по категории */}
          <div className="flex items-center rounded-xl bg-accent/40 p-0.5 border border-border/40 text-[11px] overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilterCategory("ALL")}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                filterCategory === "ALL"
                  ? "bg-foreground text-background font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Все
            </button>
            {availableCategories.map(cat => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setFilterCategory(cat.key)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  filterCategory === cat.key
                    ? "bg-foreground text-background font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Фильтр по статусу */}
          <div className="flex items-center rounded-xl bg-accent/40 p-0.5 border border-border/40 text-[11px]">
            {[
              { id: "ALL", label: "Все" },
              { id: "ACTIVE", label: "Активные" },
              { id: "INACTIVE", label: "Откл." },
            ].map(st => (
              <button
                key={st.id}
                type="button"
                onClick={() => setFilterStatus(st.id as any)}
                className={`px-2 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  filterStatus === st.id
                    ? "bg-foreground text-background font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Список локаций */}
      {loading ? (
        <div className="rounded-2xl border border-border/50 bg-card/20 p-12 text-center text-xs text-muted-foreground">
          <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
          Загрузка каталога локаций...
        </div>
      ) : filteredLocations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/10 p-12 text-center space-y-3">
          <Globe2 className="size-8 text-muted-foreground mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Локации не найдены</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search
              ? "По вашему поисковому запросу ничего не найдено. Попробуйте сбросить фильтры."
              : "В каталоге пока нет настроенных локаций. Создайте первую локацию для привязки тарифов!"}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background font-medium text-xs cursor-pointer shadow-sm"
          >
            <Plus className="size-3.5" />
            Создать первую локацию
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLocations.map(loc => {
            const cats = loc.parsedCategories || []
            const isAllCategories = cats.length === 0
            const nodeCount = loc.linkedNodes?.length || 0

            return (
              <div
                key={loc.id}
                className={`group rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden backdrop-blur-md ${
                  loc.isActive
                    ? "border-border/60 bg-card/40 hover:border-foreground/30 hover:bg-card/60 shadow-sm"
                    : "border-border/30 bg-card/20 opacity-75 hover:opacity-100"
                }`}
              >
                {/* Карточка: Верхний блок с флагом, названием и переключателем активности */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {loc.flag ? (
                        <img
                          src={loc.flag}
                          alt=""
                          className="size-6 rounded-md object-cover border border-border/50 shrink-0"
                          onError={e => {
                            ;(e.target as any).style.display = "none"
                          }}
                        />
                      ) : (
                        <div className="size-6 rounded-md bg-accent flex items-center justify-center font-bold text-[10px] text-foreground shrink-0 uppercase">
                          {loc.countryCode}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-heading font-bold text-sm text-foreground truncate">
                            {loc.name}
                          </h3>
                          {loc.isFeatured && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] font-semibold">
                              <Star className="size-2.5 fill-amber-400" />
                              Top
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {loc.city ? `${loc.city} • ` : ""}
                          {loc.datacenter || "Дата-центр"}
                        </p>
                      </div>
                    </div>

                    {/* Активность - кликабельный тумблер */}
                    <button
                      type="button"
                      onClick={e => handleToggleActive(loc, e)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                        loc.isActive
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                          : "bg-zinc-500/15 text-muted-foreground border border-zinc-500/30 hover:bg-zinc-500/25"
                      }`}
                      title={loc.isActive ? "Нажмите чтобы отключить" : "Нажмите чтобы включить"}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          loc.isActive ? "bg-emerald-400 animate-pulse" : "bg-zinc-400"
                        }`}
                      />
                      <span>{loc.isActive ? "Активна" : "Отключена"}</span>
                    </button>
                  </div>

                  {/* Описание если есть */}
                  {loc.description && (
                    <p className="text-[11px] text-muted-foreground/80 line-clamp-2 leading-relaxed">
                      {loc.description}
                    </p>
                  )}

                  {/* Теги категорий */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {isAllCategories ? (
                      <span className="px-2 py-0.5 rounded-md bg-accent/60 border border-border/50 text-[10px] font-medium text-foreground">
                        Все категории
                      </span>
                    ) : (
                      cats.map(cat => {
                        const catConfig = availableCategories.find(c => c.key === cat)
                        const catLabel = catConfig?.name || cat
                        return (
                          <span
                            key={cat}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              cat === "MINECRAFT"
                                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                                : cat === "CODING"
                                ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                                : cat === "VDS"
                                ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                                : cat === "DEDICATED"
                                ? "bg-purple-500/10 border-purple-500/20 text-purple-400"
                                : "bg-sky-500/10 border-sky-500/20 text-sky-400"
                            }`}
                          >
                            {catLabel}
                          </span>
                        )
                      })
                    )}

                    {loc.priceModifier !== 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          loc.priceModifier > 0
                            ? "bg-rose-500/10 border-rose-500/20 text-rose-400"
                            : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        {loc.priceModifier > 0 ? `+${loc.priceModifier} ₽` : `${loc.priceModifier} ₽`}
                      </span>
                    )}
                  </div>

                  {/* Детали провижининга: Pterodactyl & VmManager */}
                  <div className="rounded-xl bg-background/50 border border-border/40 p-2.5 space-y-1.5 text-[11px]">
                    {/* Pterodactyl */}
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Database className="size-3 text-emerald-400" />
                        Pterodactyl:
                      </span>
                      <span className="font-medium text-foreground">
                        {loc.pteroStrategy === "AUTO" ? (
                          <span className="text-emerald-400">Авто (Least loaded)</span>
                        ) : (
                          <span>Нод: {nodeCount}</span>
                        )}
                      </span>
                    </div>

                    {/* VDS / VMManager */}
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Cpu className="size-3 text-blue-400" />
                        VMmanager VDS:
                      </span>
                      <span className="font-medium text-foreground">
                        {loc.linkedCluster
                          ? loc.linkedCluster.name
                          : loc.vmClusterId
                          ? `Кластер #${loc.vmClusterId}`
                          : "Кластер по умолчанию"}
                      </span>
                    </div>

                    {/* Пинг хост если настроен */}
                    {loc.pingHost && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Activity className="size-3 text-amber-400" />
                          Пинг хост:
                        </span>
                        <span className="font-mono text-[10px] text-foreground/80 truncate max-w-[150px]">
                          {loc.pingHost}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Подвал карточки с метаданными и кнопками действий */}
                <div className="px-4 py-2.5 border-t border-border/40 bg-accent/20 flex items-center justify-between">
                  <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                    <span>
                      Серверов:{" "}
                      <strong className="text-foreground">
                        {(loc._count?.servers || 0) + (loc._count?.vdsServers || 0)}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="font-mono">#{loc.slug}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(loc)}
                      className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-all cursor-pointer"
                      title="Редактировать локацию"
                    >
                      <Edit className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === loc.id}
                      onClick={() => handleDelete(loc.id, loc.name)}
                      className="size-7 rounded-lg flex items-center justify-center text-card-foreground hover:bg-red-500/10 hover:text-red-400 transition-all cursor-pointer"
                      title="Удалить локацию"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО СОЗДАНИЯ / РЕДАКТИРОВАНИЯ ЛОКАЦИИ */}
      {mounted && showModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-2xl max-h-[90vh] my-auto rounded-3xl border border-border/70 bg-card shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Шапка модального окна */}
            <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between bg-card/60">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-foreground/10 flex items-center justify-center text-foreground">
                  <Globe2 className="size-5" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base text-foreground">
                    {editingLocation ? `Редактирование: ${editingLocation.name}` : "Новая локация"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Настройка параметров дата-центра, цен и распределения нод
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Вкладки модального окна */}
            <div className="px-4 sm:px-5 pt-3 border-b border-border/40 flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
              {[
                { id: "general", label: "Основные данные", icon: Sliders },
                { id: "plans", label: "Тарифы и категории", icon: Layers },
                { id: "ptero", label: "Pterodactyl ноды", icon: Database },
                { id: "vm", label: "VMmanager (VDS)", icon: Cpu },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModalTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-t-xl text-xs font-medium border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    modalTab === tab.id
                      ? "border-primary text-foreground bg-accent/40 font-semibold"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <tab.icon className="size-3.5" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Тело формы */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* ВКЛАДКА 1: ОСНОВНЫЕ ДАННЫЕ */}
              {modalTab === "general" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Название */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Название локации <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="например, Германия (Франкфурт)"
                        value={formName}
                        onChange={e => {
                          setFormName(e.target.value)
                          if (!editingLocation && !formSlug) {
                            setFormSlug(generateSlugFromName(e.target.value))
                          }
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Slug */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Slug (URL идентификатор)
                      </label>
                      <input
                        type="text"
                        placeholder="germany-frankfurt"
                        value={formSlug}
                        onChange={e => setFormSlug(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary font-mono"
                      />
                    </div>
                  </div>

                  {/* Выбор страны */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-foreground">
                      Страна локации
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PRESET_COUNTRIES.map(c => {
                        const isSelected = formCountryCode === c.code
                        return (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => handleCountrySelect(c.code)}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                              isSelected
                                ? "border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary/30"
                                : "border-border/50 bg-accent/20 text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                            }`}
                          >
                            <img src={c.flag} alt="" className="size-4 rounded-sm object-cover" />
                            <span className="truncate">{c.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Код страны */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Код страны (ISO)
                      </label>
                      <input
                        type="text"
                        placeholder="de, ru, fi..."
                        value={formCountryCode}
                        onChange={e => setFormCountryCode(e.target.value.toLowerCase())}
                        maxLength={4}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground uppercase font-mono"
                      />
                    </div>

                    {/* Город */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Город</label>
                      <input
                        type="text"
                        placeholder="Франкфурт"
                        value={formCity}
                        onChange={e => setFormCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60"
                      />
                    </div>

                    {/* Дата-центр */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Дата-центр</label>
                      <input
                        type="text"
                        placeholder="Equinix FR2"
                        value={formDatacenter}
                        onChange={e => setFormDatacenter(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Путь к флагу */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-semibold text-foreground">
                        Иконка флага (URL или путь)
                      </label>
                      <div className="flex items-center gap-2">
                        {formFlag && (
                          <img
                            src={formFlag}
                            alt=""
                            className="size-7 rounded-md border border-border/50 object-cover shrink-0"
                            onError={e => {
                              ;(e.target as any).style.display = "none"
                            }}
                          />
                        )}
                        <input
                          type="text"
                          placeholder="/de.png"
                          value={formFlag}
                          onChange={e => setFormFlag(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-mono"
                        />
                      </div>
                    </div>

                    {/* Наценка к тарифу */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Наценка на тариф (₽/мес)
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        value={formPriceModifier}
                        onChange={e => setFormPriceModifier(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-semibold"
                      />
                    </div>
                  </div>

                  {/* Ping хост */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Пинг хост (для замера сетевой задержки)
                    </label>
                    <input
                      type="text"
                      placeholder="fra.speedtest.clouvider.net или fqdn ноды"
                      value={formPingHost}
                      onChange={e => setFormPingHost(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60 font-mono"
                    />
                  </div>

                  {/* Описание */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      Описание локации
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Краткое описание оборудования, сетевых преимуществ или защиты..."
                      value={formDescription}
                      onChange={e => setFormDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60 resize-none"
                    />
                  </div>

                  {/* Переключатели активности и рекомендуемой */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <label className="flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-accent/20 cursor-pointer hover:bg-accent/40">
                      <input
                        type="checkbox"
                        checked={formIsActive}
                        onChange={e => setFormIsActive(e.target.checked)}
                        className="size-4 rounded text-primary focus:ring-0"
                      />
                      <div>
                        <div className="text-xs font-semibold text-foreground">Локация активна</div>
                        <div className="text-[10px] text-muted-foreground">
                          Отображается клиентам при заказе
                        </div>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-accent/20 cursor-pointer hover:bg-accent/40">
                      <input
                        type="checkbox"
                        checked={formIsFeatured}
                        onChange={e => setFormIsFeatured(e.target.checked)}
                        className="size-4 rounded text-primary focus:ring-0"
                      />
                      <div>
                        <div className="text-xs font-semibold text-foreground">
                          Рекомендуемая (Top)
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Выделяется бейджем популярности
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {/* ВКЛАДКА 2: ТАРИФЫ И КАТЕГОРИИ */}
              {modalTab === "plans" && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  {/* Поддерживаемые категории */}
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-semibold text-foreground">Поддерживаемые категории</h4>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                            Из БД ({availableCategories.length})
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Категории загружаются напрямую из базы данных биллинга. Укажите, где действует локация.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCategoryModal(true)}
                          className="px-2.5 py-1 rounded-xl text-xs font-medium bg-accent hover:bg-accent/80 border border-border/50 text-foreground transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Plus className="size-3 text-emerald-400" />
                          <span>Новая категория</span>
                        </button>
                        {!formAllCategories && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setFormCategories(availableCategories.map(c => c.key))}
                              className="px-2 py-1 rounded-lg text-[11px] bg-accent hover:bg-accent/80 border border-border/50 text-foreground transition-all cursor-pointer"
                            >
                              Выбрать все
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (availableCategories.length > 0) {
                                  setFormCategories([availableCategories[0].key])
                                }
                              }}
                              className="px-2 py-1 rounded-lg text-[11px] bg-accent hover:bg-accent/80 border border-border/50 text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            >
                              Сбросить
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setFormAllCategories(!formAllCategories)}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            formAllCategories
                              ? "bg-foreground text-background"
                              : "bg-accent border border-border/50 text-muted-foreground"
                          }`}
                        >
                          {formAllCategories ? "Все категории ✓" : "Выборочно"}
                        </button>
                      </div>
                    </div>

                    {!formAllCategories && (
                      availableCategories.length === 0 ? (
                        <div className="p-4 rounded-xl border border-dashed border-border/50 text-center text-xs text-muted-foreground">
                          В базе данных нет категорий. Нажмите «Новая категория» выше, чтобы создать категорию.
                        </div>
                      ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-2">
                        {availableCategories.map(cat => {
                          const isChecked = formCategories.includes(cat.key)
                          return (
                            <button
                              key={cat.key}
                              type="button"
                              onClick={() => toggleCategory(cat.key)}
                              className={`flex items-center justify-between p-2.5 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                                isChecked
                                  ? "border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary/20"
                                  : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <span className="truncate">{cat.name}</span>
                              {isChecked && <Check className="size-3.5 text-primary shrink-0 ml-1.5" />}
                            </button>
                          )
                        })}
                      </div>
                      )
                    )}
                  </div>

                  {/* Белый список тарифов */}
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h4 className="text-xs font-semibold text-foreground">Доступность тарифов</h4>
                        <p className="text-[11px] text-muted-foreground">
                          Подключить все тарифы категорий или ограничить конкретными
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {!formAllPlans && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const relevantPlans = availablePlans
                                  .filter(p => formAllCategories || formCategories.includes(p.category))
                                  .map(p => p.id)
                                setFormPlanIds(Array.from(new Set([...formPlanIds, ...relevantPlans])))
                              }}
                              className="px-2 py-1 rounded-lg text-[11px] bg-accent hover:bg-accent/80 border border-border/50 text-foreground transition-all cursor-pointer"
                            >
                              Выбрать все
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormPlanIds([])}
                              className="px-2 py-1 rounded-lg text-[11px] bg-accent hover:bg-accent/80 border border-border/50 text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                            >
                              Снять все
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setFormAllPlans(!formAllPlans)}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            formAllPlans
                              ? "bg-foreground text-background"
                              : "bg-accent border border-border/50 text-muted-foreground"
                          }`}
                        >
                          {formAllPlans ? "Все тарифы включены ✓" : "Выборочные тарифы"}
                        </button>
                      </div>
                    </div>

                    {!formAllPlans && (
                      <div className="space-y-2 pt-2">
                        <input
                          type="text"
                          placeholder="Поиск по названию тарифа..."
                          value={planSearch}
                          onChange={e => setPlanSearch(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60"
                        />

                        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                          {availablePlans
                            .filter(p => {
                              if (!formAllCategories && !formCategories.includes(p.category)) {
                                return false
                              }
                              if (planSearch && !p.name.toLowerCase().includes(planSearch.toLowerCase())) {
                                return false
                              }
                              return true
                            })
                            .map(plan => {
                              const isChecked = formPlanIds.includes(plan.id)
                              const catMeta = availableCategories.find(c => c.key === plan.category)
                              return (
                                <button
                                  key={plan.id}
                                  type="button"
                                  onClick={() => togglePlanId(plan.id)}
                                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                                    isChecked
                                      ? "border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary/20"
                                      : "border-border/40 bg-background/40 text-muted-foreground hover:text-foreground"
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-accent border border-border/40">
                                      {catMeta?.name || plan.category}
                                    </span>
                                    <span className="font-medium text-foreground">{plan.name}</span>
                                    <span className="text-muted-foreground/70">({plan.price} ₽)</span>
                                  </div>
                                  {isChecked && <Check className="size-3.5 text-primary" />}
                                </button>
                              )
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ВКЛАДКА 3: PTERODACTYL НОДЫ */}
              {modalTab === "ptero" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Стратегия распределения */}
                  <div className="space-y-2 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <label className="text-xs font-semibold text-foreground">
                      Режим провижининга серверов (Pterodactyl)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormPteroStrategy("AUTO")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formPteroStrategy === "AUTO"
                            ? "border-emerald-500/50 bg-emerald-500/10 text-foreground ring-1 ring-emerald-500/30"
                            : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div className="font-semibold text-xs text-emerald-400 mb-0.5 flex items-center gap-1.5">
                          <Zap className="size-3.5" />
                          Автоматически (Least Loaded)
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Биллинг автоматически выбирает наименее загруженную ноду из пула локации при каждом заказе.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormPteroStrategy("SPECIFIC")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formPteroStrategy === "SPECIFIC"
                            ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                            : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div className="font-semibold text-xs text-primary mb-0.5 flex items-center gap-1.5">
                          <Sliders className="size-3.5" />
                          Только выбранные ноды
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Провижининг происходит строго на указанные ниже физические ноды.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Список нод Pterodactyl */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground">
                        Привязанные Pterodactyl ноды ({formPteroNodeIds.length} выбрано)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (formPteroNodeIds.length === availableNodes.length) {
                            setFormPteroNodeIds([])
                          } else {
                            setFormPteroNodeIds(availableNodes.map(n => n.id))
                          }
                        }}
                        className="text-[11px] text-primary hover:underline cursor-pointer"
                      >
                        {formPteroNodeIds.length === availableNodes.length
                          ? "Снять выделение"
                          : "Выбрать все"}
                      </button>
                    </div>

                    {availableNodes.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border/50 p-6 text-center text-xs text-muted-foreground">
                        Ноды Pterodactyl не обнаружены в биллинге. Синхронизируйте ноды во вкладке Pterodactyl.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {availableNodes.map(node => {
                          const isChecked = formPteroNodeIds.includes(node.id)
                          return (
                            <button
                              key={node.id}
                              type="button"
                              onClick={() => toggleNodeId(node.id)}
                              className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                                isChecked
                                  ? "border-primary bg-primary/10 text-foreground font-semibold"
                                  : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <Server className="size-4 text-emerald-400 shrink-0" />
                                <div>
                                  <div className="font-bold text-foreground flex items-center gap-2">
                                    <span>{node.name}</span>
                                    <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-accent text-muted-foreground">
                                      ID: {node.pterodactylId}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {node.locationName || "Стандартная зона"} • Тип: {node.nodeType} • Серверов: {node._count?.servers || 0}
                                  </div>
                                </div>
                              </div>
                              {isChecked && <Check className="size-4 text-primary" />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ВКЛАДКА 4: VMMANAGER (VDS) */}
              {modalTab === "vm" && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="rounded-2xl border border-border/50 bg-blue-500/5 p-4 text-xs text-foreground flex items-start gap-2.5">
                    <Info className="size-4 text-blue-400 shrink-0 mt-0.5" />
                    <p>
                      Для заказов VDS (виртуальных серверов) локация определяет целевой кластер VMmanager, пул свободных IP-адресов и ноду виртуализации.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Выбор кластера */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Кластер VMmanager
                      </label>
                      {availableClusters.length > 0 ? (
                        <CustomSelect
                          value={String(formVmClusterId || "")}
                          onChange={(val) => setFormVmClusterId(val ? Number(val) : "")}
                          placeholder="Не привязан (по умолчанию из плана)"
                          options={[
                            { value: "", label: "Не привязан (по умолчанию из плана)" },
                            ...availableClusters.map(cl => ({
                              value: String(cl.vmManagerId),
                              label: `${cl.name} (ID: ${cl.vmManagerId})`,
                            }))
                          ]}
                        />
                      ) : (
                        <input
                          type="number"
                          placeholder="ID кластера (например, 1 или 9)"
                          value={formVmClusterId}
                          onChange={e => setFormVmClusterId(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground"
                        />
                      )}
                    </div>

                    {/* Пул IP адресов */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Пул IP-адресов (IP Pool ID)
                      </label>
                      <input
                        type="number"
                        placeholder="Например, 5 (опционально)"
                        value={formVmIpPoolId}
                        onChange={e => setFormVmIpPoolId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Конкретная нода VMmanager */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Конкретная нода VMmanager (опционально)
                      </label>
                      <input
                        type="number"
                        placeholder="Оставьте пустым для авто-выбора"
                        value={formVmNodeId}
                        onChange={e => setFormVmNodeId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-mono"
                      />
                    </div>

                    {/* Стратегия выбора ноды VDS */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Стратегия выбора ноды VDS
                      </label>
                      <CustomSelect
                        value={formVmStrategy}
                        onChange={setFormVmStrategy}
                        options={[
                          { value: "auto", label: "Автоматически (наиболее надежная)" },
                          { value: "least_loaded", label: "Наименее нагруженная (Least Loaded)" },
                          { value: "round_robin", label: "По очереди (Round Robin)" },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Кнопки футера модалки */}
              <div className="pt-4 border-t border-border/40 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-border/50 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-foreground text-background font-semibold text-xs shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Save className="size-3.5" />
                  <span>{saving ? "Сохранение..." : "Сохранить локацию"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* МОДАЛКА УПРАВЛЕНИЯ КАТЕГОРИЯМИ */}
      <AdminCategoryModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        onCategoriesChange={(cats) => {
          setAvailableCategories(cats)
        }}
      />
    </div>
  )
}
