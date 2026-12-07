package com.example

import android.media.MediaPlayer
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.model.GameMapId
import com.example.model.GameMode
import com.example.ui.GameWebViewScreen
import com.example.ui.LoadingOverlay
import com.example.ui.theme.MyApplicationTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val context = LocalContext.current
            val lifecycleOwner = LocalLifecycleOwner.current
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

            LaunchedEffect(Unit) {
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                controller.systemBarsBehavior =
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                controller.hide(WindowInsetsCompat.Type.systemBars())
            }

            MyApplicationTheme {
                Box(modifier = Modifier.fillMaxSize()) {
                    GameWebViewScreen(
                        onEngineReady = { engineReady = true },
                        onLobbyMusicChanged = { playing, volume, muted ->
                            lobbyMusicPlaying = playing
                            lobbyMusicVolume = volume
                            lobbyMusicMuted = muted
                        },
                    )

                    if (!engineReady) {
                        LoadingOverlay(
                            title = "RAVEN",
                            subtitle = "Inicializando Lobby 3D, arsenal e mapas...",
                            mapId = GameMapId.DUST2,
                            gameMode = GameMode.DEFUSE,
                        )
                    }
                }
            }
        }
    }
}
