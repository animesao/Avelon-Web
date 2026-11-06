"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { notify } from "@/lib/notify"
import { 
  X, Plus, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, Save,
  Layers, Check, Sparkles, RefreshCw
} from "lucide-react"

export interface PlanCategoryConfig {
  key: string
  name: string
  visible: boolean
  order: number
  icon?: string
}

interface AdminCategoryModalProps {
  isOpen: boolean
  onClose: () => void
  onCategoriesChange?: (categories: PlanCategoryConfig[]) => void
}

export function transliterateRussianToKey(text: string): string {
  const ru: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
  }
  const latin = text
    .toLowerCase()
    .split('')
    .map(char => (ru[char] !== undefined ? ru[char] : char))
    .join('')
  return latin
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function AdminCategoryModal({
  isOpen,
  onClose,
  onCategoriesChange,
}: AdminCategoryModalProps) {
  const [mounted, setMounted] = useState(false)
  const [categories, setCategories] = useState<PlanCategoryConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [adding, setAdding] = useState(false)

  // Form for new category
  const [newCatName, setNewCatName] = useState("")
  const [newCatKey, setNewCatKey] = useState("")
  const [userEditedKey, setUserEditedKey] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden"
      loadCategories()
      setNewCatName("")
      setNewCatKey("")
      setUserEditedKey(false)
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  const loadCategories = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/categories")
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.categories)) {
          setCategories(data.categories)
        }
      }
    } catch {
      notify.error("Ошибка при загрузке категорий")
    } finally {
      setLoading(false)
    }
  }

  // Handle typing category name
  const handleNameChange = (val: string) => {
    setNewCatName(val)
    if (!userEditedKey) {
      setNewCatKey(transliterateRussianToKey(val))
    }
  }

  // Handle typing category key
  const handleKeyChange = (val: string) => {
    setUserEditedKey(true)
    // Transliterate on the fly so Russian letters don't get lost
    const transliterated = transliterateRussianToKey(val)
    setNewCatKey(transliterated)
  }

  // Add category directly with immediate save to database
  const handleAddCategory = async () => {
    const name = newCatName.trim()
    if (!name) {
      notify.error("Введите название категории")
      return
    }

    let key = newCatKey.trim()
    if (!key) {
      key = transliterateRussianToKey(name) || `CAT_${Date.now()}`
    }

    if (categories.some(c => c.key === key)) {
      notify.error(`Категория с кодом "${key}" уже существует`)
      return
    }

    setAdding(true)
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, key }),
      })

      if (res.ok) {
        const data = await res.json()
        if (data.categories) {
          setCategories(data.categories)
          onCategoriesChange?.(data.categories)
        }
        notify.success(`Категория "${name}" успешно добавлена в базу данных`)
        setNewCatName("")
        setNewCatKey("")
        setUserEditedKey(false)
      } else {
        const err = await res.json()
        notify.error(err.error || "Не удалось сохранить категорию")
      }
    } catch {
      notify.error("Ошибка сети при сохранении категории")
    } finally {
      setAdding(false)
    }
  }

  // Save the full list (used when toggling, reordering, or editing names)
  const saveAllCategories = async (updatedList: PlanCategoryConfig[], silent = false) => {
    setSaving(true)
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: updatedList }),
      })

      if (res.ok) {
        setCategories(updatedList)
        onCategoriesChange?.(updatedList)
        if (!silent) {
          notify.success("Категории успешно сохранены")
          onClose()
        }
      } else {
        notify.error("Ошибка при сохранении категорий")
      }
    } catch {
      notify.error("Ошибка сети при сохранении категорий")
    } finally {
      setSaving(false)
    }
  }

  // Toggle category visibility
  const toggleVisibility = (idx: number) => {
    const updated = [...categories]
    updated[idx].visible = !updated[idx].visible
    saveAllCategories(updated, true)
    notify.success(
      updated[idx].visible
        ? `Категория "${updated[idx].name}" теперь видна клиентам`
        : `Категория "${updated[idx].name}" скрыта от клиентов`
    )
  }

  // Move category up
  const moveUp = (idx: number) => {
    if (idx === 0) return
    const updated = [...categories]
    const temp = updated[idx]
    updated[idx] = updated[idx - 1]
    updated[idx - 1] = temp
    updated.forEach((c, i) => (c.order = i + 1))
    saveAllCategories(updated, true)
  }

  // Move category down
  const moveDown = (idx: number) => {
    if (idx === categories.length - 1) return
    const updated = [...categories]
    const temp = updated[idx]
    updated[idx] = updated[idx + 1]
    updated[idx + 1] = temp
    updated.forEach((c, i) => (c.order = i + 1))
    saveAllCategories(updated, true)
  }

  // Delete all categories
  const deleteAllCategories = async () => {
    if (!confirm("Вы действительно хотите удалить ВСЕ категории? Список категорий в базе данных станет полностью пустым.")) return

    try {
      const res = await fetch("/api/admin/categories?all=true", {
        method: "DELETE",
      })

      if (res.ok) {
        setCategories([])
        onCategoriesChange?.([])
        notify.success("Все категории успешно удалены из базы данных")
      } else {
        notify.error("Не удалось очистить категории")
      }
    } catch {
      notify.error("Ошибка при удалении всех категорий")
    }
  }

  // Delete category
  const deleteCategory = async (key: string, name: string) => {
    if (!confirm(`Вы действительно хотите удалить категорию "${name}"?`)) return

    try {
      const res = await fetch(`/api/admin/categories?key=${encodeURIComponent(key)}`, {
        method: "DELETE",
      })

      if (res.ok) {
        const data = await res.json()
        const updated = data.categories || categories.filter(c => c.key !== key)
        setCategories(updated)
        onCategoriesChange?.(updated)
        notify.success(`Категория "${name}" удалена из базы данных`)
      } else {
        notify.error("Не удалось удалить категорию")
      }
    } catch {
      notify.error("Ошибка при удалении категории")
    }
  }

  if (!mounted || !isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl rounded-3xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Заголовок модалки */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-2xl bg-foreground/5 border border-border/60 flex items-center justify-center text-foreground">
              <Layers className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">Управление категориями</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold">
                  База данных
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Создание, редактирование, видимость и сортировка категорий для тарифов и локаций
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Контент со скроллом */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 [scrollbar-width:thin]">
          {/* Блок добавления новой категории */}
          <div className="p-4 rounded-2xl border border-dashed border-border/80 bg-accent/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Plus className="size-3.5 text-emerald-400" />
                Создать новую категорию
              </span>
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Sparkles className="size-3 text-amber-400" />
                Авто-транслитерация в ключ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-medium text-muted-foreground mb-1">
                  Название категории <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={e => handleNameChange(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCategory()
                    }
                  }}
                  placeholder="например: Боты, VPN, Веб-серверы..."
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border/70 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/40 transition-colors"
                />
              </div>

              <div>
                <label className="block text-[10px] font-medium text-muted-foreground mb-1">
                  Ключ ID (латиницей, генерируется автоматически)
                </label>
                <input
                  type="text"
                  value={newCatKey}
                  onChange={e => handleKeyChange(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCategory()
                    }
                  }}
                  placeholder="BOTS / VPN"
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border/70 text-xs font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/40 transition-colors uppercase"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={adding || !newCatName.trim()}
              onClick={handleAddCategory}
              className="w-full py-2.5 px-4 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.99]"
            >
              {adding ? (
                <>
                  <RefreshCw className="size-3.5 animate-spin" />
                  <span>Сохранение в базу данных...</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>Добавить категорию в базу данных</span>
                </>
              )}
            </button>
          </div>

          {/* Список существующих категорий */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
              <span>Существующие категории ({categories.length})</span>
              <div className="flex items-center gap-2">
                {categories.length > 0 && (
                  <button
                    type="button"
                    onClick={deleteAllCategories}
                    className="text-red-400/80 hover:text-red-400 transition-colors cursor-pointer text-[10px] flex items-center gap-1 font-medium px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20"
                  >
                    <Trash2 className="size-3" />
                    <span>Удалить все</span>
                  </button>
                )}
                <span>• Автосохранение</span>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                <RefreshCw className="size-5 animate-spin mx-auto mb-2 text-primary" />
                Загрузка категорий...
              </div>
            ) : categories.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground border border-dashed border-border/50 rounded-2xl space-y-2">
                <Layers className="size-8 mx-auto text-muted-foreground/40" />
                <p className="font-medium text-foreground">В базе данных нет категорий</p>
                <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                  Все категории удалены. Создайте новую категорию в блоке выше, чтобы распределять тарифы и локации.
                </p>
              </div>
            ) : (
              categories.map((cat, idx) => (
                <div
                  key={cat.key}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border transition-all ${
                    cat.visible
                      ? "border-border/60 bg-card/60"
                      : "border-border/30 bg-accent/5 opacity-60"
                  }`}
                >
                  {/* Переключатель видимости */}
                  <button
                    type="button"
                    onClick={() => toggleVisibility(idx)}
                    title={cat.visible ? "Скрыть категорию в клиенте" : "Показать категорию в клиенте"}
                    className={`size-8 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      cat.visible
                        ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                        : "bg-accent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>

                  {/* Название и ключ */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-accent/80 text-foreground font-semibold border border-border/40">
                        {cat.key}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {cat.visible ? "Отображается" : "Скрыта"}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={cat.name}
                      onChange={e => {
                        const updated = [...categories]
                        updated[idx].name = e.target.value
                        setCategories(updated)
                      }}
                      onBlur={() => saveAllCategories(categories, true)}
                      placeholder="Название категории"
                      className="w-full px-2.5 py-1 rounded-xl bg-background/80 border border-border/50 text-xs text-foreground focus:outline-none focus:border-foreground/30 transition-colors"
                    />
                  </div>

                  {/* Кнопки порядка и удаления */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveUp(idx)}
                      title="Поднять выше"
                      className="size-7 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer transition-colors"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === categories.length - 1}
                      onClick={() => moveDown(idx)}
                      title="Опустить ниже"
                      className="size-7 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer transition-colors"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteCategory(cat.key, cat.name)}
                      title="Удалить категорию"
                      className="size-7 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-400 cursor-pointer transition-colors"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Футер модалки */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border/50 bg-card shrink-0">
          <span className="text-[11px] text-muted-foreground">
            Всего категорий: {categories.length}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              Закрыть
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveAllCategories(categories)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-foreground text-background hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-sm disabled:opacity-50"
            >
              {saving ? <RefreshCw className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              <span>{saving ? "Сохранение..." : "Сохранить изменения"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
