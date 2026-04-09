'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Edit2, Trash2, Loader2, Grid3X3 } from 'lucide-react'
import { Category } from '@/app/types'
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

type CategoryForm = {
  name_en: string; name_si: string;
  description_en: string; description_si: string;
  icon: string; image: string; sortOrder: number;
}

const emptyForm: CategoryForm = {
  name_en: '', name_si: '',
  description_en: '', description_si: '',
  icon: '🥬', image: '', sortOrder: 0,
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const { t } = useLanguage()

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<CategoryForm>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    const res = await api.get<Category[]>('/categories')
    if (res.data) setCategories(res.data)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const openCreate = () => { setForm(emptyForm); setEditingId(null); setShowForm(true) }

  const openEdit = (c: Category) => {
    setForm({
      name_en: c.name_en, name_si: c.name_si,
      description_en: c.description_en || '', description_si: c.description_si || '',
      icon: c.icon || '🥬', image: c.image || '', sortOrder: c.sortOrder || 0,
    })
    setEditingId(c.id)
    setShowForm(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editingId) {
        const res = await api.put(`/categories/${editingId}`, form)
        if (res.success) {
          setCategories(prev => prev.map(c => c.id === editingId ? { ...c, ...form } : c))
        }
      } else {
        const res = await api.post<Category>('/categories', form)
        if (res.success && res.data) {
          setCategories(prev => [...prev, res.data!])
        }
      }
      setShowForm(false)
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    const res = await api.delete(`/categories/${deleteId}`)
    if (res.success) setCategories(prev => prev.filter(c => c.id !== deleteId))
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
          <h1 className="text-3xl font-extrabold">{t('Categories', 'කාණ්ඩ')}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('Manage product categories', 'නිෂ්පාදන කාණ්ඩ කළමනාකරණය කරන්න')}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          {t('Add Category', 'කාණ්ඩයක් එකතු කරන්න')}
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Icon</TableHead>
              <TableHead>{t('Name', 'නම')}</TableHead>
              <TableHead>{t('Description', 'විස්තරය')}</TableHead>
              <TableHead>{t('Sort Order', 'පිළිවෙළ')}</TableHead>
              <TableHead>{t('Status', 'තත්ත්වය')}</TableHead>
              <TableHead className="text-right">{t('Actions', 'ක්‍රියා')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map(cat => (
              <TableRow key={cat.id}>
                <TableCell>
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xl">
                    {cat.icon || <Grid3X3 className="h-5 w-5 text-muted-foreground" />}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-semibold">{cat.name_en}</div>
                  <div className="text-xs text-muted-foreground">{cat.name_si}</div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                  {cat.description_en || '—'}
                </TableCell>
                <TableCell>{cat.sortOrder}</TableCell>
                <TableCell>
                  <Badge variant={cat.isActive ? 'default' : 'secondary'}>
                    {cat.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cat)}>
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteId(cat.id)}>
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
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? t('Edit Category', 'කාණ්ඩය සංස්කරණය') : t('Add Category', 'කාණ්ඩයක් එකතු කරන්න')}</DialogTitle>
            <DialogDescription>{editingId ? 'Update category details.' : 'Create a new product category.'}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>Name (English) *</Label>
              <Input value={form.name_en} onChange={e => setForm({ ...form, name_en: e.target.value })} placeholder="e.g. Vegetables" />
            </div>
            <div className="space-y-2">
              <Label>Name (Sinhala) *</Label>
              <Input value={form.name_si} onChange={e => setForm({ ...form, name_si: e.target.value })} placeholder="e.g. එළවළු" />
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
              <Label>Icon (Emoji)</Label>
              <Input value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} placeholder="🥬" />
            </div>
            <div className="space-y-2">
              <Label>Sort Order</Label>
              <Input type="number" value={form.sortOrder || ''} onChange={e => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Image URL</Label>
              <Input value={form.image} onChange={e => setForm({ ...form, image: e.target.value })} placeholder="https://..." />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name_en || !form.name_si}>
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
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>Are you sure? Products in this category may be affected.</DialogDescription>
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
