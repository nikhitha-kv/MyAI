package com.myai.companion.widget

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import java.util.Calendar

/**
 * Compact translucent Android quick-action sheet launched from the MyAI home-screen widget.
 * Reads and writes directly to myai.db via MyAIWidgetDbHelper so widget and app stay 100% consistent.
 */
class MyAIQuickActionActivity : Activity() {

    companion object {
        const val EXTRA_MODE = "extra_mode"
        const val MODE_WATER = "water"
        const val MODE_MEDICINE = "medicine"
        const val MODE_FOOD = "food"
        const val MODE_TASKS = "tasks"
    }

    private lateinit var dbHelper: MyAIWidgetDbHelper
    private var currentMode: String = MODE_WATER

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        dbHelper = MyAIWidgetDbHelper(this)
        currentMode = intent.getStringExtra(EXTRA_MODE) ?: MODE_WATER
        renderUi()
    }

    private fun openDeepLink(path: String) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("myai://$path")).apply {
            setPackage(packageName)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        startActivity(intent)
        finish()
    }

    private fun pillBackground(bgColor: Int, strokeColor: Int? = null): GradientDrawable {
        return GradientDrawable().apply {
            cornerRadius = 28f
            setColor(bgColor)
            if (strokeColor != null) {
                setStroke(2, strokeColor)
            }
        }
    }

    private fun renderUi() {
        val snapshot = dbHelper.getSnapshot()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(44, 40, 44, 40)
            background = pillBackground(Color.parseColor("#F7FAF5"), Color.parseColor("#D5E7CE"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        }

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val titleView = TextView(this).apply {
            text = when (currentMode) {
                MODE_WATER -> "MyAI • Water (${snapshot.waterMl} / ${snapshot.waterTargetMl} ml)"
                MODE_MEDICINE -> "MyAI • Pending Medicines"
                MODE_FOOD -> "MyAI • Quick Food Log"
                else -> "MyAI • Today's Tasks"
            }
            textSize = 18f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor("#1E2D24"))
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        }

        val closeBtn = Button(this).apply {
            text = "Close"
            setTextColor(Color.parseColor("#4E6355"))
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { finish() }
        }

        headerRow.addView(titleView)
        headerRow.addView(closeBtn)
        root.addView(headerRow)

        val scroll = ScrollView(this)
        val body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 20, 0, 12)
        }

        if (!snapshot.dbReady) {
            body.addView(TextView(this).apply {
                text = "Open MyAI once to initialize your personal database."
                setTextColor(Color.parseColor("#4E6355"))
                textSize = 14f
            })
            body.addView(makeActionButton("Open MyAI", "#4E9A6E", "#FFFFFF") {
                openDeepLink("")
            })
        } else {
            when (currentMode) {
                MODE_WATER -> renderWaterBody(body)
                MODE_MEDICINE -> renderMedicineBody(body, snapshot.lockScreenPrivacy)
                MODE_FOOD -> renderFoodBody(body)
                else -> renderTasksBody(body)
            }
        }

        scroll.addView(body)
        root.addView(scroll)
        setContentView(root)
    }

    private fun renderWaterBody(body: LinearLayout) {
        val presetsRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
        }
        listOf(150, 250, 500).forEach { ml ->
            val btn = makeActionButton("+$ml ml", "#DFF2F8", "#2B6E87") {
                if (dbHelper.logWater(ml)) {
                    MyAIWidgetProvider.refreshAllWidgets(this)
                    Toast.makeText(this, "Added +$ml ml water", Toast.LENGTH_SHORT).show()
                    renderUi()
                }
            }.apply {
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                    setMargins(6, 0, 6, 12)
                }
            }
            presetsRow.addView(btn)
        }
        body.addView(presetsRow)

        val customInput = EditText(this).apply {
            hint = "Custom amount (ml)"
            inputType = InputType.TYPE_CLASS_NUMBER
            setTextColor(Color.parseColor("#1E2D24"))
            setHintTextColor(Color.parseColor("#7A8F81"))
            background = pillBackground(Color.WHITE, Color.parseColor("#D5E7CE"))
            setPadding(28, 22, 28, 22)
        }
        body.addView(customInput)

        body.addView(makeActionButton("Add Custom Amount", "#4396B5", "#FFFFFF") {
            val ml = customInput.text.toString().toIntOrNull() ?: 0
            if (ml > 0 && dbHelper.logWater(ml)) {
                MyAIWidgetProvider.refreshAllWidgets(this)
                Toast.makeText(this, "Added +$ml ml water", Toast.LENGTH_SHORT).show()
                renderUi()
            }
        })

        body.addView(makeActionButton("Open Full Hydration Tracker", "#E8F6ED", "#3E875D") {
            openDeepLink("modules/water")
        })
    }

    private fun renderMedicineBody(body: LinearLayout, lockPrivacy: Boolean) {
        val pending = dbHelper.getPendingMedicines()
        if (pending.isEmpty()) {
            body.addView(TextView(this).apply {
                text = "No pending medicines right now."
                setTextColor(Color.parseColor("#4E6355"))
                textSize = 14f
                setPadding(0, 8, 0, 16)
            })
        } else {
            pending.forEach { med ->
                val card = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(24, 20, 24, 20)
                    background = pillBackground(Color.WHITE, Color.parseColor("#D5E7CE"))
                    layoutParams = LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT
                    ).apply { setMargins(0, 0, 0, 16) }
                }
                val label = if (lockPrivacy) "Scheduled medicine • ${med.scheduleTime}"
                else "${med.name} • ${med.scheduleTime} (${med.timingLabel.replace("_", " ")})"
                card.addView(TextView(this).apply {
                    text = label
                    setTypeface(null, Typeface.BOLD)
                    setTextColor(Color.parseColor("#1E2D24"))
                    textSize = 14f
                })

                val btnRow = LinearLayout(this).apply {
                    orientation = LinearLayout.HORIZONTAL
                    setPadding(0, 12, 0, 0)
                }
                listOf("taken" to "Taken", "snoozed" to "Snooze", "skipped" to "Skip").forEach { (act, lbl) ->
                    btnRow.addView(makeActionButton(lbl, if (act == "taken") "#4E9A6E" else "#ECEAF9", if (act == "taken") "#FFFFFF" else "#4E4396") {
                        dbHelper.actOnMedicine(med.id, act)
                        MyAIWidgetProvider.refreshAllWidgets(this)
                        Toast.makeText(this, "Medicine marked $act", Toast.LENGTH_SHORT).show()
                        renderUi()
                    }.apply {
                        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                            setMargins(4, 0, 4, 0)
                        }
                    })
                }
                card.addView(btnRow)
                body.addView(card)
            }
        }

        body.addView(makeActionButton("Open Medicine Checklist", "#E8F6ED", "#3E875D") {
            openDeepLink("modules/medicine")
        })
    }

    private fun guessCurrentMealType(): String {
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return when {
            hour < 11 -> "breakfast"
            hour < 16 -> "lunch"
            hour < 19 -> "evening"
            else -> "dinner"
        }
    }

    private fun renderFoodBody(body: LinearLayout) {
        val mealType = guessCurrentMealType()
        body.addView(TextView(this).apply {
            text = "Tap a favorite or recent food to log for ${mealType}:"
            setTextColor(Color.parseColor("#4E6355"))
            textSize = 13f
            setPadding(0, 4, 0, 12)
        })

        val foods = dbHelper.getQuickFoods()
        foods.take(6).forEach { f ->
            body.addView(makeActionButton(
                "${f.name} (${f.portionLabel} • ~${f.caloriesEst.toInt()} kcal)",
                "#FBECE2",
                "#8A4B22"
            ) {
                if (dbHelper.logQuickFood(f, mealType)) {
                    MyAIWidgetProvider.refreshAllWidgets(this)
                    Toast.makeText(this, "Logged ${f.name} ($mealType)", Toast.LENGTH_SHORT).show()
                    finish()
                }
            })
        }

        body.addView(makeActionButton("Open Full Food Tracker", "#4E9A6E", "#FFFFFF") {
            openDeepLink("modules/food")
        })
    }

    private fun renderTasksBody(body: LinearLayout) {
        val tasks = dbHelper.getPendingTasks()
        if (tasks.isEmpty()) {
            body.addView(TextView(this).apply {
                text = "All tasks for today are complete!"
                setTextColor(Color.parseColor("#4E6355"))
                textSize = 14f
                setPadding(0, 8, 0, 16)
            })
        } else {
            tasks.take(6).forEach { t ->
                body.addView(makeActionButton("✓ Complete: ${t.title}", "#FFFFFF", "#1E2D24") {
                    if (dbHelper.completeTask(t.id)) {
                        MyAIWidgetProvider.refreshAllWidgets(this)
                        Toast.makeText(this, "Completed: ${t.title}", Toast.LENGTH_SHORT).show()
                        renderUi()
                    }
                })
            }
        }

        body.addView(makeActionButton("Open Full Task List", "#4E9A6E", "#FFFFFF") {
            openDeepLink("modules/tasks")
        })
    }

    private fun makeActionButton(
        label: String,
        bgHex: String,
        textHex: String,
        onClick: () -> Unit
    ): Button {
        return Button(this).apply {
            text = label
            isAllCaps = false
            textSize = 13f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.parseColor(textHex))
            background = pillBackground(Color.parseColor(bgHex), Color.parseColor("#D5E7CE"))
            setPadding(24, 18, 24, 18)
            layoutParams = LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(0, 6, 0, 6) }
            setOnClickListener { onClick() }
        }
    }
}
