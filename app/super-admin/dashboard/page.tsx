import { createClient, createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Building2, Users, TrendingUp, CheckCircle, XCircle, Clock, LogOut, Bell } from 'lucide-react'
import { differenceInDays } from 'date-fns'
import { PLANS, type PlanKey } from '@/lib/types/database'

export default async function SuperAdminDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') redirect('/auth/login')

  const service = createServiceClient()

  const { data: businesses } = await service
    .from('businesses')
    .select('id,name,status,plan,created_at,trial_ends_at,plan_expires_at,company_code,profiles!owner_id(email,full_name)')
    .order('created_at', { ascending: false })

  const { count: totalBusinesses } = await service.from('businesses').select('*',{count:'exact',head:true})
  const { count: activeBusinesses } = await service.from('businesses').select('*',{count:'exact',head:true}).eq('status','active')
  const { count: totalClients } = await service.from('profiles').select('*',{count:'exact',head:true}).eq('role','client')
  const { count: totalStamps } = await service.from('stamps').select('*',{count:'exact',head:true})

  // Solicitudes pendientes de plan
  const { data: pendingRequests } = await service
    .from('plan_change_requests')
    .select('id,requested_plan,billing_type,created_at,businesses(name),profiles!requested_by(email)')
    .eq('status','pending')
    .order('created_at', { ascending: false })

  const pendingCount = pendingRequests?.length ?? 0

  const statusColors: Record<string, string> = {
    active:'bg-green-100 text-green-700', trial:'bg-blue-100 text-blue-700',
    suspended:'bg-red-100 text-red-600', inactive:'bg-gray-100 text-gray-600',
  }
  const planColors: Record<string, string> = {
    basic:'bg-green-50 text-green-700', pro:'bg-[#F5E6E6] text-[#8B5E5E]',
    premium:'bg-yellow-50 text-yellow-700',
  }

  return (
    <div className="min-h-screen bg-[#0D0807]">
      <div className="sticky top-0 bg-[#1a0f0e] px-4 py-3 flex items-center justify-between border-b border-[rgba(196,160,160,0.1)]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-[#C4A0A0] rounded-lg flex items-center justify-center text-white text-xs font-bold">G</div>
          <span className="font-bold text-white text-sm">GlowPass</span>
          <span className="text-[10px] bg-[rgba(196,160,160,0.15)] border border-[rgba(196,160,160,0.2)] text-[#C4A0A0] px-2 py-0.5 rounded-full">SUPER ADMIN</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Notificación solicitudes */}
          <Link href="/super-admin/plan-requests" className="relative">
            <Bell className="w-5 h-5 text-[rgba(255,255,255,0.5)]" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C4A0A0] rounded-full flex items-center justify-center text-[9px] font-bold text-white">{pendingCount}</span>
            )}
          </Link>
          <Link href="/auth/login" className="text-[rgba(255,255,255,0.4)] hover:text-white"><LogOut className="w-5 h-5" /></Link>
        </div>
      </div>

      <div className="px-4 py-5 space-y-5 max-w-2xl mx-auto">
        <div>
          <h1 className="text-xl font-bold text-white">Panel Super Admin</h1>
          <p className="text-xs text-[rgba(255,255,255,0.3)]">Control total de GlowPass</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label:'Empresas', value:totalBusinesses??0, icon:'🏢' },
            { label:'Activas', value:activeBusinesses??0, icon:'✅' },
            { label:'Clientes', value:(totalClients??0).toLocaleString(), icon:'👥' },
            { label:'Sellos', value:(totalStamps??0).toLocaleString(), icon:'⭐' },
          ].map(k => (
            <div key={k.label} className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] rounded-2xl p-4">
              <div className="text-lg mb-1">{k.icon}</div>
              <p className="text-xl font-bold text-white">{k.value}</p>
              <p className="text-xs text-[rgba(255,255,255,0.3)]">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Banner solicitudes pendientes */}
        {pendingCount > 0 && (
          <Link href="/super-admin/plan-requests" className="block bg-[rgba(196,160,160,0.08)] border border-[rgba(196,160,160,0.2)] rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#C4A0A0] rounded-xl flex items-center justify-center text-white font-bold text-lg">{pendingCount}</div>
              <div className="flex-1">
                <p className="font-bold text-white text-sm">Solicitudes de cambio de plan</p>
                <p className="text-xs text-[rgba(255,255,255,0.4)] mt-0.5">Requieren tu aprobación</p>
              </div>
              <span className="text-[#C4A0A0] text-sm">→</span>
            </div>
            {pendingRequests?.slice(0,2).map((r: any) => (
              <div key={r.id} className="mt-3 bg-[rgba(255,255,255,0.04)] rounded-xl px-3 py-2 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-white">{r.businesses?.name}</p>
                  <p className="text-[10px] text-[rgba(255,255,255,0.3)]">{r.profiles?.email}</p>
                </div>
                <div className="text-right">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${planColors[r.requested_plan] ?? ''}`}>
                    {PLANS[r.requested_plan as PlanKey]?.emoji} {PLANS[r.requested_plan as PlanKey]?.name}
                  </span>
                  <p className="text-[10px] text-[rgba(255,255,255,0.25)] mt-0.5">{r.billing_type === 'annual' ? 'Anual' : 'Mensual'}</p>
                </div>
              </div>
            ))}
          </Link>
        )}

        {/* Lista empresas */}
        <div>
          <p className="text-xs text-[rgba(255,255,255,0.3)] uppercase tracking-widest mb-3">Empresas</p>
          <div className="space-y-3">
            {(businesses??[]).map((biz: any) => {
              const daysActive = differenceInDays(new Date(), new Date(biz.created_at))
              const expiryDate = biz.plan_expires_at ? new Date(biz.plan_expires_at) : biz.trial_ends_at ? new Date(biz.trial_ends_at) : null
              const daysLeft = expiryDate ? differenceInDays(expiryDate, new Date()) : null
              const owner = biz.profiles as any
              const planInfo = PLANS[biz.plan as PlanKey]
              return (
                <div key={biz.id} className="bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.06)] rounded-2xl p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-white truncate">{biz.name}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${statusColors[biz.status]??''}`}>{biz.status}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${planColors[biz.plan]??''}`}>{planInfo?.emoji} {planInfo?.name}</span>
                      </div>
                      <p className="text-[10px] text-[rgba(255,255,255,0.3)] mt-0.5">{owner?.email} · {biz.company_code}</p>
                      <p className="text-[10px] text-[rgba(255,255,255,0.2)] mt-0.5">
                        {daysActive} días activo
                        {daysLeft !== null && daysLeft <= 7 && <span className="text-amber-400 ml-1">· Vence en {daysLeft}d</span>}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Link href={`/super-admin/businesses/${biz.id}`} className="flex-1 text-center text-xs py-2 bg-[rgba(255,255,255,0.06)] text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.1)] rounded-xl font-medium transition-all">Ver detalles</Link>
                    <Link href={`/super-admin/businesses/${biz.id}/toggle`} className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${(biz.status==='active'||biz.status==='trial') ? 'bg-[rgba(196,84,84,0.1)] text-red-400 hover:bg-[rgba(196,84,84,0.2)]' : 'bg-[rgba(107,158,107,0.1)] text-green-400 hover:bg-[rgba(107,158,107,0.2)]'}`}>
                      {(biz.status==='active'||biz.status==='trial') ? 'Suspender' : 'Activar'}
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
