'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Search, QrCode, Home, Users, Gift, Menu, Plus, Star, ChevronRight, Filter } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Client {
  id: string
  client_id: string
  current_stamps: number
  total_stamps_ever: number
  total_redemptions: number
  tier: string
  last_visit_at: string | null
  enrolled_at: string
  current_card_number: number
  profiles: {
    full_name: string
    email: string
    avatar_url: string | null
    phone: string | null
  }
}

export default function ClientsPage() {
  const supabase = createClient()
  const router = useRouter()

  const [clients, setClients] = useState<Client[]>([])
  const [filtered, setFiltered] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [businessId, setBusinessId] = useState('')
  const [stampsRequired, setStampsRequired] = useState(10)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const q = search.toLowerCase()
    setFiltered(
      clients.filter(c =>
        c.profiles.full_name.toLowerCase().includes(q) ||
        c.profiles.email.toLowerCase().includes(q)
      )
    )
  }, [search, clients])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: biz } = await supabase
      .from('businesses')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    if (!biz) return
    setBusinessId(biz.id)

    // Template activo
    const { data: tmpl } = await supabase
      .from('loyalty_card_templates')
      .select('stamps_required')
      .eq('business_id', biz.id)
      .eq('status', 'active')
      .single()

    if (tmpl) setStampsRequired(tmpl.stamps_required)

    const { data } = await supabase
      .from('client_businesses')
      .select(`
        id, client_id, current_stamps, total_stamps_ever,
        total_redemptions, tier, last_visit_at, enrolled_at, current_card_number,
        profiles(full_name, email, avatar_url, phone)
      `)
      .eq('business_id', biz.id)
      .order('enrolled_at', { ascending: false })

    if (data) {
      setClients(data as unknown as Client[])
      setFiltered(data as unknown as Client[])
    }
    setLoading(false)
  }

  async function issueStamp(clientId: string, clientName: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    try {
      const { data, error } = await supabase
        .rpc('issue_stamp', {
          p_client_id: clientId,
          p_business_id: businessId,
          p_issued_by: user.id,
        })

      if (error) throw error

      if (data.card_completed) {
        toast.success(`🎉 ¡${clientName} completó su tarjeta! Premio: ${data.reward}`)
      } else {
        toast.success(`✅ Sello asignado a ${clientName} (${data.current_stamps}/${data.stamps_required})`)
      }
      loadData()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Error al asignar sello')
    }
  }

  const tierColors: Record<string, string> = {
    standard: 'bg-gray-100 text-gray-600',
    silver: 'bg-slate-200 text-slate-700',
    gold: 'bg-yellow-100 text-yellow-700',
    platinum: 'bg-purple-100 text-purple-700',
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="top-bar">
        <h1 className="text-xl font-bold text-[#4A2C2C]">Clientes</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-[#F5E6E6] text-[#8B5E5E] px-2 py-1 rounded-full font-medium">
            {clients.length} total
          </span>
          <Link href="/admin/clients/new">
            <div className="w-9 h-9 bg-[#C4A0A0] rounded-full flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
          </Link>
        </div>
      </div>

      <div className="px-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar cliente..."
            className="glow-input pl-10"
          />
        </div>

        {/* QR Button */}
        <button
          onClick={() => router.push('/admin/scan')}
          className="w-full glow-btn-secondary flex items-center justify-center gap-2"
        >
          <QrCode className="w-5 h-5" />
          Escanear QR del Cliente
        </button>

        {/* Lista */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="glow-card animate-pulse">
                <div className="flex gap-3">
                  <div className="w-14 h-14 bg-[#F5E6E6] rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-[#F5E6E6] rounded w-3/4" />
                    <div className="h-3 bg-[#F5E6E6] rounded w-1/2" />
                    <div className="h-2 bg-[#F5E6E6] rounded-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-[#C4A0A0] mx-auto mb-3 opacity-50" />
            <p className="text-[#4A2C2C] font-medium">No hay clientes aún</p>
            <p className="text-[#9E8A8A] text-sm mt-1">Registra tu primer cliente para comenzar.</p>
            <Link href="/admin/clients/new" className="glow-btn-primary inline-flex mt-4 text-sm gap-2 items-center">
              <Plus className="w-4 h-4" /> Agregar primer cliente
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(client => (
              <div key={client.id} className="glow-card">
                {/* Header cliente */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="relative">
                    <div className="w-14 h-14 bg-[#C4A0A0] rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0">
                      {client.profiles.full_name.slice(0, 1).toUpperCase()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-[#4A2C2C]">{client.profiles.full_name}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${tierColors[client.tier] ?? tierColors.standard}`}>
                        {client.tier}
                      </span>
                    </div>
                    <p className="text-xs text-[#9E8A8A] mt-0.5">
                      {client.last_visit_at
                        ? `Última visita: ${new Date(client.last_visit_at).toLocaleDateString('es')}`
                        : 'Sin visitas aún'
                      }
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <button
                        onClick={() => router.push(`/admin/clients/${client.client_id}`)}
                        className="text-xs text-[#C4A0A0] font-medium flex items-center gap-1"
                      >
                        <QrCode className="w-3 h-3" />
                        QR
                      </button>
                      <Link
                        href={`/admin/clients/${client.client_id}`}
                        className="glow-btn-primary py-1.5 px-4 text-xs flex-1 text-center rounded-xl"
                      >
                        Ver Detalles
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Progress sellos */}
                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[#9E8A8A]">Progreso sellos</span>
                    <span className="text-xs font-bold text-[#C4A0A0]">
                      {client.current_stamps} / {stampsRequired}
                    </span>
                  </div>
                  <div className="w-full bg-[#F5E6E6] rounded-full h-2">
                    <div
                      className="bg-[#C4A0A0] h-2 rounded-full transition-all"
                      style={{ width: `${Math.min((client.current_stamps / stampsRequired) * 100, 100)}%` }}
                    />
                  </div>
                  {client.current_stamps >= Math.floor(stampsRequired * 0.8) && (
                    <p className="text-xs text-[#C4A0A0] font-medium mt-1 italic">
                      ¡Premio casi desbloqueado!
                    </p>
                  )}
                </div>

                {/* Acción asignar sello */}
                <button
                  onClick={() => issueStamp(client.client_id, client.profiles.full_name)}
                  className="w-full mt-3 glow-btn-secondary flex items-center justify-center gap-2 py-2.5 text-sm"
                >
                  <Star className="w-4 h-4" />
                  Asignar Sello
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDD9D9] flex items-center safe-bottom z-50">
        {[
          { href: '/admin/dashboard', icon: Home, label: 'Home', key: 'home' },
          { href: '/admin/clients', icon: Users, label: 'Clients', key: 'clients' },
          { href: '/admin/rewards', icon: Gift, label: 'Rewards', key: 'rewards' },
          { href: '/admin/settings', icon: Menu, label: 'More', key: 'more' },
        ].map(item => (
          <Link
            key={item.key}
            href={item.href}
            className={`nav-item flex-1 ${item.key === 'clients' ? 'active' : ''}`}
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[10px]">{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
