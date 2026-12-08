export const portes = ['micro', 'pequeno', 'medio', 'grande', 'xg'] as const
export type Porte = (typeof portes)[number]
export const pelagens = ['curta', 'media', 'longa'] as const
export type Pelagem = (typeof pelagens)[number]

export const porteLabel: Record<Porte, string> = {
  micro: 'Micro',
  pequeno: 'Pequeno',
  medio: 'Médio',
  grande: 'Grande',
  xg: 'XG',
}

export const pelagemLabel: Record<Pelagem, string> = {
  curta: 'Curta',
  media: 'Média',
  longa: 'Longa',
}

type Prices = Record<Porte, number>

export type CatalogGroup = 'banho' | 'tosa' | 'adicional' | 'pacote' | 'plano'

export type CatalogItem = {
  key: string
  name: string
  detail: string
  group: CatalogGroup
  durationMinutes: number
  needsCoat: boolean
  prices: Prices | Record<Pelagem, Prices>
  note?: Prices | Record<Pelagem, Prices>
  noteLabel?: string
}

function row(micro: number, pequeno: number, medio: number, grande: number, xg: number): Prices {
  return { micro, pequeno, medio, grande, xg }
}

function flat(cents: number): Prices {
  return row(cents, cents, cents, cents, cents)
}

export const catalogItems: CatalogItem[] = [
  {
    key: 'banho',
    name: 'Banho',
    detail: 'O valor muda com a pelagem.',
    group: 'banho',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(5000, 5500, 8500, 12000, 13500),
      media: row(5500, 6000, 9500, 13000, 15000),
      longa: row(6000, 6500, 11000, 16000, 20000),
    },
  },
  {
    key: 'hipoalergenico',
    name: 'Hipoalergênico',
    detail: 'Adicional para peles sensíveis.',
    group: 'banho',
    durationMinutes: 10,
    needsCoat: false,
    prices: flat(1500),
  },
  {
    key: 'hidratacao',
    name: 'Hidratação',
    detail: 'Tratamento da pelagem.',
    group: 'banho',
    durationMinutes: 20,
    needsCoat: false,
    prices: row(1500, 2000, 2500, 3000, 3500),
  },
  {
    key: 'tosa-higienica',
    name: 'Tosa higiênica',
    detail: 'Tosa das áreas de higiene.',
    group: 'tosa',
    durationMinutes: 20,
    needsCoat: false,
    prices: row(1500, 1500, 2000, 2500, 3000),
  },
  {
    key: 'tosa-rostinho',
    name: 'Tosa rostinho',
    detail: 'Acabamento do rosto.',
    group: 'tosa',
    durationMinutes: 15,
    needsCoat: false,
    prices: row(1500, 2000, 2500, 4000, 4000),
  },
  {
    key: 'banho-tosa-verao',
    name: 'Banho + tosa verão',
    detail: 'Banho com tosa de verão.',
    group: 'tosa',
    durationMinutes: 90,
    needsCoat: false,
    prices: row(9000, 10000, 13500, 19500, 25000),
  },
  {
    key: 'banho-tosa-bebe',
    name: 'Banho + tosa bebê',
    detail: 'Banho com tosa bebê.',
    group: 'tosa',
    durationMinutes: 100,
    needsCoat: false,
    prices: row(12000, 14000, 19500, 28000, 36600),
  },
  {
    key: 'banho-tosa-saia',
    name: 'Banho + tosa acerto de saia',
    detail: 'Banho com acerto de saia.',
    group: 'tosa',
    durationMinutes: 90,
    needsCoat: false,
    prices: row(10500, 11500, 12500, 13500, 15500),
  },
  {
    key: 'banho-tosa-raca',
    name: 'Banho + tosa padrão da raça',
    detail: 'Banho com tosa no padrão da raça.',
    group: 'tosa',
    durationMinutes: 120,
    needsCoat: false,
    prices: row(13000, 14500, 20500, 28500, 39500),
  },
  {
    key: 'banho-tosa-japonesa',
    name: 'Banho + tosa japonesa',
    detail: 'Banho com tosa japonesa.',
    group: 'tosa',
    durationMinutes: 110,
    needsCoat: false,
    prices: row(12000, 13500, 19500, 26500, 36500),
  },
  {
    key: 'coloracao',
    name: 'Coloração',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 40,
    needsCoat: false,
    prices: row(1000, 2000, 3000, 4000, 4000),
  },
  {
    key: 'higiene-dentes',
    name: 'Higiene dos dentes',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 20,
    needsCoat: false,
    prices: row(1500, 1500, 2300, 2700, 3300),
  },
  {
    key: 'desembolo',
    name: 'Desembolo',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 45,
    needsCoat: false,
    prices: row(4500, 5500, 7500, 9500, 11500),
  },
  {
    key: 'corte-unhas',
    name: 'Corte de unhas',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 15,
    needsCoat: false,
    prices: row(1500, 1500, 2000, 2500, 3000),
  },
  {
    key: 'limpeza-ouvidos',
    name: 'Limpeza de ouvidos',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 10,
    needsCoat: false,
    prices: row(1500, 1500, 2000, 2500, 2500),
  },
  {
    key: 'trimming',
    name: 'Trimming',
    detail: 'Adicional.',
    group: 'adicional',
    durationMinutes: 30,
    needsCoat: false,
    prices: row(5000, 6000, 8000, 11500, 14500),
  },
  {
    key: 'pacote-chique',
    name: 'Pacote Chique',
    detail: '2 banhos + 1 higiênica.',
    group: 'pacote',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(11000, 11900, 18050, 25200, 28500),
      media: row(12350, 13300, 20400, 26600, 30800),
      longa: row(13300, 14250, 23200, 28500, 32800),
    },
    noteLabel: 'Economize',
    note: {
      curta: row(600, 600, 1000, 1300, 1500),
      media: row(650, 700, 1100, 1400, 1700),
      longa: row(700, 750, 1300, 1500, 1700),
    },
  },
  {
    key: 'pacote-chiquissimo',
    name: 'Pacote Chiquíssimo',
    detail: '4 banhos + 1 higiênica.',
    group: 'pacote',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(18700, 20400, 31050, 41650, 48900),
      media: row(20400, 22100, 34400, 45000, 52290),
      longa: row(22100, 23800, 39500, 48400, 55700),
    },
    noteLabel: 'Economize',
    note: {
      curta: row(3300, 3600, 5500, 7400, 8600),
      media: row(3600, 3900, 7100, 12500, 9200),
      longa: row(3900, 4200, 7000, 8550, 10000),
    },
  },
  {
    key: 'pacote-chiquerrimo',
    name: 'Pacote Chiquerrimo',
    detail: '4 banhos + 1 higiênica + 1 hidratação + corte de unhas + tratamento de pistache.',
    group: 'pacote',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(25200, 27500, 41350, 43700, 65000),
      media: row(24650, 25500, 39100, 51000, 59500),
      longa: row(25500, 27200, 44200, 54400, 62900),
    },
    noteLabel: 'Economize',
    note: {
      curta: row(4400, 4500, 6950, 8000, 11000),
      media: row(4350, 4500, 6900, 9000, 10500),
      longa: row(4500, 4800, 7800, 18500, 11100),
    },
  },
  {
    key: 'plano-anual',
    name: 'Plano anual',
    detail: '45 banhos, 12 higiênicas e 12 tratamentos capilares.',
    group: 'plano',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(267300, 303700, 446800, 610200, 692500),
      media: row(287550, 324000, 487350, 650700, 753350),
      longa: row(307800, 344200, 548100, 772200, 955800),
    },
    noteLabel: 'Crédito',
    note: {
      curta: row(280600, 318800, 469100, 640700, 727100),
      media: row(301890, 340200, 511700, 683250, 790990),
      longa: row(323190, 361450, 575500, 810800, 1003590),
    },
  },
  {
    key: 'plano-semestral',
    name: 'Plano semestral',
    detail: '24 banhos, 6 higiênicas e higiene dentária e auricular.',
    group: 'plano',
    durationMinutes: 60,
    needsCoat: true,
    prices: {
      curta: row(132300, 143100, 217600, 300700, 339100),
      media: row(143100, 153900, 239200, 322300, 371500),
      longa: row(153900, 164700, 271600, 387100, 479500),
    },
    noteLabel: 'Crédito',
    note: {
      curta: row(138900, 150200, 228400, 315700, 356000),
      media: row(150200, 161500, 251100, 338400, 390000),
      longa: row(157590, 172900, 285190, 406490, 503490),
    },
  },
]

export const catalogGroups: { id: CatalogGroup; title: string }[] = [
  { id: 'banho', title: 'Banhos' },
  { id: 'tosa', title: 'Tosas' },
  { id: 'adicional', title: 'Adicionais' },
  { id: 'pacote', title: 'Pacotes mensais' },
  { id: 'plano', title: 'Planos anual e semestral' },
]

const byKey = new Map(catalogItems.map((item) => [item.key, item]))

export function catalogItem(key: string) {
  return byKey.get(key) ?? null
}

export function isPorte(value: string): value is Porte {
  return (portes as readonly string[]).includes(value)
}

export function isPelagem(value: string): value is Pelagem {
  return (pelagens as readonly string[]).includes(value)
}

export function priceOf(item: CatalogItem, porte: Porte, coat: Pelagem | null) {
  if (item.needsCoat) {
    if (!coat) return null
    return (item.prices as Record<Pelagem, Prices>)[coat][porte]
  }
  return (item.prices as Prices)[porte]
}

export function noteOf(item: CatalogItem, porte: Porte, coat: Pelagem | null) {
  if (!item.note) return null
  if (item.needsCoat) {
    if (!coat) return null
    return (item.note as Record<Pelagem, Prices>)[coat][porte]
  }
  return (item.note as Prices)[porte]
}

export function formatBrl(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export type QuoteLine = { key: string; name: string; cents: number; durationMinutes: number }

export function quoteSelection(keys: string[], porte: Porte, coat: Pelagem | null) {
  const unique = [...new Set(keys)]
  if (unique.length === 0) return { ok: false as const, message: 'escolha ao menos um serviço' }
  const lines: QuoteLine[] = []
  for (const key of unique) {
    const item = catalogItem(key)
    if (!item) return { ok: false as const, message: 'serviço não encontrado' }
    const cents = priceOf(item, porte, coat)
    if (cents == null) return { ok: false as const, message: 'informe a pelagem para calcular o valor' }
    lines.push({ key, name: item.name, cents, durationMinutes: item.durationMinutes })
  }
  const totalCents = lines.reduce((sum, line) => sum + line.cents, 0)
  const durationMinutes = lines.reduce((sum, line) => sum + line.durationMinutes, 0)
  return { ok: true as const, lines, totalCents, durationMinutes }
}
