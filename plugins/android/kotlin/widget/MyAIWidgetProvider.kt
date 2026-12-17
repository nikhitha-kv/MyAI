package com.myai.companion.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.myai.companion.MainActivity
import com.myai.companion.R

class MyAIWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH || intent.action == ACTION_QUICK_WATER_250) {
            if (intent.action == ACTION_QUICK_WATER_250) {
                MyAIWidgetDbHelper(context).logWater(250)
            }
            refreshAllWidgets(context)
        }
    }

    companion object {
        const val ACTION_REFRESH = "com.myai.companion.ACTION_WIDGET_REFRESH"
        const val ACTION_QUICK_WATER_250 = "com.myai.companion.ACTION_WIDGET_WATER_250"

        fun refreshAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, MyAIWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateWidget(context, manager, id)
            }
        }

        private fun createQuickActionPendingIntent(
            context: Context,
            mode: String,
            requestCode: Int
        ): PendingIntent {
            val intent = Intent(context, MyAIQuickActionActivity::class.java).apply {
                putExtra(MyAIQuickActionActivity.EXTRA_MODE, mode)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            return PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun createOpenAppPendingIntent(context: Context): PendingIntent {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            return PendingIntent.getActivity(
                context,
                100,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun updateWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val snapshot = MyAIWidgetDbHelper(context).getSnapshot()
            val views = RemoteViews(context.packageName, R.layout.myai_widget_layout)

            views.setTextViewText(R.id.widget_date, snapshot.dateDisplay)
            views.setTextViewText(
                R.id.widget_water_value,
                if (snapshot.dbReady) "${snapshot.waterMl} / ${snapshot.waterTargetMl} ml" else "Open MyAI"
            )
            views.setTextViewText(
                R.id.widget_med_value,
                if (!snapshot.dbReady) "Tap to setup"
                else if (snapshot.totalMedsCount == 0) "No meds"
                else "${snapshot.pendingMedsCount} pending"
            )
            views.setTextViewText(
                R.id.widget_food_value,
                if (!snapshot.dbReady) "Quick log"
                else "${snapshot.mealsCount} meals (~${snapshot.caloriesEst} kcal)"
            )
            views.setTextViewText(
                R.id.widget_tasks_value,
                if (!snapshot.dbReady) "0 due"
                else "${snapshot.pendingTasksCount} due today"
            )

            // Header opens main MyAI app
            views.setOnClickPendingIntent(R.id.widget_header, createOpenAppPendingIntent(context))

            // Four quick action cards open compact native overlays synced to SQLite
            views.setOnClickPendingIntent(
                R.id.widget_btn_water,
                createQuickActionPendingIntent(context, MyAIQuickActionActivity.MODE_WATER, 201)
            )
            views.setOnClickPendingIntent(
                R.id.widget_btn_medicine,
                createQuickActionPendingIntent(context, MyAIQuickActionActivity.MODE_MEDICINE, 202)
            )
            views.setOnClickPendingIntent(
                R.id.widget_btn_food,
                createQuickActionPendingIntent(context, MyAIQuickActionActivity.MODE_FOOD, 203)
            )
            views.setOnClickPendingIntent(
                R.id.widget_btn_tasks,
                createQuickActionPendingIntent(context, MyAIQuickActionActivity.MODE_TASKS, 204)
            )

            // One-tap +250ml quick pill directly on widget
            val water250Intent = Intent(context, MyAIWidgetProvider::class.java).apply {
                action = ACTION_QUICK_WATER_250
            }
            val water250Pi = PendingIntent.getBroadcast(
                context,
                205,
                water250Intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_quick_plus250, water250Pi)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}
