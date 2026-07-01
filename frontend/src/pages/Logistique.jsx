import React, { useState, useEffect } from 'react';
import { Package, Plus, History, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

const Logistique = () => {
  const [produits, setProduits] = useState([]);
  const [mouvements, setMouvements] = useState([]);
  const [tab, setTab] = useState('produits'); // 'produits' | 'mouvements'

  // New Product Form State
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');

  // New Movement Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [movementType, setMovementType] = useState('ENTREE');
  const [description, setDescription] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const token = localStorage.getItem('token');

  const fetchProduits = async () => {
    try {
      const response = await fetch('/api/logistique/produits', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setProduits(data);
    } catch (err) {}
  };

  const fetchMouvements = async () => {
    try {
      const response = await fetch('/api/logistique/mouvements', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setMouvements(data);
    } catch (err) {}
  };

  useEffect(() => {
    fetchProduits();
    fetchMouvements();
  }, [tab]);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/logistique/produits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          sku,
          price: parseFloat(price)
        })
      });
      if (response.ok) {
        setSuccess('Produit enregistré avec succès.');
        setName('');
        setSku('');
        setPrice('');
        fetchProduits();
      } else {
        setError('Erreur lors de l\'ajout du produit.');
      }
    } catch (err) {
      setError('Erreur de réseau.');
    }
  };

  const handleAddMovement = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/logistique/mouvements?productId=${selectedProductId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          quantity: parseFloat(quantity),
          movementType,
          description
        })
      });
      if (response.ok) {
        setSuccess('Mouvement de stock enregistré.');
        setQuantity('');
        setDescription('');
        fetchProduits();
      } else {
        setError('Erreur lors de l\'enregistrement du mouvement.');
      }
    } catch (err) {
      setError('Erreur de réseau.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tabs Menu */}
      <div className="flex space-x-4 border-b border-slate-800 pb-px">
        <button
          onClick={() => setTab('produits')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'produits' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Articles & Catalogue
        </button>
        <button
          onClick={() => setTab('mouvements')}
          className={`pb-4 px-2 font-semibold text-sm transition ${tab === 'mouvements' ? 'border-b-2 border-morocco-red text-white' : 'text-slate-400 hover:text-white'}`}
        >
          Mouvements de Stocks
        </button>
      </div>

      {tab === 'produits' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Product Catalog */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Catalogue Articles</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Code / SKU</th>
                      <th className="px-4 py-3">Désignation</th>
                      <th className="px-4 py-3 text-right">Prix Unitaire HT</th>
                      <th className="px-4 py-3 text-right">Quantité en Main</th>
                    </tr>
                  </thead>
                  <tbody>
                    {produits.map((p) => (
                      <tr key={p.id} className="border-b border-slate-800 hover:bg-slate-800/20">
                        <td className="px-4 py-3.5 font-mono text-white">{p.sku || 'N/A'}</td>
                        <td className="px-4 py-3.5 font-semibold">{p.name}</td>
                        <td className="px-4 py-3.5 text-right font-mono">{p.price.toFixed(2)} MAD</td>
                        <td className="px-4 py-3.5 text-right font-mono">
                          <span className={`px-2 py-0.5 rounded ${p.stockLevel <= 5 ? 'bg-morocco-red/10 text-morocco-red font-bold' : 'text-white'}`}>
                            {p.stockLevel.toFixed(0)}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {produits.length === 0 && (
                      <tr>
                        <td colSpan="4" className="text-center py-6 text-slate-500">Aucun produit dans le catalogue.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Form Create Product */}
          <div className="glass-card rounded-2xl p-6 h-fit">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <Plus className="w-5 h-5 text-morocco-red" />
              <span>Créer un Article</span>
            </h3>

            {error && <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-xs">{error}</div>}
            {success && <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-xs">{success}</div>}

            <form onSubmit={handleAddProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Désignation</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Écran Dell 24 pouces"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Code Article (SKU)</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: DE-24-SCR"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Prix Unitaire HT</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-morocco-red hover:bg-red-700 text-white rounded-lg text-sm font-bold transition"
              >
                Enregistrer l'article
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'mouvements' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Movement history list */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Journal des Mouvements</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="text-xs uppercase bg-slate-900 text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Article</th>
                      <th className="px-4 py-3">Sens</th>
                      <th className="px-4 py-3 text-right">Quantité</th>
                      <th className="px-4 py-3">Détail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mouvements.map((m) => (
                      <tr key={m.id} className="border-b border-slate-800 hover:bg-slate-800/20">
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs">{new Date(m.timestamp).toLocaleString()}</td>
                        <td className="px-4 py-3.5 font-semibold text-white">{m.productName}</td>
                        <td className="px-4 py-3.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] flex items-center w-fit space-x-1 ${m.movementType === 'ENTREE' ? 'bg-morocco-green/10 text-morocco-green' : 'bg-morocco-red/10 text-morocco-red'}`}>
                            {m.movementType === 'ENTREE' ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownLeft className="w-3 h-3" />}
                            <span>{m.movementType}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-bold text-white">{m.quantity}</td>
                        <td className="px-4 py-3.5 text-slate-400 text-xs italic">{m.description || '-'}</td>
                      </tr>
                    ))}
                    {mouvements.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center py-6 text-slate-500">Aucun mouvement enregistré.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Form Register Stock movement */}
          <div className="glass-card rounded-2xl p-6 h-fit">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center space-x-2">
              <History className="w-5 h-5 text-morocco-red" />
              <span>Saisir un Mouvement</span>
            </h3>

            {error && <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-500/30 text-red-400 text-xs">{error}</div>}
            {success && <div className="mb-4 p-3 rounded-lg bg-green-950/40 border border-green-500/30 text-green-400 text-xs">{success}</div>}

            <form onSubmit={handleAddMovement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Sélectionner l'article</label>
                <select
                  required
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                >
                  <option value="">-- Choisir un produit --</option>
                  {produits.map(p => (
                    <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex space-x-2">
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Quantité</label>
                  <input
                    type="number"
                    required
                    placeholder="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  />
                </div>
                <div className="w-1/2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Sens</label>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                  >
                    <option value="ENTREE">Entrée Stock</option>
                    <option value="SORTIE">Sortie Stock</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Motif / Commentaire</label>
                <input
                  type="text"
                  placeholder="Ex: Réception fournisseur / Livraison client"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 px-3 text-white text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-morocco-red hover:bg-red-700 text-white rounded-lg text-sm font-bold transition"
              >
                Mouvementer le Stock
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Logistique;
