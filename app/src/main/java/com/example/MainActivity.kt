package com.example

import android.media.MediaPlayer
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.data.AuthManager
import com.example.data.CloudSaveRepository
import com.example.model.GameMapId
import com.example.model.GameMode
import com.example.ui.AuthGateScreen
import com.example.ui.CloudSaveViewModel
import com.example.ui.CloudUiState
import com.example.ui.GameWebViewScreen
import com.example.ui.LoadingOverlay
import com.example.ui.theme.MyApplicationTheme
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.auth
import kotlinx.coroutines.launch
import kotlin.math.abs

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val context = LocalContext.current
            val authManager = remember { AuthManager(context) }
            var currentUser by remember { mutableStateOf(Firebase.auth.currentUser) }
            var checkingAutoSignIn by remember { mutableStateOf(currentUser == null) }

            DisposableEffect(Unit) {
                val listener = FirebaseAuth.AuthStateListener { auth ->
                    currentUser = auth.currentUser
                }
                Firebase.auth.addAuthStateListener(listener)
                onDispose {
                    Firebase.auth.removeAuthStateListener(listener)
                }
            }

            LaunchedEffect(Unit) {
                if (Firebase.auth.currentUser == null) {
                    authManager.attemptAutoSignIn(context)
                    currentUser = Firebase.auth.currentUser
                }
                checkingAutoSignIn = false
            }

            LaunchedEffect(Unit) {
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                controller.systemBarsBehavior =
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                controller.hide(WindowInsetsCompat.Type.systemBars())
            }

            MyApplicationTheme {
                val user = currentUser
                if (user == null) {
                    AuthGateScreen(
                        authManager = authManager,
                        checkingAutoSignIn = checkingAutoSignIn,
                        onSignedIn = { _, _, _ ->
                            currentUser = Firebase.auth.currentUser
                        },
                    )
                } else {
                    key(user.uid) {
                        AuthenticatedGameHost(
                            user = user,
                            authManager = authManager,
                            onApplyPreferredFps = { fps -> applyDisplayRefreshRate(fps) },
                        )
                    }
                }
            }
        }
    }

    private fun applyDisplayRefreshRate(targetFps: Int) {
        val currentDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            display
        } else {
            @Suppress("DEPRECATION")
            windowManager.defaultDisplay
        } ?: return

        val modes = currentDisplay.supportedModes ?: return
        val bestMode = modes.minByOrNull { abs(it.refreshRate - targetFps.toFloat()) } ?: return
        val params = window.attributes
        if (params.preferredDisplayModeId != bestMode.modeId) {
            params.preferredDisplayModeId = bestMode.modeId
            window.attributes = params
        }
    }
}

@Composable
private fun AuthenticatedGameHost(
    user: FirebaseUser,
    authManager: AuthManager,
    onApplyPreferredFps: (Int) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val lifecycleOwner = LocalLifecycleOwner.current

    val cloudViewModel: CloudSaveViewModel = viewModel(
        key = user.uid,
        factory = viewModelFactory {
            initializer {
                CloudSaveViewModel(
                    userId = user.uid,
                    repository = CloudSaveRepository(context.applicationContext),
                )
            }
        },
    )

    val cloudState by cloudViewModel.cloudState.collectAsStateWithLifecycle()
    var manualCloudJson by remember(user.uid) { mutableStateOf<String?>(null) }
    var cloudRevision by remember(user.uid) { mutableIntStateOf(0) }

    val activeCloudJson = when (val state = cloudState) {
        is CloudUiState.Ready -> state.profileJson ?: manualCloudJson
        else -> manualCloudJson
    }

    var isAppForeground by remember { mutableStateOf(true) }
    var engineReady by remember { mutableStateOf(false) }
    var lobbyMusicPlaying by remember { mutableStateOf(true) }
    var lobbyMusicVolume by remember { mutableFloatStateOf(0.55f) }
    var lobbyMusicMuted by remember { mutableStateOf(false) }

    val lobbyPlayer = remember {
        runCatching {
            MediaPlayer.create(context, R.raw.lobby_music)?.apply {
                isLooping = true
            }
        }.getOrNull()
    }

    DisposableEffect(lifecycleOwner, lobbyPlayer) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> isAppForeground = true
                Lifecycle.Event.ON_PAUSE -> isAppForeground = false
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            runCatching {
                if (lobbyPlayer?.isPlaying == true) lobbyPlayer.stop()
                lobbyPlayer?.release()
            }
        }
    }

    LaunchedEffect(
        engineReady,
        lobbyMusicPlaying,
        lobbyMusicVolume,
        lobbyMusicMuted,
        isAppForeground,
    ) {
        val player = lobbyPlayer ?: return@LaunchedEffect
        val vol = if (lobbyMusicMuted) 0f else lobbyMusicVolume.coerceIn(0f, 1f)
        runCatching { player.setVolume(vol, vol) }
        val shouldPlay = isAppForeground && engineReady && lobbyMusicPlaying && vol > 0.005f
        runCatching {
            if (shouldPlay && !player.isPlaying) {
                player.start()
            } else if (!shouldPlay && player.isPlaying) {
                player.pause()
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        GameWebViewScreen(
            userUid = user.uid,
            userEmail = user.email,
            userDisplayName = user.displayName,
            cloudSaveJson = activeCloudJson,
            cloudRevision = cloudRevision,
            onEngineReady = { engineReady = true },
            onLobbyMusicChanged = { playing, volume, muted ->
                lobbyMusicPlaying = playing
                lobbyMusicVolume = volume
                lobbyMusicMuted = muted
            },
            onSignInGoogle = {
                scope.launch {
                    authManager.signInInteractive(context)
                }
            },
            onSignOutGoogle = {
                scope.launch {
                    authManager.signOut()
                }
            },
            onSyncCloudSave = { jsonStr ->
                cloudViewModel.syncSaveJson(jsonStr)
            },
            onRequestCloudLoad = {
                cloudViewModel.refreshProfileJson { loadedJson ->
                    if (!loadedJson.isNullOrBlank()) {
                        manualCloudJson = loadedJson
                        cloudRevision++
                    }
                }
            },
            onSetTargetFps = { fps ->
                onApplyPreferredFps(fps)
            },
        )

        if (!engineReady) {
            LoadingOverlay(
                title = "RAVEN",
                subtitle = "Sincronizando perfil na nuvem, Lobby 3D e mapas...",
                mapId = GameMapId.DUST2,
                gameMode = GameMode.DEFUSE,
            )
        }
    }
}
