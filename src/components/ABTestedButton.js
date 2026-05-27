import React, { useEffect, useState } from 'react';
import { View, Button, Text, StyleSheet } from 'react-native';
import abTestManager from '../ab_testing/ABTestManager';

/**
 * Example component demonstrating A/B testing integration
 * Tests different button styles to measure user engagement
 */
const ABTestedButton = ({ onPress, title = 'Click Me' }) => {
  const [variant, setVariant] = useState(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    async function setupABTest() {
      try {
        // Initialize A/B testing framework
        await abTestManager.initialize();

        // Register button experiment if not already registered
        abTestManager.registerExperiment({
          name: 'button_style_test',
          variants: [
            {
              name: 'control',
              description: 'Standard blue button',
              config: {
                color: '#007AFF',
                style: 'standard',
                text: title
              },
              weight: 1
            },
            {
              name: 'green_variant',
              description: 'Green button for higher visibility',
              config: {
                color: '#34C759',
                style: 'prominent',
                text: title
              },
              weight: 1
            },
            {
              name: 'red_variant',
              description: 'Red button for urgency',
              config: {
                color: '#FF3B30',
                style: 'urgent',
                text: title.toUpperCase()
              },
              weight: 1
            },
            {
              name: 'large_text',
              description: 'Larger text for readability',
              config: {
                color: '#007AFF',
                style: 'accessible',
                text: title,
                fontSize: 18
              },
              weight: 1
            }
          ],
          trafficAllocation: 100,
          targetMetric: 'click_rate'
        });

        // Get assigned variant
        const assignedVariant = abTestManager.getVariant('button_style_test');
        setVariant(assignedVariant);
        setIsInitialized(true);

        // Track impression (user saw the button)
        if (assignedVariant) {
          abTestManager.trackMetric('button_style_test', 'impression', 1);
        }
      } catch (error) {
        console.error('A/B test setup failed:', error);
        setIsInitialized(true); // Still render button even if A/B test fails
      }
    }

    setupABTest();
  }, []);

  const handlePress = () => {
    // Track click event
    if (variant) {
      abTestManager.trackMetric('button_style_test', 'click', 1);
    }

    // Call original onPress handler
    if (onPress) {
      onPress();
    }
  };

  if (!isInitialized) {
    return (
      <View style={styles.container}>
        <Button title={title} onPress={onPress} />
      </View>
    );
  }

  // If no variant assigned (user not in experiment), use default
  const buttonConfig = variant?.config || {
    color: '#007AFF',
    text: title
  };

  return (
    <View style={styles.container}>
      <Button
        title={buttonConfig.text}
        onPress={handlePress}
        color={buttonConfig.color}
      />
      {variant && (
        <Text style={styles.variantLabel}>
          Variant: {variant.name}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 10,
    alignItems: 'center'
  },
  variantLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 5
  }
});

export default ABTestedButton;