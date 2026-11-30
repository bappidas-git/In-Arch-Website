/* ============================================
   ErrorBoundary — the error state of a public route (prompt 14)
   --------------------------------------------
   Wraps every lazy public route (`lazyRoute` in src/App.jsx: this boundary
   outside, the route's Suspense inside). Same behaviour as the boundary it
   replaces: it catches a render error below it — a page that throws, or a
   route chunk that fails to load — logs it with console.error, and offers
   a retry that clears the error and renders the route again. For a chunk
   that failed to load, `onRetry` (lazyWithPreload's `retry`) first gives
   the route a fresh lazy component, so the retry fetches the chunk afresh —
   React.lazy alone would rethrow the old failure.

   In the IN-ARCH design and without MUI: a light band inside the shell,
   the `something-broke` drawing at 160 px, an h1 (prompt 18; an h2 until then) "Something went wrong
   loading this page.", "Try again" (secondary) and "Back to home". The
   block is `role="alert"`, so it is announced when it appears.

   It also reports the route as mounted, so a page curtain waiting for the
   failed page lifts at once instead of waiting for its 1200 ms cap.
   ============================================ */

import React from 'react';
import Container from '../ui/Container/Container';
import Grid, { Col } from '../ui/Grid/Grid';
import Heading from '../ui/Heading/Heading';
import Button from '../ui/Button/Button';
import TextLink from '../ui/TextLink/TextLink';
import Illustration from '../ui/Illustration/Illustration';
import { RouteMounted } from './transition/usePageReady';
import styles from './ErrorBoundary.module.css';

export const ERROR_TITLE = 'Something went wrong loading this page.';
export const ERROR_ART_TITLE = 'A server unplugged from a computer that shows a warning sign';

export const ErrorState = ({ onRetry }) => (
  <div className={`ia ${styles.state}`} data-tone="light" role="alert">
    <Container className={styles.inner}>
      <Grid>
        {/* Aligned with the 404's words: from column 2 on desktop. */}
        <Col span="full" md={{ start: 1, span: 7 }} lg={{ start: 2, span: 7 }}>
          <Illustration name="something-broke" title={ERROR_ART_TITLE} className={styles.art} loading="eager" />
          {/* h1 (prompt 18): the failed page's own h1 never rendered, so
              this is the only heading in <main>. */}
          <Heading as="h1" size="md" className={styles.title}>
            {ERROR_TITLE}
          </Heading>
          <div className={styles.actions}>
            <Button variant="secondary" icon="arrow-right" onClick={onRetry}>
              Try again
            </Button>
            <TextLink to="/" arrow>
              Back to home
            </TextLink>
          </div>
        </Col>
      </Grid>
    </Container>
    <RouteMounted />
  </div>
);

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.retry = this.retry.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Section Error:', error, errorInfo);
  }

  retry() {
    // Let the route start a fresh import first if its chunk failed to load
    // (lazyWithPreload's `retry`, passed by lazyRoute in src/App.jsx).
    if (typeof this.props.onRetry === 'function') this.props.onRetry();
    this.setState({ hasError: false, error: null });
  }

  render() {
    if (this.state.hasError) return <ErrorState onRetry={this.retry} />;
    return this.props.children;
  }
}

export default ErrorBoundary;
