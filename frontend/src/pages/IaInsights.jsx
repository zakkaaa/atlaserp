import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, AlertTriangle, Scale, Upload, FileText, CheckCircle, RefreshCw } from 'lucide-react';

const IaInsights = () => {
  const [activeTab, setActiveTab] = useState('forecasting'); // 'forecasting' | 'taxes' | 'ocr'
  const [predictions, setPredictions] = useState([]);
  const [taxReport, setTaxReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // OCR state
  const [selectedFile, setSelectedFile] = useState(null);
  const [ocrResult, setOcrResult] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  const token = localStorage.getItem('token');

  const fetchPredictions = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/ai/predictions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setPredictions(data);
      } else {
        setErrorMsg('Erreur lors du chargement des prévisions de stocks.');
      }
    } catch (err) {
      setErrorMsg('Impossible de communiquer avec le service de prévision IA.');
    } finally {
      setLoading(false);
    }
  };

  const fetchTaxReport = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/ai/estimations-fiscales', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setTaxReport(data);
      } else {
        setErrorMsg('Erreur lors du chargement de l\'estimation fiscale.');
      }
    } catch (err) {
      setErrorMsg('Impossible de se connecter au service d\'évaluation fiscale IA.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'forecasting') {
      fetchPredictions();
    } else if (activeTab === 'taxes') {
      fetchTaxReport();
    }
  }, [activeTab]);

  const handleOcrSimulate = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setOcrLoading(true);
    setSuccessMsg('');
    setErrorMsg('');
    setOcrResult(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('/api/ai/ocr', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      const data = await response.json();
      if (response.ok) {
        setOcrResult(data);
        setSuccessMsg(`OCR exécuté avec succès via ${data.ocr_mode ? data.ocr_mode.toUpperCase() : 'IA'} !`);
      } else {
        setErrorMsg(data.message || 'Erreur lors de l\'analyse OCR du document.');
      }
    } catch (err) {
      setErrorMsg('Erreur de connexion avec le service OCR.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handlePostOcrToLedger = async () => {
    if (!ocrResult) return;
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      // Send transaction to backend
      const response = await fetch('/api/comptabilite/ecritures', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          entryDate: ocrResult.date,
          reference: "OCR-ICE-" + ocrResult.ice.substring(0, 5),
          description: ocrResult.description,
          journalType: "ACHAT",
          lines: [
            {
              accountCode: "6111", // Achats
              debit: ocrResult.montant_ht,
              credit: 0,
              label: "Fournitures de bureau (OCR)"
            },
            {
              accountCode: "3455", // TVA récupérable
              debit: ocrResult.tva,
              credit: 0,
              label: "TVA récupérable 20%"
            },
            {
              accountCode: "4411", // Fournisseur
              debit: 0,
              credit: ocrResult.ttc,
              label: "Facture fournisseur OCR"
            }
          ]
        })
      });

      const data = await response.json();
      if (response.ok) {
        setSuccessMsg('Écriture comptable générée et équilibrée avec succès dans le Grand Livre !');
        setOcrResult(null);
        setSelectedFile(null);
      } else {
        setErrorMsg(data.message || 'Erreur lors de la comptabilisation.');
      }
    } catch (err) {
      setErrorMsg('Erreur de connexion avec le grand livre.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-morocco-red animate-pulse" />
            <span>Module d'Intelligence Artificielle & Analyses</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Prévisions intelligentes de stock, estimations fiscales automatiques 2026 et reconnaissance OCR de factures.
          </p>
        </div>
        <button 
          onClick={() => activeTab === 'forecasting' ? fetchPredictions() : fetchTaxReport()}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg text-sm transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-4 border-b border-slate-800 pb-px">
        <button
          onClick={() => setActiveTab('forecasting')}
          className={`pb-4 px-2 font-semibold text-sm transition ${activeTab === 'forecasting' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Prévisions de Stock (Demande)
        </button>
        <button
          onClick={() => setActiveTab('taxes')}
          className={`pb-4 px-2 font-semibold text-sm transition ${activeTab === 'taxes' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Estimation Fiscale & Taxes (IS/TVA)
        </button>
        <button
          onClick={() => setActiveTab('ocr')}
          className={`pb-4 px-2 font-semibold text-sm transition ${activeTab === 'ocr' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Reconnaissance OCR de Factures
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-sm">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-green-950/40 border border-green-500/30 text-green-400 text-sm flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-morocco-green" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tab 1: Demand Forecasting */}
      {activeTab === 'forecasting' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-morocco-green" />
              <span>Prévision Algorithmique de la Demande</span>
            </h3>
            <p className="text-slate-400 text-xs max-w-2xl">
              Ce modèle de régression linéaire utilise l'historique des ventes des 6 derniers mois (Janvier - Juin 2026) pour prédire la demande du mois prochain et suggérer des points de commande critiques.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500">Chargement des analyses de stock...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {predictions.map((p, idx) => {
                const totalSales = p.monthlySalesHistory.reduce((acc, curr) => acc + curr, 0);
                return (
                  <div key={idx} className="glass-card p-6 rounded-2xl flex flex-col justify-between border border-slate-800 hover:border-slate-700 transition">
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="text-lg font-bold text-white">{p.productName}</h4>
                          <span className="text-xs text-slate-500 font-mono">SKU: {p.sku}</span>
                        </div>
                        {p.aiServiceOffline && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-amber-950/40 text-amber-400 border border-amber-500/20">
                            Mode local de secours
                          </span>
                        )}
                      </div>

                      {/* Sparkline simulation / sales history */}
                      <div className="mb-6">
                        <p className="text-slate-400 text-xs mb-2">Historique des ventes mensuelles (Jan - Juin) :</p>
                        <div className="flex items-end space-x-2 h-16 pt-2">
                          {p.monthlySalesHistory.map((val, i) => {
                            const maxVal = Math.max(...p.monthlySalesHistory, 1);
                            const percent = (val / maxVal) * 100;
                            return (
                              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full">
                                <span className="text-[8px] font-mono text-slate-500 mb-1">{val.toFixed(0)}</span>
                                <div 
                                  style={{ height: `${percent}%` }}
                                  className="w-full bg-gradient-to-t from-morocco-green/40 to-morocco-green rounded-t-sm"
                                ></div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/80">
                        <div>
                          <span className="text-slate-500 text-[10px] uppercase font-bold block">Demande Prévue</span>
                          <span className="text-2xl font-bold text-white font-mono">{p.predictedDemand} units</span>
                        </div>
                        <div>
                          <span className="text-slate-500 text-[10px] uppercase font-bold block">Seuil d'Alerte (Reorder)</span>
                          <span className="text-2xl font-bold text-morocco-red font-mono">{p.reorderPoint} units</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {predictions.length === 0 && (
                <div className="md:col-span-2 text-center py-12 text-slate-500">
                  Aucun produit avec un historique de stock suffisant n'est présent.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Tax Estimations */}
      {activeTab === 'taxes' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
              <Scale className="w-5 h-5 text-morocco-red" />
              <span>Simulation Fiscale & Optimisation DGI</span>
            </h3>
            <p className="text-slate-400 text-xs max-w-2xl">
              Analyse automatique de la balance des comptes (produits classe 7, charges classe 6 et comptes de TVA 3455/4455) selon le Code Général des Impôts marocain 2026.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500">Analyse de la balance comptable en cours...</div>
          ) : taxReport ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Financial KPI Cards */}
              <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider block">Bénéfice Net Estimé HT</span>
                  <span className="text-3xl font-extrabold text-white mt-2 block font-mono">
                    {taxReport.net_profit.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD
                  </span>
                </div>
                <p className="text-slate-500 text-xs mt-6 italic">Différence des produits (7) et des charges (6).</p>
              </div>

              <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider block">Impôt sur les Sociétés (IS)</span>
                  <span className="text-3xl font-extrabold text-morocco-red mt-2 block font-mono">
                    {taxReport.estimated_is_tax.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD
                  </span>
                </div>
                <p className="text-slate-500 text-xs mt-6 italic">Calculé selon le barème progressif marocain 2026.</p>
              </div>

              <div className="glass-card p-6 rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider block">TVA Nette Due Estimée</span>
                  <span className="text-3xl font-extrabold text-morocco-green mt-2 block font-mono">
                    {taxReport.estimated_tva_due.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} MAD
                  </span>
                </div>
                <p className="text-slate-500 text-xs mt-6 italic">TVA Facturée (4455) - TVA Récupérable (3455).</p>
              </div>

              {/* Disclaimer */}
              <div className="lg:col-span-3 p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                <p className="text-slate-400 text-xs leading-relaxed">
                  {taxReport.disclaimer}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">Aucune donnée financière à analyser.</div>
          )}
        </div>
      )}

      {/* Tab 3: OCR Simulation */}
      {activeTab === 'ocr' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-2xl">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center space-x-2">
              <Upload className="w-5 h-5 text-morocco-red animate-bounce" />
              <span>OCR Auto-Comptabilisation</span>
            </h3>
            <p className="text-slate-400 text-xs max-w-2xl">
              Déposez une facture d'achat fournisseur. Notre IA va lire la date, l'identifiant de l'entreprise (ICE), les montants HT, TVA et TTC pour l'intégrer instantanément et de façon équilibrée dans votre comptabilité.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Upload Area */}
            <div className="glass-card p-6 rounded-2xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center py-12 hover:border-morocco-red/40 transition">
              <Upload className="w-12 h-12 text-slate-500 mb-4" />
              <p className="text-white text-sm font-semibold mb-1">Sélectionnez ou glissez une facture</p>
              <p className="text-slate-500 text-xs mb-4">Formats supportés : PDF, PNG, JPG (Max 5Mo)</p>
              
              <form onSubmit={handleOcrSimulate} className="flex flex-col items-center">
                <input 
                  type="file" 
                  accept=".png,.jpg,.jpeg,.pdf"
                  onChange={(e) => setSelectedFile(e.target.files[0])}
                  className="hidden" 
                  id="ocr-file-upload" 
                />
                <label 
                  htmlFor="ocr-file-upload"
                  className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition"
                >
                  {selectedFile ? selectedFile.name : 'Choisir un fichier'}
                </label>

                {selectedFile && (
                  <button 
                    type="submit" 
                    disabled={ocrLoading}
                    className="mt-6 px-6 py-2.5 bg-morocco-red hover:bg-red-700 text-white rounded-lg text-sm font-bold shadow transition"
                  >
                    {ocrLoading ? 'Analyse OCR en cours...' : 'Lancer l\'analyse OCR'}
                  </button>
                )}
              </form>
            </div>

            {/* OCR Output & Post to Ledger */}
            <div className="glass-card p-6 rounded-2xl h-fit">
              <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-morocco-red" />
                <span>Résultats OCR Extraits</span>
              </h4>

              {ocrLoading ? (
                <div className="text-center py-12 text-slate-500">Notre moteur d'extraction extrait les informations du document...</div>
              ) : ocrResult ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-slate-900/60 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">DATE FACTURE</span>
                      <span className="text-white text-sm font-semibold font-mono">{ocrResult.date}</span>
                    </div>
                    <div className="p-3 bg-slate-900/60 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">ICE FOURNISSEUR</span>
                      <span className="text-white text-sm font-semibold font-mono">{ocrResult.ice}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-900/60 rounded-xl">
                    <span className="text-[10px] text-slate-500 block">DÉTAIL / DESCRIPTION</span>
                    <span className="text-white text-sm font-semibold">{ocrResult.description}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 bg-slate-900/60 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">TOTAL HT</span>
                      <span className="text-white text-sm font-semibold font-mono">{ocrResult.montant_ht.toFixed(2)} MAD</span>
                    </div>
                    <div className="p-3 bg-slate-900/60 rounded-xl">
                      <span className="text-[10px] text-slate-500 block">TVA (20%)</span>
                      <span className="text-white text-sm font-semibold font-mono">{ocrResult.tva.toFixed(2)} MAD</span>
                    </div>
                    <div className="p-3 bg-slate-900/60 rounded-xl border border-morocco-red/10">
                      <span className="text-morocco-red text-[10px] block">TOTAL TTC</span>
                      <span className="text-white text-sm font-bold font-mono">{ocrResult.ttc.toFixed(2)} MAD</span>
                    </div>
                  </div>

                  <button
                    onClick={handlePostOcrToLedger}
                    disabled={loading}
                    className="w-full py-2.5 bg-gradient-to-r from-morocco-green to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-lg text-sm font-bold shadow transition mt-6"
                  >
                    {loading ? 'Comptabilisation en cours...' : 'Valider & Enregistrer en Comptabilité (Écritures équilibrées)'}
                  </button>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500 border border-slate-900 rounded-xl">
                  Déposez un reçu pour voir les détails d'analyse OCR ici.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IaInsights;
