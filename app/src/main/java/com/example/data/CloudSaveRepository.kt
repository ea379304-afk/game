package com.example.data

import android.content.Context
import com.example.R
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.emitAll
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await

class CloudSaveRepository(private val db: FirebaseFirestore) {
    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private val auth = Firebase.auth

    private fun requireUserId(): String {
        val uid = auth.currentUser?.uid
        require(!uid.isNullOrBlank()) {
            "User must be signed in with Google before accessing Cloud Save."
        }
        return uid
    }

    fun observeUserProfile(userId: String): Flow<UserSaveProfile?> = flow {
        val uid = requireUserId()
        require(uid == userId) { "Authenticated UID mismatch." }
        val docPath = "users/$uid"
        emitAll(
            db.collection("users").document(uid)
                .snapshots()
                .map { snapshot ->
                    if (!snapshot.exists()) {
                        null
                    } else {
                        snapshot.toObject(
                            UserSaveProfile::class.java,
                            DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                        )
                    }
                }
                .catch { error ->
                    val firestoreError = generateSequence(error) { it.cause }
                        .filterIsInstance<FirebaseFirestoreException>()
                        .firstOrNull()
                    if (firestoreError == null && error is CancellationException) throw error
                    val exceptionToLog = firestoreError ?: (error as? Exception)
                    if (exceptionToLog != null && auth.currentUser?.uid == uid) {
                        handleFirestoreError(exceptionToLog, OperationType.GET, docPath)
                    }
                    throw error
                }
        )
    }

    suspend fun loadUserProfile(): Result<UserSaveProfile?> {
        var docPath = "users/unauthenticated"
        return try {
            val uid = requireUserId()
            docPath = "users/$uid"
            val snap = db.collection("users").document(uid).get().await()
            val profile = if (snap.exists()) {
                snap.toObject(
                    UserSaveProfile::class.java,
                    DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
                )
            } else {
                null
            }
            Result.success(profile)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.GET, docPath)
            Result.failure(e)
        }
    }

    suspend fun saveUserProfileFromJson(rawJson: String): Result<UserSaveProfile> {
        var docPath = "users/unauthenticated"
        var opType = OperationType.WRITE
        return try {
            val uid = requireUserId()
            val displayNameFallback = auth.currentUser?.displayName
            docPath = "users/$uid"
            val docRef = db.collection("users").document(uid)
            val existingSnap = docRef.get().await()
            val mutableFields = CloudSaveMapper.buildMutableFieldsFromJson(rawJson, displayNameFallback)

            if (existingSnap.exists()) {
                opType = OperationType.UPDATE
                docRef.update(mutableFields).await()
            } else {
                opType = OperationType.CREATE
                val createPayload = CloudSaveMapper.toCreatePayload(uid, mutableFields)
                docRef.set(createPayload).await()
            }

            val updatedSnap = docRef.get().await()
            val saved = updatedSnap.toObject(
                UserSaveProfile::class.java,
                DocumentSnapshot.ServerTimestampBehavior.ESTIMATE
            ) ?: UserSaveProfile(userId = uid)
            Result.success(saved)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, opType, docPath)
            Result.failure(e)
        }
    }
}
