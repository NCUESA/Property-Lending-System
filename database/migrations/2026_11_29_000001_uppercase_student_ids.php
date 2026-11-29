<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * 學號一律大寫。
 *
 * 舊系統匯入的學號是大寫，SSO 的 preferred_username 是小寫，之前兩邊會各自存下去，
 * 導致同一個人被當成兩筆（登入對不到既有帳號、違規紀錄也湊不起來）。
 *
 * 存著學號的三張表都先轉成大寫，再用 CHECK 把規則釘在資料庫，
 * 這樣繞過 Eloquent 的寫入（原生 SQL、匯入腳本）也不可能再塞小寫進去。
 */
return new class extends Migration
{
    /** 表 → 欄位 */
    private const TARGETS = [
        'users' => 'student_id',
        'borrow_violations' => 'student_id',
        'borrow_blocks' => 'student_id',
    ];

    public function up(): void
    {
        foreach (self::TARGETS as $table => $column) {
            DB::statement("UPDATE {$table} SET {$column} = upper({$column}) WHERE {$column} IS NOT NULL AND {$column} <> upper({$column})");
            DB::statement("ALTER TABLE {$table} ADD CONSTRAINT {$table}_{$column}_upper CHECK ({$column} IS NULL OR {$column} = upper({$column}))");
        }
    }

    public function down(): void
    {
        foreach (self::TARGETS as $table => $column) {
            DB::statement("ALTER TABLE {$table} DROP CONSTRAINT IF EXISTS {$table}_{$column}_upper");
        }
    }
};
