package com.example.data

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp
import org.json.JSONArray
import org.json.JSONObject

@Keep
@IgnoreExtraProperties
data class UserSaveProfile(
    @DocumentId val id: String = "",
    val userId: String = "",
    val playerName: String = "Operador",
    val avatarId: Long = 0L,
    val xp: Long = 0L,
    val silverCoins: Long = 1500L,
    val gold: Long = 100L,
    val kills: Long = 0L,
    val deaths: Long = 0L,
    val wins: Long = 0L,
    val lastDailyCrateMs: Long = 0L,
    val lastRenameMs: Long = 0L,
    val updatedAtMs: Long = 0L,
    val equippedAgentCT: String = "cyberpunk_operator_v1",
    val equippedAgentTR: String = "cyberpunk_operator_v1",
    val equippedGloveCT: String = "glove_tactical_black",
    val equippedGloveTR: String = "glove_tactical_black",
    val equippedKnifeCT: String = "karambit",
    val equippedKnifeTR: String = "karambit",
    val equippedLobbyWeaponCT: String = "m4a1",
    val equippedLobbyWeaponTR: String = "akr",
    val unlockedAgentIds: List<String> = emptyList(),
    val unlockedGloveIds: List<String> = emptyList(),
    val unlockedKitIds: List<String> = emptyList(),
    val claimedRankIndices: List<Long> = emptyList(),
    val unlockedWeaponSkins: List<Map<String, Any>> = emptyList(),
    val equippedWeaponSkins: Map<String, Any> = emptyMap(),
    val matchPrefs: Map<String, Any> = emptyMap(),
    val settings: Map<String, Any> = emptyMap(),
    val hudLayout: Map<String, Any> = emptyMap(),
    val elitePass: Map<String, Any> = emptyMap(),
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null,
)

object CloudSaveMapper {
    fun buildMutableFieldsFromJson(rawJson: String, displayNameFallback: String?): Map<String, Any> {
        val obj = JSONObject(rawJson)
        val rawName = obj.optString("playerName", displayNameFallback ?: "Operador").trim()
        val safeName = rawName.ifBlank { displayNameFallback?.trim().orEmpty().ifBlank { "Operador" } }.take(24)

        val unlockedAgents = jsonArrayToStrings(obj.optJSONArray("unlockedAgentIds"), 100)
        val unlockedGloves = jsonArrayToStrings(obj.optJSONArray("unlockedGloveIds"), 100)
        val unlockedKits = jsonArrayToStrings(obj.optJSONArray("unlockedKitIds"), 50)
        val claimedRanks = jsonArrayToLongs(obj.optJSONArray("claimedRankIndices"), 30)
        val unlockedSkins = jsonArrayToSkinMaps(obj.optJSONArray("unlockedWeaponSkins"), 300)

        val equippedSkinsObj = obj.optJSONObject("equippedWeaponSkins") ?: JSONObject()
        val ctMap = jsonObjectToStringMap(equippedSkinsObj.optJSONObject("CT"), 64)
        val trMap = jsonObjectToStringMap(equippedSkinsObj.optJSONObject("TR"), 64)
        val equippedSkinsMap = mapOf<String, Any>("CT" to ctMap, "TR" to trMap)

        val matchPrefsMap = sanitizeNestedMap(obj.optJSONObject("matchPrefs"), 16)
        val settingsMap = sanitizeNestedMap(obj.optJSONObject("settings"), 24)
        val hudLayoutMap = sanitizeNestedMap(obj.optJSONObject("hudLayout"), 24)
        val elitePassMap = sanitizeNestedMap(obj.optJSONObject("elitePass"), 12)

        return linkedMapOf<String, Any>(
            "playerName" to safeName,
            "avatarId" to obj.optLong("avatarId", 0L).coerceIn(0L, 100L),
            "xp" to obj.optLong("xp", 0L).coerceIn(0L, 100_000_000L),
            "silverCoins" to obj.optLong("silverCoins", 1500L).coerceIn(0L, 100_000_000L),
            "gold" to obj.optLong("gold", 100L).coerceIn(0L, 100_000_000L),
            "kills" to obj.optLong("kills", 0L).coerceAtLeast(0L),
            "deaths" to obj.optLong("deaths", 0L).coerceAtLeast(0L),
            "wins" to obj.optLong("wins", 0L).coerceAtLeast(0L),
            "lastDailyCrateMs" to obj.optLong("lastDailyCrateMs", 0L).coerceAtLeast(0L),
            "lastRenameMs" to obj.optLong("lastRenameMs", 0L).coerceAtLeast(0L),
            "updatedAtMs" to obj.optLong("updatedAtMs", System.currentTimeMillis()).coerceAtLeast(0L),
            "equippedAgentCT" to obj.optString("equippedAgentCT", "cyberpunk_operator_v1").take(64),
            "equippedAgentTR" to obj.optString("equippedAgentTR", "cyberpunk_operator_v1").take(64),
            "equippedGloveCT" to obj.optString("equippedGloveCT", "glove_tactical_black").take(64),
            "equippedGloveTR" to obj.optString("equippedGloveTR", "glove_tactical_black").take(64),
            "equippedKnifeCT" to obj.optString("equippedKnifeCT", "karambit").take(64),
            "equippedKnifeTR" to obj.optString("equippedKnifeTR", "karambit").take(64),
            "equippedLobbyWeaponCT" to obj.optString("equippedLobbyWeaponCT", "m4a1").take(64),
            "equippedLobbyWeaponTR" to obj.optString("equippedLobbyWeaponTR", "akr").take(64),
            "unlockedAgentIds" to unlockedAgents,
            "unlockedGloveIds" to unlockedGloves,
            "unlockedKitIds" to unlockedKits,
            "claimedRankIndices" to claimedRanks,
            "unlockedWeaponSkins" to unlockedSkins,
            "equippedWeaponSkins" to equippedSkinsMap,
            "matchPrefs" to matchPrefsMap,
            "settings" to settingsMap,
            "hudLayout" to hudLayoutMap,
            "elitePass" to elitePassMap,
            "updatedAt" to FieldValue.serverTimestamp(),
        )
    }

    fun toCreatePayload(uid: String, mutableFields: Map<String, Any>): Map<String, Any> {
        return linkedMapOf<String, Any>().apply {
            put("userId", uid)
            putAll(mutableFields)
            put("createdAt", FieldValue.serverTimestamp())
            put("updatedAt", FieldValue.serverTimestamp())
        }
    }

    fun profileToJsonString(profile: UserSaveProfile): String {
        val root = JSONObject()
        root.put("version", 4)
        root.put("accountUid", profile.userId)
        root.put("playerName", profile.playerName.ifBlank { "Operador" })
        root.put("avatarId", profile.avatarId)
        root.put("xp", profile.xp)
        root.put("silverCoins", profile.silverCoins)
        root.put("gold", profile.gold)
        root.put("kills", profile.kills)
        root.put("deaths", profile.deaths)
        root.put("wins", profile.wins)
        root.put("lastDailyCrateMs", profile.lastDailyCrateMs)
        root.put("lastRenameMs", profile.lastRenameMs)
        root.put("updatedAtMs", profile.updatedAtMs)
        root.put("equippedAgentCT", profile.equippedAgentCT.ifBlank { "cyberpunk_operator_v1" })
        root.put("equippedAgentTR", profile.equippedAgentTR.ifBlank { "cyberpunk_operator_v1" })
        root.put("equippedGloveCT", profile.equippedGloveCT.ifBlank { "glove_tactical_black" })
        root.put("equippedGloveTR", profile.equippedGloveTR.ifBlank { "glove_tactical_black" })
        root.put("equippedKnifeCT", profile.equippedKnifeCT.ifBlank { "karambit" })
        root.put("equippedKnifeTR", profile.equippedKnifeTR.ifBlank { "karambit" })
        root.put("equippedLobbyWeaponCT", profile.equippedLobbyWeaponCT.ifBlank { "m4a1" })
        root.put("equippedLobbyWeaponTR", profile.equippedLobbyWeaponTR.ifBlank { "akr" })
        root.put("unlockedAgentIds", JSONArray(profile.unlockedAgentIds))
        root.put("unlockedGloveIds", JSONArray(profile.unlockedGloveIds))
        root.put("unlockedKitIds", JSONArray(profile.unlockedKitIds))
        root.put("claimedRankIndices", JSONArray(profile.claimedRankIndices))

        val skinsArr = JSONArray()
        for (item in profile.unlockedWeaponSkins) {
            val sObj = JSONObject()
            sObj.put("uid", (item["uid"] as? String) ?: "")
            sObj.put("weaponId", (item["weaponId"] as? String) ?: "")
            sObj.put("skinId", (item["skinId"] as? Number)?.toInt() ?: 0)
            sObj.put("statTrack", (item["statTrack"] as? Boolean) ?: false)
            sObj.put("statKills", (item["statKills"] as? Number)?.toInt() ?: 0)
            skinsArr.put(sObj)
        }
        root.put("unlockedWeaponSkins", skinsArr)
        root.put("equippedWeaponSkins", anyToJson(profile.equippedWeaponSkins))
        root.put("matchPrefs", anyToJson(profile.matchPrefs))
        root.put("settings", anyToJson(profile.settings))
        root.put("hudLayout", anyToJson(profile.hudLayout))
        root.put("elitePass", anyToJson(profile.elitePass))
        return root.toString()
    }

    private fun jsonArrayToStrings(arr: JSONArray?, maxLen: Int): List<String> {
        if (arr == null) return emptyList()
        val result = ArrayList<String>(minOf(arr.length(), maxLen))
        for (i in 0 until minOf(arr.length(), maxLen)) {
            val v = arr.optString(i, "").trim()
            if (v.isNotEmpty()) result.add(v.take(64))
        }
        return result
    }

    private fun jsonArrayToLongs(arr: JSONArray?, maxLen: Int): List<Long> {
        if (arr == null) return emptyList()
        val result = ArrayList<Long>(minOf(arr.length(), maxLen))
        for (i in 0 until minOf(arr.length(), maxLen)) {
            result.add(arr.optLong(i, 0L))
        }
        return result
    }

    private fun jsonArrayToSkinMaps(arr: JSONArray?, maxLen: Int): List<Map<String, Any>> {
        if (arr == null) return emptyList()
        val result = ArrayList<Map<String, Any>>(minOf(arr.length(), maxLen))
        for (i in 0 until minOf(arr.length(), maxLen)) {
            val item = arr.optJSONObject(i) ?: continue
            val uid = item.optString("uid", "").take(96)
            val weaponId = item.optString("weaponId", "").take(48)
            if (uid.isBlank() || weaponId.isBlank()) continue
            result.add(
                mapOf(
                    "uid" to uid,
                    "weaponId" to weaponId,
                    "skinId" to item.optLong("skinId", 0L),
                    "statTrack" to item.optBoolean("statTrack", false),
                    "statKills" to item.optLong("statKills", 0L).coerceAtLeast(0L),
                )
            )
        }
        return result
    }

    private fun jsonObjectToStringMap(obj: JSONObject?, maxEntries: Int): Map<String, String> {
        if (obj == null) return emptyMap()
        val out = linkedMapOf<String, String>()
        val keys = obj.keys()
        while (keys.hasNext() && out.size < maxEntries) {
            val k = keys.next().take(48)
            val v = obj.optString(k, "").take(96)
            if (v.isNotBlank()) out[k] = v
        }
        return out
    }

    private fun sanitizeNestedMap(obj: JSONObject?, maxEntries: Int): Map<String, Any> {
        if (obj == null) return emptyMap()
        val out = linkedMapOf<String, Any>()
        val keys = obj.keys()
        while (keys.hasNext() && out.size < maxEntries) {
            val k = keys.next().take(48)
            val v = obj.opt(k)
            if (v != null && v != JSONObject.NULL) {
                convertJsonValue(v)?.let { out[k] = it }
            }
        }
        return out
    }

    private fun convertJsonValue(v: Any): Any? {
        return when (v) {
            is JSONObject -> sanitizeNestedMap(v, 64)
            is JSONArray -> {
                val list = ArrayList<Any>()
                for (i in 0 until minOf(v.length(), 64)) {
                    val elem = v.opt(i)
                    if (elem != null && elem != JSONObject.NULL) {
                        convertJsonValue(elem)?.let { list.add(it) }
                    }
                }
                list
            }
            is Boolean -> v
            is Int -> v.toLong()
            is Long -> v
            is Double -> v
            is Float -> v.toDouble()
            is String -> v.take(128)
            else -> v.toString().take(128)
        }
    }

    private fun anyToJson(value: Any?): Any {
        return when (value) {
            null -> JSONObject.NULL
            is Map<*, *> -> {
                val obj = JSONObject()
                for ((k, v) in value) {
                    val keyStr = k?.toString() ?: continue
                    if (v != null) obj.put(keyStr, anyToJson(v))
                }
                obj
            }
            is Iterable<*> -> {
                val arr = JSONArray()
                for (elem in value) {
                    if (elem != null) arr.put(anyToJson(elem))
                }
                arr
            }
            is Boolean, is Number, is String -> value
            else -> value.toString()
        }
    }
}
