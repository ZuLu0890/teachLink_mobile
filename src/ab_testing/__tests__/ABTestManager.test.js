/**
 * Tests for A/B Testing Framework
 */

import abTestManager from '../ABTestManager';

// Mock AsyncStorage for testing
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn()
}));

// Mock DeviceInfo
jest.mock('react-native-device-info', () => ({
  getUniqueId: jest.fn(() => 'test-device-123')
}));

describe('ABTestManager', () => {
  beforeEach(async () => {
    await abTestManager.reset();
    await abTestManager.initialize();
  });

  afterEach(async () => {
    await abTestManager.reset();
  });

  describe('Initialization', () => {
    test('should initialize successfully', async () => {
      expect(abTestManager.isInitialized).toBe(true);
      expect(abTestManager.userId).toBe('test-device-123');
    });
  });

  describe('Experiment Registration', () => {
    test('should register experiment successfully', () => {
      abTestManager.registerExperiment({
        name: 'test_experiment',
        variants: [
          { name: 'control', config: { value: 'A' }, weight: 1 },
          { name: 'treatment', config: { value: 'B' }, weight: 1 }
        ],
        trafficAllocation: 100,
        targetMetric: 'conversion'
      });

      expect(abTestManager.experiments.has('test_experiment')).toBe(true);
    });

    test('should throw error for invalid experiment config', () => {
      expect(() => {
        abTestManager.registerExperiment({
          name: 'invalid_experiment'
          // Missing variants
        });
      }).toThrow();
    });
  });

  describe('Variant Assignment', () => {
    beforeEach(() => {
      abTestManager.registerExperiment({
        name: 'variant_test',
        variants: [
          { name: 'control', config: { value: 'A' }, weight: 1 },
          { name: 'treatment', config: { value: 'B' }, weight: 1 }
        ],
        trafficAllocation: 100
      });
    });

    test('should assign variant to user', () => {
      const variant = abTestManager.getVariant('variant_test');
      expect(variant).toBeDefined();
      expect(['control', 'treatment']).toContain(variant.name);
    });

    test('should return same variant on subsequent calls', () => {
      const variant1 = abTestManager.getVariant('variant_test');
      const variant2 = abTestManager.getVariant('variant_test');
      expect(variant1.name).toBe(variant2.name);
    });

    test('should respect traffic allocation', () => {
      abTestManager.registerExperiment({
        name: 'traffic_test',
        variants: [
          { name: 'control', weight: 1 },
          { name: 'treatment', weight: 1 }
        ],
        trafficAllocation: 0 // 0% traffic
      });

      const variant = abTestManager.getVariant('traffic_test');
      expect(variant).toBeNull();
    });
  });

  describe('Metrics Tracking', () => {
    beforeEach(() => {
      abTestManager.registerExperiment({
        name: 'metrics_test',
        variants: [
          { name: 'control', weight: 1 },
          { name: 'treatment', weight: 1 }
        ],
        trafficAllocation: 100
      });
      abTestManager.getVariant('metrics_test');
    });

    test('should track metrics successfully', () => {
      abTestManager.trackMetric('metrics_test', 'click', 1);
      expect(abTestManager.metrics.size).toBeGreaterThan(0);
    });

    test('should track multiple metric values', () => {
      abTestManager.trackMetric('metrics_test', 'click', 1);
      abTestManager.trackMetric('metrics_test', 'click', 1);
      abTestManager.trackMetric('metrics_test', 'click', 1);

      const results = abTestManager.getResults('metrics_test');
      const variant = results.variants.find(v => v.name === 'control');
      expect(variant.metrics.click.count).toBe(3);
    });
  });

  describe('Statistical Analysis', () => {
    test('should calculate experimental results', () => {
      abTestManager.registerExperiment({
        name: 'stats_test',
        variants: [
          { name: 'control', weight: 1 },
          { name: 'treatment', weight: 1 }
        ],
        trafficAllocation: 100
      });

      // Simulate data for control
      for (let i = 0; i < 100; i++) {
        abTestManager.userVariants.set('stats_test', 'control');
        abTestManager.trackMetric('stats_test', 'conversion', Math.random() > 0.8 ? 1 : 0);
      }

      // Simulate data for treatment (better performance)
      for (let i = 0; i < 100; i++) {
        abTestManager.userVariants.set('stats_test', 'treatment');
        abTestManager.trackMetric('stats_test', 'conversion', Math.random() > 0.6 ? 1 : 0);
      }

      const results = abTestManager.getResults('stats_test');
      expect(results).toBeDefined();
      expect(results.variants).toHaveLength(2);
      expect(results.statisticalAnalysis).toBeDefined();
    });
  });

  describe('Utility Functions', () => {
    test('should hash strings consistently', () => {
      const hash1 = abTestManager.hashCode('test-string');
      const hash2 = abTestManager.hashCode('test-string');
      expect(hash1).toBe(hash2);
    });

    test('should generate different hashes for different strings', () => {
      const hash1 = abTestManager.hashCode('string-1');
      const hash2 = abTestManager.hashCode('string-2');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('User Info', () => {
    test('should return user information', () => {
      const userInfo = abTestManager.getUserInfo();
      expect(userInfo).toHaveProperty('userId');
      expect(userInfo).toHaveProperty('assignedVariants');
      expect(userInfo).toHaveProperty('totalMetrics');
    });
  });
});