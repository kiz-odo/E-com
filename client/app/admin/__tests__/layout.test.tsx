import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AnchorHTMLAttributes, ReactNode } from 'react';

type LinkMockProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode;
  href: string;
};

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  pathname: '/admin',
  authState: {
    user: null as { role?: string } | null,
    loading: false,
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => mocks.pathname,
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: LinkMockProps) => <a href={href} {...props}>{children}</a>,
}));

vi.mock('@/app/context/AuthContext', () => ({
  useAuth: () => mocks.authState,
}));

import AdminLayout from '@/app/admin/layout';

describe('AdminLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.pathname = '/admin';
    mocks.authState.loading = false;
    mocks.authState.user = null;
  });

  it('shows loading state while auth is loading', () => {
    mocks.authState.loading = true;

    render(
      <AdminLayout>
        <div>Child content</div>
      </AdminLayout>,
    );

    expect(screen.getByText('Loading admin...')).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('redirects unauthorized users safely via effect', async () => {
    mocks.authState.user = { role: 'customer' };

    render(
      <AdminLayout>
        <div>Child content</div>
      </AdminLayout>,
    );

    expect(screen.getByText('Redirecting...')).toBeInTheDocument();
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith('/'));
  });

  it('renders admin navigation for admin users', () => {
    mocks.authState.user = { role: 'admin' };

    render(
      <AdminLayout>
        <div>Child content</div>
      </AdminLayout>,
    );

    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Combos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reviews' })).toBeInTheDocument();
    expect(screen.getByText('Child content')).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
