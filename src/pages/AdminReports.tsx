import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { 
  FileText, 
  Download, 
  Calendar, 
  Filter, 
  BarChart3, 
  PieChart, 
  TrendingUp,
  Users,
  Activity,
  Shield,
  Clock,
  Plus,
  Play,
  Pause,
  Settings
} from 'lucide-react';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  type: string;
  parameters: any;
  schedule?: string;
}

interface ScheduledReport {
  id: string;
  name: string;
  report_type: string;
  schedule_cron: string;
  output_format: string;
  recipients: string[];
  is_active: boolean;
  last_run: string;
  next_run: string;
}

const AdminReports = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>([]);
  const [selectedReport, setSelectedReport] = useState('');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [filters, setFilters] = useState({
    role: 'all',
    location: 'all',
    status: 'all'
  });
  const [outputFormat, setOutputFormat] = useState('pdf');

  const reportTemplates: ReportTemplate[] = [
    {
      id: 'user_analytics',
      name: 'User Analytics Report',
      description: 'Comprehensive user registration, activity, and engagement metrics',
      type: 'analytics',
      parameters: ['date_range', 'role_filter', 'location_filter']
    },
    {
      id: 'compliance_summary',
      name: 'Compliance Summary',
      description: 'HIPAA/GDPR compliance status, data access logs, and security metrics',
      type: 'compliance',
      parameters: ['date_range', 'compliance_framework']
    },
    {
      id: 'marketplace_performance',
      name: 'Marketplace Performance',
      description: 'Product sales, provider performance, and marketplace trends',
      type: 'business',
      parameters: ['date_range', 'location_filter', 'category_filter']
    },
    {
      id: 'security_audit',
      name: 'Security Audit Report',
      description: 'Security incidents, failed logins, and threat analysis',
      type: 'security',
      parameters: ['date_range', 'severity_filter']
    },
    {
      id: 'healthcare_activity',
      name: 'Healthcare Activity Report',
      description: 'Appointments, medical records, prescriptions, and provider activity',
      type: 'healthcare',
      parameters: ['date_range', 'provider_filter', 'location_filter']
    },
    {
      id: 'financial_summary',
      name: 'Financial Summary',
      description: 'Revenue, transactions, and financial performance metrics',
      type: 'financial',
      parameters: ['date_range', 'currency', 'location_filter']
    }
  ];

  useEffect(() => {
    fetchScheduledReports();
  }, []);

  const checkAdminAuth = () => {};

  const fetchScheduledReports = async () => {
    try {
      // Mock data since scheduled_reports table doesn't exist
      const mockScheduledReports: ScheduledReport[] = [
        {
          id: '1',
          name: 'Weekly User Analytics',
          report_type: 'user_analytics',
          schedule_cron: '0 9 * * 1',
          output_format: 'pdf',
          recipients: ['admin@medicshelp.com'],
          is_active: true,
          last_run: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          next_run: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '2',
          name: 'Monthly Compliance Report',
          report_type: 'compliance_summary',
          schedule_cron: '0 8 1 * *',
          output_format: 'pdf',
          recipients: ['compliance@medicshelp.com'],
          is_active: true,
          last_run: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          next_run: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '3',
          name: 'Daily Security Audit',
          report_type: 'security_audit',
          schedule_cron: '0 6 * * *',
          output_format: 'json',
          recipients: ['security@medicshelp.com'],
          is_active: false,
          last_run: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          next_run: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString()
        }
      ];
      
      setScheduledReports(mockScheduledReports);
    } catch (error) {
      console.error('Error fetching scheduled reports:', error);
      toast.error('Failed to load scheduled reports');
    }
  };

  const generateReport = async () => {
    if (!selectedReport) {
      toast.error('Please select a report type');
      return;
    }

    try {
      setLoading(true);
      
      const reportTemplate = reportTemplates.find(t => t.id === selectedReport);
      if (!reportTemplate) throw new Error('Report template not found');

      // Generate report based on type
      let reportData;
      switch (selectedReport) {
        case 'user_analytics':
          reportData = await generateUserAnalyticsReport();
          break;
        case 'compliance_summary':
          reportData = await generateComplianceReport();
          break;
        case 'marketplace_performance':
          reportData = await generateMarketplaceReport();
          break;
        case 'security_audit':
          reportData = await generateSecurityReport();
          break;
        case 'healthcare_activity':
          reportData = await generateHealthcareReport();
          break;
        case 'financial_summary':
          reportData = await generateFinancialReport();
          break;
        default:
          throw new Error('Unknown report type');
      }

      // Export report in selected format
      await exportReport(reportData, reportTemplate.name, outputFormat);
      
      // Log admin action
      await logAdminAction('generate_report', 'report', selectedReport);
      
      toast.success('Report generated successfully');
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const generateUserAnalyticsReport = async () => {
    const { data: users, error: usersError } = await supabase
      .from('profiles')
      .select(`
        id, role, created_at, last_login, account_status, verification_status,
        profile_completion_percentage, continent_id, country_id, state_id
      `)
      .gte('created_at', dateRange.start)
      .lte('created_at', dateRange.end);

    if (usersError) throw usersError;

    const { data: sessions, error: sessionsError } = await supabase
      .from('audit_logs')
      .select('user_id, timestamp')
      .eq('action', 'login')
      .gte('timestamp', dateRange.start)
      .lte('timestamp', dateRange.end);

    if (sessionsError) throw sessionsError;

    return {
      summary: {
        total_users: users?.length || 0,
        new_registrations: users?.length || 0,
        active_users: sessions?.length || 0,
        avg_profile_completion: users?.reduce((sum, u) => sum + (u.profile_completion_percentage || 0), 0) / (users?.length || 1)
      },
      by_role: users?.reduce((acc, user) => {
        acc[user.role] = (acc[user.role] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      by_status: users?.reduce((acc, user) => {
        acc[user.account_status] = (acc[user.account_status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      registration_trend: users?.reduce((acc, user) => {
        const date = new Date(user.created_at).toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      users: users
    };
  };

  const generateComplianceReport = async () => {
    const { data, error } = await supabase.rpc('generate_compliance_report', {
      start_date: dateRange.start,
      end_date: dateRange.end
    });

    if (error) throw error;
    return data;
  };

  const generateMarketplaceReport = async () => {
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .gte('created_at', dateRange.start)
      .lte('created_at', dateRange.end);

    if (productsError) throw productsError;

    return {
      summary: {
        total_products: products?.length || 0,
        active_products: products?.filter(p => p.is_published).length || 0,
        featured_products: products?.filter(p => p.is_featured).length || 0
      },
      by_category: products?.reduce((acc, product) => {
        acc[product.category] = (acc[product.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      products: products
    };
  };

  const generateSecurityReport = async () => {
    const { data: alerts, error: alertsError } = await supabase
      .from('security_alerts')
      .select('*')
      .gte('created_at', dateRange.start)
      .lte('created_at', dateRange.end);

    if (alertsError) throw alertsError;

    const { data: auditLogs, error: auditError } = await supabase
      .from('audit_logs')
      .select('*')
      .gte('timestamp', dateRange.start)
      .lte('timestamp', dateRange.end);

    if (auditError) throw auditError;

    return {
      summary: {
        total_alerts: alerts?.length || 0,
        open_alerts: alerts?.filter(a => a.status === 'open').length || 0,
        resolved_alerts: alerts?.filter(a => a.status === 'resolved').length || 0,
        total_audit_events: auditLogs?.length || 0
      },
      alerts_by_type: alerts?.reduce((acc, alert) => {
        acc[alert.alert_type] = (acc[alert.alert_type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      alerts: alerts,
      audit_logs: auditLogs
    };
  };

  const generateHealthcareReport = async () => {
    const { data: appointments, error: appointmentsError } = await supabase
      .from('appointments')
      .select('*')
      .gte('created_at', dateRange.start)
      .lte('created_at', dateRange.end);

    if (appointmentsError) throw appointmentsError;

    const { data: records, error: recordsError } = await supabase
      .from('medical_records')
      .select('*')
      .gte('created_at', dateRange.start)
      .lte('created_at', dateRange.end);

    if (recordsError) throw recordsError;

    return {
      summary: {
        total_appointments: appointments?.length || 0,
        completed_appointments: appointments?.filter(a => a.status === 'completed').length || 0,
        cancelled_appointments: appointments?.filter(a => a.status === 'cancelled').length || 0,
        total_medical_records: records?.length || 0
      },
      appointments_by_type: appointments?.reduce((acc, appointment) => {
        acc[appointment.type] = (acc[appointment.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      appointments: appointments,
      medical_records: records
    };
  };

  const generateFinancialReport = async () => {
    // This would integrate with payment systems
    return {
      summary: {
        total_revenue: 0,
        total_transactions: 0,
        avg_transaction_value: 0
      },
      revenue_by_category: {},
      transactions: []
    };
  };

  const exportReport = async (data: any, reportName: string, format: string) => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${reportName.toLowerCase().replace(/\s+/g, '_')}_${timestamp}`;

    switch (format) {
      case 'json':
        const jsonBlob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        downloadFile(jsonBlob, `${filename}.json`);
        break;
      
      case 'csv':
        const csvContent = convertToCSV(data);
        const csvBlob = new Blob([csvContent], { type: 'text/csv' });
        downloadFile(csvBlob, `${filename}.csv`);
        break;
      
      case 'pdf':
        // For PDF generation, you would typically use a library like jsPDF
        toast.info('PDF generation would be implemented with a PDF library');
        break;
      
      default:
        throw new Error('Unsupported format');
    }
  };

  const convertToCSV = (data: any) => {
    if (data.users) {
      const headers = ['ID', 'Role', 'Status', 'Created', 'Last Login', 'Profile Completion'];
      const rows = data.users.map((user: any) => [
        user.id,
        user.role,
        user.account_status,
        new Date(user.created_at).toLocaleDateString(),
        user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never',
        `${user.profile_completion_percentage || 0}%`
      ]);
      return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    }
    
    // Default CSV conversion
    return JSON.stringify(data);
  };

  const downloadFile = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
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

  const toggleScheduledReport = async (reportId: string, isActive: boolean) => {
    try {
      // Update local state since scheduled_reports table doesn't exist
      setScheduledReports(prev => 
        prev.map(report => 
          report.id === reportId 
            ? { ...report, is_active: !isActive }
            : report
        )
      );
      
      toast.success(`Report ${!isActive ? 'activated' : 'paused'} successfully`);
    } catch (error) {
      console.error('Error toggling scheduled report:', error);
      toast.error('Failed to update scheduled report');
    }
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <main className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Reports & Analytics</h2>
            <p className="text-gray-600">Generate and manage system reports</p>
          </div>
          <button
            onClick={generateReport}
            disabled={loading || !selectedReport}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                Generating...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Generate Report
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Report Generation */}
          <div className="lg:col-span-2">
            <div className="bg-white shadow rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Generate Report</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Report Type
                  </label>
                  <select
                    value={selectedReport}
                    onChange={(e) => setSelectedReport(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    <option value="">Select a report type</option>
                    {reportTemplates.map(template => (
                      <option key={template.id} value={template.id}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                  {selectedReport && (
                    <p className="mt-1 text-sm text-gray-500">
                      {reportTemplates.find(t => t.id === selectedReport)?.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Role Filter
                    </label>
                    <select
                      value={filters.role}
                      onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="all">All Roles</option>
                      <option value="customer">Customers</option>
                      <option value="healthcare">Healthcare Providers</option>
                      <option value="regulator">Regulators</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status Filter
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                      <option value="deactivated">Deactivated</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Output Format
                    </label>
                    <select
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="pdf">PDF</option>
                      <option value="csv">CSV</option>
                      <option value="json">JSON</option>
                      <option value="xlsx">Excel</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={generateReport}
                  disabled={loading || !selectedReport}
                  className="w-full flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white mr-2"></div>
                      Generating...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Generate Report
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Report Templates */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Available Reports</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reportTemplates.map(template => (
                  <div
                    key={template.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedReport === template.id
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedReport(template.id)}
                  >
                    <div className="flex items-center mb-2">
                      {template.type === 'analytics' && <BarChart3 className="h-5 w-5 text-blue-500 mr-2" />}
                      {template.type === 'compliance' && <Shield className="h-5 w-5 text-green-500 mr-2" />}
                      {template.type === 'business' && <TrendingUp className="h-5 w-5 text-purple-500 mr-2" />}
                      {template.type === 'security' && <Shield className="h-5 w-5 text-red-500 mr-2" />}
                      {template.type === 'healthcare' && <Activity className="h-5 w-5 text-green-500 mr-2" />}
                      {template.type === 'financial' && <PieChart className="h-5 w-5 text-yellow-500 mr-2" />}
                      <h3 className="font-medium text-gray-900">{template.name}</h3>
                    </div>
                    <p className="text-sm text-gray-500">{template.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Scheduled Reports */}
          <div>
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-gray-900">Scheduled Reports</h2>
                <button className="text-red-600 hover:text-red-700">
                  <Plus className="h-5 w-5" />
                </button>
              </div>
              
              <div className="space-y-4">
                {scheduledReports.map(report => (
                  <div key={report.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{report.name}</h3>
                      <button
                        onClick={() => toggleScheduledReport(report.id, report.is_active)}
                        className={`p-1 rounded ${
                          report.is_active ? 'text-green-600 hover:text-green-700' : 'text-gray-400 hover:text-gray-500'
                        }`}
                      >
                        {report.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                    </div>
                    
                    <div className="text-sm text-gray-500 space-y-1">
                      <p>Type: {report.report_type}</p>
                      <p>Format: {report.output_format.toUpperCase()}</p>
                      <p>Schedule: {report.schedule_cron}</p>
                      {report.last_run && (
                        <p>Last run: {new Date(report.last_run).toLocaleDateString()}</p>
                      )}
                      {report.next_run && (
                        <p>Next run: {new Date(report.next_run).toLocaleDateString()}</p>
                      )}
                    </div>
                    
                    <div className="mt-2 flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        report.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {report.is_active ? 'Active' : 'Paused'}
                      </span>
                    </div>
                  </div>
                ))}
                
                {scheduledReports.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Clock className="h-8 w-8 mx-auto mb-2" />
                    <p>No scheduled reports</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminReports;