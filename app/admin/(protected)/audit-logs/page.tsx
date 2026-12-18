'use client';

import { useEffect, useState } from 'react';
import { Loader2, History } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { adminCrud } from '@/lib/admin-crud';
import type { AuditLog } from '@/lib/types';
import { toast } from 'sonner';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminCrud<AuditLog>({
      operation: 'select',
      table: 'audit_logs',
      data: { orderBy: 'created_at', ascending: false, limit: 200 },
    })
      .then(setLogs)
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Failed to load logs'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex items-center gap-2">
        <History className="h-6 w-6 text-secondary" />
        <div>
          <h1 className="text-2xl font-extrabold">Admin Audit Logs</h1>
          <p className="text-sm text-muted-foreground">Append-only security record of administrative changes.</p>
        </div>
      </div>

      <Card className="mt-5">
        <CardContent className="pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
            </div>
          ) : logs.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">No audit events recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Admin</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Record ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {new Date(log.created_at).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">{log.admin_email || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={log.action === 'delete' ? 'destructive' : 'secondary'} className="text-[11px] uppercase">
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{log.table_name}</TableCell>
                      <TableCell className="max-w-[180px] truncate text-xs font-mono text-muted-foreground">
                        {log.record_id || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
