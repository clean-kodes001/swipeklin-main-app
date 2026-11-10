// Cleaner/ui/ErrorBoundary.tsx
import React, { ErrorInfo } from 'react';
import { View } from 'react-native';
import { ThemeContext } from '../../theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';

interface Props {
  children: React.ReactNode;
}
interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  static contextType = ThemeContext;
  // @ts-ignore - context is provided by contextType
  context!: React.ContextType<typeof ThemeContext>;

  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled app error:', error, info);
  }

  handleRetry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;

    const theme = this.context?.theme;
    const colors = theme?.colors ?? {
      background: '#FFFFFF',
      textPrimary: '#0F1115',
      textSecondary: '#3A3F47',
    };

    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Text variant="h2" color="textPrimary" align="center" style={{ marginBottom: 12 }}>
          Something went wrong
        </Text>
        <Text variant="body" color="textSecondary" align="center" style={{ marginBottom: 24 }}>
          Please try again. If this keeps happening, contact support.
        </Text>
        <Button label="Try Again" onPress={this.handleRetry} variant="primary" />
      </View>
    );
  }
}

export default ErrorBoundary;