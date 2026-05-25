import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function RootPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/auth/login')

  switch (profile.role) {
    case 'super_admin': redirect('/super-admin/dashboard')
    case 'admin':       redirect('/admin/dashboard')
    case 'worker':      redirect('/worker/dashboard')
    default:            redirect('/auth/login')
  }
}
