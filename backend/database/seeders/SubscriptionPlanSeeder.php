<?php

namespace Database\Seeders;

use App\Models\SubscriptionPlan;
use Illuminate\Database\Seeder;

class SubscriptionPlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'code' => 'starter',
                'name' => 'Starter',
                'max_users' => 5,
                'ai_requests_monthly' => 10000,
                'price_monthly' => 0,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                ],
            ],
            [
                'code' => 'growth',
                'name' => 'Growth',
                'max_users' => 10,
                'ai_requests_monthly' => 25000,
                'price_monthly' => 249,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                ],
            ],
            [
                'code' => 'professional',
                'name' => 'Professional',
                'max_users' => 25,
                'ai_requests_monthly' => 50000,
                'price_monthly' => 499,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                    ['feature_key' => 'automations', 'enabled' => true],
                ],
            ],
            [
                'code' => 'business',
                'name' => 'Business',
                'max_users' => 50,
                'ai_requests_monthly' => 100000,
                'price_monthly' => 899,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                    ['feature_key' => 'automations', 'enabled' => true],
                    ['feature_key' => 'forecasts', 'enabled' => true],
                ],
            ],
            [
                'code' => 'scale',
                'name' => 'Scale',
                'max_users' => 100,
                'ai_requests_monthly' => 200000,
                'price_monthly' => 1499,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                    ['feature_key' => 'automations', 'enabled' => true],
                    ['feature_key' => 'forecasts', 'enabled' => true],
                    ['feature_key' => 'priority_support', 'enabled' => true],
                ],
            ],
            [
                'code' => 'enterprise',
                'name' => 'Enterprise',
                'max_users' => 500,
                'ai_requests_monthly' => 500000,
                'price_monthly' => 0,
                'currency' => 'AED',
                'metadata' => ['custom_pricing' => true],
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                    ['feature_key' => 'automations', 'enabled' => true],
                    ['feature_key' => 'forecasts', 'enabled' => true],
                    ['feature_key' => 'priority_support', 'enabled' => true],
                    ['feature_key' => 'sso', 'enabled' => true],
                ],
            ],
            [
                'code' => 'enterprise_plus',
                'name' => 'Enterprise Plus',
                'max_users' => 1000,
                'ai_requests_monthly' => 1000000,
                'price_monthly' => 0,
                'currency' => 'AED',
                'metadata' => ['custom_pricing' => true],
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                    ['feature_key' => 'automations', 'enabled' => true],
                    ['feature_key' => 'forecasts', 'enabled' => true],
                    ['feature_key' => 'priority_support', 'enabled' => true],
                    ['feature_key' => 'sso', 'enabled' => true],
                    ['feature_key' => 'dedicated_csm', 'enabled' => true],
                ],
            ],
            [
                'code' => 'finance_suite',
                'name' => 'Finance Suite',
                'max_users' => 20,
                'ai_requests_monthly' => 40000,
                'price_monthly' => 699,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => false],
                    ['feature_key' => 'forecasts', 'enabled' => true],
                ],
            ],
            [
                'code' => 'ops_lite',
                'name' => 'Ops Lite',
                'max_users' => 8,
                'ai_requests_monthly' => 15000,
                'price_monthly' => 149,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => false],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                ],
            ],
            [
                'code' => 'partner',
                'name' => 'Partner',
                'max_users' => 15,
                'ai_requests_monthly' => 30000,
                'price_monthly' => 199,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                ],
            ],
            [
                'code' => 'nonprofit',
                'name' => 'Nonprofit',
                'max_users' => 12,
                'ai_requests_monthly' => 20000,
                'price_monthly' => 99,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => true],
                    ['feature_key' => 'rag_documents', 'enabled' => true],
                ],
            ],
            [
                'code' => 'trial_lab',
                'name' => 'Trial Lab',
                'max_users' => 3,
                'ai_requests_monthly' => 2000,
                'price_monthly' => 0,
                'currency' => 'AED',
                'features' => [
                    ['feature_key' => 'crm', 'enabled' => true],
                    ['feature_key' => 'finance', 'enabled' => true],
                    ['feature_key' => 'ai_chat', 'enabled' => true],
                    ['feature_key' => 'whatsapp_actions', 'enabled' => false],
                    ['feature_key' => 'rag_documents', 'enabled' => false],
                ],
            ],
        ];

        foreach ($plans as $planData) {
            $features = $planData['features'];
            unset($planData['features']);

            $plan = SubscriptionPlan::query()->updateOrCreate(
                ['code' => $planData['code']],
                array_merge($planData, ['is_active' => true])
            );

            foreach ($features as $feature) {
                $plan->features()->updateOrCreate(
                    ['feature_key' => $feature['feature_key']],
                    $feature
                );
            }
        }
    }
}
