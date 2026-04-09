'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Edit2, Trash2, Loader2, PackageOpen } from 'lucide-react'
import { Combo } from '@/app/types'
import { formatPrice } from '@/app/lib/utils'
import { useLanguage } from '@/app/context/LanguageContext'
import api from '@/app/lib/api'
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

type ComboForm = {
  name_en: string; name_si: string;
  description_en: string; description_si: string;
  originalPrice: number; comboPrice: number;
  image: string;
}

const emptyForm: ComboForm = {
  name_en: '', name_si: '',
  description_en: '', description_si: '',
  originalPrice: 0, comboPrice: 0,
  image: '',
}

export default function AdminCombosPage() {
  const [combos, setCombos] = useState<Combo[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { t } = useLanguage()

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ComboForm>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    const res = await api.get<Combo[]>('/combos')
    if (res.data) setCombos(res.data)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const discountPercent = (orig: number, combo: number) =>
    orig > 0 ? Math.round(((orig - combo) / orig) * 100) : 0

  const openCreate = () => { setForm(emptyForm); setEditingId(null); setShowForm(true) }

  const openEdit = (c: Combo) => {
    setForm({
      name_en: c.name_en, name_si: c.name_si,
      description_en: c.description_en || '', description_si: c.description_si || '',
      originalPrice: c.originalPrice, comboPrice: c.comboPrice,
      image: c.image || '',
    })
    setEditingId(c.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editingId) {
        const res = await api.put(`/combos/${editingId}`, form)
        if (res.success) {
          setCombos(prev => prev.map(c => c.id === editingId ? { ...c, ...form } : c))
        }
      } else {
        const res = await api.post<Combo>('/combos', form)
        if (res.success && res.data) {
          setCombos(prev => [...prev, res.data!])
        }
      }
      setShowForm(false)
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    const res = await api.delete(`/combos/${deleteId}`)
    if (res.success) setCombos(prev => prev.filter(c => c.id !== deleteId))
    setDeleteId(null)
  }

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
          <h1 className="text-3xl font-extrabold">{t('Combo Deals', 'කෝම්බෝ ගනුදෙනු')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('Manage combo deals & bundles', 'කෝම්බෝ ගනුදෙනු කළමනාකරණය කරන්න')}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          {t('Create Combo', 'කෝම්බෝ සාදන්න')}
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Combo', 'කෝම්බෝ')}</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Original Price</TableHead>
              <TableHead>Combo Price</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead>{t('Status', 'තත්ත්වය')}</TableHead>
              <TableHead className="text-right">{t('Actions', 'ක්‍රියා')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {combos.map(combo => (
              <TableRow key={combo.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <PackageOpen className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">{combo.name_en}</div>
                      <div className="text-xs text-muted-foreground">{combo.name_si}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{combo.items?.length || 0} items</Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground line-through">
                  {formatPrice(combo.originalPrice)}
                </TableCell>
                <TableCell className="font-semibold text-green-600">
                  {formatPrice(combo.comboPrice)}
                </TableCell>
                <TableCell>
                  <Badge variant="default" className="bg-green-600">
                    {discountPercent(combo.originalPrice, combo.comboPrice)}% OFF
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={combo.isActive ? 'default' : 'secondary'}>
                    {combo.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(combo)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(combo.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Combo' : 'Create Combo'}</DialogTitle>
            <DialogDescription>{editingId ? 'Update combo details.' : 'Set up a new combo deal for customers.'}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Name (English) *</Label>
              <Input value={form.name_en} onChange={e => setForm({ ...form, name_en: e.target.value })} placeholder="e.g. Soup Pack" />
            </div>
            <div className="space-y-2">
              <Label>Name (Sinhala) *</Label>
              <Input value={form.name_si} onChange={e => setForm({ ...form, name_si: e.target.value })} placeholder="e.g. සුප් පැක්" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description (English)</Label>
              <Textarea value={form.description_en} onChange={e => setForm({ ...form, description_en: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Description (Sinhala)</Label>
              <Textarea value={form.description_si} onChange={e => setForm({ ...form, description_si: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>Original Price (LKR)</Label>
              <Input type="number" value={form.originalPrice || ''} onChange={e => setForm({ ...form, originalPrice: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2">
              <Label>Combo Price (LKR) *</Label>
              <Input type="number" value={form.comboPrice || ''} onChange={e => setForm({ ...form, comboPrice: parseFloat(e.target.value) || 0 })} />
            </div>
            {form.originalPrice > 0 && form.comboPrice > 0 && (
              <div className="sm:col-span-2">
                <Badge variant="default" className="bg-green-600">
                  Savings: {formatPrice(form.originalPrice - form.comboPrice)} ({discountPercent(form.originalPrice, form.comboPrice)}% OFF)
                </Badge>
              </div>
            )}
            <div className="space-y-2 sm:col-span-2">
              <Label>Image URL</Label>
              <Input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="https://..." />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name_en || !form.name_si || !form.comboPrice}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingId ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Combo</DialogTitle>
            <DialogDescription>Are you sure you want to delete this combo deal?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
