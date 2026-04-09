'use client';

import { useEffect, useState, useCallback } from 'react';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Review } from '@/app/types';
import { useLanguage } from '@/app/context/LanguageContext';
import api from '@/app/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const { t } = useLanguage();

  const loadData = useCallback(async () => {
    setLoading(true);
    const res = await api.get<Review[]>(`/reviews/all?status=${statusFilter === 'all' ? '' : statusFilter}`);
    if (res.data) setReviews(res.data);
    setLoading(false);
  }, [statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const moderateReview = async (id: string, status: 'approved' | 'rejected') => {
    const res = await api.put(`/reviews/${id}/moderate`, { status });
    if (res.success) {
      if (statusFilter === 'all') {
        setReviews(prev => prev.map(r => r.id === id ? { ...r, status } : r));
      } else {
        setReviews(prev => prev.filter(r => r.id !== id));
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved': return <Badge variant="default" className="bg-green-600">Approved</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      default: return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold">{t('Reviews', 'සමාලෝචන')}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('Moderate customer reviews before they appear on the site', 'පාරිභෝගික සමාලෝචන කළමනාකරණය කරන්න')}
        </p>
      </div>

      <Card className="mb-6">
        <CardContent className="flex items-center gap-4 p-4">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Reviews</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">{reviews.length} reviews</span>
        </CardContent>
      </Card>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead className="w-[40%]">Comment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No reviews found.
                  </TableCell>
                </TableRow>
              ) : (
                reviews.map(review => (
                  <TableRow key={review.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{review.userName}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex text-amber-500 text-xs">
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm line-clamp-2">{review.comment}</p>
                    </TableCell>
                    <TableCell>{getStatusBadge(review.status)}</TableCell>
                    <TableCell className="text-right">
                      {review.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="outline" className="h-8 text-green-600 border-green-600 hover:bg-green-50" onClick={() => moderateReview(review.id, 'approved')}>
                            <CheckCircle className="h-4 w-4 mr-1" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" className="h-8 text-red-600 border-red-600 hover:bg-red-50" onClick={() => moderateReview(review.id, 'rejected')}>
                            <XCircle className="h-4 w-4 mr-1" /> Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
