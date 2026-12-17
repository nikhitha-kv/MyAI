package com.myai.companion.nativebridge

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.myai.companion.R
import com.myai.companion.widget.MyAIWidgetProvider

class MyAINativeModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "MyAINativeModule"

    @ReactMethod
    fun refreshWidgets(promise: Promise) {
        try {
            MyAIWidgetProvider.refreshAllWidgets(reactContext)
            promise.resolve(true)
        } catch (t: Throwable) {
            promise.reject("WIDGET_REFRESH_ERROR", t)
        }
    }

    @ReactMethod
    fun canScheduleExactAlarms(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val am = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                promise.resolve(am.canScheduleExactAlarms())
            } else {
                promise.resolve(true)
            }
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                }
            } else {
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                }
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun isIgnoringBatteryOptimizations(promise: Promise) {
        try {
            val pm = reactContext.getSystemService(Context.POWER_SERVICE) as PowerManager
            promise.resolve(pm.isIgnoringBatteryOptimizations(reactContext.packageName))
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun openBatteryOptimizationSettings(promise: Promise) {
        try {
            val intent = Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(true)
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun syncQuickShortcuts(promise: Promise) {
        try {
            val shortcutSpecs = listOf(
                Triple("myai_water", "Log Water", "modules/water"),
                Triple("myai_medicine", "Medicine Check-in", "modules/medicine"),
                Triple("myai_food", "Log Food", "modules/food"),
                Triple("myai_tasks", "Today's Tasks", "modules/tasks")
            )
            val shortcuts = shortcutSpecs.map { (id, label, route) ->
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse("myai://$route")).apply {
                    setPackage(reactContext.packageName)
                }
                ShortcutInfoCompat.Builder(reactContext, id)
                    .setShortLabel(label)
                    .setLongLabel(label)
                    .setIcon(IconCompat.createWithResource(reactContext, R.mipmap.ic_launcher))
                    .setIntent(intent)
                    .build()
            }
            ShortcutManagerCompat.setDynamicShortcuts(reactContext, shortcuts)
            promise.resolve(true)
        } catch (_: Throwable) {
            promise.resolve(false)
        }
    }
}
