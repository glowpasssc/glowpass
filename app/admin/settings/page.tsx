'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Home, Users, Gift, Menu, ChevronRight, Upload, Palette, Building2, Shield, Bell, LogOut, UserPlus, Copy, CheckCircle, ArrowRight, Lock } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { PLANS, type PlanKey } from '@/lib/types/database'
import { differenceInDays } from 'date-fns'

export default function SettingsPage() {
  const supabase = createClient()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [business, setBusiness] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [codeCopied, setCodeCopied] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const [branding, setBranding] = useState({ primary_color:'#C4A0A0', secondary_color:'#F5E6E6', accent_color:'#8B5E5E', name:'', description:'', category:'', phone:'', address:'', website:'', instagram:'', facebook:'' })

  useEffect(() => { loadData() }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: biz } = await supabase.from('businesses').select('*').eq('owner_id', user.id).single()
    if (biz) {
      setBusiness(biz)
      setBranding({ primary_color:biz.primary_color, secondary_color:biz.secondary_color, accent_color:biz.accent_color, name:biz.name, description:biz.description??'', category:biz.category??'', phone:biz.phone??'', address:biz.address??'', website:biz.website??'', instagram:biz.instagram??'', facebook:biz.facebook??'' })
    }
    setLoading(false)
  }

  async function saveBranding() {
    if (!business) return
    setSaving(true)
    const { error } = await supabase.from('businesses').update({ ...branding, updated_at: new Date().toISOString() }).eq('id', business.id)
    if (error) toast.error('Error al guardar')
    else toast.success('Perfil actualizado')
    setSaving(false)
  }

  async function uploadLogo(file: File) {
    if (!business) return
    const ext = file.name.split('.').pop()
    const path = `logos/${business.id}.${ext}`
    const { error: uploadError } = await supabase.storage.from('business-assets').upload(path, file, { upsert: true })
    if (uploadError) { toast.error('Error al subir logo'); return }
    const { data: { publicUrl } } = supabase.storage.from('business-assets').getPublicUrl(path)
    await supabase.from('businesses').update({ logo_url: publicUrl }).eq('id', business.id)
    toast.success('Logo actualizado'); loadData()
  }

  async function handleLogout() {
    await supabase.auth.signOut(); router.push('/auth/login')
  }

  function copyCode() {
    if (!business?.company_code) return
    navigator.clipboard.writeText(business.company_code)
    setCodeCopied(true); setTimeout(() => setCodeCopied(false), 2000)
  }

  if (loading) return <div className="page-container flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#C4A0A0] border-t-transparent rounded-full animate-spin" /></div>

  const plan = business?.plan as PlanKey
  const planInfo = plan ? PLANS[plan] : null
  const expiryDate = business?.plan_expires_at ? new Date(business.plan_expires_at) : business?.trial_ends_at ? new Date(business.trial_ends_at) : null
  const daysLeft = expiryDate ? differenceInDays(expiryDate, new Date()) : null

  return (
    <div className="page-container">
      <div className="top-bar"><h1 className="text-xl font-bold text-[#4A2C2C]">Configuración</h1></div>
      <div className="px-4 space-y-5 pb-6">

        {/* Plan actual — solo lectura, redirige a solicitud */}
        <div className="glow-card bg-[#4A2C2C] text-white">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-white/50 text-xs mb-1 uppercase tracking-wider">Plan actual</p>
              <p className="font-bold text-lg">{planInfo?.emoji} {planInfo?.name ?? '—'}</p>
              {expiryDate && (
                <p className="text-white/40 text-xs mt-1">
                  {business?.is_trial ? 'Prueba vence' : 'Vence'}: {expiryDate.toLocaleDateString('es', { day:'numeric', month:'short', year:'numeric' })}
                  {daysLeft !== null && daysLeft <= 10 && <span className="text-amber-300 ml-1">({daysLeft}d)</span>}
                </p>
              )}
            </div>
            {/* Botón redirige a SOLICITUD, no cambia directamente */}
            <Link href="/admin/plan-request" className="flex items-center gap-1.5 bg-[#C4A0A0] hover:bg-[#B08A8A] text-white text-xs font-semibold px-4 py-2 rounded-full transition-all">
              Solicitar cambio <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {/* Límites actuales */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            {[
              { label: 'Clientes', value: planInfo?.max_clients === 9999 ? '∞' : planInfo?.max_clients },
              { label: 'Workers', value: planInfo?.max_workers === 999 ? '∞' : planInfo?.max_workers },
              { label: 'Programas', value: planInfo?.max_loyalty_programs === 999 ? '∞' : planInfo?.max_loyalty_programs },
            ].map(l => (
              <div key={l.label} className="bg-white/10 rounded-xl px-3 py-2 text-center">
                <p className="text-white font-bold text-sm">{l.value}</p>
                <p className="text-white/40 text-[10px]">{l.label}</p>
              </div>
            ))}
          </div>
          <p className="text-white/30 text-[10px] mt-3 text-center">
            Solo el equipo GlowPass puede aprobar cambios de plan
          </p>
        </div>

        {/* Código empresa */}
        <div className="glow-card">
          <p className="text-xs text-[#9E8A8A] mb-1">Código para trabajadores</p>
          <div className="flex items-center gap-3">
            <span className="font-mono text-2xl font-bold text-[#4A2C2C] tracking-widest">{business?.company_code}</span>
            <button onClick={copyCode} className="ml-auto flex items-center gap-1.5 text-sm text-[#C4A0A0] font-medium">
              {codeCopied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {codeCopied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <p className="text-xs text-[#9E8A8A] mt-1">Los trabajadores usan este código al iniciar sesión</p>
        </div>

        {/* Perfil */}
        <SettingsSection title="Perfil del Negocio" icon={<Building2 className="w-5 h-5" />} open={activeSection==='profile'} onToggle={() => setActiveSection(activeSection==='profile'?null:'profile')}>
          <div className="space-y-4 pt-3">
            <div>
              <p className="text-sm font-medium text-[#4A2C2C] mb-2">Logo</p>
              <div className="flex items-center gap-3">
                <div className="w-16 h-16 bg-[#F5E6E6] rounded-2xl flex items-center justify-center border-2 border-dashed border-[#C4A0A0] overflow-hidden">
                  {business?.logo_url ? <img src={business.logo_url} alt="Logo" className="w-full h-full object-cover" /> : <Building2 className="w-7 h-7 text-[#C4A0A0]" />}
                </div>
                <div className="flex-1">
                  <input type="file" ref={fileInputRef} accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
                  <button onClick={() => fileInputRef.current?.click()} className="glow-btn-secondary text-sm py-2 px-4 flex items-center gap-2"><Upload className="w-4 h-4" />Subir Logo</button>
                  <p className="text-xs text-[#9E8A8A] mt-1">PNG, JPG hasta 2MB</p>
                </div>
              </div>
            </div>
            {[{ label:'Nombre', key:'name', placeholder:'Tu negocio' }, { label:'Categoría', key:'category', placeholder:'Spa, Salón...' }, { label:'Descripción', key:'description', placeholder:'Descripción breve' }, { label:'Teléfono', key:'phone', placeholder:'+591 000-0000' }, { label:'Dirección', key:'address', placeholder:'Tu dirección' }, { label:'Instagram', key:'instagram', placeholder:'@tunegocio' }].map(f => (
              <div key={f.key}><label className="block text-sm font-medium text-[#4A2C2C] mb-1">{f.label}</label><input value={(branding as any)[f.key]} onChange={e => setBranding(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.placeholder} className="glow-input" /></div>
            ))}
            <button onClick={saveBranding} disabled={saving} className="glow-btn-primary w-full">{saving ? 'Guardando...' : 'Guardar Cambios'}</button>
          </div>
        </SettingsSection>

        {/* Colores */}
        <SettingsSection title="Colores de Marca" icon={<Palette className="w-5 h-5" />} open={activeSection==='colors'} onToggle={() => setActiveSection(activeSection==='colors'?null:'colors')}>
          <div className="space-y-4 pt-3">
            {[{ label:'Color Principal', key:'primary_color', hint:'Botones y acentos' }, { label:'Color Secundario', key:'secondary_color', hint:'Fondos' }, { label:'Color de Énfasis', key:'accent_color', hint:'Títulos' }].map(f => (
              <div key={f.key} className="flex items-center gap-3">
                <input type="color" value={(branding as any)[f.key]} onChange={e => setBranding(p => ({ ...p, [f.key]: e.target.value }))} className="w-12 h-12 rounded-xl border-2 border-[#EDD9D9] cursor-pointer" />
                <div><p className="font-medium text-[#4A2C2C] text-sm">{f.label}</p><p className="text-xs text-[#9E8A8A]">{f.hint}</p></div>
                <span className="ml-auto text-xs font-mono text-[#9E8A8A]">{(branding as any)[f.key]}</span>
              </div>
            ))}
            <div className="rounded-2xl p-4" style={{ backgroundColor: branding.secondary_color }}>
              <button className="w-full py-2 rounded-full text-sm font-medium text-white" style={{ backgroundColor: branding.primary_color }}>Vista previa</button>
            </div>
            <button onClick={saveBranding} disabled={saving} className="glow-btn-primary w-full">{saving ? 'Guardando...' : 'Guardar Colores'}</button>
          </div>
        </SettingsSection>

        {/* Equipo */}
        <SettingsSection title="Tu Equipo" icon={<Users className="w-5 h-5" />} open={activeSection==='team'} onToggle={() => setActiveSection(activeSection==='team'?null:'team')}>
          <div className="pt-3">
            <Link href="/admin/team" className="glow-btn-secondary w-full flex items-center justify-center gap-2 text-sm"><UserPlus className="w-4 h-4" />Gestionar Equipo</Link>
          </div>
        </SettingsSection>

        {/* Notificaciones */}
        <SettingsSection title="Notificaciones" icon={<Bell className="w-5 h-5" />} open={activeSection==='notif'} onToggle={() => setActiveSection(activeSection==='notif'?null:'notif')}>
          <div className="pt-3 space-y-2 text-sm text-[#9E8A8A]">
            <p>Configuración de notificaciones push y email disponible en el panel web completo.</p>
          </div>
        </SettingsSection>

        {/* Seguridad */}
        <SettingsSection title="Seguridad" icon={<Shield className="w-5 h-5" />} open={activeSection==='security'} onToggle={() => setActiveSection(activeSection==='security'?null:'security')}>
          <div className="pt-3 space-y-2">
            <Link href="/admin/settings/password" className="flex items-center justify-between py-3 border-b border-[#EDD9D9]"><span className="text-sm text-[#4A2C2C]">Cambiar contraseña</span><ChevronRight className="w-4 h-4 text-[#9E8A8A]" /></Link>
          </div>
        </SettingsSection>

        <button onClick={handleLogout} className="w-full border-2 border-red-200 text-red-500 font-semibold py-3 rounded-2xl hover:bg-red-50 transition-all flex items-center justify-center gap-2"><LogOut className="w-5 h-5" />Cerrar Sesión</button>
        <p className="text-center text-xs text-[#9E8A8A]">© 2025 GlowPass. Elevating Beauty Loyalty.</p>
      </div>
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#EDD9D9] flex items-center safe-bottom z-50">
        {[{ href:'/admin/dashboard',icon:Home,label:'Home',key:'home' },{ href:'/admin/clients',icon:Users,label:'Clients',key:'clients' },{ href:'/admin/rewards',icon:Gift,label:'Rewards',key:'rewards' },{ href:'/admin/settings',icon:Menu,label:'More',key:'more' }].map(item => (
          <Link key={item.key} href={item.href} className={`nav-item flex-1 ${item.key==='more'?'active':''}`}><item.icon className="w-5 h-5" /><span className="text-[10px]">{item.label}</span></Link>
        ))}
      </nav>
    </div>
  )
}

function SettingsSection({ title, icon, open, onToggle, children }: { title: string; icon: React.ReactNode; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="glow-card">
      <button onClick={onToggle} className="w-full flex items-center justify-between">
        <div className="flex items-center gap-3"><div className="w-8 h-8 bg-[#F5E6E6] rounded-xl flex items-center justify-center text-[#C4A0A0]">{icon}</div><span className="font-semibold text-[#4A2C2C]">{title}</span></div>
        <ChevronRight className={`w-5 h-5 text-[#9E8A8A] transition-transform ${open?'rotate-90':''}`} />
      </button>
      {open && children}
    </div>
  )
}
