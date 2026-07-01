import React, { useState, useEffect } from 'react';
import { Users, Plus, FileSpreadsheet, UserPlus, CheckCircle, Calculator } from 'lucide-react';

const HR = () => {
  const [employees, setEmployees] = useState([]);
  const [conges, setConges] = useState([]);
  const [tab, setTab] = useState('employees'); // 'employees' | 'conges' | 'payroll'
  
  const safeFixed = (val, decimals = 2) => {
    if (val === null || val === undefined) return '0.00';
    const num = typeof val === 'number' ? val : parseFloat(val);
    return isNaN(num) ? '0.00' : num.toFixed(decimals);
  };
  
  // New Employee Form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Production');
  const [salary, setSalary] = useState('');
  const [cnssNumber, setCnssNumber] = useState('');
  const [cin, setCin] = useState('');

  // Payroll Calculation states
  const [selectedMonth, setSelectedMonth] = useState('2026-06');
  const [payrollSummary, setPayrollSummary] = useState(null);
  const [payrollSlips, setPayrollSlips] = useState([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = localStorage.getItem('token');

  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/hr/employees', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setEmployees(data);
    } catch (err) {}
  };

  const fetchConges = async () => {
    try {
      const response = await fetch('/api/hr/conges', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setConges(data);
    } catch (err) {}
  };

  useEffect(() => {
    fetchEmployees();
    fetchConges();
  }, [tab]);

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/hr/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          department,
          salary: parseFloat(salary),
          cnssNumber,
          cin,
          hireDate: new Date().toISOString().split('T')[0]
        })
      });
      if (response.ok) {
        setSuccess('Employé ajouté avec succès.');
        setFirstName('');
        setLastName('');
        setEmail('');
        setPhone('');
        setSalary('');
        setCnssNumber('');
        setCin('');
        fetchEmployees();
      } else {
        setError("Erreur lors de l'ajout de l'employé.");
      }
    } catch (err) {
      setError('Impossible de se connecter au serveur.');
    }
  };

  const handleApproveConge = async (congeId) => {
    try {
      const response = await fetch(`/api/hr/conges/approve/${congeId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchConges();
      }
    } catch (err) {}
  };

  const handleRunPayroll = async () => {
    setError('');
    setPayrollSummary(null);
    try {
      const response = await fetch(`/api/hr/paie/calcul?month=${selectedMonth}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setPayrollSummary(data.summary);
        setPayrollSlips(data.payslips);
        setSuccess(`Calcul de paie terminé et comptabilisé automatiquement pour ${selectedMonth}`);
      } else {
        setError(data.message || 'Erreur lors du calcul de la paie.');
      }
    } catch (err) {
      setError('Erreur réseau lors de la simulation de la paie.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tabs Menu */}
      <div className="flex space-x-4 border-b border-slate-800 pb-px">
        <button
          onClick={() => setTab('employees')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'employees' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Salariés
        </button>
        <button
          onClick={() => setTab('conges')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'conges' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Congés & Absences
        </button>
        <button
          onClick={() => setTab('payroll')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'payroll' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Calcul de Paie & Livre de Paie
        </button>
      </div>

      {tab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Employee list */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Profils des Employés</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Collaborateur</th>
                      <th className="px-4 py-3">CIN</th>
                      <th className="px-4 py-3">Département</th>
                      <th className="px-4 py-3 text-right">Salaire Base</th>
                      <th className="px-4 py-3">N° CNSS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => (
                      <tr key={emp.id} className="border-b border-slate-800 hover:bg-slate-800/20">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-semibold text-white">{emp.firstName} {emp.lastName}</p>
                          <p className="text-xs text-slate-500">{emp.email}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono">{emp.cin || 'N/A'}</td>
                        <td className="px-4 py-3.5">{emp.department}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-white">{safeFixed(emp.salary)} MAD</td>
                        <td className="px-4 py-3.5 font-mono">{emp.cnssNumber || 'N/A'}</td>
                      </tr>
                    ))}
                    {employees.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center py-6 text-slate-500">Aucun collaborateur trouvé.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Form container */}
          <div className="glass-card rounded-2xl p-6 h-fit">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <UserPlus className="w-5 h-5 text-morocco-red" />
              <span>Créer une Fiche</span>
            </h3>

            {error && <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-xs">{error}</div>}
            {success && <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-xs">{success}</div>}

            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div className="flex space-x-2">
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Prénom</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Nom</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Adresse Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>

              <div className="flex space-x-2">
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">CIN</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: AB12345"
                    value={cin}
                    onChange={(e) => setCin(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">N° CNSS</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 123456789"
                    value={cnssNumber}
                    onChange={(e) => setCnssNumber(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
              </div>

              <div className="flex space-x-2">
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Salaire Base (Brut)</label>
                  <input
                    type="number"
                    required
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Département</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm focus:outline-none"
                  >
                    <option value="Production">Production</option>
                    <option value="Administration">Administration</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Logistique">Logistique</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-morocco-red hover:bg-red-700 text-white rounded-lg text-sm font-bold transition"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'conges' && (
        <div className="glass-card rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-4">Demandes de Congés en attente</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-3">Employé</th>
                  <th className="px-4 py-3">Période</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Raison</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {conges.map((c) => (
                  <tr key={c.id} className="border-b border-slate-800 hover:bg-slate-800/20">
                    <td className="px-4 py-3.5 font-semibold text-white">{c.employeeName}</td>
                    <td className="px-4 py-3.5 text-xs">{c.startDate} au {c.endDate}</td>
                    <td className="px-4 py-3.5"><span className="px-2 py-0.5 rounded bg-slate-800 text-[10px]">{c.leaveType}</span></td>
                    <td className="px-4 py-3.5 text-slate-400 italic text-xs">{c.reason || 'Non renseignée'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${c.status === 'APPROVED' ? 'bg-morocco-green/10 text-morocco-green' : 'bg-yellow-500/10 text-yellow-500'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {c.status === 'PENDING' && (
                        <button
                          onClick={() => handleApproveConge(c.id)}
                          className="p-1 text-morocco-green hover:underline flex items-center space-x-1"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span className="text-xs">Approuver</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {conges.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center py-6 text-slate-500">Aucune demande de congé enregistrée.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'payroll' && (
        <div className="space-y-6">
          {/* Payroll Run Controller */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <Calculator className="w-5 h-5 text-morocco-red" />
              <span>Lancer le Calcul des Bulletins</span>
            </h3>
            
            {success && <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-xs">{success}</div>}
            
            <div className="flex items-end space-x-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Mois de Calcul</label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>
              <button
                onClick={handleRunPayroll}
                className="py-2.5 px-6 bg-gradient-to-r from-morocco-red to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg text-sm font-bold shadow transition"
              >
                Calculer la Paie & Centraliser en Comptabilité
              </button>
            </div>

            {payrollSummary && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-6 pt-6 border-t border-slate-800">
                <div className="p-3 bg-slate-900/50 rounded-xl">
                  <p className="text-slate-500 text-[10px] uppercase font-bold">Salaires Brut</p>
                  <p className="text-lg font-bold text-white font-mono">{safeFixed(payrollSummary.totalBrut)} MAD</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl">
                  <p className="text-slate-500 text-[10px] uppercase font-bold">Total CNSS (4.48%)</p>
                  <p className="text-lg font-bold text-white font-mono">{safeFixed(payrollSummary.totalCNSS)} MAD</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl">
                  <p className="text-slate-500 text-[10px] uppercase font-bold">Total AMO (2.26%)</p>
                  <p className="text-lg font-bold text-white font-mono">{safeFixed(payrollSummary.totalAMO)} MAD</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl">
                  <p className="text-slate-500 text-[10px] uppercase font-bold">Total IR</p>
                  <p className="text-lg font-bold text-white font-mono">{safeFixed(payrollSummary.totalIR)} MAD</p>
                </div>
                <div className="p-3 bg-slate-900/50 rounded-xl border border-morocco-green/20">
                  <p className="text-morocco-green text-[10px] uppercase font-bold">Net Net A Payer</p>
                  <p className="text-lg font-bold text-morocco-green font-mono">{safeFixed(payrollSummary.totalNet)} MAD</p>
                </div>
              </div>
            )}
          </div>

          {/* Payslips Detail ledger */}
          {payrollSlips.length > 0 && (
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Bulletins Générés (Livre de Paie)</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Nom Collaborateur</th>
                      <th className="px-4 py-3 text-right">Brut</th>
                      <th className="px-4 py-3 text-right">CNSS</th>
                      <th className="px-4 py-3 text-right">AMO</th>
                      <th className="px-4 py-3 text-right">IR retenue</th>
                      <th className="px-4 py-3 text-right">Net Social</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrollSlips.map((slip, idx) => (
                      <tr key={idx} className="border-b border-slate-800 hover:bg-slate-800/20">
                        <td className="px-4 py-3.5 font-semibold text-white">{slip.fullName}</td>
                        <td className="px-4 py-3.5 text-right font-mono">{safeFixed(slip.salaireBrut)}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-red-400">{safeFixed(slip.cnss)}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-red-400">{safeFixed(slip.amo)}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-red-400">{safeFixed(slip.ir)}</td>
                        <td className="px-4 py-3.5 text-right font-mono text-morocco-green font-bold">{safeFixed(slip.salaireNet)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HR;
