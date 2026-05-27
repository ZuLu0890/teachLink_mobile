/**
 * A/B Testing Framework - Main Export File
 * Exports all modules for easy import
 */

export { default as ABTestManager } from './ABTestManager';
export { default as PerformanceExperiment } from './PerformanceExperiment';
export * from './utils';

// Re-export default instances for convenience
import abTestManager from './ABTestManager';
import performanceExperiment from './PerformanceExperiment';

export {
  abTestManager,
  performanceExperiment
};