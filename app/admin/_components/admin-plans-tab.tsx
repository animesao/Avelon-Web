"use client"

import { useState, useEffect, useMemo } from "react"
import { createPortal } from "react-dom"
import { notify } from "@/lib/notify"
import { 
  CreditCard, Plus, Trash2, Edit, Save, X, Search, RefreshCw,
  Server, Cpu, Database, Check, Layers, AlertCircle,
  Eye, EyeOff, Globe, Zap, MemoryStick, HardDrive, Shield,
  Tag, Clock, Sliders, CheckCircle2, ChevronRight, Star,
  Cloud, Code, FileText, Settings, Sparkles, Filter, ArrowUp, ArrowDown
} from "lucide-react"
import { CustomSelect } from "@/components/admin/custom-select"

export interface LinkedLocation {
  id: string
  name: string
  slug: string
  countryCode: string
  flag: string | null
  city: string | null
  pteroStrategy: string
  priceModifier: number
}

export interface PlanData {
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
  price: number
  discount?: number
  isFree: boolean
  eggId: string | null
  mobIcon: string | null
  customIcon?: string | null
  isActive: boolean
  sortOrder: number
  vmPresetId?: number | null
  vmClusterId?: number | null
  vmIpPoolId?: number | null
  vmNodeId?: number | null
  vmNodeStrategy?: string | null
  vdsCustomSpecs?: string | null
  supportedLanguages?: string | null
  billingPeriods?: string | null
  durationValue?: number | null
  durationUnit?: string | null
  renewalValue?: number | null
  renewalUnit?: string | null
  _count?: { servers: number; vdsServers?: number }
  egg?: { id: string; name: string } | null
  eggOptions?: { id: string; eggId: string; egg?: { id: string; name: string } }[]
  linkedLocations?: LinkedLocation[]
  isAvailableInAllLocations?: boolean
}

export interface AvailableLocation {
  id: string
  name: string
  slug: string
  countryCode: string
  city: string | null
  datacenter: string | null
  flag: string | null
  categories: string | null
  planIds: string | null
  priceModifier: number
  isActive: boolean
  pteroStrategy: string
}

export interface AvailableNode {
  id: string
  name: string
  countryCode: string | null
  locationName: string | null
  nodeType: string
  isFree: boolean
}

export interface AvailableEgg {
  id: string
  name: string
  nestName: string | null
}

export interface PlanCategoryConfig {
  key: string
  name: string
  visible: boolean
  order: number
}

const DEFAULT_CATEGORIES: PlanCategoryConfig[] = [
  { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
  { key: "CODING", name: "Coding", visible: true, order: 2 },
  { key: "VDS", name: "VDS", visible: true, order: 3 },
  { key: "DEDICATED", name: "Дедики", visible: true, order: 4 },
  { key: "DOMAIN", name: "Домены", visible: true, order: 5 },
  { key: "STORAGEBOX", name: "StorageBox", visible: true, order: 6 },
]

export function AdminPlansTab() {
  const [mounted, setMounted] = useState(false)
  const [plans, setPlans] = useState<PlanData[]>([])
  const [availableLocations, setAvailableLocations] = useState<AvailableLocation[]>([])
  const [availableNodes, setAvailableNodes] = useState<AvailableNode[]>([])
  const [availableEggs, setAvailableEggs] = useState<AvailableEgg[]>([])
  const [vmPresets, setVmPresets] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("ALL")
  const [locationFilter, setLocationFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL")

  // Modal state
  const [showModal, setShowModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState<PlanData | null>(null)
  const [modalTab, setModalTab] = useState<"general" | "pricing" | "locations" | "eggs">("general")
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Categories config
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [categoriesConfig, setCategoriesConfig] = useState<PlanCategoryConfig[]>(DEFAULT_CATEGORIES)
  const [editingCategoryList, setEditingCategoryList] = useState<PlanCategoryConfig[]>([])
  const [newCatName, setNewCatName] = useState("")
  const [newCatKey, setNewCatKey] = useState("")

  // Form state
  const [formName, setFormName] = useState("")
  const [formSlug, setFormSlug] = useState("")
  const [formCategory, setFormCategory] = useState("MINECRAFT")
  const [formDescription, setFormDescription] = useState("")
  const [formPrice, setFormPrice] = useState<number | string>(150)
  const [formDiscount, setFormDiscount] = useState<number | string>(0)
  const [formIsFree, setFormIsFree] = useState(false)
  const [formSortOrder, setFormSortOrder] = useState<number | string>(0)
  const [formIsActive, setFormIsActive] = useState(true)
  const [formMobIcon, setFormMobIcon] = useState("")
  const [formCustomIcon, setFormCustomIcon] = useState("")

  // Resources
  const [formRam, setFormRam] = useState<number | string>(2048)
  const [formCpu, setFormCpu] = useState<number | string>(200)
  const [formDisk, setFormDisk] = useState<number | string>(20480)
  const [formDatabases, setFormDatabases] = useState<number | string>(1)
  const [formBackups, setFormBackups] = useState<number | string>(3)
  const [formAllocations, setFormAllocations] = useState<number | string>(1)

  // Duration
  const [formDurationValue, setFormDurationValue] = useState<number | string>(30)
  const [formDurationUnit, setFormDurationUnit] = useState("DAYS")

  // Locations & Nodes assignment
  const [formAllLocations, setFormAllLocations] = useState(true)
  const [formLocationIds, setFormLocationIds] = useState<string[]>([])
  const [formNodeStrategy, setFormNodeStrategy] = useState("auto")
  const [formSpecificNodeId, setFormSpecificNodeId] = useState("")

  // VDS specific
  const [formVmPresetId, setFormVmPresetId] = useState<string>("")
  const [formVdsCpuModel, setFormVdsCpuModel] = useState("")

  // Eggs (Minecraft / Coding)
  const [formAllowedEggIds, setFormAllowedEggIds] = useState<string[]>([])

  useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when any modal is open
  useEffect(() => {
    if (showModal || showCategoryModal) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [showModal, showCategoryModal])

  const loadCategoriesConfig = async () => {
    try {
      const res = await fetch("/api/admin/settings")
      if (res.ok) {
        const settings = await res.json()
        const catSetting = settings.find((s: { key: string }) => s.key === "planCategories")
        if (catSetting && catSetting.value) {
          const parsed = JSON.parse(catSetting.value)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCategoriesConfig(parsed)
          }
        }
      }
    } catch {}
  }

  const saveCategoriesConfig = async (newConfig: PlanCategoryConfig[]) => {
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "planCategories", value: JSON.stringify(newConfig) })
      })
      if (res.ok) {
        setCategoriesConfig(newConfig)
        setShowCategoryModal(false)
        notify.success("Категории успешно сохранены")
      } else {
        notify.error("Ошибка сохранения категорий")
      }
    } catch {
      notify.error("Ошибка сети при сохранении категорий")
    }
  }

  const fetchPlansAndMeta = async () => {
    setLoading(true)
    try {
      const [plansRes, vmPresetsRes] = await Promise.all([
        fetch("/api/admin/plans"),
        fetch("/api/admin/vmmanager/presets").catch(() => null),
      ])

      if (plansRes.ok) {
        const data = await plansRes.json()
        if (Array.isArray(data)) {
          setPlans(data)
        } else if (data.plans) {
          setPlans(data.plans)
          setAvailableLocations(data.availableLocations || [])
          setAvailableNodes(data.availableNodes || [])
          setAvailableEggs(data.availableEggs || [])
        }
      }

      if (vmPresetsRes && vmPresetsRes.ok) {
        const presets = await vmPresetsRes.json()
        setVmPresets(Array.isArray(presets) ? presets : presets.presets || [])
      }

      await loadCategoriesConfig()
    } catch (e: any) {
      notify.error("Ошибка загрузки тарифов")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPlansAndMeta()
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

  const openCreateModal = () => {
    setEditingPlan(null)
    setModalTab("general")
    setFormName("")
    setFormSlug("")
    setFormCategory(categoryFilter === "ALL" ? (categoriesConfig[0]?.key || "MINECRAFT") : categoryFilter)
    setFormDescription("")
    setFormPrice(150)
    setFormDiscount(0)
    setFormIsFree(false)
    setFormSortOrder(plans.length + 1)
    setFormIsActive(true)
    setFormMobIcon("creeper")
    setFormCustomIcon("")

    setFormRam(2048)
    setFormCpu(200)
    setFormDisk(20480)
    setFormDatabases(1)
    setFormBackups(3)
    setFormAllocations(1)

    setFormDurationValue(30)
    setFormDurationUnit("DAYS")

    setFormAllLocations(true)
    setFormLocationIds(availableLocations.map(l => l.id))
    setFormNodeStrategy("auto")
    setFormSpecificNodeId("")

    setFormVmPresetId(vmPresets.length > 0 ? String(vmPresets[0].id) : "")
    setFormVdsCpuModel("")

    setFormAllowedEggIds(availableEggs.slice(0, 3).map(e => e.id))
    setShowModal(true)
  }

  const openEditModal = (plan: PlanData) => {
    setEditingPlan(plan)
    setModalTab("general")
    setFormName(plan.name)
    setFormSlug(plan.slug)
    setFormCategory(plan.category)
    setFormDescription(plan.description || "")
    setFormPrice(plan.price)
    setFormDiscount(plan.discount || 0)
    setFormIsFree(plan.isFree)
    setFormSortOrder(plan.sortOrder || 0)
    setFormIsActive(plan.isActive)
    setFormMobIcon(plan.mobIcon || "")
    setFormCustomIcon(plan.customIcon || "")

    setFormRam(plan.ram)
    setFormCpu(plan.cpu)
    setFormDisk(plan.disk)
    setFormDatabases(plan.databases || 1)
    setFormBackups(plan.backups || 3)
    setFormAllocations(plan.allocations || 1)

    setFormDurationValue(plan.durationValue || 30)
    setFormDurationUnit(plan.durationUnit || "DAYS")

    const linked = plan.linkedLocations || []
    setFormAllLocations(plan.isAvailableInAllLocations || linked.length === availableLocations.length || linked.length === 0)
    setFormLocationIds(linked.map(l => l.id))

    setFormNodeStrategy(plan.vmNodeStrategy || "auto")
    setFormSpecificNodeId(plan.vmNodeId ? String(plan.vmNodeId) : "")

    setFormVmPresetId(plan.vmPresetId ? String(plan.vmPresetId) : "")

    if (plan.vdsCustomSpecs) {
      try {
        const specs = JSON.parse(plan.vdsCustomSpecs)
        setFormVdsCpuModel(specs.cpuModel || "")
      } catch {
        setFormVdsCpuModel("")
      }
    } else {
      setFormVdsCpuModel("")
    }

    const eggIds = (plan.eggOptions || []).map(o => o.eggId)
    if (plan.eggId && !eggIds.includes(plan.eggId)) {
      eggIds.unshift(plan.eggId)
    }
    setFormAllowedEggIds(eggIds)

    setShowModal(true)
  }

  const togglePlanActive = async (plan: PlanData, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const res = await fetch("/api/admin/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plan.id, isActive: !plan.isActive }),
      })

      if (res.ok) {
        notify.success(`Статус тарифа "${plan.name}" обновлен`)
        setPlans(prev =>
          prev.map(p => (p.id === plan.id ? { ...p, isActive: !p.isActive } : p))
        )
      } else {
        notify.error("Не удалось изменить статус")
      }
    } catch {
      notify.error("Ошибка при обновлении статуса")
    }
  }

  const handleDeletePlan = async (id: string, name: string) => {
    if (!confirm(`Вы уверены, что хотите удалить тариф "${name}"?`)) return

    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/plans?id=${id}`, { method: "DELETE" })
      const data = await res.json()
      if (res.ok && data.success) {
        notify.success(`Тариф "${name}" удален`)
        setPlans(prev => prev.filter(p => p.id !== id))
      } else {
        notify.error(data.error || "Не удалось удалить тариф")
      }
    } catch {
      notify.error("Ошибка сети при удалении")
    } finally {
      setDeletingId(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formName.trim()) {
      notify.error("Введите название тарифа")
      setModalTab("general")
      return
    }

    setSaving(true)
    try {
      const payload: any = {
        name: formName.trim(),
        slug: formSlug.trim() || generateSlugFromName(formName),
        description: formDescription.trim() || null,
        category: formCategory,
        price: Number(formPrice) || 0,
        discount: Number(formDiscount) || 0,
        isFree: formIsFree,
        sortOrder: Number(formSortOrder) || 0,
        isActive: formIsActive,
        mobIcon: formMobIcon.trim() || null,
        customIcon: formCustomIcon.trim() || null,

        ram: Number(formRam) || 1024,
        cpu: Number(formCpu) || 100,
        disk: Number(formDisk) || 10240,
        databases: Number(formDatabases) || 1,
        backups: Number(formBackups) || 3,
        allocations: Number(formAllocations) || 1,

        durationValue: Number(formDurationValue) || 30,
        durationUnit: formDurationUnit,
        renewalValue: Number(formDurationValue) || 30,
        renewalUnit: formDurationUnit,

        allLocations: formAllLocations,
        locationIds: formAllLocations ? null : formLocationIds,

        vmPresetId: formCategory === "VDS" && formVmPresetId ? Number(formVmPresetId) : null,
        vmNodeStrategy: formNodeStrategy || "auto",
        vmNodeId: formSpecificNodeId ? Number(formSpecificNodeId) : null,

        vdsCustomSpecs:
          formCategory === "VDS"
            ? JSON.stringify({
                cpuModel: formVdsCpuModel.trim(),
                vdsType: "STANDARD",
              })
            : null,

        allowedEggIds: formAllowedEggIds,
      }

      if (editingPlan) {
        payload.id = editingPlan.id
      }

      const method = editingPlan ? "PATCH" : "POST"
      const res = await fetch("/api/admin/plans", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        notify.success(editingPlan ? `Тариф "${formName}" обновлен` : `Тариф "${formName}" создан`)
        setShowModal(false)
        fetchPlansAndMeta()
      } else {
        const err = await res.json()
        notify.error(err.error || "Ошибка сохранения тарифа")
      }
    } catch {
      notify.error("Ошибка сети при сохранении")
    } finally {
      setSaving(false)
    }
  }

  // Toggle Location in modal
  const toggleLocationId = (id: string) => {
    if (formLocationIds.includes(id)) {
      setFormLocationIds(formLocationIds.filter(lId => lId !== id))
    } else {
      setFormLocationIds([...formLocationIds, id])
    }
  }

  // Toggle Egg in modal
  const toggleEggId = (id: string) => {
    if (formAllowedEggIds.includes(id)) {
      setFormAllowedEggIds(formAllowedEggIds.filter(eId => eId !== id))
    } else {
      setFormAllowedEggIds([...formAllowedEggIds, id])
    }
  }

  // Filtered plans
  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      // Search
      if (search.trim()) {
        const q = search.toLowerCase()
        const match =
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
        if (!match) return false
      }

      // Category
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) {
        return false
      }

      // Location filter
      if (locationFilter !== "ALL") {
        const linked = p.linkedLocations || []
        const isLinked = linked.some(l => l.id === locationFilter)
        if (!isLinked && !p.isAvailableInAllLocations) {
          return false
        }
      }

      // Status
      if (statusFilter === "ACTIVE" && !p.isActive) return false
      if (statusFilter === "INACTIVE" && p.isActive) return false

      return true
    })
  }, [plans, search, categoryFilter, locationFilter, statusFilter])

  // Statistics
  const totalPlans = plans.length
  const activePlans = plans.filter(p => p.isActive).length
  const totalServersCount = plans.reduce(
    (acc, p) => acc + (p._count?.servers || 0) + (p._count?.vdsServers || 0),
    0
  )
  const locationsCoverageCount = plans.filter(
    p => p.isAvailableInAllLocations || (p.linkedLocations && p.linkedLocations.length > 0)
  ).length

  return (
    <div className="space-y-6">
      {/* Шапка раздела тарифов */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/40 backdrop-blur-xl p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="size-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[11px] font-semibold tracking-wider text-primary uppercase">
              Биллинг и тарифная сетка
            </span>
          </div>
          <h2 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
            Управление тарифами
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Конфигурация ресурсов, ценообразования и распределения по нодам и локациям дата-центров.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={fetchPlansAndMeta}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 bg-accent/30 hover:bg-accent text-xs font-medium text-foreground transition-all cursor-pointer"
            title="Обновить список"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Обновить</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCategoryList(JSON.parse(JSON.stringify(categoriesConfig)))
              setNewCatName("")
              setNewCatKey("")
              setShowCategoryModal(true)
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border/60 bg-accent/30 hover:bg-accent text-xs font-medium text-foreground transition-all cursor-pointer"
          >
            <Settings className="size-3.5" />
            <span>Категории</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background font-semibold text-xs shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Новый тариф</span>
          </button>
        </div>
      </div>

      {/* Статистика тарифов */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Всего тарифов</span>
            <CreditCard className="size-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{totalPlans}</div>
          <p className="text-[10px] text-muted-foreground mt-1">В каталоге биллинга</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Активных</span>
            <CheckCircle2 className="size-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-400">{activePlans}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Доступны клиентам</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Привязка к локациям</span>
            <Globe className="size-4 text-blue-400" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{locationsCoverageCount}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Распределены по узлам</p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-md p-4">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-xs font-medium">Создано серверов</span>
            <Server className="size-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{totalServersCount}</div>
          <p className="text-[10px] text-muted-foreground mt-1">Клиентских инстансов</p>
        </div>
      </div>

      {/* Панель фильтров: поиск, категории, локации, статус */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/50 bg-card/30 p-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Поиск */}
          <div className="relative flex-1">
            <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск тарифа по имени, slug или характеристикам..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 rounded-xl bg-background/50 border border-border/40 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
            />
          </div>

          {/* Фильтры в дизайне биллинга через CustomSelect */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Локации */}
            <CustomSelect
              size="sm"
              options={[
                { value: "ALL", label: "Все локации", icon: <Globe className="size-3.5 text-blue-400" /> },
                ...availableLocations.map(loc => ({
                  value: loc.id,
                  label: `${loc.name} (${loc.countryCode.toUpperCase()})`,
                  icon: loc.flag ? <img src={loc.flag} alt="" className="size-3.5 rounded-sm object-cover" /> : <Globe className="size-3.5 text-muted-foreground" />
                }))
              ]}
              value={locationFilter}
              onChange={setLocationFilter}
              className="w-44"
            />

            {/* Статус */}
            <CustomSelect
              size="sm"
              options={[
                { value: "ALL", label: "Все статусы" },
                { value: "ACTIVE", label: "Только активные", icon: <CheckCircle2 className="size-3.5 text-emerald-400" /> },
                { value: "INACTIVE", label: "Скрытые", icon: <EyeOff className="size-3.5 text-zinc-400" /> }
              ]}
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as any)}
              className="w-40"
            />
          </div>
        </div>

        {/* Категории (кнопки-таблетки) */}
        <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] pt-1">
          <button
            type="button"
            onClick={() => setCategoryFilter("ALL")}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer ${
              categoryFilter === "ALL"
                ? "bg-foreground text-background font-semibold shadow-xs"
                : "bg-accent/40 text-muted-foreground hover:text-foreground"
            }`}
          >
            Все категории ({plans.length})
          </button>

          {categoriesConfig
            .filter(c => c.visible)
            .sort((a, b) => a.order - b.order)
            .map(cat => {
              const count = plans.filter(p => p.category === cat.key).length
              const isSelected = categoryFilter === cat.key
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setCategoryFilter(cat.key)}
                  className={`px-3 py-1 rounded-xl text-xs font-medium transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-foreground text-background font-semibold shadow-xs"
                      : "bg-accent/40 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className={`text-[10px] ${isSelected ? "text-background/80" : "text-muted-foreground"}`}>
                    ({count})
                  </span>
                </button>
              )
            })}
        </div>
      </div>

      {/* Список тарифов */}
      {loading ? (
        <div className="rounded-2xl border border-border/50 bg-card/20 p-12 text-center text-xs text-muted-foreground">
          <RefreshCw className="size-6 animate-spin mx-auto mb-2 text-primary" />
          Загрузка тарифов и конфигурации нод...
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/10 p-12 text-center space-y-3">
          <CreditCard className="size-8 text-muted-foreground mx-auto" />
          <h3 className="text-sm font-semibold text-foreground">Тарифы не найдены</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search || categoryFilter !== "ALL" || locationFilter !== "ALL"
              ? "По выбранным критериям тарифов не найдено. Попробуйте сбросить фильтры."
              : "Список тарифов пуст. Создайте ваш первый тариф!"}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background font-medium text-xs cursor-pointer shadow-sm"
          >
            <Plus className="size-3.5" />
            Создать тариф
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlans.map(plan => {
            const isVds = plan.category === "VDS"
            const preset = isVds && plan.vmPresetId ? vmPresets.find((p: any) => Number(p.id) === Number(plan.vmPresetId)) : null
            const vdsCpu = preset?.cpu_number || plan.cpu || 1
            const vdsRamMb = preset?.ram_mib || plan.ram || 1024
            const vdsDiskMb = preset?.disks?.reduce((sum: number, disk: any) => sum + (disk.size_mib || 0), 0) || plan.disk || 10240
            const vdsDiskGb = Math.round(vdsDiskMb / 1024)

            const linkedLocs = plan.linkedLocations || []
            const isAvailableEverywhere = plan.isAvailableInAllLocations || linkedLocs.length === availableLocations.length

            return (
              <div
                key={plan.id}
                className={`group rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden backdrop-blur-md ${
                  plan.isActive
                    ? "border-border/60 bg-card/40 hover:border-foreground/30 hover:bg-card/60 shadow-sm"
                    : "border-border/30 bg-card/20 opacity-75 hover:opacity-100"
                }`}
              >
                {/* Карточка тарифа: Верхняя часть */}
                <div className="p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="size-9 rounded-xl bg-accent flex items-center justify-center text-foreground shrink-0 border border-border/50">
                        {isVds ? (
                          <Cloud className="size-4.5 text-blue-400" />
                        ) : plan.category === "CODING" ? (
                          <Code className="size-4.5 text-amber-400" />
                        ) : plan.category === "DEDICATED" ? (
                          <HardDrive className="size-4.5 text-purple-400" />
                        ) : (
                          <Server className="size-4.5 text-emerald-400" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-heading font-bold text-sm text-foreground truncate">
                            {plan.name}
                          </h3>
                          {plan.discount && plan.discount > 0 ? (
                            <span className="px-1.5 py-0.2 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold">
                              -{plan.discount}%
                            </span>
                          ) : null}
                          {plan.isFree && (
                            <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                              Бесплатно
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="font-mono">#{plan.slug}</span>
                          <span>•</span>
                          <span className="font-semibold text-foreground/80">{plan.category}</span>
                        </div>
                      </div>
                    </div>

                    {/* Активность / Скрытие */}
                    <button
                      type="button"
                      onClick={e => togglePlanActive(plan, e)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                        plan.isActive
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                          : "bg-zinc-500/15 text-zinc-400 border border-zinc-500/30 hover:bg-zinc-500/25"
                      }`}
                      title={plan.isActive ? "Скрыть тариф" : "Активировать тариф"}
                    >
                      <span className={`size-1.5 rounded-full ${plan.isActive ? "bg-emerald-400 animate-pulse" : "bg-zinc-400"}`} />
                      <span>{plan.isActive ? "Активен" : "Скрыт"}</span>
                    </button>
                  </div>

                  {/* Описание тарифа если есть */}
                  {plan.description && (
                    <p className="text-[11px] text-muted-foreground/80 line-clamp-2 leading-relaxed">
                      {plan.description}
                    </p>
                  )}

                  {/* Сетка ресурсов */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-background/50 border border-border/40 p-2.5 text-center">
                    <div>
                      <div className="text-[10px] text-muted-foreground">RAM Память</div>
                      <div className="font-heading font-bold text-xs text-foreground mt-0.5">
                        {isVds
                          ? `${vdsRamMb >= 1024 ? Math.round(vdsRamMb / 1024) + " GB" : vdsRamMb + " MB"}`
                          : `${plan.ram >= 1024 ? (plan.ram / 1024).toFixed(plan.ram % 1024 === 0 ? 0 : 1) + " GB" : plan.ram + " MB"}`}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-muted-foreground">Процессор</div>
                      <div className="font-heading font-bold text-xs text-foreground mt-0.5">
                        {isVds ? `${vdsCpu} vCPU` : `${plan.cpu}% CPU`}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-muted-foreground">NVMe Диск</div>
                      <div className="font-heading font-bold text-xs text-foreground mt-0.5">
                        {isVds ? `${vdsDiskGb} GB` : `${Math.round(plan.disk / 1024)} GB`}
                      </div>
                    </div>
                  </div>

                  {/* БЛОК ЛОКАЦИЙ И СТРАТЕГИИ НОД */}
                  <div className="rounded-xl border border-border/40 bg-accent/20 p-2.5 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Globe className="size-3 text-blue-400" />
                        Локации присутствия:
                      </span>
                      <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                        <Zap className="size-3" />
                        {plan.vmNodeStrategy === "specific" ? "Фиксированная нода" : "Авто Least-Loaded"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isAvailableEverywhere ? (
                        <div className="flex items-center gap-1.5 text-foreground font-medium text-[11px]">
                          <span>🌍</span>
                          <span>Все локации дата-центров</span>
                        </div>
                      ) : linkedLocs.length > 0 ? (
                        linkedLocs.map(loc => (
                          <span
                            key={loc.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 border border-border/50 text-[10px] font-semibold text-foreground"
                          >
                            {loc.flag ? (
                              <img src={loc.flag} alt="" className="size-3.5 rounded-sm object-cover" />
                            ) : (
                              <span>🏳️</span>
                            )}
                            <span>{loc.city || loc.name}</span>
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground text-[10px]">
                          Локации не привязаны
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Подвал карточки: Цена и кнопки управления */}
                <div className="px-4 py-3 border-t border-border/40 bg-accent/20 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Стоимость тарифа</div>
                    <div className="font-heading font-extrabold text-base text-foreground flex items-baseline gap-1">
                      <span>{plan.isFree ? "0" : plan.price} ₽</span>
                      <span className="text-[10px] font-normal text-muted-foreground">/ мес</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-muted-foreground px-2 py-1 rounded-md bg-accent/50 mr-1">
                      {plan._count?.servers || 0} серверов
                    </span>

                    <button
                      type="button"
                      onClick={() => openEditModal(plan)}
                      className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-all cursor-pointer border border-border/40"
                      title="Редактировать тариф"
                    >
                      <Edit className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === plan.id}
                      onClick={() => handleDeletePlan(plan.id, plan.name)}
                      className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-red-500/10 hover:text-red-400 transition-all cursor-pointer border border-border/40"
                      title="Удалить тариф"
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

      {/* МОДАЛЬНОЕ ОКНО СОЗДАНИЯ И РЕДАКТИРОВАНИЯ ТАРИФА (PORTALED TO BODY - ВСЕГДА В ЦЕНТРЕ ЭКРАНА БЕЗ ЛИСТАНИЯ) */}
      {mounted && showModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-hidden animate-in fade-in duration-200">
          <div className="w-full max-w-2xl max-h-[88vh] my-auto rounded-3xl border border-border/70 bg-card shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Шапка модалки */}
            <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between bg-card/60 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-foreground/10 flex items-center justify-center text-foreground">
                  <CreditCard className="size-5" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base text-foreground">
                    {editingPlan ? `Редактирование тарифа: ${editingPlan.name}` : "Создание нового тарифа"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Настройка ресурсов, ценообразования и распределения по локациям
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

            {/* Вкладки модалки */}
            <div className="px-4 sm:px-5 pt-2.5 border-b border-border/40 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] shrink-0">
              {[
                { id: "general", label: "Ресурсы и данные", icon: Sliders },
                { id: "pricing", label: "Цены и периоды", icon: CreditCard },
                { id: "locations", label: "Локации и ноды", icon: Globe },
                { id: "eggs", label: "Ядра и Docker", icon: Database },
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

            {/* Форма с независимым скроллом */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 [scrollbar-width:thin]">
              {/* ВКЛАДКА 1: ОСНОВНЫЕ ДАННЫЕ И РЕСУРСЫ */}
              {modalTab === "general" && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Название */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Название тарифа <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="например, Паук или Ryzen NVMe-1"
                        value={formName}
                        onChange={e => {
                          setFormName(e.target.value)
                          if (!editingPlan && !formSlug) {
                            setFormSlug(generateSlugFromName(e.target.value))
                          }
                        }}
                        required
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Slug */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Slug (URL код)</label>
                      <input
                        type="text"
                        placeholder="spider-plan"
                        value={formSlug}
                        onChange={e => setFormSlug(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-mono focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Категория через CustomSelect в дизайне биллинга */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Категория тарифа</label>
                      <CustomSelect
                        size="md"
                        options={categoriesConfig.map(c => ({
                          value: c.key,
                          label: c.name
                        }))}
                        value={formCategory}
                        onChange={setFormCategory}
                      />
                    </div>

                    {/* Сортировка */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Порядок сортировки</label>
                      <input
                        type="number"
                        value={formSortOrder}
                        onChange={e => setFormSortOrder(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground"
                      />
                    </div>
                  </div>

                  {/* Ресурсы */}
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Cpu className="size-4 text-primary" />
                      Выделяемые аппаратные ресурсы
                    </h4>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">RAM (МБ)</label>
                        <input
                          type="number"
                          value={formRam}
                          onChange={e => setFormRam(e.target.value)}
                          min={256}
                          className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground font-semibold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">CPU (%)</label>
                        <input
                          type="number"
                          value={formCpu}
                          onChange={e => setFormCpu(e.target.value)}
                          min={10}
                          className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground font-semibold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">Диск NVMe (МБ)</label>
                        <input
                          type="number"
                          value={formDisk}
                          onChange={e => setFormDisk(e.target.value)}
                          min={1024}
                          className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground font-semibold"
                        />
                      </div>
                    </div>

                    {/* Дополнительные слоты/порты для Pterodactyl */}
                    {formCategory !== "VDS" && (
                      <div className="grid grid-cols-3 gap-3 pt-2">
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground">Базы данных</label>
                          <input
                            type="number"
                            value={formDatabases}
                            onChange={e => setFormDatabases(e.target.value)}
                            min={0}
                            className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground">Бэкапы</label>
                          <input
                            type="number"
                            value={formBackups}
                            onChange={e => setFormBackups(e.target.value)}
                            min={0}
                            className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground">Порты (Allocations)</label>
                          <input
                            type="number"
                            value={formAllocations}
                            onChange={e => setFormAllocations(e.target.value)}
                            min={1}
                            className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Иконки */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Minecraft Mob Icon</label>
                      <input
                        type="text"
                        placeholder="например, creeper, zombie, spider..."
                        value={formMobIcon}
                        onChange={e => setFormMobIcon(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Пользовательская иконка (URL)</label>
                      <input
                        type="text"
                        placeholder="https://... или /icon.png"
                        value={formCustomIcon}
                        onChange={e => setFormCustomIcon(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-mono"
                      />
                    </div>
                  </div>

                  {/* Описание */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">Описание тарифа</label>
                    <textarea
                      rows={2}
                      placeholder="Краткое описание конфигурации и возможностей тарифа..."
                      value={formDescription}
                      onChange={e => setFormDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground resize-none"
                    />
                  </div>

                  {/* Активность */}
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-accent/20 cursor-pointer hover:bg-accent/40">
                    <input
                      type="checkbox"
                      checked={formIsActive}
                      onChange={e => setFormIsActive(e.target.checked)}
                      className="size-4 rounded text-primary focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-semibold text-foreground">Тариф активен</div>
                      <div className="text-[10px] text-muted-foreground">
                        Отображается в биллинге для заказа пользователями
                      </div>
                    </div>
                  </label>
                </div>
              )}

              {/* ВКЛАДКА 2: ЦЕНЫ И ПЕРИОДЫ */}
              {modalTab === "pricing" && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Цена */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Базовая стоимость (₽ / мес)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        value={formPrice}
                        onChange={e => setFormPrice(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-bold text-lg"
                      />
                    </div>

                    {/* Скидка */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">
                        Скидка на тариф (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={formDiscount}
                        onChange={e => setFormDiscount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border/50 text-xs text-foreground font-bold"
                      />
                    </div>
                  </div>

                  {/* Бесплатный тариф */}
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-accent/20 cursor-pointer hover:bg-accent/40">
                    <input
                      type="checkbox"
                      checked={formIsFree}
                      onChange={e => setFormIsFree(e.target.checked)}
                      className="size-4 rounded text-primary focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-semibold text-foreground">
                        Бесплатный тариф (Free Tier)
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Позволяет пользователю создать 1 бесплатный тестовый инстанс
                      </div>
                    </div>
                  </label>

                  {/* Срок аренды */}
                  <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Срок аренды</label>
                      <input
                        type="number"
                        min={1}
                        value={formDurationValue}
                        onChange={e => setFormDurationValue(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground">Единица измерения</label>
                      <CustomSelect
                        size="md"
                        options={[
                          { value: "DAYS", label: "Дней" },
                          { value: "MONTHS", label: "Месяцев" },
                          { value: "HOURS", label: "Часов" }
                        ]}
                        value={formDurationUnit}
                        onChange={setFormDurationUnit}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ВКЛАДКА 3: ЛОКАЦИИ И НОДЫ */}
              {modalTab === "locations" && (
                <div className="space-y-5 animate-in fade-in duration-150">
                  {/* Выбор доступных локаций */}
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Globe className="size-4 text-blue-400" />
                          Локации присутствия тарифа
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          Определяет, в каких дата-центрах клиент сможет заказать этот тариф
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setFormAllLocations(!formAllLocations)}
                        className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          formAllLocations
                            ? "bg-foreground text-background"
                            : "bg-accent border border-border/50 text-muted-foreground"
                        }`}
                      >
                        {formAllLocations ? "Все локации ✓" : "Выборочные"}
                      </button>
                    </div>

                    {!formAllLocations && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                        {availableLocations.map(loc => {
                          const isSelected = formLocationIds.includes(loc.id)
                          let isCategorySupported = true
                          if (loc.categories) {
                            try {
                              const cats = JSON.parse(loc.categories)
                              if (Array.isArray(cats) && cats.length > 0) {
                                isCategorySupported = cats.includes(formCategory)
                              }
                            } catch {}
                          }
                          return (
                            <button
                              key={loc.id}
                              type="button"
                              onClick={() => toggleLocationId(loc.id)}
                              className={`flex items-center justify-between p-3 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary/20"
                                  : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                {loc.flag ? (
                                  <img src={loc.flag} alt="" className="size-4 rounded-sm object-cover" />
                                ) : (
                                  <Globe className="size-4 text-muted-foreground" />
                                )}
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-foreground">{loc.name}</span>
                                    {!isCategorySupported && (
                                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-medium">
                                        Категория отключена в локации
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {loc.city ? `${loc.city} • ` : ""}{loc.datacenter || "Дата-центр"}
                                    {loc.priceModifier ? ` (${loc.priceModifier > 0 ? `+${loc.priceModifier}` : loc.priceModifier} ₽)` : ""}
                                  </div>
                                </div>
                              </div>
                              {isSelected && <Check className="size-4 text-primary shrink-0" />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>

                  {/* Стратегия распределения нод */}
                  <div className="space-y-3 rounded-2xl border border-border/50 bg-accent/20 p-4">
                    <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Zap className="size-4 text-emerald-400" />
                      Стратегия выбора ноды при создании
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFormNodeStrategy("auto")
                          setFormSpecificNodeId("")
                        }}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formNodeStrategy === "auto"
                            ? "border-emerald-500/50 bg-emerald-500/10 text-foreground ring-1 ring-emerald-500/30"
                            : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div className="font-semibold text-xs text-emerald-400 mb-0.5 flex items-center gap-1.5">
                          <Zap className="size-3.5" />
                          Автоматически (Least Loaded)
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Биллинг автоматически находит и выставляет ноду с минимальной нагрузкой в выбранной пользователем локации.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormNodeStrategy("specific")}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          formNodeStrategy === "specific"
                            ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                            : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <div className="font-semibold text-xs text-primary mb-0.5 flex items-center gap-1.5">
                          <Sliders className="size-3.5" />
                          Конкретная нода
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Принудительное назначение инстансов на конкретную физическую ноду.
                        </p>
                      </button>
                    </div>

                    {formNodeStrategy === "specific" && (
                      <div className="pt-2 space-y-1.5">
                        <label className="text-xs font-semibold text-foreground block">
                          Выберите ноду по умолчанию
                        </label>
                        <CustomSelect
                          size="md"
                          options={[
                            { value: "", label: "Не выбрана (авто-определение)" },
                            ...availableNodes.map(node => ({
                              value: node.id,
                              label: `${node.name} (${node.locationName || node.countryCode || "Default"})`
                            }))
                          ]}
                          value={formSpecificNodeId}
                          onChange={setFormSpecificNodeId}
                        />
                      </div>
                    )}
                  </div>

                  {/* Для VDS тарифов: Пресет VMManager */}
                  {formCategory === "VDS" && (
                    <div className="space-y-3 rounded-2xl border border-blue-500/30 bg-blue-500/5 p-4">
                      <h4 className="text-xs font-semibold text-blue-400 flex items-center gap-1.5">
                        <Cloud className="size-4" />
                        Параметры VMManager 6 (VDS)
                      </h4>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">Пресет конфигурации VM</label>
                        <CustomSelect
                          size="md"
                          options={[
                            { value: "", label: "Без пресета (кастомные параметры)" },
                            ...vmPresets.map((p: any) => ({
                              value: String(p.id),
                              label: `${p.name} (${p.cpu_number} vCPU, ${Math.round((p.ram_mib || 0) / 1024)} GB RAM)`
                            }))
                          ]}
                          value={formVmPresetId}
                          onChange={setFormVmPresetId}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">Модель процессора (маркетинг)</label>
                        <input
                          type="text"
                          placeholder="AMD Ryzen 9 7950X / Intel Xeon"
                          value={formVdsCpuModel}
                          onChange={e => setFormVdsCpuModel(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-background/60 border border-border/50 text-xs text-foreground"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ВКЛАДКА 4: ЯДРА И DOCKER (PTERODACTYL EGGS) */}
              {modalTab === "eggs" && (
                <div className="space-y-4 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-foreground">Поддерживаемые ядра и образы</h4>
                      <p className="text-[11px] text-muted-foreground">
                        Отметьте ядра (eggs), которые будут доступны клиентам при создании сервера на этом тарифе
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (formAllowedEggIds.length === availableEggs.length) {
                          setFormAllowedEggIds([])
                        } else {
                          setFormAllowedEggIds(availableEggs.map(e => e.id))
                        }
                      }}
                      className="text-xs text-primary hover:underline cursor-pointer"
                    >
                      {formAllowedEggIds.length === availableEggs.length ? "Снять все" : "Выбрать все"}
                    </button>
                  </div>

                  {availableEggs.length === 0 ? (
                    <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl">
                      Ядра не загружены. Выполните синхронизацию во вкладке Pterodactyl.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                      {availableEggs.map(egg => {
                        const isChecked = formAllowedEggIds.includes(egg.id)
                        return (
                          <button
                            key={egg.id}
                            type="button"
                            onClick={() => toggleEggId(egg.id)}
                            className={`flex items-center justify-between p-2.5 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                              isChecked
                                ? "border-primary bg-primary/10 text-foreground font-semibold"
                                : "border-border/50 bg-background/40 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <div>
                              <div className="font-semibold text-foreground">{egg.name}</div>
                              <div className="text-[10px] text-muted-foreground">
                                {egg.nestName || "Игровое ядро"}
                              </div>
                            </div>
                            {isChecked && <Check className="size-4 text-primary" />}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Кнопки футера */}
              <div className="pt-4 border-t border-border/40 flex items-center justify-end gap-2.5 shrink-0">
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
                  <span>{saving ? "Сохранение..." : "Сохранить тариф"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* МОДАЛКА УПРАВЛЕНИЯ КАТЕГОРИЯМИ ТАРИФОВ (PORTALED TO BODY - С ДОБАВЛЕНИЕМ И УДАЛЕНИЕМ КАТЕГОРИЙ) */}
      {mounted && showCategoryModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-hidden animate-in fade-in duration-200">
          <div className="w-full max-w-lg max-h-[85vh] my-auto rounded-3xl border border-border/70 bg-card shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Шапка модалки категорий */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 shrink-0">
              <div className="flex items-center gap-2">
                <Settings className="size-5 text-foreground" />
                <h2 className="font-heading font-bold text-sm text-foreground">Управление категориями тарифов</h2>
              </div>
              <button 
                type="button"
                onClick={() => setShowCategoryModal(false)} 
                className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 [scrollbar-width:thin]">
              <p className="text-xs text-muted-foreground">
                Создавайте свои категории, настраивайте названия, порядок сортировки или скрывайте ненужные в клиентской панели.
              </p>

              {/* Блок добавления новой категории */}
              <div className="p-3.5 rounded-2xl border border-dashed border-border/80 bg-accent/20 space-y-3">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Plus className="size-3.5 text-emerald-400" />
                  Добавить новую категорию
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Название (например: Боты / VPN)</label>
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => {
                        setNewCatName(e.target.value)
                        if (!newCatKey) {
                          const generated = e.target.value
                            .trim()
                            .toUpperCase()
                            .replace(/[^A-Z0-9]/g, '_')
                          setNewCatKey(generated)
                        }
                      }}
                      placeholder="Название категории"
                      className="w-full px-2.5 py-1.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-1">Ключ ID (латиницей, например: VPN)</label>
                    <input
                      type="text"
                      value={newCatKey}
                      onChange={(e) => setNewCatKey(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''))}
                      placeholder="KEY_ID"
                      className="w-full px-2.5 py-1.5 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-primary uppercase"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const key = newCatKey.trim()
                    const name = newCatName.trim()
                    if (!name) {
                      notify.error('Введите название категории')
                      return
                    }
                    if (!key) {
                      notify.error('Введите ключ категории')
                      return
                    }
                    if (editingCategoryList.some(c => c.key === key)) {
                      notify.error(`Категория с ключом "${key}" уже существует`)
                      return
                    }
                    const newCat: PlanCategoryConfig = {
                      key,
                      name,
                      visible: true,
                      order: editingCategoryList.length + 1
                    }
                    setEditingCategoryList([...editingCategoryList, newCat])
                    setNewCatName('')
                    setNewCatKey('')
                    notify.success(`Категория "${name}" добавлена`)
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-foreground/10 hover:bg-foreground/20 text-foreground text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Добавить категорию</span>
                </button>
              </div>

              {/* Список категорий с возможностью редактирования, перемещения и удаления */}
              <div className="space-y-2">
                {editingCategoryList.map((cat, idx) => (
                  <div 
                    key={cat.key} 
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all ${
                      cat.visible ? 'border-border/60 bg-accent/20' : 'border-border/30 bg-accent/5 opacity-60'
                    }`}
                  >
                    {/* Переключатель видимости */}
                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...editingCategoryList]
                        updated[idx].visible = !updated[idx].visible
                        setEditingCategoryList(updated)
                      }}
                      title={cat.visible ? 'Скрыть категорию' : 'Показать категорию'}
                      className={`size-8 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        cat.visible ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-accent text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {cat.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>

                    {/* Поле редактирования названия */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground font-semibold">
                          {cat.key}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {cat.visible ? 'Отображается' : 'Скрыта'}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) => {
                          const updated = [...editingCategoryList]
                          updated[idx].name = e.target.value
                          setEditingCategoryList(updated)
                        }}
                        placeholder="Название категории"
                        className="w-full px-2.5 py-1 rounded-xl bg-background border border-border/50 text-xs text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Кнопки порядка и удаления */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          if (idx === 0) return
                          const updated = [...editingCategoryList]
                          const temp = updated[idx]
                          updated[idx] = updated[idx - 1]
                          updated[idx - 1] = temp
                          updated.forEach((c, i) => c.order = i + 1)
                          setEditingCategoryList(updated)
                        }}
                        title="Поднять выше"
                        className="size-7 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={idx === editingCategoryList.length - 1}
                        onClick={() => {
                          if (idx === editingCategoryList.length - 1) return
                          const updated = [...editingCategoryList]
                          const temp = updated[idx]
                          updated[idx] = updated[idx + 1]
                          updated[idx + 1] = temp
                          updated.forEach((c, i) => c.order = i + 1)
                          setEditingCategoryList(updated)
                        }}
                        title="Опустить ниже"
                        className="size-7 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!confirm(`Вы действительно хотите удалить категорию "${cat.name}"?`)) return
                          const updated = editingCategoryList.filter((_, i) => i !== idx)
                          updated.forEach((c, i) => c.order = i + 1)
                          setEditingCategoryList(updated)
                          notify.success(`Категория "${cat.name}" удалена из списка`)
                        }}
                        title="Удалить категорию"
                        className="size-7 rounded-lg hover:bg-red-500/20 flex items-center justify-center text-muted-foreground hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Футер модалки категорий */}
            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border/50 bg-card shrink-0">
              <button 
                type="button" 
                onClick={() => setShowCategoryModal(false)} 
                className="px-4 py-2 text-xs rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
              >
                Отмена
              </button>
              <button 
                type="button" 
                onClick={() => saveCategoriesConfig(editingCategoryList)} 
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-foreground text-background hover:scale-[1.02] transition-transform cursor-pointer shadow-sm"
              >
                <Save className="size-3.5" />
                <span>Сохранить категории</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
