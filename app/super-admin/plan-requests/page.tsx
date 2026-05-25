import { createServiceClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CheckCircle, XCircle, Clock, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { PLANS, type PlanKey } from '@/lib/types/database'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import SuperAdminReviewButtons from './ReviewButtons'

export default async function PlanRequestsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') redirect('/auth/login')

  const service = createServiceClient()

  const { data: requests } = await service
    .from('plan_change_requests')
    .select(`
      *,
      businesses(name, plan, company_code),
      profiles!requested_by(full_name, email)
    `)
    .order('status')
    .order('created_at', { ascending: false })

  const pending = (requests ?? []).filter((r: any) => r.status === 'pending')
  const processed = (requests ?? []).filter((r: any) => r.status !== 'pending')

  const planColors: Record<string, string> = {
    basic:   'bg-green-100 text-green-700',
    pro:     'bg-[#F5E6E6] text-[#8B5E5E]',
    premium: 'bg-yellow-100 text-yellow-700',
  }

  return (
    <div className="min-h-screen bg-[#0D0807]">
      {/* Top bar */}
      <div className="sticky top-0 bg-[#1a0f0e] px-4 py-3 flex items-center gap-3 border-b border-[rgba(196,160,160,0.1)]">
        <Link href="/super-admin/dashboard" className="text-[rgba(255,255,255,0.5)] hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="font-bold text-white text-base">Solicitudes de Plan</h1>
          <p className="text-xs text-[rgba(255,255,255,0.3)]">
            {pending.length} pendiente{pending.length !== 1 ? 's' : ''} · Solo tú puedes aprobar
          </p>
        </div>
        {pending.length > 0 && (
          <div className="ml-auto w-7 h-7 bg-[#C4A0A0] rounded-full flex items-center justify-center text-white text-xs font-bold">
            {pending.length}
          </div>
        )}
      </div>

      <div className="px-4 py-5 space-y-5 max-w-2xl mx-auto">

        {/* Pendientes */}
        {pending.length > 0 && (
          <div>
            <p className="text-xs text-[rgba(255,255,255,0.3)] uppercase tracking-widest mb-3">
              ⏳ Pendientes ({pending.length})
            </p>
            <div className="space-y-3">
              {pending.map((req: any) => (
                <div key={req.id} className="bg-[rgba(196,160,160,0.06)] border border-[rgba(196,160,160,0.15)] rounded-2xl p-4">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-bold text-white">{req.businesses?.name}</p>
                      <p className="text-xs text-[rgba(255,255,255,0.35)] mt-0.5">
                        {req.profiles?.email} · {req.businesses?.company_code}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-amber-900/30 border border-amber-500/20 rounded-full px-2.5 py-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span className="text-xs text-amber-300 font-medium">Pendiente</span>
                    </div>
                  </div>

                  {/* Plan change info */}
                  <div className="flex items-center gap-3 bg-[rgba(255,255,255,0.04)] rounded-xl p-3 mb-3">
                    <div className="text-center flex-1">
                      <p className="text-xs text-[rgba(255,255,255,0.3)] mb-1">Plan actual</p>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${planColors[req.current_plan] ?? ''}`}>
                        {PLANS[req.current_plan as PlanKey]?.emoji} {PLANS[req.current_plan as PlanKey]?.name}
                      </span>
                    </div>
                    <div className="text-[rgba(255,255,255,0.2)] text-lg">→</div>
                    <div className="text-center flex-1">
                      <p className="text-xs text-[rgba(255,255,255,0.3)] mb-1">Solicita</p>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${planColors[req.requested_plan] ?? ''}`}>
                        {PLANS[req.requested_plan as PlanKey]?.emoji} {PLANS[req.requested_plan as PlanKey]?.name}
                      </span>
                    </div>
                    <div className="text-center flex-1">
                      <p className="text-xs text-[rgba(255,255,255,0.3)] mb-1">Facturación</p>
                      <span className="text-xs text-[rgba(255,255,255,0.6)] font-medium capitalize">
                        {req.billing_type === 'annual' ? '📅 Anual' : '🗓️ Mensual'}
                      </span>
                    </div>
                  </div>

                  {/* Precio */}
                  <div className="flex items-center justify-between bg-[rgba(255,255,255,0.03)] rounded-xl px-3 py-2 mb-3">
                    <span className="text-xs text-[rgba(255,255,255,0.35)]">Monto a cobrar</span>
                    <span className="font-bold text-[#C4A0A0] text-base">
                      Bs. {req.billing_type === 'annual'
                        ? PLANS[req.requested_plan as PlanKey]?.price_annual_bob
                        : PLANS[req.requested_plan as PlanKey]?.price_bob
                      }
                      <span className="text-xs text-[rgba(255,255,255,0.3)] ml-1">
                        /{req.billing_type === 'annual' ? 'año' : 'mes'}
                      </span>
                    </span>
                  </div>

                  <p className="text-xs text-[rgba(255,255,255,0.2)] mb-3">
                    Solicitado: {format(new Date(req.created_at), "d 'de' MMMM 'a las' HH:mm", { locale: es })}
                  </p>

                  {/* Botones de acción — client component */}
                  <SuperAdminReviewButtons requestId={req.id} />
                </div>
              ))}
            </div>
          </div>
        )}

        {pending.length === 0 && (
          <div className="text-center py-12">
            <CheckCircle className="w-12 h-12 text-[#C4A0A0] mx-auto mb-3 opacity-40" />
            <p className="text-white font-medium">No hay solicitudes pendientes</p>
            <p className="text-xs text-[rgba(255,255,255,0.3)] mt-1">Cuando un admin solicite un cambio, aparecerá aquí.</p>
          </div>
        )}

        {/* Procesadas */}
        {processed.length > 0 && (
          <div>
            <p className="text-xs text-[rgba(255,255,255,0.3)] uppercase tracking-widest mb-3">
              Historial ({processed.length})
            </p>
            <div className="space-y-2">
              {processed.map((req: any) => (
                <div key={req.id} className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-xl p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-[rgba(255,255,255,0.7)]">{req.businesses?.name}</p>
                      <p className="text-xs text-[rgba(255,255,255,0.25)] mt-0.5">
                        {PLANS[req.current_plan as PlanKey]?.name} → {PLANS[req.requested_plan as PlanKey]?.name}
                        {' · '}{req.billing_type === 'annual' ? 'Anual' : 'Mensual'}
                      </p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${
                      req.status === 'approved'
                        ? 'bg-green-900/20 border-green-500/20 text-green-400'
                        : 'bg-red-900/20 border-red-500/20 text-red-400'
                    }`}>
                      {req.status === 'approved'
                        ? <><CheckCircle className="w-3 h-3" /> Aprobado</>
                        : <><XCircle className="w-3 h-3" /> Rechazado</>
                      }
                    </div>
                  </div>
                  {req.admin_notes && (
                    <p className="text-xs text-[rgba(255,255,255,0.25)] italic mt-2">"{req.admin_notes}"</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
