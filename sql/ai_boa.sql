-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Aug 13, 2026 at 08:08 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ai_boa`
--

-- --------------------------------------------------------

--
-- Table structure for table `ai_actions`
--

CREATE TABLE `ai_actions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `conversation_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action_type` varchar(255) NOT NULL,
  `permission` varchar(255) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`payload`)),
  `status` varchar(255) NOT NULL DEFAULT 'planned',
  `executed_at` timestamp NULL DEFAULT NULL,
  `result` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`result`)),
  `error` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ai_actions`
--

INSERT INTO `ai_actions` (`id`, `tenant_id`, `user_id`, `conversation_id`, `action_type`, `permission`, `payload`, `status`, `executed_at`, `result`, `error`, `created_at`, `updated_at`) VALUES
(1, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":1,\"customer_name\":\"Layla Hassan\",\"channel\":\"whatsapp\",\"to\":\"+971501111001\",\"invoice_number\":\"INV-2026-0001\",\"amount_due\":1500,\"currency\":\"AED\",\"message\":\"Reminder for Desert Bloom Trading: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 23:30:20', '2026-08-12 23:30:20'),
(2, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":2,\"customer_name\":\"Omar Al Falasi\",\"channel\":\"whatsapp\",\"to\":\"+971502222002\",\"invoice_number\":\"INV-2026-0002\",\"amount_due\":1875,\"currency\":\"AED\",\"message\":\"Reminder for Gulf Craft Supplies: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 22:30:20', '2026-08-12 22:30:20'),
(3, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":3,\"customer_name\":\"Noor Rahman\",\"channel\":\"whatsapp\",\"to\":\"+971503333003\",\"invoice_number\":\"INV-2026-0003\",\"amount_due\":2250,\"currency\":\"AED\",\"message\":\"Reminder for Marina Operations LLC: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 21:30:20', '2026-08-12 21:30:20'),
(4, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":4,\"customer_name\":\"ABC Trading LLC\",\"channel\":\"whatsapp\",\"to\":\"+971504444004\",\"invoice_number\":\"INV-2026-0004\",\"amount_due\":2625,\"currency\":\"AED\",\"message\":\"Reminder for ABC Trading LLC: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 20:30:20', '2026-08-12 20:30:20'),
(5, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":5,\"customer_name\":\"Huda Al Mazrouei\",\"channel\":\"whatsapp\",\"to\":\"+971505555005\",\"invoice_number\":\"INV-2026-0005\",\"amount_due\":3000,\"currency\":\"AED\",\"message\":\"Reminder for Pearl Ports Agency: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 19:30:20', '2026-08-12 19:30:20'),
(6, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":6,\"customer_name\":\"Samir Nasser\",\"channel\":\"whatsapp\",\"to\":\"+971506666006\",\"invoice_number\":\"INV-2026-0006\",\"amount_due\":3375,\"currency\":\"AED\",\"message\":\"Reminder for Red Sand Logistics: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 18:30:20', '2026-08-12 18:30:20'),
(7, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":7,\"customer_name\":\"Fatima Al Suwaidi\",\"channel\":\"whatsapp\",\"to\":\"+971507777007\",\"invoice_number\":\"INV-2026-0007\",\"amount_due\":3750,\"currency\":\"AED\",\"message\":\"Reminder for Citrus Supply Co: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 17:30:20', '2026-08-12 17:30:20'),
(8, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":8,\"customer_name\":\"Yazan Haddad\",\"channel\":\"whatsapp\",\"to\":\"+971508888008\",\"invoice_number\":\"INV-2026-0008\",\"amount_due\":4125,\"currency\":\"AED\",\"message\":\"Reminder for Northgate Retail: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 16:30:20', '2026-08-12 16:30:20'),
(9, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":9,\"customer_name\":\"Mariam Youssef\",\"channel\":\"whatsapp\",\"to\":\"+971509999009\",\"invoice_number\":\"INV-2026-0009\",\"amount_due\":4500,\"currency\":\"AED\",\"message\":\"Reminder for Bright Bay Interiors: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 15:30:20', '2026-08-12 15:30:20'),
(10, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":10,\"customer_name\":\"Khaled Orabi\",\"channel\":\"whatsapp\",\"to\":\"+971501010010\",\"invoice_number\":\"INV-2026-0010\",\"amount_due\":4875,\"currency\":\"AED\",\"message\":\"Reminder for Sunset Steel Works: please settle the outstanding balance.\"}', 'awaiting_approval', NULL, NULL, NULL, '2026-08-12 14:30:20', '2026-08-12 14:30:20'),
(11, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":11,\"customer_name\":\"Rania El Sayed\",\"channel\":\"whatsapp\",\"to\":\"+971501212012\",\"invoice_number\":\"INV-2026-0011\",\"amount_due\":5250,\"currency\":\"AED\",\"message\":\"Reminder for Azure Fleet Services: please settle the outstanding balance.\"}', 'completed', '2026-08-12 12:30:20', '{\"ok\":true,\"channel\":\"whatsapp\"}', NULL, '2026-08-12 13:30:20', '2026-08-12 13:30:20'),
(12, 1, 17, NULL, 'send_payment_link', 'ai.actions.approve', '{\"customer_id\":12,\"customer_name\":\"Jacob Mensah\",\"channel\":\"whatsapp\",\"to\":\"+971501313013\",\"invoice_number\":\"INV-2026-0012\",\"amount_due\":5625,\"currency\":\"AED\",\"message\":\"Reminder for Sahara Trade Partners: please settle the outstanding balance.\"}', 'rejected', '2026-08-12 11:30:20', NULL, 'Rejected by Finance Manager during review.', '2026-08-12 12:30:20', '2026-08-12 12:30:20'),
(13, 1, 17, NULL, 'send_whatsapp_reminder', 'ai.actions.approve', '{\"customer_id\":1,\"customer_name\":\"Layla Hassan\",\"channel\":\"whatsapp\",\"to\":\"+971501111001\",\"invoice_number\":\"INV-2026-0001\",\"amount_due\":6000,\"currency\":\"AED\",\"message\":\"Reminder for Desert Bloom Trading: please settle the outstanding balance.\"}', 'approved', NULL, NULL, NULL, '2026-08-12 11:30:20', '2026-08-12 11:30:20');

-- --------------------------------------------------------

--
-- Table structure for table `ai_action_approvals`
--

CREATE TABLE `ai_action_approvals` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `action_id` bigint(20) UNSIGNED NOT NULL,
  `decided_by` bigint(20) UNSIGNED DEFAULT NULL,
  `decision` varchar(255) NOT NULL,
  `note` text DEFAULT NULL,
  `decided_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ai_conversations`
--

CREATE TABLE `ai_conversations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ai_messages`
--

CREATE TABLE `ai_messages` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `conversation_id` bigint(20) UNSIGNED NOT NULL,
  `role` varchar(255) NOT NULL,
  `content` longtext NOT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ai_usage_logs`
--

CREATE TABLE `ai_usage_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `conversation_id` bigint(20) UNSIGNED DEFAULT NULL,
  `model` varchar(255) DEFAULT NULL,
  `request_type` varchar(255) NOT NULL,
  `intent` varchar(255) DEFAULT NULL,
  `input_tokens` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `output_tokens` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `cost` decimal(12,6) NOT NULL DEFAULT 0.000000,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action` varchar(255) NOT NULL,
  `subject_type` varchar(255) DEFAULT NULL,
  `subject_id` bigint(20) UNSIGNED DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `automations`
--

CREATE TABLE `automations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `trigger_type` varchar(255) NOT NULL,
  `trigger_config` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`trigger_config`)),
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_run_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `automations`
--

INSERT INTO `automations` (`id`, `tenant_id`, `name`, `trigger_type`, `trigger_config`, `is_active`, `last_run_at`, `created_at`, `updated_at`) VALUES
(1, 1, 'Overdue invoice WhatsApp follow-up', 'invoice_overdue', '{\"min_days_overdue\":1}', 1, '2026-08-12 23:30:19', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(2, 1, 'Overdue escalation to Finance', 'invoice_overdue', '{\"min_days_overdue\":15}', 1, NULL, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(3, 1, '90-day collections urgent path', 'invoice_overdue', '{\"min_days_overdue\":90}', 1, NULL, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(4, 1, 'Weekly overdue digest', 'invoice_overdue', '{\"min_days_overdue\":7}', 1, '2026-08-12 20:30:19', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(5, 1, 'Manual credit-hold review', 'manual', '{\"source\":\"seed\"}', 1, NULL, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(6, 1, 'Manual VIP customer outreach', 'manual', '{\"source\":\"seed\"}', 1, NULL, '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(7, 1, 'Soft reminder day-3', 'invoice_overdue', '{\"min_days_overdue\":3}', 1, '2026-08-12 17:30:20', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(8, 1, 'Hard reminder day-21', 'invoice_overdue', '{\"min_days_overdue\":21}', 1, NULL, '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(9, 1, 'Paused seasonal collections', 'invoice_overdue', '{\"min_days_overdue\":10}', 0, NULL, '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(10, 1, 'Draft invoice nudge (manual)', 'manual', '{\"source\":\"seed\"}', 1, '2026-08-12 14:30:20', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(11, 1, 'Partial-pay balance chase', 'invoice_overdue', '{\"min_days_overdue\":5}', 1, NULL, '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(12, 1, 'Owner escalation digest', 'invoice_overdue', '{\"min_days_overdue\":45}', 1, NULL, '2026-08-13 00:30:20', '2026-08-13 00:30:20');

-- --------------------------------------------------------

--
-- Table structure for table `automation_runs`
--

CREATE TABLE `automation_runs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `automation_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'pending',
  `context` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`context`)),
  `result` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`result`)),
  `error` text DEFAULT NULL,
  `started_at` timestamp NULL DEFAULT NULL,
  `finished_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `automation_steps`
--

CREATE TABLE `automation_steps` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `automation_id` bigint(20) UNSIGNED NOT NULL,
  `position` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `step_type` varchar(255) NOT NULL,
  `config` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`config`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `automation_steps`
--

INSERT INTO `automation_steps` (`id`, `automation_id`, `position`, `step_type`, `config`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'delay', '{\"days\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(2, 1, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(3, 1, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(4, 1, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abOverdue invoice WhatsApp follow-up\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(5, 2, 1, 'delay', '{\"days\":15}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(6, 2, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(7, 2, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(8, 2, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abOverdue escalation to Finance\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(9, 3, 1, 'delay', '{\"days\":90}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(10, 3, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(11, 3, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(12, 3, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00ab90-day collections urgent path\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(13, 4, 1, 'delay', '{\"days\":7}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(14, 4, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(15, 4, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(16, 4, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abWeekly overdue digest\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(17, 5, 1, 'delay', '{\"days\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(18, 5, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(19, 5, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(20, 5, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abManual credit-hold review\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(21, 6, 1, 'delay', '{\"days\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(22, 6, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(23, 6, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(24, 6, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abManual VIP customer outreach\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(25, 7, 1, 'delay', '{\"days\":3}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(26, 7, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(27, 7, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(28, 7, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abSoft reminder day-3\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(29, 8, 1, 'delay', '{\"days\":21}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(30, 8, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(31, 8, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(32, 8, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abHard reminder day-21\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(33, 9, 1, 'delay', '{\"days\":10}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(34, 9, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(35, 9, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(36, 9, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abPaused seasonal collections\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(37, 10, 1, 'delay', '{\"days\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(38, 10, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(39, 10, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(40, 10, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abDraft invoice nudge (manual)\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(41, 11, 1, 'delay', '{\"days\":5}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(42, 11, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(43, 11, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(44, 11, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abPartial-pay balance chase\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(45, 12, 1, 'delay', '{\"days\":45}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(46, 12, 2, 'condition', '{\"field\":\"count\",\"op\":\"gte\",\"value\":1}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(47, 12, 3, 'action', '{\"action\":\"plan_whatsapp_reminder\",\"require_approval\":true}', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(48, 12, 4, 'action', '{\"action\":\"notify_log\",\"message\":\"Automation \\u00abOwner escalation digest\\u00bb queued reminders for Finance review.\"}', '2026-08-13 00:30:20', '2026-08-13 00:30:20');

-- --------------------------------------------------------

--
-- Table structure for table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `whatsapp` varchar(255) DEFAULT NULL,
  `company_name` varchar(255) DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `tenant_id`, `name`, `email`, `phone`, `whatsapp`, `company_name`, `status`, `notes`, `created_at`, `updated_at`) VALUES
(1, 1, 'Layla Hassan', 'layla@desertbloom.ae', '+971501111001', '+971501111001', 'Desert Bloom Trading', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:42', '2026-08-13 00:29:42'),
(2, 1, 'Omar Al Falasi', 'omar@gulfcraft.ae', '+971502222002', '+971502222002', 'Gulf Craft Supplies', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(3, 1, 'Noor Rahman', 'noor@marinaops.ae', '+971503333003', '+971503333003', 'Marina Operations LLC', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(4, 1, 'ABC Trading LLC', 'accounts@abctrading.ae', '+971504444004', '+971504444004', 'ABC Trading LLC', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(5, 1, 'Huda Al Mazrouei', 'huda@pearlports.ae', '+971505555005', '+971505555005', 'Pearl Ports Agency', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(6, 1, 'Samir Nasser', 'samir@redsand.ae', '+971506666006', '+971506666006', 'Red Sand Logistics', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(7, 1, 'Fatima Al Suwaidi', 'fatima@citrussupply.ae', '+971507777007', '+971507777007', 'Citrus Supply Co', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(8, 1, 'Yazan Haddad', 'yazan@northgate.ae', '+971508888008', '+971508888008', 'Northgate Retail', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(9, 1, 'Mariam Youssef', 'mariam@brightbay.ae', '+971509999009', '+971509999009', 'Bright Bay Interiors', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(10, 1, 'Khaled Orabi', 'khaled@sunsetsteel.ae', '+971501010010', '+971501010010', 'Sunset Steel Works', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(11, 1, 'Rania El Sayed', 'rania@azurefleet.ae', '+971501212012', '+971501212012', 'Azure Fleet Services', 'active', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(12, 1, 'Jacob Mensah', 'jacob@saharatrade.ae', '+971501313013', '+971501313013', 'Sahara Trade Partners', 'inactive', 'Seeded account contact for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:43');

-- --------------------------------------------------------

--
-- Table structure for table `documents`
--

CREATE TABLE `documents` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `uploaded_by` bigint(20) UNSIGNED DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `document_type` varchar(255) NOT NULL DEFAULT 'general',
  `access_level` varchar(255) NOT NULL DEFAULT 'company',
  `original_name` varchar(255) NOT NULL,
  `mime_type` varchar(255) DEFAULT NULL,
  `disk` varchar(255) NOT NULL DEFAULT 'local',
  `path` varchar(255) NOT NULL,
  `size_bytes` bigint(20) UNSIGNED NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'pending',
  `chunk_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `error` text DEFAULT NULL,
  `version` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `documents`
--

INSERT INTO `documents` (`id`, `tenant_id`, `uploaded_by`, `title`, `document_type`, `access_level`, `original_name`, `mime_type`, `disk`, `path`, `size_bytes`, `status`, `chunk_count`, `error`, `version`, `created_at`, `updated_at`) VALUES
(1, 1, 2, 'Employee Leave Policy', 'policy', 'company', 'employee-leave-policy.txt', 'text/plain', 'local', 'tenants/1/documents/employee-leave-policy-0.txt', 159, 'indexed', 1, NULL, 1, '2026-08-13 00:29:52', '2026-08-13 00:29:58'),
(2, 1, 2, 'HR Confidential Notes', 'hr', 'hr', 'hr-confidential-notes.txt', 'text/plain', 'local', 'tenants/1/documents/hr-confidential-notes-1.txt', 105, 'indexed', 1, NULL, 1, '2026-08-13 00:29:58', '2026-08-13 00:30:02'),
(3, 1, 2, 'Expense Reimbursement Guide', 'policy', 'finance', 'expense-reimbursement-guide.txt', 'text/plain', 'local', 'tenants/1/documents/expense-reimbursement-guide-2.txt', 104, 'indexed', 1, NULL, 1, '2026-08-13 00:30:02', '2026-08-13 00:30:04'),
(4, 1, 2, 'Customer Credit Policy', 'policy', 'finance', 'customer-credit-policy.txt', 'text/plain', 'local', 'tenants/1/documents/customer-credit-policy-3.txt', 108, 'indexed', 1, NULL, 1, '2026-08-13 00:30:04', '2026-08-13 00:30:07'),
(5, 1, 2, 'Warehouse Safety Manual', 'ops', 'company', 'warehouse-safety-manual.txt', 'text/plain', 'local', 'tenants/1/documents/warehouse-safety-manual-4.txt', 105, 'indexed', 1, NULL, 1, '2026-08-13 00:30:07', '2026-08-13 00:30:09'),
(6, 1, 2, 'WhatsApp Collections Script', 'playbook', 'finance', 'whatsapp-collections-script.txt', 'text/plain', 'local', 'tenants/1/documents/whatsapp-collections-script-5.txt', 88, 'indexed', 1, NULL, 1, '2026-08-13 00:30:09', '2026-08-13 00:30:11'),
(7, 1, 2, 'Vendor Onboarding Checklist', 'ops', 'management', 'vendor-onboarding-checklist.txt', 'text/plain', 'local', 'tenants/1/documents/vendor-onboarding-checklist-6.txt', 100, 'indexed', 1, NULL, 1, '2026-08-13 00:30:11', '2026-08-13 00:30:12'),
(8, 1, 2, 'IT Acceptable Use Policy', 'policy', 'company', 'it-acceptable-use-policy.txt', 'text/plain', 'local', 'tenants/1/documents/it-acceptable-use-policy-7.txt', 107, 'indexed', 1, NULL, 1, '2026-08-13 00:30:12', '2026-08-13 00:30:14'),
(9, 1, 2, 'Sales Discount Matrix', 'playbook', 'management', 'sales-discount-matrix.txt', 'text/plain', 'local', 'tenants/1/documents/sales-discount-matrix-8.txt', 87, 'indexed', 1, NULL, 1, '2026-08-13 00:30:14', '2026-08-13 00:30:15'),
(10, 1, 2, 'AI Assistant Usage Notes', 'playbook', 'company', 'ai-assistant-usage-notes.txt', 'text/plain', 'local', 'tenants/1/documents/ai-assistant-usage-notes-9.txt', 88, 'indexed', 1, NULL, 1, '2026-08-13 00:30:15', '2026-08-13 00:30:16'),
(11, 1, 2, 'Project Handover Template', 'ops', 'management', 'project-handover-template.txt', 'text/plain', 'local', 'tenants/1/documents/project-handover-template-10.txt', 98, 'indexed', 1, NULL, 1, '2026-08-13 00:30:16', '2026-08-13 00:30:18'),
(12, 1, 2, 'Data Retention Schedule', 'policy', 'hr', 'data-retention-schedule.txt', 'text/plain', 'local', 'tenants/1/documents/data-retention-schedule-11.txt', 100, 'indexed', 1, NULL, 1, '2026-08-13 00:30:18', '2026-08-13 00:30:19');

-- --------------------------------------------------------

--
-- Table structure for table `document_chunks`
--

CREATE TABLE `document_chunks` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `document_id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `chunk_index` int(10) UNSIGNED NOT NULL,
  `content` longtext NOT NULL,
  `vector_id` varchar(255) DEFAULT NULL,
  `embedding` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`embedding`)),
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `document_chunks`
--

INSERT INTO `document_chunks` (`id`, `document_id`, `tenant_id`, `chunk_index`, `content`, `vector_id`, `embedding`, `metadata`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 0, 'Demo Trading LLC — Employee Leave Policy\n\nAnnual leave: 30 calendar days.\nSick leave: 15 days with certificate.\nRemote work: up to 2 days/week with approval.', 'doc_1_0_ia53ba', '[0,0,0,0,0,0,0.07392212709545729,0,0,0.07392212709545729,0,0,0,0,0.29568850838182914,0,0,0,0,0,0,0,0.14784425419091457,0,0,0,0,0,0,0,0,0.22176638128637186,0,0,0,0,0,0,0,0,0,0,0,0.14784425419091457,0,0,0,0,0,0,0,0,0,0.07392212709545729,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.14784425419091457,0,0,0.07392212709545729,0.14784425419091457,0,0,0,0,0,0,0,0,0,0.07392212709545729,0,0,0,0.22176638128637186,0,0,0,0,0,0,0,0,0,0,0,0,0,0.4435327625727437,0,0,0.07392212709545729,0,0,0,0,0.14784425419091457,0,0,0,0,0,0,0.14784425419091457,0,0,0,0,0,0,0,0,0.07392212709545729,0,0.14784425419091457,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.14784425419091457,0.14784425419091457,0.07392212709545729,0,0,0,0,0,0,0,0,0,0,0,0,0.22176638128637186,0,0,0.14784425419091457,0,0.22176638128637186,0,0,0,0,0,0,0,0.07392212709545729,0,0,0.07392212709545729,0.14784425419091457,0,0,0,0,0,0,0.14784425419091457,0,0,0,0,0,0,0,0,0.4435327625727437,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.07392212709545729,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":1,\"document_type\":\"policy\",\"access_level\":\"company\",\"created_by\":2,\"version\":null,\"title\":\"Employee Leave Policy\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:29:53', '2026-08-13 00:29:58'),
(2, 2, 1, 0, 'HR Confidential: Probation exit checklist is restricted.\nSalary bands are not shared with sales managers.', 'doc_2_0_3nmvci', '[0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0.4390570399587614,0,0,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.329292779969071,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0.10976425998969035,0,0,0.2195285199793807,0,0,0.2195285199793807,0,0,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0.329292779969071,0,0,0,0,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2195285199793807,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10976425998969035,0,0,0,0,0,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":2,\"document_type\":\"hr\",\"access_level\":\"hr\",\"created_by\":2,\"version\":null,\"title\":\"HR Confidential Notes\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:29:58', '2026-08-13 00:30:02'),
(3, 3, 1, 0, 'Expenses above AED 500 need Finance Manager pre-approval.\nSubmit receipts within 14 days via the portal.', 'doc_3_0_ry9s0e', '[0,0.1091089451179962,0,0,0.2182178902359924,0,0.1091089451179962,0,0,0,0,0,0,0,0,0,0,0,0,0,0.1091089451179962,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2182178902359924,0,0,0,0,0,0,0,0,0,0.1091089451179962,0.2182178902359924,0.1091089451179962,0,0,0,0,0,0,0,0,0,0.1091089451179962,0,0.2182178902359924,0.2182178902359924,0.1091089451179962,0,0,0,0,0,0,0,0,0,0,0,0,0,0.1091089451179962,0,0,0,0,0,0,0,0.2182178902359924,0,0,0,0,0,0,0,0,0,0,0.2182178902359924,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.1091089451179962,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2182178902359924,0,0,0,0.2182178902359924,0.1091089451179962,0,0,0,0,0,0,0,0.1091089451179962,0,0,0,0,0,0,0.1091089451179962,0,0,0.2182178902359924,0,0,0.1091089451179962,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2182178902359924,0.1091089451179962,0.2182178902359924,0,0,0,0,0,0,0,0,0,0,0,0,0,0.3273268353539886,0.2182178902359924,0,0,0,0,0.2182178902359924,0,0,0,0,0,0,0,0,0,0.2182178902359924,0,0,0,0,0,0,0,0,0,0,0,0,0,0.1091089451179962,0]', '{\"tenant_id\":1,\"document_id\":3,\"document_type\":\"policy\",\"access_level\":\"finance\",\"created_by\":2,\"version\":null,\"title\":\"Expense Reimbursement Guide\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:02', '2026-08-13 00:30:04'),
(4, 4, 1, 0, 'Net-30 for active accounts. Overdue beyond 60 days pauses new orders.\nCredit limit reviews happen quarterly.', 'doc_4_0_qfijfe', '[0,0,0.20519567041703082,0,0.10259783520851541,0,0,0,0.10259783520851541,0,0,0,0,0,0,0.20519567041703082,0,0,0.10259783520851541,0,0,0,0,0,0.30779350562554625,0,0,0,0.20519567041703082,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0.10259783520851541,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0.20519567041703082,0,0,0,0.20519567041703082,0,0,0,0.20519567041703082,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0.41039134083406165,0,0,0.10259783520851541,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.30779350562554625,0,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0,0.30779350562554625,0.20519567041703082]', '{\"tenant_id\":1,\"document_id\":4,\"document_type\":\"policy\",\"access_level\":\"finance\",\"created_by\":2,\"version\":null,\"title\":\"Customer Credit Policy\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:04', '2026-08-13 00:30:07'),
(5, 5, 1, 0, 'PPE required in Zone B. Forklift certification mandatory.\nIncident reports must be filed within 24 hours.', 'doc_5_0_wqytov', '[0,0.125,0.125,0,0.375,0,0,0.25,0,0.25,0,0,0,0,0,0,0,0,0,0,0.125,0,0,0.125,0,0,0.25,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.25,0,0,0,0,0,0.25,0,0.125,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.25,0,0,0,0,0,0.25,0,0,0,0,0,0,0,0,0,0,0,0.25,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.125,0,0,0,0,0,0,0,0,0.25,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.25,0,0.125,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.125,0,0,0,0,0,0,0,0,0,0,0,0,0.125,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.25,0,0,0,0,0,0,0,0,0,0.125,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.125,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":5,\"document_type\":\"ops\",\"access_level\":\"company\",\"created_by\":2,\"version\":null,\"title\":\"Warehouse Safety Manual\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:07', '2026-08-13 00:30:09'),
(6, 6, 1, 0, 'Friendly reminder day 3. Formal notice day 10.\nEscalate to Finance Manager after day 21.', 'doc_6_0_y6tfbo', '[0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.21693045781865616,0.21693045781865616,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.32539568672798425,0,0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0.6507913734559685,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10846522890932808,0,0,0,0,0,0,0,0,0,0,0,0,0,0.21693045781865616,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10846522890932808,0]', '{\"tenant_id\":1,\"document_id\":6,\"document_type\":\"playbook\",\"access_level\":\"finance\",\"created_by\":2,\"version\":null,\"title\":\"WhatsApp Collections Script\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:09', '2026-08-13 00:30:11'),
(7, 7, 1, 0, 'Collect trade license, IBAN letter, and insurance certificate.\nApprove in Approvals before first PO.', 'doc_7_0_vnxsno', '[0,0,0.12909944487358055,0,0,0,0.12909944487358055,0,0,0,0.2581988897471611,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2581988897471611,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2581988897471611,0,0.2581988897471611,0,0,0,0,0,0,0,0.12909944487358055,0,0,0.2581988897471611,0,0,0,0,0,0,0.12909944487358055,0,0,0,0.2581988897471611,0,0,0,0.2581988897471611,0,0,0,0,0,0,0.2581988897471611,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.12909944487358055,0,0.2581988897471611,0,0,0,0,0,0,0,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.12909944487358055,0,0,0.2581988897471611,0,0,0,0,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0,0,0.12909944487358055,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2581988897471611,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2581988897471611,0,0,0,0,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":7,\"document_type\":\"ops\",\"access_level\":\"management\",\"created_by\":2,\"version\":null,\"title\":\"Vendor Onboarding Checklist\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:11', '2026-08-13 00:30:12'),
(8, 8, 1, 0, 'Company devices are monitored. No personal cloud sync of finance files.\nReport lost devices within 2 hours.', 'doc_8_0_ij0cbm', '[0,0,0,0,0.2,0,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.1,0,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2,0,0,0,0,0,0,0,0,0,0.2,0,0,0,0,0,0,0,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2,0,0,0,0,0,0,0,0,0,0.4,0,0,0,0,0,0,0,0,0.2,0,0,0,0,0,0,0.1,0,0,0,0,0,0.5,0,0,0,0,0,0,0,0,0,0,0,0.2,0.3,0,0,0.2,0,0,0,0,0,0.1,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.2,0,0,0,0,0,0,0,0,0.2,0,0,0.2,0,0,0,0,0,0,0,0,0.1,0,0,0,0.1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":8,\"document_type\":\"policy\",\"access_level\":\"company\",\"created_by\":2,\"version\":null,\"title\":\"IT Acceptable Use Policy\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:12', '2026-08-13 00:30:14'),
(9, 9, 1, 0, 'Up to 5% desk discount. 10% requires Business Admin.\nAbove 15% requires Owner approval.', 'doc_9_0_bqfmdu', '[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0.13483997249264842,0,0.13483997249264842,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.5393598899705937,0,0.26967994498529685,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":9,\"document_type\":\"playbook\",\"access_level\":\"management\",\"created_by\":2,\"version\":null,\"title\":\"Sales Discount Matrix\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:14', '2026-08-13 00:30:15'),
(10, 10, 1, 0, 'Use AI for overdue summaries and document Q&A.\nWhatsApp actions always require approval.', 'doc_10_0_bi27kb', '[0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0.26967994498529685,0,0,0.13483997249264842,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.13483997249264842,0,0,0,0.13483997249264842,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0,0,0.26967994498529685,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":10,\"document_type\":\"playbook\",\"access_level\":\"company\",\"created_by\":2,\"version\":null,\"title\":\"AI Assistant Usage Notes\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:15', '2026-08-13 00:30:16'),
(11, 11, 1, 0, 'Include budget vs spent, open tasks, and client contacts.\nArchive documents under Projects folder.', 'doc_11_0_bl5hv5', '[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10482848367219183,0,0,0,0,0,0,0,0.10482848367219183,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.20965696734438366,0,0,0,0.20965696734438366,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10482848367219183,0,0.4193139346887673,0,0,0,0,0,0.20965696734438366,0,0,0,0,0,0,0,0.20965696734438366,0,0,0,0,0,0,0,0,0,0,0,0,0.20965696734438366,0,0.10482848367219183,0.20965696734438366,0,0,0,0,0,0,0,0,0,0,0,0.20965696734438366,0,0,0,0,0.4193139346887673,0,0,0,0,0,0,0,0.4193139346887673,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10482848367219183,0,0,0,0,0,0,0,0.10482848367219183,0,0,0,0,0,0,0,0,0,0.10482848367219183,0.20965696734438366,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10482848367219183,0,0.10482848367219183,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10482848367219183,0,0,0,0,0.10482848367219183,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":11,\"document_type\":\"ops\",\"access_level\":\"management\",\"created_by\":2,\"version\":null,\"title\":\"Project Handover Template\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:16', '2026-08-13 00:30:18'),
(12, 12, 1, 0, 'Invoices retained 7 years. HR files retained 5 years after exit.\nChat exports purge after 24 months.', 'doc_12_0_ygq3q6', '[0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0.10259783520851541,0,0.20519567041703082,0.41039134083406165,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.41039134083406165,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0.10259783520851541,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.10259783520851541,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0.41039134083406165,0,0,0,0,0,0.20519567041703082,0,0,0.20519567041703082,0,0,0,0,0,0,0,0,0,0]', '{\"tenant_id\":1,\"document_id\":12,\"document_type\":\"policy\",\"access_level\":\"hr\",\"created_by\":2,\"version\":null,\"title\":\"Data Retention Schedule\",\"embedding_model\":\"local-hash-v1\",\"vector_backend\":\"pinecone\",\"namespace\":\"tenant_1\"}', '2026-08-13 00:30:18', '2026-08-13 00:30:19');

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `forecast_snapshots`
--

CREATE TABLE `forecast_snapshots` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `forecast_type` varchar(255) NOT NULL,
  `horizon` varchar(255) NOT NULL DEFAULT '30d',
  `series` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`series`)),
  `prediction` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`prediction`)),
  `explanation` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`explanation`)),
  `model` varchar(255) NOT NULL DEFAULT 'linear_trend_v1',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `forecast_snapshots`
--

INSERT INTO `forecast_snapshots` (`id`, `tenant_id`, `forecast_type`, `horizon`, `series`, `prediction`, `explanation`, `model`, `created_at`, `updated_at`) VALUES
(1, 1, 'revenue', '3m', '[{\"period\":\"2026-03\",\"actual\":61500,\"forecast\":61000},{\"period\":\"2026-04\",\"actual\":56000,\"forecast\":57800},{\"period\":\"2026-05\",\"actual\":54500,\"forecast\":54600},{\"period\":\"2026-06\",\"actual\":49000,\"forecast\":51400},{\"period\":\"2026-07\",\"actual\":47500,\"forecast\":48200},{\"period\":\"2026-08\",\"actual\":42000,\"forecast\":45000}]', '{\"next_3_months\":[52000,54500,57100],\"confidence\":0.78}', '{\"summary\":\"Linear trend from recent invoice totals with seasonal uplift for Ramadan retail.\"}', 'linear_trend_v1', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(2, 1, 'cash', '3m', '[{\"period\":\"2026-03\",\"actual\":61500,\"forecast\":61000},{\"period\":\"2026-04\",\"actual\":56000,\"forecast\":57800},{\"period\":\"2026-05\",\"actual\":54500,\"forecast\":54600},{\"period\":\"2026-06\",\"actual\":49000,\"forecast\":51400},{\"period\":\"2026-07\",\"actual\":47500,\"forecast\":48200},{\"period\":\"2026-08\",\"actual\":42000,\"forecast\":45000}]', '{\"cash_in\":[38000,41000,43500],\"cash_out\":[22000,24000,25000]}', '{\"summary\":\"Cash projection from open balances and historical collection velocity.\"}', 'linear_trend_v1', '2026-08-13 00:30:20', '2026-08-13 00:30:20'),
(3, 1, 'churn', 'now', '[{\"customer_id\":1,\"customer_name\":\"Layla Hassan\",\"score\":0.25,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":2,\"customer_name\":\"Omar Al Falasi\",\"score\":0.31,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":3,\"customer_name\":\"Noor Rahman\",\"score\":0.37,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":4,\"customer_name\":\"ABC Trading LLC\",\"score\":0.43,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":5,\"customer_name\":\"Huda Al Mazrouei\",\"score\":0.49,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":6,\"customer_name\":\"Samir Nasser\",\"score\":0.55,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":7,\"customer_name\":\"Fatima Al Suwaidi\",\"score\":0.61,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":8,\"customer_name\":\"Yazan Haddad\",\"score\":0.6699999999999999,\"reason\":\"Healthy payment history with minor lag\"},{\"customer_id\":9,\"customer_name\":\"Mariam Youssef\",\"score\":0.73,\"reason\":\"Repeated overdue invoices\"},{\"customer_id\":10,\"customer_name\":\"Khaled Orabi\",\"score\":0.79,\"reason\":\"Repeated overdue invoices\"},{\"customer_id\":11,\"customer_name\":\"Rania El Sayed\",\"score\":0.85,\"reason\":\"Repeated overdue invoices\"},{\"customer_id\":12,\"customer_name\":\"Jacob Mensah\",\"score\":0.9099999999999999,\"reason\":\"Repeated overdue invoices\"}]', '{\"high_risk_count\":4,\"watch_count\":5}', '{\"summary\":\"Churn risk ranked from overdue aging and inactivity signals.\"}', 'linear_trend_v1', '2026-08-13 00:30:20', '2026-08-13 00:30:20');

-- --------------------------------------------------------

--
-- Table structure for table `inventory_items`
--

CREATE TABLE `inventory_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `sku` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `qty_on_hand` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `reorder_level` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `inventory_items`
--

INSERT INTO `inventory_items` (`id`, `tenant_id`, `sku`, `name`, `qty_on_hand`, `reorder_level`, `status`, `created_at`, `updated_at`) VALUES
(1, 1, 'SKU-100', 'Shipping cartons', 8, 20, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(2, 1, 'SKU-220', 'Thermal labels', 120, 50, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(3, 1, 'SKU-330', 'Packing tape', 3, 15, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(4, 1, 'SKU-401', 'Bubble wrap rolls', 18, 25, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(5, 1, 'SKU-402', 'Pallet wrap', 6, 12, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(6, 1, 'SKU-510', 'Safety gloves (L)', 40, 30, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(7, 1, 'SKU-511', 'Safety helmets', 9, 10, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(8, 1, 'SKU-620', 'Barcode scanners', 4, 5, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(9, 1, 'SKU-630', 'Handheld printers', 2, 4, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(10, 1, 'SKU-710', 'Cold packs', 55, 40, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(11, 1, 'SKU-720', 'Insulated liners', 14, 20, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(12, 1, 'SKU-800', 'Return totes', 22, 15, 'active', '2026-08-13 00:30:19', '2026-08-13 00:30:19');

-- --------------------------------------------------------

--
-- Table structure for table `invoices`
--

CREATE TABLE `invoices` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `number` varchar(255) NOT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'draft',
  `currency` varchar(3) NOT NULL DEFAULT 'AED',
  `subtotal` decimal(14,2) NOT NULL DEFAULT 0.00,
  `tax_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `amount_paid` decimal(14,2) NOT NULL DEFAULT 0.00,
  `balance_due` decimal(14,2) NOT NULL DEFAULT 0.00,
  `issue_date` date NOT NULL,
  `due_date` date NOT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `invoices`
--

INSERT INTO `invoices` (`id`, `tenant_id`, `customer_id`, `number`, `status`, `currency`, `subtotal`, `tax_total`, `total`, `amount_paid`, `balance_due`, `issue_date`, `due_date`, `notes`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'INV-2026-0001', 'paid', 'AED', 30000.00, 1500.00, 31500.00, 31500.00, 0.00, '2026-07-04', '2026-08-03', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:43', '2026-08-13 00:29:45'),
(2, 1, 2, 'INV-2026-0002', 'overdue', 'AED', 28800.00, 1440.00, 30240.00, 3000.00, 27240.00, '2026-07-09', '2026-08-08', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:45', '2026-08-13 00:29:46'),
(3, 1, 3, 'INV-2026-0003', 'overdue', 'AED', 6000.00, 300.00, 6300.00, 0.00, 6300.00, '2026-06-04', '2026-07-04', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:46', '2026-08-13 00:29:46'),
(4, 1, 4, 'INV-2026-0004', 'overdue', 'AED', 20200.00, 1010.00, 21210.00, 0.00, 21210.00, '2026-03-26', '2026-04-25', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:47', '2026-08-13 00:29:47'),
(5, 1, 5, 'INV-2026-0005', 'sent', 'AED', 51800.00, 2590.00, 54390.00, 0.00, 54390.00, '2026-08-10', '2026-08-25', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:47', '2026-08-13 00:29:48'),
(6, 1, 6, 'INV-2026-0006', 'paid', 'AED', 6400.00, 320.00, 6720.00, 6720.00, 0.00, '2026-06-19', '2026-07-19', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:48', '2026-08-13 00:29:49'),
(7, 1, 7, 'INV-2026-0007', 'overdue', 'AED', 13000.00, 650.00, 13650.00, 5000.00, 8650.00, '2026-05-25', '2026-06-29', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(8, 1, 8, 'INV-2026-0008', 'overdue', 'AED', 10300.00, 515.00, 10815.00, 0.00, 10815.00, '2026-05-05', '2026-06-04', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(9, 1, 9, 'INV-2026-0009', 'sent', 'AED', 7950.00, 397.50, 8347.50, 0.00, 8347.50, '2026-08-12', '2026-09-02', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(10, 1, 10, 'INV-2026-0010', 'paid', 'AED', 10900.00, 545.00, 11445.00, 11445.00, 0.00, '2026-07-24', '2026-08-08', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(11, 1, 11, 'INV-2026-0011', 'overdue', 'AED', 6860.00, 343.00, 7203.00, 0.00, 7203.00, '2026-07-19', '2026-08-05', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(12, 1, 12, 'INV-2026-0012', 'draft', 'AED', 6000.00, 300.00, 6300.00, 0.00, 6300.00, '2026-08-13', '2026-09-12', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(13, 1, 1, 'INV-2026-0013', 'overdue', 'AED', 21000.00, 1050.00, 22050.00, 1500.00, 20550.00, '2026-07-16', '2026-08-07', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(14, 1, 2, 'INV-2026-0014', 'overdue', 'AED', 7120.00, 356.00, 7476.00, 0.00, 7476.00, '2026-03-06', '2026-04-10', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(15, 1, 3, 'INV-2026-0015', 'sent', 'AED', 4300.00, 215.00, 4515.00, 0.00, 4515.00, '2026-08-11', '2026-08-31', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(16, 1, 4, 'INV-2026-0016', 'paid', 'AED', 30000.00, 1500.00, 31500.00, 31500.00, 0.00, '2026-05-15', '2026-06-14', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(17, 1, 5, 'INV-2026-0017', 'overdue', 'AED', 28800.00, 1440.00, 30240.00, 0.00, 30240.00, '2026-07-22', '2026-08-04', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(18, 1, 6, 'INV-2026-0018', 'overdue', 'AED', 6000.00, 300.00, 6300.00, 0.00, 6300.00, '2026-06-09', '2026-07-06', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:50', '2026-08-13 00:29:51'),
(19, 1, 7, 'INV-2026-0019', 'overdue', 'AED', 20200.00, 1010.00, 21210.00, 0.00, 21210.00, '2026-05-10', '2026-06-06', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(20, 1, 8, 'INV-2026-0020', 'overdue', 'AED', 51800.00, 2590.00, 54390.00, 2200.00, 52190.00, '2026-07-14', '2026-08-06', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(21, 1, 9, 'INV-2026-0021', 'overdue', 'AED', 6400.00, 320.00, 6720.00, 0.00, 6720.00, '2026-03-16', '2026-04-17', 'Seeded finance document for Demo Trading LLC.', '2026-08-13 00:29:52', '2026-08-13 00:29:52');

-- --------------------------------------------------------

--
-- Table structure for table `invoice_items`
--

CREATE TABLE `invoice_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `invoice_id` bigint(20) UNSIGNED NOT NULL,
  `description` varchar(255) NOT NULL,
  `quantity` decimal(12,2) NOT NULL DEFAULT 1.00,
  `unit_price` decimal(14,2) NOT NULL DEFAULT 0.00,
  `tax_rate` decimal(5,2) NOT NULL DEFAULT 0.00,
  `line_subtotal` decimal(14,2) NOT NULL DEFAULT 0.00,
  `line_tax` decimal(14,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `invoice_items`
--

INSERT INTO `invoice_items` (`id`, `invoice_id`, `description`, `quantity`, `unit_price`, `tax_rate`, `line_subtotal`, `line_tax`, `line_total`, `created_at`, `updated_at`) VALUES
(1, 1, 'Consulting package', 1.00, 12000.00, 5.00, 12000.00, 600.00, 12600.00, '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(2, 1, 'Annual support retainer', 1.00, 18000.00, 5.00, 18000.00, 900.00, 18900.00, '2026-08-13 00:29:43', '2026-08-13 00:29:43'),
(3, 2, 'Warehouse fittings', 8.00, 850.00, 5.00, 6800.00, 340.00, 7140.00, '2026-08-13 00:29:45', '2026-08-13 00:29:45'),
(4, 2, 'Equipment supply', 1.00, 22000.00, 5.00, 22000.00, 1100.00, 23100.00, '2026-08-13 00:29:45', '2026-08-13 00:29:45'),
(5, 3, 'Installation labour', 1.00, 1500.00, 5.00, 1500.00, 75.00, 1575.00, '2026-08-13 00:29:46', '2026-08-13 00:29:46'),
(6, 3, 'Monthly operations support', 1.00, 4500.00, 5.00, 4500.00, 225.00, 4725.00, '2026-08-13 00:29:46', '2026-08-13 00:29:46'),
(7, 4, 'Annual support retainer', 1.00, 18000.00, 5.00, 18000.00, 900.00, 18900.00, '2026-08-13 00:29:47', '2026-08-13 00:29:47'),
(8, 4, 'Customs clearance service', 1.00, 2200.00, 5.00, 2200.00, 110.00, 2310.00, '2026-08-13 00:29:47', '2026-08-13 00:29:47'),
(9, 5, 'Equipment supply', 2.00, 22000.00, 5.00, 44000.00, 2200.00, 46200.00, '2026-08-13 00:29:48', '2026-08-13 00:29:48'),
(10, 5, 'Fleet maintenance bundle', 1.00, 7800.00, 5.00, 7800.00, 390.00, 8190.00, '2026-08-13 00:29:48', '2026-08-13 00:29:48'),
(11, 6, 'Monthly operations support', 1.00, 4500.00, 5.00, 4500.00, 225.00, 4725.00, '2026-08-13 00:29:48', '2026-08-13 00:29:48'),
(12, 6, 'POS terminals lease', 2.00, 950.00, 5.00, 1900.00, 95.00, 1995.00, '2026-08-13 00:29:48', '2026-08-13 00:29:48'),
(13, 7, 'Customs clearance service', 3.00, 2200.00, 5.00, 6600.00, 330.00, 6930.00, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(14, 7, 'Marketing campaign kit', 1.00, 6400.00, 5.00, 6400.00, 320.00, 6720.00, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(15, 8, 'Fleet maintenance bundle', 1.00, 7800.00, 5.00, 7800.00, 390.00, 8190.00, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(16, 8, 'Cold-chain packaging', 20.00, 125.00, 5.00, 2500.00, 125.00, 2625.00, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(17, 9, 'POS terminals lease', 5.00, 950.00, 5.00, 4750.00, 237.50, 4987.50, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(18, 9, 'Staff training workshop', 1.00, 3200.00, 5.00, 3200.00, 160.00, 3360.00, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(19, 10, 'Marketing campaign kit', 1.00, 6400.00, 5.00, 6400.00, 320.00, 6720.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(20, 10, 'ERP onboarding hours', 10.00, 450.00, 5.00, 4500.00, 225.00, 4725.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(21, 11, 'Cold-chain packaging', 40.00, 125.00, 5.00, 5000.00, 250.00, 5250.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(22, 11, 'Spare parts consignment', 6.00, 310.00, 5.00, 1860.00, 93.00, 1953.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(23, 12, 'Staff training workshop', 1.00, 3200.00, 5.00, 3200.00, 160.00, 3360.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(24, 12, 'Site safety audit', 1.00, 2800.00, 5.00, 2800.00, 140.00, 2940.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(25, 13, 'ERP onboarding hours', 20.00, 450.00, 5.00, 9000.00, 450.00, 9450.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(26, 13, 'Consulting package', 1.00, 12000.00, 5.00, 12000.00, 600.00, 12600.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(27, 14, 'Spare parts consignment', 12.00, 310.00, 5.00, 3720.00, 186.00, 3906.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(28, 14, 'Warehouse fittings', 4.00, 850.00, 5.00, 3400.00, 170.00, 3570.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(29, 15, 'Site safety audit', 1.00, 2800.00, 5.00, 2800.00, 140.00, 2940.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(30, 15, 'Installation labour', 1.00, 1500.00, 5.00, 1500.00, 75.00, 1575.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(31, 16, 'Consulting package', 1.00, 12000.00, 5.00, 12000.00, 600.00, 12600.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(32, 16, 'Annual support retainer', 1.00, 18000.00, 5.00, 18000.00, 900.00, 18900.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(33, 17, 'Warehouse fittings', 8.00, 850.00, 5.00, 6800.00, 340.00, 7140.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(34, 17, 'Equipment supply', 1.00, 22000.00, 5.00, 22000.00, 1100.00, 23100.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(35, 18, 'Installation labour', 1.00, 1500.00, 5.00, 1500.00, 75.00, 1575.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(36, 18, 'Monthly operations support', 1.00, 4500.00, 5.00, 4500.00, 225.00, 4725.00, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(37, 19, 'Annual support retainer', 1.00, 18000.00, 5.00, 18000.00, 900.00, 18900.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(38, 19, 'Customs clearance service', 1.00, 2200.00, 5.00, 2200.00, 110.00, 2310.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(39, 20, 'Equipment supply', 2.00, 22000.00, 5.00, 44000.00, 2200.00, 46200.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(40, 20, 'Fleet maintenance bundle', 1.00, 7800.00, 5.00, 7800.00, 390.00, 8190.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(41, 21, 'Monthly operations support', 1.00, 4500.00, 5.00, 4500.00, 225.00, 4725.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52'),
(42, 21, 'POS terminals lease', 2.00, 950.00, 5.00, 1900.00, 95.00, 1995.00, '2026-08-13 00:29:52', '2026-08-13 00:29:52');

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_08_12_094238_create_personal_access_tokens_table', 1),
(5, '2026_08_12_100000_create_tenants_table', 1),
(6, '2026_08_12_100001_add_tenant_fields_to_users_table', 1),
(7, '2026_08_12_100002_create_rbac_tables', 1),
(8, '2026_08_12_100003_create_subscription_tables', 1),
(9, '2026_08_12_100004_create_audit_logs_table', 1),
(10, '2026_08_12_110000_create_crm_finance_tables', 1),
(11, '2026_08_12_120000_create_ai_tables', 1),
(12, '2026_08_12_130000_create_documents_tables', 1),
(13, '2026_08_12_140000_create_agents_ops_automation_tables', 1);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `invoice_id` bigint(20) UNSIGNED NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `currency` varchar(3) NOT NULL DEFAULT 'AED',
  `method` varchar(255) NOT NULL DEFAULT 'bank_transfer',
  `paid_at` date NOT NULL,
  `reference` varchar(255) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `tenant_id`, `invoice_id`, `amount`, `currency`, `method`, `paid_at`, `reference`, `notes`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 31500.00, 'AED', 'bank_transfer', '2026-08-05', 'TRX-PAID-001', NULL, '2026-08-13 00:29:45', '2026-08-13 00:29:45'),
(2, 1, 2, 3000.00, 'AED', 'card', '2026-08-11', 'TRX-PART-002', NULL, '2026-08-13 00:29:45', '2026-08-13 00:29:45'),
(3, 1, 6, 6720.00, 'AED', 'card', '2026-07-21', 'TRX-PAID-006', NULL, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(4, 1, 7, 5000.00, 'AED', 'card', '2026-08-11', 'TRX-PART-007', NULL, '2026-08-13 00:29:49', '2026-08-13 00:29:49'),
(5, 1, 10, 11445.00, 'AED', 'card', '2026-08-10', 'TRX-PAID-010', NULL, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(6, 1, 13, 1500.00, 'AED', 'card', '2026-08-11', 'TRX-PART-013', NULL, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(7, 1, 16, 31500.00, 'AED', 'card', '2026-06-16', 'TRX-PAID-016', NULL, '2026-08-13 00:29:50', '2026-08-13 00:29:50'),
(8, 1, 20, 2200.00, 'AED', 'card', '2026-08-11', 'TRX-PART-020', NULL, '2026-08-13 00:29:52', '2026-08-13 00:29:52');

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `group_name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `slug`, `group_name`, `created_at`, `updated_at`) VALUES
(1, 'View tenant', 'tenant.view', 'tenant', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(2, 'Update tenant', 'tenant.update', 'tenant', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(3, 'View users', 'users.view', 'users', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(4, 'Create users', 'users.create', 'users', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(5, 'Update users', 'users.update', 'users', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(6, 'Assign roles', 'users.assign_roles', 'users', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(7, 'View billing', 'billing.view', 'billing', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(8, 'Manage billing', 'billing.manage', 'billing', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(9, 'View customers', 'crm.customers.view', 'crm', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(10, 'Manage customers', 'crm.customers.manage', 'crm', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(11, 'View invoices', 'finance.invoices.view', 'finance', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(12, 'Manage invoices', 'finance.invoices.manage', 'finance', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(13, 'Manage payments', 'finance.payments.manage', 'finance', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(14, 'Use AI chat', 'ai.chat', 'ai', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(15, 'Approve AI actions', 'ai.actions.approve', 'ai', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(16, 'Manage AI documents', 'ai.documents.manage', 'ai', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(17, 'View tenants (platform)', 'platform.tenants.view', 'platform', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(18, 'Manage plans (platform)', 'platform.plans.manage', 'platform', '2026-08-12 04:36:00', '2026-08-12 04:36:00'),
(19, 'Manage tenants (platform)', 'platform.tenants.manage', 'platform', '2026-08-12 23:12:33', '2026-08-12 23:12:33'),
(20, 'Manage subscriptions (platform)', 'platform.subscriptions.manage', 'platform', '2026-08-12 23:12:33', '2026-08-12 23:12:33'),
(21, 'Manage tenant RBAC (platform)', 'platform.rbac.manage', 'platform', '2026-08-12 23:12:33', '2026-08-12 23:12:33');

-- --------------------------------------------------------

--
-- Table structure for table `personal_access_tokens`
--

CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `plan_features`
--

CREATE TABLE `plan_features` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `plan_id` bigint(20) UNSIGNED NOT NULL,
  `feature_key` varchar(255) NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT 1,
  `limit_value` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `plan_features`
--

INSERT INTO `plan_features` (`id`, `plan_id`, `feature_key`, `enabled`, `limit_value`, `created_at`, `updated_at`) VALUES
(1, 1, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(2, 1, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(3, 1, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(4, 1, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(5, 1, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(6, 2, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(7, 2, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(8, 2, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(9, 2, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(10, 2, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(11, 3, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(12, 3, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(13, 3, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(14, 3, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(15, 3, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(16, 3, 'automations', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(17, 4, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(18, 4, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(19, 4, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(20, 4, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(21, 4, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(22, 4, 'automations', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(23, 4, 'forecasts', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(24, 5, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(25, 5, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(26, 5, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(27, 5, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(28, 5, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(29, 5, 'automations', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(30, 5, 'forecasts', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(31, 5, 'priority_support', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(32, 6, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(33, 6, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(34, 6, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(35, 6, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(36, 6, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(37, 6, 'automations', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(38, 6, 'forecasts', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(39, 6, 'priority_support', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(40, 6, 'sso', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(41, 7, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(42, 7, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(43, 7, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(44, 7, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(45, 7, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(46, 7, 'automations', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(47, 7, 'forecasts', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(48, 7, 'priority_support', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(49, 7, 'sso', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(50, 7, 'dedicated_csm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(51, 8, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(52, 8, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(53, 8, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(54, 8, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(55, 8, 'rag_documents', 0, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(56, 8, 'forecasts', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(57, 9, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(58, 9, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(59, 9, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(60, 9, 'whatsapp_actions', 0, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(61, 9, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(62, 10, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(63, 10, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(64, 10, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(65, 10, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(66, 10, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(67, 11, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(68, 11, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(69, 11, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(70, 11, 'whatsapp_actions', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(71, 11, 'rag_documents', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(72, 12, 'crm', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(73, 12, 'finance', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(74, 12, 'ai_chat', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(75, 12, 'whatsapp_actions', 0, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(76, 12, 'rag_documents', 0, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16');

-- --------------------------------------------------------

--
-- Table structure for table `projects`
--

CREATE TABLE `projects` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `start_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `budget` decimal(14,2) NOT NULL DEFAULT 0.00,
  `spent` decimal(14,2) NOT NULL DEFAULT 0.00,
  `schedule_delay_days` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `projects`
--

INSERT INTO `projects` (`id`, `tenant_id`, `name`, `status`, `start_date`, `due_date`, `budget`, `spent`, `schedule_delay_days`, `created_at`, `updated_at`) VALUES
(1, 1, 'Project A — Marina rollout', 'active', '2026-07-04', '2026-08-08', 100000.00, 108000.00, 12, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(2, 1, 'Project B — Warehouse fit-out', 'active', '2026-07-24', '2026-08-28', 75000.00, 42000.00, 4, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(3, 1, 'Project C — Support playbooks', 'active', '2026-08-03', '2026-09-12', 25000.00, 9000.00, 0, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(4, 1, 'Project D — POS refresh — Northgate', 'active', '2026-07-19', '2026-08-23', 48000.00, 21000.00, 2, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(5, 1, 'Project E — Fleet telematics', 'active', '2026-06-29', '2026-08-05', 92000.00, 88000.00, 9, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(6, 1, 'Project F — Cold-chain upgrade', 'active', '2026-07-29', '2026-09-02', 61000.00, 30500.00, 1, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(7, 1, 'Project G — Vendor portal launch', 'active', '2026-08-05', '2026-09-07', 18000.00, 7200.00, 0, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(8, 1, 'Project H — Q3 collections blitz', 'active', '2026-08-01', '2026-08-18', 12000.00, 4500.00, 3, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(9, 1, 'Project I — Safety audit remediation', 'active', '2026-07-14', '2026-08-11', 22000.00, 19500.00, 6, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(10, 1, 'Project J — CRM data cleanup', 'active', '2026-07-26', '2026-08-27', 9000.00, 3800.00, 0, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(11, 1, 'Project K — Document RAG expansion', 'active', '2026-08-07', '2026-09-22', 15000.00, 6100.00, 0, '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(12, 1, 'Project L — Year-end stock count', 'active', '2026-08-10', '2026-08-20', 8000.00, 1200.00, 1, '2026-08-13 00:30:19', '2026-08-13 00:30:19');

-- --------------------------------------------------------

--
-- Table structure for table `project_tasks`
--

CREATE TABLE `project_tasks` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `project_id` bigint(20) UNSIGNED NOT NULL,
  `title` varchar(255) NOT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'open',
  `due_date` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `project_tasks`
--

INSERT INTO `project_tasks` (`id`, `tenant_id`, `project_id`, `title`, `status`, `due_date`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'Blocked dependency', 'blocked', '2026-08-13', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(2, 1, 2, 'Next milestone', 'open', '2026-08-14', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(3, 1, 3, 'Next milestone', 'open', '2026-08-15', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(4, 1, 4, 'Next milestone', 'open', '2026-08-16', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(5, 1, 5, 'Blocked dependency', 'blocked', '2026-08-17', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(6, 1, 6, 'Next milestone', 'open', '2026-08-13', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(7, 1, 7, 'Next milestone', 'open', '2026-08-14', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(8, 1, 8, 'Next milestone', 'open', '2026-08-15', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(9, 1, 9, 'Blocked dependency', 'blocked', '2026-08-16', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(10, 1, 10, 'Next milestone', 'open', '2026-08-17', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(11, 1, 11, 'Next milestone', 'open', '2026-08-13', '2026-08-13 00:30:19', '2026-08-13 00:30:19'),
(12, 1, 12, 'Next milestone', 'open', '2026-08-14', '2026-08-13 00:30:19', '2026-08-13 00:30:19');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `guard_name` varchar(255) NOT NULL DEFAULT 'sanctum',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `tenant_id`, `name`, `slug`, `guard_name`, `created_at`, `updated_at`) VALUES
(1, 1, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(2, 1, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(3, 1, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(4, 1, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(5, 2, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(6, 2, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(7, 2, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(8, 2, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(9, 3, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(10, 3, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(11, 3, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(12, 3, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(13, 4, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(14, 4, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(15, 4, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(16, 4, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(17, 5, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(18, 5, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(19, 5, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(20, 5, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(21, 6, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(22, 6, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(23, 6, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(24, 6, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(25, 7, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(26, 7, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(27, 7, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(28, 7, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(29, 8, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(30, 8, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(31, 8, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(32, 8, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(33, 9, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(34, 9, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(35, 9, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(36, 9, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(37, 10, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(38, 10, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(39, 10, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(40, 10, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(41, 11, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(42, 11, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(43, 11, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(44, 11, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(45, 12, 'Owner', 'owner', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(46, 12, 'Business Admin', 'business_admin', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(47, 12, 'Finance Manager', 'finance_manager', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(48, 12, 'Viewer', 'viewer', 'sanctum', '2026-08-13 00:29:22', '2026-08-13 00:29:22');

-- --------------------------------------------------------

--
-- Table structure for table `role_permission`
--

CREATE TABLE `role_permission` (
  `role_id` bigint(20) UNSIGNED NOT NULL,
  `permission_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_permission`
--

INSERT INTO `role_permission` (`role_id`, `permission_id`) VALUES
(1, 1),
(1, 2),
(1, 3),
(1, 4),
(1, 5),
(1, 6),
(1, 7),
(1, 8),
(1, 9),
(1, 10),
(1, 11),
(1, 12),
(1, 13),
(1, 14),
(1, 15),
(1, 16),
(2, 1),
(2, 2),
(2, 3),
(2, 4),
(2, 5),
(2, 6),
(2, 7),
(2, 9),
(2, 10),
(2, 11),
(2, 12),
(2, 13),
(2, 14),
(2, 15),
(2, 16),
(3, 1),
(3, 9),
(3, 11),
(3, 12),
(3, 13),
(3, 14),
(3, 15),
(4, 1),
(4, 9),
(4, 11),
(4, 14),
(5, 1),
(5, 2),
(5, 3),
(5, 4),
(5, 5),
(5, 6),
(5, 7),
(5, 8),
(5, 9),
(5, 10),
(5, 11),
(5, 12),
(5, 13),
(5, 14),
(5, 15),
(5, 16),
(6, 1),
(6, 2),
(6, 3),
(6, 4),
(6, 5),
(6, 6),
(6, 7),
(6, 9),
(6, 10),
(6, 11),
(6, 12),
(6, 13),
(6, 14),
(6, 15),
(6, 16),
(7, 1),
(7, 9),
(7, 11),
(7, 12),
(7, 13),
(7, 14),
(7, 15),
(8, 1),
(8, 9),
(8, 11),
(8, 14),
(9, 1),
(9, 2),
(9, 3),
(9, 4),
(9, 5),
(9, 6),
(9, 7),
(9, 8),
(9, 9),
(9, 10),
(9, 11),
(9, 12),
(9, 13),
(9, 14),
(9, 15),
(9, 16),
(10, 1),
(10, 2),
(10, 3),
(10, 4),
(10, 5),
(10, 6),
(10, 7),
(10, 9),
(10, 10),
(10, 11),
(10, 12),
(10, 13),
(10, 14),
(10, 15),
(10, 16),
(11, 1),
(11, 9),
(11, 11),
(11, 12),
(11, 13),
(11, 14),
(11, 15),
(12, 1),
(12, 9),
(12, 11),
(12, 14),
(13, 1),
(13, 2),
(13, 3),
(13, 4),
(13, 5),
(13, 6),
(13, 7),
(13, 8),
(13, 9),
(13, 10),
(13, 11),
(13, 12),
(13, 13),
(13, 14),
(13, 15),
(13, 16),
(14, 1),
(14, 2),
(14, 3),
(14, 4),
(14, 5),
(14, 6),
(14, 7),
(14, 9),
(14, 10),
(14, 11),
(14, 12),
(14, 13),
(14, 14),
(14, 15),
(14, 16),
(15, 1),
(15, 9),
(15, 11),
(15, 12),
(15, 13),
(15, 14),
(15, 15),
(16, 1),
(16, 9),
(16, 11),
(16, 14),
(17, 1),
(17, 2),
(17, 3),
(17, 4),
(17, 5),
(17, 6),
(17, 7),
(17, 8),
(17, 9),
(17, 10),
(17, 11),
(17, 12),
(17, 13),
(17, 14),
(17, 15),
(17, 16),
(18, 1),
(18, 2),
(18, 3),
(18, 4),
(18, 5),
(18, 6),
(18, 7),
(18, 9),
(18, 10),
(18, 11),
(18, 12),
(18, 13),
(18, 14),
(18, 15),
(18, 16),
(19, 1),
(19, 9),
(19, 11),
(19, 12),
(19, 13),
(19, 14),
(19, 15),
(20, 1),
(20, 9),
(20, 11),
(20, 14),
(21, 1),
(21, 2),
(21, 3),
(21, 4),
(21, 5),
(21, 6),
(21, 7),
(21, 8),
(21, 9),
(21, 10),
(21, 11),
(21, 12),
(21, 13),
(21, 14),
(21, 15),
(21, 16),
(22, 1),
(22, 2),
(22, 3),
(22, 4),
(22, 5),
(22, 6),
(22, 7),
(22, 9),
(22, 10),
(22, 11),
(22, 12),
(22, 13),
(22, 14),
(22, 15),
(22, 16),
(23, 1),
(23, 9),
(23, 11),
(23, 12),
(23, 13),
(23, 14),
(23, 15),
(24, 1),
(24, 9),
(24, 11),
(24, 14),
(25, 1),
(25, 2),
(25, 3),
(25, 4),
(25, 5),
(25, 6),
(25, 7),
(25, 8),
(25, 9),
(25, 10),
(25, 11),
(25, 12),
(25, 13),
(25, 14),
(25, 15),
(25, 16),
(26, 1),
(26, 2),
(26, 3),
(26, 4),
(26, 5),
(26, 6),
(26, 7),
(26, 9),
(26, 10),
(26, 11),
(26, 12),
(26, 13),
(26, 14),
(26, 15),
(26, 16),
(27, 1),
(27, 9),
(27, 11),
(27, 12),
(27, 13),
(27, 14),
(27, 15),
(28, 1),
(28, 9),
(28, 11),
(28, 14),
(29, 1),
(29, 2),
(29, 3),
(29, 4),
(29, 5),
(29, 6),
(29, 7),
(29, 8),
(29, 9),
(29, 10),
(29, 11),
(29, 12),
(29, 13),
(29, 14),
(29, 15),
(29, 16),
(30, 1),
(30, 2),
(30, 3),
(30, 4),
(30, 5),
(30, 6),
(30, 7),
(30, 9),
(30, 10),
(30, 11),
(30, 12),
(30, 13),
(30, 14),
(30, 15),
(30, 16),
(31, 1),
(31, 9),
(31, 11),
(31, 12),
(31, 13),
(31, 14),
(31, 15),
(32, 1),
(32, 9),
(32, 11),
(32, 14),
(33, 1),
(33, 2),
(33, 3),
(33, 4),
(33, 5),
(33, 6),
(33, 7),
(33, 8),
(33, 9),
(33, 10),
(33, 11),
(33, 12),
(33, 13),
(33, 14),
(33, 15),
(33, 16),
(34, 1),
(34, 2),
(34, 3),
(34, 4),
(34, 5),
(34, 6),
(34, 7),
(34, 9),
(34, 10),
(34, 11),
(34, 12),
(34, 13),
(34, 14),
(34, 15),
(34, 16),
(35, 1),
(35, 9),
(35, 11),
(35, 12),
(35, 13),
(35, 14),
(35, 15),
(36, 1),
(36, 9),
(36, 11),
(36, 14),
(37, 1),
(37, 2),
(37, 3),
(37, 4),
(37, 5),
(37, 6),
(37, 7),
(37, 8),
(37, 9),
(37, 10),
(37, 11),
(37, 12),
(37, 13),
(37, 14),
(37, 15),
(37, 16),
(38, 1),
(38, 2),
(38, 3),
(38, 4),
(38, 5),
(38, 6),
(38, 7),
(38, 9),
(38, 10),
(38, 11),
(38, 12),
(38, 13),
(38, 14),
(38, 15),
(38, 16),
(39, 1),
(39, 9),
(39, 11),
(39, 12),
(39, 13),
(39, 14),
(39, 15),
(40, 1),
(40, 9),
(40, 11),
(40, 14),
(41, 1),
(41, 2),
(41, 3),
(41, 4),
(41, 5),
(41, 6),
(41, 7),
(41, 8),
(41, 9),
(41, 10),
(41, 11),
(41, 12),
(41, 13),
(41, 14),
(41, 15),
(41, 16),
(42, 1),
(42, 2),
(42, 3),
(42, 4),
(42, 5),
(42, 6),
(42, 7),
(42, 9),
(42, 10),
(42, 11),
(42, 12),
(42, 13),
(42, 14),
(42, 15),
(42, 16),
(43, 1),
(43, 9),
(43, 11),
(43, 12),
(43, 13),
(43, 14),
(43, 15),
(44, 1),
(44, 9),
(44, 11),
(44, 14),
(45, 1),
(45, 2),
(45, 3),
(45, 4),
(45, 5),
(45, 6),
(45, 7),
(45, 8),
(45, 9),
(45, 10),
(45, 11),
(45, 12),
(45, 13),
(45, 14),
(45, 15),
(45, 16),
(46, 1),
(46, 2),
(46, 3),
(46, 4),
(46, 5),
(46, 6),
(46, 7),
(46, 9),
(46, 10),
(46, 11),
(46, 12),
(46, 13),
(46, 14),
(46, 15),
(46, 16),
(47, 1),
(47, 9),
(47, 11),
(47, 12),
(47, 13),
(47, 14),
(47, 15),
(48, 1),
(48, 9),
(48, 11),
(48, 14);

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `subscriptions`
--

CREATE TABLE `subscriptions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED NOT NULL,
  `plan_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'trialing',
  `starts_at` timestamp NULL DEFAULT NULL,
  `ends_at` timestamp NULL DEFAULT NULL,
  `trial_ends_at` timestamp NULL DEFAULT NULL,
  `ai_requests_used` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `subscriptions`
--

INSERT INTO `subscriptions` (`id`, `tenant_id`, `plan_id`, `status`, `starts_at`, `ends_at`, `trial_ends_at`, `ai_requests_used`, `created_at`, `updated_at`) VALUES
(1, 1, 3, 'active', '2026-08-13 00:29:17', NULL, NULL, 0, '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(2, 2, 4, 'active', '2026-08-13 00:29:17', NULL, NULL, 0, '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(3, 3, 2, 'active', '2026-08-13 00:29:18', NULL, NULL, 0, '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(4, 4, 1, 'active', '2026-08-13 00:29:18', NULL, NULL, 0, '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(5, 5, 8, 'active', '2026-08-13 00:29:19', NULL, NULL, 0, '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(6, 6, 5, 'active', '2026-08-13 00:29:19', NULL, NULL, 0, '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(7, 7, 3, 'trialing', '2026-08-13 00:29:20', NULL, '2026-09-03 00:29:20', 0, '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(8, 8, 4, 'active', '2026-08-13 00:29:20', NULL, NULL, 0, '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(9, 9, 9, 'active', '2026-08-13 00:29:21', NULL, NULL, 0, '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(10, 10, 6, 'active', '2026-08-13 00:29:21', NULL, NULL, 0, '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(11, 11, 10, 'active', '2026-08-13 00:29:22', NULL, NULL, 0, '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(12, 12, 11, 'active', '2026-08-13 00:29:22', NULL, NULL, 0, '2026-08-13 00:29:22', '2026-08-13 00:29:22');

-- --------------------------------------------------------

--
-- Table structure for table `subscription_plans`
--

CREATE TABLE `subscription_plans` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `max_users` int(10) UNSIGNED NOT NULL DEFAULT 5,
  `ai_requests_monthly` int(10) UNSIGNED NOT NULL DEFAULT 10000,
  `price_monthly` decimal(12,2) NOT NULL DEFAULT 0.00,
  `currency` varchar(3) NOT NULL DEFAULT 'AED',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `subscription_plans`
--

INSERT INTO `subscription_plans` (`id`, `code`, `name`, `max_users`, `ai_requests_monthly`, `price_monthly`, `currency`, `is_active`, `metadata`, `created_at`, `updated_at`) VALUES
(1, 'starter', 'Starter', 5, 10000, 0.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(2, 'growth', 'Growth', 10, 25000, 249.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(3, 'professional', 'Professional', 25, 50000, 499.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(4, 'business', 'Business', 50, 100000, 899.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(5, 'scale', 'Scale', 100, 200000, 1499.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(6, 'enterprise', 'Enterprise', 500, 500000, 0.00, 'AED', 1, '{\"custom_pricing\":true}', '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(7, 'enterprise_plus', 'Enterprise Plus', 1000, 1000000, 0.00, 'AED', 1, '{\"custom_pricing\":true}', '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(8, 'finance_suite', 'Finance Suite', 20, 40000, 699.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(9, 'ops_lite', 'Ops Lite', 8, 15000, 149.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(10, 'partner', 'Partner', 15, 30000, 199.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(11, 'nonprofit', 'Nonprofit', 12, 20000, 99.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16'),
(12, 'trial_lab', 'Trial Lab', 3, 2000, 0.00, 'AED', 1, NULL, '2026-08-13 00:29:16', '2026-08-13 00:29:16');

-- --------------------------------------------------------

--
-- Table structure for table `tenants`
--

CREATE TABLE `tenants` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `timezone` varchar(255) NOT NULL DEFAULT 'Asia/Dubai',
  `default_currency` varchar(3) NOT NULL DEFAULT 'AED',
  `locale` varchar(10) NOT NULL DEFAULT 'en',
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tenants`
--

INSERT INTO `tenants` (`id`, `uuid`, `name`, `slug`, `timezone`, `default_currency`, `locale`, `status`, `created_at`, `updated_at`) VALUES
(1, '860cf2d6-8d3a-4c10-9c7b-817d240afcf2', 'Demo Trading LLC', 'demo-trading-llc', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(2, '755e9fd8-1a7f-46e4-b88d-43f9957917f8', 'Gulf Horizon Logistics', 'gulf-horizon-logistics', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(3, '4eb522de-4fa7-4573-bce9-a94b576153b1', 'Marina Retail Group', 'marina-retail-group', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(4, '67aabd80-805a-4f81-bf68-345da4f570fa', 'Desert Bloom Foods', 'desert-bloom-foods', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(5, '08ebd9d4-3cad-49c3-9c01-be1a61f77325', 'Pearl Finance Advisors', 'pearl-finance-advisors', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(6, '90c656c3-3f7f-4575-8987-377438b42ce9', 'Oasis Construction Co', 'oasis-construction-co', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(7, '2b4f415d-2ff9-4e20-a024-5ab45bb41d28', 'Falcon Digital Studio', 'falcon-digital-studio', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(8, '1f95176d-9498-426d-a02d-72e151935e77', 'Cedar Health Clinics', 'cedar-health-clinics', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(9, 'd8f8c6ab-359a-4478-8ed1-cc80d32af9b1', 'Saffron Import House', 'saffron-import-house', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(10, '3b72aa19-be25-4a51-817e-ce5ed8bdc13d', 'Atlas Energy Services', 'atlas-energy-services', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(11, '0dbffa41-473d-46e5-8f3e-43cb10bf5c06', 'Nomad Workspace Labs', 'nomad-workspace-labs', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(12, '8f608f98-6f97-45d3-ae65-1e7173207290', 'Green Crescent NGO', 'green-crescent-ngo', 'Asia/Dubai', 'AED', 'en', 'active', '2026-08-13 00:29:22', '2026-08-13 00:29:22');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tenant_id` bigint(20) UNSIGNED DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `is_platform_admin` tinyint(1) NOT NULL DEFAULT 0,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `tenant_id`, `name`, `email`, `email_verified_at`, `password`, `is_platform_admin`, `remember_token`, `created_at`, `updated_at`) VALUES
(1, NULL, 'Super Admin', 'superadmin@aiboa.local', NULL, '$2y$12$zQampJIkUfunTCwbnbDrmeRw7ZQk4DyQln5QiBO2/cZAdBQEQGJly', 1, NULL, '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(2, 1, 'Sara Al Nahyan', 'owner@demo.local', NULL, '$2y$12$vTdcCug/8.Rhnk3yvNI.luVcpQhhe9rEVuTWhcolhk2EtojkkbJKi', 0, NULL, '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(3, 2, 'Khalid Mansour', 'owner@gulfhorizon.ae', NULL, '$2y$12$lj67u3hmALTU2/wN6YpCn.x66gFRivLII6vEQKZuwLX8eHfpwZ5GG', 0, NULL, '2026-08-13 00:29:17', '2026-08-13 00:29:17'),
(4, 3, 'Hessa Al Ketbi', 'owner@marinaretail.ae', NULL, '$2y$12$jaZ55qfyqUWuVQ6e.Sm/UuekO1l7hMVWeA9xeHCOl2jghZmtNNOTy', 0, NULL, '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(5, 4, 'Yousef Farid', 'owner@desertbloom.ae', NULL, '$2y$12$2UaQt.x7xyiP.5BOynrKDes81Dp/c9Kubrg8r4E89nNSdH6zxnbAS', 0, NULL, '2026-08-13 00:29:18', '2026-08-13 00:29:18'),
(6, 5, 'Amira Qureshi', 'owner@pearlfinance.ae', NULL, '$2y$12$xmIZFRPhd95UEjPheQrnqOpRZROdumMP/RCgAIkmqVS4P/KAO8u/C', 0, NULL, '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(7, 6, 'Rashid Bin Tamim', 'owner@oasisbuild.ae', NULL, '$2y$12$FDW1AxGT4.PsLpgkAThUGOeFImoBCdahIOjZFQbZWb3TV7xcrQHG6', 0, NULL, '2026-08-13 00:29:19', '2026-08-13 00:29:19'),
(8, 7, 'Noura Saeed', 'owner@falcondigital.ae', NULL, '$2y$12$aMZlG7uJsuHeEDYnJ6G3muGC63syYCRjKkLJ6OCmcxTXDIbY.9zhK', 0, NULL, '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(9, 8, 'Dr. Lina Habib', 'owner@cedarhealth.ae', NULL, '$2y$12$uAXNJq9oPnmjJ6feMsXlEO/gEjvW5jODNGPDL0V5wOi2Ntzd6eUzu', 0, NULL, '2026-08-13 00:29:20', '2026-08-13 00:29:20'),
(10, 9, 'Imran Malik', 'owner@saffronimport.ae', NULL, '$2y$12$d.W.b0d1ADosxb2CLOPtb.BW/PgvAyys5BBTlLwtfM9mAfcAj0xYi', 0, NULL, '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(11, 10, 'Fatima Zahra', 'owner@atlasenergy.ae', NULL, '$2y$12$suWW8tpWB4WJHnxeTry5X.6.1FJ9rU4LdsO7x7Be6xd.Mitx8wBEu', 0, NULL, '2026-08-13 00:29:21', '2026-08-13 00:29:21'),
(12, 11, 'Jad Khoury', 'owner@nomadlabs.ae', NULL, '$2y$12$ZQR3./uFesrnWv9PVhfUPer338ZR2l0wKAHYtTXg0Jec7zzxgl4XS', 0, NULL, '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(13, 12, 'Salma Orfali', 'owner@greencrescent.org', NULL, '$2y$12$iCdH.5REcEF4v9lPDfpNFuh9WD3j23Sjdki8L.dtD3R1H0nNnXTu2', 0, NULL, '2026-08-13 00:29:22', '2026-08-13 00:29:22'),
(14, 1, 'Maya Al Hashimi', 'admin@demo.local', NULL, '$2y$12$W5V1UYuQWwKgNBS21A3ZAuchG6pCvlaYVifOh7z02hVEHilAvR1pu', 0, NULL, '2026-08-13 00:29:23', '2026-08-13 00:29:23'),
(15, 1, 'Tariq El Hassan', 'ops.admin@demo.local', NULL, '$2y$12$Vt3aFVMjjdOjOrrSKynA.OhPOTYhuNWURsZXPEO8wpbLfMUVbKI8.', 0, NULL, '2026-08-13 00:29:23', '2026-08-13 00:29:23'),
(16, 1, 'Rana Kassem', 'hr.admin@demo.local', NULL, '$2y$12$Tgy0lskm8RkznkKqeNCLoOS4Fjwq8o6wccDn8Y3.Zoo0Kf.UChA5u', 0, NULL, '2026-08-13 00:29:24', '2026-08-13 00:29:24'),
(17, 1, 'Omar Al Falasi', 'finance@demo.local', NULL, '$2y$12$giXAYVqoACkPipqZVqtad.U6/K2C0b3O0yqkCAIShPY3FbBohNfjK', 0, NULL, '2026-08-13 00:29:24', '2026-08-13 00:29:24'),
(18, 1, 'Leila Mansouri', 'ar.finance@demo.local', NULL, '$2y$12$OjJ1nVVrX9U4XGPMXMu.P.TtEnMpD2unhH9gP6J.XKJ1rvRuxtt3.', 0, NULL, '2026-08-13 00:29:24', '2026-08-13 00:29:24'),
(19, 1, 'Hassan Ibrahim', 'ap.finance@demo.local', NULL, '$2y$12$jjOd/fzUV467X2QCiryz2eBF6G2Ayy6m3X7F1i2iEf5ivlhwLDUDe', 0, NULL, '2026-08-13 00:29:26', '2026-08-13 00:29:26'),
(20, 1, 'Noor Rahman', 'viewer@demo.local', NULL, '$2y$12$3LfawsyjFf0xuujQU.MghukTB2pYk5NL3mE8OtshZ.PVId21OQw4u', 0, NULL, '2026-08-13 00:29:27', '2026-08-13 00:29:27'),
(21, 1, 'Zainab Qadir', 'sales.viewer@demo.local', NULL, '$2y$12$szAWj9fJSURXWEPF.ZPLZ.A5KKsjzsrvu.ZjZCgljRb4.rfKaab1q', 0, NULL, '2026-08-13 00:29:29', '2026-08-13 00:29:29'),
(22, 1, 'Karim Boutros', 'support.viewer@demo.local', NULL, '$2y$12$iCzi2H2KkVuxrC4pbB83juUoD9OMpLIII/.N9Ap5C2A6mbFQuAtoa', 0, NULL, '2026-08-13 00:29:31', '2026-08-13 00:29:31'),
(23, 1, 'Elena Petrova', 'audit.viewer@demo.local', NULL, '$2y$12$epUMUB6rcaoKqjzqSESa8ecCFtPwn/w/5mEv27znFtgkYEnM18HmK', 0, NULL, '2026-08-13 00:29:42', '2026-08-13 00:29:42');

-- --------------------------------------------------------

--
-- Table structure for table `user_role`
--

CREATE TABLE `user_role` (
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `role_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `user_role`
--

INSERT INTO `user_role` (`user_id`, `role_id`) VALUES
(2, 1),
(3, 5),
(4, 9),
(5, 13),
(6, 17),
(7, 21),
(8, 25),
(9, 29),
(10, 33),
(11, 37),
(12, 41),
(13, 45),
(14, 2),
(15, 2),
(16, 2),
(17, 3),
(18, 3),
(19, 3),
(20, 4),
(21, 4),
(22, 4),
(23, 4);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ai_actions`
--
ALTER TABLE `ai_actions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ai_actions_user_id_foreign` (`user_id`),
  ADD KEY `ai_actions_conversation_id_foreign` (`conversation_id`),
  ADD KEY `ai_actions_tenant_id_status_index` (`tenant_id`,`status`),
  ADD KEY `ai_actions_status_index` (`status`);

--
-- Indexes for table `ai_action_approvals`
--
ALTER TABLE `ai_action_approvals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ai_action_approvals_action_id_foreign` (`action_id`),
  ADD KEY `ai_action_approvals_decided_by_foreign` (`decided_by`);

--
-- Indexes for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ai_conversations_user_id_foreign` (`user_id`),
  ADD KEY `ai_conversations_tenant_id_user_id_index` (`tenant_id`,`user_id`),
  ADD KEY `ai_conversations_status_index` (`status`);

--
-- Indexes for table `ai_messages`
--
ALTER TABLE `ai_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ai_messages_conversation_id_created_at_index` (`conversation_id`,`created_at`);

--
-- Indexes for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ai_usage_logs_user_id_foreign` (`user_id`),
  ADD KEY `ai_usage_logs_conversation_id_foreign` (`conversation_id`),
  ADD KEY `ai_usage_logs_tenant_id_created_at_index` (`tenant_id`,`created_at`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_user_id_foreign` (`user_id`),
  ADD KEY `audit_logs_tenant_id_action_index` (`tenant_id`,`action`),
  ADD KEY `audit_logs_subject_type_subject_id_index` (`subject_type`,`subject_id`);

--
-- Indexes for table `automations`
--
ALTER TABLE `automations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `automations_tenant_id_is_active_trigger_type_index` (`tenant_id`,`is_active`,`trigger_type`);

--
-- Indexes for table `automation_runs`
--
ALTER TABLE `automation_runs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `automation_runs_automation_id_foreign` (`automation_id`),
  ADD KEY `automation_runs_tenant_id_status_index` (`tenant_id`,`status`);

--
-- Indexes for table `automation_steps`
--
ALTER TABLE `automation_steps`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `automation_steps_automation_id_position_unique` (`automation_id`,`position`);

--
-- Indexes for table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`),
  ADD KEY `cache_expiration_index` (`expiration`);

--
-- Indexes for table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`),
  ADD KEY `cache_locks_expiration_index` (`expiration`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `customers_tenant_id_name_index` (`tenant_id`,`name`),
  ADD KEY `customers_tenant_id_email_index` (`tenant_id`,`email`),
  ADD KEY `customers_status_index` (`status`);

--
-- Indexes for table `documents`
--
ALTER TABLE `documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `documents_uploaded_by_foreign` (`uploaded_by`),
  ADD KEY `documents_tenant_id_status_index` (`tenant_id`,`status`),
  ADD KEY `documents_document_type_index` (`document_type`),
  ADD KEY `documents_access_level_index` (`access_level`),
  ADD KEY `documents_status_index` (`status`);

--
-- Indexes for table `document_chunks`
--
ALTER TABLE `document_chunks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `document_chunks_document_id_chunk_index_unique` (`document_id`,`chunk_index`),
  ADD KEY `document_chunks_tenant_id_document_id_index` (`tenant_id`,`document_id`),
  ADD KEY `document_chunks_vector_id_index` (`vector_id`);

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Indexes for table `forecast_snapshots`
--
ALTER TABLE `forecast_snapshots`
  ADD PRIMARY KEY (`id`),
  ADD KEY `forecast_snapshots_tenant_id_forecast_type_index` (`tenant_id`,`forecast_type`);

--
-- Indexes for table `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `inventory_items_tenant_id_sku_unique` (`tenant_id`,`sku`);

--
-- Indexes for table `invoices`
--
ALTER TABLE `invoices`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoices_tenant_id_number_unique` (`tenant_id`,`number`),
  ADD KEY `invoices_customer_id_foreign` (`customer_id`),
  ADD KEY `invoices_tenant_id_status_due_date_index` (`tenant_id`,`status`,`due_date`),
  ADD KEY `invoices_status_index` (`status`),
  ADD KEY `invoices_due_date_index` (`due_date`);

--
-- Indexes for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `invoice_items_invoice_id_foreign` (`invoice_id`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Indexes for table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `payments_invoice_id_foreign` (`invoice_id`),
  ADD KEY `payments_tenant_id_paid_at_index` (`tenant_id`,`paid_at`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `permissions_slug_unique` (`slug`),
  ADD KEY `permissions_group_name_index` (`group_name`);

--
-- Indexes for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  ADD KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  ADD KEY `personal_access_tokens_expires_at_index` (`expires_at`);

--
-- Indexes for table `plan_features`
--
ALTER TABLE `plan_features`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `plan_features_plan_id_feature_key_unique` (`plan_id`,`feature_key`);

--
-- Indexes for table `projects`
--
ALTER TABLE `projects`
  ADD PRIMARY KEY (`id`),
  ADD KEY `projects_tenant_id_status_index` (`tenant_id`,`status`);

--
-- Indexes for table `project_tasks`
--
ALTER TABLE `project_tasks`
  ADD PRIMARY KEY (`id`),
  ADD KEY `project_tasks_tenant_id_foreign` (`tenant_id`),
  ADD KEY `project_tasks_project_id_foreign` (`project_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `roles_tenant_id_slug_unique` (`tenant_id`,`slug`);

--
-- Indexes for table `role_permission`
--
ALTER TABLE `role_permission`
  ADD PRIMARY KEY (`role_id`,`permission_id`),
  ADD KEY `role_permission_permission_id_foreign` (`permission_id`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Indexes for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `subscriptions_plan_id_foreign` (`plan_id`),
  ADD KEY `subscriptions_tenant_id_status_index` (`tenant_id`,`status`),
  ADD KEY `subscriptions_status_index` (`status`);

--
-- Indexes for table `subscription_plans`
--
ALTER TABLE `subscription_plans`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `subscription_plans_code_unique` (`code`);

--
-- Indexes for table `tenants`
--
ALTER TABLE `tenants`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `tenants_uuid_unique` (`uuid`),
  ADD UNIQUE KEY `tenants_slug_unique` (`slug`),
  ADD KEY `tenants_status_index` (`status`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`),
  ADD KEY `users_tenant_id_is_platform_admin_index` (`tenant_id`,`is_platform_admin`);

--
-- Indexes for table `user_role`
--
ALTER TABLE `user_role`
  ADD PRIMARY KEY (`user_id`,`role_id`),
  ADD KEY `user_role_role_id_foreign` (`role_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ai_actions`
--
ALTER TABLE `ai_actions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `ai_action_approvals`
--
ALTER TABLE `ai_action_approvals`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ai_messages`
--
ALTER TABLE `ai_messages`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `automations`
--
ALTER TABLE `automations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `automation_runs`
--
ALTER TABLE `automation_runs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `automation_steps`
--
ALTER TABLE `automation_steps`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=49;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `documents`
--
ALTER TABLE `documents`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `document_chunks`
--
ALTER TABLE `document_chunks`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `forecast_snapshots`
--
ALTER TABLE `forecast_snapshots`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `inventory_items`
--
ALTER TABLE `inventory_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `invoices`
--
ALTER TABLE `invoices`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `invoice_items`
--
ALTER TABLE `invoice_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=43;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `plan_features`
--
ALTER TABLE `plan_features`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=77;

--
-- AUTO_INCREMENT for table `projects`
--
ALTER TABLE `projects`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `project_tasks`
--
ALTER TABLE `project_tasks`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=49;

--
-- AUTO_INCREMENT for table `subscriptions`
--
ALTER TABLE `subscriptions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `subscription_plans`
--
ALTER TABLE `subscription_plans`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `tenants`
--
ALTER TABLE `tenants`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `ai_actions`
--
ALTER TABLE `ai_actions`
  ADD CONSTRAINT `ai_actions_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `ai_actions_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ai_actions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ai_action_approvals`
--
ALTER TABLE `ai_action_approvals`
  ADD CONSTRAINT `ai_action_approvals_action_id_foreign` FOREIGN KEY (`action_id`) REFERENCES `ai_actions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ai_action_approvals_decided_by_foreign` FOREIGN KEY (`decided_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `ai_conversations`
--
ALTER TABLE `ai_conversations`
  ADD CONSTRAINT `ai_conversations_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ai_conversations_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ai_messages`
--
ALTER TABLE `ai_messages`
  ADD CONSTRAINT `ai_messages_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ai_usage_logs`
--
ALTER TABLE `ai_usage_logs`
  ADD CONSTRAINT `ai_usage_logs_conversation_id_foreign` FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `ai_usage_logs_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `ai_usage_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `audit_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `automations`
--
ALTER TABLE `automations`
  ADD CONSTRAINT `automations_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `automation_runs`
--
ALTER TABLE `automation_runs`
  ADD CONSTRAINT `automation_runs_automation_id_foreign` FOREIGN KEY (`automation_id`) REFERENCES `automations` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `automation_runs_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `automation_steps`
--
ALTER TABLE `automation_steps`
  ADD CONSTRAINT `automation_steps_automation_id_foreign` FOREIGN KEY (`automation_id`) REFERENCES `automations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `customers`
--
ALTER TABLE `customers`
  ADD CONSTRAINT `customers_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `documents`
--
ALTER TABLE `documents`
  ADD CONSTRAINT `documents_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `documents_uploaded_by_foreign` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `document_chunks`
--
ALTER TABLE `document_chunks`
  ADD CONSTRAINT `document_chunks_document_id_foreign` FOREIGN KEY (`document_id`) REFERENCES `documents` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `document_chunks_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `forecast_snapshots`
--
ALTER TABLE `forecast_snapshots`
  ADD CONSTRAINT `forecast_snapshots_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `inventory_items`
--
ALTER TABLE `inventory_items`
  ADD CONSTRAINT `inventory_items_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invoices`
--
ALTER TABLE `invoices`
  ADD CONSTRAINT `invoices_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `invoices_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD CONSTRAINT `invoice_items_invoice_id_foreign` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_invoice_id_foreign` FOREIGN KEY (`invoice_id`) REFERENCES `invoices` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payments_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `plan_features`
--
ALTER TABLE `plan_features`
  ADD CONSTRAINT `plan_features_plan_id_foreign` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `projects`
--
ALTER TABLE `projects`
  ADD CONSTRAINT `projects_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `project_tasks`
--
ALTER TABLE `project_tasks`
  ADD CONSTRAINT `project_tasks_project_id_foreign` FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `project_tasks_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `roles`
--
ALTER TABLE `roles`
  ADD CONSTRAINT `roles_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `role_permission`
--
ALTER TABLE `role_permission`
  ADD CONSTRAINT `role_permission_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permission_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD CONSTRAINT `subscriptions_plan_id_foreign` FOREIGN KEY (`plan_id`) REFERENCES `subscription_plans` (`id`),
  ADD CONSTRAINT `subscriptions_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_tenant_id_foreign` FOREIGN KEY (`tenant_id`) REFERENCES `tenants` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `user_role`
--
ALTER TABLE `user_role`
  ADD CONSTRAINT `user_role_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `user_role_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
