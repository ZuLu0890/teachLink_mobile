# A/B Testing Framework for TeachLink Mobile

A comprehensive A/B testing framework for running performance experiments and feature tests in the TeachLink mobile application.

## Overview

This framework provides:
- **Variant Assignment**: Consistent user-to-variant mapping using hashing
- **Metrics Tracking**: Collect performance and behavioral data per variant
- **Statistical Analysis**: Calculate statistical significance between variants
- **Experiment Management**: Easy setup and control of A/B tests
- **Performance Optimization**: Built-in performance experiment examples

## Installation

The framework uses the following dependencies:
```bash
npm install @react-native-async-storage/async-storage react-native-device-info
```

## Quick Start

### 1. Initialize the Framework

```javascript
import abTestManager from './src/ab_testing/ABTestManager';

// Initialize when app starts
await abTestManager.initialize();
```

### 2. Register an Experiment

```javascript
abTestManager.registerExperiment({
  name: 'button_color_test',
  variants: [
    {
      name: 'control',
      description: 'Blue button',
      config: { color: 'blue' },
      weight: 1
    },
    {
      name: 'treatment',
      description: 'Green button',
      config: { color: 'green' },
      weight: 1
    }
  ],
  trafficAllocation: 50, // 50% of users included
  targetMetric: 'conversion'
});
```

### 3. Get Assigned Variant

```javascript
const variant = abTestManager.getVariant('button_color_test');
if (variant) {
  console.log(`User assigned to: ${variant.name}`);
  // Apply variant configuration
  applyButtonColor(variant.config.color);
}
```

### 4. Track Metrics

```javascript
// Track conversion
abTestManager.trackMetric('button_color_test', 'conversion', 1);

// Track engagement time
abTestManager.trackMetric('button_color_test', 'engagement_time', 45);
```

### 5. Analyze Results

```javascript
const results = abTestManager.getResults('button_color_test');
console.log(results);
/*
{
  experimentName: 'button_color_test',
  variants: [
    {
      name: 'control',
      participantCount: 150,
      metrics: {
        conversion: { count: 30, average: 0.2, sum: 30 }
      }
    },
    {
      name: 'treatment',
      participantCount: 145,
      metrics: {
        conversion: { count: 45, average: 0.31, sum: 45 }
      }
    }
  ],
  statisticalAnalysis: {
    test: 'two_sample_t_test',
    isSignificant: true,
    comparisons: [...]
  }
}
*/
```

## Performance Experiment Example

The framework includes a ready-to-use performance optimization experiment:

```javascript
import performanceExperiment from './src/ab_testing/PerformanceExperiment';

// Setup the experiment
await performanceExperiment.setup();

// Get assigned variant
const variant = performanceExperiment.getVariant();

// Apply optimizations
performanceExperiment.applyOptimizations(variant);

// Start performance monitoring
performanceExperiment.startPerformanceMonitor();

// Track metrics
performanceExperiment.trackLoadTime(1200);
performanceExperiment.trackFrameRate(60);

// Get results
const results = performanceExperiment.getResults();
```

## API Reference

### ABTestManager

#### Methods

- `initialize()` - Initialize the framework (required before use)
- `registerExperiment(config)` - Register a new A/B test
- `getVariant(experimentName)` - Get user's assigned variant
- `trackMetric(experimentName, metricName, value)` - Track a metric
- `getResults(experimentName)` - Get experiment results with analysis
- `reset()` - Clear all data (for testing)
- `getUserInfo()` - Get current user information

#### Experiment Configuration

```javascript
{
  name: 'experiment_name',           // Required: Unique identifier
  variants: [                         // Required: Array of variants
    {
      name: 'variant_name',           // Required: Variant identifier
      description: 'Description',    // Optional: Human-readable description
      config: { /* variant config */ }, // Optional: Variant-specific settings
      weight: 1                       // Optional: Weight for random assignment
    }
  ],
  trafficAllocation: 100,              // Optional: % of users to include (0-100)
  targetMetric: 'conversion'          // Optional: Primary metric to optimize
}
```

### PerformanceExperiment

#### Methods

- `setup()` - Setup the performance experiment
- `getVariant()` - Get assigned performance variant
- `trackLoadTime(loadTime)` - Track page load time (ms)
- `trackMemoryUsage(memoryUsage)` - Track memory usage (MB)
- `trackFrameRate(fps)` - Track frame rate
- `trackEngagement(timeSpent)` - Track engagement time (seconds)
- `trackConversion()` - Track conversion event
- `trackError()` - Track error event
- `getResults()` - Get experiment results
- `applyOptimizations(variant)` - Apply variant optimizations
- `startPerformanceMonitor()` - Start automatic performance monitoring
- `stopPerformanceMonitor()` - Stop performance monitoring

## Best Practices

### 1. Experiment Design

- **Start Small**: Begin with 10-20% traffic allocation
- **Clear Hypothesis**: Define what you're testing and why
- **One Variable**: Test one change at a time for clear results
- **Sufficient Sample Size**: Ensure enough users for statistical significance

### 2. Metrics Selection

- **Primary Metric**: One main success metric (conversion, load time, etc.)
- **Secondary Metrics**: Supporting metrics to understand impact
- **Guardrail Metrics**: Monitor for negative impacts (errors, bounce rate)

### 3. Statistical Significance

- **Wait for Significance**: Don't conclude before statistical significance
- **Effect Size**: Consider practical significance, not just p-values
- **Confidence Intervals**: Look at confidence intervals for understanding range

### 4. Implementation

- **Consistent Assignment**: Same user always gets same variant
- **Persistent Storage**: Variant assignments persist across sessions
- **Error Handling**: Gracefully handle initialization failures
- **Testing**: Test with low traffic before full rollout

## Statistical Analysis

The framework automatically calculates:

- **P-values**: Probability that results are due to chance
- **Effect Size**: Practical significance of the difference
- **Relative Improvement**: Percentage improvement over control
- **Confidence**: Whether results are statistically significant (p < 0.05)

### Interpreting Results

```javascript
{
  statisticalAnalysis: {
    test: 'two_sample_t_test',
    isSignificant: true,              // p < 0.05
    comparisons: [
      {
        control: { rate: 0.2, count: 150 },
        treatment: { rate: 0.31, count: 145 },
        relativeImprovement: '55.00', // 55% improvement
        pValue: '0.0234',            // Statistically significant
        effectSize: 'small',          // Practical significance
        isSignificant: true
      }
    ]
  }
}
```

## Integration Example

### React Component Integration

```javascript
import React, { useEffect, useState } from 'react';
import { View, Button, Text } from 'react-native';
import abTestManager from '../ab_testing/ABTestManager';

const MyComponent = () => {
  const [variant, setVariant] = useState(null);

  useEffect(() => {
    async function setupABTest() {
      await abTestManager.initialize();
      
      const assignedVariant = abTestManager.getVariant('button_test');
      setVariant(assignedVariant);
    }
    
    setupABTest();
  }, []);

  const handlePress = () => {
    if (variant) {
      abTestManager.trackMetric('button_test', 'click', 1);
    }
    // Handle button press
  };

  if (!variant) return null;

  return (
    <View>
      <Button
        title="Click Me"
        onPress={handlePress}
        color={variant.config.color}
      />
    </View>
  );
};
```

## Training Guide

### For Developers

1. **Setup**: Install dependencies and initialize the framework
2. **Experiment Creation**: Learn to register experiments with proper configuration
3. **Integration**: Integrate variant logic into components
4. **Metrics**: Implement metric tracking for user actions
5. **Analysis**: Use the built-in statistical analysis tools

### For Product Managers

1. **Hypothesis**: Define clear hypotheses for experiments
2. **Success Metrics**: Identify key metrics to measure
3. **Traffic Planning**: Plan traffic allocation and duration
4. **Results Interpretation**: Learn to read statistical analysis
5. **Decision Making**: Make data-driven decisions based on results

### For Data Analysts

1. **Data Collection**: Understand how metrics are collected
2. **Statistical Methods**: Review the statistical analysis implementation
3. **Custom Analysis**: Export data for custom analysis if needed
4. **Reporting**: Create reports from experiment results

## Troubleshooting

### Initialization Issues

If initialization fails:
```javascript
try {
  await abTestManager.initialize();
} catch (error) {
  console.error('AB testing initialization failed:', error);
  // Fallback to default behavior
}
```

### Variant Not Assigned

If `getVariant()` returns null:
- Check if experiment is registered
- Verify initialization completed
- Check traffic allocation settings
- Ensure experiment is active

### Metrics Not Tracking

If metrics aren't being recorded:
- Verify framework is initialized
- Check variant assignment
- Ensure metric name matches experiment
- Check AsyncStorage permissions

## Advanced Usage

### Custom Hash Function

You can override the hash function for custom assignment logic:

```javascript
abTestManager.hashCode = (str) => {
  // Your custom hash implementation
};
```

### Multiple Experiments

Run multiple experiments simultaneously:

```javascript
abTestManager.registerExperiment({ name: 'experiment1', ... });
abTestManager.registerExperiment({ name: 'experiment2', ... });

const variant1 = abTestManager.getVariant('experiment1');
const variant2 = abTestManager.getVariant('experiment2');
```

### Experiment Rollout

Gradually increase traffic allocation:

```javascript
// Start with 10%
abTestManager.registerExperiment({ ..., trafficAllocation: 10 });

// Later increase to 50%
// (Note: This requires re-registering the experiment)
```

## Contributing

When contributing to the A/B testing framework:

1. Maintain backward compatibility
2. Add tests for new features
3. Update documentation
4. Follow existing code style
5. Consider edge cases and error handling

## License

This A/B testing framework is part of the TeachLink Mobile project.