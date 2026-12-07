package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.MonetizationOn
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.BotDifficulty
import com.example.model.ButtonLayoutPreset
import com.example.model.GameMapId
import com.example.model.GameMode
import com.example.model.GraphicsQuality
import com.example.model.MatchConfig
import com.example.model.PlayerProgression
import com.example.model.PlayerSide
import com.example.model.TouchControlMode
import com.example.ui.theme.DefenderCobalt
import com.example.ui.theme.GunmetalSurface
import com.example.ui.theme.MutedSteel
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SandstoneText
import com.example.ui.theme.SteelBorder
import com.example.ui.theme.SurfaceElevated
import com.example.ui.theme.TacticalAmber
import com.example.ui.theme.TacticalGreen

@Composable
fun LobbyScreen(
    config: MatchConfig,
    progression: PlayerProgression,
    lastRewardSummary: String?,
    onDismissRewardSummary: () -> Unit,
    getNameChangeRemainingMs: () -> Long,
    onTryPlayerNameChange: (String) -> Boolean,
    onAvatarSelect: (Int) -> Unit,
    onSelectSide: (PlayerSide) -> Unit,
    onSelectMap: (GameMapId) -> Unit,
    onSelectGameMode: (GameMode) -> Unit,
    onSelectTeamSize: (Int) -> Unit,
    onSelectDifficulty: (BotDifficulty) -> Unit,
    onGraphicsQualityChange: (GraphicsQuality) -> Unit,
    onShadowsChange: (Boolean) -> Unit,
    onFovChange: (Int) -> Unit,
    onShowFpsChange: (Boolean) -> Unit,
    onMasterVolumeChange: (Float) -> Unit,
    onSfxVolumeChange: (Float) -> Unit,
    onLobbyMusicVolumeChange: (Float) -> Unit,
    onToggleMute: () -> Unit,
    onMouseSensChange: (Float) -> Unit,
    onTouchSensChange: (Float) -> Unit,
    onInvertYChange: (Boolean) -> Unit,
    onTouchModeChange: (TouchControlMode) -> Unit,
    onButtonScaleChange: (Float) -> Unit,
    onButtonOpacityChange: (Float) -> Unit,
    onButtonLayoutChange: (ButtonLayoutPreset) -> Unit,
    onBuyWeaponSkin: (String) -> Boolean,
    onEquipWeaponSkin: (String) -> Unit,
    onBuyCharSkin: (String) -> Boolean,
    onEquipCharSkin: (String) -> Unit,
    onStartMatch: () -> Unit,
) {
    var showSettings by remember { mutableStateOf(false) }
    var showShop by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_dustops_hero_1796322345927),
            contentDescription = "Cenário tático de Raven 3D",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.horizontalGradient(
                        colors = listOf(
                            ObsidianBg.copy(alpha = 0.90f),
                            ObsidianBg.copy(alpha = 0.65f),
                            ObsidianBg.copy(alpha = 0.88f),
                        )
                    )
                )
        )

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 18.dp, vertical = 10.dp)
        ) {
            val isWide = maxWidth >= 600.dp

            Column(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                // Header: Avatar (not clickable for settings), Name, Level & Rank, Shop Cart, Audio, Gear Settings
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        OperatorAvatarBadge(avatarId = config.avatarId, borderColor = progression.rank.badgeColor)

                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    text = config.playerName.uppercase(),
                                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                    color = SandstoneText,
                                )
                                Surface(
                                    color = progression.rank.badgeColor.copy(alpha = 0.22f),
                                    shape = RoundedCornerShape(4.dp),
                                    border = BorderStroke(1.dp, progression.rank.badgeColor.copy(alpha = 0.7f)),
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 1.dp),
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.EmojiEvents,
                                            contentDescription = null,
                                            tint = progression.rank.badgeColor,
                                            modifier = Modifier.size(12.dp),
                                        )
                                        Spacer(modifier = Modifier.width(3.dp))
                                        Text(
                                            text = progression.rank.titlePt.uppercase(),
                                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                                            color = progression.rank.badgeColor,
                                        )
                                    }
                                }
                            }

                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = "NV ${progression.level}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TacticalAmber,
                                )
                                Box(
                                    modifier = Modifier
                                        .width(90.dp)
                                        .height(6.dp)
                                        .clip(RoundedCornerShape(99.dp))
                                        .background(SurfaceElevated),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth(progression.levelProgress)
                                            .clip(RoundedCornerShape(99.dp))
                                            .background(TacticalAmber),
                                    )
                                }
                                Text(
                                    text = "${progression.xpIntoLevel}/${progression.xpSpanForLevel} XP",
                                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                                    color = MutedSteel,
                                )
                            }
                        }
                    }

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        // Coins Pill
                        Surface(
                            color = GunmetalSurface.copy(alpha = 0.90f),
                            shape = RoundedCornerShape(99.dp),
                            border = BorderStroke(1.dp, TacticalAmber.copy(alpha = 0.55f)),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Default.MonetizationOn,
                                    contentDescription = "Moedas",
                                    tint = TacticalAmber,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = "${progression.coins}",
                                    style = MaterialTheme.typography.labelLarge.copy(fontSize = 13.sp),
                                    color = TacticalAmber,
                                )
                            }
                        }

                        // Shopping Cart Button -> Opens Skin & Character Shop
                        Surface(
                            color = TacticalAmber.copy(alpha = 0.18f),
                            shape = MaterialTheme.shapes.medium,
                            border = BorderStroke(1.dp, TacticalAmber),
                        ) {
                            IconButton(
                                onClick = { showShop = true },
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("lobby_shop_button"),
                            ) {
                                Icon(
                                    imageVector = Icons.Default.ShoppingCart,
                                    contentDescription = "Loja de Skins",
                                    tint = TacticalAmber,
                                )
                            }
                        }

                        // Mute Toggle
                        Surface(
                            color = GunmetalSurface.copy(alpha = 0.88f),
                            shape = MaterialTheme.shapes.medium,
                            border = BorderStroke(1.dp, SteelBorder),
                        ) {
                            IconButton(
                                onClick = onToggleMute,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("lobby_mute_button"),
                            ) {
                                Icon(
                                    imageVector = if (config.muted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                                    contentDescription = "Áudio",
                                    tint = if (config.muted) MutedSteel else TacticalAmber,
                                )
                            }
                        }

                        // Settings Gear ONLY
                        Surface(
                            color = GunmetalSurface.copy(alpha = 0.88f),
                            shape = MaterialTheme.shapes.medium,
                            border = BorderStroke(1.dp, SteelBorder),
                        ) {
                            IconButton(
                                onClick = { showSettings = true },
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("lobby_settings_button"),
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Settings,
                                    contentDescription = "Configurações",
                                    tint = SandstoneText,
                                )
                            }
                        }
                    }
                }

                if (lastRewardSummary != null) {
                    Surface(
                        color = TacticalGreen.copy(alpha = 0.18f),
                        shape = MaterialTheme.shapes.small,
                        border = BorderStroke(1.dp, TacticalGreen),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "RECOMPENSA DA PARTIDA: $lastRewardSummary",
                                style = MaterialTheme.typography.labelMedium,
                                color = TacticalGreen,
                            )
                            IconButton(
                                onClick = onDismissRewardSummary,
                                modifier = Modifier.size(24.dp),
                            ) {
                                Icon(Icons.Default.Close, contentDescription = "Fechar", tint = TacticalGreen, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(6.dp))

                if (isWide) {
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(
                            modifier = Modifier
                                .weight(1.35f)
                                .verticalScroll(rememberScrollState()),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            SideSelectorRow(
                                selectedSide = config.side,
                                onSelectSide = onSelectSide,
                            )
                            MapSelectorRow(
                                selectedMap = config.mapId,
                                onSelectMap = onSelectMap,
                            )
                            MatchOptionsRow(
                                gameMode = config.gameMode,
                                teamSize = config.teamSize,
                                difficulty = config.difficulty,
                                onSelectGameMode = onSelectGameMode,
                                onSelectTeamSize = onSelectTeamSize,
                                onSelectDifficulty = onSelectDifficulty,
                            )
                        }

                        Column(
                            modifier = Modifier
                                .weight(0.75f)
                                .fillMaxHeight(),
                            verticalArrangement = Arrangement.Center,
                        ) {
                            LaunchCard(config = config, onStartMatch = onStartMatch)
                        }
                    }
                } else {
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        SideSelectorRow(selectedSide = config.side, onSelectSide = onSelectSide)
                        MapSelectorRow(selectedMap = config.mapId, onSelectMap = onSelectMap)
                        MatchOptionsRow(
                            gameMode = config.gameMode,
                            teamSize = config.teamSize,
                            difficulty = config.difficulty,
                            onSelectGameMode = onSelectGameMode,
                            onSelectTeamSize = onSelectTeamSize,
                            onSelectDifficulty = onSelectDifficulty,
                        )
                        LaunchCard(config = config, onStartMatch = onStartMatch)
                    }
                }
            }
        }

        if (showShop) {
            LobbyShopDialog(
                progression = progression,
                onBuyWeaponSkin = onBuyWeaponSkin,
                onEquipWeaponSkin = onEquipWeaponSkin,
                onBuyCharSkin = onBuyCharSkin,
                onEquipCharSkin = onEquipCharSkin,
                onDismiss = { showShop = false },
            )
        }

        if (showSettings) {
            SettingsOverlayDialog(
                config = config,
                progression = progression,
                isInMatch = false,
                getNameChangeRemainingMs = getNameChangeRemainingMs,
                onTryPlayerNameChange = onTryPlayerNameChange,
                onAvatarSelect = onAvatarSelect,
                onGraphicsQualityChange = onGraphicsQualityChange,
                onShadowsChange = onShadowsChange,
                onFovChange = onFovChange,
                onShowFpsChange = onShowFpsChange,
                onMasterVolumeChange = onMasterVolumeChange,
                onSfxVolumeChange = onSfxVolumeChange,
                onLobbyMusicVolumeChange = onLobbyMusicVolumeChange,
                onToggleMute = onToggleMute,
                onMouseSensChange = onMouseSensChange,
                onTouchSensChange = onTouchSensChange,
                onInvertYChange = onInvertYChange,
                onTouchModeChange = onTouchModeChange,
                onButtonScaleChange = onButtonScaleChange,
                onButtonOpacityChange = onButtonOpacityChange,
                onButtonLayoutChange = onButtonLayoutChange,
                onDismiss = { showSettings = false },
                onRestartMatch = {},
                onReturnToLobby = {},
            )
        }
    }
}

@Composable
fun OperatorAvatarBadge(avatarId: Int, borderColor: Color = TacticalAmber, sizeDp: Int = 44) {
    when (avatarId) {
        0 -> Image(
            painter = painterResource(id = R.drawable.img_soldier_face),
            contentDescription = "Avatar Soldado",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(sizeDp.dp)
                .clip(CircleShape)
                .border(2.dp, borderColor, CircleShape),
        )
        1 -> Image(
            painter = painterResource(id = R.drawable.img_operator_ct),
            contentDescription = "Avatar Operador CT",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .size(sizeDp.dp)
                .clip(CircleShape)
                .border(2.dp, borderColor, CircleShape),
        )
        else -> Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .size(sizeDp.dp)
                .clip(CircleShape)
                .background(if (avatarId == 2) TacticalAmber else DefenderCobalt)
                .border(2.dp, borderColor, CircleShape),
        ) {
            Text(
                text = if (avatarId == 2) "T" else "AWP",
                style = MaterialTheme.typography.labelLarge,
                color = ObsidianBg,
            )
        }
    }
}

@Composable
private fun SideSelectorRow(
    selectedSide: PlayerSide,
    onSelectSide: (PlayerSide) -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        SideCard(
            side = PlayerSide.T,
            selected = selectedSide == PlayerSide.T,
            accentColor = TacticalAmber,
            icon = Icons.Default.LocalFireDepartment,
            onClick = { onSelectSide(PlayerSide.T) },
            modifier = Modifier.weight(1f).testTag("side_t_card"),
        )
        SideCard(
            side = PlayerSide.CT,
            selected = selectedSide == PlayerSide.CT,
            accentColor = DefenderCobalt,
            icon = Icons.Default.Shield,
            onClick = { onSelectSide(PlayerSide.CT) },
            modifier = Modifier.weight(1f).testTag("side_ct_card"),
        )
    }
}

@Composable
private fun SideCard(
    side: PlayerSide,
    selected: Boolean,
    accentColor: Color,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        color = if (selected) accentColor.copy(alpha = 0.18f) else GunmetalSurface.copy(alpha = 0.88f),
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) accentColor else SteelBorder),
        modifier = modifier
            .minimumInteractiveComponentSize()
            .clip(MaterialTheme.shapes.medium)
            .clickable(onClick = onClick),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
        ) {
            Icon(icon, contentDescription = null, tint = accentColor, modifier = Modifier.size(20.dp))
            Column {
                Text(
                    text = side.labelPt,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                    color = SandstoneText,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = side.subtitlePt,
                    style = MaterialTheme.typography.bodySmall,
                    color = MutedSteel,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
private fun MapSelectorRow(
    selectedMap: GameMapId,
    onSelectMap: (GameMapId) -> Unit,
) {
    Surface(
        color = GunmetalSurface.copy(alpha = 0.90f),
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(1.dp, SteelBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(Icons.Default.Map, contentDescription = null, tint = TacticalAmber, modifier = Modifier.size(16.dp))
                Text("MAPA DE COMBATE", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp), color = SandstoneText)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                GameMapId.entries.forEach { map ->
                    val selected = selectedMap == map
                    Surface(
                        color = if (selected) TacticalAmber.copy(alpha = 0.20f) else SurfaceElevated,
                        shape = MaterialTheme.shapes.small,
                        border = BorderStroke(if (selected) 1.5.dp else 1.dp, if (selected) TacticalAmber else SteelBorder),
                        modifier = Modifier
                            .weight(1f)
                            .minimumInteractiveComponentSize()
                            .clip(MaterialTheme.shapes.small)
                            .clickable { onSelectMap(map) }
                            .testTag("map_card_${map.wireValue}"),
                    ) {
                        Column(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
                            verticalArrangement = Arrangement.spacedBy(1.dp),
                        ) {
                            Text(
                                text = map.codeName.uppercase(),
                                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                                color = if (selected) TacticalAmber else SandstoneText,
                                maxLines = 1,
                            )
                            Text(
                                text = map.labelPt,
                                style = MaterialTheme.typography.bodySmall.copy(fontSize = 10.sp),
                                color = MutedSteel,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MatchOptionsRow(
    gameMode: GameMode,
    teamSize: Int,
    difficulty: BotDifficulty,
    onSelectGameMode: (GameMode) -> Unit,
    onSelectTeamSize: (Int) -> Unit,
    onSelectDifficulty: (BotDifficulty) -> Unit,
) {
    Surface(
        color = GunmetalSurface.copy(alpha = 0.90f),
        shape = MaterialTheme.shapes.medium,
        border = BorderStroke(1.dp, SteelBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(10.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(Icons.Default.SportsEsports, contentDescription = null, tint = TacticalAmber, modifier = Modifier.size(16.dp))
                    Text("MODO", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp), color = SandstoneText)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    GameMode.entries.forEach { mode ->
                        TacticalChip(
                            label = mode.labelPt,
                            selected = gameMode == mode,
                            onClick = { onSelectGameMode(mode) },
                            modifier = Modifier.testTag("mode_${mode.wireValue}"),
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Icon(Icons.Default.Groups, contentDescription = null, tint = DefenderCobalt, modifier = Modifier.size(16.dp))
                    Text("EQUIPE & IA", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp), color = SandstoneText)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(3, 5).forEach { size ->
                        TacticalChip(
                            label = "${size}v${size}",
                            selected = teamSize == size,
                            onClick = { onSelectTeamSize(size) },
                            modifier = Modifier.testTag("team_size_${size}"),
                        )
                    }
                    BotDifficulty.entries.forEach { level ->
                        TacticalChip(
                            label = level.labelPt,
                            selected = difficulty == level,
                            onClick = { onSelectDifficulty(level) },
                            modifier = Modifier.testTag("difficulty_${level.wireValue}"),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TacticalChip(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        color = if (selected) TacticalAmber else SurfaceElevated,
        shape = MaterialTheme.shapes.small,
        border = BorderStroke(1.dp, if (selected) TacticalAmber else SteelBorder),
        modifier = modifier
            .minimumInteractiveComponentSize()
            .clip(MaterialTheme.shapes.small)
            .clickable(onClick = onClick),
    ) {
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp),
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = if (selected) ObsidianBg else SandstoneText,
            )
        }
    }
}

@Composable
private fun LaunchCard(
    config: MatchConfig,
    onStartMatch: () -> Unit,
) {
    Surface(
        color = GunmetalSurface.copy(alpha = 0.92f),
        shape = MaterialTheme.shapes.large,
        border = BorderStroke(1.dp, SteelBorder),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "${config.mapId.codeName.uppercase()} • ${config.gameMode.labelPt.uppercase()}",
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                color = TacticalAmber,
            )
            Text(
                text = "${config.side.labelPt} • ${config.teamSize}v${config.teamSize} • IA ${config.difficulty.labelPt}",
                style = MaterialTheme.typography.labelMedium,
                color = SandstoneText.copy(alpha = 0.85f),
            )
            Button(
                onClick = onStartMatch,
                colors = ButtonDefaults.buttonColors(
                    containerColor = TacticalAmber,
                    contentColor = ObsidianBg,
                ),
                shape = MaterialTheme.shapes.medium,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .testTag("play_button"),
            ) {
                Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(22.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "JOGAR",
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold, letterSpacing = 1.4.sp),
                )
            }
        }
    }
}
