package com.example.craftpro.data.remote.model

import com.example.craftpro.domain.model.Estimate
import com.google.firebase.Timestamp // Import Firestore Timestamp
import java.util.Date

// Data class matching Firestore document structure
// Needs default values for Firestore deserialization
data class NetworkEstimate(
    val clientName: String? = null,
    val description: String? = null,
    val total: Double? = null,
    val status: String? = null,
    val createdAt: Timestamp? = null // Use Firestore Timestamp
    // Add other fields matching Firestore exactly
) {
    // Mapper to convert Network model to Domain model
    // Assumes Firestore document ID is handled separately (e.g., in the repository)
    fun toDomain(id: String): Estimate {
        return Estimate(
            id = id, // Pass the ID from the DocumentSnapshot
            clientName = this.clientName,
            description = this.description,
            total = this.total,
            status = this.status,
            createdAt = this.createdAt?.toDate() // Convert Firestore Timestamp to Date
        )
    }
}
