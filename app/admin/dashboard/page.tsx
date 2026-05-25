import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import {
  Users, Star, Gift, TrendingUp, Bell, ChevronRight,
  Calendar, AlertCircle, Home, BarChart2, Megaphone, Menu
} from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'

export default async function AdminDashboard({
  searchParams
}: {
  searchParams: { month?: string; year?: string }
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  // Obtener negocio del admin
  const { data: business } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', user.id)
    .single()

  if (!business) redirect('/auth/register')

  // Verificar estado del negocio
  const isTrialExpired = business.plan === 'trial' &&
    business.trial_ends_at &&
    new Date(business.trial_ends_at) < new Date()

  const trialDaysLeft = business.trial_ends_at
    ? differenceInDays(new Date(business.trial_ends_at), new Date())
    : 0

  // Mes seleccionado (filtro)
  const now = new Date()
  const selectedYear = parseInt(searchParams.year ?? String(now.getFullYear()))
  const selectedMonth = parseInt(searchParams.month ?? String(now.getMonth() + 1))

  // Estadísticas del mes via función RPC
  const { data: stats } = await supabase
    .rpc('get_business_stats', {
      p_business_id: business.id,
      p_year: selectedYear,
      p_month: selectedMonth,
    })

  // Total clientes
  const { count: totalClients } = await supabase
    .from('client_businesses')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', business.id)

  // Total sellos
  const { count: totalStamps } = await supabase
    .from('stamps')
    .select('*', { count: 'exact', head: true })
    .eq('business_id', business.id)

  // Clientes cerca del premio (>= 80% de sellos)
  const { data: template } = await supabase
    .from('loyalty_card_templates')
    .select('stamps_required')
    .eq('business_id', business.id)
    .eq('status', 'active')
    .single()

  const threshold = template ? Math.floor(template.stamps_required * 0.8) : 8

  const { data: nearReward } = await supabase
    .from('client_businesses')
    .select('client_id, current_stamps, profiles(full_name, avatar_url)')
    .eq('business_id', business.id)
    .gte('current_stamps', threshold)
    .lt('current_stamps', template?.stamps_required ?? 10)
    .order('current_stamps', { ascending: false })
    .limit(5)

  // Próximos cumpleaños (7 días)
  const { data: birthdays } = await supabase
    .from('client_businesses')
    .select('client_id, profiles(full_name, avatar_url, birth_date)')
    .eq('business_id', business.id)
    .not('profiles.birth_date', 'is', null)
    .limit(20)

  // Actividad reciente
  const { data: recentActivity } = await supabase
    .from('activity_log')
    .select('*')
    .eq('business_id', business.id)
    .order('created_at', { ascending: false })
    .limit(10)

  const s = stats as { stamps_count: number; redemptions_count: number; new_clients: number; active_clients: number } | null

  return (
    <div className="page-container">
      {/* Top Bar */}
      <div className="top-bar border-b border-[#EDD9D9]/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#C4A0A0] rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">G</span>
          </div>
          <span className="font-semibold text-[#4A2C2C]">GlowPass</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-[#F5E6E6]">
            <Bell className="w-5 h-5 text-[#9E8A8A]" />
          </button>
          <div className="w-9 h-9 bg-[#C4A0A0] rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-medium">
              {business.name.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-[#4A2C2C]">Panel de Control</h1>
          <p className="text-[#9E8A8A] text-sm">
            Bienvenido, {business.name}. Aquí tienes tu resumen.
          </p>
        </div>

        {/* Alerta de trial */}
        {business.plan === 'trial' && trialDaysLeft <= 7 && trialDaysLeft > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-amber-800 text-sm">
                Tu prueba termina en {trialDaysLeft} días
              </p>
              <p className="text-amber-600 text-xs mt-0.5">
                Actualiza tu plan para no perder el acceso.
              </p>
            </div>
            <Link href="/admin/settings/plan" className="text-amber-700 text-xs font-semibold">
              Ver planes
            </Link>
          </div>
        )}

        {isTrialExpired && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-red-800 text-sm">Prueba expirada</p>
              <p className="text-red-600 text-xs mt-0.5">Actualiza tu plan para continuar.</p>
            </div>
            <Link href="/admin/settings/plan" className="text-red-700 text-xs font-semibold">
              Actualizar
            </Link>
          </div>
        )}

        {/* Acciones rápidas */}
        <div className="grid grid-cols-3 gap-3">
          <Link href="/admin/clients/new" className="glow-btn-primary text-center py-3 text-sm font-medium rounded-2xl flex flex-col items-center gap-1">
            <Users className="w-5 h-5" />
            Nuevo Cliente
          </Link>
          <Link href="/admin/clients?action=stamp" className="glow-btn-secondary text-center py-3 text-sm font-medium rounded-2xl flex flex-col items-center gap-1">
            <Star className="w-5 h-5" />
            Asignar Sello
          </Link>
          <Link href="/admin/marketing" className="bg-white border border-[#EDD9D9] text-center py-3 text-sm font-medium rounded-2xl flex flex-col items-center gap-1 text-[#8B5E5E]">
            <Megaphone className="w-5 h-5" />
            Promoción
          </Link>
        </div>

        {/* Filtro por mes */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[-2, -1, 0].map(offset => {
            const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
            const m = d.getMonth() + 1
            const y = d.getFullYear()
            const isSelected = m === selectedMonth && y === selectedYear
            return (
              <Link
                key={offset}
                href={`/admin/dashboard?month=${m}&year=${y}`}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-[#C4A0A0] text-white'
                    : 'bg-[#F5E6E6] text-[#8B5E5E]'
                }`}
              >
                {format(d, 'MMM yyyy', { locale: es })}
              </Link>
            )
          })}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="glow-card">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-[#C4A0A0]" />
              <span className="text-xs text-[#9E8A8A]">Clientes Totales</span>
            </div>
            <p className="text-2xl font-bold text-[#4A2C2C]">
              {(totalClients ?? 0).toLocaleString()}
            </p>
            {s && (
              <p className="text-xs text-green-600 mt-1">+{s.new_clients} este mes</p>
            )}
          </div>

          <div className="glow-card">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-4 h-4 text-[#C4A0A0]" />
              <span className="text-xs text-[#9E8A8A]">Sellos Entregados</span>
            </div>
            <p className="text-2xl font-bold text-[#4A2C2C]">
              {(totalStamps ?? 0).toLocaleString()}
            </p>
            {s && (
              <p className="text-xs text-[#9E8A8A] mt-1">{s.stamps_count} este mes</p>
            )}
          </div>

          <div className="glow-card">
            <div className="flex items-center gap-2 mb-2">
              <Gift className="w-4 h-4 text-[#C4A0A0]" />
              <span className="text-xs text-[#9E8A8A]">Canjes del Mes</span>
            </div>
            <p className="text-2xl font-bold text-[#4A2C2C]">
              {s?.redemptions_count ?? 0}
            </p>
          </div>

          <div className="glow-card">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-[#C4A0A0]" />
              <span className="text-xs text-[#9E8A8A]">Clientes Activos</span>
            </div>
            <p className="text-2xl font-bold text-[#4A2C2C]">
              {s?.active_clients ?? 0}
            </p>
          </div>
        </div>

        {/* Clientes cerca del premio */}
        {nearReward && nearReward.length > 0 && (
          <div className="glow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-[#4A2C2C]">Clientes cerca de Premio</h3>
              <Link href="/admin/clients" className="text-xs text-[#C4A0A0]">Ver todos</Link>
            </div>
            <div className="space-y-3">
              {nearReward.map((c: any) => (
                <div key={c.client_id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-[#C4A0A0] rounded-full flex items-center justify-center text-white text-xs font-medium">
                      {(c.profiles?.full_name ?? 'U').slice(0, 1)}
                    </div>
                    <span className="text-sm font-medium text-[#4A2C2C]">
                      {c.profiles?.full_name ?? 'Cliente'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-[#C4A0A0]">
                      {c.current_stamps}/{template?.stamps_required ?? 10}
                    </span>
                    <div className="w-20 bg-[#F5E6E6] rounded-full h-1.5 mt-1">
                      <div
                        className="bg-[#C4A0A0] h-1.5 rounded-full"
                        style={{ width: `${(c.current_stamps / (template?.stamps_required ?? 10)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actividad reciente */}
        {recentActivity && recentActivity.length > 0 && (
          <div className="glow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-[#4A2C2C]">Actividad Reciente</h3>
              <Link href="/admin/stats/activity" className="text-xs text-[#C4A0A0]">Ver todo</Link>
            </div>
            <div className="space-y-3">
              {recentActivity.slice(0, 5).map((a: any) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-[#F5E6E6] rounded-xl flex items-center justify-center shrink-0">
                    {a.action === 'stamp_issued' ? (
                      <Star className="w-4 h-4 text-[#C4A0A0]" />
                    ) : a.action === 'reward_redeemed' ? (
                      <Gift className="w-4 h-4 text-[#C4A0A0]" />
                    ) : (
                      <Users className="w-4 h-4 text-[#C4A0A0]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#4A2C2C] capitalize">
                      {a.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs text-[#9E8A8A]">
                      {format(new Date(a.created_at), 'HH:mm - dd MMM', { locale: es })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tiempo de uso */}
        <div className="glow-card bg-[#4A2C2C] text-white">
          <p className="text-xs text-white/60 mb-1">En funcionamiento desde</p>
          <p className="text-lg font-bold">
            {format(new Date(business.created_at), "d 'de' MMMM 'de' yyyy", { locale: es })}
          </p>
          <p className="text-2xl font-bold text-[#C4A0A0] mt-1">
            {differenceInDays(new Date(), new Date(business.created_at))} días
          </p>
          <Link
            href="/admin/stats"
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium bg-white/10 hover:bg-white/20 rounded-full px-4 py-2 transition-all"
          >
            Ver Estadísticas <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Bottom Nav */}
      <AdminBottomNav active="home" />
    </div>
  )
}

function AdminBottomNav({ active }: { active: string }) {
  const items = [
    { href: '/admin/dashboard', icon: Home, label: 'Home', key: 'home' },
    { href: '/admin/clients', icon: Users, label: 'Clients', key: 'clients' },
    { href: '/admin/rewards', icon: Gift, label: 'Rewards', key: 'rewards' },
    { href: '/admin/settings', icon: Menu, label: 'More', key: 'more' },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDD9D9] flex items-center safe-bottom z-50">
      {items.map(item => (
        <Link
          key={item.key}
          href={item.href}
          className={`nav-item flex-1 ${active === item.key ? 'active' : ''}`}
        >
          <item.icon className="w-5 h-5" />
          <span className="text-[10px]">{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}
