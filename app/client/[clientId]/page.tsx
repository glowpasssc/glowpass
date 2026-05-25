import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { Sparkles, Star, Gift, Calendar, Award } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

// Esta es la página pública del cliente - accesible con solo el ID
export default async function ClientPublicPage({
  params
}: {
  params: { clientId: string }
}) {
  const supabase = await createClient()

  // Obtener perfil del cliente
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url, birth_date, created_at')
    .eq('id', params.clientId)
    .single()

  if (!profile) notFound()

  // Obtener todas sus tarjetas de fidelidad
  const { data: cards } = await supabase
    .from('client_businesses')
    .select(`
      id, current_stamps, current_card_number, total_stamps_ever,
      total_redemptions, tier, enrolled_at, last_visit_at,
      businesses(id, name, logo_url, primary_color, secondary_color, accent_color, stamp_icon, card_background_color),
      loyalty_card_templates:businesses!inner(
        loyalty_card_templates(stamps_required, name, reward_description, status)
      )
    `)
    .eq('client_id', params.clientId)

  // Historial de sellos (últimas 20 tarjetas completadas)
  const { data: stampHistory } = await supabase
    .from('stamps')
    .select('id, card_number, stamp_position, issued_at, business_id')
    .eq('client_id', params.clientId)
    .order('issued_at', { ascending: false })
    .limit(50)

  // Historial de canjes
  const { data: redemptionHistory } = await supabase
    .from('redemptions')
    .select('id, reward_description, card_number, redeemed_at, status, business_id')
    .eq('client_id', params.clientId)
    .order('redeemed_at', { ascending: false })
    .limit(20)

  const STAMP_EMOJIS: Record<string, string> = {
    sparkles: '✨', star: '⭐', heart: '❤️', flower: '🌸',
    diamond: '💎', crown: '👑', leaf: '🌿', moon: '🌙',
  }

  const TIER_LABELS: Record<string, { label: string; color: string }> = {
    standard: { label: 'Miembro', color: 'bg-gray-100 text-gray-600' },
    silver:   { label: 'Silver', color: 'bg-slate-200 text-slate-700' },
    gold:     { label: 'Gold', color: 'bg-yellow-100 text-yellow-700' },
    platinum: { label: 'Platinum', color: 'bg-purple-100 text-purple-700' },
  }

  return (
    <div className="min-h-screen bg-[#FDF6F6] pb-10">
      {/* Header */}
      <div className="bg-[#4A2C2C] px-4 pt-12 pb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-6 h-6 bg-[#C4A0A0] rounded-lg flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-white/80 text-sm font-medium">GlowPass</span>
        </div>

        {/* Avatar */}
        <div className="w-24 h-24 bg-[#C4A0A0] rounded-full mx-auto mb-4 flex items-center justify-center text-white text-3xl font-bold border-4 border-white/20">
          {profile.full_name?.slice(0, 1).toUpperCase() ?? '?'}
        </div>
        <h1 className="text-2xl font-bold text-white">{profile.full_name}</h1>
        <p className="text-white/60 text-sm mt-1">
          Miembro desde {format(new Date(profile.created_at), 'MMMM yyyy', { locale: es })}
        </p>
      </div>

      <div className="px-4 space-y-5 mt-5">
        {/* Tarjetas de fidelidad activas */}
        {(cards ?? []).map((card: any) => {
          const biz = card.businesses
          const templates = biz?.loyalty_card_templates ?? []
          const activeTemplate = Array.isArray(templates)
            ? templates.find((t: any) => t.status === 'active')
            : null
          const stampsRequired = activeTemplate?.stamps_required ?? 10
          const stampIcon = STAMP_EMOJIS[biz?.stamp_icon ?? 'sparkles'] ?? '✨'
          const tierInfo = TIER_LABELS[card.tier] ?? TIER_LABELS.standard

          return (
            <div
              key={card.id}
              className="rounded-3xl overflow-hidden shadow-md border border-[#EDD9D9]"
              style={{ backgroundColor: biz?.card_background_color ?? '#FDF6F6' }}
            >
              {/* Header tarjeta */}
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{ backgroundColor: biz?.primary_color ?? '#C4A0A0' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    {biz?.logo_url
                      ? <img src={biz.logo_url} alt="" className="w-full h-full object-cover rounded-xl" />
                      : <span className="text-white font-bold">{biz?.name?.slice(0, 1)}</span>
                    }
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm">{biz?.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tierInfo.color}`}>
                      {tierInfo.label}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white/80 text-xs">Tarjeta #{card.current_card_number}</p>
                  <p className="text-white font-bold text-lg">
                    {card.current_stamps}<span className="text-white/60 text-sm">/{stampsRequired}</span>
                  </p>
                </div>
              </div>

              {/* Grid de sellos */}
              <div className="p-5">
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {Array.from({ length: stampsRequired }).map((_, i) => (
                    <div
                      key={i}
                      className={`aspect-square rounded-full flex items-center justify-center text-lg transition-all ${
                        i < card.current_stamps
                          ? 'shadow-sm scale-100'
                          : 'opacity-30'
                      }`}
                      style={{
                        backgroundColor: i < card.current_stamps
                          ? (biz?.primary_color ?? '#C4A0A0')
                          : '#F5E6E6',
                        border: i >= card.current_stamps ? `2px dashed ${biz?.primary_color ?? '#C4A0A0'}` : 'none',
                      }}
                    >
                      <span className={i < card.current_stamps ? '' : 'opacity-30'}>
                        {stampIcon}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Barra de progreso */}
                <div className="bg-[#F5E6E6] rounded-full h-2 mb-3">
                  <div
                    className="h-2 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min((card.current_stamps / stampsRequired) * 100, 100)}%`,
                      backgroundColor: biz?.primary_color ?? '#C4A0A0',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#9E8A8A]">
                    {stampsRequired - card.current_stamps > 0
                      ? `${stampsRequired - card.current_stamps} sellos para tu premio`
                      : '¡Premio disponible!'
                    }
                  </span>
                  {activeTemplate && (
                    <span className="text-xs font-medium" style={{ color: biz?.accent_color ?? '#8B5E5E' }}>
                      🎁 {activeTemplate.reward_description}
                    </span>
                  )}
                </div>

                {/* Estadísticas */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-[#EDD9D9]">
                  {[
                    { label: 'Total sellos', value: card.total_stamps_ever },
                    { label: 'Canjes', value: card.total_redemptions },
                    { label: 'Última visita', value: card.last_visit_at ? format(new Date(card.last_visit_at), 'dd MMM', { locale: es }) : '—' },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <p className="font-bold text-[#4A2C2C]">{s.value}</p>
                      <p className="text-[10px] text-[#9E8A8A]">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )
        })}

        {/* Sin tarjetas */}
        {(!cards || cards.length === 0) && (
          <div className="text-center py-10 glow-card">
            <Sparkles className="w-12 h-12 text-[#C4A0A0] mx-auto mb-3 opacity-50" />
            <p className="font-medium text-[#4A2C2C]">Aún no tienes tarjetas de fidelidad</p>
            <p className="text-sm text-[#9E8A8A] mt-1">Visita un negocio GlowPass para comenzar.</p>
          </div>
        )}

        {/* Historial de canjes */}
        {redemptionHistory && redemptionHistory.length > 0 && (
          <div className="glow-card">
            <h3 className="font-bold text-[#4A2C2C] mb-3 flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#C4A0A0]" />
              Historial de Canjes
            </h3>
            <div className="space-y-3">
              {redemptionHistory.map((r: any) => (
                <div key={r.id} className="flex items-start justify-between pb-3 border-b border-[#EDD9D9] last:border-0">
                  <div>
                    <p className="text-sm font-medium text-[#4A2C2C]">{r.reward_description}</p>
                    <p className="text-xs text-[#9E8A8A] mt-0.5">
                      Tarjeta #{r.card_number} · {format(new Date(r.redeemed_at), 'dd MMM yyyy', { locale: es })}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium shrink-0 ${
                    r.status === 'redeemed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {r.status === 'redeemed' ? 'Canjeado' : 'Procesando'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Historial de sellos */}
        {stampHistory && stampHistory.length > 0 && (
          <div className="glow-card">
            <h3 className="font-bold text-[#4A2C2C] mb-3 flex items-center gap-2">
              <Star className="w-5 h-5 text-[#C4A0A0]" />
              Historial de Sellos
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {stampHistory.map((s: any) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b border-[#EDD9D9] last:border-0">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-[#C4A0A0] rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {s.stamp_position}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#4A2C2C]">
                        Sello #{s.stamp_position} · Tarjeta {s.card_number}
                      </p>
                      <p className="text-[10px] text-[#9E8A8A]">
                        {format(new Date(s.issued_at), 'dd MMM yyyy HH:mm', { locale: es })}
                      </p>
                    </div>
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
