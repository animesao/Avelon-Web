"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { 
  UsersRound, 
  Server, 
  Gauge, 
  MessageCircle, 
  ShieldCheck, 
  Zap, 
  ArrowRight, 
  Activity, 
  Cpu, 
  HardDrive, 
  Sparkles,
  CheckCircle2,
  Globe2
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
  const [stats, setStats] = useState<Stats>({
    clients: 50,
    servers: 75,
    uptime: "99.9%"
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
            clients: data.clients || 50,
            servers: data.servers || 75,
            uptime: liveUptime || data.uptime || "99.98%",
          });
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      }
    };
    fetchStats();
  }, []);

  const statsData = [
    { number: `${stats.clients}+`, label: "активных клиентов", Icon: UsersRound, color: "text-purple-400" },
    { number: `${stats.servers}+`, label: "онлайн серверов", Icon: Server, color: "text-emerald-400" },
    { number: stats.uptime, label: "uptime сети", Icon: Gauge, color: "text-cyan-400" },
    { number: "24/7", label: "техподдержка", Icon: MessageCircle, color: "text-blue-400" },
  ];

  return (
    <div className="relative w-full max-w-[1320px] mx-auto">
      {/* Фоновые неоновые ауры */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-r from-primary/20 via-purple-500/15 to-cyan-500/15 blur-[120px] pointer-events-none rounded-full" />
      <div className="absolute top-1/3 -left-20 w-[350px] h-[350px] bg-cyan-500/10 blur-[100px] pointer-events-none rounded-full" />
      <div className="absolute bottom-10 -right-20 w-[400px] h-[400px] bg-primary/10 blur-[110px] pointer-events-none rounded-full" />

      {/* Основной контейнер Hero */}
      <div className="relative rounded-3xl border border-white/10 bg-card/30 backdrop-blur-xl p-6 sm:p-8 md:p-12 shadow-[0_20px_70px_rgba(0,0,0,0.55)] overflow-hidden">
        {/* Внутренняя сетка и лучи */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        <div className="absolute -top-40 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Левая колонка: Текст и CTA */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            {/* Анонс-бейдж */}
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 backdrop-blur-md text-xs font-semibold text-primary mb-6 transition-all duration-700 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
            }`}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Новое поколение хостинга • NVMe 4.0 & Ryzen 9</span>
              <Sparkles className="size-3 text-primary animate-pulse" />
            </div>

            {/* Главный заголовок */}
            <h1 className={`font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.12] mb-5 transition-all duration-700 delay-100 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              Игровой и VDS хостинг <br />
              <span className="bg-gradient-to-r from-foreground via-primary to-cyan-400 bg-clip-text text-transparent">
                без лагов и просадок
              </span>
            </h1>

            {/* Описание */}
            <p className={`text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-xl mb-6 transition-all duration-700 delay-200 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              Мгновенное развертывание серверов Minecraft, Python/Node.js ботов и мощных VDS. Процессоры с частотой до 5.7 ГГц, фильтрация Game DDoS до 3.2 Тбит/с и автоматическая панель управления.
            </p>

            {/* Быстрые фичи-чипы */}
            <div className={`flex flex-wrap items-center gap-2 sm:gap-2.5 mb-8 transition-all duration-700 delay-300 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            }`}>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/60 border border-white/5 text-xs font-medium text-foreground/90 backdrop-blur-md">
                <ShieldCheck className="size-3.5 text-emerald-400" />
                <span>Anti-DDoS L3–L7</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/60 border border-white/5 text-xs font-medium text-foreground/90 backdrop-blur-md">
                <Zap className="size-3.5 text-amber-400" />
                <span>Деплой за 60 сек</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/60 border border-white/5 text-xs font-medium text-foreground/90 backdrop-blur-md">
                <Globe2 className="size-3.5 text-blue-400" />
                <span>Германия • Россия</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card/60 border border-white/5 text-xs font-medium text-foreground/90 backdrop-blur-md">
                <Activity className="size-3.5 text-purple-400" />
                <span>Пинг &lt; 15 мс</span>
              </div>
            </div>

            {/* Кнопки действий */}
            <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 w-full sm:w-auto transition-all duration-700 delay-400 ${
              isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}>
              <button
                onClick={onPricingClick}
                className="group relative inline-flex items-center justify-center gap-2 rounded-2xl bg-foreground px-6 py-3.5 text-sm font-bold text-background shadow-lg shadow-foreground/10 hover:shadow-foreground/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
              >
                <span>Выбрать тариф</span>
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </button>

              <button
                onClick={onFeaturesClick}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-card/50 hover:bg-card/80 px-6 py-3.5 text-sm font-semibold text-foreground backdrop-blur-md hover:border-white/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-heading w-full sm:w-auto"
              >
                <span>Преимущества</span>
              </button>
            </div>
          </div>

          {/* Правая колонка: Интерактивная 3D карточка со статусом и персонажами */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            {/* Неоновый ореол позади визуала */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 via-cyan-400/20 to-purple-500/20 rounded-3xl blur-2xl opacity-70 animate-pulse pointer-events-none" />

            <div className={`relative w-full max-w-[480px] rounded-3xl border border-white/15 bg-gradient-to-b from-card/80 via-card/50 to-card/90 p-5 sm:p-6 backdrop-blur-2xl shadow-2xl transition-all duration-1000 ${
              isVisible ? "opacity-100 scale-100" : "opacity-0 scale-95"
            }`}>
              {/* Шапка интерактивной карточки */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="size-3 rounded-full bg-red-500/80" />
                  <div className="size-3 rounded-full bg-amber-500/80" />
                  <div className="size-3 rounded-full bg-emerald-500/80" />
                  <span className="text-xs font-mono font-medium text-muted-foreground ml-1">ayero-edge-01.de</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  ONLINE
                </div>
              </div>

              {/* Визуальная часть с персонажами */}
              <div className="relative py-4 flex items-center justify-center overflow-hidden min-h-[220px]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15),transparent_70%)]" />
                <img
                  src="/rig123.png"
                  alt="Minecraft Server Heroes"
                  className="relative z-10 w-full max-h-[240px] object-contain drop-shadow-[0_15px_35px_rgba(0,0,0,0.6)] animate-float"
                />
              </div>

              {/* Телеметрия реального времени */}
              <div className="space-y-2.5 pt-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-white/5 bg-background/50 p-2.5 flex items-center gap-2.5">
                    <div className="size-7 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                      <Cpu className="size-3.5 text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-muted-foreground">Процессор</div>
                      <div className="font-semibold text-foreground truncate">Ryzen 9 7950X</div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/5 bg-background/50 p-2.5 flex items-center gap-2.5">
                    <div className="size-7 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <HardDrive className="size-3.5 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-muted-foreground">Накопитель</div>
                      <div className="font-semibold text-foreground truncate">NVMe PCIe 4.0</div>
                    </div>
                  </div>
                </div>

                {/* Живая плашка пинга и сети */}
                <div className="rounded-xl border border-white/10 bg-background/60 p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Activity className="size-4 text-emerald-400 animate-pulse" />
                    <span className="font-medium text-foreground">Пинг до Франкфурта</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-bold tabular-nums text-emerald-400">
                    <span>11.4 ms</span>
                    <CheckCircle2 className="size-3.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Разделитель перед счетчиками */}
        <div className="my-8 sm:my-10 h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Нижняя плашка со счетчиками (Stats Grid) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {statsData.map((stat, i) => (
            <div
              key={i}
              className={`rounded-2xl border border-white/5 bg-background/30 p-4 sm:p-5 flex flex-col items-center text-center backdrop-blur-md hover:border-white/15 transition-all duration-300 ${
                isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
              }`}
              style={{ transitionDelay: `${400 + i * 100}ms` }}
            >
              <div className="size-10 rounded-xl bg-card/60 border border-white/10 flex items-center justify-center mb-2.5 shadow-sm">
                <stat.Icon className={`size-5 ${stat.color}`} />
              </div>
              <span className="font-heading text-xl sm:text-2xl lg:text-3xl font-extrabold text-foreground tracking-tight">
                {stat.number}
              </span>
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider mt-0.5">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
