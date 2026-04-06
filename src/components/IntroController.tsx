import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

interface Props {
  children: React.ReactNode;
}

export default function IntroController({ children }: Props) {
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      console.log('Intro timeout fallback');
      setReady(true);
    }, 3000);

    async function init() {
      try {
        // Keep intro setup non-blocking and fail open.
      } catch (error) {
        console.log('Intro error:', error);
      } finally {
        setReady(true);
      }
    }

    void init();

    return () => clearTimeout(timer);
  }, []);

  console.log('Intro ready:', ready);

  try {
    if (!ready) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.label}>App Loading...</Text>
        </View>
      );
    }

    return <View style={styles.readyContainer}>{children}</View>;
  } catch (error) {
    console.log('IntroController crash:', error);
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.label}>App Loading...</Text>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  readyContainer: {
    flex: 1,
    backgroundColor: '#041321',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#041321',
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    marginTop: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
});
