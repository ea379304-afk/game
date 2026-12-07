package com.example.model

import androidx.compose.ui.graphics.Color

data class RankTier(
    val index: Int,
    val titlePt: String,
    val shortTag: String,
    val minXp: Int,
    val badgeColor: Color,
    val exclusiveSkinId: String,
)

enum class SkinPattern(val wireValue: String) {
    SOLID("solid"),
    STRIPED("striped"),
    TECH("tech"),
    FADE("fade"),
    DRAGON("dragon"),
    MARBLE("marble"),
    GOLD("gold"),
}

data class WeaponSkinItem(
    val id: String,
    val name: String,
    val weaponLabel: String,
    val weaponTarget: String, // "all" or weaponId
    val priceCoins: Int,
    val primaryHex: Long,
    val secondaryHex: Long,
    val accentHex: Long,
    val pattern: SkinPattern,
    val requiredRankIndex: Int? = null,
    val descPt: String,
) {
    fun hexColor(value: Long): Color = Color(value or 0xFF000000L)
    fun cssHex(value: Long): String = String.format("#%06x", value and 0xFFFFFFL)
}

data class CharacterSkinItem(
    val id: String,
    val name: String,
    val priceCoins: Int,
    val vestHex: Long,
    val sleeveHex: Long,
    val accentHex: Long,
    val descPt: String,
) {
    fun hexColor(value: Long): Color = Color(value or 0xFF000000L)
}

data class PlayerProgression(
    val coins: Int = 600,
    val xp: Int = 0,
    val totalKills: Int = 0,
    val totalDeaths: Int = 0,
    val matchesPlayed: Int = 0,
    val matchesWon: Int = 0,
    val unlockedWeaponSkins: Set<String> = setOf("default_tactical", "rank_bronze_1"),
    val unlockedCharSkins: Set<String> = setOf("ct_gign"),
    val equippedWeaponSkinId: String = "default_tactical",
    val equippedCharSkinId: String = "ct_gign",
    val lastNameChangeMs: Long = 0L,
) {
    val level: Int get() = ProgressionCatalog.levelFromXp(xp)
    val levelProgress: Float get() = ProgressionCatalog.levelProgress(xp)
    val xpIntoLevel: Int get() = ProgressionCatalog.xpIntoLevel(xp)
    val xpSpanForLevel: Int get() = ProgressionCatalog.xpSpanForLevel(xp)
    val rank: RankTier get() = ProgressionCatalog.rankFromXp(xp)
    val nextRank: RankTier? get() = ProgressionCatalog.RANKS.getOrNull(rank.index + 1)
}

object ProgressionCatalog {
    const val NAME_CHANGE_COOLDOWN_MS: Long = 5L * 60L * 60L * 1000L // 5 horas

    private val BronzeColor = Color(0xFFCD7F32)
    private val SilverColor = Color(0xFFCBD5E1)
    private val GoldColor = Color(0xFFFACC15)
    private val PlatinumColor = Color(0xFF38BDF8)
    private val DiamondColor = Color(0xFF818CF8)
    private val MasterColor = Color(0xFFF43F5E)

    val RANKS: List<RankTier> = listOf(
        RankTier(0, "Bronze 1", "B1", 0, BronzeColor, "rank_bronze_1"),
        RankTier(1, "Bronze 2", "B2", 450, BronzeColor, "rank_bronze_2"),
        RankTier(2, "Bronze 3", "B3", 1050, BronzeColor, "rank_bronze_3"),
        RankTier(3, "Prata 1", "P1", 1800, SilverColor, "rank_prata_1"),
        RankTier(4, "Prata 2", "P2", 2800, SilverColor, "rank_prata_2"),
        RankTier(5, "Prata 3", "P3", 4000, SilverColor, "rank_prata_3"),
        RankTier(6, "Ouro 1", "O1", 5500, GoldColor, "rank_ouro_1"),
        RankTier(7, "Ouro 2", "O2", 7400, GoldColor, "rank_ouro_2"),
        RankTier(8, "Ouro 3", "O3", 9800, GoldColor, "rank_ouro_3"),
        RankTier(9, "Platina 1", "PL1", 12600, PlatinumColor, "rank_platina_1"),
        RankTier(10, "Platina 2", "PL2", 15800, PlatinumColor, "rank_platina_2"),
        RankTier(11, "Platina 3", "PL3", 19500, PlatinumColor, "rank_platina_3"),
        RankTier(12, "Diamante 1", "D1", 24000, DiamondColor, "rank_diamante_1"),
        RankTier(13, "Diamante 2", "D2", 29000, DiamondColor, "rank_diamante_2"),
        RankTier(14, "Diamante 3", "D3", 35000, DiamondColor, "rank_diamante_3"),
        RankTier(15, "Mestre 1", "M1", 42000, MasterColor, "rank_mestre_1"),
        RankTier(16, "Mestre 2", "M2", 52000, MasterColor, "rank_mestre_2"),
    )

    val SHOP_WEAPON_SKINS: List<WeaponSkinItem> = listOf(
        WeaponSkinItem(
            id = "default_tactical",
            name = "Fábrica Tática",
            weaponLabel = "Todas as Armas",
            weaponTarget = "all",
            priceCoins = 0,
            primaryHex = 0x262B33,
            secondaryHex = 0x3B4350,
            accentHex = 0x86441F,
            pattern = SkinPattern.SOLID,
            descPt = "Acabamento militar clássico estilo CS 1.6.",
        ),
        WeaponSkinItem(
            id = "redline",
            name = "Redline",
            weaponLabel = "AK-47",
            weaponTarget = "ak47",
            priceCoins = 450,
            primaryHex = 0x16181D,
            secondaryHex = 0x272B33,
            accentHex = 0xEF4444,
            pattern = SkinPattern.STRIPED,
            descPt = "Fibra de carbono escura com listras vermelhas agressivas.",
        ),
        WeaponSkinItem(
            id = "asiimov",
            name = "Asiimov",
            weaponLabel = "Todas as Armas",
            weaponTarget = "all",
            priceCoins = 780,
            primaryHex = 0xF1F5F9,
            secondaryHex = 0x0F172A,
            accentHex = 0xF97316,
            pattern = SkinPattern.TECH,
            descPt = "Design futurista branco, preto e laranja de alta visibilidade.",
        ),
        WeaponSkinItem(
            id = "dragon_lore",
            name = "Dragon Lore",
            weaponLabel = "AWP",
            weaponTarget = "awp",
            priceCoins = 1400,
            primaryHex = 0xC29B2B,
            secondaryHex = 0x5C4813,
            accentHex = 0xDC2626,
            pattern = SkinPattern.DRAGON,
            descPt = "Lendária pintura dourada medieval com chamas dracônicas.",
        ),
        WeaponSkinItem(
            id = "blaze",
            name = "Blaze",
            weaponLabel = "Desert Eagle",
            weaponTarget = "deagle",
            priceCoins = 620,
            primaryHex = 0x18181B,
            secondaryHex = 0xEA580C,
            accentHex = 0xFACC15,
            pattern = SkinPattern.FADE,
            descPt = "Cano flamejante em degradê laranja e amarelo.",
        ),
        WeaponSkinItem(
            id = "kill_confirmed",
            name = "Kill Confirmed",
            weaponLabel = "USP-S",
            weaponTarget = "usp",
            priceCoins = 540,
            primaryHex = 0x7F1D1D,
            secondaryHex = 0x1E293B,
            accentHex = 0xF8FAFC,
            pattern = SkinPattern.TECH,
            descPt = "Vermelho carmesim com marcações táticas brancas.",
        ),
        WeaponSkinItem(
            id = "printstream",
            name = "Printstream",
            weaponLabel = "Todas as Armas",
            weaponTarget = "all",
            priceCoins = 950,
            primaryHex = 0xF8FAFC,
            secondaryHex = 0x0F172A,
            accentHex = 0xC084FC,
            pattern = SkinPattern.MARBLE,
            descPt = "Branco perolado com detalhes iridescentes e pretos.",
        ),
        WeaponSkinItem(
            id = "hyper_beast",
            name = "Hyper Beast",
            weaponLabel = "M4A1-S",
            weaponTarget = "m4a4",
            priceCoins = 890,
            primaryHex = 0x1E1B4B,
            secondaryHex = 0xEC4899,
            accentHex = 0x06B6D4,
            pattern = SkinPattern.FADE,
            descPt = "Cores neon vibrantes em rosa, ciano e índigo.",
        ),
        WeaponSkinItem(
            id = "fade",
            name = "Fade",
            weaponLabel = "Glock-18",
            weaponTarget = "glock",
            priceCoins = 500,
            primaryHex = 0xA855F7,
            secondaryHex = 0xEC4899,
            accentHex = 0xF59E0B,
            pattern = SkinPattern.FADE,
            descPt = "Acabamento cromado com transição roxo, rosa e âmbar.",
        ),
        WeaponSkinItem(
            id = "neon_rider",
            name = "Neon Rider",
            weaponLabel = "MP5-SD",
            weaponTarget = "mp5",
            priceCoins = 480,
            primaryHex = 0x111827,
            secondaryHex = 0xDB2777,
            accentHex = 0x22D3EE,
            pattern = SkinPattern.STRIPED,
            descPt = "Estilo synthwave com faixas magenta e ciano.",
        ),
        WeaponSkinItem(
            id = "bloodsport",
            name = "Bloodsport",
            weaponLabel = "Nova Escopeta",
            weaponTarget = "shotgun",
            priceCoins = 430,
            primaryHex = 0xB91C1C,
            secondaryHex = 0xF8FAFC,
            accentHex = 0x18181B,
            pattern = SkinPattern.STRIPED,
            descPt = "Pintura esportiva vermelha com decalques brancos.",
        ),
    )

    val RANK_EXCLUSIVE_SKINS: List<WeaponSkinItem> = listOf(
        WeaponSkinItem("rank_bronze_1", "Patente Bronze I", "Todas", "all", 0, 0x6B4423, 0x3D2614, 0xCD7F32, SkinPattern.SOLID, 0, "Desbloqueada na patente Bronze 1."),
        WeaponSkinItem("rank_bronze_2", "Bronze Forjado II", "Todas", "all", 0, 0x7C4E29, 0x2B1D12, 0xE59A4B, SkinPattern.STRIPED, 1, "Exclusiva da patente Bronze 2."),
        WeaponSkinItem("rank_bronze_3", "Bronze Tático III", "Todas", "all", 0, 0x8F5B2D, 0x1F1812, 0xF5B971, SkinPattern.TECH, 2, "Exclusiva da patente Bronze 3."),
        WeaponSkinItem("rank_prata_1", "Prata Aço I", "Todas", "all", 0, 0x64748B, 0x334155, 0xE2E8F0, SkinPattern.SOLID, 3, "Exclusiva da patente Prata 1."),
        WeaponSkinItem("rank_prata_2", "Prata Urbano II", "Todas", "all", 0, 0x94A3B8, 0x1E293B, 0xF8FAFC, SkinPattern.STRIPED, 4, "Exclusiva da patente Prata 2."),
        WeaponSkinItem("rank_prata_3", "Prata Cromado III", "Todas", "all", 0, 0xCBD5E1, 0x475569, 0x38BDF8, SkinPattern.TECH, 5, "Exclusiva da patente Prata 3."),
        WeaponSkinItem("rank_ouro_1", "Ouro Clássico I", "Todas", "all", 0, 0xB45309, 0x451A03, 0xFACC15, SkinPattern.GOLD, 6, "Exclusiva da patente Ouro 1."),
        WeaponSkinItem("rank_ouro_2", "Ouro Real II", "Todas", "all", 0, 0xCA8A04, 0x1E1B18, 0xFDE047, SkinPattern.STRIPED, 7, "Exclusiva da patente Ouro 2."),
        WeaponSkinItem("rank_ouro_3", "Ouro Imperial III", "Todas", "all", 0, 0xEAB308, 0x292524, 0xFFFBEB, SkinPattern.GOLD, 8, "Exclusiva da patente Ouro 3."),
        WeaponSkinItem("rank_platina_1", "Platina Gelo I", "Todas", "all", 0, 0x0284C7, 0x0F172A, 0xBAE6FD, SkinPattern.TECH, 9, "Exclusiva da patente Platina 1."),
        WeaponSkinItem("rank_platina_2", "Platina Titânio II", "Todas", "all", 0, 0x0EA5E9, 0x1E293B, 0xE0F2FE, SkinPattern.MARBLE, 10, "Exclusiva da patente Platina 2."),
        WeaponSkinItem("rank_platina_3", "Platina Neon III", "Todas", "all", 0, 0x38BDF8, 0x090D16, 0xF472B6, SkinPattern.FADE, 11, "Exclusiva da patente Platina 3."),
        WeaponSkinItem("rank_diamante_1", "Diamante Safira I", "Todas", "all", 0, 0x4F46E5, 0x0F172A, 0xA5B4FC, SkinPattern.MARBLE, 12, "Exclusiva da patente Diamante 1."),
        WeaponSkinItem("rank_diamante_2", "Diamante Cristal II", "Todas", "all", 0, 0x6366F1, 0x1E1B4B, 0x67E8F9, SkinPattern.FADE, 13, "Exclusiva da patente Diamante 2."),
        WeaponSkinItem("rank_diamante_3", "Diamante Cósmico III", "Todas", "all", 0, 0x7C3AED, 0x0B0818, 0x38BDF8, SkinPattern.DRAGON, 14, "Exclusiva da patente Diamante 3."),
        WeaponSkinItem("rank_mestre_1", "Mestre Carmesim I", "Todas", "all", 0, 0xBE123C, 0x09090B, 0xFDA4AF, SkinPattern.DRAGON, 15, "Exclusiva da patente Mestre 1."),
        WeaponSkinItem("rank_mestre_2", "Mestre Supremo II", "Todas", "all", 0, 0xF43F5E, 0x18181B, 0xFDE047, SkinPattern.GOLD, 16, "Recompensa máxima da patente Mestre 2."),
    )

    val ALL_WEAPON_SKINS: List<WeaponSkinItem> = SHOP_WEAPON_SKINS + RANK_EXCLUSIVE_SKINS

    val CHARACTER_SKINS: List<CharacterSkinItem> = listOf(
        CharacterSkinItem("ct_gign", "Soldado GIGN", 0, 0x243B55, 0x1D2D44, 0x3B82F6, "Uniforme azul tático padrão."),
        CharacterSkinItem("desert_fox", "Raposa do Deserto", 420, 0x8A6D46, 0x6B4C2E, 0xE89B2D, "Camuflagem de areia para combate no deserto."),
        CharacterSkinItem("swat_night", "SWAT Noturno", 680, 0x1A1F29, 0x111827, 0x38BDF8, "Traje preto urbano com detalhes em ciano."),
        CharacterSkinItem("ghost_olive", "Ghost Tático", 860, 0x364935, 0x243323, 0x84CC16, "Fardamento verde oliva de forças especiais."),
        CharacterSkinItem("crimson_elite", "Elite Carmesim", 1250, 0x641B23, 0x261015, 0xF43F5E, "Armadura de elite vermelha e grafite."),
    )

    fun findWeaponSkin(id: String): WeaponSkinItem =
        ALL_WEAPON_SKINS.firstOrNull { it.id == id } ?: SHOP_WEAPON_SKINS.first()

    fun findCharSkin(id: String): CharacterSkinItem =
        CHARACTER_SKINS.firstOrNull { it.id == id } ?: CHARACTER_SKINS.first()

    fun rankFromXp(xp: Int): RankTier =
        RANKS.lastOrNull { xp >= it.minXp } ?: RANKS.first()

    /**
     * Non-trivial progressive XP curve:
     * Lvl 1 -> 2 costs 400 XP; Lvl 2 -> 3 costs 620 XP; scales steadily so leveling feels rewarding.
     */
    fun xpRequiredForLevel(level: Int): Int {
        if (level <= 1) return 0
        val n = level - 1
        return n * 320 + n * n * 85
    }

    fun levelFromXp(xp: Int): Int {
        var lvl = 1
        while (lvl < 99 && xp >= xpRequiredForLevel(lvl + 1)) {
            lvl++
        }
        return lvl
    }

    fun xpIntoLevel(xp: Int): Int {
        val lvl = levelFromXp(xp)
        return (xp - xpRequiredForLevel(lvl)).coerceAtLeast(0)
    }

    fun xpSpanForLevel(xp: Int): Int {
        val lvl = levelFromXp(xp)
        val cur = xpRequiredForLevel(lvl)
        val next = xpRequiredForLevel(lvl + 1)
        return (next - cur).coerceAtLeast(1)
    }

    fun levelProgress(xp: Int): Float =
        (xpIntoLevel(xp).toFloat() / xpSpanForLevel(xp).toFloat()).coerceIn(0f, 1f)

    fun formatCooldownRemaining(remainingMs: Long): String {
        val totalMin = ((remainingMs + 59_999L) / 60_000L).coerceAtLeast(1L)
        val hrs = totalMin / 60L
        val mins = totalMin % 60L
        return if (hrs > 0) "${hrs}h ${mins}m" else "${mins}m"
    }
}
