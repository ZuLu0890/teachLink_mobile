# TeachLink Mobile

TeachLink Mobile application with comprehensive A/B testing framework for performance experiments and data-driven optimization.

## Overview

TeachLink Mobile is an educational platform mobile application that includes a built-in A/B testing framework for running performance experiments, feature tests, and making data-driven optimization decisions.

## Features

- **A/B Testing Framework**: Comprehensive framework for running controlled experiments
- **Performance Optimization**: Built-in performance experiment templates
- **Statistical Analysis**: Automatic statistical significance testing
- **Metrics Tracking**: Track user behavior and performance metrics
- **Variant Management**: Easy experiment configuration and variant assignment
- **Persistent Storage**: Consistent user assignments across sessions

## Project Structure

```
teachLink_mobile/
├── src/
│   ├── ab_testing/
│   │   ├── ABTestManager.js          # Core A/B testing engine
│   │   ├── PerformanceExperiment.js  # Performance optimization experiment
│   │   ├── utils.js                   # Statistical utilities and helpers
│   │   ├── index.js                   # Main export file
│   │   ├── README.md                  # A/B testing documentation
│   │   └── __tests__/
│   │       └── ABTestManager.test.js  # Unit tests
│   ├── components/
│   │   └── ABTestedButton.js          # Example A/B tested component
│   └── utils/
│       └── (utility modules)
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js >= 16
- React Native CLI
- iOS or Android development environment

### Installation

```bash
# Install dependencies
npm install

# For iOS
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## A/B Testing Framework

The A/B testing framework is the core feature of this project, enabling data-driven optimization through controlled experiments.

### Quick Start

```javascript
import { abTestManager } from './src/ab_testing';

// Initialize the framework
await abTestManager.initialize();

// Register an experiment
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
  trafficAllocation: 50,
  targetMetric: 'conversion'
});

// Get assigned variant
const variant = abTestManager.getVariant('button_color_test');

// Track metrics
abTestManager.trackMetric('button_color_test', 'click', 1);

// Get results
const results = abTestManager.getResults('button_color_test');
```

### Performance Experiments

The framework includes a ready-to-use performance optimization experiment:

```javascript
import { performanceExperiment } from './src/ab_testing';

// Setup performance experiment
await performanceExperiment.setup();

// Get assigned variant
const variant = performanceExperiment.getVariant();

// Apply optimizations
performanceExperiment.applyOptimizations(variant);

// Start performance monitoring
performanceExperiment.startPerformanceMonitor();

// Track performance metrics
performanceExperiment.trackLoadTime(1200);
performanceExperiment.trackFrameRate(60);
```

## Documentation

- [A/B Testing Documentation](./src/ab_testing/README.md) - Comprehensive guide to the A/B testing framework
- [API Reference](./src/ab_testing/README.md#api-reference) - Complete API documentation
- [Performance Experiments](./src/ab_testing/README.md#performance-experiment-example) - Performance optimization guide
- [Statistical Analysis](./src/ab_testing/README.md#statistical-analysis) - Statistical methods and interpretation

## Testing

```bash
# Run unit tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test ABTestManager.test.js
```

## Issue #382 Implementation

This project implements issue #382: "Implement A/B testing framework for performance experiments"

### Acceptance Criteria Status

- [x] Create A/B testing framework
- [x] Implement variant assignment
- [x] Track metrics per variant
- [x] Statistical significance testing
- [x] Test with performance optimization
- [x] Document A/B testing process
- [x] Train team on A/B testing (documentation provided)

### Key Features Implemented

1. **ABTestManager**: Core framework for experiment management
   - Experiment registration and configuration
   - Consistent variant assignment using hashing
   - Persistent storage of user assignments
   - Comprehensive metrics tracking

2. **PerformanceExperiment**: Specialized performance optimization experiments
   - Multiple optimization strategies (lazy loading, caching, animations)
   - Automatic performance monitoring
   - Built-in metrics tracking (load time, FPS, memory usage)

3. **Statistical Analysis**: Built-in statistical testing
   - P-value calculation
   - Effect size measurement
   - Confidence intervals
   - Statistical significance testing

4. **Utilities**: Helper functions for experiment management
   - Sample size calculation
   - Duration estimation
   - Results formatting and export
   - Stopping criteria evaluation

5. **Documentation**: Comprehensive guides
   - Getting started guide
   - API reference
   - Best practices
   - Training materials for developers, PMs, and analysts

## Usage Examples

### Component Integration

```javascript
import React, { useEffect, useState } from 'react';
import { abTestManager } from './src/ab_testing';

const MyComponent = () => {
  const [variant, setVariant] = useState(null);

  useEffect(() => {
    async function setup() {
      await abTestManager.initialize();
      const v = abTestManager.getVariant('my_experiment');
      setVariant(v);
    }
    setup();
  }, []);

  const handleClick = () => {
    abTestManager.trackMetric('my_experiment', 'click', 1);
    // Your click handler logic
  };

  return (
    <Button onPress={handleClick} color={variant?.config.color}>
      Click Me
    </Button>
  );
};
```

### Performance Monitoring

```javascript
import { performanceExperiment } from './src/ab_testing';

// In your app initialization
useEffect(() => {
  async function setupPerformanceMonitoring() {
    await performanceExperiment.setup();
    const variant = performanceExperiment.getVariant();
    performanceExperiment.applyOptimizations(variant);
    performanceExperiment.startPerformanceMonitor();
  }
  
  setupPerformanceMonitoring();
  
  return () => {
    performanceExperiment.stopPerformanceMonitor();
  };
}, []);
```

## Best Practices

1. **Start Small**: Begin with low traffic allocation (10-20%)
2. **Clear Hypothesis**: Define what you're testing and expected outcomes
3. **One Variable**: Test one change at a time for clear attribution
4. **Sufficient Data**: Wait for statistical significance before making decisions
5. **Monitor Guardrails**: Track negative impacts alongside improvements

## Statistical Significance

The framework automatically calculates:
- **P-values**: Probability that results are due to chance
- **Effect Size**: Practical significance of the difference
- **Relative Improvement**: Percentage improvement over control
- **Confidence Intervals**: Range of likely values

Results are considered statistically significant when:
- P-value < 0.05
- Effect size is not negligible
- Sufficient sample size is reached

## Contributing

When contributing to the A/B testing framework:

1. Maintain backward compatibility
2. Add tests for new features
3. Update documentation
4. Follow existing code style
5. Consider edge cases and error handling

## Training Resources

The documentation includes training materials for:

- **Developers**: Implementation and integration guidance
- **Product Managers**: Experiment design and result interpretation
- **Data Analysts**: Statistical methods and custom analysis

See the [A/B Testing Documentation](./src/ab_testing/README.md#training-guide) for details.

## License

This project is part of the TeachLink educational platform.

## Related Issues

- #31: Performance optimization baseline
- #34: User engagement metrics
- #57: Data-driven decision making framework