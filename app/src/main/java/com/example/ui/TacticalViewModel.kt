package com.example.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.model.AppScreen
import com.example.model.BotDifficulty
import com.example.model.ButtonLayoutPreset
import com.example.model.GameMapId
import com.example.model.GameMode
import com.example.model.GraphicsQuality
import com.example.model.MatchConfig
import com.example.model.PlayerProgression
import com.example.model.PlayerSide
import com.example.model.ProgressionCatalog
import com.example.model.TacticalUiState
import com.example.model.TouchControlMode
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class TacticalViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = application.getSharedPreferences("dustops_prefs", Context.MODE_PRIVATE)

    private val _uiState = MutableStateFlow(
        TacticalUiState(
            config = loadConfig(),
            progression = loadProgression(),
        )
    )
    val uiState: StateFlow<TacticalUiState> = _uiState.asStateFlow()

    private fun loadConfig(): MatchConfig {
        val side = runCatching {
            PlayerSide.valueOf(prefs.getString("side", PlayerSide.T.name) ?: PlayerSide.T.name)
        }.getOrDefault(PlayerSide.T)
        val mapId = runCatching {
            GameMapId.valueOf(prefs.getString("mapId", GameMapId.DUST2.name) ?: GameMapId.DUST2.name)
        }.getOrDefault(GameMapId.DUST2)
        val gameMode = runCatching {
            GameMode.valueOf(prefs.getString("gameMode", GameMode.DEFUSE.name) ?: GameMode.DEFUSE.name)
        }.getOrDefault(GameMode.DEFUSE)
        val difficulty = runCatching {
            BotDifficulty.valueOf(
                prefs.getString("difficulty", BotDifficulty.NORMAL.name) ?: BotDifficulty.NORMAL.name
            )
        }.getOrDefault(BotDifficulty.NORMAL)
        val touchMode = runCatching {
            TouchControlMode.valueOf(
                prefs.getString("touchMode", TouchControlMode.AUTO.name) ?: TouchControlMode.AUTO.name
            )
        }.getOrDefault(TouchControlMode.AUTO)
        val graphics = runCatching {
            GraphicsQuality.valueOf(
                prefs.getString("graphicsQuality", GraphicsQuality.HIGH.name) ?: GraphicsQuality.HIGH.name
            )
        }.getOrDefault(GraphicsQuality.HIGH)
        val layout = runCatching {
            ButtonLayoutPreset.valueOf(
                prefs.getString("buttonLayout", ButtonLayoutPreset.STANDARD.name)
                    ?: ButtonLayoutPreset.STANDARD.name
            )
        }.getOrDefault(ButtonLayoutPreset.STANDARD)

        return MatchConfig(
            playerName = prefs.getString("playerName", "Operador") ?: "Operador",
            avatarId = prefs.getInt("avatarId", 0).coerceIn(0, 3),
            side = side,
            mapId = mapId,
            gameMode = gameMode,
            teamSize = prefs.getInt("teamSize", 3).let { if (it == 5) 5 else 3 },
            difficulty = difficulty,
            graphicsQuality = graphics,
            shadowsEnabled = prefs.getBoolean("shadowsEnabled", true),
            fov = prefs.getInt("fov", 75).coerceIn(65, 95),
            showFps = prefs.getBoolean("showFps", false),
            masterVolume = prefs.getFloat("masterVolume", 0.85f).coerceIn(0f, 1f),
            sfxVolume = prefs.getFloat("sfxVolume", 1.0f).coerceIn(0f, 1f),
            lobbyMusicVolume = prefs.getFloat("lobbyMusicVolume", 0.55f).coerceIn(0f, 1f),
            muted = prefs.getBoolean("muted", false),
            mouseSensitivity = prefs.getFloat("mouseSensitivity", 1.0f).coerceIn(0.2f, 3.0f),
            touchSensitivity = prefs.getFloat("touchSensitivity", 1.0f).coerceIn(0.2f, 3.0f),
            invertY = prefs.getBoolean("invertY", false),
            touchMode = touchMode,
            buttonScale = prefs.getFloat("buttonScale", 1.0f).coerceIn(0.75f, 1.35f),
            buttonOpacity = prefs.getFloat("buttonOpacity", 0.78f).coerceIn(0.35f, 1.0f),
            buttonLayout = layout,
        )
    }

    private fun loadProgression(): PlayerProgression {
        val xp = prefs.getInt("prog_xp", 0).coerceAtLeast(0)
        val savedWeaponSkins = prefs.getStringSet("prog_weapon_skins", null) ?: emptySet()
        val savedCharSkins = prefs.getStringSet("prog_char_skins", null) ?: emptySet()

        // Ensure rank-unlocked skins up to current rank are always unlocked
        val currentRank = ProgressionCatalog.rankFromXp(xp)
        val rankSkins = ProgressionCatalog.RANKS
            .filter { it.index <= currentRank.index }
            .map { it.exclusiveSkinId }

        return PlayerProgression(
            coins = prefs.getInt("prog_coins", 600).coerceAtLeast(0),
            xp = xp,
            totalKills = prefs.getInt("prog_kills", 0).coerceAtLeast(0),
            totalDeaths = prefs.getInt("prog_deaths", 0).coerceAtLeast(0),
            matchesPlayed = prefs.getInt("prog_matches", 0).coerceAtLeast(0),
            matchesWon = prefs.getInt("prog_wins", 0).coerceAtLeast(0),
            unlockedWeaponSkins = savedWeaponSkins + setOf("default_tactical") + rankSkins,
            unlockedCharSkins = savedCharSkins + setOf("cyberpunk_operator_v1"),
            equippedWeaponSkinId = prefs.getString("prog_eq_weapon_skin", "default_tactical") ?: "default_tactical",
            equippedCharSkinId = prefs.getString("prog_eq_char_skin", "cyberpunk_operator_v1") ?: "cyberpunk_operator_v1",
            lastNameChangeMs = prefs.getLong("prog_last_name_change", 0L),
        )
    }

    private fun persistConfig(config: MatchConfig) {
        prefs.edit()
            .putString("playerName", config.playerName)
            .putInt("avatarId", config.avatarId)
            .putString("side", config.side.name)
            .putString("mapId", config.mapId.name)
            .putString("gameMode", config.gameMode.name)
            .putInt("teamSize", config.teamSize)
            .putString("difficulty", config.difficulty.name)
            .putString("graphicsQuality", config.graphicsQuality.name)
            .putBoolean("shadowsEnabled", config.shadowsEnabled)
            .putInt("fov", config.fov)
            .putBoolean("showFps", config.showFps)
            .putFloat("masterVolume", config.masterVolume)
            .putFloat("sfxVolume", config.sfxVolume)
            .putFloat("lobbyMusicVolume", config.lobbyMusicVolume)
            .putBoolean("muted", config.muted)
            .putFloat("mouseSensitivity", config.mouseSensitivity)
            .putFloat("touchSensitivity", config.touchSensitivity)
            .putBoolean("invertY", config.invertY)
            .putString("touchMode", config.touchMode.name)
            .putFloat("buttonScale", config.buttonScale)
            .putFloat("buttonOpacity", config.buttonOpacity)
            .putString("buttonLayout", config.buttonLayout.name)
            .apply()
    }

    private fun persistProgression(p: PlayerProgression) {
        prefs.edit()
            .putInt("prog_coins", p.coins)
            .putInt("prog_xp", p.xp)
            .putInt("prog_kills", p.totalKills)
            .putInt("prog_deaths", p.totalDeaths)
            .putInt("prog_matches", p.matchesPlayed)
            .putInt("prog_wins", p.matchesWon)
            .putStringSet("prog_weapon_skins", p.unlockedWeaponSkins)
            .putStringSet("prog_char_skins", p.unlockedCharSkins)
            .putString("prog_eq_weapon_skin", p.equippedWeaponSkinId)
            .putString("prog_eq_char_skin", p.equippedCharSkinId)
            .putLong("prog_last_name_change", p.lastNameChangeMs)
            .apply()
    }

    private inline fun updateConfig(transform: (MatchConfig) -> MatchConfig) {
        _uiState.update { state ->
            val updated = transform(state.config)
            persistConfig(updated)
            state.copy(config = updated)
        }
    }

    private inline fun updateProgression(transform: (PlayerProgression) -> PlayerProgression) {
        _uiState.update { state ->
            val updated = transform(state.progression)
            persistProgression(updated)
            state.copy(progression = updated)
        }
    }

    fun getNameChangeRemainingMs(nowMs: Long = System.currentTimeMillis()): Long {
        val last = _uiState.value.progression.lastNameChangeMs
        if (last <= 0L) return 0L
        return (ProgressionCatalog.NAME_CHANGE_COOLDOWN_MS - (nowMs - last)).coerceAtLeast(0L)
    }

    /**
     * Enforces 5-hour cooldown on operator name changes.
     * Returns true if applied, false if blocked by cooldown or blank name.
     */
    fun tryUpdatePlayerName(newName: String): Boolean {
        val cleaned = newName.trim().take(16)
        if (cleaned.isEmpty()) return false
        val currentName = _uiState.value.config.playerName
        if (cleaned == currentName) return true
        val now = System.currentTimeMillis()
        if (getNameChangeRemainingMs(now) > 0L) return false

        updateConfig { it.copy(playerName = cleaned) }
        updateProgression { it.copy(lastNameChangeMs = now) }
        return true
    }

    fun selectAvatar(id: Int) = updateConfig { it.copy(avatarId = id.coerceIn(0, 3)) }
    fun selectSide(side: PlayerSide) = updateConfig { it.copy(side = side) }
    fun selectMap(mapId: GameMapId) = updateConfig { it.copy(mapId = mapId) }
    fun selectGameMode(mode: GameMode) = updateConfig { it.copy(gameMode = mode) }
    fun selectTeamSize(size: Int) = updateConfig { it.copy(teamSize = if (size == 5) 5 else 3) }
    fun selectDifficulty(difficulty: BotDifficulty) = updateConfig { it.copy(difficulty = difficulty) }
    fun setGraphicsQuality(quality: GraphicsQuality) = updateConfig { it.copy(graphicsQuality = quality) }
    fun setShadowsEnabled(enabled: Boolean) = updateConfig { it.copy(shadowsEnabled = enabled) }
    fun setFov(fov: Int) = updateConfig { it.copy(fov = fov.coerceIn(65, 95)) }
    fun setShowFps(show: Boolean) = updateConfig { it.copy(showFps = show) }
    fun setMasterVolume(vol: Float) = updateConfig { it.copy(masterVolume = vol.coerceIn(0f, 1f)) }
    fun setSfxVolume(vol: Float) = updateConfig { it.copy(sfxVolume = vol.coerceIn(0f, 1f)) }
    fun setLobbyMusicVolume(vol: Float) = updateConfig { it.copy(lobbyMusicVolume = vol.coerceIn(0f, 1f)) }
    fun setMuted(muted: Boolean) = updateConfig { it.copy(muted = muted) }
    fun updateMouseSensitivity(value: Float) = updateConfig { it.copy(mouseSensitivity = value.coerceIn(0.2f, 3.0f)) }
    fun updateTouchSensitivity(value: Float) = updateConfig { it.copy(touchSensitivity = value.coerceIn(0.2f, 3.0f)) }
    fun setInvertY(invert: Boolean) = updateConfig { it.copy(invertY = invert) }
    fun setTouchMode(mode: TouchControlMode) = updateConfig { it.copy(touchMode = mode) }
    fun setButtonScale(scale: Float) = updateConfig { it.copy(buttonScale = scale.coerceIn(0.75f, 1.35f)) }
    fun setButtonOpacity(opacity: Float) = updateConfig { it.copy(buttonOpacity = opacity.coerceIn(0.35f, 1.0f)) }
    fun setButtonLayout(preset: ButtonLayoutPreset) = updateConfig { it.copy(buttonLayout = preset) }

    fun purchaseWeaponSkin(skinId: String): Boolean {
        val skin = ProgressionCatalog.ALL_WEAPON_SKINS.firstOrNull { it.id == skinId } ?: return false
        if (skin.requiredRankIndex != null) return false
        val prog = _uiState.value.progression
        if (skinId in prog.unlockedWeaponSkins || prog.coins < skin.priceCoins) return false

        updateProgression {
            it.copy(
                coins = it.coins - skin.priceCoins,
                unlockedWeaponSkins = it.unlockedWeaponSkins + skinId,
                equippedWeaponSkinId = skinId,
            )
        }
        return true
    }

    fun equipWeaponSkin(skinId: String) {
        val prog = _uiState.value.progression
        if (skinId !in prog.unlockedWeaponSkins) return
        updateProgression { it.copy(equippedWeaponSkinId = skinId) }
    }

    fun purchaseCharSkin(skinId: String): Boolean {
        val skin = ProgressionCatalog.CHARACTER_SKINS.firstOrNull { it.id == skinId } ?: return false
        val prog = _uiState.value.progression
        if (skinId in prog.unlockedCharSkins || prog.coins < skin.priceCoins) return false

        updateProgression {
            it.copy(
                coins = it.coins - skin.priceCoins,
                unlockedCharSkins = it.unlockedCharSkins + skinId,
                equippedCharSkinId = skinId,
            )
        }
        return true
    }

    fun equipCharSkin(skinId: String) {
        val prog = _uiState.value.progression
        if (skinId !in prog.unlockedCharSkins) return
        updateProgression { it.copy(equippedCharSkinId = skinId) }
    }

    fun reportMatchRewards(xpEarned: Int, coinsEarned: Int, kills: Int, deaths: Int, won: Boolean) {
        val safeXp = xpEarned.coerceIn(0, 5000)
        val safeCoins = coinsEarned.coerceIn(0, 3000)
        val prevRank = _uiState.value.progression.rank
        updateProgression { p ->
            val newXp = p.xp + safeXp
            val newRank = ProgressionCatalog.rankFromXp(newXp)
            val newlyUnlockedRankSkins = ProgressionCatalog.RANKS
                .filter { it.index <= newRank.index }
                .map { it.exclusiveSkinId }
                .toSet()

            p.copy(
                xp = newXp,
                coins = p.coins + safeCoins,
                totalKills = p.totalKills + kills.coerceAtLeast(0),
                totalDeaths = p.totalDeaths + deaths.coerceAtLeast(0),
                matchesPlayed = p.matchesPlayed + 1,
                matchesWon = p.matchesWon + if (won) 1 else 0,
                unlockedWeaponSkins = p.unlockedWeaponSkins + newlyUnlockedRankSkins,
            )
        }
        val currentRank = _uiState.value.progression.rank
        val promoMsg = if (currentRank.index > prevRank.index) {
            " • Nova Patente: ${currentRank.titlePt}!"
        } else ""
        _uiState.update {
            it.copy(lastRewardSummary = "+$safeCoins Moedas • +$safeXp XP$promoMsg")
        }
    }

    fun dismissRewardSummary() {
        _uiState.update { it.copy(lastRewardSummary = null) }
    }

    fun setEngineReady(ready: Boolean) {
        _uiState.update { it.copy(isEngineReady = ready) }
    }

    fun startMatch() {
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    screen = AppScreen.InGame,
                    isPaused = false,
                    isEngineReady = false,
                    isLoadingMatch = true,
                    isReturningToLobby = false,
                    matchRunId = it.matchRunId + 1,
                )
            }
            // Show loading screen smoothly while map & Three.js initialize
            delay(1150L)
            _uiState.update { it.copy(isLoadingMatch = false) }
        }
    }

    fun restartMatch() {
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isPaused = false,
                    isLoadingMatch = true,
                    matchRunId = it.matchRunId + 1,
                )
            }
            delay(850L)
            _uiState.update { it.copy(isLoadingMatch = false) }
        }
    }

    fun pauseGame() {
        _uiState.update { state ->
            if (state.screen == AppScreen.InGame && !state.isLoadingMatch && !state.isReturningToLobby) {
                state.copy(isPaused = true)
            } else {
                state
            }
        }
    }

    fun resumeGame() {
        _uiState.update { it.copy(isPaused = false) }
    }

    fun returnToLobby() {
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isPaused = false,
                    isReturningToLobby = true,
                )
            }
            delay(950L)
            _uiState.update {
                it.copy(
                    screen = AppScreen.Lobby,
                    isPaused = false,
                    isLoadingMatch = false,
                    isReturningToLobby = false,
                    isEngineReady = false,
                )
            }
        }
    }
}
