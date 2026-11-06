"use client"

import { useState, useRef, useEffect } from "react"
import { ChevronDown, Check, Search, X } from "lucide-react"

export interface CustomSelectOption {
  value: string
  label: string
  sublabel?: string
  icon?: React.ReactNode
  disabled?: boolean
  group?: string
}

interface CustomSelectProps {
  options: CustomSelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  searchable?: boolean
  clearable?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'ghost' | 'outline'
}

export function CustomSelect({ 
  options, 
  value, 
  onChange, 
  placeholder = "Выберите...", 
  className = "", 
  disabled = false,
  searchable = false,
  clearable = false,
  size = 'md',
  variant = 'default'
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const ref = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
        setSearchQuery("")
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false)
        setSearchQuery("")
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && searchable && searchRef.current) {
      searchRef.current.focus()
    }
  }, [isOpen, searchable])

  const selectedOption = options.find(o => o.value === value)
  
  const filteredOptions = searchQuery 
    ? options.filter(option => 
        option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        option.sublabel?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : options

  // Группировка опций
  const groupedOptions = filteredOptions.reduce((acc, option) => {
    const group = option.group || 'default'
    if (!acc[group]) acc[group] = []
    acc[group].push(option)
    return acc
  }, {} as Record<string, CustomSelectOption[]>)

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs rounded-xl',
    md: 'px-3.5 py-2 text-xs rounded-xl',
    lg: 'px-4 py-2.5 text-sm rounded-xl'
  }

  const variantClasses = {
    default: 'bg-accent/40 border-border/50 hover:bg-accent/60 hover:border-foreground/30',
    ghost: 'bg-transparent border-transparent hover:bg-accent/50',
    outline: 'bg-background/60 border-border/60 hover:border-foreground/30'
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange('')
    setIsOpen(false)
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`w-full flex items-center justify-between gap-2 border text-left transition-all ${
          sizeClasses[size]
        } ${
          disabled 
            ? "bg-muted border-border/40 text-muted-foreground cursor-not-allowed opacity-50" 
            : `${variantClasses[variant]} text-foreground cursor-pointer`
        } ${isOpen ? "border-primary/60 ring-1 ring-primary/30" : ""}`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {selectedOption?.icon && (
            <div className="flex-shrink-0 text-muted-foreground flex items-center">
              {selectedOption.icon}
            </div>
          )}
          <div className="flex flex-col min-w-0 flex-1">
            <span className={`truncate font-medium ${selectedOption ? "text-foreground" : "text-muted-foreground/70"}`}>
              {selectedOption?.label || placeholder}
            </span>
            {selectedOption?.sublabel && (
              <span className="text-[10px] text-muted-foreground truncate">
                {selectedOption.sublabel}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-1 flex-shrink-0 ml-1">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              onClick={handleClear}
              className="p-0.5 rounded-md hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="size-3" />
            </span>
          )}
          <ChevronDown className={`size-3.5 text-muted-foreground transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-[110] left-0 mt-1.5 min-w-full w-max max-w-sm rounded-2xl border border-border/80 bg-background/98 backdrop-blur-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-1 animate-in fade-in-0 zoom-in-95 duration-150">
          {searchable && (
            <div className="p-2 border-b border-border/50">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Поиск..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-accent/60 border border-border/60 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/50"
                />
              </div>
            </div>
          )}
          
          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5 [scrollbar-width:thin]">
            {Object.keys(groupedOptions).length === 0 ? (
              <div className="px-3 py-4 text-xs text-muted-foreground text-center">
                {searchQuery ? 'Ничего не найдено' : 'Нет вариантов'}
              </div>
            ) : (
              Object.entries(groupedOptions).map(([groupName, groupOptions]) => (
                <div key={groupName} className="space-y-0.5">
                  {groupName !== 'default' && (
                    <div className="px-2.5 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/40 mb-1">
                      {groupName}
                    </div>
                  )}
                  {groupOptions.map((option) => {
                    const isSelected = value === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          if (!option.disabled) {
                            onChange(option.value)
                            setIsOpen(false)
                            setSearchQuery("")
                          }
                        }}
                        disabled={option.disabled}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs text-left transition-all ${
                          option.disabled 
                            ? "opacity-50 cursor-not-allowed" 
                            : isSelected
                            ? "bg-primary/10 text-primary font-semibold border border-primary/20"
                            : "text-foreground hover:bg-accent/70 hover:text-foreground cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {option.icon && (
                            <div className="flex-shrink-0 text-muted-foreground flex items-center">
                              {option.icon}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0 flex-1">
                            <span className="truncate">
                              {option.label}
                            </span>
                            {option.sublabel && (
                              <span className="text-[10px] text-muted-foreground truncate">
                                {option.sublabel}
                              </span>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="size-3.5 text-primary flex-shrink-0 ml-1.5" />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
