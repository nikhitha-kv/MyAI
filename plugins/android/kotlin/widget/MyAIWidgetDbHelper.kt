package com.myai.companion.widget

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class WidgetSnapshot(
    val dbReady: Boolean,
    val dateDisplay: String,
    val waterMl: Int,
    val waterTargetMl: Int,
    val pendingMedsCount: Int,
    val takenMedsCount: Int,
    val totalMedsCount: Int,
    val mealsCount: Int,
    val caloriesEst: Int,
    val pendingTasksCount: Int,
    val lockScreenPrivacy: Boolean
)

data class PendingMedicineRow(
    val id: Int,
    val name: String,
    val scheduleTime: String,
    val timingLabel: String
)

data class QuickFoodRow(
    val id: Int,
    val name: String,
    val portionLabel: String,
    val caloriesEst: Double,
    val carbsGEst: Double,
    val proteinGEst: Double,
    val fatGEst: Double,
    val fiberGEst: Double,
    val isHomemade: Int
)

data class PendingTaskRow(
    val id: Int,
    val title: String,
    val category: String,
    val dueDate: String?
)

class MyAIWidgetDbHelper(private val context: Context) {

    private fun getDbFile(): File {
        return File(context.filesDir, "SQLite/myai.db")
    }

    private fun openReadableDb(): SQLiteDatabase? {
        val file = getDbFile()
        if (!file.exists()) return null
        return try {
            val db = SQLiteDatabase.openDatabase(
                file.absolutePath,
                null,
                SQLiteDatabase.OPEN_READONLY
            )
            db.rawQuery("PRAGMA busy_timeout = 5000", null).close()
            db
        } catch (_: Throwable) {
            null
        }
    }

    private fun openWritableDb(): SQLiteDatabase? {
        val file = getDbFile()
        if (!file.exists()) return null
        return try {
            val db = SQLiteDatabase.openDatabase(
                file.absolutePath,
                null,
                SQLiteDatabase.OPEN_READWRITE
            )
            db.rawQuery("PRAGMA busy_timeout = 5000", null).close()
            db
        } catch (_: Throwable) {
            null
        }
    }

    fun todayDateKey(): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
    }

    fun todayDisplayDate(): String {
        return SimpleDateFormat("EEE, d MMM", Locale.getDefault()).format(Date())
    }

    private fun nowIso(): String {
        return SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).format(Date())
    }

    fun getSnapshot(): WidgetSnapshot {
        val dateDisplay = todayDisplayDate()
        val db = openReadableDb() ?: return WidgetSnapshot(
            dbReady = false,
            dateDisplay = dateDisplay,
            waterMl = 0,
            waterTargetMl = 2500,
            pendingMedsCount = 0,
            takenMedsCount = 0,
            totalMedsCount = 0,
            mealsCount = 0,
            caloriesEst = 0,
            pendingTasksCount = 0,
            lockScreenPrivacy = true
        )

        return db.use { database ->
            val dateKey = todayDateKey()
            var targetMl = 2500
            var lockPrivacy = true

            database.rawQuery(
                "SELECT hydration_target_ml, lock_screen_privacy FROM user_profile WHERE id = 1",
                null
            ).use { cur ->
                if (cur.moveToFirst()) {
                    targetMl = cur.getInt(0).coerceAtLeast(300)
                    lockPrivacy = cur.getInt(1) == 1
                }
            }

            var waterMl = 0
            database.rawQuery(
                "SELECT COALESCE(SUM(amount_ml), 0) FROM hydration_logs WHERE date_key = ?",
                arrayOf(dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) waterMl = cur.getInt(0)
            }

            var mealsCount = 0
            var caloriesEst = 0
            database.rawQuery(
                "SELECT COUNT(*), COALESCE(SUM(calories_est), 0) FROM meal_logs WHERE date_key = ?",
                arrayOf(dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) {
                    mealsCount = cur.getInt(0)
                    caloriesEst = cur.getDouble(1).toInt()
                }
            }

            var totalMeds = 0
            database.rawQuery(
                "SELECT COUNT(*) FROM medicines WHERE is_active = 1 AND start_date <= ? AND (end_date IS NULL OR end_date >= ?)",
                arrayOf(dateKey, dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) totalMeds = cur.getInt(0)
            }

            var takenMeds = 0
            database.rawQuery(
                "SELECT COUNT(*) FROM medicine_logs WHERE date_key = ? AND status = 'taken'",
                arrayOf(dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) takenMeds = cur.getInt(0)
            }

            var actedMeds = 0
            database.rawQuery(
                "SELECT COUNT(*) FROM medicine_logs WHERE date_key = ? AND status IN ('taken', 'skipped')",
                arrayOf(dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) actedMeds = cur.getInt(0)
            }

            var pendingTasks = 0
            database.rawQuery(
                "SELECT COUNT(*) FROM tasks WHERE is_completed = 0 AND (due_date IS NULL OR due_date <= ?)",
                arrayOf(dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) pendingTasks = cur.getInt(0)
            }

            WidgetSnapshot(
                dbReady = true,
                dateDisplay = dateDisplay,
                waterMl = waterMl,
                waterTargetMl = targetMl,
                pendingMedsCount = (totalMeds - actedMeds).coerceAtLeast(0),
                takenMedsCount = takenMeds,
                totalMedsCount = totalMeds,
                mealsCount = mealsCount,
                caloriesEst = caloriesEst,
                pendingTasksCount = pendingTasks,
                lockScreenPrivacy = lockPrivacy
            )
        }
    }

    fun logWater(amountMl: Int): Boolean {
        if (amountMl <= 0) return false
        val db = openWritableDb() ?: return false
        return db.use { database ->
            val now = nowIso()
            val cv = ContentValues().apply {
                put("date_key", todayDateKey())
                put("amount_ml", amountMl)
                put("logged_at", now)
                put("created_at", now)
            }
            database.insert("hydration_logs", null, cv) > 0
        }
    }

    fun getPendingMedicines(): List<PendingMedicineRow> {
        val db = openReadableDb() ?: return emptyList()
        val list = mutableListOf<PendingMedicineRow>()
        val dateKey = todayDateKey()
        db.use { database ->
            database.rawQuery(
                """
                SELECT m.id, m.name, m.schedule_time, m.timing_label
                FROM medicines m
                LEFT JOIN medicine_logs ml
                  ON ml.medicine_id = m.id AND ml.date_key = ?
                WHERE m.is_active = 1
                  AND m.start_date <= ?
                  AND (m.end_date IS NULL OR m.end_date >= ?)
                  AND (ml.status IS NULL OR ml.status IN ('pending', 'snoozed'))
                ORDER BY m.schedule_time ASC
                """.trimIndent(),
                arrayOf(dateKey, dateKey, dateKey)
            ).use { cur ->
                while (cur.moveToNext()) {
                    list.add(
                        PendingMedicineRow(
                            id = cur.getInt(0),
                            name = cur.getString(1),
                            scheduleTime = cur.getString(2),
                            timingLabel = cur.getString(3)
                        )
                    )
                }
            }
        }
        return list
    }

    fun actOnMedicine(medicineId: Int, action: String): Boolean {
        val db = openWritableDb() ?: return false
        val dateKey = todayDateKey()
        val now = nowIso()

        return db.use { database ->
            var scheduleTime = "09:00"
            database.rawQuery("SELECT schedule_time FROM medicines WHERE id = ?", arrayOf(medicineId.toString()))
                .use { cur ->
                    if (cur.moveToFirst()) scheduleTime = cur.getString(0)
                }

            var existingId: Int? = null
            var prevSnoozes = 0
            database.rawQuery(
                "SELECT id, snooze_count FROM medicine_logs WHERE medicine_id = ? AND date_key = ?",
                arrayOf(medicineId.toString(), dateKey)
            ).use { cur ->
                if (cur.moveToFirst()) {
                    existingId = cur.getInt(0)
                    prevSnoozes = cur.getInt(1)
                }
            }

            val cv = ContentValues().apply {
                put("status", action)
                if (action == "taken") put("actual_taken_at", now)
                if (action == "snoozed") put("snooze_count", prevSnoozes + 1)
                put("updated_at", now)
            }

            if (existingId != null) {
                database.update("medicine_logs", cv, "id = ?", arrayOf(existingId.toString())) > 0
            } else {
                cv.put("medicine_id", medicineId)
                cv.put("date_key", dateKey)
                cv.put("scheduled_time", scheduleTime)
                cv.put("snooze_count", if (action == "snoozed") 1 else 0)
                cv.put("created_at", now)
                database.insert("medicine_logs", null, cv) > 0
            }
        }
    }

    fun getQuickFoods(): List<QuickFoodRow> {
        val db = openReadableDb() ?: return emptyList()
        val list = mutableListOf<QuickFoodRow>()
        db.use { database ->
            database.rawQuery(
                """
                SELECT id, name, default_portion_label, calories_est, carbs_g_est, protein_g_est, fat_g_est, fiber_g_est, is_homemade
                FROM food_items
                ORDER BY is_favorite DESC, use_count DESC, id ASC
                LIMIT 10
                """.trimIndent(),
                null
            ).use { cur ->
                while (cur.moveToNext()) {
                    list.add(
                        QuickFoodRow(
                            id = cur.getInt(0),
                            name = cur.getString(1),
                            portionLabel = cur.getString(2),
                            caloriesEst = cur.getDouble(3),
                            carbsGEst = cur.getDouble(4),
                            proteinGEst = cur.getDouble(5),
                            fatGEst = cur.getDouble(6),
                            fiberGEst = cur.getDouble(7),
                            isHomemade = cur.getInt(8)
                        )
                    )
                }
            }
        }
        return list
    }

    fun logQuickFood(food: QuickFoodRow, mealType: String): Boolean {
        val db = openWritableDb() ?: return false
        val now = nowIso()
        return db.use { database ->
            val cv = ContentValues().apply {
                put("date_key", todayDateKey())
                put("meal_type", mealType)
                put("food_item_id", food.id)
                put("food_name", food.name)
                put("portion_label", food.portionLabel)
                put("quantity", 1.0)
                put("calories_est", food.caloriesEst)
                put("carbs_g_est", food.carbsGEst)
                put("protein_g_est", food.proteinGEst)
                put("fat_g_est", food.fatGEst)
                put("fiber_g_est", food.fiberGEst)
                put("is_homemade", food.isHomemade)
                put("logged_at", now)
                put("created_at", now)
            }
            val inserted = database.insert("meal_logs", null, cv) > 0
            if (inserted) {
                database.execSQL(
                    "UPDATE food_items SET use_count = use_count + 1, last_used_at = ? WHERE id = ?",
                    arrayOf(now, food.id.toString())
                )
            }
            inserted
        }
    }

    fun getPendingTasks(): List<PendingTaskRow> {
        val db = openReadableDb() ?: return emptyList()
        val list = mutableListOf<PendingTaskRow>()
        val dateKey = todayDateKey()
        db.use { database ->
            database.rawQuery(
                """
                SELECT id, title, category, due_date
                FROM tasks
                WHERE is_completed = 0 AND (due_date IS NULL OR due_date <= ?)
                ORDER BY due_date ASC, id DESC
                LIMIT 10
                """.trimIndent(),
                arrayOf(dateKey)
            ).use { cur ->
                while (cur.moveToNext()) {
                    list.add(
                        PendingTaskRow(
                            id = cur.getInt(0),
                            title = cur.getString(1),
                            category = cur.getString(2),
                            dueDate = cur.getString(3)
                        )
                    )
                }
            }
        }
        return list
    }

    fun completeTask(taskId: Int): Boolean {
        val db = openWritableDb() ?: return false
        val now = nowIso()
        return db.use { database ->
            val cv = ContentValues().apply {
                put("is_completed", 1)
                put("completed_at", now)
                put("updated_at", now)
            }
            database.update("tasks", cv, "id = ?", arrayOf(taskId.toString())) > 0
        }
    }
}
