package com.example.craftpro.domain.model

import com.example.craftpro.data.local.model.EstimateEntity
import java.util.Date

// Domain model - used in UseCases and ViewModels
data class Estimate(
    val id: String,
    val clientName: String?,
    val description: String?,
    val total: Double?,
    val status: String?,
    val createdAt: Date?
    // Add other relevant fields consistent with Firestore and UI needs
) {
    // Mapper to convert Domain model to Room Entity
    fun toEntity(): EstimateEntity {
        return EstimateEntity(
            id = this.id,
            clientName = this.clientName,
            description = this.description,
            total = this.total,
            status = this.status,
            createdAt = this.createdAt?.time ?: 0L // Store timestamp as Long
        )
    }
}
