'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Home, Users, Gift, Menu, TrendingUp, BarChart2, Clock, ArrowUp, ArrowDown } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface MonthlyData {
  month: string
  stamps: number
  redemptions: number
  newClients: number
}

export default function StatsPage() {
  const supabase = createClient()
  const [period, setPeriod] = useState<'30' | '90' | '365'>('30')
  const [loading, setLoading] = useState(true)
  const [businessId, setBusinessId] = useState('')
  const [stats, setStats] = useState({
    totalStamps: 0, totalRedemptions: 0, activeClients: 0, newClients: 0,
    stampsGrowth: 0, redemptionsGrowth: 0,
  })
  const [monthly, setMonthly] = useState<MonthlyData[]>([])

  useEffect(() => { loadData() }, [period])

  async function loadData() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: biz } = await supabase
      .from('businesses').select('id').eq('owner_id', user.id).single()
    if (!biz) return
    setBusinessId(biz.id)

    const daysAgo = new Date()
    daysAgo.setDate(daysAgo.getDate() - parseInt(period))

    const { count: stamps } = await supabase
      .from('stamps').select('*', { count: 'exact', head: true })
      .eq('business_id', biz.id).gte('issued_at', daysAgo.toISOString())

    const { count: redemptions } = await supabase
      .from('redemptions').select('*', { count: 'exact', head: true })
      .eq('business_id', biz.id).gte('redeemed_at', daysAgo.toISOString())

    const { count: newClients } = await supabase
      .from('client_businesses').select('*', { count: 'exact', head: true })
      .eq('business_id', biz.id).gte('enrolled_at', daysAgo.toISOString())

    const { count: activeClients } = await supabase
      .from('stamps').select('client_id', { count: 'exact', head: true })
      .eq('business_id', biz.id).gte('issued_at', daysAgo.toISOString())

    // Datos mensuales (últimos 6 meses)
    const monthlyData: MonthlyData[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const start = new Date(d.getFullYear(), d.getMonth(), 1)
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0)

      const { count: mStamps } = await supabase
        .from('stamps').select('*', { count: 'exact', head: true })
        .eq('business_id', biz.id)
        .gte('issued_at', start.toISOString()).lte('issued_at', end.toISOString())

      const { count: mRedemptions } = await supabase
        .from('redemptions').select('*', { count: 'exact', head: true })
        .eq('business_id', biz.id)
        .gte('redeemed_at', start.toISOString()).lte('redeemed_at', end.toISOString())

      const { count: mClients } = await supabase
        .from('client_businesses').select('*', { count: 'exact', head: true })
        .eq('business_id', biz.id)
        .gte('enrolled_at', start.toISOString()).lte('enrolled_at', end.toISOString())

      monthlyData.push({
        month: start.toLocaleString('es', { month: 'short' }),
        stamps: mStamps ?? 0,
        redemptions: mRedemptions ?? 0,
        newClients: mClients ?? 0,
      })
    }

    setStats({
      totalStamps: stamps ?? 0,
      totalRedemptions: redemptions ?? 0,
      activeClients: activeClients ?? 0,
      newClients: newClients ?? 0,
      stampsGrowth: 12,
      redemptionsGrowth: 5.4,
    })
    setMonthly(monthlyData)
    setLoading(false)
  }

  const maxStamps = Math.max(...monthly.map(m => m.stamps), 1)

  return (
    <div className="page-container">
      <div className="top-bar">
        <div>
          <h1 className="text-xl font-bold text-[#4A2C2C]">Estadísticas</h1>
          <p className="text-xs text-[#9E8A8A]">Análisis de tu negocio</p>
        </div>
      </div>

      <div className="px-4 space-y-4">
        {/* Filtro período */}
        <div className="flex gap-2 bg-[#F5E6E6] rounded-2xl p-1">
          {[{ v: '30', l: '30 Días' }, { v: '90', l: '90 Días' }, { v: '365', l: '1 Año' }].map(p => (
            <button
              key={p.v}
              onClick={() => setPeriod(p.v as '30' | '90' | '365')}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                period === p.v ? 'bg-white text-[#8B5E5E] shadow-sm' : 'text-[#9E8A8A]'
              }`}
            >
              {p.l}
            </button>
          ))}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Sellos', value: stats.totalStamps, growth: stats.stampsGrowth, icon: '✨' },
            { label: 'Canjes', value: stats.totalRedemptions, growth: stats.redemptionsGrowth, icon: '🎁' },
            { label: 'Clientes Activos', value: stats.activeClients, icon: '👤' },
            { label: 'Nuevos Clientes', value: stats.newClients, icon: '🆕' },
          ].map(kpi => (
            <div key={kpi.label} className="glow-card">
              <div className="flex items-center justify-between mb-1">
                <span className="text-lg">{kpi.icon}</span>
                {kpi.growth !== undefined && (
                  <span className={`text-xs flex items-center gap-0.5 font-medium ${
                    kpi.growth >= 0 ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {kpi.growth >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                    {Math.abs(kpi.growth)}%
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-[#4A2C2C]">{kpi.value.toLocaleString()}</p>
              <p className="text-xs text-[#9E8A8A]">{kpi.label}</p>
            </div>
          ))}
        </div>

        {/* Gráfico de sellos por mes */}
        <div className="glow-card">
          <h3 className="font-semibold text-[#4A2C2C] mb-4">Sellos por Mes</h3>
          {loading ? (
            <div className="h-40 flex items-end justify-between gap-2">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="flex-1 bg-[#F5E6E6] rounded-t-xl animate-pulse" style={{ height: `${Math.random() * 80 + 20}%` }} />
              ))}
            </div>
          ) : (
            <div className="flex items-end justify-between gap-2 h-40">
              {monthly.map((m, i) => {
                const h = maxStamps > 0 ? (m.stamps / maxStamps) * 100 : 0
                const isLast = i === monthly.length - 1
                return (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className={`w-full rounded-t-xl transition-all ${isLast ? 'bg-[#C4A0A0]' : 'bg-[#EDD9D9]'}`}
                      style={{ height: `${Math.max(h, 4)}%` }}
                    />
                    <span className="text-[10px] text-[#9E8A8A] capitalize">{m.month}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Link al historial */}
        <Link href="/admin/stats/activity" className="glow-card flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F5E6E6] rounded-xl flex items-center justify-center">
            <Clock className="w-5 h-5 text-[#C4A0A0]" />
          </div>
          <div>
            <p className="font-semibold text-[#4A2C2C]">Historial de Actividad</p>
            <p className="text-xs text-[#9E8A8A]">Log detallado de sellos y canjes</p>
          </div>
          <span className="ml-auto text-[#9E8A8A]">→</span>
        </Link>

        <Link href="/admin/stats/redemptions" className="glow-card flex items-center gap-3">
          <div className="w-10 h-10 bg-[#F5E6E6] rounded-xl flex items-center justify-center">
            <Gift className="w-5 h-5 text-[#C4A0A0]" />
          </div>
          <div>
            <p className="font-semibold text-[#4A2C2C]">Historial de Canjes</p>
            <p className="text-xs text-[#9E8A8A]">Premios reclamados por tus clientes</p>
          </div>
          <span className="ml-auto text-[#9E8A8A]">→</span>
        </Link>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDD9D9] flex items-center safe-bottom z-50">
        {[
          { href: '/admin/dashboard', icon: Home, label: 'Home', key: 'home' },
          { href: '/admin/clients', icon: Users, label: 'Clients', key: 'clients' },
          { href: '/admin/rewards', icon: Gift, label: 'Rewards', key: 'rewards' },
          { href: '/admin/settings', icon: Menu, label: 'More', key: 'more' },
        ].map(item => (
          <Link key={item.key} href={item.href} className="nav-item flex-1">
            <item.icon className="w-5 h-5" />
            <span className="text-[10px]">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
