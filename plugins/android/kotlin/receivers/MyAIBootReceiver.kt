package com.myai.companion.receivers

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.myai.companion.widget.MyAIWidgetProvider

/**
 * Ensures the MyAI home-screen widget stays up-to-date after device reboot,
 * app update, system clock change, or timezone change.
 */
class MyAIBootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (
            action == Intent.ACTION_BOOT_COMPLETED ||
            action == Intent.ACTION_MY_PACKAGE_REPLACED ||
            action == Intent.ACTION_TIMEZONE_CHANGED ||
            action == Intent.ACTION_TIME_CHANGED ||
            action == Intent.ACTION_DATE_CHANGED
        ) {
            MyAIWidgetProvider.refreshAllWidgets(context)
        }
    }
}
