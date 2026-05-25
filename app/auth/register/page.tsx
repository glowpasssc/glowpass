'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Sparkles, Building2, Mail, Lock, Tag, Eye, EyeOff, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { PLANS } from '@/lib/types/database'

const CATEGORIES = [
  'Spa & Estética', 'Salón de Belleza', 'Barbería', 'Clínica Estética',
  'Centro de Masajes', 'Nail Studio', 'Pestañería', 'Otro',
]

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState(1) // 1: datos negocio, 2: confirmar plan
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const [form, setForm] = useState({
    businessName: '',
    category: '',
    email: '',
    password: '',
    ownerName: '',
  })

  function handleChange(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    if (step === 1) {
      setStep(2)
      return
    }
    setLoading(true)
    try {
      // 1. Crear usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.ownerName },
        },
      })
      if (authError) throw authError
      if (!authData.user) throw new Error('Error creando usuario')

      // 2. Actualizar role a admin
      await supabase
        .from('profiles')
        .update({ role: 'admin', full_name: form.ownerName })
        .eq('id', authData.user.id)

      // 3. Generar código de empresa
      const { data: codeData } = await supabase
        .rpc('generate_company_code', { business_name: form.businessName })

      // 4. Crear negocio
      const slug = form.businessName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .slice(0, 50)

      const { error: bizError } = await supabase
        .from('businesses')
        .insert({
          owner_id: authData.user.id,
          name: form.businessName,
          slug: slug + '-' + Math.random().toString(36).slice(2, 6),
          category: form.category,
          email: form.email,
          company_code: codeData,
          status: 'trial',
          plan: 'trial',
          max_workers: 0,
          max_clients: 100,
          trial_ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        })
      if (bizError) throw bizError

      toast.success('¡Cuenta creada! Revisa tu email para confirmar.')
      router.push('/admin/dashboard')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Error al registrarse')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FDF6F6] flex flex-col items-center justify-start px-5 py-8 overflow-y-auto">
      {/* Header */}
      <div className="w-full max-w-sm mb-6 text-center">
        <div className="w-12 h-12 bg-[#C4A0A0] rounded-xl flex items-center justify-center mx-auto mb-2">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <h1 className="font-bold text-[#4A2C2C]">GlowPass</h1>
      </div>

      <div className="w-full max-w-sm bg-white rounded-3xl shadow-md border border-[#EDD9D9] p-6">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          <span className="text-xs text-[#9E8A8A]">PASO {step} / 2</span>
          <div className="flex-1 bg-[#F5E6E6] rounded-full h-1.5">
            <div
              className="bg-[#C4A0A0] h-1.5 rounded-full transition-all duration-500"
              style={{ width: step === 1 ? '50%' : '100%' }}
            />
          </div>
        </div>

        <h2 className="text-xl font-bold text-[#4A2C2C] mb-1">
          {step === 1 ? 'Perfil del Negocio' : 'Tu plan de inicio'}
        </h2>
        <p className="text-[#9E8A8A] text-sm mb-5">
          {step === 1
            ? 'Eleva la experiencia de tus clientes con el sistema de fidelidad más refinado.'
            : 'Comienza gratis, crece a tu ritmo.'}
        </p>

        {step === 1 ? (
          <form onSubmit={handleRegister} className="space-y-4">
            {/* Nombre del negocio */}
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">
                Nombre del Negocio
              </label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
                <input
                  type="text"
                  value={form.businessName}
                  onChange={e => handleChange('businessName', e.target.value)}
                  placeholder="Ej: Serenity Aesthetics"
                  className="glow-input pl-10"
                  required
                />
              </div>
            </div>

            {/* Categoría */}
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">Categoría</label>
              <div className="relative">
                <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
                <select
                  value={form.category}
                  onChange={e => handleChange('category', e.target.value)}
                  className="glow-input pl-10 appearance-none"
                  required
                >
                  <option value="">Selecciona una categoría</option>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Nombre propietario */}
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">Tu Nombre</label>
              <input
                type="text"
                value={form.ownerName}
                onChange={e => handleChange('ownerName', e.target.value)}
                placeholder="Tu nombre completo"
                className="glow-input"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">Email Profesional</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
                <input
                  type="email"
                  value={form.email}
                  onChange={e => handleChange('email', e.target.value)}
                  placeholder="contacto@tunegocio.com"
                  className="glow-input pl-10"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => handleChange('password', e.target.value)}
                  placeholder="••••••••"
                  className="glow-input pl-10 pr-10"
                  required
                  minLength={6}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9E8A8A]">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" className="glow-btn-primary w-full">
              Continuar Registro →
            </button>
          </form>
        ) : (
          <div>
            {/* Plan trial - por defecto */}
            <div className="border-2 border-[#C4A0A0] bg-[#FDF6F6] rounded-2xl p-4 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[#4A2C2C]">Prueba Gratuita</span>
                <span className="bg-[#C4A0A0] text-white text-xs px-2 py-1 rounded-full font-medium">
                  30 días
                </span>
              </div>
              <p className="text-3xl font-bold text-[#8B5E5E] mb-3">Gratis</p>
              <ul className="space-y-2">
                {PLANS.trial.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-[#4A2C2C]">
                    <CheckCircle2 className="w-4 h-4 text-[#C4A0A0] shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            {/* Planes futuros (referencia) */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {/* Mensual */}
              <div className="border border-[#EDD9D9] rounded-2xl p-3 opacity-60">
                <p className="text-xs text-[#9E8A8A] mb-1">Después</p>
                <p className="font-bold text-[#4A2C2C] text-sm">Mensual</p>
                <p className="text-[#C4A0A0] font-bold">100 Bs/mes</p>
                <p className="text-xs text-[#9E8A8A]">5 trabajadores</p>
              </div>
              {/* Anual */}
              <div className="border border-[#EDD9D9] rounded-2xl p-3 opacity-60">
                <p className="text-xs text-[#9E8A8A] mb-1">Mejor valor</p>
                <p className="font-bold text-[#4A2C2C] text-sm">Anual</p>
                <p className="text-[#C4A0A0] font-bold">1000 Bs/año</p>
                <p className="text-xs text-[#9E8A8A]">Todo ilimitado</p>
              </div>
            </div>

            <form onSubmit={handleRegister}>
              <button
                type="submit"
                disabled={loading}
                className="glow-btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  '¡Comenzar 30 días gratis!'
                )}
              </button>
            </form>
            <button onClick={() => setStep(1)} className="w-full text-center text-sm text-[#9E8A8A] mt-3 hover:text-[#4A2C2C]">
              ← Volver
            </button>
          </div>
        )}
      </div>

      {/* Benefits */}
      <div className="w-full max-w-sm mt-5 space-y-3">
        {[
          { icon: '✨', title: 'Fidelidad Inteligente', desc: 'Niveles automáticos que se sienten personales.' },
          { icon: '📊', title: 'Analítica Profunda', desc: 'Entiende la retención de tus clientes.' },
        ].map(item => (
          <div key={item.title} className="flex items-start gap-3 bg-white rounded-2xl p-4 border border-[#EDD9D9]">
            <span className="text-xl">{item.icon}</span>
            <div>
              <p className="font-semibold text-[#4A2C2C] text-sm">{item.title}</p>
              <p className="text-[#9E8A8A] text-xs">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-6 text-sm text-[#9E8A8A]">
        ¿Ya tienes cuenta?{' '}
        <Link href="/auth/login" className="text-[#C4A0A0] font-semibold hover:underline">
          Iniciar sesión
        </Link>
      </p>
    </div>
  )
}
