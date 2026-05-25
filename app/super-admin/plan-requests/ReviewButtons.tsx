'use client'

import { useState } from 'react'
import { CheckCircle, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

export default function SuperAdminReviewButtons({ requestId }: { requestId: string }) {
  const supabase = createClient()
  const router = useRouter()
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)
  const [showNotes, setShowNotes] = useState(false)
  const [notes, setNotes] = useState('')
  const [pendingAction, setPendingAction] = useState<'approve' | 'reject' | null>(null)

  async function handleAction(action: 'approve' | 'reject') {
    setLoading(action)
    try {
      const { data, error } = await supabase.rpc('superadmin_review_plan_request', {
        p_request_id: requestId,
        p_action: action,
        p_notes: notes || null,
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)

      toast.success(action === 'approve' ? '✅ Plan aprobado y activado' : '❌ Solicitud rechazada')
      setShowNotes(false)
      setNotes('')
      router.refresh()
    } catch (err: any) {
      toast.error(err.message ?? 'Error al procesar')
    } finally {
      setLoading(null)
    }
  }

  function startAction(action: 'approve' | 'reject') {
    setPendingAction(action)
    setShowNotes(true)
  }

  return (
    <>
      {!showNotes ? (
        <div className="flex gap-2">
          <button
            onClick={() => startAction('reject')}
            disabled={!!loading}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold
              bg-[rgba(196,84,84,0.1)] text-red-400 border border-[rgba(196,84,84,0.15)]
              hover:bg-[rgba(196,84,84,0.2)] transition-all disabled:opacity-40"
          >
            <XCircle className="w-4 h-4" />
            Rechazar
          </button>
          <button
            onClick={() => startAction('approve')}
            disabled={!!loading}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold
              bg-[rgba(107,158,107,0.15)] text-green-400 border border-[rgba(107,158,107,0.2)]
              hover:bg-[rgba(107,158,107,0.25)] transition-all disabled:opacity-40"
          >
            <CheckCircle className="w-4 h-4" />
            Aprobar
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[rgba(255,255,255,0.4)] mb-1.5">
              Nota para el admin (opcional)
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={
                pendingAction === 'approve'
                  ? 'Ej: Plan activado. Ya puedes usar todas las funciones.'
                  : 'Ej: Pendiente de verificar el pago. Contáctanos.'
              }
              rows={2}
              className="w-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)]
                rounded-xl px-3 py-2.5 text-sm text-white placeholder-[rgba(255,255,255,0.2)]
                focus:outline-none focus:border-[rgba(196,160,160,0.4)] resize-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setShowNotes(false); setPendingAction(null); setNotes('') }}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-[rgba(255,255,255,0.4)]
                bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.08)] transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={() => pendingAction && handleAction(pendingAction)}
              disabled={!!loading}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-40 ${
                pendingAction === 'approve'
                  ? 'bg-[rgba(107,158,107,0.2)] text-green-400 border border-[rgba(107,158,107,0.25)]'
                  : 'bg-[rgba(196,84,84,0.12)] text-red-400 border border-[rgba(196,84,84,0.2)]'
              }`}
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
              ) : (
                <>
                  {pendingAction === 'approve' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  Confirmar {pendingAction === 'approve' ? 'Aprobación' : 'Rechazo'}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
