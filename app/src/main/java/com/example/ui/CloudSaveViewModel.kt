package com.example.ui

import com.example.data.CloudSaveMapper
import com.example.data.CloudSaveRepository
import com.example.data.UserSaveProfile
import com.google.firebase.firestore.FirebaseFirestoreException
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

sealed interface CloudUiState {
    data object Loading : CloudUiState
    data class Ready(val profile: UserSaveProfile?, val profileJson: String?) : CloudUiState
    data class Error(val message: String) : CloudUiState
}

class CloudSaveViewModel(
    private val userId: String,
    private val repository: CloudSaveRepository,
) : ViewModel() {

    private val syncMutex = Mutex()

    val cloudState: StateFlow<CloudUiState> = repository.observeUserProfile(userId)
        .map<UserSaveProfile?, CloudUiState> { profile ->
            val json = profile?.let { CloudSaveMapper.profileToJsonString(it) }
            CloudUiState.Ready(profile = profile, profileJson = json)
        }
        .catch { error ->
            val firestoreError = generateSequence(error) { it.cause }
                .filterIsInstance<FirebaseFirestoreException>()
                .firstOrNull()
            if (firestoreError == null && error is CancellationException) throw error
            val rootError = firestoreError ?: error
            emit(CloudUiState.Error(rootError.message ?: "Falha ao sincronizar conta na nuvem."))
        }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000L),
            initialValue = CloudUiState.Loading,
        )

    private val _syncMessage = MutableStateFlow<String?>(null)
    val syncMessage: StateFlow<String?> = _syncMessage.asStateFlow()

    fun syncSaveJson(rawJson: String, onComplete: ((Boolean, String) -> Unit)? = null) {
        viewModelScope.launch {
            syncMutex.withLock {
                val result = repository.saveUserProfileFromJson(rawJson)
                result.fold(
                    onSuccess = {
                        val msg = "Progresso salvo na nuvem!"
                        _syncMessage.value = msg
                        onComplete?.invoke(true, msg)
                    },
                    onFailure = { err ->
                        val msg = err.localizedMessage ?: "Erro ao salvar na nuvem."
                        _syncMessage.value = msg
                        onComplete?.invoke(false, msg)
                    },
                )
            }
        }
    }

    fun refreshProfileJson(onLoaded: (String?) -> Unit) {
        viewModelScope.launch {
            val result = repository.loadUserProfile()
            result.fold(
                onSuccess = { profile ->
                    onLoaded(profile?.let { CloudSaveMapper.profileToJsonString(it) })
                },
                onFailure = {
                    onLoaded(null)
                },
            )
        }
    }
}
