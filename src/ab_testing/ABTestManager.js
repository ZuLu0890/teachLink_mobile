import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';

/**
 * A/B Testing Framework for Mobile Apps
 * Supports feature flags, variant assignment, and metrics tracking
 */
class ABTestManager {
  constructor() {
    this.experiments = new Map();
    this.userVariants = new Map();
    this.metrics = new Map();
    this.isInitialized = false;
    this.userId = null;
  }

  /**
   * Initialize the A/B testing framework
   */
  async initialize() {
    try {
      this.userId = await this.getUserId();
      await this.loadSavedVariants();
      await this.loadMetrics();
      this.isInitialized = true;
      console.log('[ABTestManager] Initialized successfully');
    } catch (error) {
      console.error('[ABTestManager] Initialization error:', error);
    }
  }

  /**
   * Get or generate user ID for consistent variant assignment
   */
  async getUserId() {
    try {
      let userId = await AsyncStorage.getItem('ab_testing_user_id');
      if (!userId) {
        userId = DeviceInfo.getUniqueId();
        await AsyncStorage.setItem('ab_testing_user_id', userId);
      }
      return userId;
    } catch (error) {
      console.error('[ABTestManager] Error getting user ID:', error);
      return 'anonymous_user';
    }
  }

  /**
   * Register a new A/B test experiment
   * @param {Object} config - Experiment configuration
   * @param {string} config.name - Unique experiment name
   * @param {Array} config.variants - Array of variant configurations
   * @param {number} config.trafficAllocation - Percentage of users to include (0-100)
   * @param {string} config.targetMetric - Primary metric to optimize
   */
  registerExperiment(config) {
    if (!config.name || !config.variants || config.variants.length === 0) {
      throw new Error('Invalid experiment configuration');
    }

    this.experiments.set(config.name, {
      name: config.name,
      variants: config.variants,
      trafficAllocation: config.trafficAllocation || 100,
      targetMetric: config.targetMetric || 'conversion',
      isActive: true,
      startDate: new Date().toISOString()
    });

    console.log(`[ABTestManager] Registered experiment: ${config.name}`);
  }

  /**
   * Get the variant assigned to a user for a specific experiment
   * @param {string} experimentName - Name of the experiment
   * @returns {Object|null} Assigned variant or null if user not in experiment
   */
  getVariant(experimentName) {
    if (!this.isInitialized) {
      console.warn('[ABTestManager] Not initialized. Call initialize() first.');
      return null;
    }

    const experiment = this.experiments.get(experimentName);
    if (!experiment || !experiment.isActive) {
      return null;
    }

    // Check if user already has an assigned variant
    if (this.userVariants.has(experimentName)) {
      const variantName = this.userVariants.get(experimentName);
      return experiment.variants.find(v => v.name === variantName) || null;
    }

    // Check if user should be included in the experiment
    if (!this.isUserInExperiment(experiment)) {
      return null;
    }

    // Assign variant using consistent hashing
    const variant = this.assignVariant(experiment);
    this.userVariants.set(experimentName, variant.name);
    this.saveVariantAssignment(experimentName, variant.name);
    
    return variant;
  }

  /**
   * Determine if user should be included in experiment based on traffic allocation
   */
  isUserInExperiment(experiment) {
    const hash = this.hashCode(this.userId + experiment.name);
    const threshold = (experiment.trafficAllocation / 100) * 1000;
    return Math.abs(hash) % 1000 < threshold;
  }

  /**
   * Assign a variant to the user using weighted random selection
   */
  assignVariant(experiment) {
    const hash = this.hashCode(this.userId + experiment.name);
    const totalWeight = experiment.variants.reduce((sum, v) => sum + (v.weight || 1), 0);
    let cumulativeWeight = 0;
    const randomValue = Math.abs(hash) % totalWeight;

    for (const variant of experiment.variants) {
      cumulativeWeight += variant.weight || 1;
      if (randomValue < cumulativeWeight) {
        return variant;
      }
    }

    return experiment.variants[0]; // Default to first variant
  }

  /**
   * Track a metric for the current variant
   * @param {string} experimentName - Name of the experiment
   * @param {string} metricName - Name of the metric to track
   * @param {number} value - Metric value (default: 1 for counter metrics)
   */
  trackMetric(experimentName, metricName, value = 1) {
    if (!this.isInitialized) {
      console.warn('[ABTestManager] Not initialized. Call initialize() first.');
      return;
    }

    const variantName = this.userVariants.get(experimentName);
    if (!variantName) {
      console.warn(`[ABTestManager] No variant assigned for ${experimentName}`);
      return;
    }

    const key = `${experimentName}_${variantName}_${metricName}`;
    const currentData = this.metrics.get(key) || { count: 0, sum: 0, values: [] };
    
    currentData.count += 1;
    currentData.sum += value;
    currentData.values.push({
      value,
      timestamp: new Date().toISOString(),
      userId: this.userId
    });

    this.metrics.set(key, currentData);
    this.saveMetrics();

    console.log(`[ABTestManager] Tracked metric: ${metricName}=${value} for ${experimentName}:${variantName}`);
  }

  /**
   * Get experimental results with statistical analysis
   * @param {string} experimentName - Name of the experiment
   * @returns {Object} Experimental results with statistical significance
   */
  getResults(experimentName) {
    const experiment = this.experiments.get(experimentName);
    if (!experiment) {
      return null;
    }

    const results = {
      experimentName,
      variants: [],
      startDate: experiment.startDate,
      totalParticipants: 0
    };

    for (const variant of experiment.variants) {
      const variantData = this.getVariantData(experimentName, variant.name);
      if (variantData) {
        results.variants.push({
          name: variant.name,
          ...variantData
        });
        results.totalParticipants += variantData.participantCount;
      }
    }

    // Calculate statistical significance
    if (results.variants.length >= 2) {
      results.statisticalAnalysis = this.calculateStatisticalSignificance(results.variants);
    }

    return results;
  }

  /**
   * Get data for a specific variant
   */
  getVariantData(experimentName, variantName) {
    const key = `${experimentName}_${variantName}`;
    let participantCount = 0;
    let metricData = {};

    // Collect all metrics for this variant
    for (const [metricKey, data] of this.metrics) {
      if (metricKey.startsWith(`${experimentName}_${variantName}_`)) {
        const metricName = metricKey.replace(`${experimentName}_${variantName}_`, '');
        metricData[metricName] = {
          count: data.count,
          sum: data.sum,
          average: data.count > 0 ? data.sum / data.count : 0,
          values: data.values
        };
        participantCount = Math.max(participantCount, data.values.length);
      }
    }

    if (Object.keys(metricData).length === 0) {
      return null;
    }

    return {
      participantCount,
      metrics: metricData
    };
  }

  /**
   * Calculate statistical significance using t-test
   */
  calculateStatisticalSignificance(variants) {
    if (variants.length < 2) return null;

    const analysis = {
      test: 'two_sample_t_test',
      comparisons: [],
      isSignificant: false
    };

    // Compare each variant with the control (first variant)
    const control = variants[0];
    for (let i = 1; i < variants.length; i++) {
      const treatment = variants[i];
      const comparison = this.compareVariants(control, treatment);
      analysis.comparisons.push(comparison);
    }

    // Check if any comparison is statistically significant
    analysis.isSignificant = analysis.comparisons.some(
      c => c.pValue < 0.05 && c.effectSize !== 'negligible'
    );

    return analysis;
  }

  /**
   * Compare two variants using statistical methods
   */
  compareVariants(control, treatment) {
    // Get conversion rates or primary metric
    const controlMetric = control.metrics.conversion || Object.values(control.metrics)[0];
    const treatmentMetric = treatment.metrics.conversion || Object.values(treatment.metrics)[0];

    if (!controlMetric || !treatmentMetric) {
      return { error: 'Insufficient data' };
    }

    const controlRate = controlMetric.average;
    const treatmentRate = treatmentMetric.average;
    const controlCount = control.participantCount;
    const treatmentCount = treatment.participantCount;

    // Calculate p-value (simplified t-test approximation)
    const pooledStdErr = Math.sqrt(
      (controlRate * (1 - controlRate) / controlCount) +
      (treatmentRate * (1 - treatmentRate) / treatmentCount)
    );
    const zScore = Math.abs(treatmentRate - controlRate) / pooledStdErr;
    const pValue = 2 * (1 - this.normalCDF(zScore));

    // Calculate effect size (Cohen's h for proportions)
    const effectSize = 2 * Math.asin(Math.sqrt(treatmentRate)) - 2 * Math.asin(Math.sqrt(controlRate));
    const effectSizeInterpretation = Math.abs(effectSize) < 0.2 ? 'negligible' :
                                     Math.abs(effectSize) < 0.5 ? 'small' :
                                     Math.abs(effectSize) < 0.8 ? 'medium' : 'large';

    // Calculate relative improvement
    const relativeImprovement = controlRate > 0 
      ? ((treatmentRate - controlRate) / controlRate) * 100 
      : 0;

    return {
      control: { rate: controlRate, count: controlCount },
      treatment: { rate: treatmentRate, count: treatmentCount },
      relativeImprovement: relativeImprovement.toFixed(2),
      pValue: pValue.toFixed(4),
      effectSize: effectSizeInterpretation,
      isSignificant: pValue < 0.05
    };
  }

  /**
   * Normal cumulative distribution function for p-value calculation
   */
  normalCDF(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x >= 0 ? 1 - p : p;
  }

  /**
   * Hash function for consistent variant assignment
   */
  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return hash;
  }

  /**
   * Save variant assignment to persistent storage
   */
  async saveVariantAssignment(experimentName, variantName) {
    try {
      const assignments = await this.getSavedVariants();
      assignments[experimentName] = variantName;
      await AsyncStorage.setItem('ab_testing_variants', JSON.stringify(assignments));
    } catch (error) {
      console.error('[ABTestManager] Error saving variant assignment:', error);
    }
  }

  /**
   * Load saved variants from persistent storage
   */
  async loadSavedVariants() {
    try {
      const saved = await this.getSavedVariants();
      for (const [experimentName, variantName] of Object.entries(saved)) {
        this.userVariants.set(experimentName, variantName);
      }
    } catch (error) {
      console.error('[ABTestManager] Error loading saved variants:', error);
    }
  }

  /**
   * Get saved variants from storage
   */
  async getSavedVariants() {
    try {
      const saved = await AsyncStorage.getItem('ab_testing_variants');
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      return {};
    }
  }

  /**
   * Save metrics to persistent storage
   */
  async saveMetrics() {
    try {
      const metricsObj = {};
      for (const [key, data] of this.metrics) {
        metricsObj[key] = data;
      }
      await AsyncStorage.setItem('ab_testing_metrics', JSON.stringify(metricsObj));
    } catch (error) {
      console.error('[ABTestManager] Error saving metrics:', error);
    }
  }

  /**
   * Load metrics from persistent storage
   */
  async loadMetrics() {
    try {
      const saved = await AsyncStorage.getItem('ab_testing_metrics');
      if (saved) {
        const metricsObj = JSON.parse(saved);
        for (const [key, data] of Object.entries(metricsObj)) {
          this.metrics.set(key, data);
        }
      }
    } catch (error) {
      console.error('[ABTestManager] Error loading metrics:', error);
    }
  }

  /**
   * Reset all data (useful for testing)
   */
  async reset() {
    this.experiments.clear();
    this.userVariants.clear();
    this.metrics.clear();
    await AsyncStorage.removeItem('ab_testing_variants');
    await AsyncStorage.removeItem('ab_testing_metrics');
    console.log('[ABTestManager] Reset all data');
  }

  /**
   * Get current user info (useful for debugging)
   */
  getUserInfo() {
    return {
      userId: this.userId,
      assignedVariants: Object.fromEntries(this.userVariants),
      totalMetrics: this.metrics.size
    };
  }
}

// Singleton instance
const abTestManager = new ABTestManager();

export default abTestManager;