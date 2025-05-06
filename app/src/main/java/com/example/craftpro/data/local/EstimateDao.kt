package com.example.craftpro.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.example.craftpro.data.local.model.EstimateEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface EstimateDao {

    // Get all estimates as a Flow for reactive updates
    @Query("SELECT * FROM estimates ORDER BY createdAt DESC")
    fun getEstimates(): Flow<List<EstimateEntity>>

    // Insert a list of estimates, replace on conflict
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(estimates: List<EstimateEntity>)

    // Get a single estimate by ID (optional)
    @Query("SELECT * FROM estimates WHERE id = :id")
    suspend fun getEstimateById(id: String): EstimateEntity?

    // Clear all estimates (optional)
    @Query("DELETE FROM estimates")
    suspend fun clearAll()
}
