package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Gamepad
import androidx.compose.material.icons.filled.GraphicEq
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.ButtonLayoutPreset
import com.example.model.GraphicsQuality
import com.example.model.MatchConfig
import com.example.model.PlayerProgression
import com.example.model.ProgressionCatalog
import com.example.model.TouchControlMode
import com.example.ui.theme.DangerRed
import com.example.ui.theme.DefenderCobalt
import com.example.ui.theme.GunmetalSurface
import com.example.ui.theme.MutedSteel
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.SandstoneText
import com.example.ui.theme.SteelBorder
import com.example.ui.theme.SurfaceElevated
import com.example.ui.theme.TacticalAmber
import com.example.ui.theme.TacticalGreen
import java.util.Locale

private enum class SettingsTab(val label: String, val icon: ImageVector) {
    GRAPHICS("Gráficos", Icons.Default.Tune),
    AUDIO("Áudio", Icons.Default.GraphicEq),
    CONTROLS("Botões", Icons.Default.Gamepad),
    PROFILE("Perfil", Icons.Default.Person),
}

@Composable
fun SettingsOverlayDialog(
    config: MatchConfig,
    progression: PlayerProgression,
    isInMatch: Boolean,
    getNameChangeRemainingMs: () -> Long,
    onTryPlayerNameChange: (String) -> Boolean,
    onAvatarSelect: (Int) -> Unit,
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
    onDismiss: () -> Unit,
    onRestartMatch: () -> Unit,
    onReturnToLobby: () -> Unit,
) {
    var activeTab by remember { mutableIntStateOf(0) }
    val tabs = remember(isInMatch) {
        if (isInMatch) SettingsTab.entries.filter { it != SettingsTab.PROFILE } else SettingsTab.entries
    }
    val safeTabIdx = activeTab.coerceIn(0, tabs.lastIndex)
    var draftName by remember(config.playerName) { mutableStateOf(config.playerName) }
    var nameStatusMsg by remember { mutableStateOf<String?>(null) }

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg.copy(alpha = 0.80f))
            .clickable(onClick = onDismiss)
            .padding(16.dp),
    ) {
        Surface(
            color = GunmetalSurface,
            shape = MaterialTheme.shapes.large,
            border = BorderStroke(1.dp, SteelBorder),
            modifier = Modifier
                .widthIn(max = 600.dp)
                .fillMaxWidth()
                .clickable(enabled = false, onClick = {})
                .testTag("pause_settings_dialog"),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (isInMatch) "PAUSA E CONFIGURAÇÕES" else "CONFIGURAÇÕES",
                        style = MaterialTheme.typography.titleLarge,
                        color = SandstoneText,
                    )
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .testTag("close_settings_button"),
                    ) {
                        Icon(Icons.Default.Close, contentDescription = "Fechar", tint = SandstoneText)
                    }
                }

                // Category Tabs
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    tabs.forEachIndexed { idx, tab ->
                        val selected = safeTabIdx == idx
                        Surface(
                            color = if (selected) TacticalAmber else SurfaceElevated,
                            shape = MaterialTheme.shapes.small,
                            border = BorderStroke(1.dp, if (selected) TacticalAmber else SteelBorder),
                            modifier = Modifier
                                .weight(1f)
                                .minimumInteractiveComponentSize()
                                .clip(MaterialTheme.shapes.small)
                                .clickable { activeTab = idx }
                                .testTag("settings_tab_${tab.name.lowercase()}"),
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.Center,
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp),
                            ) {
                                Icon(
                                    imageVector = tab.icon,
                                    contentDescription = null,
                                    tint = if (selected) ObsidianBg else SandstoneText,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    text = " ${tab.label}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (selected) ObsidianBg else SandstoneText,
                                    maxLines = 1,
                                )
                            }
                        }
                    }
                }

                // Tab Body
                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .height(225.dp)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    when (tabs[safeTabIdx]) {
                        SettingsTab.GRAPHICS -> {
                            Text(
                                text = "Qualidade Gráfica",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                GraphicsQuality.entries.forEach { q ->
                                    OptionPill(
                                        label = q.labelPt,
                                        selected = config.graphicsQuality == q,
                                        onClick = { onGraphicsQualityChange(q) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                            SliderRow(
                                title = "Campo de Visão (FOV)",
                                valueText = "${config.fov}°",
                                value = config.fov.toFloat(),
                                range = 65f..95f,
                                accent = TacticalAmber,
                                onValueChange = { onFovChange(it.toInt()) },
                            )
                            SwitchRow(
                                label = "Sombras em Tempo Real",
                                checked = config.shadowsEnabled,
                                onCheckedChange = onShadowsChange,
                            )
                            SwitchRow(
                                label = "Exibir Contador de FPS",
                                checked = config.showFps,
                                onCheckedChange = onShowFpsChange,
                            )
                        }

                        SettingsTab.AUDIO -> {
                            SwitchRow(
                                label = "Silenciar Áudio (Mudo)",
                                checked = config.muted,
                                onCheckedChange = { onToggleMute() },
                            )
                            SliderRow(
                                title = "Volume Geral",
                                valueText = "${(config.masterVolume * 100).toInt()}%",
                                value = config.masterVolume,
                                range = 0f..1f,
                                accent = TacticalAmber,
                                onValueChange = onMasterVolumeChange,
                            )
                            SliderRow(
                                title = "Efeitos e Tiros",
                                valueText = "${(config.sfxVolume * 100).toInt()}%",
                                value = config.sfxVolume,
                                range = 0f..1f,
                                accent = DefenderCobalt,
                                onValueChange = onSfxVolumeChange,
                            )
                            SliderRow(
                                title = "Música do Lobby",
                                valueText = "${(config.lobbyMusicVolume * 100).toInt()}%",
                                value = config.lobbyMusicVolume,
                                range = 0f..1f,
                                accent = TacticalGreen,
                                onValueChange = onLobbyMusicVolumeChange,
                            )
                        }

                        SettingsTab.CONTROLS -> {
                            SliderRow(
                                title = "Sensibilidade Touch",
                                valueText = String.format(Locale.US, "%.2fx", config.touchSensitivity),
                                value = config.touchSensitivity,
                                range = 0.2f..3.0f,
                                accent = DefenderCobalt,
                                onValueChange = onTouchSensChange,
                            )
                            SliderRow(
                                title = "Sensibilidade Mouse",
                                valueText = String.format(Locale.US, "%.2fx", config.mouseSensitivity),
                                value = config.mouseSensitivity,
                                range = 0.2f..3.0f,
                                accent = TacticalAmber,
                                onValueChange = onMouseSensChange,
                            )
                            SliderRow(
                                title = "Tamanho Botões Redondos",
                                valueText = "${(config.buttonScale * 100).toInt()}%",
                                value = config.buttonScale,
                                range = 0.75f..1.35f,
                                accent = TacticalAmber,
                                onValueChange = onButtonScaleChange,
                            )
                            SliderRow(
                                title = "Opacidade dos Botões",
                                valueText = "${(config.buttonOpacity * 100).toInt()}%",
                                value = config.buttonOpacity,
                                range = 0.35f..1.0f,
                                accent = DefenderCobalt,
                                onValueChange = onButtonOpacityChange,
                            )
                            Text(
                                text = "Layout dos Botões Táteis",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                ButtonLayoutPreset.entries.forEach { preset ->
                                    OptionPill(
                                        label = preset.labelPt,
                                        selected = config.buttonLayout == preset,
                                        onClick = { onButtonLayoutChange(preset) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                            Text(
                                text = "Exibição na Tela",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                TouchControlMode.entries.forEach { mode ->
                                    OptionPill(
                                        label = mode.labelPt,
                                        selected = config.touchMode == mode,
                                        onClick = { onTouchModeChange(mode) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                            SwitchRow(
                                label = "Inverter Eixo Y",
                                checked = config.invertY,
                                onCheckedChange = onInvertYChange,
                            )
                        }

                        SettingsTab.PROFILE -> {
                            // Progression Overview
                            Surface(
                                color = SurfaceElevated,
                                shape = MaterialTheme.shapes.medium,
                                border = BorderStroke(1.dp, SteelBorder),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Row(
                                    modifier = Modifier.padding(10.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Column {
                                        Text(
                                            text = "Patente: ${progression.rank.titlePt}",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = progression.rank.badgeColor,
                                        )
                                        Text(
                                            text = "Nível ${progression.level} • ${progression.xp} XP",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MutedSteel,
                                        )
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = "${progression.totalKills}K / ${progression.totalDeaths}D",
                                            style = MaterialTheme.typography.labelLarge,
                                            color = SandstoneText,
                                        )
                                        Text(
                                            text = "${progression.matchesWon}/${progression.matchesPlayed} Vitórias",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = TacticalAmber,
                                        )
                                    }
                                }
                            }

                            val remainingMs = getNameChangeRemainingMs()
                            val lockedByCooldown = remainingMs > 0L

                            Text(
                                text = "Nome do Operador (alteração a cada 5 horas)",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                OutlinedTextField(
                                    value = draftName,
                                    onValueChange = { draftName = it.take(16) },
                                    singleLine = true,
                                    enabled = !lockedByCooldown,
                                    colors = OutlinedTextFieldDefaults.colors(
                                        focusedBorderColor = TacticalAmber,
                                        unfocusedBorderColor = SteelBorder,
                                        focusedTextColor = SandstoneText,
                                        unfocusedTextColor = SandstoneText,
                                    ),
                                    modifier = Modifier.weight(1f),
                                )
                                Button(
                                    onClick = {
                                        if (onTryPlayerNameChange(draftName)) {
                                            nameStatusMsg = "Nome atualizado!"
                                        } else {
                                            val rem = getNameChangeRemainingMs()
                                            nameStatusMsg = if (rem > 0L) {
                                                "Aguarde ${ProgressionCatalog.formatCooldownRemaining(rem)}"
                                            } else {
                                                "Digite um nome válido"
                                            }
                                        }
                                    },
                                    enabled = !lockedByCooldown && draftName.trim().isNotEmpty() && draftName.trim() != config.playerName,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = TacticalAmber,
                                        contentColor = ObsidianBg,
                                    ),
                                    modifier = Modifier.height(50.dp),
                                ) {
                                    if (lockedByCooldown) {
                                        Icon(Icons.Default.Lock, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(modifier = Modifier.width(4.dp))
                                    }
                                    Text("SALVAR", style = MaterialTheme.typography.labelSmall)
                                }
                            }

                            if (lockedByCooldown) {
                                Text(
                                    text = "Troca bloqueada por ${ProgressionCatalog.formatCooldownRemaining(remainingMs)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TacticalAmber,
                                )
                            } else if (nameStatusMsg != null) {
                                Text(
                                    text = nameStatusMsg!!,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TacticalGreen,
                                )
                            }

                            Text(
                                text = "Avatar do Operador",
                                style = MaterialTheme.typography.titleMedium,
                                color = SandstoneText,
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                val avatars = listOf(
                                    0 to "Soldado",
                                    1 to "Operador CT",
                                    2 to "Desert T",
                                    3 to "Sniper",
                                )
                                avatars.forEach { (id, title) ->
                                    val selected = config.avatarId == id
                                    Surface(
                                        color = if (selected) TacticalAmber.copy(alpha = 0.2f) else SurfaceElevated,
                                        shape = MaterialTheme.shapes.medium,
                                        border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) TacticalAmber else SteelBorder),
                                        modifier = Modifier
                                            .weight(1f)
                                            .clickable { onAvatarSelect(id) },
                                    ) {
                                        Column(
                                            horizontalAlignment = Alignment.CenterHorizontally,
                                            modifier = Modifier.padding(6.dp),
                                        ) {
                                            when (id) {
                                                0 -> Image(
                                                    painter = painterResource(id = R.drawable.img_soldier_face),
                                                    contentDescription = title,
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier
                                                        .size(40.dp)
                                                        .clip(CircleShape),
                                                )
                                                1 -> Image(
                                                    painter = painterResource(id = R.drawable.img_operator_ct),
                                                    contentDescription = title,
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier
                                                        .size(40.dp)
                                                        .clip(CircleShape),
                                                )
                                                else -> Box(
                                                    contentAlignment = Alignment.Center,
                                                    modifier = Modifier
                                                        .size(40.dp)
                                                        .clip(CircleShape)
                                                        .background(if (id == 2) TacticalAmber else DefenderCobalt),
                                                ) {
                                                    Text(
                                                        text = if (id == 2) "T" else "AWP",
                                                        style = MaterialTheme.typography.labelLarge,
                                                        color = ObsidianBg,
                                                    )
                                                }
                                            }
                                            Spacer(modifier = Modifier.height(4.dp))
                                            Text(
                                                text = title,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = SandstoneText,
                                                maxLines = 1,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (isInMatch) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Button(
                            onClick = onDismiss,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = TacticalAmber,
                                contentColor = ObsidianBg,
                            ),
                            modifier = Modifier
                                .weight(1.2f)
                                .height(46.dp)
                                .testTag("resume_match_button"),
                        ) {
                            Icon(Icons.Default.PlayArrow, contentDescription = null)
                            Text(" CONTINUAR", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp))
                        }
                        OutlinedButton(
                            onClick = onRestartMatch,
                            border = BorderStroke(1.dp, SteelBorder),
                            modifier = Modifier
                                .weight(1f)
                                .height(46.dp)
                                .testTag("restart_match_button"),
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = null, tint = SandstoneText)
                            Text(" REINICIAR", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp), color = SandstoneText)
                        }
                        OutlinedButton(
                            onClick = onReturnToLobby,
                            border = BorderStroke(1.dp, DangerRed.copy(alpha = 0.7f)),
                            modifier = Modifier
                                .weight(0.9f)
                                .height(46.dp)
                                .testTag("return_lobby_button"),
                        ) {
                            Icon(Icons.Default.Home, contentDescription = null, tint = DangerRed)
                            Text(" LOBBY", style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp), color = DangerRed)
                        }
                    }
                } else {
                    Button(
                        onClick = onDismiss,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = TacticalAmber,
                            contentColor = ObsidianBg,
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(46.dp),
                    ) {
                        Text("SALVAR E FECHAR", style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }
    }
}

@Composable
private fun SliderRow(
    title: String,
    valueText: String,
    value: Float,
    range: ClosedFloatingPointRange<Float>,
    accent: Color,
    onValueChange: (Float) -> Unit,
) {
    Column {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(title, style = MaterialTheme.typography.bodyLarge, color = SandstoneText)
            Text(valueText, style = MaterialTheme.typography.bodyLarge, color = accent)
        }
        Slider(
            value = value,
            onValueChange = onValueChange,
            valueRange = range,
            colors = SliderDefaults.colors(
                thumbColor = accent,
                activeTrackColor = accent,
                inactiveTrackColor = SurfaceElevated,
            ),
        )
    }
}

@Composable
private fun SwitchRow(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(label, style = MaterialTheme.typography.bodyLarge, color = SandstoneText)
        Switch(
            checked = checked,
            onCheckedChange = onCheckedChange,
            colors = SwitchDefaults.colors(checkedTrackColor = TacticalAmber),
        )
    }
}

@Composable
private fun OptionPill(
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
            modifier = Modifier.padding(vertical = 10.dp, horizontal = 6.dp),
        ) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = if (selected) ObsidianBg else SandstoneText,
                maxLines = 1,
            )
        }
    }
}
