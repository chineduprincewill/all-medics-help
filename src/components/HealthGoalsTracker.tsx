import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Target, Plus, X, TrendingUp, CheckCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO, differenceInDays } from 'date-fns';

interface HealthGoal {
  id: string;
  title: string;
  description?: string;
  category: string;
  target_value?: number;
  target_unit?: string;
  current_value?: number;
  target_date?: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'abandoned';
  created_at: string;
}

interface GoalProgress {
  id: string;
  recorded_at: string;
  value: number;
  notes?: string;
}

export default function HealthGoalsTracker() {
  const [goals, setGoals] = useState<HealthGoal[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<HealthGoal | null>(null);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newGoal, setNewGoal] = useState({
    title: '',
    description: '',
    category: 'fitness',
    target_value: 0,
    target_unit: '',
    current_value: 0,
    target_date: '',
  });

  const [newProgress, setNewProgress] = useState({
    value: 0,
    notes: '',
    recorded_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  useEffect(() => {
    loadGoals();
  }, []);

  useEffect(() => {
    if (selectedGoal) {
      loadProgress(selectedGoal.id);
    }
  }, [selectedGoal]);

  const loadGoals = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('health_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setGoals(data || []);
    } catch (error: any) {
      toast.error('Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  const loadProgress = async (goalId: string) => {
    try {
      const { data, error } = await supabase
        .from('health_goal_progress')
        .select('*')
        .eq('health_goal_id', goalId)
        .order('recorded_at', { ascending: false });

      if (error) throw error;
      setProgress(data || []);
    } catch (error: any) {
      toast.error('Failed to load progress');
    }
  };

  const handleAddGoal = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newGoal.title) {
        toast.error('Please enter a goal title');
        return;
      }

      const goalData: any = {
        user_id: user.id,
        title: newGoal.title,
        category: newGoal.category,
        start_date: format(new Date(), 'yyyy-MM-dd'),
        status: 'not_started',
      };

      if (newGoal.description) goalData.description = newGoal.description;
      if (newGoal.target_value) goalData.target_value = newGoal.target_value;
      if (newGoal.target_unit) goalData.target_unit = newGoal.target_unit;
      if (newGoal.current_value) goalData.current_value = newGoal.current_value;
      if (newGoal.target_date) goalData.target_date = newGoal.target_date;

      const { error } = await supabase
        .from('health_goals')
        .insert([goalData]);

      if (error) throw error;

      toast.success('Goal created successfully');
      setShowAddModal(false);
      setNewGoal({
        title: '',
        description: '',
        category: 'fitness',
        target_value: 0,
        target_unit: '',
        current_value: 0,
        target_date: '',
      });
      await loadGoals();
    } catch (error: any) {
      toast.error('Failed to create goal');
    }
  };

  const handleAddProgress = async () => {
    if (!selectedGoal) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const progressData: any = {
        user_id: user.id,
        health_goal_id: selectedGoal.id,
        recorded_at: newProgress.recorded_at,
        value: newProgress.value,
      };

      if (newProgress.notes) progressData.notes = newProgress.notes;

      const { error: progressError } = await supabase
        .from('health_goal_progress')
        .insert([progressData]);

      if (progressError) throw progressError;

      const { error: goalError } = await supabase
        .from('health_goals')
        .update({
          current_value: newProgress.value,
          status: 'in_progress',
        })
        .eq('id', selectedGoal.id);

      if (goalError) throw goalError;

      toast.success('Progress recorded successfully');
      setShowProgressModal(false);
      setNewProgress({
        value: 0,
        notes: '',
        recorded_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });
      await loadGoals();
      await loadProgress(selectedGoal.id);
    } catch (error: any) {
      toast.error('Failed to record progress');
    }
  };

  const handleUpdateStatus = async (goalId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('health_goals')
        .update({ status })
        .eq('id', goalId);

      if (error) throw error;

      toast.success('Goal status updated');
      await loadGoals();
    } catch (error: any) {
      toast.error('Failed to update goal');
    }
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this goal?')) return;

    try {
      const { error } = await supabase
        .from('health_goals')
        .delete()
        .eq('id', goalId);

      if (error) throw error;
      toast.success('Goal deleted');
      setSelectedGoal(null);
      await loadGoals();
    } catch (error: any) {
      toast.error('Failed to delete goal');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'in_progress':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'not_started':
        return 'bg-gray-100 text-gray-700 border-gray-300';
      case 'abandoned':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'fitness':
        return 'bg-blue-500';
      case 'nutrition':
        return 'bg-green-500';
      case 'weight':
        return 'bg-purple-500';
      case 'mental_health':
        return 'bg-teal-500';
      case 'sleep':
        return 'bg-gray-500';
      case 'medical':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const calculateProgress = (goal: HealthGoal) => {
    if (!goal.target_value || !goal.current_value) return 0;
    return Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-green-100 rounded-lg">
            <Target className="w-8 h-8 text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Health Goals</h2>
            <p className="text-gray-600">Set and track your health and wellness goals</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Create Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Health Goals Yet</h3>
          <p className="text-gray-600 mb-6">
            Set health goals to track your progress and stay motivated
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const progressPercent = calculateProgress(goal);
            const daysRemaining = goal.target_date ? differenceInDays(parseISO(goal.target_date), new Date()) : null;

            return (
              <div
                key={goal.id}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => setSelectedGoal(goal)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className={`p-2 ${getCategoryColor(goal.category)} rounded-lg`}>
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">{goal.title}</h3>
                      {goal.description && (
                        <p className="text-sm text-gray-600 mb-2">{goal.description}</p>
                      )}
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(goal.status)}`}>
                        {goal.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                </div>

                {goal.target_value && (
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>
                        {goal.current_value || 0} / {goal.target_value} {goal.target_unit}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{progressPercent}% complete</div>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {goal.target_date ? (
                      daysRemaining !== null && daysRemaining >= 0 ? (
                        <span>{daysRemaining} days remaining</span>
                      ) : (
                        <span className="text-red-600">Overdue</span>
                      )
                    ) : (
                      <span>No deadline</span>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedGoal(goal);
                      setShowProgressModal(true);
                    }}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Update Progress
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedGoal && !showProgressModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">{selectedGoal.title}</h2>
              <button
                onClick={() => setSelectedGoal(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="font-semibold mb-2">Goal Details</h3>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                  <p><span className="font-medium">Category:</span> {selectedGoal.category.replace(/_/g, ' ')}</p>
                  <p><span className="font-medium">Status:</span> {selectedGoal.status.replace(/_/g, ' ')}</p>
                  {selectedGoal.description && (
                    <p><span className="font-medium">Description:</span> {selectedGoal.description}</p>
                  )}
                  {selectedGoal.target_date && (
                    <p><span className="font-medium">Target Date:</span> {format(parseISO(selectedGoal.target_date), 'MMMM d, yyyy')}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-semibold">Progress History</h3>
                  <button
                    onClick={() => setShowProgressModal(true)}
                    className="flex items-center gap-2 px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Add Progress
                  </button>
                </div>
                {progress.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No progress recorded yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {progress.map((p) => (
                      <div key={p.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-green-600" />
                            <span className="font-semibold text-lg">
                              {p.value} {selectedGoal.target_unit}
                            </span>
                          </div>
                          <span className="text-sm text-gray-600">
                            {format(parseISO(p.recorded_at), 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>
                        {p.notes && (
                          <p className="text-sm text-gray-600">{p.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {selectedGoal.status !== 'completed' && (
                  <button
                    onClick={() => handleUpdateStatus(selectedGoal.id, 'completed')}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Mark Complete
                  </button>
                )}
                <button
                  onClick={() => handleDeleteGoal(selectedGoal.id)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  Delete Goal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Create New Goal</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Goal Title *
                </label>
                <input
                  type="text"
                  value={newGoal.title}
                  onChange={e => setNewGoal({ ...newGoal, title: e.target.value })}
                  placeholder="e.g., Lose 10 pounds, Run 5K"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={newGoal.category}
                  onChange={e => setNewGoal({ ...newGoal, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="fitness">Fitness</option>
                  <option value="nutrition">Nutrition</option>
                  <option value="weight">Weight Management</option>
                  <option value="mental_health">Mental Health</option>
                  <option value="sleep">Sleep</option>
                  <option value="medical">Medical</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={newGoal.description}
                  onChange={e => setNewGoal({ ...newGoal, description: e.target.value })}
                  rows={3}
                  placeholder="Describe your goal and why it's important..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Current Value
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newGoal.current_value}
                    onChange={e => setNewGoal({ ...newGoal, current_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Target Value
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newGoal.target_value}
                    onChange={e => setNewGoal({ ...newGoal, target_value: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={newGoal.target_unit}
                    onChange={e => setNewGoal({ ...newGoal, target_unit: e.target.value })}
                    placeholder="lbs, km, min"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Target Date (optional)
                </label>
                <input
                  type="date"
                  value={newGoal.target_date}
                  onChange={e => setNewGoal({ ...newGoal, target_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddGoal}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Goal
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showProgressModal && selectedGoal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Record Progress</h2>
              <button
                onClick={() => setShowProgressModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Value ({selectedGoal.target_unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={newProgress.value}
                  onChange={e => setNewProgress({ ...newProgress, value: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={newProgress.recorded_at}
                  onChange={e => setNewProgress({ ...newProgress, recorded_at: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={newProgress.notes}
                  onChange={e => setNewProgress({ ...newProgress, notes: e.target.value })}
                  rows={3}
                  placeholder="Any observations or notes..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddProgress}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Record Progress
              </button>
              <button
                onClick={() => setShowProgressModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
