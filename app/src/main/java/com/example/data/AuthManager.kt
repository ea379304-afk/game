package com.example.data

import android.app.Activity
import android.content.Context
import android.util.Log
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.R
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential.Companion.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
import com.google.firebase.Firebase
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

sealed interface AuthOutcome {
    data class Success(val uid: String, val email: String?, val displayName: String?) : AuthOutcome
    data object Cancelled : AuthOutcome
    data class Error(val message: String) : AuthOutcome
}

class AuthManager(context: Context) {
    private val appContext = context.applicationContext
    private val credentialManager = CredentialManager.create(appContext)

    suspend fun attemptAutoSignIn(context: Context): AuthOutcome {
        val current = Firebase.auth.currentUser
        if (current != null) {
            return AuthOutcome.Success(current.uid, current.email, current.displayName)
        }
        val clientId = runCatching { context.getString(R.string.default_web_client_id) }.getOrNull()
            ?: return AuthOutcome.Error("Configuração Google Sign-In ausente.")

        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(true)
            .setServerClientId(clientId)
            .setAutoSelectEnabled(true)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        return try {
            val result = credentialManager.getCredential(context, request)
            signInWithCredential(result.credential)
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            AuthOutcome.Cancelled
        }
    }

    suspend fun signInInteractive(activityContext: Context): AuthOutcome {
        val clientId = runCatching { activityContext.getString(R.string.default_web_client_id) }.getOrNull()
            ?: return AuthOutcome.Error("Configuração Google Sign-In ausente (default_web_client_id).")

        val signInOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId).build()
        val request = GetCredentialRequest.Builder()
            .addCredentialOption(signInOption)
            .build()

        return try {
            val reqCtx = (activityContext as? Activity) ?: activityContext
            val result = credentialManager.getCredential(reqCtx, request)
            signInWithCredential(result.credential)
        } catch (e: CancellationException) {
            throw e
        } catch (e: GetCredentialCancellationException) {
            Log.w("Auth", "Google Sign-In flow cancelled or dismissed: ${e.message}", e)
            AuthOutcome.Cancelled
        } catch (e: Exception) {
            Log.e("Auth", "Google Sign-In failed", e)
            AuthOutcome.Error(e.localizedMessage ?: "Falha ao entrar com Google.")
        }
    }

    private suspend fun signInWithCredential(credential: androidx.credentials.Credential): AuthOutcome {
        return if (credential is CustomCredential && credential.type == TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
            val idToken = GoogleIdTokenCredential.createFrom(credential.data).idToken
            val authResult = Firebase.auth
                .signInWithCredential(GoogleAuthProvider.getCredential(idToken, null))
                .await()
            val user = authResult.user
                ?: return AuthOutcome.Error("Usuário Google não retornado após autenticação.")
            AuthOutcome.Success(user.uid, user.email, user.displayName)
        } else {
            AuthOutcome.Error("Tipo de credencial inesperado.")
        }
    }

    suspend fun signOut() {
        withContext(NonCancellable) {
            try {
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            } catch (e: Exception) {
                Log.w("Auth", "Failed to clear credential state: ${e.message}")
            } finally {
                Firebase.auth.signOut()
            }
        }
    }
}
