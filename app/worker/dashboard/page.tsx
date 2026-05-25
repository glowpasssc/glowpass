'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { QrCode, Star, Users, History, Sparkles, LogOut, Search } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Business {
  id: string
  name: string
  logo_url: string | null
  primary_color: string
  stamp_icon: string
}

export default function WorkerDashboard() {
  const supabase = createClient()
  const router = useRouter()
  const [business, setBusiness] = useState<Business | null>(null)
  const [workerName, setWorkerName] = useState('')
  const [todayStamps, setTodayStamps] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/auth/login'); return }

    const { data: profile } = await supabase
      .from('profiles').select('full_name, role').eq('id', user.id).single()

    setWorkerName(profile?.full_name ?? 'Trabajador')

    const { data: bw } = await supabase
      .from('business_workers')
      .select('business_id')
      .eq('worker_id', user.id)
      .eq('is_active', true)
      .single()

    if (!bw) { toast.error('No estás asignado a ningún negocio'); setLoading(false); return }

    const { data: biz } = await supabase
      .from('businesses')
      .select('id, name, logo_url, primary_color, stamp_icon')
      .eq('id', bw.business_id)
      .single()

    setBusiness(biz as Business)

    // Sellos de hoy
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const { count } = await supabase
      .from('stamps')
      .select('*', { count: 'exact', head: true })
      .eq('issued_by', user.id)
      .gte('issued_at', today.toISOString())

    setTodayStamps(count ?? 0)
    setLoading(false)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  if (loading) return (
    <div className="min-h-screen bg-[#FDF6F6] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#C4A0A0] border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="min-h-screen bg-[#FDF6F6]">
      {/* Header */}
      <div className="bg-[#4A2C2C] px-4 pt-10 pb-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-4 w-32 h-32 bg-[#C4A0A0] rounded-full" />
          <div className="absolute bottom-0 left-8 w-20 h-20 bg-[#C4A0A0] rounded-full" />
        </div>
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-[#C4A0A0] rounded-xl flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-white font-semibold">{business?.name ?? 'GlowPass'}</span>
            </div>
            <button onClick={handleLogout} className="text-white/60 hover:text-white">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
          <p className="text-white/60 text-sm">Bienvenido,</p>
          <h1 className="text-2xl font-bold text-white">{workerName} 👋</h1>
          <p className="text-[#C4A0A0] text-sm mt-1">{todayStamps} sellos asignados hoy</p>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-10">
        {/* Acciones principales */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/worker/scan"
            className="bg-[#C4A0A0] rounded-2xl p-5 flex flex-col items-center gap-3 shadow-md active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <QrCode className="w-7 h-7 text-white" />
            </div>
            <span className="text-white font-bold text-center">Escanear QR</span>
            <span className="text-white/70 text-xs text-center">Asignar sello por QR</span>
          </Link>

          <Link
            href="/worker/clients"
            className="bg-white rounded-2xl p-5 flex flex-col items-center gap-3 shadow-sm border border-[#EDD9D9] active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 bg-[#F5E6E6] rounded-xl flex items-center justify-center">
              <Search className="w-7 h-7 text-[#C4A0A0]" />
            </div>
            <span className="text-[#4A2C2C] font-bold text-center">Buscar Cliente</span>
            <span className="text-[#9E8A8A] text-xs text-center">Por nombre o teléfono</span>
          </Link>
        </div>

        {/* Stats del día */}
        <div className="glow-card">
          <h3 className="font-semibold text-[#4A2C2C] mb-3">Tu actividad de hoy</h3>
          <div className="flex items-center justify-between">
            <div className="text-center flex-1">
              <p className="text-3xl font-bold text-[#C4A0A0]">{todayStamps}</p>
              <p className="text-xs text-[#9E8A8A]">Sellos</p>
            </div>
            <div className="w-px h-10 bg-[#EDD9D9]" />
            <div className="text-center flex-1">
              <p className="text-3xl font-bold text-[#C4A0A0]">—</p>
              <p className="text-xs text-[#9E8A8A]">Canjes</p>
            </div>
          </div>
        </div>

        {/* Historial */}
        <Link href="/worker/history" className="glow-card flex items-center gap-4">
          <div className="w-10 h-10 bg-[#F5E6E6] rounded-xl flex items-center justify-center">
            <History className="w-5 h-5 text-[#C4A0A0]" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-[#4A2C2C]">Ver Historial</p>
            <p className="text-xs text-[#9E8A8A]">Sellos y canjes registrados por ti</p>
          </div>
          <span className="text-[#9E8A8A]">→</span>
        </Link>
      </div>
    </div>
  )
}
