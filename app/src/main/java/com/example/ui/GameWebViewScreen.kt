package com.example.ui

import android.annotation.SuppressLint
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.viewinterop.AndroidView
import com.example.ui.theme.ObsidianBg
import org.json.JSONObject
import java.io.ByteArrayInputStream

private const val ASSET_HOST = "appassets.androidplatform.net"
private const val ENTRY_URL = "https://$ASSET_HOST/assets/game/index.html"

private class DustOpsJsBridge(
    private val onEngineReady: () -> Unit,
    private val onLobbyMusicChanged: (Boolean, Float, Boolean) -> Unit,
    private val onSignInGoogle: () -> Unit,
    private val onSignOutGoogle: () -> Unit,
    private val onSyncCloudSave: (String) -> Unit,
    private val onRequestCloudLoad: () -> Unit,
    private val onSetTargetFps: (Int) -> Unit,
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun notifyEngineReady() {
        mainHandler.post { onEngineReady() }
    }

    @JavascriptInterface
    fun setLobbyMusicState(playing: Boolean, volume: Float, muted: Boolean) {
        mainHandler.post { onLobbyMusicChanged(playing, volume, muted) }
    }

    @JavascriptInterface
    fun signInWithGoogle() {
        mainHandler.post { onSignInGoogle() }
    }

    @JavascriptInterface
    fun signOutGoogle() {
        mainHandler.post { onSignOutGoogle() }
    }

    @JavascriptInterface
    fun syncCloudSave(saveJson: String?) {
        if (!saveJson.isNullOrBlank()) {
            mainHandler.post { onSyncCloudSave(saveJson) }
        }
    }

    @JavascriptInterface
    fun requestCloudLoad() {
        mainHandler.post { onRequestCloudLoad() }
    }

    @JavascriptInterface
    fun setTargetFps(fps: Int) {
        mainHandler.post { onSetTargetFps(fps) }
    }

    @JavascriptInterface
    fun requestPause() {}

    @JavascriptInterface
    fun notifyMuteChanged(muted: Boolean) {}

    @JavascriptInterface
    fun exitToLobby() {}

    @JavascriptInterface
    fun reportMatchRewards(xpEarned: Int, coinsEarned: Int, kills: Int, deaths: Int, won: Boolean) {}
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun GameWebViewScreen(
    userUid: String,
    userEmail: String?,
    userDisplayName: String?,
    cloudSaveJson: String?,
    cloudRevision: Int,
    onEngineReady: () -> Unit,
    onLobbyMusicChanged: (Boolean, Float, Boolean) -> Unit,
    onSignInGoogle: () -> Unit,
    onSignOutGoogle: () -> Unit,
    onSyncCloudSave: (String) -> Unit,
    onRequestCloudLoad: () -> Unit,
    onSetTargetFps: (Int) -> Unit,
) {
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var bridgeReady by remember { mutableStateOf(false) }

    val density = LocalDensity.current
    val layoutDirection = LocalLayoutDirection.current
    val safeInsets = WindowInsets.safeDrawing
    val safeTopDp = with(density) { safeInsets.getTop(this).toDp().value }
    val safeBottomDp = with(density) { safeInsets.getBottom(this).toDp().value }
    val safeLeftDp = with(density) { safeInsets.getLeft(this, layoutDirection).toDp().value }
    val safeRightDp = with(density) { safeInsets.getRight(this, layoutDirection).toDp().value }

    BackHandler(enabled = bridgeReady) {
        webViewRef?.evaluateJavascript(
            "window.DustOpsBridge && window.DustOpsBridge.handleAndroidBack();",
            null,
        )
    }

    LaunchedEffect(bridgeReady, safeTopDp, safeBottomDp, safeLeftDp, safeRightDp) {
        val wv = webViewRef
        if (wv != null && bridgeReady) {
            val insetsJson = "{\"top\":$safeTopDp,\"right\":$safeRightDp,\"bottom\":$safeBottomDp,\"left\":$safeLeftDp}"
            wv.evaluateJavascript(
                "window.DustOpsBridge && window.DustOpsBridge.applySafeInsets($insetsJson);",
                null,
            )
            wv.requestFocus()
        }
    }

    LaunchedEffect(bridgeReady, userUid, userEmail, userDisplayName) {
        val wv = webViewRef
        if (wv != null && bridgeReady) {
            val authJson = JSONObject().apply {
                put("signedIn", userUid.isNotBlank())
                put("uid", userUid)
                put("email", userEmail ?: "")
                put("displayName", userDisplayName ?: "")
            }.toString()
            wv.evaluateJavascript(
                "window.DustOpsBridge && window.DustOpsBridge.onGoogleAuthResult && window.DustOpsBridge.onGoogleAuthResult($authJson);",
                null,
            )
        }
    }

    LaunchedEffect(bridgeReady, cloudSaveJson, cloudRevision) {
        val wv = webViewRef
        if (wv != null && bridgeReady && !cloudSaveJson.isNullOrBlank()) {
            val quotedJson = JSONObject.quote(cloudSaveJson)
            wv.evaluateJavascript(
                "window.DustOpsBridge && window.DustOpsBridge.onCloudSaveLoaded && window.DustOpsBridge.onCloudSaveLoaded($quotedJson);",
                null,
            )
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            webViewRef?.apply {
                stopLoading()
                destroy()
            }
            webViewRef = null
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ObsidianBg)
    ) {
        AndroidView(
            factory = { ctx ->
                createTacticalWebView(
                    context = ctx,
                    bridge = DustOpsJsBridge(
                        onEngineReady = {
                            bridgeReady = true
                            onEngineReady()
                        },
                        onLobbyMusicChanged = onLobbyMusicChanged,
                        onSignInGoogle = onSignInGoogle,
                        onSignOutGoogle = onSignOutGoogle,
                        onSyncCloudSave = onSyncCloudSave,
                        onRequestCloudLoad = onRequestCloudLoad,
                        onSetTargetFps = onSetTargetFps,
                    ),
                ).also { wv ->
                    webViewRef = wv
                    wv.loadUrl(ENTRY_URL)
                }
            },
            update = { wv ->
                if (!wv.hasFocus()) {
                    wv.requestFocus()
                }
            },
            modifier = Modifier.fillMaxSize(),
        )
    }
}

@SuppressLint("SetJavaScriptEnabled")
private fun createTacticalWebView(
    context: Context,
    bridge: DustOpsJsBridge,
): WebView {
    return WebView(context).apply {
        layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
        )
        setBackgroundColor(android.graphics.Color.parseColor("#0A0D14"))
        isFocusable = true
        isFocusableInTouchMode = true

        settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        addJavascriptInterface(bridge, "AndroidBridge")

        webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean {
                consoleMessage?.let {
                    if (it.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                        Log.e("DustOpsWebGL", "${it.message()} (${it.sourceId()}:${it.lineNumber()})")
                    }
                }
                return true
            }
        }

        webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?,
            ): WebResourceResponse? {
                val uri = request?.url ?: return null
                if (uri.host != ASSET_HOST) {
                    return null
                }
                val path = uri.path ?: return null
                if (!path.startsWith("/assets/")) return null
                val assetPath = path.removePrefix("/assets/").trimStart('/')
                if (assetPath.contains("..")) return null

                return try {
                    val input = context.assets.open(assetPath)
                    val mime = when {
                        assetPath.endsWith(".html") -> "text/html"
                        assetPath.endsWith(".js") || assetPath.endsWith(".mjs") -> "application/javascript"
                        assetPath.endsWith(".css") -> "text/css"
                        assetPath.endsWith(".json") -> "application/json"
                        assetPath.endsWith(".svg") -> "image/svg+xml"
                        assetPath.endsWith(".mp3") -> "audio/mpeg"
                        assetPath.endsWith(".m4a") -> "audio/mp4"
                        assetPath.endsWith(".wav") -> "audio/wav"
                        assetPath.endsWith(".png") -> "image/png"
                        assetPath.endsWith(".jpg") -> "image/jpeg"
                        assetPath.endsWith(".ttf") -> "font/ttf"
                        assetPath.endsWith(".woff2") -> "font/woff2"
                        else -> "application/octet-stream"
                    }
                    val encoding = if (mime.startsWith("text/") || mime == "application/javascript" || mime == "application/json" || mime == "image/svg+xml") "UTF-8" else null
                    WebResourceResponse(
                        mime,
                        encoding,
                        200,
                        "OK",
                        mapOf(
                            "Access-Control-Allow-Origin" to "*",
                            "Cache-Control" to "no-store, no-cache, must-revalidate",
                        ),
                        input,
                    )
                } catch (e: Exception) {
                    Log.e("DustOpsAssets", "Missing asset: $assetPath", e)
                    WebResourceResponse(
                        "text/plain",
                        "UTF-8",
                        404,
                        "Not Found",
                        emptyMap(),
                        ByteArrayInputStream(ByteArray(0)),
                    )
                }
            }
        }
    }
}
