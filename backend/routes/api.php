<?php

use App\Http\Controllers\Api\Admin\PlanAdminController;
use App\Http\Controllers\Api\Admin\TenantAdminController;
use App\Http\Controllers\Api\Admin\TenantRbacAdminController;
use App\Http\Controllers\Api\AiActionController;
use App\Http\Controllers\Api\AiConversationController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AutomationController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DocumentController;
use App\Http\Controllers\Api\ForecastController;
use App\Http\Controllers\Api\InvoiceController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\TenantController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json([
    'status' => 'ok',
    'app' => 'Aureon',
    'phase' => 6,
    'vector_store' => config('ai.vector_store'),
    'whatsapp_driver' => config('ai.whatsapp.driver'),
]));

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/plans', [SubscriptionController::class, 'plans']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::patch('/me', [AuthController::class, 'updateProfile']);
    Route::post('/me/password', [AuthController::class, 'changePassword']);

    Route::middleware('platform')->prefix('admin')->group(function () {
        Route::get('/tenants', [TenantAdminController::class, 'index'])
            ->middleware('permission:platform.tenants.view');
        Route::post('/tenants', [TenantAdminController::class, 'store'])
            ->middleware('permission:platform.tenants.manage');
        Route::get('/tenants/{tenant}', [TenantAdminController::class, 'show'])
            ->middleware('permission:platform.tenants.view');
        Route::patch('/tenants/{tenant}', [TenantAdminController::class, 'update'])
            ->middleware('permission:platform.tenants.manage');
        Route::delete('/tenants/{tenant}', [TenantAdminController::class, 'destroy'])
            ->middleware('permission:platform.tenants.manage');
        Route::post('/tenants/{tenant}/suspend', [TenantAdminController::class, 'suspend'])
            ->middleware('permission:platform.tenants.manage');
        Route::post('/tenants/{tenant}/activate', [TenantAdminController::class, 'activate'])
            ->middleware('permission:platform.tenants.manage');
        Route::patch('/tenants/{tenant}/subscription', [TenantAdminController::class, 'updateSubscription'])
            ->middleware('permission:platform.subscriptions.manage');

        Route::get('/plans', [PlanAdminController::class, 'index'])
            ->middleware('permission:platform.plans.manage');
        Route::post('/plans', [PlanAdminController::class, 'store'])
            ->middleware('permission:platform.plans.manage');
        Route::patch('/plans/{plan}', [PlanAdminController::class, 'update'])
            ->middleware('permission:platform.plans.manage');
        Route::delete('/plans/{plan}', [PlanAdminController::class, 'destroy'])
            ->middleware('permission:platform.plans.manage');

        Route::get('/tenants/{tenant}/rbac', [TenantRbacAdminController::class, 'overview'])
            ->middleware('permission:platform.rbac.manage');
        Route::post('/tenants/{tenant}/rbac/reset', [TenantRbacAdminController::class, 'resetRoles'])
            ->middleware('permission:platform.rbac.manage');
        Route::post('/tenants/{tenant}/users', [TenantRbacAdminController::class, 'storeUser'])
            ->middleware('permission:platform.rbac.manage');
        Route::put('/tenants/{tenant}/users/{user}/roles', [TenantRbacAdminController::class, 'syncUserRoles'])
            ->middleware('permission:platform.rbac.manage');
        Route::put('/tenants/{tenant}/roles/{role}/permissions', [TenantRbacAdminController::class, 'syncRolePermissions'])
            ->middleware('permission:platform.rbac.manage');
        Route::patch('/tenants/{tenant}/roles/{role}', [TenantRbacAdminController::class, 'updateRole'])
            ->middleware('permission:platform.rbac.manage');
    });

    Route::middleware('tenant')->group(function () {
        Route::get('/tenant', [TenantController::class, 'show'])
            ->middleware('permission:tenant.view');
        Route::patch('/tenant', [TenantController::class, 'update'])
            ->middleware('permission:tenant.update');

        Route::get('/users', [UserController::class, 'index'])
            ->middleware('permission:users.view');
        Route::post('/users', [UserController::class, 'store'])
            ->middleware('permission:users.create');
        Route::patch('/users/{user}', [UserController::class, 'update'])
            ->middleware('permission:users.update');
        Route::put('/users/{user}/roles', [UserController::class, 'syncRoles'])
            ->middleware('permission:users.assign_roles');

        Route::get('/roles', [RoleController::class, 'index'])
            ->middleware('permission:users.view');

        Route::get('/subscription', [SubscriptionController::class, 'current'])
            ->middleware('permission:billing.view');

        Route::get('/customers', [CustomerController::class, 'index'])
            ->middleware('permission:crm.customers.view');
        Route::post('/customers', [CustomerController::class, 'store'])
            ->middleware('permission:crm.customers.manage');
        Route::get('/customers/{customer}', [CustomerController::class, 'show'])
            ->middleware('permission:crm.customers.view');
        Route::patch('/customers/{customer}', [CustomerController::class, 'update'])
            ->middleware('permission:crm.customers.manage');
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])
            ->middleware('permission:crm.customers.manage');

        Route::get('/invoices/overdue', [InvoiceController::class, 'overdue'])
            ->middleware('permission:finance.invoices.view');
        Route::get('/invoices', [InvoiceController::class, 'index'])
            ->middleware('permission:finance.invoices.view');
        Route::post('/invoices', [InvoiceController::class, 'store'])
            ->middleware('permission:finance.invoices.manage');
        Route::get('/invoices/{invoice}', [InvoiceController::class, 'show'])
            ->middleware('permission:finance.invoices.view');
        Route::patch('/invoices/{invoice}', [InvoiceController::class, 'update'])
            ->middleware('permission:finance.invoices.manage');

        Route::get('/payments', [PaymentController::class, 'index'])
            ->middleware('permission:finance.invoices.view');
        Route::post('/invoices/{invoice}/payments', [PaymentController::class, 'store'])
            ->middleware('permission:finance.payments.manage');

        Route::get('/documents', [DocumentController::class, 'index'])
            ->middleware('permission:ai.documents.manage');
        Route::post('/documents', [DocumentController::class, 'store'])
            ->middleware('permission:ai.documents.manage');
        Route::get('/documents/{document}', [DocumentController::class, 'show'])
            ->middleware('permission:ai.documents.manage');
        Route::get('/documents/{document}/download', [DocumentController::class, 'download'])
            ->middleware('permission:ai.documents.manage');
        Route::delete('/documents/{document}', [DocumentController::class, 'destroy'])
            ->middleware('permission:ai.documents.manage');
        Route::post('/documents/{document}/reindex', [DocumentController::class, 'reindex'])
            ->middleware('permission:ai.documents.manage');

        Route::get('/forecasts', [ForecastController::class, 'overview'])
            ->middleware('permission:finance.invoices.view');
        Route::get('/forecasts/revenue', [ForecastController::class, 'revenue'])
            ->middleware('permission:finance.invoices.view');
        Route::get('/forecasts/cash', [ForecastController::class, 'cash'])
            ->middleware('permission:finance.invoices.view');
        Route::get('/forecasts/churn', [ForecastController::class, 'churn'])
            ->middleware('permission:finance.invoices.view');

        Route::get('/automations', [AutomationController::class, 'index'])
            ->middleware('permission:ai.actions.approve');
        Route::post('/automations', [AutomationController::class, 'store'])
            ->middleware('permission:ai.actions.approve');
        Route::get('/automations/runs', [AutomationController::class, 'runs'])
            ->middleware('permission:ai.actions.approve');
        Route::post('/automations/{automation}/run', [AutomationController::class, 'run'])
            ->middleware('permission:ai.actions.approve');
        Route::patch('/automations/{automation}', [AutomationController::class, 'update'])
            ->middleware('permission:ai.actions.approve');

        Route::get('/ai/suggested', [AiConversationController::class, 'suggested'])
            ->middleware('permission:ai.chat');
        Route::get('/ai/conversations', [AiConversationController::class, 'index'])
            ->middleware('permission:ai.chat');
        Route::post('/ai/conversations', [AiConversationController::class, 'store'])
            ->middleware('permission:ai.chat');
        Route::get('/ai/conversations/{conversation}', [AiConversationController::class, 'show'])
            ->middleware('permission:ai.chat');
        Route::post('/ai/conversations/{conversation}/messages', [AiConversationController::class, 'message'])
            ->middleware('permission:ai.chat');

        Route::get('/ai/actions', [AiActionController::class, 'index'])
            ->middleware('permission:ai.actions.approve');
        Route::get('/ai/actions/{action}', [AiActionController::class, 'show'])
            ->middleware('permission:ai.actions.approve');
        Route::post('/ai/actions/{action}/approve', [AiActionController::class, 'approve'])
            ->middleware('permission:ai.actions.approve');
        Route::post('/ai/actions/{action}/reject', [AiActionController::class, 'reject'])
            ->middleware('permission:ai.actions.approve');
    });
});

