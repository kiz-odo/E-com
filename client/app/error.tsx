'use client'; 

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { reportClientError } from '@/app/lib/error-telemetry';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    reportClientError(error, {
      source: 'next-error-page',
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
      <h2 className="text-3xl font-bold mb-4">Something went wrong!</h2>
      <p className="text-muted-foreground mb-8 text-lg max-w-md">
        We apologize for the inconvenience. An unexpected error has occurred.
      </p>
      
      <div className="flex gap-4">
        <Button onClick={() => reset()} className="bg-fresh hover:bg-fresh/90">
          Try again
        </Button>
        <Button variant="outline" onClick={() => window.location.href = '/'}>
          Go back home
        </Button>
      </div>
    </div>
  );
}
