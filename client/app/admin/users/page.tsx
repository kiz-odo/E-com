'use client'

import { useEffect, useState, useCallback } from 'react'
import { Search, Loader2, Shield, UserX, UserCheck } from 'lucide-react'
import { User } from '@/app/types'
import { useLanguage } from '@/app/context/LanguageContext'
import api from '@/app/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-purple-600',
  customer: 'bg-blue-600',
  driver: 'bg-amber-600',
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const { t } = useLanguage()

  // Action state
  const [pendingAction, setPendingAction] = useState<{
    type: 'role' | 'status'; userId: string; value: string | boolean; userName: string;
  } | null>(null)

  const loadData = useCallback(async () => {
    const res = await api.get<User[]>('/admin/users?limit=100')
    if (res.data) setUsers(res.data)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (search) {
      const q = search.toLowerCase()
      return u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q)
    }
    return true
  })

  const confirmAction = async () => {
    if (!pendingAction) return
    const { type, userId, value } = pendingAction

    if (type === 'role') {
      const res = await api.put(`/admin/users/${userId}/role`, { role: value })
      if (res.success) {
        setUsers(prev => prev.map(u => u.uid === userId ? { ...u, role: value as User['role'] } : u))
      }
    } else {
      const res = await api.put(`/admin/users/${userId}/status`, { isActive: value })
      if (res.success) {
        setUsers(prev => prev.map(u => u.uid === userId ? { ...u, isActive: value as boolean } : u))
      }
    }
    setPendingAction(null)
  }

  const adminCount = users.filter(u => u.role === 'admin').length
  const customerCount = users.filter(u => u.role === 'customer').length
  const driverCount = users.filter(u => u.role === 'driver').length

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold">{t('Users', 'පරිශීලකයින්')}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('Manage user accounts & roles', 'පරිශීලක ගිණුම් හා භූමිකාවන් කළමනාකරණය කරන්න')}
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{customerCount}</p>
          <p className="text-xs text-muted-foreground">Customers</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold text-purple-600">{adminCount}</p>
          <p className="text-xs text-muted-foreground">Admins</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{driverCount}</p>
          <p className="text-xs text-muted-foreground">Drivers</p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('Search users...', 'පරිශීලකයින් සොයන්න...')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-36"><SelectValue placeholder="All Roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="customer">Customer</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="driver">Driver</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-muted-foreground">{filteredUsers.length} users</span>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('User', 'පරිශීලකයා')}</TableHead>
              <TableHead>{t('Contact', 'සම්බන්ධතා')}</TableHead>
              <TableHead>{t('Role', 'භූමිකාව')}</TableHead>
              <TableHead>{t('Status', 'තත්ත්වය')}</TableHead>
              <TableHead>Loyalty</TableHead>
              <TableHead className="text-right">{t('Actions', 'ක්‍රියා')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map(user => (
              <TableRow key={user.uid}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="text-xs font-bold bg-primary/10 text-primary">
                        {user.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-semibold text-sm">{user.name}</div>
                      <div className="text-xs text-muted-foreground">{user.email}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm">{user.phone || '—'}</TableCell>
                <TableCell>
                  <Select
                    value={user.role}
                    onValueChange={v => setPendingAction({
                      type: 'role', userId: user.uid, value: v, userName: user.name
                    })}
                  >
                    <SelectTrigger className="w-28 h-8">
                      <div className="flex items-center gap-1.5">
                        <div className={`h-2 w-2 rounded-full ${ROLE_COLORS[user.role]}`} />
                        <SelectValue />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="customer">Customer</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="driver">Driver</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Badge variant={user.isActive ? 'default' : 'destructive'}>
                    {user.isActive ? 'Active' : 'Blocked'}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm font-medium">
                  {user.loyaltyPoints || 0} pts
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost" size="icon" className="h-8 w-8"
                    onClick={() => setPendingAction({
                      type: 'status',
                      userId: user.uid,
                      value: !user.isActive,
                      userName: user.name,
                    })}
                  >
                    {user.isActive ? (
                      <UserX className="h-4 w-4 text-destructive" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-green-600" />
                    )}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={!!pendingAction} onOpenChange={() => setPendingAction(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Confirm Action
            </DialogTitle>
            <DialogDescription>
              {pendingAction?.type === 'role'
                ? `Change ${pendingAction.userName}'s role to "${pendingAction.value}"?`
                : `${pendingAction?.value ? 'Activate' : 'Deactivate'} ${pendingAction?.userName}'s account?`
              }
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingAction(null)}>Cancel</Button>
            <Button onClick={confirmAction}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
