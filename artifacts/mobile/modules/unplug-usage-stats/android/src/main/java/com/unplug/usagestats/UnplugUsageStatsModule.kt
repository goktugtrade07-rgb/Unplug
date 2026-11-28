package com.unplug.usagestats

import android.app.AppOpsManager
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Process
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class UnplugUsageStatsModule : Module() {
  private val appContextCompat: Context
    get() = appContext?.reactContext
      ?: throw IllegalStateException("React context is not available")

  override fun definition() = ModuleDefinition {
    Name("UnplugUsageStats")

    Function("isUsageAccessGranted") {
      val appOps = appContextCompat.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
      val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        appOps.unsafeCheckOpNoThrow(
          AppOpsManager.OPSTR_GET_USAGE_STATS,
          Process.myUid(),
          appContextCompat.packageName
        )
      } else {
        @Suppress("DEPRECATION")
        appOps.checkOpNoThrow(
          AppOpsManager.OPSTR_GET_USAGE_STATS,
          Process.myUid(),
          appContextCompat.packageName
        )
      }
      mode == AppOpsManager.MODE_ALLOWED
    }

    Function("openUsageAccessSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      appContextCompat.startActivity(intent)
    }

    AsyncFunction("getUsageStats") { startMs: Long, endMs: Long ->
      val manager = appContextCompat.getSystemService(Context.USAGE_SERVICE) as UsageStatsManager
      val stats = manager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, startMs, endMs)
      val totals = LinkedHashMap<String, MutableMap<String, Any>>()

      for (stat in stats) {
        val packageName = stat.packageName ?: continue
        val totalTime = stat.totalTimeInForeground
        if (totalTime <= 0L) continue

        val entry = totals.getOrPut(packageName) {
          mutableMapOf(
            "packageName" to packageName,
            "totalTimeMs" to 0L,
            "lastTimeUsed" to 0L
          )
        }
        @Suppress("UNCHECKED_CAST")
        entry["totalTimeMs"] = (entry["totalTimeMs"] as Long) + totalTime
        val last = stat.lastTimeUsed
        @Suppress("UNCHECKED_CAST")
        if (last > (entry["lastTimeUsed"] as Long)) {
          entry["lastTimeUsed"] = last
        }
      }
      totals.values.toList()
    }
  }
}
