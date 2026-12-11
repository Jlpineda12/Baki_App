import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { getUiLanguage } from '../i18n';
import { BrandMark } from './BrandMark';

/**
 * Red de seguridad: si una pantalla o un componente falla al dibujarse, se muestra un aviso
 * amable en vez de cerrar la app (iOS/Android) o dejar la página en blanco (web).
 *
 *  - `variant="app"`: toda la app (último recurso).
 *  - `variant="screen"`: una pantalla; el resto de la app sigue funcionando.
 *  - `fallback`: componente decorativo (p. ej. la mascota 3D); si falla, se dibuja esto o nada.
 *
 * Usa componentes básicos de React Native a propósito: el aviso no puede depender de lo que falló.
 */

interface Props {
  children: React.ReactNode;
  variant?: 'app' | 'screen';
  /** Qué mostrar si falla (por defecto, el aviso según `variant`). */
  fallback?: React.ReactNode;
  /** Botón "Volver al inicio" (pantallas). */
  onExit?: () => void;
  /** Al cambiar, se vuelve a intentar dibujar (p. ej. al cambiar de pestaña). */
  resetKey?: unknown;
  /** Nombre para el registro de errores. */
  name?: string;
  style?: StyleProp<ViewStyle>;
}

interface State {
  error: Error | null;
  resetKey: unknown;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    // Otra pestaña u otra pantalla: se intenta de nuevo desde cero.
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.warn(`[LingoPulse] Error en ${this.props.name ?? 'un componente'}: ${error?.message ?? error}`, info?.componentStack ?? '');
  }

  private retry = () => this.setState({ error: null });

  private restartApp = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;

    const en = getUiLanguage() === 'en';
    const isApp = this.props.variant === 'app';
    return (
      <View style={[isApp ? styles.appWrap : styles.screenWrap, this.props.style]}>
        <View style={styles.card}>
          <BrandMark size={54} variant="violet" />
          <Text style={styles.title}>{en ? 'Oops! Something got tangled' : '¡Ups! Algo se enredó'}</Text>
          <Text style={styles.body}>
            {en
              ? 'This part had a problem, but your progress is safe. Try again or go back.'
              : 'Esta parte tuvo un problema, pero tu progreso está a salvo. Inténtalo de nuevo o vuelve atrás.'}
          </Text>
          <Pressable onPress={isApp ? this.restartApp : this.retry} style={styles.primary} accessibilityRole="button">
            <Text style={styles.primaryText}>{en ? 'Try again' : 'Reintentar'}</Text>
          </Pressable>
          {this.props.onExit ? (
            <Pressable
              onPress={() => {
                this.setState({ error: null });
                this.props.onExit?.();
              }}
              style={styles.secondary}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryText}>{en ? 'Back to home' : 'Volver al inicio'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }
}

/** Envuelve un componente decorativo: si falla, no se muestra (o se muestra `fallback`). */
export function withSafeRender<P extends object>(Component: React.ComponentType<P>, name: string, fallback: (props: P) => React.ReactNode = () => null) {
  const Safe = (props: P) => (
    <ErrorBoundary name={name} fallback={fallback(props)}>
      <Component {...props} />
    </ErrorBoundary>
  );
  Safe.displayName = `Safe(${name})`;
  return Safe;
}

const styles = StyleSheet.create({
  appWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#F3F6FC' },
  screenWrap: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 16 },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#1E2436',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  emoji: { fontSize: 44 },
  title: { fontSize: 20, fontWeight: '800', color: '#1E2436', textAlign: 'center' },
  body: { fontSize: 15, lineHeight: 21, color: '#5A6582', textAlign: 'center' },
  primary: { marginTop: 8, backgroundColor: '#007AFF', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 22, alignSelf: 'stretch', alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  secondary: { paddingVertical: 10, paddingHorizontal: 22, alignSelf: 'stretch', alignItems: 'center' },
  secondaryText: { color: '#0068DB', fontWeight: '600', fontSize: 15 },
});
