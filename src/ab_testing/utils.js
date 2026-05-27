/**
 * Utility functions for A/B testing framework
 */

/**
 * Calculate sample size needed for A/B test
 * @param {number} baselineRate - Current conversion rate (0-1)
 * @param {number} minimumDetectableEffect - Minimum effect to detect (0-1)
 * @param {number} confidenceLevel - Confidence level (0-1, default 0.95)
 * @param {number} power - Statistical power (0-1, default 0.8)
 * @returns {number} Required sample size per variant
 */
export function calculateSampleSize(baselineRate, minimumDetectableEffect, confidenceLevel = 0.95, power = 0.8) {
  const alpha = 1 - confidenceLevel;
  const beta = 1 - power;
  
  // Z-scores for normal distribution
  const zAlpha = getZScore(1 - alpha / 2);
  const zBeta = getZScore(power);
  
  const p1 = baselineRate;
  const p2 = baselineRate + minimumDetectableEffect;
  const pBar = (p1 + p2) / 2;
  
  const numerator = Math.pow(zAlpha * Math.sqrt(2 * pBar * (1 - pBar)) + zBeta * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2);
  const denominator = Math.pow(p2 - p1, 2);
  
  return Math.ceil(numerator / denominator);
}

/**
 * Get Z-score for given probability
 */
function getZScore(probability) {
  // Approximation of inverse normal CDF
  if (probability <= 0) return -4;
  if (probability >= 1) return 4;
  
  const a = [-3.969683028665376e+01, 2.209460984245205e+02,
             -2.759285104469687e+02, 1.383577518672690e+02,
             -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02,
             -1.556989798598866e+02, 6.680131188771972e+01,
             -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01,
             -2.400758277161838e+00, -2.549732539343734e+00,
              4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01,
             2.445134137142996e+00, 3.754408661907416e+00];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q, r;

  if (probability < pLow) {
    q = Math.sqrt(-2 * Math.log(probability));
    return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
           ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  } else if (probability <= pHigh) {
    q = probability - 0.5;
    r = q * q;
    return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q /
           (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - probability));
    return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) /
            ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  }
}

/**
 * Calculate confidence interval for proportion
 * @param {number} proportion - Sample proportion
 * @param {number} sampleSize - Sample size
 * @param {number} confidenceLevel - Confidence level (0-1, default 0.95)
 * @returns {Object} Confidence interval bounds
 */
export function calculateConfidenceInterval(proportion, sampleSize, confidenceLevel = 0.95) {
  const alpha = 1 - confidenceLevel;
  const zScore = getZScore(1 - alpha / 2);
  const standardError = Math.sqrt((proportion * (1 - proportion)) / sampleSize);
  const marginOfError = zScore * standardError;
  
  return {
    lower: Math.max(0, proportion - marginOfError),
    upper: Math.min(1, proportion + marginOfError),
    marginOfError: marginOfError
  };
}

/**
 * Calculate required duration for A/B test
 * @param {number} requiredSampleSize - Sample size needed per variant
 * @param {number} dailyTraffic - Daily users/visits
 * @param {number} trafficAllocation - Traffic allocation percentage (0-100)
 * @returns {Object} Duration information
 */
export function calculateTestDuration(requiredSampleSize, dailyTraffic, trafficAllocation = 100) {
  const dailyUsersInTest = (dailyTraffic * trafficAllocation) / 100;
  const variants = 2; // Assuming 2 variants by default
  const usersPerVariant = dailyUsersInTest / variants;
  const daysNeeded = Math.ceil(requiredSampleSize / usersPerVariant);
  
  return {
    daysNeeded,
    weeksNeeded: Math.ceil(daysNeeded / 7),
    usersPerDay: usersPerVariant,
    totalUsersNeeded: requiredSampleSize * variants
  };
}

/**
 * Format experiment results for display
 * @param {Object} results - Raw results from ABTestManager.getResults()
 * @returns {Object} Formatted results
 */
export function formatResults(results) {
  if (!results) return null;
  
  return {
    experimentName: results.experimentName,
    totalParticipants: results.totalParticipants,
    startDate: results.startDate,
    variants: results.variants.map(variant => ({
      name: variant.name,
      participants: variant.participantCount,
      metrics: Object.entries(variant.metrics).map(([metricName, data]) => ({
        name: metricName,
        count: data.count,
        average: data.average.toFixed(2),
        sum: data.sum
      }))
    })),
    statisticalAnalysis: results.statisticalAnalysis ? {
      isSignificant: results.statisticalAnalysis.isSignificant,
      testType: results.statisticalAnalysis.test,
      comparisons: results.statisticalAnalysis.comparisons?.map(comp => ({
        vsControl: comp.treatment?.name || 'unknown',
        relativeImprovement: comp.relativeImprovement + '%',
        pValue: comp.pValue,
        effectSize: comp.effectSize,
        isSignificant: comp.isSignificant
      }))
    } : null
  };
}

/**
 * Export experiment data to CSV format
 * @param {Object} results - Results from ABTestManager.getResults()
 * @returns {string} CSV formatted string
 */
export function exportToCSV(results) {
  if (!results) return '';
  
  let csv = 'Experiment,Variant,Metric,Count,Sum,Average\n';
  
  for (const variant of results.variants) {
    for (const [metricName, data] of Object.entries(variant.metrics)) {
      csv += `${results.experimentName},${variant.name},${metricName},${data.count},${data.sum},${data.average.toFixed(4)}\n`;
    }
  }
  
  return csv;
}

/**
 * Validate experiment configuration
 * @param {Object} config - Experiment configuration
 * @returns {Object} Validation result
 */
export function validateExperimentConfig(config) {
  const errors = [];
  const warnings = [];
  
  if (!config.name) {
    errors.push('Experiment name is required');
  } else if (!/^[a-zA-Z0-9_]+$/.test(config.name)) {
    errors.push('Experiment name must contain only letters, numbers, and underscores');
  }
  
  if (!config.variants || !Array.isArray(config.variants) || config.variants.length === 0) {
    errors.push('At least one variant is required');
  } else {
    const variantNames = new Set();
    for (const variant of config.variants) {
      if (!variant.name) {
        errors.push('All variants must have a name');
      }
      if (variantNames.has(variant.name)) {
        errors.push(`Duplicate variant name: ${variant.name}`);
      }
      variantNames.add(variant.name);
      
      if (variant.weight !== undefined && (typeof variant.weight !== 'number' || variant.weight <= 0)) {
        errors.push(`Variant weight must be a positive number: ${variant.name}`);
      }
    }
  }
  
  if (config.trafficAllocation !== undefined) {
    if (typeof config.trafficAllocation !== 'number' || config.trafficAllocation < 0 || config.trafficAllocation > 100) {
      errors.push('Traffic allocation must be between 0 and 100');
    }
  }
  
  // Check if total weight is reasonable
  if (config.variants) {
    const totalWeight = config.variants.reduce((sum, v) => sum + (v.weight || 1), 0);
    if (totalWeight > 1000) {
      warnings.push('Total variant weight is very large. Consider smaller values.');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Calculate experiment progress
 * @param {Object} results - Current results
 * @param {number} targetSampleSize - Target sample size per variant
 * @returns {Object} Progress information
 */
export function calculateProgress(results, targetSampleSize) {
  if (!results || !results.variants) return null;
  
  const variantProgress = results.variants.map(variant => ({
    name: variant.name,
    current: variant.participantCount,
    target: targetSampleSize,
    percentage: Math.min(100, (variant.participantCount / targetSampleSize) * 100)
  }));
  
  const avgPercentage = variantProgress.reduce((sum, v) => sum + v.percentage, 0) / variantProgress.length;
  
  return {
    overallPercentage: avgPercentage,
    isComplete: avgPercentage >= 100,
    variants: variantProgress,
    estimatedDaysRemaining: calculateEstimatedDaysRemaining(avgPercentage, targetSampleSize)
  };
}

/**
 * Estimate days remaining to reach target sample size
 */
function calculateEstimatedDaysRemaining(currentPercentage, targetSampleSize) {
  if (currentPercentage >= 100) return 0;
  
  // Simple linear estimate (can be improved with actual growth data)
  const remainingPercentage = 100 - currentPercentage;
  // Assume 5% growth per day as baseline
  return Math.ceil(remainingPercentage / 5);
}

/**
 * Check if experiment should be stopped early
 * @param {Object} results - Current results
 * @param {Object} criteria - Stopping criteria
 * @returns {Object} Stopping recommendation
 */
export function checkStoppingCriteria(results, criteria = {}) {
  if (!results || !results.statisticalAnalysis) {
    return { shouldStop: false, reason: 'Insufficient data' };
  }
  
  const minSampleSize = criteria.minSampleSize || 100;
  const maxDays = criteria.maxDays || 30;
  const significanceThreshold = criteria.significanceThreshold || 0.05;
  
  // Check if minimum sample size reached
  const totalParticipants = results.totalParticipants;
  if (totalParticipants < minSampleSize) {
    return { shouldStop: false, reason: 'Minimum sample size not reached' };
  }
  
  // Check for statistical significance
  if (results.statisticalAnalysis.isSignificant) {
    const pValue = Math.min(...results.statisticalAnalysis.comparisons.map(c => parseFloat(c.pValue)));
    if (pValue < significanceThreshold) {
      return { shouldStop: true, reason: 'Statistical significance reached', pValue };
    }
  }
  
  // Check max duration (would need start date)
  // This is a simplified check
  const daysSinceStart = criteria.daysSinceStart || 0;
  if (daysSinceStart >= maxDays) {
    return { shouldStop: true, reason: 'Maximum duration reached' };
  }
  
  // Check for harm (negative impact)
  if (criteria.guardrailMetric && results.variants) {
    const control = results.variants[0];
    const treatment = results.variants[1];
    if (control && treatment) {
      const controlMetric = control.metrics[criteria.guardrailMetric];
      const treatmentMetric = treatment.metrics[criteria.guardrailMetric];
      if (controlMetric && treatmentMetric) {
        const negativeImpact = (treatmentMetric.average - controlMetric.average) / controlMetric.average;
        if (negativeImpact < -0.2) { // More than 20% negative impact
          return { shouldStop: true, reason: 'Negative impact detected', impact: negativeImpact };
        }
      }
    }
  }
  
  return { shouldStop: false, reason: 'Continue running' };
}