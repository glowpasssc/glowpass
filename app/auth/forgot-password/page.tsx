'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Mail, ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

export default function ForgotPasswordPage() {
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    })
    if (error) {
      toast.error('Error al enviar instrucciones')
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#FDF6F6] flex flex-col">
      {/* Hero image */}
      <div className="h-56 bg-gradient-to-br from-[#C4A0A0] to-[#8B5E5E] relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-20">
          <div className="w-64 h-64 border-4 border-white rounded-full" />
          <div className="absolute w-48 h-48 border-4 border-white rounded-full" />
        </div>
        <div className="absolute top-4 left-4">
          <Link href="/auth/login" className="flex items-center gap-1 text-white/80 hover:text-white text-sm">
            <ArrowLeft className="w-4 h-4" />
            Volver al login
          </Link>
        </div>
      </div>

      <div className="flex-1 px-5 py-8">
        {!sent ? (
          <>
            <h1 className="text-2xl font-bold text-[#4A2C2C] mb-2">¿Olvidaste tu contraseña?</h1>
            <p className="text-[#9E8A8A] text-sm mb-6">
              Ingresa tu email y te enviaremos instrucciones para restablecerla.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <button
                type="submit"
                disabled={loading}
                className="glow-btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : 'Enviar Instrucciones →'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-[#4A2C2C] mb-2">¡Instrucciones enviadas!</h2>
            <p className="text-[#9E8A8A] text-sm mb-6">
              Revisa tu correo <strong className="text-[#4A2C2C]">{email}</strong> y sigue las instrucciones.
            </p>
            <Link href="/auth/login" className="glow-btn-primary inline-block">
              Volver al inicio de sesión
            </Link>
          </div>
        )}

        <p className="text-center text-sm text-[#9E8A8A] mt-8">
          ¿Sigues con problemas?{' '}
          <Link href="/support" className="text-[#C4A0A0] font-semibold hover:underline">
            Contactar concierge
          </Link>
        </p>
      </div>
    </div>
  )
}
