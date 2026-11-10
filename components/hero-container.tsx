"use client";

import { useEffect, useState } from "react";
import { 
  UsersRound, 
  Server, 
  Gauge, 
  MessageCircle, 
  ShieldCheck, 
  Zap, 
  ArrowRight, 
  Activity, 
  HardDrive, 
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  Radio,
  Gamepad2,
  Cpu,
  Globe,
  Sparkles
} from "lucide-react";

interface Stats {
  clients: number;
  servers: number;
  uptime: string;
}

interface HeroContainerProps {
  onPricingClick?: () => void;
  onFeaturesClick?: () => void;
}

export function HeroContainer({ onPricingClick, onFeaturesClick }: HeroContainerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<"game" | "vds" | "ping">("game");
  const [copiedIp, setCopiedIp] = useState(false);
  const [copiedSsh, setCopiedSsh] = useState(false);
  const [tpsTriggered, setTpsTriggered] = useState(false);

  const [stats, setStats] = useState<Stats>({
    clients: 120,
    servers: 240,
    uptime: "99.98%"
  });

  useEffect(() => {
    setIsVisible(true);
    const fetchStats = async () => {
      try {
        const [statsRes, statusRes] = await Promise.all([
          fetch("/api/stats").catch(() => null),
          fetch("/api/status").catch(() => null),
        ]);

        let liveUptime = "99.98%";
        if (statusRes && statusRes.ok) {
          const statuses = await statusRes.json();
          if (Array.isArray(statuses) && statuses.length > 0) {
            const valid = statuses.map((s: any) => Number(s.uptime) || 100);
            const avg = valid.reduce((a: number, b: number) => a + b, 0) / valid.length;
            liveUptime = `${Math.max(99.9, avg).toFixed(2)}%`;
          }
        }

        if (statsRes && statsRes.ok) {
          const data = await statsRes.json();
          setStats({
            clients: data.clients || 120,
            servers: data.servers || 240,
            uptime: liveUptime || data.uptime || "99.98%",
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      }
    };
    fetchStats();
  }, []);

  const handleCopyIp = () => {
    navigator.clipboard.writeText("mc.ayero.site");
    setCopiedIp(true);
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const handleCopySsh = () => {
    navigator.clipboard.writeText("ssh root@150.241.69.249");
    setCopiedSsh(true);
    setTimeout(() => setCopiedSsh(false), 2000);
  };

  const statsData = [
    { number: `${stats.clients}+`, label: "активных клиентов", Icon: UsersRound },
    { number: `${stats.servers}+`, label: "серверов онлайн", Icon: Server },
    { number: stats.uptime, label: "uptime сети", Icon: Gauge },
    { number: "< 15 мин", label: "ответ поддержки", Icon: MessageCircle },
  ];

  return (
    <div className="relative w-full max-w-[1320px] mx-auto">
      {/* Основной контейнер Hero (глубокий обсидиановый стиль) */}
      <div className="relative rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 sm:p-8 md:p-12 shadow-2xl shadow-black overflow-hidden">
        
        {/* Фоновые акценты и микросетка */}
        <div className="absolute -top-32 -left-32 size-96 bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 size-96 bg-emerald-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-60" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Левая колонка: Текст и призывы к действию */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            
            {/* Статус-бейдж */}
            <div className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-zinc-300 mb-6 transition-all duration-700 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
            }`}>
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-mono text-zinc-300">Кластер онлайн • РФ (Tier III) & Германия (Hetzner)</span>
            </div>

            {/* Главный заголовок */}
            <h1 className={`font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12] mb-5 transition-all duration-700 delay-100 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              Игровой и VDS хостинг <br />
              <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                нового поколения
              </span>
            </h1>

            {/* Описание */}
            <p className={`text-sm sm:text-base md:text-lg text-zinc-400 leading-relaxed max-w-xl mb-6 transition-all duration-700 delay-200 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              Честные ресурсы без оверселлинга. Стабильные 20 TPS на ресурсоёмких проектах, аппаратная защита от Game DDoS до 3.2 Тбит/с и мгновенная автоматическая выдача за 45 секунд.
            </p>

            {/* Технические теги */}
            <div className={`flex flex-wrap items-center gap-2 sm:gap-2.5 mb-8 transition-all duration-700 delay-300 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
                <ShieldCheck className="size-3.5 text-emerald-400" />
                <span>L3–L7 Game Guard</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
                <HardDrive className="size-3.5 text-zinc-400" />
                <span>PCIe 4.0 NVMe</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
                <Activity className="size-3.5 text-zinc-400" />
                <span>DDR5 ECC Память</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
                <Zap className="size-3.5 text-amber-400" />
                <span>Выдача за 45 сек</span>
              </div>
            </div>

            {/* Кнопки действий */}
            <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto transition-all duration-700 delay-400 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}>
              <button
                onClick={onPricingClick}
                className="group relative inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-black shadow-lg shadow-white/5 hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
              >
                <span>Выбрать тариф</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={onFeaturesClick}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:text-white hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
              >
                <span>Характеристики нод</span>
              </button>
            </div>
          </div>

          {/* Правая колонка: Интерактивная карточка-демонстратор серверов */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className={`relative w-full max-w-[500px] rounded-2xl border border-white/[0.08] bg-[#030407] shadow-2xl shadow-black overflow-hidden font-mono text-xs transition-all duration-700 ${
              isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}>
              {/* Шапка окна */}
              <div className="flex items-center justify-between px-4 py-3 bg-[#080a10] border-b border-white/[0.06] select-none">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-white/25 inline-block" />
                  <span className="size-2.5 rounded-full bg-white/10 inline-block" />
                  <span className="size-2.5 rounded-full bg-white/10 inline-block" />
                  <span className="text-[11px] text-zinc-400 ml-2">
                    {activeTab === "game" ? "minecraft-srv-01" : activeTab === "vds" ? "vds-cloud-instance" : "network-router-msk"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-bold text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {activeTab === "game" ? "ONLINE • 20.0 TPS" : activeTab === "vds" ? "RUNNING • KVM" : "ACTIVE • TIER III"}
                </div>
              </div>

              {/* Табы переключения: Игровой сервер / VDS / Сеть */}
              <div className="flex items-center border-b border-white/[0.06] bg-[#05070c] px-3 pt-2 gap-1 select-none overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setActiveTab("game")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-[11px] font-medium transition-all cursor-pointer ${
                    activeTab === "game" 
                      ? "bg-[#030407] text-white border-t border-x border-white/[0.08] font-semibold" 
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Gamepad2 className="size-3 text-emerald-400" />
                  <span>Игровой сервер</span>
                </button>
                <button
                  onClick={() => setActiveTab("vds")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-[11px] font-medium transition-all cursor-pointer ${
                    activeTab === "vds" 
                      ? "bg-[#030407] text-white border-t border-x border-white/[0.08] font-semibold" 
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Cpu className="size-3 text-blue-400" />
                  <span>Cloud VDS</span>
                </button>
                <button
                  onClick={() => setActiveTab("ping")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-[11px] font-medium transition-all cursor-pointer ${
                    activeTab === "ping" 
                      ? "bg-[#030407] text-white border-t border-x border-white/[0.08] font-semibold" 
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Radio className="size-3 text-amber-400" />
                  <span>Сеть & Пинг</span>
                </button>
              </div>

              {/* Контент таба */}
              <div className="p-4 min-h-[250px] flex flex-col justify-between">
                
                {/* 1. Игровой сервер */}
                {activeTab === "game" && (
                  <div className="space-y-3.5">
                    {/* Строка адреса и копирования */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="size-2 rounded-full bg-emerald-400" />
                        <span className="text-[11px] text-zinc-300 font-semibold truncate">mc.ayero.site:25565</span>
                      </div>
                      <button
                        onClick={handleCopyIp}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.08] text-[10px] font-medium transition-all cursor-pointer shrink-0"
                      >
                        {copiedIp ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                        <span>{copiedIp ? "Скопировано!" : "Копировать"}</span>
                      </button>
                    </div>

                    {/* Сетка характеристик ноды */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Выделенные ядра</span>
                        <p className="text-zinc-200 font-bold flex items-center justify-between">
                          <span>Нагрузка</span>
                          <span className="text-emerald-400">14.2%</span>
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Память DDR5 ECC</span>
                        <p className="text-zinc-200 font-bold flex items-center justify-between">
                          <span>RAM</span>
                          <span className="text-zinc-300">3.2 / 8.0 GB</span>
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">NVMe Gen4 IOPS</span>
                        <p className="text-zinc-200 font-bold flex items-center justify-between">
                          <span>Скорость</span>
                          <span className="text-zinc-300">68k IOPS</span>
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Anti-DDoS Защита</span>
                        <p className="text-emerald-400 font-bold flex items-center justify-between">
                          <span>Game Guard</span>
                          <span>3.2 Тбит/с</span>
                        </p>
                      </div>
                    </div>

                    {/* Мини-консоль */}
                    <div className="p-2.5 rounded-xl bg-black/40 border border-white/[0.04] space-y-1 text-[10px] leading-relaxed">
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <span className="text-emerald-400 font-bold">[OK]</span>
                        <span>Purpur 1.21.1 запущен • 0 dropped ticks</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <span className="text-blue-400 font-bold">[NET]</span>
                        <span>Game Anti-DDoS активен (0ms добавленной задержки)</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Cloud VDS */}
                {activeTab === "vds" && (
                  <div className="space-y-3.5">
                    {/* Строка SSH подключения */}
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                      <div className="flex items-center gap-2 min-w-0">
                        <Terminal className="size-3.5 text-blue-400 shrink-0" />
                        <span className="text-[11px] text-zinc-300 font-mono font-semibold truncate">ssh root@150.241.69.249</span>
                      </div>
                      <button
                        onClick={handleCopySsh}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 hover:text-white border border-white/[0.08] text-[10px] font-medium transition-all cursor-pointer shrink-0"
                      >
                        {copiedSsh ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                        <span>{copiedSsh ? "Скопировано!" : "Копировать"}</span>
                      </button>
                    </div>

                    {/* Параметры VDS */}
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Виртуализация</span>
                        <p className="text-zinc-200 font-bold">KVM Hardware</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Аплинк сети</span>
                        <p className="text-zinc-200 font-bold font-mono">10 Gbps Безлимит</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Накопитель</span>
                        <p className="text-zinc-200 font-bold">NVMe Gen4 x4</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1">
                        <span className="text-zinc-500 block text-[10px] uppercase tracking-wider">Доступ</span>
                        <p className="text-emerald-400 font-bold">Полный Root / SSH</p>
                      </div>
                    </div>

                    {/* Доступные ОС */}
                    <div className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400">Поддерживаемые ОС:</span>
                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-300">
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.06]">Ubuntu</span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.06]">Debian</span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.06]">AlmaLinux</span>
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.06]">Windows</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Сеть и Пинг */}
                {activeTab === "ping" && (
                  <div className="space-y-1.5 text-[11px]">
                    <div className="text-zinc-500 pb-1 flex items-center justify-between">
                      <span>Задержка до узлов дата-центров:</span>
                      <span className="text-emerald-400 text-[10px]">Zero Loss</span>
                    </div>
                    {[
                      { city: "Москва (DataPro Tier III)", ping: "2–4 ms", status: "Отлично" },
                      { city: "Санкт-Петербург", ping: "8–11 ms", status: "Отлично" },
                      { city: "Казань / Самара", ping: "14–17 ms", status: "Отлично" },
                      { city: "Минск (Беларусь)", ping: "16–19 ms", status: "Отлично" },
                      { city: "Франкфурт (Hetzner FSN)", ping: "28–32 ms", status: "Быстро" },
                      { city: "Алматы (Казахстан)", ping: "42–48 ms", status: "Быстро" },
                    ].map((loc, i) => (
                      <div key={i} className="flex items-center justify-between py-1 px-2.5 rounded-lg bg-white/[0.02] border border-white/[0.05]">
                        <span className="text-zinc-300">{loc.city}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400 font-bold font-mono">{loc.ping}</span>
                          <span className="text-[10px] text-zinc-400 bg-white/[0.04] px-1.5 py-0.5 rounded">
                            {loc.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Нижняя строчка статуса */}
              <div className="px-4 py-2.5 bg-[#020305] border-t border-white/[0.06] flex items-center justify-between text-[10px] text-zinc-500 select-none">
                <span>
                  {activeTab === "game" ? "Панель: Pterodactyl v1.11" : activeTab === "vds" ? "Виртуализация: KVM QEMU" : "Защита: L3–L7 Scrubbing"}
                </span>
                <span className="text-zinc-400 flex items-center gap-1 font-mono">
                  <CheckCircle2 className="size-3 text-emerald-400" />
                  <span>SLA 99.98%</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Разделитель перед счетчиками */}
        <div className="my-8 sm:my-10 h-px w-full bg-white/[0.06]" />

        {/* Нижняя плашка со счетчиками (Stats Grid) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {statsData.map((stat, i) => (
            <div
              key={i}
              className={`rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 sm:p-5 flex flex-col items-center text-center backdrop-blur-md hover:border-white/[0.12] hover:bg-white/[0.04] transition-all duration-300 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${400 + i * 100}ms` }}
            >
              <div className="size-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-2.5 shadow-sm text-zinc-400">
                <stat.Icon className="size-5" />
              </div>
              <span className="font-heading text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight tabular-nums">
                {stat.number}
              </span>
              <span className="text-xs text-zinc-400 font-mono uppercase tracking-wider mt-1">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
