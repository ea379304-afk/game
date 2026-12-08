package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Login
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.AuthManager
import com.example.data.AuthOutcome
import com.example.ui.theme.ChakraPetchFamily
import com.example.ui.theme.GunmetalSurface
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.MutedSteel
import com.example.ui.theme.ObsidianBg
import com.example.ui.theme.PitchBlack
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SandstoneText
import com.example.ui.theme.SteelBorder
import com.example.ui.theme.TacticalGreen
import kotlinx.coroutines.launch

@Composable
fun AuthGateScreen(
    authManager: AuthManager,
    checkingAutoSignIn: Boolean,
    onSignedIn: (uid: String, email: String?, displayName: String?) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val onGoogleSignInClick: () -> Unit = {
        errorMessage = null
        isLoading = true
        scope.launch {
            when (val outcome = authManager.signInInteractive(context)) {
                is AuthOutcome.Success -> {
                    isLoading = false
                    onSignedIn(outcome.uid, outcome.email, outcome.displayName)
                }
                is AuthOutcome.Cancelled -> {
                    isLoading = false
                }
                is AuthOutcome.Error -> {
                    isLoading = false
                    errorMessage = outcome.message
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg),
        contentAlignment = Alignment.Center,
    ) {
        // Tactical FPS shooter backdrop
        Image(
            painter = painterResource(id = R.drawable.img_fps_login_bg_1796675073559),
            contentDescription = "Cenário tático de jogo de tiro Raven",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .alpha(0.62f),
        )

        // Balanced dark cinematic scrim preserving backdrop detail and text contrast
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            ObsidianBg.copy(alpha = 0.50f),
                            ObsidianBg.copy(alpha = 0.42f),
                            ObsidianBg.copy(alpha = 0.80f),
                        ),
                    ),
                ),
        )

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 20.dp, vertical = 10.dp),
            contentAlignment = Alignment.Center,
        ) {
            val isLandscapeOrWide = maxWidth >= 520.dp || maxWidth > maxHeight
            val isCompactHeight = maxHeight < 420.dp
            val scrollState = rememberScrollState()

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(scrollState),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = if (isLandscapeOrWide) 660.dp else 420.dp),
                    shape = RoundedCornerShape(20.dp),
                    color = GunmetalSurface.copy(alpha = 0.86f),
                    border = BorderStroke(1.dp, PureWhite.copy(alpha = 0.16f)),
                    tonalElevation = 8.dp,
                ) {
                    if (isLandscapeOrWide) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(IntrinsicSize.Min)
                                .padding(
                                    horizontal = 24.dp,
                                    vertical = if (isCompactHeight) 16.dp else 24.dp,
                                ),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(22.dp),
                        ) {
                            BrandHeaderBlock(
                                logoSize = if (isCompactHeight) 68.dp else 82.dp,
                                modifier = Modifier.weight(0.88f),
                            )

                            VerticalDivider(
                                modifier = Modifier
                                    .fillMaxHeight()
                                    .padding(vertical = 4.dp),
                                thickness = 1.dp,
                                color = SteelBorder.copy(alpha = 0.65f),
                            )

                            SignInActionBlock(
                                isLoading = isLoading,
                                checkingAutoSignIn = checkingAutoSignIn,
                                errorMessage = errorMessage,
                                isCompact = isCompactHeight,
                                onSignInClick = onGoogleSignInClick,
                                modifier = Modifier.weight(1.22f),
                            )
                        }
                    } else {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 24.dp, vertical = 22.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(14.dp),
                        ) {
                            BrandHeaderBlock(logoSize = 76.dp)

                            HorizontalDivider(
                                color = SteelBorder.copy(alpha = 0.55f),
                                thickness = 1.dp,
                            )

                            SignInActionBlock(
                                isLoading = isLoading,
                                checkingAutoSignIn = checkingAutoSignIn,
                                errorMessage = errorMessage,
                                isCompact = isCompactHeight,
                                onSignInClick = onGoogleSignInClick,
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BrandHeaderBlock(
    logoSize: Dp,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            modifier = Modifier
                .size(logoSize)
                .clip(RoundedCornerShape(18.dp))
                .background(PitchBlack)
                .border(1.5.dp, PureWhite.copy(alpha = 0.35f), RoundedCornerShape(18.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Image(
                painter = painterResource(id = R.drawable.raven_logo),
                contentDescription = "Ícone Raven",
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        }

        Spacer(modifier = Modifier.height(10.dp))

        Text(
            text = "RAVEN",
            color = PureWhite,
            fontFamily = ChakraPetchFamily,
            fontSize = 26.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 5.sp,
        )

        Spacer(modifier = Modifier.height(2.dp))

        Text(
            text = "OPERAÇÕES TÁTICAS • FPS",
            color = MutedSteel,
            fontFamily = JetBrainsMonoFamily,
            fontSize = 10.sp,
            letterSpacing = 1.6.sp,
            textAlign = TextAlign.Center,
        )
    }
}

@Composable
private fun SignInActionBlock(
    isLoading: Boolean,
    checkingAutoSignIn: Boolean,
    errorMessage: String?,
    isCompact: Boolean,
    onSignInClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(if (isCompact) 10.dp else 14.dp),
    ) {
        Surface(
            color = TacticalGreen.copy(alpha = 0.12f),
            shape = RoundedCornerShape(50),
            border = BorderStroke(1.dp, TacticalGreen.copy(alpha = 0.38f)),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp),
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(TacticalGreen),
                )
                Icon(
                    imageVector = Icons.Filled.CloudDone,
                    contentDescription = null,
                    tint = TacticalGreen,
                    modifier = Modifier.size(15.dp),
                )
                Text(
                    text = "Sincronização automática em tempo real",
                    color = SandstoneText,
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Medium,
                )
            }
        }

        Text(
            text = "Seu arsenal, skins, Gold e patente salvos automaticamente na nuvem.",
            color = SandstoneText.copy(alpha = 0.82f),
            fontFamily = JetBrainsMonoFamily,
            fontSize = 11.5.sp,
            textAlign = TextAlign.Center,
            lineHeight = 16.sp,
        )

        if (errorMessage != null) {
            Surface(
                color = MaterialTheme.colorScheme.error.copy(alpha = 0.14f),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.error.copy(alpha = 0.5f)),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = errorMessage,
                    color = MaterialTheme.colorScheme.error,
                    fontFamily = JetBrainsMonoFamily,
                    fontSize = 11.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                )
            }
        }

        Button(
            onClick = onSignInClick,
            enabled = !isLoading && !checkingAutoSignIn,
            modifier = Modifier
                .fillMaxWidth()
                .minimumInteractiveComponentSize()
                .height(50.dp)
                .testTag("google_sign_in_button"),
            shape = RoundedCornerShape(12.dp),
            border = BorderStroke(1.2.dp, PureWhite.copy(alpha = 0.35f)),
            colors = ButtonDefaults.buttonColors(
                containerColor = PitchBlack,
                contentColor = PureWhite,
                disabledContainerColor = PitchBlack.copy(alpha = 0.7f),
                disabledContentColor = PureWhite.copy(alpha = 0.7f),
            ),
        ) {
            if (isLoading || checkingAutoSignIn) {
                CircularProgressIndicator(
                    modifier = Modifier.size(18.dp),
                    color = PureWhite,
                    strokeWidth = 2.2.dp,
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "CONECTANDO...",
                    color = PureWhite,
                    fontFamily = ChakraPetchFamily,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.2.sp,
                )
            } else {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.Login,
                    contentDescription = "Entrar com Google",
                    tint = PureWhite,
                    modifier = Modifier.size(20.dp),
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "ENTRAR COM GOOGLE",
                    color = PureWhite,
                    fontFamily = ChakraPetchFamily,
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.4.sp,
                )
            }
        }
    }
}
