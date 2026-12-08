import { SiteHeader } from './SiteHeader'

export function LojaTopo({ atual }: { atual: 'loja' | 'produto' }) {
  return <SiteHeader current={atual === 'produto' ? 'loja' : 'loja'} />
}
