// ============================================================
// GLOWPASS — Types actualizados
// ============================================================

export type UserRole = 'super_admin' | 'admin' | 'worker' | 'client'
export type PlanType = 'basic' | 'pro' | 'premium'
export type BusinessStatus = 'active' | 'inactive' | 'suspended' | 'trial'
export type PlanRequestStatus = 'pending' | 'approved' | 'rejected'

export const PLANS = {
  basic: {
    name: 'Básico', emoji: '🌱',
    price_bob: 149, price_annual_bob: 1490,
    duration_days: 30,
    max_clients: 100, max_workers: 2, max_loyalty_programs: 1,
    features: [
      'Hasta 100 clientes activos','1 programa de fidelidad',
      'Dashboard básico','Tarjeta virtual con logo','Soporte por WhatsApp',
    ],
    highlight: false,
  },
  pro: {
    name: 'Pro', emoji: '⭐',
    price_bob: 299, price_annual_bob: 2990,
    duration_days: 30,
    max_clients: 300, max_workers: 5, max_loyalty_programs: 2,
    features: [
      'Hasta 300 clientes activos','2 programas simultáneos',
      'Notificaciones automáticas','Reportes de retención',
      'Personalización completa de marca','Soporte prioritario',
    ],
    highlight: true,
  },
  premium: {
    name: 'Premium', emoji: '🚀',
    price_bob: 499, price_annual_bob: 4990,
    duration_days: 30,
    max_clients: 9999, max_workers: 999, max_loyalty_programs: 999,
    features: [
      'Clientes ilimitados','Programas ilimitados',
      'Campañas de reactivación automáticas','Analytics avanzado',
      'Onboarding personalizado','Soporte dedicado',
    ],
    highlight: false,
  },
} as const

export type PlanKey = keyof typeof PLANS

export function getPlanLimits(plan: PlanKey) { return PLANS[plan] }
export function canAddLoyaltyProgram(plan: PlanKey, current: number) { return current < PLANS[plan].max_loyalty_programs }
export function canAddWorker(plan: PlanKey, current: number) { return current < PLANS[plan].max_workers }
export function canAddClient(plan: PlanKey, current: number) { return current < PLANS[plan].max_clients }

export interface Profile {
  id: string; email: string; full_name: string | null; avatar_url: string | null
  phone: string | null; birth_date: string | null; role: UserRole
  is_active: boolean; created_at: string; updated_at: string
}

export interface Business {
  id: string; owner_id: string; name: string; slug: string
  category: string | null; description: string | null; logo_url: string | null
  primary_color: string; secondary_color: string; accent_color: string
  stamp_icon: string; card_background_color: string
  address: string | null; phone: string | null; email: string | null
  website: string | null; instagram: string | null; facebook: string | null; tiktok: string | null
  status: BusinessStatus; plan: PlanKey; company_code: string
  max_workers: number; max_clients: number; max_loyalty_programs: number
  is_trial: boolean; plan_started_at: string; plan_expires_at: string | null; trial_ends_at: string | null
  created_at: string; updated_at: string
}

export interface LoyaltyCardTemplate {
  id: string; business_id: string; name: string; description: string | null
  stamps_required: number; reward_description: string
  status: 'active' | 'draft' | 'archived'; image_url: string | null
  sort_order: number; created_at: string; updated_at: string
}

export interface PlanChangeRequest {
  id: string; business_id: string; requested_by: string
  current_plan: PlanKey; requested_plan: PlanKey
  billing_type: 'monthly' | 'annual'; status: PlanRequestStatus
  admin_notes: string | null; reviewed_by: string | null
  reviewed_at: string | null; created_at: string
}

export type PlanChangeRequestWithBusiness = PlanChangeRequest & {
  businesses: Pick<Business, 'name' | 'plan'>
  profiles: Pick<Profile, 'full_name' | 'email'>
}

export interface IssueStampResult {
  success: boolean; stamp_id?: string; card_completed?: boolean
  current_stamps?: number; stamps_required?: number; reward?: string; error?: string
}
