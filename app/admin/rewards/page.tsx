'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Edit2, Trash2, Home, Users, Gift, Menu, ToggleLeft, ToggleRight, Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { PLANS, canAddLoyaltyProgram, type PlanKey } from '@/lib/types/database'

const STAMP_ICONS = [
  { value: 'sparkles', emoji: '✨' }, { value: 'star', emoji: '⭐' },
  { value: 'heart', emoji: '❤️' }, { value: 'flower', emoji: '🌸' },
  { value: 'diamond', emoji: '💎' }, { value: 'crown', emoji: '👑' },
  { value: 'leaf', emoji: '🌿' }, { value: 'moon', emoji: '🌙' },
]

interface Template {
  id: string; name: string; description: string | null
  stamps_required: number; reward_description: string
  status: 'active' | 'draft' | 'archived'; sort_order: number
}

export default function RewardsPage() {
  const supabase = createClient()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [businessId, setBusinessId] = useState('')
  const [businessPlan, setBusinessPlan] = useState<PlanKey>('basic')
  const [maxPrograms, setMaxPrograms] = useState(1)
  const [stampIcon, setStampIcon] = useState('sparkles')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Template | null>(null)
  const [form, setForm] = useState({ name: '', description: '', stamps_required: 10, reward_description: '' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: biz } = await supabase.from('businesses').select('id,plan,stamp_icon,max_loyalty_programs').eq('owner_id', user.id).single()
    if (biz) {
      setBusinessId(biz.id); setBusinessPlan(biz.plan as PlanKey)
      setMaxPrograms(biz.max_loyalty_programs ?? PLANS[biz.plan as PlanKey]?.max_loyalty_programs ?? 1)
      setStampIcon(biz.stamp_icon ?? 'sparkles')
    }
    const { data } = await supabase.from('loyalty_card_templates').select('*').eq('business_id', biz?.id).neq('status','archived').order('sort_order')
    if (data) setTemplates(data as Template[])
    setLoading(false)
  }

  const totalCount = templates.length
  const canAdd = canAddLoyaltyProgram(businessPlan, totalCount)
  const planInfo = PLANS[businessPlan]
  const stampEmoji = STAMP_ICONS.find(i => i.value === stampIcon)?.emoji ?? '✨'

  async function saveTemplate(e: React.FormEvent) {
    e.preventDefault()
    if (!editing && !canAdd) { toast.error(`Plan ${planInfo.name}: máximo ${planInfo.max_loyalty_programs} programa(s). Solicita upgrade.`); return }
    try {
      if (editing) { await supabase.from('loyalty_card_templates').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editing.id); toast.success('Actualizado') }
      else { await supabase.from('loyalty_card_templates').insert({ ...form, business_id: businessId, status: 'draft' }); toast.success('Creado') }
      setShowForm(false); setEditing(null); setForm({ name: '', description: '', stamps_required: 10, reward_description: '' }); loadData()
    } catch { toast.error('Error al guardar') }
  }

  async function toggleStatus(t: Template) {
    const s = t.status === 'active' ? 'draft' : 'active'
    await supabase.from('loyalty_card_templates').update({ status: s }).eq('id', t.id)
    toast.success(s === 'active' ? 'Activado' : 'Pausado'); loadData()
  }

  async function deleteTemplate(id: string) {
    if (!confirm('¿Eliminar?')) return
    await supabase.from('loyalty_card_templates').update({ status: 'archived' }).eq('id', id)
    toast.success('Eliminado'); loadData()
  }

  async function updateStampIcon(icon: string) {
    setStampIcon(icon)
    await supabase.from('businesses').update({ stamp_icon: icon }).eq('id', businessId)
    toast.success('Ícono actualizado')
  }

  function openEdit(t: Template) {
    setEditing(t); setForm({ name: t.name, description: t.description ?? '', stamps_required: t.stamps_required, reward_description: t.reward_description }); setShowForm(true)
  }

  return (
    <div className="page-container">
      <div className="top-bar">
        <div>
          <p className="text-xs text-[#9E8A8A] uppercase tracking-wide">Programa de Fidelidad</p>
          <h1 className="text-xl font-bold text-[#4A2C2C]">Recompensas</h1>
        </div>
        {canAdd && <button onClick={() => { setEditing(null); setForm({ name:'',description:'',stamps_required:10,reward_description:'' }); setShowForm(true) }} className="w-10 h-10 bg-[#C4A0A0] rounded-full flex items-center justify-center"><Plus className="w-5 h-5 text-white" /></button>}
      </div>
      <div className="px-4 space-y-4">
        {/* Limite del plan */}
        <div className={`rounded-2xl p-4 border ${canAdd ? 'bg-[#F5E6E6] border-[#EDD9D9]' : 'bg-amber-50 border-amber-200'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-[#4A2C2C] mb-0.5">{planInfo.emoji} Plan {planInfo.name}</p>
              <p className="text-xs text-[#9E8A8A]">{totalCount}/{maxPrograms} programas utilizados</p>
            </div>
            {!canAdd ? (
              <Link href="/admin/plan-request" className="flex items-center gap-1.5 bg-[#C4A0A0] text-white text-xs font-semibold px-3 py-2 rounded-xl"><Lock className="w-3 h-3" />Ampliar plan</Link>
            ) : (
              <div className="text-right"><p className="text-xs text-[#9E8A8A]">Disponibles</p><p className="font-bold text-[#C4A0A0]">{maxPrograms - totalCount}</p></div>
            )}
          </div>
          <div className="mt-3 bg-white/60 rounded-full h-2 overflow-hidden">
            <div className={`h-2 rounded-full transition-all ${canAdd ? 'bg-[#C4A0A0]' : 'bg-amber-400'}`} style={{ width: `${Math.min((totalCount/maxPrograms)*100,100)}%` }} />
          </div>
        </div>

        {/* Locked state */}
        {!canAdd && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-amber-800 text-sm">Límite alcanzado</p>
              <p className="text-xs text-amber-600 mt-1 leading-relaxed">Plan {planInfo.name}: máximo <strong>{maxPrograms} programa(s)</strong>. Solicita un upgrade para crear más.</p>
              <Link href="/admin/plan-request" className="inline-flex items-center gap-1 mt-3 bg-amber-500 text-white text-xs font-semibold px-3 py-2 rounded-xl">Ver planes →</Link>
            </div>
          </div>
        )}

        {/* Icono picker */}
        <div className="glow-card">
          <h3 className="font-semibold text-[#4A2C2C] mb-3 text-sm">Ícono de Sellos</h3>
          <div className="grid grid-cols-4 gap-2">
            {STAMP_ICONS.map(icon => (
              <button key={icon.value} onClick={() => updateStampIcon(icon.value)} className={`aspect-square rounded-xl flex items-center justify-center text-xl transition-all ${stampIcon === icon.value ? 'bg-[#C4A0A0] scale-105 shadow-md' : 'bg-[#F5E6E6] hover:bg-[#EDD9D9]'}`}>{icon.emoji}</button>
            ))}
          </div>
        </div>

        {/* Templates */}
        {loading ? (
          <div className="space-y-4">{[1,2].map(i => <div key={i} className="glow-card animate-pulse h-48" />)}</div>
        ) : (
          <div className="space-y-4">
            {templates.map(t => (
              <div key={t.id} className="glow-card overflow-hidden">
                <div className="h-28 bg-gradient-to-br from-[#C4A0A0] to-[#8B5E5E] rounded-xl mb-3 relative flex items-center justify-center">
                  <span className="text-5xl opacity-30">{stampEmoji}</span>
                  <span className={`absolute top-2 right-2 text-xs px-2 py-1 rounded-full font-semibold ${t.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{t.status === 'active' ? '● Activo' : '○ Borrador'}</span>
                </div>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-bold text-[#4A2C2C]">{t.name}</h3>
                    {t.description && <p className="text-xs text-[#9E8A8A] mt-0.5">{t.description}</p>}
                    <p className="text-sm font-bold text-[#C4A0A0] mt-1">{t.stamps_required} SELLOS</p>
                    <p className="text-xs text-[#9E8A8A]">🎁 {t.reward_description}</p>
                  </div>
                  <button onClick={() => toggleStatus(t)} className="ml-2">{t.status === 'active' ? <ToggleRight className="w-7 h-7 text-[#C4A0A0]" /> : <ToggleLeft className="w-7 h-7 text-[#9E8A8A]" />}</button>
                </div>
                <div className="flex flex-wrap gap-1.5 my-3">
                  {Array.from({ length: Math.min(t.stamps_required, 10) }).map((_, i) => (
                    <div key={i} className="w-6 h-6 rounded-full bg-[#F5E6E6] border-2 border-dashed border-[#C4A0A0] flex items-center justify-center text-xs opacity-40">{stampEmoji}</div>
                  ))}
                  {t.stamps_required > 10 && <span className="text-xs text-[#9E8A8A] self-center">+{t.stamps_required-10}</span>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(t)} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-[#F5E6E6] hover:bg-[#EDD9D9] rounded-xl text-sm text-[#8B5E5E] font-medium"><Edit2 className="w-3.5 h-3.5" />Editar</button>
                  <button onClick={() => deleteTemplate(t.id)} className="w-11 flex items-center justify-center bg-red-50 hover:bg-red-100 rounded-xl text-red-400"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
            {canAdd ? (
              <button onClick={() => { setEditing(null); setForm({ name:'',description:'',stamps_required:10,reward_description:'' }); setShowForm(true) }} className="w-full border-2 border-dashed border-[#EDD9D9] hover:border-[#C4A0A0] rounded-2xl p-6 flex flex-col items-center gap-2 transition-all">
                <div className="w-10 h-10 bg-[#F5E6E6] rounded-full flex items-center justify-center"><Plus className="w-5 h-5 text-[#C4A0A0]" /></div>
                <p className="font-medium text-[#4A2C2C]">Crear Programa</p>
                <p className="text-xs text-[#9E8A8A]">{maxPrograms - totalCount} slot(s) disponible(s)</p>
              </button>
            ) : (
              <Link href="/admin/plan-request" className="w-full border-2 border-dashed border-amber-200 rounded-2xl p-6 flex flex-col items-center gap-2 bg-amber-50/50">
                <Lock className="w-8 h-8 text-amber-400" />
                <p className="font-medium text-amber-700">Ampliar plan para más programas</p>
                <p className="text-xs text-amber-500">Solicitar upgrade →</p>
              </Link>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end">
          <div className="bg-white rounded-t-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#4A2C2C] mb-4">{editing ? 'Editar Programa' : 'Nuevo Programa'}</h2>
            <form onSubmit={saveTemplate} className="space-y-4">
              <div><label className="block text-sm font-medium text-[#4A2C2C] mb-1">Nombre</label><input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Ej: Facial Signature Glow" className="glow-input" required /></div>
              <div><label className="block text-sm font-medium text-[#4A2C2C] mb-1">Descripción</label><input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Descripción breve" className="glow-input" /></div>
              <div>
                <label className="block text-sm font-medium text-[#4A2C2C] mb-1">Sellos requeridos: <span className="text-[#C4A0A0] font-bold">{form.stamps_required}</span></label>
                <input type="range" min={3} max={30} value={form.stamps_required} onChange={e => setForm(p => ({ ...p, stamps_required: parseInt(e.target.value) }))} className="w-full accent-[#C4A0A0]" />
              </div>
              <div><label className="block text-sm font-medium text-[#4A2C2C] mb-1">Premio</label><input value={form.reward_description} onChange={e => setForm(p => ({ ...p, reward_description: e.target.value }))} placeholder="Ej: 1 Facial gratis de 60 min" className="glow-input" required /></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null) }} className="flex-1 glow-btn-secondary">Cancelar</button>
                <button type="submit" className="flex-1 glow-btn-primary">{editing ? 'Guardar' : 'Crear'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDD9D9] flex items-center safe-bottom z-40">
        {[{ href:'/admin/dashboard',icon:Home,label:'Home',key:'home' },{ href:'/admin/clients',icon:Users,label:'Clients',key:'clients' },{ href:'/admin/rewards',icon:Gift,label:'Rewards',key:'rewards' },{ href:'/admin/settings',icon:Menu,label:'More',key:'more' }].map(item => (
          <Link key={item.key} href={item.href} className={`nav-item flex-1 ${item.key==='rewards'?'active':''}`}><item.icon className="w-5 h-5" /><span className="text-[10px]">{item.label}</span></Link>
        ))}
      </nav>
    </div>
  )
}
