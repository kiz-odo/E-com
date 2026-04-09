'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Loader2, Ticket, Ban } from 'lucide-react'
import { useLanguage } from '@/app/context/LanguageContext'
import api from '@/app/lib/api'
import { formatPrice } from '@/app/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

type Coupon = {
  id: string; code: string;
  description_en: string; description_si: string;
  type: 'percentage' | 'fixed';
  value: number; minOrderAmount: number; maxDiscount: number;
  usageLimit: number; perUserLimit: number; usageCount: number;
  validFrom: string; validUntil: string;
  applicableCategories: string[];
  isActive: boolean;
}

type CouponForm = {
  code: string; description_en: string; description_si: string;
  type: 'percentage' | 'fixed'; value: number;
  minOrderAmount: number; maxDiscount: number;
  usageLimit: number; perUserLimit: number;
  validFrom: string; validUntil: string;
}

const emptyForm: CouponForm = {
  code: '', description_en: '', description_si: '',
  type: 'percentage', value: 0,
  minOrderAmount: 0, maxDiscount: 0,
  usageLimit: 0, perUserLimit: 0,
  validFrom: '', validUntil: '',
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<CouponForm>(emptyForm)
  const [deactivateId, setDeactivateId] = useState<string | null>(null)
  const { t } = useLanguage()

  const loadData = useCallback(async () => {
    const res = await api.get<Coupon[]>('/coupons')
    if (res.data) setCoupons(res.data)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const handleCreate = async () => {
    setSaving(true)
    try {
      const res = await api.post<Coupon>('/coupons', form)
      if (res.success && res.data) {
        setCoupons(prev => [res.data!, ...prev])
      }
      setShowForm(false)
      setForm(emptyForm)
    } finally { setSaving(false) }
  }

  const handleDeactivate = async () => {
    if (!deactivateId) return
    const res = await api.put(`/coupons/${deactivateId}/deactivate`)
    if (res.success) {
      setCoupons(prev => prev.map(c => c.id === deactivateId ? { ...c, isActive: false } : c))
    }
    setDeactivateId(null)
  }

  const isExpired = (date: string) => new Date(date) < new Date()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold">{t('Coupons', 'කූපන්')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('Manage discount coupons', 'වට්ටම් කූපන් කළමනාකරණය කරන්න')}
          </p>
        </div>
        <Button onClick={() => { setForm(emptyForm); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-2" />
          {t('Create Coupon', 'කූපනයක් සාදන්න')}
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>{t('Type', 'වර්ගය')}</TableHead>
              <TableHead>{t('Value', 'අගය')}</TableHead>
              <TableHead>Min Order</TableHead>
              <TableHead>Usage</TableHead>
              <TableHead>{t('Valid Until', 'වලංගු')}</TableHead>
              <TableHead>{t('Status', 'තත්ත්වය')}</TableHead>
              <TableHead className="text-right">{t('Actions', 'ක්‍රියා')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coupons.map(coupon => (
              <TableRow key={coupon.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Ticket className="h-4 w-4 text-primary" />
                    </div>
                    <span className="font-mono font-bold text-sm">{coupon.code}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{coupon.type}</Badge>
                </TableCell>
                <TableCell className="font-semibold">
                  {coupon.type === 'percentage' ? `${coupon.value}%` : formatPrice(coupon.value)}
                </TableCell>
                <TableCell className="text-sm">{formatPrice(coupon.minOrderAmount)}</TableCell>
                <TableCell className="text-sm">
                  {coupon.usageCount || 0} / {coupon.usageLimit || '∞'}
                </TableCell>
                <TableCell>
                  <div className="text-xs">
                    {new Date(coupon.validUntil).toLocaleDateString()}
                    {isExpired(coupon.validUntil) && (
                      <span className="text-destructive ml-1">(expired)</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={coupon.isActive ? 'default' : 'secondary'}>
                    {coupon.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  {coupon.isActive && (
                    <Button
                      variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => setDeactivateId(coupon.id)}
                    >
                      <Ban className="h-4 w-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Create Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Coupon</DialogTitle>
            <DialogDescription>Set up a new discount coupon for your customers.</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Code *</Label>
              <Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. SAVE20" />
            </div>
            <div className="space-y-2">
              <Label>Type *</Label>
              <Select value={form.type} onValueChange={v => setForm({ ...form, type: v as 'percentage' | 'fixed' })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed Amount (LKR)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description (English) *</Label>
              <Textarea value={form.description_en} onChange={e => setForm({ ...form, description_en: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description (Sinhala) *</Label>
              <Textarea value={form.description_si} onChange={e => setForm({ ...form, description_si: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Value *</Label>
              <Input type="number" value={form.value || ''} onChange={e => setForm({ ...form, value: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Min Order Amount</Label>
              <Input type="number" value={form.minOrderAmount || ''} onChange={e => setForm({ ...form, minOrderAmount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Max Discount</Label>
              <Input type="number" value={form.maxDiscount || ''} onChange={e => setForm({ ...form, maxDiscount: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Usage Limit (0 = unlimited)</Label>
              <Input type="number" value={form.usageLimit || ''} onChange={e => setForm({ ...form, usageLimit: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Per User Limit</Label>
              <Input type="number" value={form.perUserLimit || ''} onChange={e => setForm({ ...form, perUserLimit: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Valid From *</Label>
              <Input type="datetime-local" value={form.validFrom} onChange={e => setForm({ ...form, validFrom: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Valid Until *</Label>
              <Input type="datetime-local" value={form.validUntil} onChange={e => setForm({ ...form, validUntil: e.target.value })} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={saving || !form.code || !form.description_en || !form.description_si || !form.value || !form.validFrom || !form.validUntil}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Coupon
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deactivate Confirmation */}
      <Dialog open={!!deactivateId} onOpenChange={() => setDeactivateId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Deactivate Coupon</DialogTitle>
            <DialogDescription>This coupon will no longer be usable by customers. Continue?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeactivateId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeactivate}>Deactivate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
