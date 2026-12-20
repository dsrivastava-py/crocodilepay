import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONTS, NEO_STYLE } from '../theme/palettes';

interface State {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Global React Error Boundary preventing unhandled JS exceptions from
 * white-screening the app. Offers one-tap recovery back into the app.
 */
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected Swamp Error',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary] Caught error:', error);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.emoji}>🐊💥</Text>
            <Text style={styles.title}>Swamp Glitch Detected!</Text>
            <Text style={styles.body}>
              Something unexpected tripped up the Fortuner. Tap below to reload
              safely.
            </Text>
            <Text style={styles.errBox} numberOfLines={3}>
              {this.state.errorMessage}
            </Text>
            <Pressable onPress={this.handleReset} style={styles.btn}>
              <Text style={styles.btnText}>Restart Swamp View</Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EBF7EE',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: NEO_STYLE.borderWidth,
    borderColor: '#14241B',
    borderRadius: NEO_STYLE.radius,
    padding: 22,
    alignItems: 'center',
  },
  emoji: {
    fontSize: 44,
    marginBottom: 8,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 24,
    color: '#14241B',
    marginBottom: 6,
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: '#4A6355',
    textAlign: 'center',
    marginBottom: 12,
  },
  errBox: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: '#FF5E57',
    marginBottom: 16,
    textAlign: 'center',
  },
  btn: {
    backgroundColor: '#2ECC71',
    borderWidth: NEO_STYLE.borderWidth,
    borderColor: '#14241B',
    borderRadius: 14,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  btnText: {
    fontFamily: FONTS.bodyExtra,
    fontSize: 14,
    color: '#14241B',
  },
});
