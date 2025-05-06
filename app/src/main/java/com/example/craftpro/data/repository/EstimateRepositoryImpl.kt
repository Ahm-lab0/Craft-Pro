package com.example.craftpro.data.repository

import com.example.craftpro.data.local.EstimateDao
import com.example.craftpro.data.remote.model.NetworkEstimate
import com.example.craftpro.domain.model.Estimate
import com.example.craftpro.domain.repository.EstimateRepository
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.ListenerRegistration
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

@Singleton // Mark as Singleton if using Hilt/Dagger
class EstimateRepositoryImpl @Inject constructor(
    private val firestore: FirebaseFirestore, // Inject Firestore instance
    private val estimateDao: EstimateDao // Inject Room DAO instance
) : EstimateRepository {

    override fun getEstimates(): Flow<List<Estimate>> = callbackFlow {
        // TODO: Get the current user ID (e.g., from Firebase Auth)
        val userId = "USER_ID_PLACEHOLDER" // Replace with actual user ID logic
        if (userId == "USER_ID_PLACEHOLDER") {
             // Handle case where user is not logged in or ID is unavailable
             println("User ID not available, emitting empty list.")
             trySend(emptyList()) // Send empty list if no user
             close(IllegalStateException("User not authenticated")) // Close flow with error
             return@callbackFlow
        }

        val estimatesCollection = firestore.collection("users").document(userId).collection("estimates")
        var listenerRegistration: ListenerRegistration? = null

        // First, emit the cached data from Room (optional, for faster initial load)
        // Note: This requires running Room queries off the main thread if not using Flow directly from DAO
        // For simplicity with Flow, we can let the listener handle the initial data load.
        // If direct Flow from DAO is possible:
        // launch {
        //     estimateDao.getEstimates().collect { entities ->
        //          trySend(entities.map { it.toDomain() }) // Emit cached data first
        //     }
        // }

        try {
            listenerRegistration = estimatesCollection
                .orderBy("createdAt", com.google.firebase.firestore.Query.Direction.DESCENDING) // Example ordering
                .addSnapshotListener { snapshot, error ->
                    if (error != null) {
                        println("Firestore listener error: $error")
                        close(error) // Close the flow with the error
                        return@addSnapshotListener
                    }

                    if (snapshot != null) {
                        // Map Firestore documents to NetworkEstimate, then to Domain model
                        val networkEstimates = snapshot.toObjects(NetworkEstimate::class.java)
                        val domainEstimates = snapshot.documents.mapNotNull { doc ->
                            // Ensure you handle potential deserialization issues
                            doc.toObject(NetworkEstimate::class.java)?.toDomain(doc.id)
                        }

                        println("Firestore listener received ${domainEstimates.size} estimates.")
                        // Send the latest data from Firestore to the collector
                        trySend(domainEstimates).isSuccess // Use isSuccess to check if send was successful

                        // Update the local Room database in the background
                        // Needs a CoroutineScope to launch suspend functions
                        // For simplicity, launching in the callbackFlow's scope (check implications)
                        launch {
                             try {
                                estimateDao.insertAll(domainEstimates.map { it.toEntity() })
                                println("Updated Room database with ${domainEstimates.size} estimates.")
                             } catch (dbError: Exception) {
                                 println("Error updating Room database: $dbError")
                                 // Decide how to handle DB errors (e.g., log, maybe close flow)
                             }
                        }
                    } else {
                        println("Firestore snapshot is null.")
                         trySend(emptyList()) // Send empty list if snapshot is null
                    }
                }
        } catch (e: Exception) {
             println("Error attaching Firestore listener: $e")
             close(e) // Close flow on listener setup error
        }


        // This is called when the Flow collector cancels collecting
        awaitClose {
            println("Closing Firestore listener.")
            listenerRegistration?.remove() // Remove the listener to prevent memory leaks
        }
    }

    // Implement other optional methods (getEstimateById, saveEstimate, etc.) here
    // For saveEstimate, you'd typically write to Firestore first, then potentially update Room.
}
