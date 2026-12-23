'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  CheckCircle2,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Pagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/lib/auth-store';
import { extractApiError, formatDate } from '@/lib/utils';
import { adminService } from '@/services/admin.service';
import type { AdminUserRecord, UserRole } from '@/types/api';

const ROLE_OPTIONS: Array<{ value: UserRole | ''; label: string }> = [
  { value: '', label: 'All Roles' },
  { value: 'patient', label: 'Patients' },
  { value: 'doctor', label: 'Doctors' },
  { value: 'admin', label: 'Admins' },
];

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const currentUser = useAuthStore((s) => s.user);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [blockedFilter, setBlockedFilter] = useState<'true' | 'false' | ''>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'email' | 'role'>(
    'createdAt'
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: AdminUserRecord;
    newRole: UserRole;
  } | null>(null);
  const [pendingBlockToggle, setPendingBlockToggle] =
    useState<AdminUserRecord | null>(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch || undefined,
      role: roleFilter || undefined,
      isBlocked: blockedFilter || undefined,
      sortBy,
      sortOrder,
    }),
    [page, limit, debouncedSearch, roleFilter, blockedFilter, sortBy, sortOrder]
  );

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['admin-users', queryParams],
    queryFn: () => adminService.listUsers(queryParams),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      adminService.updateUserRole(id, { role }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-analytics'] });
      toast.success(`Updated ${updated.name} role to ${updated.role}`);
      setPendingRoleChange(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to update user role.'));
    },
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, isBlocked }: { id: string; isBlocked: boolean }) =>
      adminService.updateUserBlock(id, isBlocked),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success(
        updated.isBlocked
          ? `${updated.name} has been blocked`
          : `${updated.name} has been unblocked`
      );
      setPendingBlockToggle(null);
    },
    onError: (err) => {
      toast.error(extractApiError(err, 'Failed to update account status.'));
    },
  });

  const users = data?.data.users ?? [];
  const summary = data?.data.summary;
  const meta = data?.meta;

  function resetFilters() {
    setSearchInput('');
    setRoleFilter('');
    setBlockedFilter('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  }

  return (
    <AppShell
      title="Users & Role Access"
      subtitle="Manage patient, doctor, and admin accounts, promote roles, and enforce access blocks"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      }
    >
      <div className="space-y-6">
        {summary && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Total Accounts</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-ink">
                {summary.totalUsers}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Patients</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-brand">
                {summary.patientsCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Doctors</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-clinical">
                {summary.doctorsCount}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-medium text-ink-muted">Admins</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-indigo-600">
                {summary.adminsCount}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-border bg-surface p-4 shadow-card lg:col-span-1">
              <p className="text-xs font-medium text-ink-muted">Blocked</p>
              <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-status-roseText">
                {summary.blockedCount}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search users by name or email..."
              className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as UserRole | '');
                setPage(1);
              }}
              aria-label="Filter by role"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={blockedFilter}
              onChange={(e) => {
                setBlockedFilter(e.target.value as 'true' | 'false' | '');
                setPage(1);
              }}
              aria-label="Filter by account status"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="">All Statuses</option>
              <option value="false">Active Only</option>
              <option value="true">Blocked Only</option>
            </select>

            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':') as [
                  'createdAt' | 'name' | 'email' | 'role',
                  'asc' | 'desc',
                ];
                setSortBy(field);
                setSortOrder(order);
                setPage(1);
              }}
              aria-label="Sort users"
              className="h-10 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/10"
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="createdAt:asc">Oldest First</option>
              <option value="name:asc">Name (A-Z)</option>
              <option value="role:asc">Role (A-Z)</option>
            </select>

            {(searchInput || roleFilter || blockedFilter) && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {isLoading || !token ? (
          <TableSkeleton rows={6} cols={6} />
        ) : isError ? (
          <div className="rounded-xl border border-rose-200 bg-status-roseBg p-6 text-center">
            <p className="text-sm font-semibold text-status-roseText">
              Unable to load users directory
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void refetch()}>
              Try Again
            </Button>
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No matching user accounts"
            description="Adjust your search term or role filters to view registered accounts."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border/90 bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead>
                    <tr className="border-b border-border bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      <th className="px-5 py-3.5">User</th>
                      <th className="px-5 py-3.5">Role</th>
                      <th className="px-5 py-3.5">Auth</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Joined</th>
                      <th className="px-5 py-3.5 text-right">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-sm">
                    {users.map((record) => {
                      const isSelf = currentUser?.id === record._id;
                      return (
                        <tr
                          key={record._id}
                          className="transition-colors hover:bg-surface-hover"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={record.name} size="sm" />
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-ink">
                                    {record.name}
                                  </span>
                                  {isSelf && (
                                    <Badge variant="brand">You</Badge>
                                  )}
                                </div>
                                <p className="text-xs text-ink-muted">{record.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <Badge
                              variant={
                                record.role === 'admin'
                                  ? 'brand'
                                  : record.role === 'doctor'
                                    ? 'clinical'
                                    : 'neutral'
                              }
                            >
                              {record.role === 'admin' && (
                                <ShieldCheck className="h-3 w-3" />
                              )}
                              {record.role === 'doctor' && (
                                <Shield className="h-3 w-3" />
                              )}
                              {record.role === 'patient' && (
                                <UserCog className="h-3 w-3" />
                              )}
                              <span className="capitalize">{record.role}</span>
                            </Badge>
                            {record.doctorProfileId && (
                              <p className="mt-1 text-[11px] text-ink-muted">
                                {record.doctorProfileId.specialization}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-xs capitalize text-ink-body">
                            {record.authProvider}
                          </td>
                          <td className="px-5 py-4">
                            {record.isBlocked ? (
                              <Badge variant="rose">Blocked</Badge>
                            ) : (
                              <Badge variant="emerald">Active</Badge>
                            )}
                          </td>
                          <td className="px-5 py-4 text-xs tabular-nums text-ink-muted">
                            {formatDate(record.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <select
                                aria-label={`Change role for ${record.name}`}
                                value={record.role}
                                disabled={isSelf || roleMutation.isPending}
                                onChange={(e) => {
                                  const nextRole = e.target.value as UserRole;
                                  if (nextRole !== record.role) {
                                    setPendingRoleChange({
                                      user: record,
                                      newRole: nextRole,
                                    });
                                  }
                                }}
                                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink disabled:opacity-50 focus:border-brand focus:outline-none"
                              >
                                <option value="patient">Patient</option>
                                <option value="doctor">Doctor</option>
                                <option value="admin">Admin</option>
                              </select>

                              <Button
                                variant={record.isBlocked ? 'outline' : 'danger'}
                                size="sm"
                                disabled={isSelf || blockMutation.isPending}
                                onClick={() => setPendingBlockToggle(record)}
                              >
                                {record.isBlocked ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Unblock</span>
                                  </>
                                ) : (
                                  <>
                                    <Ban className="h-3.5 w-3.5" />
                                    <span>Block</span>
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {meta && (
              <Pagination
                page={meta.page}
                limit={meta.limit}
                total={meta.total}
                totalPages={meta.totalPages}
                onPageChange={setPage}
                onLimitChange={(nextLimit) => {
                  setLimit(nextLimit);
                  setPage(1);
                }}
              />
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingRoleChange)}
        onClose={() => setPendingRoleChange(null)}
        onConfirm={() => {
          if (pendingRoleChange) {
            roleMutation.mutate({
              id: pendingRoleChange.user._id,
              role: pendingRoleChange.newRole,
            });
          }
        }}
        title="Confirm Role Change"
        description={
          pendingRoleChange
            ? `Change ${pendingRoleChange.user.name}'s role from "${pendingRoleChange.user.role}" to "${pendingRoleChange.newRole}"? ${
                pendingRoleChange.newRole === 'doctor'
                  ? 'A linked Doctor directory profile will be created automatically if none exists.'
                  : ''
              }`
            : ''
        }
        confirmLabel="Update Role"
        isLoading={roleMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(pendingBlockToggle)}
        onClose={() => setPendingBlockToggle(null)}
        onConfirm={() => {
          if (pendingBlockToggle) {
            blockMutation.mutate({
              id: pendingBlockToggle._id,
              isBlocked: !pendingBlockToggle.isBlocked,
            });
          }
        }}
        title={
          pendingBlockToggle?.isBlocked
            ? 'Unblock User Account'
            : 'Block User Account'
        }
        description={
          pendingBlockToggle?.isBlocked
            ? `Restore portal and API access for ${pendingBlockToggle.name} (${pendingBlockToggle.email})?`
            : `Immediately block ${pendingBlockToggle?.name} (${pendingBlockToggle?.email}) from signing in or calling protected APIs?`
        }
        confirmLabel={pendingBlockToggle?.isBlocked ? 'Unblock User' : 'Block User'}
        isLoading={blockMutation.isPending}
      />
    </AppShell>
  );
}
