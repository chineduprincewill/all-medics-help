import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { Settings, Save, RefreshCw, Shield, Database, Mail, Globe, Bell, Lock, Key, Server, Upload, Download, Trash2, Plus, CreditCard as Edit, Eye, EyeOff, AlertTriangle, CheckCircle, Clock, Users, FileText } from 'lucide-react';

interface SystemSetting {
  id: string;
  category: string;
  key: string;
  value: any;
  type: 'string' | 'number' | 'boolean' | 'json' | 'password';
  description: string;
  is_sensitive: boolean;
  requires_restart: boolean;
  last_updated: string;
}

interface BackupInfo {
  id: string;
  name: string;
  type: 'full' | 'incremental' | 'schema';
  size: string;
  created_at: string;
  status: 'completed' | 'in_progress' | 'failed';
}

const AdminSettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [showSensitive, setShowSensitive] = useState<Record<string, boolean>>({});
  
  // Settings data
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [pendingChanges, setPendingChanges] = useState<Record<string, any>>({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const checkAdminAuth = () => {};

  const fetchSettings = async () => {
    try {
      setLoading(true);
      
      // Mock system settings
      const mockSettings: SystemSetting[] = [
        // General Settings
        {
          id: '1',
          category: 'general',
          key: 'platform_name',
          value: 'MedicsHelp',
          type: 'string',
          description: 'The name of the platform displayed to users',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        {
          id: '2',
          category: 'general',
          key: 'maintenance_mode',
          value: false,
          type: 'boolean',
          description: 'Enable maintenance mode to prevent user access',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        {
          id: '3',
          category: 'general',
          key: 'max_file_upload_size',
          value: 10485760,
          type: 'number',
          description: 'Maximum file upload size in bytes (10MB)',
          is_sensitive: false,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        
        // Security Settings
        {
          id: '4',
          category: 'security',
          key: 'session_timeout',
          value: 3600,
          type: 'number',
          description: 'User session timeout in seconds',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        {
          id: '5',
          category: 'security',
          key: 'password_min_length',
          value: 8,
          type: 'number',
          description: 'Minimum password length requirement',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        {
          id: '6',
          category: 'security',
          key: 'jwt_secret',
          value: 'super-secret-jwt-key-change-in-production',
          type: 'password',
          description: 'JWT signing secret key',
          is_sensitive: true,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        {
          id: '7',
          category: 'security',
          key: 'enable_2fa',
          value: false,
          type: 'boolean',
          description: 'Enable two-factor authentication for all users',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        
        // Email Settings
        {
          id: '8',
          category: 'email',
          key: 'smtp_host',
          value: 'smtp.gmail.com',
          type: 'string',
          description: 'SMTP server hostname',
          is_sensitive: false,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        {
          id: '9',
          category: 'email',
          key: 'smtp_port',
          value: 587,
          type: 'number',
          description: 'SMTP server port',
          is_sensitive: false,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        {
          id: '10',
          category: 'email',
          key: 'smtp_password',
          value: 'email-password-here',
          type: 'password',
          description: 'SMTP authentication password',
          is_sensitive: true,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        
        // Database Settings
        {
          id: '11',
          category: 'database',
          key: 'connection_pool_size',
          value: 20,
          type: 'number',
          description: 'Database connection pool size',
          is_sensitive: false,
          requires_restart: true,
          last_updated: new Date().toISOString()
        },
        {
          id: '12',
          category: 'database',
          key: 'backup_retention_days',
          value: 30,
          type: 'number',
          description: 'Number of days to retain database backups',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        
        // API Settings
        {
          id: '13',
          category: 'api',
          key: 'rate_limit_requests',
          value: 1000,
          type: 'number',
          description: 'API rate limit requests per hour per user',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        },
        {
          id: '14',
          category: 'api',
          key: 'enable_api_logging',
          value: true,
          type: 'boolean',
          description: 'Enable detailed API request logging',
          is_sensitive: false,
          requires_restart: false,
          last_updated: new Date().toISOString()
        }
      ];

      setSettings(mockSettings);

      // Mock backup data
      const mockBackups: BackupInfo[] = [
        {
          id: '1',
          name: 'daily_backup_2024_01_15',
          type: 'full',
          size: '2.3 GB',
          created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'completed'
        },
        {
          id: '2',
          name: 'daily_backup_2024_01_14',
          type: 'incremental',
          size: '450 MB',
          created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'completed'
        },
        {
          id: '3',
          name: 'weekly_backup_2024_01_08',
          type: 'full',
          size: '2.1 GB',
          created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'completed'
        }
      ];

      setBackups(mockBackups);
    } catch (error) {
      console.error('Error fetching settings:', error);
      toast.error('Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingChange = (settingId: string, value: any) => {
    setPendingChanges(prev => ({
      ...prev,
      [settingId]: value
    }));
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      
      // Update settings with pending changes
      setSettings(prev => prev.map(setting => ({
        ...setting,
        value: pendingChanges[setting.id] !== undefined ? pendingChanges[setting.id] : setting.value,
        last_updated: pendingChanges[setting.id] !== undefined ? new Date().toISOString() : setting.last_updated
      })));

      // Clear pending changes
      setPendingChanges({});
      
      toast.success('Settings saved successfully');
      
      // Check if restart is required
      const requiresRestart = settings.some(setting => 
        pendingChanges[setting.id] !== undefined && setting.requires_restart
      );
      
      if (requiresRestart) {
        toast.warning('Some changes require a system restart to take effect');
      }

      // Log admin action
      await logAdminAction('update_settings', 'system_settings', 'bulk');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const createBackup = async (type: 'full' | 'incremental' | 'schema') => {
    try {
      const newBackup: BackupInfo = {
        id: Date.now().toString(),
        name: `${type}_backup_${new Date().toISOString().split('T')[0]}`,
        type,
        size: 'Calculating...',
        created_at: new Date().toISOString(),
        status: 'in_progress'
      };

      setBackups(prev => [newBackup, ...prev]);
      toast.info(`${type} backup started`);

      // Simulate backup completion
      setTimeout(() => {
        setBackups(prev => prev.map(backup => 
          backup.id === newBackup.id 
            ? { ...backup, status: 'completed', size: `${Math.random() * 3 + 0.5} GB` }
            : backup
        ));
        toast.success(`${type} backup completed`);
      }, 3000);

      await logAdminAction('create_backup', 'database_backup', newBackup.id);
    } catch (error) {
      console.error('Error creating backup:', error);
      toast.error('Failed to create backup');
    }
  };

  const deleteBackup = async (backupId: string) => {
    if (!window.confirm('Are you sure you want to delete this backup?')) {
      return;
    }

    try {
      setBackups(prev => prev.filter(b => b.id !== backupId));
      toast.success('Backup deleted successfully');
      await logAdminAction('delete_backup', 'database_backup', backupId);
    } catch (error) {
      console.error('Error deleting backup:', error);
      toast.error('Failed to delete backup');
    }
  };

  const logAdminAction = async (action: string, resourceType: string, resourceId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const adminId = session?.user?.id;

      if (adminId) {
        await supabase.rpc('log_admin_action', {
          p_admin_id: adminId,
          p_action: action,
          p_resource_type: resourceType,
          p_resource_id: resourceId
        });
      }
    } catch (error) {
      console.error('Error logging admin action:', error);
    }
  };

  const toggleSensitiveVisibility = (settingId: string) => {
    setShowSensitive(prev => ({
      ...prev,
      [settingId]: !prev[settingId]
    }));
  };

  const renderSettingInput = (setting: SystemSetting) => {
    const currentValue = pendingChanges[setting.id] !== undefined ? pendingChanges[setting.id] : setting.value;
    const hasChanges = pendingChanges[setting.id] !== undefined;

    switch (setting.type) {
      case 'boolean':
        return (
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={currentValue}
              onChange={(e) => handleSettingChange(setting.id, e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
          </label>
        );
      
      case 'number':
        return (
          <input
            type="number"
            value={currentValue}
            onChange={(e) => handleSettingChange(setting.id, parseInt(e.target.value))}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 ${
              hasChanges ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
            }`}
          />
        );
      
      case 'password':
        return (
          <div className="relative">
            <input
              type={showSensitive[setting.id] ? 'text' : 'password'}
              value={currentValue}
              onChange={(e) => handleSettingChange(setting.id, e.target.value)}
              className={`w-full px-3 py-2 pr-10 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 ${
                hasChanges ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
              }`}
            />
            <button
              type="button"
              onClick={() => toggleSensitiveVisibility(setting.id)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              {showSensitive[setting.id] ? (
                <EyeOff className="h-4 w-4 text-gray-400" />
              ) : (
                <Eye className="h-4 w-4 text-gray-400" />
              )}
            </button>
          </div>
        );
      
      case 'json':
        return (
          <textarea
            value={typeof currentValue === 'object' ? JSON.stringify(currentValue, null, 2) : currentValue}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value);
                handleSettingChange(setting.id, parsed);
              } catch {
                handleSettingChange(setting.id, e.target.value);
              }
            }}
            rows={4}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm ${
              hasChanges ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
            }`}
          />
        );
      
      default:
        return (
          <input
            type="text"
            value={currentValue}
            onChange={(e) => handleSettingChange(setting.id, e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 ${
              hasChanges ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
            }`}
          />
        );
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'general':
        return <Settings className="h-5 w-5" />;
      case 'security':
        return <Shield className="h-5 w-5" />;
      case 'email':
        return <Mail className="h-5 w-5" />;
      case 'database':
        return <Database className="h-5 w-5" />;
      case 'api':
        return <Server className="h-5 w-5" />;
      default:
        return <Settings className="h-5 w-5" />;
    }
  };

  const getBackupStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in_progress':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-100 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading system settings...</p>
        </div>
      </div>
    );
  }

  const categories = [...new Set(settings.map(s => s.category))];
  const filteredSettings = settings.filter(s => activeTab === 'all' || s.category === activeTab);
  const hasUnsavedChanges = Object.keys(pendingChanges).length > 0;

  return (
    <div className="bg-gray-100 min-h-screen">
      <main className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">System Settings</h2>
            <p className="text-gray-600">Configure platform settings and preferences</p>
          </div>
          <div className="flex items-center space-x-4">
            {hasUnsavedChanges && (
              <span className="text-sm text-yellow-600 flex items-center">
                <AlertTriangle className="h-4 w-4 mr-1" />
                Unsaved changes
              </span>
            )}
            <button
              onClick={saveSettings}
              disabled={saving || !hasUnsavedChanges}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="flex space-x-8 px-6">
            {[
              { id: 'general', name: 'General', icon: Settings },
              { id: 'security', name: 'Security', icon: Shield },
              { id: 'email', name: 'Email', icon: Mail },
              { id: 'database', name: 'Database', icon: Database },
              { id: 'api', name: 'API', icon: Server },
              { id: 'backups', name: 'Backups', icon: Download }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center py-4 px-1 text-sm font-medium ${
                  activeTab === tab.id
                    ? 'border-b-2 border-red-500 text-red-600'
                    : 'border-b-2 border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            ))}
          </div>
        </div>

        {/* Settings Content */}
        {activeTab !== 'backups' ? (
          <div className="space-y-6">
            {categories
              .filter(category => activeTab === 'all' || category === activeTab)
              .map(category => (
                <div key={category} className="bg-white rounded-lg shadow">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center">
                      {getCategoryIcon(category)}
                      <h3 className="ml-2 text-lg font-medium text-gray-900 capitalize">
                        {category} Settings
                      </h3>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <div className="space-y-6">
                      {settings
                        .filter(setting => setting.category === category)
                        .map(setting => (
                          <div key={setting.id} className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-1">
                              <div className="flex items-center">
                                <label className="text-sm font-medium text-gray-900">
                                  {setting.key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </label>
                                {setting.is_sensitive && (
                                  <Lock className="h-4 w-4 text-yellow-500 ml-2" />
                                )}
                                {setting.requires_restart && (
                                  <RefreshCw className="h-4 w-4 text-orange-500 ml-2" />
                                )}
                              </div>
                              <p className="text-sm text-gray-500 mt-1">{setting.description}</p>
                              {setting.requires_restart && (
                                <p className="text-xs text-orange-600 mt-1">Requires restart</p>
                              )}
                            </div>
                            
                            <div className="lg:col-span-1">
                              {renderSettingInput(setting)}
                            </div>
                            
                            <div className="lg:col-span-1">
                              <div className="text-sm text-gray-500">
                                <p>Type: {setting.type}</p>
                                <p>Last updated: {new Date(setting.last_updated).toLocaleString()}</p>
                                {pendingChanges[setting.id] !== undefined && (
                                  <p className="text-yellow-600 font-medium">Modified</p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          /* Backups Tab */
          <div className="space-y-6">
            {/* Backup Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Create Backup</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => createBackup('full')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <Database className="h-8 w-8 text-blue-600 mb-2" />
                  <span className="font-medium">Full Backup</span>
                  <span className="text-sm text-gray-500">Complete database backup</span>
                </button>
                
                <button
                  onClick={() => createBackup('incremental')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <RefreshCw className="h-8 w-8 text-green-600 mb-2" />
                  <span className="font-medium">Incremental Backup</span>
                  <span className="text-sm text-gray-500">Changes since last backup</span>
                </button>
                
                <button
                  onClick={() => createBackup('schema')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <FileText className="h-8 w-8 text-purple-600 mb-2" />
                  <span className="font-medium">Schema Backup</span>
                  <span className="text-sm text-gray-500">Database structure only</span>
                </button>
              </div>
            </div>

            {/* Backup History */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Backup History</h3>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Size
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {backups.map((backup) => (
                      <tr key={backup.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{backup.name}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            backup.type === 'full' ? 'bg-blue-100 text-blue-800' :
                            backup.type === 'incremental' ? 'bg-green-100 text-green-800' :
                            'bg-purple-100 text-purple-800'
                          }`}>
                            {backup.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {backup.size}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {getBackupStatusIcon(backup.status)}
                            <span className="ml-2 text-sm text-gray-900 capitalize">{backup.status}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(backup.created_at).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              className="text-blue-600 hover:text-blue-900"
                              title="Download"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteBackup(backup.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminSettings;