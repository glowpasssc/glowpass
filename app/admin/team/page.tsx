'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, UserPlus, Search, MoreVertical, UserCheck, UserX, Clock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Worker {
  id: string
  worker_id: string
  is_active: boolean
  invited_at: string
  joined_at: string | null
  profiles: {
    full_name: string
    email: string
    avatar_url: string | null
  }
}

export default function TeamPage() {
  const supabase = createClient()
  const router = useRouter()
  const [workers, setWorkers] = useState<Worker[]>([])
  const [businessId, setBusinessId] = useState('')
  const [companyCode, setCompanyCode] = useState('')
  const [maxWorkers, setMaxWorkers] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: biz } = await supabase
      .from('businesses')
      .select('id, company_code, max_workers, plan')
      .eq('owner_id', user.id)
      .single()

    if (!biz) return
    setBusinessId(biz.id)
    setCompanyCode(biz.company_code)
    setMaxWorkers(biz.max_workers)

    const { data } = await supabase
      .from('business_workers')
      .select('id, worker_id, is_active, invited_at, joined_at, profiles(full_name, email, avatar_url)')
      .eq('business_id', biz.id)
      .order('invited_at', { ascending: false })

    if (data) setWorkers(data as unknown as Worker[])
    setLoading(false)
  }

  async function inviteWorker(e: React.FormEvent) {
    e.preventDefault()
    // Crear cuenta para el trabajador si no existe, o vincular existente
    try {
      // Buscar si ya existe el usuario
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', inviteEmail)
        .single()

      if (existingProfile) {
        // Vincular al negocio
        const { error } = await supabase
          .from('business_workers')
          .upsert({
            business_id: businessId,
            worker_id: existingProfile.id,
            is_active: true,
          })
        if (error) throw error
        toast.success('Trabajador vinculado al negocio')
      } else {
        toast.info(`Comparte el código ${companyCode} con ${inviteName} para que se registre como trabajador`)
      }

      setShowInvite(false)
      setInviteEmail('')
      setInviteName('')
      loadData()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Error al invitar')
    }
  }

  async function toggleWorker(workerId: string, isActive: boolean) {
    await supabase
      .from('business_workers')
      .update({ is_active: !isActive })
      .eq('worker_id', workerId)
      .eq('business_id', businessId)
    toast.success(isActive ? 'Trabajador desactivado' : 'Trabajador reactivado')
    loadData()
  }

  const planLimit = maxWorkers === 999 ? '∞' : maxWorkers
  const activeWorkers = workers.filter(w => w.is_active).length

  return (
    <div className="page-container">
      <div className="top-bar">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="text-[#9E8A8A]">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#4A2C2C]">Tu Equipo</h1>
            <p className="text-xs text-[#9E8A8A]">{activeWorkers}/{planLimit} trabajadores activos</p>
          </div>
        </div>
        {(maxWorkers === 999 || activeWorkers < maxWorkers) && (
          <button
            onClick={() => setShowInvite(true)}
            className="glow-btn-primary py-2 px-4 text-sm flex items-center gap-1"
          >
            <UserPlus className="w-4 h-4" />
            Agregar
          </button>
        )}
      </div>

      <div className="px-4 space-y-4">
        {/* Código de empresa */}
        <div className="glow-card bg-[#F5E6E6]">
          <p className="text-xs text-[#9E8A8A] mb-1">Código de empresa para trabajadores</p>
          <p className="font-mono text-2xl font-bold text-[#4A2C2C] tracking-widest">{companyCode}</p>
          <p className="text-xs text-[#9E8A8A] mt-1">
            Los trabajadores usan este código al iniciar sesión con su rol de "Trabajador"
          </p>
        </div>

        {/* Lista */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="glow-card animate-pulse h-20" />
            ))}
          </div>
        ) : workers.length === 0 ? (
          <div className="text-center py-12">
            <UserPlus className="w-12 h-12 text-[#C4A0A0] mx-auto mb-3 opacity-50" />
            <p className="font-medium text-[#4A2C2C]">Sin trabajadores aún</p>
            <p className="text-sm text-[#9E8A8A] mt-1">
              Comparte el código <strong>{companyCode}</strong> con tu equipo.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {workers.map(worker => (
              <div key={worker.id} className={`glow-card ${!worker.is_active ? 'opacity-60' : ''}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold relative ${worker.is_active ? 'bg-[#C4A0A0]' : 'bg-gray-300'}`}>
                    {worker.profiles.full_name.slice(0, 1).toUpperCase()}
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${worker.is_active ? 'bg-green-400' : 'bg-gray-400'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-[#4A2C2C] truncate">{worker.profiles.full_name}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${worker.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {worker.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <p className="text-xs text-[#9E8A8A] truncate">{worker.profiles.email}</p>
                    <p className="text-xs text-[#9E8A8A]">
                      {worker.joined_at ? (
                        <span className="flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          Unido {new Date(worker.joined_at).toLocaleDateString('es')}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-amber-500">
                          <Clock className="w-3 h-3" />
                          Invitado {new Date(worker.invited_at).toLocaleDateString('es')}
                        </span>
                      )}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleWorker(worker.worker_id, worker.is_active)}
                    className={`p-2 rounded-xl transition-all ${worker.is_active ? 'bg-red-50 text-red-400 hover:bg-red-100' : 'bg-green-50 text-green-500 hover:bg-green-100'}`}
                  >
                    {worker.is_active ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal invitar */}
      {showInvite && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end">
          <div className="bg-white rounded-t-3xl w-full p-6">
            <h2 className="text-lg font-bold text-[#4A2C2C] mb-1">Agregar Trabajador</h2>
            <p className="text-sm text-[#9E8A8A] mb-4">
              Si ya tiene cuenta GlowPass, será vinculado automáticamente. Si no, comparte el código <strong className="text-[#C4A0A0]">{companyCode}</strong>.
            </p>
            <form onSubmit={inviteWorker} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#4A2C2C] mb-1">Nombre</label>
                <input
                  value={inviteName}
                  onChange={e => setInviteName(e.target.value)}
                  placeholder="Nombre del trabajador"
                  className="glow-input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#4A2C2C] mb-1">Email</label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="glow-input"
                  required
                />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowInvite(false)} className="flex-1 glow-btn-secondary">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 glow-btn-primary">
                  Agregar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
