package com.example.model

enum class PlayerSide(val wireValue: String, val labelPt: String, val subtitlePt: String) {
    T("T", "ATACANTES (T)", "Plante a C4 nos Sites A ou B"),
    CT("CT", "DEFENSORES (CT)", "Proteja os Sites e desarme a C4"),
}

enum class GameMapId(
    val wireValue: String,
    val codeName: String,
    val labelPt: String,
    val descPt: String,
) {
    DUST2("dust2", "de_dust2", "Deserto Clássico", "Areia, casas, carros e túneis"),
    INFERNO_VILLA("inferno", "de_inferno", "Vila de Pedra", "Casas com janelas, pátios e arcos"),
    DESERT_COMPOUND("compound", "de_compound", "Base Militar", "Torres de vigia, sacos de areia e galpões"),
}

enum class GameMode(
    val wireValue: String,
    val labelPt: String,
    val descPt: String,
) {
    DEFUSE("defuse", "Desarme (C4)", "Rodadas táticas com bomba C4"),
    DEATHMATCH("deathmatch", "Mata-Mata", "Renascimento em 4s • 30 abates"),
    TRAINING("training", "Treinamento", "Alvos móveis e bots livres"),
}

enum class BotDifficulty(val wireValue: String, val labelPt: String) {
    EASY("easy", "Fácil"),
    NORMAL("normal", "Normal"),
    HARD("hard", "Difícil"),
}

enum class TouchControlMode(val wireValue: String, val labelPt: String) {
    AUTO("auto", "Automático"),
    ALWAYS("always", "Sempre Visível"),
    HIDDEN("hidden", "Oculto (PC)"),
}

enum class GraphicsQuality(val wireValue: String, val labelPt: String) {
    LOW("low", "Baixo"),
    MEDIUM("medium", "Médio"),
    HIGH("high", "Alto"),
}

enum class ButtonLayoutPreset(val wireValue: String, val labelPt: String) {
    STANDARD("standard", "Padrão"),
    CLAW("claw", "Garra"),
    COMPACT("compact", "Compacto"),
}

data class MatchConfig(
    val playerName: String = "Operador",
    val avatarId: Int = 0,
    val side: PlayerSide = PlayerSide.T,
    val mapId: GameMapId = GameMapId.DUST2,
    val gameMode: GameMode = GameMode.DEFUSE,
    val teamSize: Int = 3,
    val difficulty: BotDifficulty = BotDifficulty.NORMAL,
    val graphicsQuality: GraphicsQuality = GraphicsQuality.HIGH,
    val shadowsEnabled: Boolean = true,
    val fov: Int = 75,
    val showFps: Boolean = false,
    val masterVolume: Float = 0.85f,
    val sfxVolume: Float = 1.0f,
    val lobbyMusicVolume: Float = 0.55f,
    val muted: Boolean = false,
    val mouseSensitivity: Float = 1.0f,
    val touchSensitivity: Float = 1.0f,
    val invertY: Boolean = false,
    val touchMode: TouchControlMode = TouchControlMode.AUTO,
    val buttonScale: Float = 1.0f,
    val buttonOpacity: Float = 0.78f,
    val buttonLayout: ButtonLayoutPreset = ButtonLayoutPreset.STANDARD,
) {
    fun toJsonString(progression: PlayerProgression = PlayerProgression()): String {
        val safeName = playerName
            .replace("\\", "")
            .replace("\"", "")
            .trim()
            .ifEmpty { "Operador" }
            .take(16)
        val wSkin = ProgressionCatalog.findWeaponSkin(progression.equippedWeaponSkinId)
        val cSkin = ProgressionCatalog.findCharSkin(progression.equippedCharSkinId)
        return buildString {
            append("{")
            append("\"playerName\":\"$safeName\",")
            append("\"avatarId\":$avatarId,")
            append("\"side\":\"${side.wireValue}\",")
            append("\"mapId\":\"${mapId.wireValue}\",")
            append("\"gameMode\":\"${gameMode.wireValue}\",")
            append("\"teamSize\":$teamSize,")
            append("\"difficulty\":\"${difficulty.wireValue}\",")
            append("\"graphicsQuality\":\"${graphicsQuality.wireValue}\",")
            append("\"shadowsEnabled\":$shadowsEnabled,")
            append("\"fov\":$fov,")
            append("\"showFps\":$showFps,")
            append("\"masterVolume\":$masterVolume,")
            append("\"sfxVolume\":$sfxVolume,")
            append("\"muted\":$muted,")
            append("\"mouseSensitivity\":$mouseSensitivity,")
            append("\"touchSensitivity\":$touchSensitivity,")
            append("\"invertY\":$invertY,")
            append("\"touchMode\":\"${touchMode.wireValue}\",")
            append("\"buttonScale\":$buttonScale,")
            append("\"buttonOpacity\":$buttonOpacity,")
            append("\"buttonLayout\":\"${buttonLayout.wireValue}\",")
            append("\"weaponSkin\":{")
            append("\"id\":\"${wSkin.id}\",")
            append("\"name\":\"${wSkin.name}\",")
            append("\"target\":\"${wSkin.weaponTarget}\",")
            append("\"primary\":${wSkin.primaryHex},")
            append("\"secondary\":${wSkin.secondaryHex},")
            append("\"accent\":${wSkin.accentHex},")
            append("\"pattern\":\"${wSkin.pattern.wireValue}\"")
            append("},")
            append("\"charSkin\":{")
            append("\"id\":\"${cSkin.id}\",")
            append("\"vest\":${cSkin.vestHex},")
            append("\"sleeve\":${cSkin.sleeveHex},")
            append("\"accent\":${cSkin.accentHex}")
            append("}")
            append("}")
        }
    }
}

sealed interface AppScreen {
    data object Lobby : AppScreen
    data object InGame : AppScreen
}

data class TacticalUiState(
    val screen: AppScreen = AppScreen.Lobby,
    val config: MatchConfig = MatchConfig(),
    val progression: PlayerProgression = PlayerProgression(),
    val isPaused: Boolean = false,
    val isEngineReady: Boolean = false,
    val isLoadingMatch: Boolean = false,
    val isReturningToLobby: Boolean = false,
    val matchRunId: Int = 0,
    val lastRewardSummary: String? = null,
)
