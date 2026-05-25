import { createServiceClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ToggleBusiness({
  params
}: {
  params: { id: string }
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'super_admin') redirect('/auth/login')

  const service = createServiceClient()
  const { data: biz } = await service
    .from('businesses').select('status').eq('id', params.id).single()

  if (biz) {
    const newStatus = (biz.status === 'active' || biz.status === 'trial') ? 'suspended' : 'active'
    await service
      .from('businesses')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', params.id)
  }

  redirect('/super-admin/dashboard')
}
