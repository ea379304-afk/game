package com.example.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.model.GameMapId
import com.example.model.GameMode
import com.example.ui.theme.BarlowCondensedFamily
import com.example.ui.theme.RajdhaniFamily

private val PanoramaBg = Color(0xFF0A0D12)
private val PanoramaCardBg = Color(0xEC0E1218)
private val PanoramaPillBg = Color(0xFF141A23)
private val PanoramaTrackBg = Color(0xFF070A0F)
private val PanoramaTextPrimary = Color(0xFFF1F5F9)
private val PanoramaTextSecondary = Color(0xFFD0D9E4)
private val PanoramaTextMuted = Color(0xFF8F9BA8)
private val PanoramaSageStart = Color(0xFF3E684B)
private val PanoramaSageEnd = Color(0xFF639472)

@Composable
fun LoadingOverlay(
    title: String,
    subtitle: String,
    mapId: GameMapId,
    gameMode: GameMode,
) {
    val transition = rememberInfiniteTransition(label = "loading_bar")
    val progress by transition.animateFloat(
        initialValue = 0.18f,
        targetValue = 0.96f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 850, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "bar_progress",
    )
    val pulseAlpha by transition.animateFloat(
        initialValue = 0.65f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 750, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse_alpha",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(PanoramaBg)
    ) {
        Image(
            painter = painterResource(id = R.drawable.img_dustops_hero_1796322345927),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            alpha = 0.22f,
            modifier = Modifier.fillMaxSize(),
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color(0xB80A0D12),
                            Color(0xE00C1016),
                            Color(0xF8080B10),
                        )
                    )
                )
        )

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(24.dp),
        ) {
            Surface(
                color = PanoramaCardBg,
                shape = RoundedCornerShape(4.dp),
                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                modifier = Modifier
                    .widthIn(max = 530.dp)
                    .fillMaxWidth(),
            ) {
                Column {
                    // Subtle top Panorama accent strip matching lobby nav & play theme
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(2.dp)
                            .background(
                                Brush.horizontalGradient(
                                    listOf(
                                        PanoramaSageEnd.copy(alpha = 0.85f),
                                        Color.White.copy(alpha = 0.22f),
                                        Color.Transparent,
                                    )
                                )
                            )
                    )

                    Column(
                        modifier = Modifier.padding(horizontal = 22.dp, vertical = 18.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                Image(
                                    painter = painterResource(id = R.drawable.raven_logo),
                                    contentDescription = "Logo Raven",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .size(42.dp)
                                        .clip(RoundedCornerShape(4.dp))
                                        .border(1.dp, Color.White.copy(alpha = 0.18f), RoundedCornerShape(4.dp)),
                                )
                                Column(verticalArrangement = Arrangement.spacedBy(1.dp)) {
                                    Text(
                                        text = "RAVEN // PROTOCOLO PANORAMA",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp,
                                        letterSpacing = 1.8.sp,
                                        color = PanoramaTextMuted.copy(alpha = pulseAlpha),
                                    )
                                    Text(
                                        text = title.uppercase(),
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 24.sp,
                                        letterSpacing = 2.2.sp,
                                        color = PanoramaTextPrimary,
                                    )
                                }
                            }

                            Surface(
                                color = PanoramaPillBg,
                                shape = RoundedCornerShape(4.dp),
                                border = BorderStroke(1.dp, Color.White.copy(alpha = 0.14f)),
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(6.dp)
                                            .clip(CircleShape)
                                            .background(PanoramaSageEnd.copy(alpha = pulseAlpha)),
                                    )
                                    Text(
                                        text = "LOBBY 3D • ${gameMode.labelPt.uppercase()}",
                                        fontFamily = BarlowCondensedFamily,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp,
                                        letterSpacing = 1.2.sp,
                                        color = PanoramaTextSecondary,
                                    )
                                }
                            }
                        }

                        HorizontalDivider(
                            thickness = 1.dp,
                            color = Color.White.copy(alpha = 0.08f),
                        )

                        Text(
                            text = subtitle,
                            fontFamily = RajdhaniFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 14.sp,
                            letterSpacing = 0.3.sp,
                            color = PanoramaTextSecondary,
                        )

                        Spacer(modifier = Modifier.height(1.dp))

                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(7.dp)
                                .clip(RoundedCornerShape(2.dp))
                                .background(PanoramaTrackBg)
                                .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(2.dp)),
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxHeight()
                                    .fillMaxWidth(progress)
                                    .clip(RoundedCornerShape(2.dp))
                                    .background(
                                        Brush.horizontalGradient(
                                            listOf(
                                                PanoramaSageStart,
                                                PanoramaSageEnd,
                                            )
                                        )
                                    ),
                            )
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text(
                                text = "DICA:",
                                fontFamily = BarlowCondensedFamily,
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.5.sp,
                                letterSpacing = 1.2.sp,
                                color = PanoramaTextSecondary,
                            )
                            Text(
                                text = "Ajuste sensibilidade 2x, 6x, geral e sem mira nos Ajustes durante ou antes da partida.",
                                fontFamily = RajdhaniFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                lineHeight = 15.sp,
                                color = PanoramaTextMuted,
                            )
                        }
                    }
                }
            }
        }
    }
}
