package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val TacticalDarkColorScheme = darkColorScheme(
    primary = TacticalAmber,
    onPrimary = ObsidianBg,
    primaryContainer = TacticalAmberDark,
    onPrimaryContainer = SandstoneText,
    secondary = DefenderCobalt,
    onSecondary = SandstoneText,
    secondaryContainer = DefenderCobaltDark,
    onSecondaryContainer = SandstoneText,
    tertiary = TacticalGreen,
    onTertiary = ObsidianBg,
    background = ObsidianBg,
    onBackground = SandstoneText,
    surface = GunmetalSurface,
    onSurface = SandstoneText,
    surfaceVariant = SurfaceElevated,
    onSurfaceVariant = MutedSteel,
    outline = SteelBorder,
    error = DangerRed,
    onError = SandstoneText,
)

private val TacticalShapes = Shapes(
    small = RoundedCornerShape(4.dp),
    medium = RoundedCornerShape(8.dp),
    large = RoundedCornerShape(12.dp),
    extraLarge = RoundedCornerShape(16.dp),
)

@Composable
fun MyApplicationTheme(
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = TacticalDarkColorScheme,
        typography = Typography,
        shapes = TacticalShapes,
        content = content,
    )
}
