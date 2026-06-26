'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Upload, FileText, ArrowLeft } from 'lucide-react';
import api from '@/app/lib/api';
import { Button } from '@/components/ui/button';

const REQUIRED_COLUMNS = ['name_en', 'name_si', 'categoryId'];
const TEMPLATE_HEADER = 'name_en,name_si,description_en,description_si,categoryId,type,basePrice,stock,badges,images';
const TEMPLATE_EXAMPLE = 'Carrot,කැරට්,Fresh carrots,නැවුම් කැරට්,CATEGORY_ID,normal,350,100,best_seller,https://example.com/carrot.png';

type ImportResult = { success?: boolean; message?: string; data?: { imported: number }; error?: string };

export default function BulkImportPage() {
    const router = useRouter();
    const [csv, setCsv] = useState('');
    const [fileName, setFileName] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState<ImportResult | null>(null);

    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        setCsv(text);
        setFileName(file.name);
        setResult(null);
    };

    // Lightweight preview parsing (the server does authoritative validation).
    const lines = csv.split(/\r?\n/).filter((l) => l.trim());
    const header = lines[0]?.split(',').map((h) => h.trim()) ?? [];
    const dataRowCount = Math.max(0, lines.length - 1);
    const missingColumns = REQUIRED_COLUMNS.filter((c) => !header.includes(c));

    const submit = async () => {
        setSubmitting(true);
        setResult(null);
        const res = (await api.products.bulkImport({ csv })) as ImportResult;
        setResult(res);
        setSubmitting(false);
        if (res?.success) {
            setTimeout(() => router.push('/admin/products'), 1500);
        }
    };

    const downloadTemplate = () => {
        const blob = new Blob([`${TEMPLATE_HEADER}\n${TEMPLATE_EXAMPLE}\n`], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'product-import-template.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6 max-w-3xl">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Bulk Import Products</h1>
                <Button variant="ghost" size="sm" asChild>
                    <Link href="/admin/products"><ArrowLeft className="h-4 w-4 mr-1" /> Back</Link>
                </Button>
            </div>

            <div className="rounded-lg border bg-card p-5 space-y-3 text-sm">
                <p className="font-medium">How it works</p>
                <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Upload a CSV file or paste CSV text below.</li>
                    <li>The first row must be a header. Required columns: <code>name_en</code>, <code>name_si</code>, <code>categoryId</code>.</li>
                    <li>Optional: <code>description_en</code>, <code>description_si</code>, <code>type</code> (organic/normal), <code>basePrice</code>, <code>stock</code>, <code>badges</code>, <code>images</code>.</li>
                    <li><code>badges</code> and <code>images</code> accept multiple values separated by <code>|</code> (pipe).</li>
                    <li>Import is all-or-nothing — if any row is invalid, nothing is imported.</li>
                </ul>
                <Button variant="outline" size="sm" onClick={downloadTemplate}>
                    <FileText className="h-4 w-4 mr-1" /> Download CSV template
                </Button>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium">Upload CSV file</label>
                <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFile}
                    className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5 file:text-sm"
                />
                {fileName && <p className="text-xs text-muted-foreground">Loaded: {fileName}</p>}
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium">Or paste CSV</label>
                <textarea
                    value={csv}
                    onChange={(e) => { setCsv(e.target.value); setResult(null); }}
                    rows={8}
                    placeholder={`${TEMPLATE_HEADER}\n${TEMPLATE_EXAMPLE}`}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm font-mono"
                />
            </div>

            {/* Preview */}
            {csv.trim() && (
                <div className="rounded-lg border p-4 text-sm space-y-2">
                    <p className="font-medium">Preview</p>
                    <p className="text-muted-foreground">{dataRowCount} product row(s) detected.</p>
                    {missingColumns.length > 0 && (
                        <p className="text-destructive">
                            Missing required column(s): {missingColumns.join(', ')}
                        </p>
                    )}
                </div>
            )}

            {result && (
                <div
                    className={`rounded-md border p-3 text-sm ${
                        result.success
                            ? 'border-green-500/40 bg-green-500/5 text-green-700 dark:text-green-400'
                            : 'border-destructive/40 bg-destructive/5 text-destructive'
                    }`}
                >
                    {result.success
                        ? `✓ ${result.data?.imported ?? 0} products imported. Redirecting…`
                        : `${result.message || 'Import failed'}${result.error ? ` — ${result.error}` : ''}`}
                </div>
            )}

            <div className="flex items-center gap-3">
                <Button onClick={submit} disabled={submitting || !csv.trim() || dataRowCount === 0 || missingColumns.length > 0}>
                    <Upload className="h-4 w-4 mr-1" />
                    {submitting ? 'Importing…' : `Import ${dataRowCount} product(s)`}
                </Button>
                <Button variant="outline" onClick={() => { setCsv(''); setFileName(''); setResult(null); }}>
                    Clear
                </Button>
            </div>
        </div>
    );
}
