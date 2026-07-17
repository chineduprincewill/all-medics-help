import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { MessageSquare, Plus, CreditCard as Edit, Trash2, Users, Calendar, AlertCircle, Send, Eye, Bell, Mail, Globe, Filter, Search, CheckCircle, Clock, X } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'error' | 'success';
  target_audience: 'all' | 'customers' | 'healthcare' | 'regulators';
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
}

interface NotificationTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
  type: 'email' | 'push' | 'sms';
  variables: string[];
}

const AdminCommunications = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('announcements');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterAudience, setFilterAudience] = useState('all');
  
  // Modal states
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplate | null>(null);

  // Form states
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    content: '',
    type: 'info' as const,
    target_audience: 'all' as const,
    expires_at: ''
  });

  const [templateForm, setTemplateForm] = useState({
    name: '',
    subject: '',
    content: '',
    type: 'email' as const,
    variables: [] as string[]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const checkAdminAuth = () => {};

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Mock announcements data since table doesn't exist
      const mockAnnouncements: Announcement[] = [
        {
          id: '1',
          title: 'Platform Maintenance Scheduled',
          content: 'We will be performing scheduled maintenance on Sunday, January 15th from 2:00 AM to 4:00 AM UTC. During this time, the platform may be temporarily unavailable.',
          type: 'warning',
          target_audience: 'all',
          is_active: true,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          created_by: 'admin'
        },
        {
          id: '2',
          title: 'New Healthcare Provider Verification Process',
          content: 'We have updated our healthcare provider verification process to ensure better security and compliance. All new providers will need to submit additional documentation.',
          type: 'info',
          target_audience: 'healthcare',
          is_active: true,
          expires_at: null,
          created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          created_by: 'admin'
        },
        {
          id: '3',
          title: 'Security Update Completed',
          content: 'We have successfully completed our security updates. All user data remains secure and no action is required from users.',
          type: 'success',
          target_audience: 'all',
          is_active: false,
          expires_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          created_by: 'admin'
        }
      ];

      // Mock notification templates
      const mockTemplates: NotificationTemplate[] = [
        {
          id: '1',
          name: 'Welcome Email',
          subject: 'Welcome to MedicsHelp, {{user_name}}!',
          content: 'Dear {{user_name}},\n\nWelcome to MedicsHelp! We are excited to have you join our healthcare community.\n\nYour account has been successfully created with the role: {{user_role}}.\n\nBest regards,\nThe MedicsHelp Team',
          type: 'email',
          variables: ['user_name', 'user_role']
        },
        {
          id: '2',
          name: 'Appointment Reminder',
          subject: 'Appointment Reminder - {{appointment_date}}',
          content: 'Hello {{patient_name}},\n\nThis is a reminder that you have an appointment scheduled for {{appointment_date}} at {{appointment_time}} with {{provider_name}}.\n\nPlease arrive 15 minutes early.\n\nThank you!',
          type: 'email',
          variables: ['patient_name', 'appointment_date', 'appointment_time', 'provider_name']
        },
        {
          id: '3',
          name: 'Password Reset',
          subject: 'Password Reset Request',
          content: 'Hello {{user_name}},\n\nWe received a request to reset your password. Click the link below to reset your password:\n\n{{reset_link}}\n\nIf you did not request this, please ignore this email.',
          type: 'email',
          variables: ['user_name', 'reset_link']
        },
        {
          id: '4',
          name: 'Verification Complete',
          subject: 'Account Verification Complete',
          content: 'Congratulations {{user_name}}! Your {{user_role}} account has been successfully verified. You now have full access to all platform features.',
          type: 'push',
          variables: ['user_name', 'user_role']
        }
      ];

      setAnnouncements(mockAnnouncements);
      setTemplates(mockTemplates);
    } catch (error) {
      console.error('Error fetching communications data:', error);
      toast.error('Failed to load communications data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const newAnnouncement: Announcement = {
        id: editingAnnouncement?.id || Date.now().toString(),
        title: announcementForm.title,
        content: announcementForm.content,
        type: announcementForm.type,
        target_audience: announcementForm.target_audience,
        is_active: true,
        expires_at: announcementForm.expires_at || null,
        created_at: editingAnnouncement?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: 'admin'
      };

      if (editingAnnouncement) {
        setAnnouncements(prev => prev.map(a => a.id === editingAnnouncement.id ? newAnnouncement : a));
        toast.success('Announcement updated successfully');
      } else {
        setAnnouncements(prev => [newAnnouncement, ...prev]);
        toast.success('Announcement created successfully');
      }

      // Reset form
      setAnnouncementForm({
        title: '',
        content: '',
        type: 'info',
        target_audience: 'all',
        expires_at: ''
      });
      setEditingAnnouncement(null);
      setIsAnnouncementModalOpen(false);

      // Log admin action
      await logAdminAction(
        editingAnnouncement ? 'update_announcement' : 'create_announcement',
        'announcement',
        newAnnouncement.id
      );
    } catch (error) {
      console.error('Error saving announcement:', error);
      toast.error('Failed to save announcement');
    }
  };

  const handleSubmitTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const newTemplate: NotificationTemplate = {
        id: editingTemplate?.id || Date.now().toString(),
        name: templateForm.name,
        subject: templateForm.subject,
        content: templateForm.content,
        type: templateForm.type,
        variables: templateForm.variables
      };

      if (editingTemplate) {
        setTemplates(prev => prev.map(t => t.id === editingTemplate.id ? newTemplate : t));
        toast.success('Template updated successfully');
      } else {
        setTemplates(prev => [newTemplate, ...prev]);
        toast.success('Template created successfully');
      }

      // Reset form
      setTemplateForm({
        name: '',
        subject: '',
        content: '',
        type: 'email',
        variables: []
      });
      setEditingTemplate(null);
      setIsTemplateModalOpen(false);

      // Log admin action
      await logAdminAction(
        editingTemplate ? 'update_template' : 'create_template',
        'notification_template',
        newTemplate.id
      );
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template');
    }
  };

  const handleEditAnnouncement = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setAnnouncementForm({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      target_audience: announcement.target_audience,
      expires_at: announcement.expires_at ? announcement.expires_at.split('T')[0] : ''
    });
    setIsAnnouncementModalOpen(true);
  };

  const handleEditTemplate = (template: NotificationTemplate) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      subject: template.subject,
      content: template.content,
      type: template.type,
      variables: template.variables
    });
    setIsTemplateModalOpen(true);
  };

  const handleDeleteAnnouncement = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this announcement?')) {
      return;
    }

    try {
      setAnnouncements(prev => prev.filter(a => a.id !== id));
      toast.success('Announcement deleted successfully');
      await logAdminAction('delete_announcement', 'announcement', id);
    } catch (error) {
      console.error('Error deleting announcement:', error);
      toast.error('Failed to delete announcement');
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this template?')) {
      return;
    }

    try {
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success('Template deleted successfully');
      await logAdminAction('delete_template', 'notification_template', id);
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  };

  const toggleAnnouncementStatus = async (id: string, isActive: boolean) => {
    try {
      setAnnouncements(prev => prev.map(a => 
        a.id === id ? { ...a, is_active: !isActive, updated_at: new Date().toISOString() } : a
      ));
      toast.success(`Announcement ${!isActive ? 'activated' : 'deactivated'} successfully`);
      await logAdminAction('toggle_announcement', 'announcement', id);
    } catch (error) {
      console.error('Error toggling announcement:', error);
      toast.error('Failed to update announcement status');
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <MessageSquare className="h-5 w-5 text-blue-500" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'error':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'success':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  const getAudienceIcon = (audience: string) => {
    switch (audience) {
      case 'customers':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'healthcare':
        return <Users className="h-4 w-4 text-green-500" />;
      case 'regulators':
        return <Users className="h-4 w-4 text-purple-500" />;
      default:
        return <Globe className="h-4 w-4 text-gray-500" />;
    }
  };

  const filteredAnnouncements = announcements.filter(announcement => {
    const matchesSearch = 
      announcement.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      announcement.content.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || announcement.type === filterType;
    const matchesAudience = filterAudience === 'all' || announcement.target_audience === filterAudience;
    
    return matchesSearch && matchesType && matchesAudience;
  });

  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="bg-gray-100 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading communications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen">
      <main className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Communications</h2>
            <p className="text-gray-600">Manage platform communications and announcements</p>
          </div>
          <button
            onClick={() => {
              if (activeTab === 'announcements') {
                setIsAnnouncementModalOpen(true);
              } else {
                setIsTemplateModalOpen(true);
              }
            }}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            {activeTab === 'announcements' ? 'New Announcement' : 'New Template'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="flex space-x-8 px-6">
            {[
              { id: 'announcements', name: 'Announcements', icon: MessageSquare },
              { id: 'templates', name: 'Templates', icon: Mail },
              { id: 'notifications', name: 'Notifications', icon: Bell }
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

        {/* Filters */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <input
                    type="text"
                    placeholder={`Search ${activeTab}...`}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
              </div>

              {activeTab === 'announcements' && (
                <>
                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <option value="all">All Types</option>
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="error">Error</option>
                    <option value="success">Success</option>
                  </select>

                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={filterAudience}
                    onChange={(e) => setFilterAudience(e.target.value)}
                  >
                    <option value="all">All Audiences</option>
                    <option value="customers">Customers</option>
                    <option value="healthcare">Healthcare Providers</option>
                    <option value="regulators">Regulators</option>
                  </select>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Content based on active tab */}
        {activeTab === 'announcements' && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Platform Announcements</h3>
            </div>
            
            {filteredAnnouncements.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No announcements found.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredAnnouncements.map((announcement) => (
                  <div key={announcement.id} className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          {getTypeIcon(announcement.type)}
                          <h4 className="ml-2 text-lg font-medium text-gray-900">
                            {announcement.title}
                          </h4>
                          <span className={`ml-3 px-2 py-1 text-xs font-medium rounded-full border ${getTypeColor(announcement.type)}`}>
                            {announcement.type}
                          </span>
                          <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${
                            announcement.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {announcement.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        
                        <p className="text-gray-600 mb-3">{announcement.content}</p>
                        
                        <div className="flex items-center text-sm text-gray-500 space-x-4">
                          <div className="flex items-center">
                            {getAudienceIcon(announcement.target_audience)}
                            <span className="ml-1">Target: {announcement.target_audience}</span>
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-1" />
                            Created: {new Date(announcement.created_at).toLocaleDateString()}
                          </div>
                          {announcement.expires_at && (
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-1" />
                              Expires: {new Date(announcement.expires_at).toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => toggleAnnouncementStatus(announcement.id, announcement.is_active)}
                          className={`p-2 rounded ${
                            announcement.is_active 
                              ? 'text-yellow-600 hover:text-yellow-700' 
                              : 'text-green-600 hover:text-green-700'
                          }`}
                          title={announcement.is_active ? 'Deactivate' : 'Activate'}
                        >
                          {announcement.is_active ? <Eye className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => handleEditAnnouncement(announcement)}
                          className="p-2 text-gray-400 hover:text-gray-600"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAnnouncement(announcement.id)}
                          className="p-2 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Notification Templates</h3>
            </div>
            
            {filteredTemplates.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <Mail className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No templates found.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredTemplates.map((template) => (
                  <div key={template.id} className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <Mail className="h-5 w-5 text-blue-500" />
                          <h4 className="ml-2 text-lg font-medium text-gray-900">
                            {template.name}
                          </h4>
                          <span className={`ml-3 px-2 py-1 text-xs font-medium rounded-full ${
                            template.type === 'email' ? 'bg-blue-100 text-blue-800' :
                            template.type === 'push' ? 'bg-green-100 text-green-800' :
                            'bg-purple-100 text-purple-800'
                          }`}>
                            {template.type.toUpperCase()}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">
                          <strong>Subject:</strong> {template.subject}
                        </p>
                        <p className="text-gray-600 mb-3 line-clamp-2">{template.content}</p>
                        
                        {template.variables.length > 0 && (
                          <div className="flex items-center text-sm text-gray-500">
                            <span className="mr-2">Variables:</span>
                            <div className="flex flex-wrap gap-1">
                              {template.variables.map((variable, index) => (
                                <span
                                  key={index}
                                  className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                                >
                                  {`{{${variable}}}`}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <button
                          onClick={() => handleEditTemplate(template)}
                          className="p-2 text-gray-400 hover:text-gray-600"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTemplate(template.id)}
                          className="p-2 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Notification Center</h3>
            <div className="text-center py-12 text-gray-500">
              <Bell className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Notification management features coming soon...</p>
            </div>
          </div>
        )}

        {/* Announcement Modal */}
        {isAnnouncementModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingAnnouncement ? 'Edit Announcement' : 'Create New Announcement'}
                </h3>
                <button
                  onClick={() => {
                    setIsAnnouncementModalOpen(false);
                    setEditingAnnouncement(null);
                    setAnnouncementForm({
                      title: '',
                      content: '',
                      type: 'info',
                      target_audience: 'all',
                      expires_at: ''
                    });
                  }}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <form onSubmit={handleSubmitAnnouncement}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={announcementForm.title}
                      onChange={(e) => setAnnouncementForm({...announcementForm, title: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Content
                    </label>
                    <textarea
                      value={announcementForm.content}
                      onChange={(e) => setAnnouncementForm({...announcementForm, content: e.target.value})}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Type
                      </label>
                      <select
                        value={announcementForm.type}
                        onChange={(e) => setAnnouncementForm({...announcementForm, type: e.target.value as any})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="info">Info</option>
                        <option value="warning">Warning</option>
                        <option value="error">Error</option>
                        <option value="success">Success</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Target Audience
                      </label>
                      <select
                        value={announcementForm.target_audience}
                        onChange={(e) => setAnnouncementForm({...announcementForm, target_audience: e.target.value as any})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="all">All Users</option>
                        <option value="customers">Customers Only</option>
                        <option value="healthcare">Healthcare Providers Only</option>
                        <option value="regulators">Regulators Only</option>
                      </select>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Expires At (Optional)
                    </label>
                    <input
                      type="date"
                      value={announcementForm.expires_at}
                      onChange={(e) => setAnnouncementForm({...announcementForm, expires_at: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAnnouncementModalOpen(false);
                      setEditingAnnouncement(null);
                      setAnnouncementForm({
                        title: '',
                        content: '',
                        type: 'info',
                        target_audience: 'all',
                        expires_at: ''
                      });
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    {editingAnnouncement ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Template Modal */}
        {isTemplateModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingTemplate ? 'Edit Template' : 'Create New Template'}
                </h3>
                <button
                  onClick={() => {
                    setIsTemplateModalOpen(false);
                    setEditingTemplate(null);
                    setTemplateForm({
                      name: '',
                      subject: '',
                      content: '',
                      type: 'email',
                      variables: []
                    });
                  }}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              
              <form onSubmit={handleSubmitTemplate}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Template Name
                    </label>
                    <input
                      type="text"
                      value={templateForm.name}
                      onChange={(e) => setTemplateForm({...templateForm, name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      value={templateForm.subject}
                      onChange={(e) => setTemplateForm({...templateForm, subject: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="Use {{variable_name}} for dynamic content"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Content
                    </label>
                    <textarea
                      value={templateForm.content}
                      onChange={(e) => setTemplateForm({...templateForm, content: e.target.value})}
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="Use {{variable_name}} for dynamic content"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={templateForm.type}
                      onChange={(e) => setTemplateForm({...templateForm, type: e.target.value as any})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="email">Email</option>
                      <option value="push">Push Notification</option>
                      <option value="sms">SMS</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Variables (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={templateForm.variables.join(', ')}
                      onChange={(e) => setTemplateForm({
                        ...templateForm, 
                        variables: e.target.value.split(',').map(v => v.trim()).filter(v => v)
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="user_name, appointment_date, etc."
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTemplateModalOpen(false);
                      setEditingTemplate(null);
                      setTemplateForm({
                        name: '',
                        subject: '',
                        content: '',
                        type: 'email',
                        variables: []
                      });
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    {editingTemplate ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminCommunications;