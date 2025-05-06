package com.example.craftpro.data.local.model

import androidx.room.Entity
import androidx.room.PrimaryKey
import com.example.craftpro.domain.model.Estimate
import java.util.Date

// Data class representing the Estimate table in Room database
@Entity(tableName = "estimates")
data class EstimateEntity(
    @PrimaryKey val id: String,
    val clientName: String?,
    val description: String?,
    val total: Double?,
    val status: String?,
    val createdAt: Long? // Store timestamp as Long
    // Add other fields as needed
) {
    // Mapper to convert Room Entity to Domain model
    fun toDomain(): Estimate {
        return Estimate(
            id = this.id,
            clientName = this.clientName,
            description = this.description,
            total = this.total,
            status = this.status,
            createdAt = this.createdAt?.let { Date(it) } // Convert Long back to Date
        )
    }
}
