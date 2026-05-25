import { createServiceClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Building2, Users, Star, Gift, Calendar, Clock } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { PLANS } from '@/lib/types/database'

export default async function BusinessDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: myProfile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (myProfile?.role !== 'super_admin') redirect('/auth/login')

  const service = createServiceClient()

  const { data: biz } = await service
    .from('businesses')
    .select('*, profiles!owner_id(email, full_name, phone)')
    .eq('id', params.id)
    .single()

  if (!biz) redirect('/super-admin/dashboard')

  const { count: clientsCount } = await service
    .from('client_businesses').select('*', { count: 'exact', head: true }).eq('business_id', params.id)

  const { count: workersCount } = await service
    .from('business_workers').select('*', { count: 'exact', head: true }).eq('business_id', params.id).eq('is_active', true)

  const { count: stampsCount } = await service
    .from('stamps').select('*', { count: 'exact', head: true }).eq('business_id', params.id)

  const { count: redemptionsCount } = await service
    .from('redemptions').select('*', { count: 'exact', head: true }).eq('business_id', params.id)

  const { data: subs } = await service
    .from('subscriptions').select('*').eq('business_id', params.id).order('created_at', { ascending: false })

  const daysActive = differenceInDays(new Date(), new Date(biz.created_at))
  const owner = biz.profiles as any

  return (
    <div className="min-h-screen bg-[#FDF6F6]">
      <div className="sticky top-0 bg-[#4A2C2C] px-4 py-3 flex items-center gap-3">
        <Link href="/super-admin/dashboard" className="text-white/70 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-bold text-white">{biz.name}</h1>
          <p className="text-white/60 text-xs">Detalle de empresa</p>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 max-w-2xl mx-auto">
        {/* Estado y plan */}
        <div className="glow-card">
          <div className="flex items-center justify-between mb-3">
            <span className={`text-sm px-3 py-1 rounded-full font-medium ${
              biz.status === 'active' ? 'bg-green-100 text-green-700' :
              biz.status === 'trial' ? 'bg-blue-100 text-blue-700' :
              'bg-red-100 text-red-600'
            }`}>{biz.status}</span>
            <span className={`text-sm px-3 py-1 rounded-full font-medium ${
              biz.plan === 'annual' ? 'bg-[#C4A0A0] text-white' :
              biz.plan === 'monthly' ? 'bg-blue-100 text-blue-700' :
              'bg-[#F5E6E6] text-[#8B5E5E]'
            }`}>{PLANS[biz.plan as keyof typeof PLANS]?.name}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-[#9E8A8A] text-xs">Días activo</p>
              <p className="font-bold text-[#4A2C2C] text-xl">{daysActive}</p>
            </div>
            <div>
              <p className="text-[#9E8A8A] text-xs">Desde</p>
              <p className="font-medium text-[#4A2C2C]">
                {format(new Date(biz.created_at), 'dd MMM yyyy', { locale: es })}
              </p>
            </div>
            {biz.plan_expires_at && (
              <div>
                <p className="text-[#9E8A8A] text-xs">Vence plan</p>
                <p className="font-medium text-[#4A2C2C]">
                  {format(new Date(biz.plan_expires_at), 'dd MMM yyyy', { locale: es })}
                </p>
              </div>
            )}
            {biz.trial_ends_at && biz.plan === 'trial' && (
              <div>
                <p className="text-[#9E8A8A] text-xs">Trial vence</p>
                <p className="font-medium text-[#4A2C2C]">
                  {format(new Date(biz.trial_ends_at), 'dd MMM yyyy', { locale: es })}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Datos del dueño */}
        <div className="glow-card">
          <h3 className="font-semibold text-[#4A2C2C] mb-3">Propietario</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#9E8A8A]">Nombre</span>
              <span className="font-medium text-[#4A2C2C]">{owner?.full_name ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9E8A8A]">Email</span>
              <span className="font-medium text-[#4A2C2C]">{owner?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9E8A8A]">Código empresa</span>
              <span className="font-mono font-bold text-[#C4A0A0]">{biz.company_code}</span>
            </div>
          </div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Clientes', value: clientsCount ?? 0, max: biz.max_clients, icon: Users },
            { label: 'Trabajadores', value: workersCount ?? 0, max: biz.max_workers, icon: Building2 },
            { label: 'Sellos', value: (stampsCount ?? 0).toLocaleString(), icon: Star },
            { label: 'Canjes', value: (redemptionsCount ?? 0).toLocaleString(), icon: Gift },
          ].map(m => (
            <div key={m.label} className="glow-card">
              <div className="flex items-center gap-2 mb-1">
                <m.icon className="w-4 h-4 text-[#C4A0A0]" />
                <span className="text-xs text-[#9E8A8A]">{m.label}</span>
              </div>
              <p className="text-xl font-bold text-[#4A2C2C]">{m.value}</p>
              {m.max && <p className="text-xs text-[#9E8A8A]">límite: {m.max === 999 ? '∞' : m.max}</p>}
            </div>
          ))}
        </div>

        {/* Gestión de plan (super admin) */}
        <div className="glow-card">
          <h3 className="font-semibold text-[#4A2C2C] mb-3">Cambiar Plan</h3>
          <div className="grid grid-cols-3 gap-2">
            {(['trial', 'monthly', 'annual'] as const).map(plan => (
              <Link
                key={plan}
                href={`/super-admin/businesses/${params.id}/set-plan?plan=${plan}`}
                className={`py-2.5 rounded-xl text-center text-sm font-medium transition-all ${
                  biz.plan === plan
                    ? 'bg-[#C4A0A0] text-white'
                    : 'bg-[#F5E6E6] text-[#8B5E5E] hover:bg-[#EDD9D9]'
                }`}
              >
                {PLANS[plan].name}
              </Link>
            ))}
          </div>
        </div>

        {/* Toggle estado */}
        <Link
          href={`/super-admin/businesses/${params.id}/toggle`}
          className={`w-full py-3 rounded-2xl font-semibold text-center block transition-all ${
            biz.status === 'suspended'
              ? 'bg-green-100 text-green-700 hover:bg-green-200'
              : 'bg-red-50 text-red-500 hover:bg-red-100'
          }`}
        >
          {biz.status === 'suspended' ? '✓ Reactivar Empresa' : '✗ Suspender Empresa'}
        </Link>

        {/* Historial de suscripciones */}
        {subs && subs.length > 0 && (
          <div className="glow-card">
            <h3 className="font-semibold text-[#4A2C2C] mb-3">Historial de Pagos</h3>
            <div className="space-y-2">
              {subs.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-[#EDD9D9] last:border-0">
                  <div>
                    <p className="text-sm font-medium text-[#4A2C2C] capitalize">{s.plan}</p>
                    <p className="text-xs text-[#9E8A8A]">
                      {format(new Date(s.started_at), 'dd MMM yyyy', { locale: es })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#4A2C2C]">{s.amount} {s.currency}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      s.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
