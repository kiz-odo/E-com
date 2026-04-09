import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

const apiMocks = vi.hoisted(() => ({
  getAllAdmin: vi.fn(),
  put: vi.fn(),
}));

vi.mock('@/app/lib/api', () => ({
  default: {
    orders: {
      getAllAdmin: apiMocks.getAllAdmin,
    },
    put: apiMocks.put,
  },
}));

import AdminOrdersPage from '@/app/admin/orders/page';

describe('AdminOrdersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates order status through API and updates UI', async () => {
    apiMocks.getAllAdmin.mockResolvedValue({
      data: [
        {
          id: 'order-1',
          createdAt: '2026-04-06T00:00:00.000Z',
          userName: 'Nimal',
          status: 'pending',
          totalAmount: 2500,
        },
      ],
    });
    apiMocks.put.mockResolvedValue({ success: true });

    render(<AdminOrdersPage />);

    await waitFor(() => expect(screen.getByText('Nimal')).toBeInTheDocument());

    const statusSelect = screen.getByRole('combobox') as HTMLSelectElement;
    fireEvent.change(statusSelect, { target: { value: 'confirmed' } });

    await waitFor(() => {
      expect(apiMocks.put).toHaveBeenCalledWith('/orders/order-1/status', { status: 'confirmed' });
    });

    await waitFor(() => {
      expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('confirmed');
    });
  });

  it('shows API error when status update fails', async () => {
    apiMocks.getAllAdmin.mockResolvedValue({
      data: [
        {
          id: 'order-2',
          createdAt: '2026-04-06T00:00:00.000Z',
          userName: 'Saman',
          status: 'pending',
          totalAmount: 1800,
        },
      ],
    });
    apiMocks.put.mockResolvedValue({ success: false, message: 'Cannot transition to selected status' });

    render(<AdminOrdersPage />);

    await waitFor(() => expect(screen.getByText('Saman')).toBeInTheDocument());

    const statusSelect = screen.getByRole('combobox') as HTMLSelectElement;
    fireEvent.change(statusSelect, { target: { value: 'delivered' } });

    await waitFor(() => {
      expect(screen.getByText('Cannot transition to selected status')).toBeInTheDocument();
    });
  });
});
