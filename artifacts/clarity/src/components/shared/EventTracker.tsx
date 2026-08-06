import { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTrackEvent } from '@workspace/api-client-react';

export function EventTracker() {
  const [location] = useLocation();
  const trackMutation = useTrackEvent();

  useEffect(() => {
    trackMutation.mutate({
      data: {
        eventType: 'page_view',
        route: location,
      }
    });
    // intentionally excluding trackMutation to avoid loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return null;
}

export function useAppTracking() {
  const trackMutation = useTrackEvent();
  
  return (eventType: string, metadata?: Record<string, string>) => {
    const route = window.location.pathname;
    trackMutation.mutate({
      data: {
        eventType,
        route,
        metadata
      }
    });
  };
}
