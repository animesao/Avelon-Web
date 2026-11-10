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
  Copy,
  Check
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
  const [copiedIp, setCopiedIp] = useState(false);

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

  const statsData = [
    { number: `${stats.clients}+`, label: "активных клиентов", Icon: UsersRound },
    { number: `${stats.servers}+`, label: "серверов онлайн", Icon: Server },
    { number: stats.uptime, label: "uptime сети", Icon: Gauge },
    { number: "< 15 мин", label: "ответ поддержки", Icon: MessageCircle },
  ];

  return (
    <div className="relative w-full max-w-[1320px] mx-auto">
      {/* Основной контейнер Hero (обсидиановый стиль, центрированный формат) */}
      <div className="relative rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 sm:p-10 md:p-16 lg:p-20 shadow-2xl shadow-black overflow-hidden text-center">
        
        {/* Фоновые мягкие радиальные акценты и микросетка */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[600px] bg-white/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 size-[400px] bg-emerald-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-60" />

        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center">
          
          {/* Статус-бейдж */}
          <div className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] text-xs font-medium text-zinc-300 mb-6 transition-all duration-700 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
          }`}>
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono text-zinc-300">Кластер онлайн • РФ (Tier III) & Германия (Hetzner)</span>
          </div>

          {/* Главный заголовок */}
          <h1 className={`font-heading text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.1] mb-6 transition-all duration-700 delay-100 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
          }`}>
            Игровой и VDS хостинг <br />
            <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
              нового поколения
            </span>
          </h1>

          {/* Описание */}
          <p className={`text-sm sm:text-base md:text-lg text-zinc-400 leading-relaxed max-w-2xl mb-8 transition-all duration-700 delay-200 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
          }`}>
            Честные ресурсы без оверселлинга. Стабильные 20 TPS на ресурсоёмких проектах, аппаратная защита от Game DDoS до 3.2 Тбит/с и мгновенная автоматическая выдача в панели управления за 45 секунд.
          </p>

          {/* Технические теги */}
          <div className={`flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-10 transition-all duration-700 delay-300 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
          }`}>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
              <ShieldCheck className="size-3.5 text-emerald-400" />
              <span>L3–L7 Game Guard</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
              <HardDrive className="size-3.5 text-zinc-400" />
              <span>PCIe 4.0 NVMe</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
              <Activity className="size-3.5 text-zinc-400" />
              <span>DDR5 ECC Память</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-mono text-zinc-300 shadow-sm">
              <Zap className="size-3.5 text-amber-400" />
              <span>Выдача за 45 сек</span>
            </div>
          </div>

          {/* Кнопки действий */}
          <div className={`flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto transition-all duration-700 delay-400 ${
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}>
            <button
              onClick={onPricingClick}
              className="group relative inline-flex items-center justify-center gap-2.5 rounded-xl bg-white px-8 py-4 text-sm font-bold text-black shadow-lg shadow-white/5 hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
            >
              <span>Выбрать тариф</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              onClick={onFeaturesClick}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/20 px-7 py-4 text-sm font-semibold text-zinc-200 hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
            >
              <span>Характеристики нод</span>
            </button>
          </div>

          {/* Быстрый тест адреса */}
          <div className="mt-8">
            <button
              onClick={handleCopyIp}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] text-xs font-mono text-zinc-400 hover:text-white transition-all cursor-pointer group"
              title="Нажмите, чтобы скопировать адрес тестового сервера"
            >
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Тестовый сервер: <strong className="text-zinc-200 group-hover:text-white font-semibold">mc.ayero.site</strong></span>
              {copiedIp ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5 text-zinc-500 group-hover:text-zinc-300" />}
            </button>
          </div>

        </div>

        {/* Разделитель перед счетчиками */}
        <div className="my-10 sm:my-12 h-px w-full bg-white/[0.06]" />

        {/* Нижняя плашка со счетчиками (Stats Grid) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {statsData.map((stat, i) => (
            <div
              key={i}
              className={`rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6 flex flex-col items-center text-center backdrop-blur-md hover:border-white/[0.12] hover:bg-white/[0.04] transition-all duration-300 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${400 + i * 100}ms` }}
            >
              <div className="size-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-3 shadow-sm text-zinc-400">
                <stat.Icon className="size-5" />
              </div>
              <span className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight tabular-nums">
                {stat.number}
              </span>
              <span className="text-xs text-zinc-400 font-mono uppercase tracking-wider mt-1.5">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
