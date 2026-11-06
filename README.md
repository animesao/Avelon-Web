<div align="center">

# ⚡ AyeroNode Web

**Современная веб-платформа биллинга и управления хостингом игровых серверов и VDS**  
*A modern billing and management platform for game servers and cloud VDS hosting*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![MySQL](https://img.shields.io/badge/MySQL-Compatible-4479A1?logo=mysql)](https://www.mysql.com/)

[English](#-english) • [Русский](#-русский)

---

</div>

## 🌐 English

### 📖 About The Project

**AyeroNode Web** is an enterprise-grade billing, customer portal, and management dashboard designed for game server hosting and virtualization providers. Built with **Next.js 16**, **TypeScript**, and **Prisma ORM**, it provides seamless automation for game server provisioning (Pterodactyl), virtual private servers (VMManager 6), automated payments, user management, and security controls.

---

### ✨ Key Features

- **🎮 Game Server Hosting (Pterodactyl Integration):**
  - Automated deployment of Minecraft, Node.js, Python, Bot hosting, and custom egg configurations.
  - Node resource allocation, health checks, Wings synchronization, power actions, and startup parameter management.
- **☁️ Cloud VDS / VPS (VMManager 6 Integration):**
  - Automated cluster node allocation, OS reinstallation, IP pool management, and single sign-on (SSO) into VMManager.
- **💳 Multi-Gateway Payment Processing:**
  - **Platega** (Bank cards, SBP, Mir Pay)
  - **YooMoney** (Automated webhook confirmation with SHA-1 signature validation)
  - **CrystalPay** (Cryptocurrency payments)
  - **FreeKassa** (Multi-currency aggregator)
  - **Heleket** (Crypto merchant gateway)
- **👥 Client Dashboard:**
  - Modern, responsive UI with mobile drawer navigation.
  - Real-time server status, resource utilization charts, rental renewal, and balance top-ups.
  - Promo code redemption with automated discount calculation.
- **🛡️ Admin Suite:**
  - Live system overview, node monitoring, and cluster health metrics.
  - Plan and tariff creation with dynamic categories and billing period configuration.
  - User management, custom limits, balance adjustment, and comprehensive audit logs.
  - Global discounts, maintenance mode toggles, and notification broadcasts.
- **🔒 Enterprise Security & Hardening:**
  - Role-Based Access Control (RBAC) with strict route authorization.
  - Content Security Policy (CSP), Strict-Transport-Security (HSTS), and anti-clickjacking headers.
  - AES-256-GCM encryption for stored credentials.
  - SSRF protection on router status endpoints, CRLF injection sanitization, and atomic database file transactions.

---

### 🛠️ Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Database:** [MySQL](https://www.mysql.com/) / MariaDB with [Prisma ORM](https://www.prisma.io/)
- **UI & Styling:** [Tailwind CSS](https://tailwindcss.com/), Radix UI primitives, Lucide Icons
- **Authentication:** Custom JWT-based session security with bcryptjs hashing
- **Deployment:** PM2, Nginx reverse proxy

---

### 🚀 Getting Started

#### Prerequisites
- Node.js `20.x` or `22.x` LTS
- MySQL 8.0+ or MariaDB 10.11+
- Git

#### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/animesao/Avelon-Web.git
   cd Avelon-Web
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your database credentials, JWT secrets, Pterodactyl API tokens, and payment provider keys.

4. **Initialize Database:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Create the First Administrator:**
   ```bash
   npm run create-admin
   ```

6. **Start Development Server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

### 📦 Production Deployment

```bash
# Build production bundle
npm run build

# Start using PM2
pm2 start npm --name "ayeronode" -- start
pm2 save
```

---

## 🇷🇺 Русский

### 📖 О проекте

**AyeroNode Web** — это современная биллинговая платформа, клиентский портал и панель администратора для хостинга игровых серверов и виртуальных выделенных серверов (VDS). Проект разработан на стеке **Next.js 16**, **TypeScript** и **Prisma ORM** и предоставляет полную автоматизацию выдачи серверов, приема платежей и управления инфраструктурой.

---

### ✨ Основные возможности

- **🎮 Игровой хостинг (Интеграция с Pterodactyl):**
  - Автоматическая выдача серверов (Minecraft, боты, Python, Node.js и любые яйца Pterodactyl).
  - Мониторинг нод Wings, управление питанием, настройка параметров запуска и синхронизация аллокаций.
- **☁️ Облачные VDS / VPS (Интеграция с VMManager 6):**
  - Автоматическое создание виртуальных машин, переустановка ОС, управление пулами IP-адресов и бесшовный вход по SSO.
- **💳 Прием платежей:**
  - **Platega** (Банковские карты РФ, СБП, Mir Pay)
  - **ЮMoney** (Автоматическое зачисление через вебхук с SHA-1 валидацией)
  - **CrystalPay** (Криптовалюты)
  - **FreeKassa** (Платежный агрегатор)
  - **Heleket** (Мультивалютный процессинг)
- **👥 Личный кабинет пользователя:**
  - Адаптивный темный интерфейс со стеклянными элементами (Glassmorphism) и нижней навигацией на смартфонах.
  - Управление серверами, пополнение баланса, история транзакций и продление услуг.
  - Система промокодов с динамическим расчетом скидок.
- **🛡️ Панель администратора:**
  - Дашборд статистики и метрик здоровья системы.
  - Гибкий конструктор тарифов с динамическими категориями и выбором периодов аренды.
  - Управление пользователями, персональными лимитами и детальные аудит-логи событий.
  - Глобальные скидки, режим технического обслуживания и массовые уведомления.
- **🔒 Безопасность и защита:**
  - Защищенный Middleware с контролем доступа по ролям.
  - Заголовки безопасности: строгий CSP (без `unsafe-eval`), HSTS, защита от Clickjacking (`X-Frame-Options: DENY`).
  - Шифрование паролей алгоритмом AES-256-GCM с тегом аутентификации.
  - Защита от SSRF, CRLF-инъекций и атомарная запись файлов через временные буферы.

---

### 🛠️ Технологический стек

- **Фреймворк:** [Next.js 16](https://nextjs.org/) (App Router, Webpack)
- **Язык:** [TypeScript](https://www.typescriptlang.org/)
- **База данных:** [MySQL](https://www.mysql.com/) / MariaDB + [Prisma ORM](https://www.prisma.io/)
- **Интерфейс:** [Tailwind CSS](https://tailwindcss.com/), Radix UI, Lucide React
- **Авторизация:** JWT-сессии, защищенные `HttpOnly` Cookies, bcryptjs
- **Продакшен-окружение:** PM2, Nginx

---

### 🚀 Быстрый старт

#### Требования
- Node.js `20.x` или `22.x` LTS
- База данных MySQL 8.0+ или MariaDB 10.11+
- Git

#### Установка и запуск

1. **Клонируйте репозиторий:**
   ```bash
   git clone https://github.com/animesao/Avelon-Web.git
   cd Avelon-Web
   ```

2. **Установите зависимости:**
   ```bash
   npm install
   ```

3. **Настройте переменные окружения:**
   ```bash
   cp .env.example .env
   ```
   Укажите в `.env` реквизиты подключения к базе данных, ключи шифрования, Pterodactyl API и платежные шлюзы.

4. **Примените схему базы данных:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Создайте учетную запись администратора:**
   ```bash
   npm run create-admin
   ```

6. **Запустите режим разработки:**
   ```bash
   npm run dev
   ```
   Перейдите по адресу [http://localhost:3000](http://localhost:3000).

---

### 📜 Доступные команды

| Команда | Описание |
| :--- | :--- |
| `npm run dev` | Запуск сервера в режиме разработки |
| `npm run build` | Генерация Prisma Client и оптимизированная сборка Next.js |
| `npm run start` | Запуск скомпилированного продакшен-сервера (порт 3000) |
| `npm run create-admin`| Интерактивное создание пользователя с правами ADMIN |
| `npm run db:push` | Синхронизация схемы Prisma с базой данных |
| `npm run db:studio` | Запуск визуального редактора базы данных Prisma Studio |

---

### 📄 License

Проект распространяется под открытой лицензией [MIT License](LICENSE).  
Copyright (c) 2026 AyeroNode.
