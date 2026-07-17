import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/adminSupabase';
import { Plus, CreditCard as Edit, Trash2, Save, X, ChevronDown, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

interface FoodCompositionRow {
  id: string;
  food_group: string;
  food_code: string;
  food_name: string;
  scientific_name: string | null;
  country: string | null;
  food_form: string | null;
  description: string | null;
  constituent: string;
  category: string;
  component: string;
  unit: string;
  concentration: number | null;
}

interface FoodGroup {
  food_code: string;
  food_name: string;
  food_group: string;
  rows: FoodCompositionRow[];
}

const emptyRow: Omit<FoodCompositionRow, 'id'> = {
  food_group: '',
  food_code: '',
  food_name: '',
  scientific_name: null,
  country: null,
  food_form: null,
  description: null,
  constituent: 'Macronutrient',
  category: '',
  component: '',
  unit: 'g',
  concentration: null,
};

export default function AdminFoodManagement() {
  const [rows, setRows] = useState<FoodCompositionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCodes, setExpandedCodes] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Omit<FoodCompositionRow, 'id'>>(emptyRow);
  const [addingToCode, setAddingToCode] = useState<string | null>(null);
  const [addForm, setAddForm] = useState<Omit<FoodCompositionRow, 'id'>>(emptyRow);
  const [showNewFoodForm, setShowNewFoodForm] = useState(false);
  const [newFoodForm, setNewFoodForm] = useState<Omit<FoodCompositionRow, 'id'>>(emptyRow);

  useEffect(() => {
    loadRows();
  }, []);

  const loadRows = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('food_composition')
        .select('*')
        .order('food_name')
        .order('component');
      if (error) throw error;
      setRows(data || []);
    } catch {
      toast.error('Failed to load food composition data');
    } finally {
      setLoading(false);
    }
  };

  const groupedFoods = (): FoodGroup[] => {
    const map = new Map<string, FoodGroup>();
    for (const row of rows) {
      const key = row.food_code || row.food_name;
      if (!map.has(key)) {
        map.set(key, {
          food_code: row.food_code,
          food_name: row.food_name,
          food_group: row.food_group,
          rows: [],
        });
      }
      map.get(key)!.rows.push(row);
    }
    return Array.from(map.values()).sort((a, b) => a.food_name.localeCompare(b.food_name));
  };

  const toggleExpand = (code: string) => {
    setExpandedCodes(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleEdit = (row: FoodCompositionRow) => {
    setEditingId(row.id);
    setEditForm({
      food_group: row.food_group,
      food_code: row.food_code,
      food_name: row.food_name,
      scientific_name: row.scientific_name,
      country: row.country,
      food_form: row.food_form,
      description: row.description,
      constituent: row.constituent,
      category: row.category,
      component: row.component,
      unit: row.unit,
      concentration: row.concentration,
    });
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    try {
      const { error } = await supabase
        .from('food_composition')
        .update(editForm)
        .eq('id', editingId);
      if (error) throw error;
      toast.success('Row updated');
      setEditingId(null);
      await loadRows();
    } catch {
      toast.error('Failed to update row');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this nutrient row?')) return;
    try {
      const { error } = await supabase
        .from('food_composition')
        .delete()
        .eq('id', id);
      if (error) throw error;
      toast.success('Row deleted');
      await loadRows();
    } catch {
      toast.error('Failed to delete row');
    }
  };

  const handleDeleteFood = async (foodRows: FoodCompositionRow[]) => {
    if (!confirm(`Delete all ${foodRows.length} nutrient row(s) for "${foodRows[0].food_name}"?`)) return;
    try {
      const ids = foodRows.map(r => r.id);
      const { error } = await supabase
        .from('food_composition')
        .delete()
        .in('id', ids);
      if (error) throw error;
      toast.success('Food item deleted');
      await loadRows();
    } catch {
      toast.error('Failed to delete food item');
    }
  };

  const handleAddNutrient = async (group: FoodGroup) => {
    setAddingToCode(group.food_code || group.food_name);
    setAddForm({
      ...emptyRow,
      food_group: group.food_group,
      food_code: group.food_code,
      food_name: group.food_name,
    });
  };

  const handleSaveAdd = async () => {
    try {
      const { error } = await supabase
        .from('food_composition')
        .insert([addForm]);
      if (error) throw error;
      toast.success('Nutrient row added');
      setAddingToCode(null);
      await loadRows();
    } catch {
      toast.error('Failed to add nutrient row');
    }
  };

  const handleSaveNewFood = async () => {
    try {
      const { error } = await supabase
        .from('food_composition')
        .insert([newFoodForm]);
      if (error) throw error;
      toast.success('Food item created');
      setShowNewFoodForm(false);
      setNewFoodForm(emptyRow);
      await loadRows();
    } catch {
      toast.error('Failed to create food item');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const groups = groupedFoods();

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Food Composition Management</h1>
          <p className="text-sm text-gray-500 mt-1">{rows.length} nutrient records across {groups.length} food items</p>
        </div>
        <button
          onClick={() => setShowNewFoodForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add Food Item
        </button>
      </div>

      {/* New food form */}
      {showNewFoodForm && (
        <div className="bg-white rounded-xl shadow-md border border-blue-100 p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">New Food Item</h2>
          <NutrientRowForm
            form={newFoodForm}
            onChange={setNewFoodForm}
            showFoodFields
          />
          <div className="flex gap-2 mt-4">
            <button onClick={handleSaveNewFood} className="flex items-center gap-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
              <Save className="w-4 h-4" /> Save
            </button>
            <button onClick={() => setShowNewFoodForm(false)} className="flex items-center gap-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm">
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Food groups */}
      <div className="space-y-3">
        {groups.map(group => {
          const key = group.food_code || group.food_name;
          const isExpanded = expandedCodes.has(key);
          return (
            <div key={key} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              {/* Group header */}
              <div className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 cursor-pointer"
                   onClick={() => toggleExpand(key)}>
                <div className="flex items-center gap-3">
                  {isExpanded
                    ? <ChevronDown className="w-4 h-4 text-gray-400" />
                    : <ChevronRight className="w-4 h-4 text-gray-400" />}
                  <div>
                    <div className="font-semibold text-gray-900">{group.food_name}</div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {group.food_group} {group.food_code && `· ${group.food_code}`} · {group.rows.length} component{group.rows.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => handleAddNutrient(group)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Component
                  </button>
                  <button
                    onClick={() => handleDeleteFood(group.rows)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    title="Delete all rows for this food"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded rows */}
              {isExpanded && (
                <div className="border-t border-gray-100">
                  {/* Add nutrient inline form */}
                  {addingToCode === key && (
                    <div className="px-5 py-4 bg-blue-50 border-b border-blue-100">
                      <h3 className="text-sm font-semibold text-blue-800 mb-3">Add Nutrient Component</h3>
                      <NutrientRowForm form={addForm} onChange={setAddForm} showFoodFields={false} />
                      <div className="flex gap-2 mt-3">
                        <button onClick={handleSaveAdd} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">
                          <Save className="w-4 h-4" /> Save
                        </button>
                        <button onClick={() => setAddingToCode(null)} className="flex items-center gap-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm">
                          <X className="w-4 h-4" /> Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                        <tr>
                          <th className="px-4 py-2 text-left">Constituent</th>
                          <th className="px-4 py-2 text-left">Category</th>
                          <th className="px-4 py-2 text-left">Component</th>
                          <th className="px-4 py-2 text-left">Concentration</th>
                          <th className="px-4 py-2 text-left">Unit</th>
                          <th className="px-4 py-2 text-left">Food Form</th>
                          <th className="px-4 py-2 text-left">Description</th>
                          <th className="px-4 py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {group.rows.map(row => (
                          <tr key={row.id} className="hover:bg-gray-50">
                            {editingId === row.id ? (
                              <>
                                <td className="px-4 py-2">
                                  <input className="w-full border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.constituent}
                                    onChange={e => setEditForm({ ...editForm, constituent: e.target.value })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input className="w-full border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.category}
                                    onChange={e => setEditForm({ ...editForm, category: e.target.value })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input className="w-full border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.component}
                                    onChange={e => setEditForm({ ...editForm, component: e.target.value })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input type="number" className="w-24 border border-gray-300 rounded px-2 py-1 text-sm"
                                    value={editForm.concentration ?? ''} onChange={e => setEditForm({ ...editForm, concentration: e.target.value ? parseFloat(e.target.value) : null })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input className="w-16 border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.unit}
                                    onChange={e => setEditForm({ ...editForm, unit: e.target.value })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input className="w-full border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.food_form ?? ''}
                                    onChange={e => setEditForm({ ...editForm, food_form: e.target.value || null })} />
                                </td>
                                <td className="px-4 py-2">
                                  <input className="w-full border border-gray-300 rounded px-2 py-1 text-sm" value={editForm.description ?? ''}
                                    onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
                                </td>
                                <td className="px-4 py-2 text-right">
                                  <div className="flex justify-end gap-1">
                                    <button onClick={handleSaveEdit} className="p-1.5 text-green-600 hover:bg-green-50 rounded">
                                      <Save className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => setEditingId(null)} className="p-1.5 text-gray-500 hover:bg-gray-100 rounded">
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-4 py-2 text-gray-700">{row.constituent}</td>
                                <td className="px-4 py-2 text-gray-700">{row.category}</td>
                                <td className="px-4 py-2 font-medium text-gray-900">{row.component}</td>
                                <td className="px-4 py-2 text-gray-900 font-mono">{row.concentration ?? '—'}</td>
                                <td className="px-4 py-2 text-gray-500">{row.unit}</td>
                                <td className="px-4 py-2 text-gray-500">{row.food_form ?? '—'}</td>
                                <td className="px-4 py-2 text-gray-500 max-w-[200px] truncate">{row.description ?? '—'}</td>
                                <td className="px-4 py-2 text-right">
                                  <div className="flex justify-end gap-1">
                                    <button onClick={() => handleEdit(row)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded">
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(row.id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {groups.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <p className="text-gray-500 text-lg mb-4">No food composition data found.</p>
            <button
              onClick={() => setShowNewFoodForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Add Your First Food Item
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface NutrientRowFormProps {
  form: Omit<FoodCompositionRow, 'id'>;
  onChange: (f: Omit<FoodCompositionRow, 'id'>) => void;
  showFoodFields: boolean;
}

function NutrientRowForm({ form, onChange, showFoodFields }: NutrientRowFormProps) {
  const field = (label: string, key: keyof Omit<FoodCompositionRow, 'id'>, type: string = 'text') => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <input
        type={type}
        value={(form[key] ?? '') as string | number}
        onChange={e => onChange({ ...form, [key]: type === 'number' ? (e.target.value ? parseFloat(e.target.value) : null) : (e.target.value || null) })}
        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-400"
      />
    </div>
  );

  return (
    <div className="space-y-3">
      {showFoodFields && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {field('Food Group', 'food_group')}
          {field('Food Code', 'food_code')}
          {field('Food Name', 'food_name')}
          {field('Scientific Name', 'scientific_name')}
          {field('Country', 'country')}
          {field('Food Form', 'food_form')}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {field('Constituent', 'constituent')}
        {field('Category', 'category')}
        {field('Component', 'component')}
        {field('Unit', 'unit')}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {field('Concentration', 'concentration', 'number')}
        {field('Description', 'description')}
      </div>
    </div>
  );
}
