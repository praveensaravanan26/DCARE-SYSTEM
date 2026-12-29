package com.dcare.service;

import com.dcare.dto.AnalyticsSummaryDTO;
import com.dcare.model.Claim;
import com.dcare.model.ClaimStatus;
import com.dcare.model.RiskLevel;
import com.dcare.repository.ClaimRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.io.File;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
public class AnalyticsService {

    private static final Logger log = LoggerFactory.getLogger(AnalyticsService.class);
    private static final String ANALYTICS_CACHE_KEY = "dcare:analytics:dashboard:v1";

    private final ClaimRepository claimRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${dcare.models.dir:../models}")
    private String modelsDir;

    public AnalyticsService(ClaimRepository claimRepository,
                            RedisTemplate<String, Object> redisTemplate) {
        this.claimRepository = claimRepository;
        this.redisTemplate = redisTemplate;
    }

    public void evictAnalyticsCache() {
        try {
            redisTemplate.delete(ANALYTICS_CACHE_KEY);
        } catch (Exception e) {
            log.debug("Redis unavailable during analytics cache eviction: {}", e.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    public AnalyticsSummaryDTO getAnalyticsSummary() {
        // 1. Check Redis cache first (graceful fallback if Redis is down)
        try {
            Object cached = redisTemplate.opsForValue().get(ANALYTICS_CACHE_KEY);
            if (cached instanceof String cachedJson && !cachedJson.isBlank()) {
                return objectMapper.readValue(cachedJson, AnalyticsSummaryDTO.class);
            }
        } catch (Exception e) {
            log.debug("Redis cache miss/unavailable for analytics: {}", e.getMessage());
        }

        List<Claim> allClaims = claimRepository.findAll();
        long totalClaims = allClaims.size();

        long claimsProcessed = allClaims.stream()
                .filter(c -> c.getStatus() == ClaimStatus.APPROVED || c.getStatus() == ClaimStatus.REJECTED || c.getStatus() == ClaimStatus.CLOSED)
                .count();

        long claimsPending = allClaims.stream()
                .filter(c -> c.getStatus() == ClaimStatus.DRAFT || c.getStatus() == ClaimStatus.SUBMITTED || c.getStatus() == ClaimStatus.DOCUMENT_PROCESSING)
                .count();

        long claimsRequiringReview = allClaims.stream()
                .filter(c -> c.getStatus() == ClaimStatus.VALIDATION_REQUIRED || c.getStatus() == ClaimStatus.RISK_ASSESSED || c.getStatus() == ClaimStatus.ENHANCED_REVIEW || c.getStatus() == ClaimStatus.INVESTIGATION)
                .count();

        long highRiskClaims = allClaims.stream()
                .filter(c -> c.getRiskLevel() == RiskLevel.HIGH || c.getRiskLevel() == RiskLevel.CRITICAL)
                .count();

        BigDecimal totalVolume = allClaims.stream()
                .map(Claim::getClaimedAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal avgRisk = totalClaims > 0
                ? allClaims.stream().map(Claim::getRiskScore).reduce(BigDecimal.ZERO, BigDecimal::add).divide(BigDecimal.valueOf(totalClaims), 1, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        Map<String, Long> statusDist = new HashMap<>();
        for (ClaimStatus s : ClaimStatus.values()) {
            statusDist.put(s.name(), claimRepository.countByStatus(s));
        }

        Map<String, Long> riskDist = new HashMap<>();
        for (RiskLevel r : RiskLevel.values()) {
            riskDist.put(r.name(), claimRepository.countByRiskLevel(r));
        }

        Map<String, Object> modelMetrics = loadModelMetrics();

        AnalyticsSummaryDTO summary = AnalyticsSummaryDTO.builder()
                .totalClaims(totalClaims)
                .claimsProcessed(claimsProcessed)
                .claimsPending(claimsPending)
                .claimsRequiringReview(claimsRequiringReview)
                .highRiskClaims(highRiskClaims)
                .totalClaimedVolume(totalVolume)
                .averageRiskScore(avgRisk)
                .statusDistribution(statusDist)
                .riskLevelDistribution(riskDist)
                .modelMetrics(modelMetrics)
                .build();

        // 2. Store in Redis for 60 seconds
        try {
            String json = objectMapper.writeValueAsString(summary);
            redisTemplate.opsForValue().set(ANALYTICS_CACHE_KEY, json, 60, TimeUnit.SECONDS);
        } catch (Exception e) {
            log.debug("Redis unavailable while caching analytics summary: {}", e.getMessage());
        }

        return summary;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> loadModelMetrics() {
        List<File> candidates = List.of(
                new File(modelsDir, "model_metrics.json"),
                new File("models/model_metrics.json"),
                new File("../models/model_metrics.json")
        );
        for (File f : candidates) {
            if (f.exists() && f.isFile()) {
                try {
                    return objectMapper.readValue(f, Map.class);
                } catch (Exception e) {
                    log.warn("Failed to parse {}: {}", f.getAbsolutePath(), e.getMessage());
                }
            }
        }
        log.warn("model_metrics.json not found in configured models directory: {}", modelsDir);
        return new HashMap<>();
    }
}
