import type { Categoria } from '@/lib/produtos'

const fundo: Record<Categoria, string> = {
  banho: '#d7f3ef',
  brinquedo: '#f8e3c4',
  comestivel: '#e7f0d4',
  acessorio: '#d9e4f2',
  higiene: '#efe4f4',
}

export function LojaArte({
  slug,
  categoria,
  nome,
}: {
  slug: string
  categoria: Categoria
  nome: string
}) {
  return (
    <svg viewBox="0 0 320 220" role="img" aria-hidden={nome ? undefined : true} aria-label={nome || undefined} className="loja-arte">
      <rect width="320" height="220" fill={fundo[categoria]} />
      {categoria === 'banho' && <Frasco slug={slug} />}
      {categoria === 'brinquedo' && <Brinquedo slug={slug} />}
      {categoria === 'comestivel' && <Comida slug={slug} />}
      {categoria === 'acessorio' && <Acessorio slug={slug} />}
      {categoria === 'higiene' && <Higiene slug={slug} />}
    </svg>
  )
}

function Frasco({ slug }: { slug: string }) {
  const cor = slug.includes('hipo') ? '#f4f7f6' : slug.includes('colonia') ? '#f3d6cf' : slug.includes('leave') ? '#f6e7c1' : slug.includes('lenco') ? '#f7f4ee' : '#f7fffd'
  const tampa = slug.includes('condicionador') ? '#c9846a' : '#0f8f88'
  if (slug.includes('lenco')) {
    return (
      <g>
        <rect x="108" y="48" width="104" height="128" rx="8" fill={cor} stroke="#24362f" strokeWidth="3" />
        <path d="M118 78h84M118 98h84M118 118h84" stroke="#b7ddd8" strokeWidth="4" />
        <rect x="124" y="132" width="72" height="28" rx="4" fill="#0f8f88" />
      </g>
    )
  }
  return (
    <g>
      <rect x="132" y="36" width="56" height="18" rx="4" fill={tampa} />
      <path d="M118 70h84l12 112H106L118 70z" fill={cor} stroke="#24362f" strokeWidth="3" />
      <rect x="126" y="108" width="68" height="36" rx="4" fill="#fff" stroke="#24362f" strokeWidth="2" />
    </g>
  )
}

function Brinquedo({ slug }: { slug: string }) {
  if (slug.includes('corda')) {
    return (
      <g fill="none" stroke="#8a4b2f" strokeWidth="10" strokeLinecap="round">
        <path d="M70 150c40-70 140-70 180 0" />
        <circle cx="78" cy="146" r="16" fill="#c9846a" stroke="#24362f" strokeWidth="3" />
        <circle cx="242" cy="146" r="16" fill="#c9846a" stroke="#24362f" strokeWidth="3" />
      </g>
    )
  }
  if (slug.includes('pelucia')) {
    return (
      <g>
        <ellipse cx="160" cy="130" rx="58" ry="46" fill="#f4d7cf" stroke="#24362f" strokeWidth="3" />
        <circle cx="124" cy="86" r="22" fill="#f4d7cf" stroke="#24362f" strokeWidth="3" />
        <circle cx="196" cy="86" r="22" fill="#f4d7cf" stroke="#24362f" strokeWidth="3" />
        <circle cx="146" cy="124" r="4" fill="#24362f" />
        <circle cx="176" cy="124" r="4" fill="#24362f" />
      </g>
    )
  }
  if (slug.includes('frisbee')) {
    return <ellipse cx="160" cy="116" rx="78" ry="28" fill="#f08a5d" stroke="#24362f" strokeWidth="3" transform="rotate(-18 160 116)" />
  }
  if (slug.includes('varinha')) {
    return (
      <g>
        <path d="M70 170l120-90" stroke="#8a5a32" strokeWidth="6" strokeLinecap="round" />
        <path d="M176 78c18-22 40-18 52-4-20 6-34 16-40 34-8-8-12-18-12-30z" fill="#e07a8a" stroke="#24362f" strokeWidth="2" />
      </g>
    )
  }
  return <circle cx="160" cy="114" r="52" fill="#e25b45" stroke="#24362f" strokeWidth="3" />
}

function Comida({ slug }: { slug: string }) {
  if (slug.includes('sache')) {
    return (
      <g>
        <path d="M122 46h76l10 18v112H112V64l10-18z" fill="#f2c14e" stroke="#24362f" strokeWidth="3" />
        <path d="M112 64h96" stroke="#24362f" strokeWidth="3" />
      </g>
    )
  }
  if (slug.includes('osso')) {
    return (
      <g fill="#f3e6cf" stroke="#24362f" strokeWidth="3">
        <rect x="118" y="96" width="84" height="28" rx="14" />
        <circle cx="118" cy="100" r="16" />
        <circle cx="118" cy="122" r="16" />
        <circle cx="202" cy="100" r="16" />
        <circle cx="202" cy="122" r="16" />
      </g>
    )
  }
  if (slug.includes('bifinho')) {
    return (
      <g>
        <rect x="104" y="78" width="112" height="72" rx="10" fill="#c45c26" stroke="#24362f" strokeWidth="3" />
        <path d="M120 104h80M120 120h64" stroke="#f8e3c4" strokeWidth="4" />
      </g>
    )
  }
  return (
    <g>
      <path d="M108 70h104l16 96H92L108 70z" fill={slug.includes('gato') ? '#e7b23a' : '#d86a45'} stroke="#24362f" strokeWidth="3" />
      <rect x="124" y="98" width="72" height="28" rx="4" fill="#fff" />
    </g>
  )
}

function Acessorio({ slug }: { slug: string }) {
  if (slug.includes('peitoral')) {
    return (
      <g fill="none" stroke="#24362f" strokeWidth="8" strokeLinecap="round">
        <path d="M110 70h100" stroke="#3d6fad" />
        <path d="M118 70c-10 50 8 78 42 78s52-28 42-78" stroke="#3d6fad" />
        <path d="M160 78v70" stroke="#3d6fad" />
      </g>
    )
  }
  return (
    <g fill="none" stroke="#24362f" strokeWidth="10">
      <ellipse cx="160" cy="116" rx="70" ry="46" stroke="#3d6fad" />
      <circle cx="214" cy="96" r="8" fill="#f2c14e" stroke="#24362f" strokeWidth="3" />
    </g>
  )
}

function Higiene({ slug }: { slug: string }) {
  if (slug.includes('tapete')) {
    return (
      <g>
        <rect x="78" y="64" width="164" height="108" rx="8" fill="#f7f4ee" stroke="#24362f" strokeWidth="3" />
        <rect x="92" y="78" width="136" height="80" rx="4" fill="#d7efe8" />
      </g>
    )
  }
  return (
    <g>
      <path d="M126 58h68l22 28v86H104V86l22-28z" fill="#c9b6de" stroke="#24362f" strokeWidth="3" />
      <path d="M104 86h112" stroke="#24362f" strokeWidth="3" />
      <circle cx="146" cy="124" r="6" fill="#8a6aaa" />
      <circle cx="168" cy="136" r="6" fill="#8a6aaa" />
      <circle cx="186" cy="118" r="6" fill="#8a6aaa" />
    </g>
  )
}
