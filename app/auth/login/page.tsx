'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Mail, Lock, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [workerMode, setWorkerMode] = useState(false)
  const [companyCode, setCompanyCode] = useState('')

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.refresh()
      router.push('/')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  async function handleWorkerLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      // Verificar código de empresa
      const { data: business, error: bizError } = await supabase
        .from('businesses')
        .select('id, name, status')
        .eq('company_code', companyCode.toUpperCase())
        .single()

      if (bizError || !business) {
        throw new Error('Código de empresa inválido')
      }
      if (business.status === 'suspended') {
        throw new Error('Esta empresa está suspendida')
      }

      // Login normal
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.refresh()
      router.push('/worker/dashboard')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  async function handleGoogleLogin() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      toast.error('Error con Google')
      setLoading(false)
    }
  }

  async function handleAppleLogin() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'apple',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      toast.error('Error con Apple')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FDF6F6] flex flex-col items-center justify-center px-5 py-10">
      {/* Logo */}
      <div className="mb-8 text-center">
        <div className="w-16 h-16 bg-[#C4A0A0] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-[#4A2C2C]">GlowPass</h1>
        <p className="text-[#9E8A8A] text-sm">Elevating Beauty Loyalty</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-md border border-[#EDD9D9] p-6">
        <h2 className="text-2xl font-bold text-[#4A2C2C] mb-1">Bienvenido de nuevo</h2>
        <p className="text-[#9E8A8A] text-sm mb-6">Accede a tu panel premium</p>

        {/* Toggle modo trabajador */}
        <div className="flex gap-2 mb-5 bg-[#F5E6E6] rounded-2xl p-1">
          <button
            onClick={() => setWorkerMode(false)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
              !workerMode ? 'bg-white text-[#8B5E5E] shadow-sm' : 'text-[#9E8A8A]'
            }`}
          >
            Admin / Cliente
          </button>
          <button
            onClick={() => setWorkerMode(true)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
              workerMode ? 'bg-white text-[#8B5E5E] shadow-sm' : 'text-[#9E8A8A]'
            }`}
          >
            Trabajador
          </button>
        </div>

        <form onSubmit={workerMode ? handleWorkerLogin : handleEmailLogin} className="space-y-4">
          {/* Campo código empresa (solo trabajadores) */}
          {workerMode && (
            <div>
              <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">
                Código de Empresa
              </label>
              <input
                type="text"
                value={companyCode}
                onChange={e => setCompanyCode(e.target.value.toUpperCase())}
                placeholder="Ej: GLOW1234"
                className="glow-input font-mono tracking-widest"
                required
                maxLength={8}
              />
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-[#4A2C2C] mb-1.5">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="nombre@ejemplo.com"
                className="glow-input pl-10"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-[#4A2C2C]">Contraseña</label>
              <Link href="/auth/forgot-password" className="text-xs text-[#C4A0A0] hover:underline">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E8A8A]" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="glow-input pl-10 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9E8A8A]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Botón sign in */}
          <button
            type="submit"
            disabled={loading}
            className="glow-btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              'Iniciar Sesión →'
            )}
          </button>
        </form>

        {/* Separador */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#EDD9D9]" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-xs text-[#9E8A8A] uppercase tracking-wide">
              O continúa con
            </span>
          </div>
        </div>

        {/* Social login */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#F5E6E6] hover:bg-[#EDD9D9] rounded-2xl border border-[#EDD9D9] transition-all text-sm font-medium text-[#4A2C2C]"
          >
            <GoogleIcon />
            Google
          </button>
          <button
            onClick={handleAppleLogin}
            disabled={loading}
            className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#4A2C2C] hover:bg-[#3A1C1C] rounded-2xl transition-all text-sm font-medium text-white"
          >
            <AppleIcon />
            Apple
          </button>
        </div>
      </div>

      {/* Registro */}
      <p className="mt-6 text-sm text-[#9E8A8A]">
        ¿Nuevo en GlowPass?{' '}
        <Link href="/auth/register" className="text-[#C4A0A0] font-semibold hover:underline">
          Solicitar Partnership
        </Link>
      </p>

      <p className="mt-8 text-xs text-[#9E8A8A] text-center">
        <Link href="/privacy" className="hover:underline">Privacidad</Link>
        {' · '}
        <Link href="/terms" className="hover:underline">Términos</Link>
        {' · '}
        <Link href="/support" className="hover:underline">Soporte</Link>
      </p>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
    </svg>
  )
}
