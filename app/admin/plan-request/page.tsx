'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Clock, XCircle, AlertCircle, ChevronRight, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { PLANS, type PlanKey } from '@/lib/types/database'

interface PlanRequest {
  id: string
  status: string
  current_plan: string
  requested_plan: string
  billing_type: string
  admin_notes: string | null
  created_at: string
  reviewed_at: string | null
}

export default function PlanRequestPage() {
  const supabase = createClient()
  const router = useRouter()

  const [business, setBusiness] = useState<any>(null)
  const [requests, setRequests] = useState<PlanRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [selectedPlan, setSelectedPlan] = useState<PlanKey | null>(null)
  const [billingType, setBillingType] = useState<'monthly' | 'annual'>('monthly')
  const [hasPending, setHasPending] = useState(false)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: biz } = await supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', user.id)
      .single()

    if (biz) setBusiness(biz)

    const { data: reqs } = await supabase
      .from('plan_change_requests')
      .select('*')
      .eq('business_id', biz?.id)
      .order('created_at', { ascending: false })

    if (reqs) {
      setRequests(reqs)
      setHasPending(reqs.some((r: PlanRequest) => r.status === 'pending'))
    }
    setLoading(false)
  }

  async function submitRequest() {
    if (!selectedPlan || !business) return
    setSubmitting(true)
    try {
      const { data, error } = await supabase
        .rpc('request_plan_change', {
          p_business_id: business.id,
          p_requested_plan: selectedPlan,
          p_billing_type: billingType,
        })

      if (error) throw error
      if (data?.error) throw new Error(data.error)

      toast.success('✅ Solicitud enviada. Te notificaremos cuando sea revisada.')
      setSelectedPlan(null)
      loadData()
    } catch (err: any) {
      toast.error(err.message ?? 'Error al enviar solicitud')
    } finally {
      setSubmitting(false)
    }
  }

  const planKeys = Object.keys(PLANS) as PlanKey[]

  const statusConfig = {
    pending:  { icon: Clock,        color: 'text-amber-500',  bg: 'bg-amber-50',  border: 'border-amber-200',  label: 'Pendiente de revisión' },
    approved: { icon: CheckCircle2, color: 'text-green-600',  bg: 'bg-green-50',  border: 'border-green-200',  label: 'Aprobado' },
    rejected: { icon: XCircle,      color: 'text-red-500',    bg: 'bg-red-50',    border: 'border-red-200',    label: 'Rechazado' },
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="top-bar">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="text-[#9E8A8A]">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#4A2C2C]">Cambiar Plan</h1>
            <p className="text-xs text-[#9E8A8A]">
              Plan actual: <span className="font-semibold text-[#C4A0A0]">
                {business ? PLANS[business.plan as PlanKey]?.name : '—'}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-5 pb-8">

        {/* Aviso: solo super admin aprueba */}
        <div className="bg-[#F5E6E6] border border-[#EDD9D9] rounded-2xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#C4A0A0] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#4A2C2C] text-sm">¿Cómo funciona?</p>
            <p className="text-xs text-[#9E8A8A] mt-1 leading-relaxed">
              Selecciona el plan que deseas y envía la solicitud. El equipo de GlowPass la revisará
              y activará tu nuevo plan. Recibirás una notificación cuando esté listo.
            </p>
          </div>
        </div>

        {/* Solicitud pendiente activa */}
        {hasPending && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="font-semibold text-amber-800 text-sm">Tienes una solicitud pendiente</p>
              <p className="text-xs text-amber-600 mt-0.5">
                Espera a que sea revisada antes de enviar otra.
              </p>
            </div>
          </div>
        )}

        {/* Selector facturación */}
        {!hasPending && (
          <>
            <div className="flex gap-2 bg-[#F5E6E6] rounded-2xl p-1">
              <button
                onClick={() => setBillingType('monthly')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  billingType === 'monthly' ? 'bg-white text-[#8B5E5E] shadow-sm' : 'text-[#9E8A8A]'
                }`}
              >
                Mensual
              </button>
              <button
                onClick={() => setBillingType('annual')}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all relative ${
                  billingType === 'annual' ? 'bg-white text-[#8B5E5E] shadow-sm' : 'text-[#9E8A8A]'
                }`}
              >
                Anual
                <span className="absolute -top-1 -right-1 bg-green-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                  -17%
                </span>
              </button>
            </div>

            {/* Annual bonus banner */}
            {billingType === 'annual' && (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-3 flex items-center gap-3">
                <span className="text-xl">🎁</span>
                <p className="text-sm text-green-700 font-medium">
                  Pago anual = 10 meses + <strong>2 meses gratis</strong>
                </p>
              </div>
            )}

            {/* Tarjetas de planes */}
            <div className="space-y-3">
              {planKeys.map(key => {
                const plan = PLANS[key]
                const isCurrent = business?.plan === key
                const isSelected = selectedPlan === key
                const monthlyPrice = billingType === 'annual'
                  ? Math.round(plan.price_annual_bob / 12)
                  : plan.price_bob
                const totalPrice = billingType === 'annual'
                  ? plan.price_annual_bob
                  : plan.price_bob

                return (
                  <button
                    key={key}
                    onClick={() => !isCurrent && setSelectedPlan(key)}
                    disabled={isCurrent}
                    className={`w-full text-left rounded-2xl border-2 p-4 transition-all ${
                      isCurrent
                        ? 'border-[#EDD9D9] bg-[#FAF5F4] opacity-60 cursor-default'
                        : isSelected
                        ? 'border-[#C4A0A0] bg-[#FDF8F8] shadow-md'
                        : 'border-[#EDD9D9] bg-white hover:border-[#C4A0A0]/50'
                    } ${plan.highlight && !isCurrent ? 'ring-1 ring-[#C4A0A0]/30' : ''}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl">{plan.emoji}</span>
                        <span className="font-bold text-[#4A2C2C]">{plan.name}</span>
                        {plan.highlight && (
                          <span className="bg-[#C4A0A0] text-white text-[9px] px-2 py-0.5 rounded-full font-bold tracking-wide">
                            MÁS VENDIDO
                          </span>
                        )}
                        {isCurrent && (
                          <span className="bg-[#F5E6E6] text-[#8B5E5E] text-[9px] px-2 py-0.5 rounded-full font-bold">
                            PLAN ACTUAL
                          </span>
                        )}
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected ? 'border-[#C4A0A0] bg-[#C4A0A0]' : 'border-[#EDD9D9]'
                      }`}>
                        {isSelected && <span className="text-white text-xs">✓</span>}
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="font-bold text-[#4A2C2C] text-2xl">Bs. {monthlyPrice}</span>
                      <span className="text-[#9E8A8A] text-xs">/mes</span>
                      {billingType === 'annual' && (
                        <span className="text-green-600 text-xs ml-2">= Bs. {totalPrice}/año</span>
                      )}
                    </div>

                    <ul className="space-y-1">
                      {plan.features.slice(0, 3).map(f => (
                        <li key={f} className="flex items-center gap-2 text-xs text-[#9E8A8A]">
                          <CheckCircle2 className="w-3 h-3 text-[#C4A0A0] shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </button>
                )
              })}
            </div>

            {/* Botón solicitar */}
            {selectedPlan && (
              <div className="sticky bottom-20 bg-[#FDF5F4]/90 backdrop-blur-sm -mx-4 px-4 py-3 border-t border-[#EDD9D9]">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-xs text-[#9E8A8A]">Solicitando cambio a</p>
                    <p className="font-bold text-[#4A2C2C]">
                      {PLANS[selectedPlan].emoji} Plan {PLANS[selectedPlan].name} · {billingType === 'annual' ? 'Anual' : 'Mensual'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#C4A0A0] text-lg">
                      Bs. {billingType === 'annual' ? PLANS[selectedPlan].price_annual_bob : PLANS[selectedPlan].price_bob}
                    </p>
                    <p className="text-xs text-[#9E8A8A]">
                      {billingType === 'annual' ? '/año' : '/mes'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={submitRequest}
                  disabled={submitting}
                  className="glow-btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting
                    ? <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    : <><Sparkles className="w-4 h-4" /> Enviar Solicitud</>
                  }
                </button>
              </div>
            )}
          </>
        )}

        {/* Historial de solicitudes */}
        {requests.length > 0 && (
          <div>
            <h3 className="font-semibold text-[#4A2C2C] mb-3">Historial de solicitudes</h3>
            <div className="space-y-3">
              {requests.map(req => {
                const cfg = statusConfig[req.status as keyof typeof statusConfig] ?? statusConfig.pending
                const Icon = cfg.icon
                return (
                  <div key={req.id} className={`rounded-2xl border p-4 ${cfg.bg} ${cfg.border}`}>
                    <div className="flex items-start gap-3">
                      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.color}`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-[#4A2C2C] text-sm">
                            {PLANS[req.requested_plan as PlanKey]?.emoji} Plan {PLANS[req.requested_plan as PlanKey]?.name}
                            {' · '}{req.billing_type === 'annual' ? 'Anual' : 'Mensual'}
                          </p>
                          <span className={`text-xs font-semibold ${cfg.color}`}>{cfg.label}</span>
                        </div>
                        <p className="text-xs text-[#9E8A8A] mt-1">
                          Solicitado: {new Date(req.created_at).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                        {req.admin_notes && (
                          <p className="text-xs text-[#4A2C2C] mt-2 bg-white/60 rounded-xl px-3 py-2 italic">
                            "{req.admin_notes}"
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Info 30 días gratis */}
        <div className="glow-card text-center">
          <p className="text-2xl mb-2">🚀</p>
          <p className="font-semibold text-[#4A2C2C] text-sm">Oferta de Lanzamiento</p>
          <p className="text-xs text-[#9E8A8A] mt-1 leading-relaxed">
            30 días gratis + 2 meses al 50% para nuevos planes.<br />
            Mes a mes · Sin contrato · Sin riesgo.
          </p>
        </div>
      </div>
    </div>
  )
}
