const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  console.log("Восстановление всех оригинальных тарифов в базе данных...")

  // Ищем доступные яйца Pterodactyl
  const eggs = await prisma.pterodactylEgg.findMany()
  const paperEgg = eggs.find(e => e.name.toLowerCase().includes('paper')) || eggs[0]
  const forgeEgg = eggs.find(e => e.name.toLowerCase().includes('forge'))
  const bungeeEgg = eggs.find(e => e.name.toLowerCase().includes('bungee'))
  const vanillaEgg = eggs.find(e => e.name.toLowerCase().includes('vanilla'))
  const spongeEgg = eggs.find(e => e.name.toLowerCase().includes('sponge'))
  const mcEggs = [paperEgg, forgeEgg, bungeeEgg, vanillaEgg, spongeEgg].filter(Boolean)

  const nodeEgg = eggs.find(e => e.name.toLowerCase().includes('node'))
  const pythonEgg = eggs.find(e => e.name.toLowerCase().includes('python'))
  const codingEggs = [nodeEgg, pythonEgg].filter(Boolean)

  // 1. MINECRAFT ТАРИФЫ (11 тарифов)
  const mcPlans = [
    { key: 'mc-bee', name: 'Пчела - FREE', mob: null, customImg: 'https://mcheads.ru/heads/medium/front/xcft.png', vcpu: 1.5, ramText: '4 ГБ', diskText: '15 ГБ', ramMb: 4096, diskMb: 15360, db: 1, port: '1 Гбит/с', backups: 3, price: 0, isFree: true },
    { key: 'mc-creeper', name: 'Крипер', mob: 'MHF_Creeper', customImg: null, vcpu: 1, ramText: '2 ГБ', diskText: '40 ГБ', ramMb: 2048, diskMb: 40960, db: 1, port: '1 Гбит/с', backups: 6, price: 60 },
    { key: 'mc-zombie', name: 'Зомби', mob: 'MHF_Zombie', customImg: null, vcpu: 3, ramText: '4 ГБ', diskText: '60 ГБ', ramMb: 4096, diskMb: 61440, db: 2, port: '1 Гбит/с', backups: 6, price: 132 },
    { key: 'mc-spider', name: 'Паук', mob: 'MHF_Spider', customImg: null, vcpu: 3, ramText: '6 ГБ', diskText: '80 ГБ', ramMb: 6144, diskMb: 81920, db: 3, port: '1 Гбит/с', backups: 6, price: 176 },
    { key: 'mc-skeleton', name: 'Скелет', mob: 'MHF_Skeleton', customImg: null, vcpu: 4, ramText: '8 ГБ', diskText: '100 ГБ', ramMb: 8192, diskMb: 102400, db: 5, port: '1 Гбит/с', backups: 6, price: 220 },
    { key: 'mc-slime', name: 'Слизень', mob: 'MHF_Slime', customImg: null, vcpu: 4, ramText: '10 ГБ', diskText: '120 ГБ', ramMb: 10240, diskMb: 122880, db: 99, port: '1 Гбит/с', backups: 6, price: 286 },
    { key: 'mc-enderman', name: 'Эндермен', mob: 'MHF_Enderman', customImg: null, vcpu: 5, ramText: '12 ГБ', diskText: '150 ГБ', ramMb: 12288, diskMb: 153600, db: 99, port: '1 Гбит/с', backups: 6, price: 374 },
    { key: 'mc-witch', name: 'Ведьма', mob: null, customImg: 'https://mcheads.ru/heads/medium/front/epve.png', vcpu: 6, ramText: '16 ГБ', diskText: '180 ГБ', ramMb: 16384, diskMb: 184320, db: 99, port: '1 Гбит/с', backups: 6, price: 484 },
    { key: 'mc-blaze', name: 'Блейз', mob: 'MHF_Blaze', customImg: null, vcpu: 8, ramText: '20 ГБ', diskText: '220 ГБ', ramMb: 20480, diskMb: 225280, db: 99, port: '1 Гбит/с', backups: 6, price: 616 },
    { key: 'mc-ghast', name: 'Гаст', mob: 'MHF_Ghast', customImg: null, vcpu: 10, ramText: '24 ГБ', diskText: '240 ГБ', ramMb: 24576, diskMb: 245760, db: 99, port: '1 Гбит/с', backups: 6, price: 770 },
    { key: 'mc-wither', name: 'Визер', mob: 'MHF_WSkeleton', customImg: null, vcpu: 12, ramText: '28 ГБ', diskText: '256 ГБ', ramMb: 28672, diskMb: 262144, db: 99, port: '1 Гбит/с', backups: 6, price: 946 },
  ]

  let order = 0
  for (const p of mcPlans) {
    order++
    const slug = 'minecraft-' + p.key
    const plan = await prisma.plan.upsert({
      where: { slug },
      update: {
        name: p.name,
        category: 'MINECRAFT',
        cpu: Math.round(p.vcpu * 100),
        ram: p.ramMb,
        disk: p.diskMb,
        databases: p.db,
        backups: p.backups,
        allocations: 1,
        price: p.price,
        isFree: !!p.isFree,
        mobIcon: p.mob,
        customIcon: p.customImg,
        eggId: paperEgg?.id || null,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      },
      create: {
        name: p.name,
        slug,
        category: 'MINECRAFT',
        cpu: Math.round(p.vcpu * 100),
        ram: p.ramMb,
        disk: p.diskMb,
        databases: p.db,
        backups: p.backups,
        allocations: 1,
        price: p.price,
        isFree: !!p.isFree,
        mobIcon: p.mob,
        customIcon: p.customImg,
        eggId: paperEgg?.id || null,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      }
    })

    for (const egg of mcEggs) {
      await prisma.planEggOption.upsert({
        where: { planId_eggId: { planId: plan.id, eggId: egg.id } },
        update: {},
        create: { planId: plan.id, eggId: egg.id }
      }).catch(() => {})
    }
  }
  console.log('✓ Восстановлено 11 тарифов Minecraft')

  // 2. CODING ТАРИФЫ (5 тарифов)
  const codingPlans = [
    { name: 'Junior', icon: 'code', vcpu: 2, ramMb: 4096, diskMb: 51200, price: 150 },
    { name: 'Middle', icon: 'code', vcpu: 4, ramMb: 8192, diskMb: 102400, price: 300 },
    { name: 'Senior', icon: 'code', vcpu: 6, ramMb: 16384, diskMb: 204800, price: 550 },
    { name: 'Lead', icon: 'code', vcpu: 8, ramMb: 32768, diskMb: 409600, price: 900 },
    { name: 'Architect', icon: 'code', vcpu: 12, ramMb: 65536, diskMb: 819200, price: 1500 },
  ]

  for (const p of codingPlans) {
    order++
    const slug = 'coding-' + p.name.toLowerCase()
    const plan = await prisma.plan.upsert({
      where: { slug },
      update: {
        name: p.name,
        category: 'CODING',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 2,
        backups: 5,
        allocations: 1,
        price: p.price,
        customIcon: p.icon,
        eggId: nodeEgg?.id || pythonEgg?.id || paperEgg?.id || null,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      },
      create: {
        name: p.name,
        slug,
        category: 'CODING',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 2,
        backups: 5,
        allocations: 1,
        price: p.price,
        customIcon: p.icon,
        eggId: nodeEgg?.id || pythonEgg?.id || paperEgg?.id || null,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      }
    })

    for (const egg of codingEggs) {
      await prisma.planEggOption.upsert({
        where: { planId_eggId: { planId: plan.id, eggId: egg.id } },
        update: {},
        create: { planId: plan.id, eggId: egg.id }
      }).catch(() => {})
    }
  }
  console.log('✓ Восстановлено 5 тарифов Coding')

  // 3. VDS ТАРИФЫ (PROMO - 6 тарифов)
  const vdsPlansPromo = [
    { name: 'PROMO-1', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 1, ramMb: 2048, diskMb: 20480, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 110 },
    { name: 'PROMO-2', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 3, ramMb: 4096, diskMb: 40960, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 199 },
    { name: 'PROMO-3', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 4, ramMb: 6144, diskMb: 61440, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 299 },
    { name: 'PROMO-4', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 5, ramMb: 12288, diskMb: 81920, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 429 },
    { name: 'PROMO-5', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 6, ramMb: 16384, diskMb: 102400, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 579 },
    { name: 'PROMO-6', cpu: 'AMD Ryzen 7 1700X PRO', vcpu: 8, ramMb: 24576, diskMb: 153600, diskType: 'NVMe', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 799 },
  ]

  for (const p of vdsPlansPromo) {
    order++
    const slug = 'vds-promo-' + p.name.toLowerCase()
    const specs = JSON.stringify({
      cpuModel: p.cpu,
      diskType: p.diskType,
      network: p.network,
      location: p.location,
      flag: p.flag,
      vdsType: 'promo'
    })
    await prisma.plan.upsert({
      where: { slug },
      update: {
        name: p.name,
        category: 'VDS',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 0,
        backups: 0,
        allocations: 1,
        price: p.price,
        vdsCustomSpecs: specs,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      },
      create: {
        name: p.name,
        slug,
        category: 'VDS',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 0,
        backups: 0,
        allocations: 1,
        price: p.price,
        vdsCustomSpecs: specs,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      }
    })
  }
  console.log('✓ Восстановлено 6 тарифов VDS Promo')

  // 4. VDS ТАРИФЫ (STANDARD - 6 тарифов)
  const vdsPlansStandard = [
    { name: 'DE-1', cpu: 'Intel Core i5-12500', vcpu: 1, ramMb: 2048, diskMb: 40960, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 149 },
    { name: 'DE-2', cpu: 'Intel Core i5-12500', vcpu: 2, ramMb: 4096, diskMb: 81920, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 319 },
    { name: 'DE-3', cpu: 'Intel Core i5-12500', vcpu: 4, ramMb: 8192, diskMb: 163840, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 520 },
    { name: 'DE-4', cpu: 'Intel Core i5-12500', vcpu: 6, ramMb: 16384, diskMb: 245760, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 859 },
    { name: 'DE-5', cpu: 'Intel Core i5-12500', vcpu: 8, ramMb: 24576, diskMb: 245760, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 1099 },
    { name: 'DE-6', cpu: 'Intel Core i5-12500', vcpu: 12, ramMb: 32768, diskMb: 460800, diskType: 'SSD', network: '1 Гбит/с', location: 'Germany', flag: '/de.png', price: 1599 },
  ]

  for (const p of vdsPlansStandard) {
    order++
    const slug = 'vds-standard-' + p.name.toLowerCase()
    const specs = JSON.stringify({
      cpuModel: p.cpu,
      diskType: p.diskType,
      network: p.network,
      location: p.location,
      flag: p.flag,
      vdsType: 'standard'
    })
    await prisma.plan.upsert({
      where: { slug },
      update: {
        name: p.name,
        category: 'VDS',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 0,
        backups: 0,
        allocations: 1,
        price: p.price,
        vdsCustomSpecs: specs,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      },
      create: {
        name: p.name,
        slug,
        category: 'VDS',
        cpu: p.vcpu * 100,
        ram: p.ramMb,
        disk: p.diskMb,
        databases: 0,
        backups: 0,
        allocations: 1,
        price: p.price,
        vdsCustomSpecs: specs,
        isActive: true,
        sortOrder: order,
        durationValue: 30,
        durationUnit: 'DAYS',
        renewalValue: 30,
        renewalUnit: 'DAYS',
      }
    })
  }
  console.log('✓ Восстановлено 6 тарифов VDS Standard')

  const total = await prisma.plan.count({ where: { isActive: true } })
  console.log('Всего активных тарифов в базе данных:', total)
}

main().catch(console.error).finally(() => prisma.$disconnect())
