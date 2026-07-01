import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, ListFilter, AlertCircle, FileText } from 'lucide-react';

const Comptabilite = () => {
  const [comptes, setComptes] = useState([]);
  const [ecritures, setEcritures] = useState([]);
  const [balance, setBalance] = useState([]);
  const [tab, setTab] = useState('ecritures'); // 'ecritures' | 'comptes' | 'balance'
  
  const safeFixed = (val, decimals = 2) => {
    if (val === null || val === undefined) return '0.00';
    const num = typeof val === 'number' ? val : parseFloat(val);
    return isNaN(num) ? '0.00' : num.toFixed(decimals);
  };
  
  // Form State for new entry
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [journalType, setJournalType] = useState('OD');
  const [lines, setLines] = useState([
    { accountCode: '', debit: 0, credit: 0, label: '' },
    { accountCode: '', debit: 0, credit: 0, label: '' }
  ]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = localStorage.getItem('token');

  const fetchComptes = async () => {
    try {
      const response = await fetch('/api/comptabilite/comptes', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setComptes(data);
    } catch (err) {}
  };

  const fetchEcritures = async () => {
    try {
      const response = await fetch('/api/comptabilite/grand-livre', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setEcritures(data);
    } catch (err) {}
  };

  const fetchBalance = async () => {
    try {
      const response = await fetch('/api/comptabilite/balance', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setBalance(data);
    } catch (err) {}
  };

  useEffect(() => {
    fetchComptes();
    fetchEcritures();
    fetchBalance();
  }, [tab]);

  const handleLineChange = (index, field, value) => {
    const updated = [...lines];
    updated[index][field] = value;
    setLines(updated);
  };

  const addLine = () => {
    setLines([...lines, { accountCode: '', debit: 0, credit: 0, label: '' }]);
  };

  const removeLine = (index) => {
    if (lines.length > 2) {
      setLines(lines.filter((_, idx) => idx !== index));
    }
  };

  const handleSubmitEntry = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Format fields
    const formattedLines = lines.map(line => ({
      accountCode: line.accountCode,
      debit: parseFloat(line.debit) || 0,
      credit: parseFloat(line.credit) || 0,
      label: line.label
    }));

    try {
      const response = await fetch('/api/comptabilite/ecritures', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          entryDate,
          reference,
          description,
          journalType,
          lines: formattedLines
        })
      });
      const data = await response.json();
      if (response.ok) {
        setSuccess('Écriture comptable enregistrée avec succès.');
        // Reset form
        setReference('');
        setDescription('');
        setLines([
          { accountCode: '', debit: 0, credit: 0, label: '' },
          { accountCode: '', debit: 0, credit: 0, label: '' }
        ]);
        fetchEcritures();
      } else {
        setError(data.message || 'Erreur lors de l\'enregistrement.');
      }
    } catch (err) {
      setError('Impossible de communiquer avec le serveur.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tabs Menu */}
      <div className="flex space-x-4 border-b border-slate-800 pb-px">
        <button
          onClick={() => setTab('ecritures')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'ecritures' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Grand Livre
        </button>
        <button
          onClick={() => setTab('comptes')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'comptes' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Plan Comptable (CGNC)
        </button>
        <button
          onClick={() => setTab('balance')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'balance' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Balance des Comptes
        </button>
      </div>

      {tab === 'ecritures' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main List */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Écritures Comptables</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Réf</th>
                      <th className="px-4 py-3">Compte</th>
                      <th className="px-4 py-3">Libellé</th>
                      <th className="px-4 py-3 text-right">Débit</th>
                      <th className="px-4 py-3 text-right">Crédit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ecritures.map((ecr, idx) => (
                      <tr key={idx} className="border-b border-slate-800 hover:bg-slate-800/20">
                        <td className="px-4 py-3.5 whitespace-nowrap">{ecr.date}</td>
                        <td className="px-4 py-3.5 font-semibold text-white">{ecr.reference}</td>
                        <td className="px-4 py-3.5">{ecr.accountCode} - <span className="text-slate-500">{ecr.accountName}</span></td>
                        <td className="px-4 py-3.5 max-w-[150px] truncate">{ecr.label}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-morocco-green">{ecr.debit > 0 ? safeFixed(ecr.debit) : '-'}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-morocco-red">{ecr.credit > 0 ? safeFixed(ecr.credit) : '-'}</td>
                      </tr>
                    ))}
                    {ecritures.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center py-6 text-slate-500">Aucune écriture comptable.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Form Side panel */}
          <div className="glass-card rounded-2xl p-6 h-fit">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <Plus className="w-5 h-5 text-morocco-red" />
              <span>Saisir une Écriture</span>
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-xs">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-xs">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmitEntry} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:border-morocco-red"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Référence</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: FA-2026-001"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:border-morocco-red"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Description</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Facture d'achat bureau"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:border-morocco-red"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Journal</label>
                <select
                  value={journalType}
                  onChange={(e) => setJournalType(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:border-morocco-red"
                >
                  <option value="OD">Opérations Diverses (OD)</option>
                  <option value="VENTE">Journal de Vente</option>
                  <option value="ACHAT">Journal d'Achat</option>
                  <option value="BANQUE">Journal de Banque</option>
                  <option value="CAISSE">Journal de Caisse</option>
                </select>
              </div>

              {/* Lines section */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-400">Lignes d'écriture (Double-partie)</span>
                  <button type="button" onClick={addLine} className="text-xs text-morocco-green hover:underline flex items-center space-x-1">
                    <span>+ Ligne</span>
                  </button>
                </div>

                {lines.map((line, idx) => (
                  <div key={idx} className="p-3 bg-slate-900/50 rounded-lg border border-slate-800 space-y-2 relative">
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        required
                        placeholder="N° Compte (Ex: 6111)"
                        value={line.accountCode}
                        onChange={(e) => handleLineChange(idx, 'accountCode', e.target.value)}
                        className="w-1/2 bg-slate-900 border border-slate-800 rounded py-1 px-2 text-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Libellé ligne"
                        value={line.label}
                        onChange={(e) => handleLineChange(idx, 'label', e.target.value)}
                        className="w-1/2 bg-slate-900 border border-slate-800 rounded py-1 px-2 text-white text-xs"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Débit (MAD)"
                        value={line.debit}
                        onChange={(e) => handleLineChange(idx, 'debit', e.target.value)}
                        className="w-1/2 bg-slate-900 border border-slate-800 rounded py-1 px-2 text-white text-xs font-mono"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Crédit (MAD)"
                        value={line.credit}
                        onChange={(e) => handleLineChange(idx, 'credit', e.target.value)}
                        className="w-1/2 bg-slate-900 border border-slate-800 rounded py-1 px-2 text-white text-xs font-mono"
                      />
                    </div>
                    {lines.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="absolute top-1 right-2 text-red-500 hover:text-red-700 text-xs"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-morocco-red hover:bg-red-700 text-white rounded-lg text-sm font-bold shadow transition"
              >
                Comptabiliser
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'comptes' && (
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Plan Comptable Général des Entreprises (CGNC)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Code Compte</th>
                  <th className="px-4 py-3">Intitulé</th>
                  <th className="px-4 py-3">Classe</th>
                  <th className="px-4 py-3">Parent</th>
                </tr>
              </thead>
              <tbody>
                {comptes.map((c) => (
                  <tr key={c.id} className="border-b border-slate-800 hover:bg-slate-800/20">
                    <td className="px-4 py-3 font-semibold text-white font-mono">{c.code}</td>
                    <td className="px-4 py-3">{c.name}</td>
                    <td className="px-4 py-3">Classe {c.classe}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono">{c.parentCode || 'Aucun'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'balance' && (
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Balance Générale des Comptes</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Compte</th>
                  <th className="px-4 py-3 text-right">Total Débit</th>
                  <th className="px-4 py-3 text-right">Total Crédit</th>
                  <th className="px-4 py-3 text-right">Solde Débiteur</th>
                  <th className="px-4 py-3 text-right">Solde Créditeur</th>
                </tr>
              </thead>
              <tbody>
                {balance.map((b, idx) => {
                  const balanceVal = b.debit - b.credit;
                  const soldeDebiteur = balanceVal > 0 ? balanceVal : 0;
                  const soldeCrediteur = balanceVal < 0 ? Math.abs(balanceVal) : 0;
                  return (
                    <tr key={idx} className="border-b border-slate-800 hover:bg-slate-800/20">
                      <td className="px-4 py-3 font-mono font-semibold text-white">{b.code}</td>
                      <td className="px-4 py-3">{b.name}</td>
                      <td className="px-4 py-3 text-right font-mono">{safeFixed(b.debit)}</td>
                      <td className="px-4 py-3 text-right font-mono">{safeFixed(b.credit)}</td>
                      <td className="px-4 py-3 text-right font-mono text-morocco-green">{soldeDebiteur > 0 ? safeFixed(soldeDebiteur) : '-'}</td>
                      <td className="px-4 py-3 text-right font-mono text-morocco-red">{soldeCrediteur > 0 ? safeFixed(soldeCrediteur) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Comptabilite;
