import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { financeApi } from '../../services/financeApi';

const template = 'external_id,date,type,amount_paise,category,description\r\n';

export function TransactionImport() {
  const { token } = useAuth();
  const { accounts, refreshData } = useFinance();
  const [account, setAccount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  if (!token || !accounts.length) return null;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !account || busy) return;
    if (file.size > 80_000) {
      setStatus('Choose a CSV file under 80 KB.');
      return;
    }
    setBusy(true);
    setStatus('Importing transactions…');
    try {
      const response = await financeApi.importCsv(account, await file.text(), token);
      await refreshData();
      setStatus(`Imported ${response.imported} · Previously imported ${response.duplicates}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  return <details className="rounded-3xl frosted-glass p-4 border border-white/10 text-sm">
    <summary className="cursor-pointer font-semibold">Import transactions from CSV</summary>
    <form onSubmit={submit} className="space-y-3 pt-3">
      <p>Choose the account whose balance should be adjusted. Use your statement’s stable transaction IDs and positive amounts in paise.</p>
      <a className="underline text-[#42D392]" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(template)}
        download="finance-companion-template.csv">Download CSV template</a>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1">Account
          <select className="rounded-lg bg-[#141a17] p-2" value={account} onChange={event => setAccount(event.target.value)} required>
            <option value="">Select an account</option>
            {accounts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1">CSV file
          <input type="file" accept=".csv,text/csv" onChange={event => setFile(event.target.files?.[0] ?? null)} required />
        </label>
        <button className="rounded-lg bg-[#42D392] px-4 py-2 font-semibold text-black disabled:opacity-50" disabled={busy}>Import</button>
      </div>
      <p role="status">{status}</p>
    </form>
  </details>;
}
