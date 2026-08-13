<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Permissions (RBAC catalog) are never truncated — only upserted.
        $this->call([
            PermissionSeeder::class,
            FlushNonRbacSeeder::class,
            SubscriptionPlanSeeder::class,
            ApplicationDatasetSeeder::class,
        ]);
    }
}
