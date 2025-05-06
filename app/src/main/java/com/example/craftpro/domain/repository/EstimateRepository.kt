package com.example.craftpro.domain.repository

import com.example.craftpro.domain.model.Estimate
import kotlinx.coroutines.flow.Flow

// Interface defining the contract for accessing estimate data
interface EstimateRepository {

    /**
     * Retrieves a Flow of the list of estimates.
     * This Flow will emit updates whenever the underlying data changes
     * either locally or from Firestore.
     */
    fun getEstimates(): Flow<List<Estimate>>

    /**
     * Retrieves a single estimate by its ID.
     * (Optional method, implement if needed)
     */
    // suspend fun getEstimateById(id: String): Estimate?

    /**
     * Adds a new estimate or updates an existing one.
     * (Optional method, implement if needed for creating/updating)
     */
    // suspend fun saveEstimate(estimate: Estimate)

    /**
      * Forces a refresh of estimates from the remote source.
      * (Optional method, implement if manual refresh is needed)
      */
    // suspend fun refreshEstimates()
}
