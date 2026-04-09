import React from 'react';
import { Leaf } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/30 flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex items-center justify-center space-x-2">
        <Leaf className="h-8 w-8 text-fresh" />
        <span className="text-2xl font-bold text-foreground">Veggie Fresh</span>
      </div>
      {children}
    </div>
  );
}
