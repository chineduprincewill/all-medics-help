import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { AppointmentCalendar } from '../components/AppointmentCalendar';
import { HMOVerificationPanel } from '../components/HMOVerificationPanel';
import { AppointmentResponseModal } from '../components/AppointmentResponseModal';
import { format, differenceInMinutes } from 'date-fns';
import {
  Users, Calendar, FileText, Activity, Plus, Package, Clock, AlertCircle,
  ClipboardCheck, CheckCircle, XCircle, CreditCard as Edit3, Play, Square, Video,
  LogIn, BarChart2, TrendingUp, UserX, Timer, Zap, ListOrdered, ChevronDown, ChevronUp, X,
} from 'lucide-react';
import { AppointmentModal } from '../components/AppointmentModal';
import { toast } from 'sonner';

interface ModificationOption {
  date: string;
  time: string;
  type: string;
  notes: string;
}

interface Appointment {
  id: string;
  patient_id: string;
  date: string;
  time: string;
  type: string;
  status: string;
  notes: string | null;
  patient_name: string;
  provider_response: string;
  provider_reason: string | null;
  modification_options: ModificationOption[] | null;
  customer_response: string | null;
  venue: string | null;
  urgency: string | null;
  started_at: string | null;
  ended_at: string | null;
  duration_minutes: number | null;
  patient_checked_in_at: string | null;
  provider_checked_in_at: string | null;
  wait_time_minutes: number | null;
  is_no_show: boolean | null;
  payment_links: any | null;
  confirmation_notes: string | null;
}

interface Stats {
  totalPatients: number;
  pendingAppointments: number;
  completedAppointments: number;
  activeRecords: number;
}

interface AnalyticsData {
  noShowRate: number;
  avgWaitTime: number;
  peakHour: string;
  totalThisMonth: number;
}

interface WaitlistEntry {
  id: string;
  requested_date: string;
  requested_time: string;
  appointment_type: string;
  venue: string | null;
  urgency: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  offered_date: string | null;
  offered_time: string | null;
  offer_notes: string | null;
  patient: { id: string; full_name: string } | null;
}

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const formatUserId = (uuid: string): string => {
  const hex = uuid.replace(/-/g, '');
  let n = BigInt('0x' + hex.slice(0, 10));
  let result = '';
  for (let i = 0; i < 8; i++) {
    result = CHARS[Number(n % 32n)] + result;
    n >>= 5n;
  }
  return 'USR-' + result;
};

const HealthcarePortal = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0,
    pendingAppointments: 0,
    completedAppointments: 0,
    activeRecords: 0,
  });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [responseAppt, setResponseAppt] = useState<Appointment | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [waitlistOpen, setWaitlistOpen] = useState(true);
  const [offerModalEntry, setOfferModalEntry] = useState<WaitlistEntry | null>(null);
  const [offerMode, setOfferMode] = useState<'as_is' | 'modified'>('as_is');
  const [offerDate, setOfferDate] = useState('');
  const [offerTime, setOfferTime] = useState('');
  const [offerNotes, setOfferNotes] = useState('');
  const [offerSaving, setOfferSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('provider-waitlist-changes')
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'appointment_waitlist',
        filter: `provider_id=eq.${user.id}`,
      }, payload => {
        setWaitlist(prev => prev.filter(w => w.id !== payload.old.id));
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'appointment_waitlist',
        filter: `provider_id=eq.${user.id}`,
      }, payload => {
        setWaitlist(prev => prev.map(w => w.id === payload.new.id ? { ...w, status: payload.new.status } : w));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select(`
          id, patient_id, date, time, type, status, notes,
          provider_response, provider_reason, modification_options, customer_response,
          venue, urgency, started_at, ended_at, duration_minutes,
          patient_checked_in_at, provider_checked_in_at, wait_time_minutes,
          is_no_show, payment_links, confirmation_notes,
          profiles!appointments_patient_id_fkey (full_name)
        `)
        .eq('provider_id', user?.id)
        .order('date', { ascending: true })
        .order('time', { ascending: true });

      if (appointmentsError) throw appointmentsError;

      const formattedAppointments = appointmentsData.map(appointment => ({
        ...appointment,
        patient_name: appointment.profiles.full_name,
      }));

      setAppointments(formattedAppointments);

      const uniquePatients = new Set(appointmentsData.map(a => a.patient_id));
      const pending = formattedAppointments.filter(a => a.provider_response === 'pending').length;
      const completed = appointmentsData.filter(a => a.status === 'completed').length;

      const { count: activeRecords } = await supabase
        .from('medical_records')
        .select('*', { count: 'exact' })
        .eq('provider_id', user?.id);

      setStats({
        totalPatients: uniquePatients.size,
        pendingAppointments: pending,
        completedAppointments: completed,
        activeRecords: activeRecords || 0,
      });

      computeAnalytics(formattedAppointments);

      // Fetch waitlist entries for this provider
      const { data: waitlistData } = await supabase
        .from('appointment_waitlist')
        .select('id, requested_date, requested_time, appointment_type, venue, urgency, notes, status, created_at, offered_date, offered_time, offer_notes, patient:patient_id(id, full_name)')
        .eq('provider_id', user?.id)
        .order('created_at', { ascending: false });

      setWaitlist((waitlistData || []).map((w: any) => ({ ...w, patient: w.patient ?? null })));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const computeAnalytics = (appts: Appointment[]) => {
    const completed = appts.filter(a => a.status === 'completed');
    const noShows = appts.filter(a => a.is_no_show).length;
    const noShowRate = completed.length + noShows > 0
      ? Math.round((noShows / (completed.length + noShows)) * 100)
      : 0;

    const waitTimes = appts.filter(a => a.wait_time_minutes != null).map(a => a.wait_time_minutes!);
    const avgWaitTime = waitTimes.length > 0
      ? Math.round(waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length)
      : 0;

    const hourCounts: Record<number, number> = {};
    appts.forEach(a => {
      const h = parseInt(a.time.split(':')[0], 10);
      hourCounts[h] = (hourCounts[h] || 0) + 1;
    });
    const peakHourNum = Object.entries(hourCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const peakHour = peakHourNum
      ? format(new Date(2000, 0, 1, parseInt(peakHourNum)), 'h a')
      : 'N/A';

    const thisMonth = new Date();
    const totalThisMonth = appts.filter(a => {
      const d = new Date(a.date);
      return d.getFullYear() === thisMonth.getFullYear() && d.getMonth() === thisMonth.getMonth();
    }).length;

    setAnalytics({ noShowRate, avgWaitTime, peakHour, totalThisMonth });
  };

  const handleStatusChange = async (appointmentId: string, newStatus: 'completed' | 'cancelled') => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ status: newStatus })
        .eq('id', appointmentId);

      if (error) throw error;
      await fetchDashboardData();
    } catch (error) {
      console.error('Error updating appointment status:', error);
    }
  };

  const handleStartAppointment = async (appt: Appointment) => {
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('appointments')
        .update({ started_at: now, status: 'in_progress' })
        .eq('id', appt.id);
      if (error) throw error;
      toast.success('Appointment started');
      await fetchDashboardData();
    } catch (error) {
      toast.error('Failed to start appointment');
    }
  };

  const handleEndAppointment = async (appt: Appointment) => {
    try {
      const now = new Date();
      const startedAt = appt.started_at ? new Date(appt.started_at) : null;
      const duration = startedAt ? differenceInMinutes(now, startedAt) : null;

      const { error } = await supabase
        .from('appointments')
        .update({
          ended_at: now.toISOString(),
          duration_minutes: duration,
          status: 'completed',
        })
        .eq('id', appt.id);
      if (error) throw error;
      toast.success(`Appointment ended. Duration: ${duration ?? 0} min`);
      await fetchDashboardData();
    } catch (error) {
      toast.error('Failed to end appointment');
    }
  };

  const handleProviderCheckIn = async (appt: Appointment) => {
    try {
      const now = new Date().toISOString();
      let waitTime: number | null = null;
      if (appt.patient_checked_in_at) {
        waitTime = differenceInMinutes(new Date(now), new Date(appt.patient_checked_in_at));
      }
      const { error } = await supabase
        .from('appointments')
        .update({
          provider_checked_in_at: now,
          ...(waitTime !== null ? { wait_time_minutes: waitTime } : {}),
        })
        .eq('id', appt.id);
      if (error) throw error;
      toast.success(waitTime !== null ? `Checked in. Patient waited ${waitTime} min.` : 'Checked in');
      await fetchDashboardData();
    } catch (error) {
      toast.error('Failed to check in');
    }
  };

  const handleMarkNoShow = async (appt: Appointment) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ is_no_show: true, status: 'completed' })
        .eq('id', appt.id);
      if (error) throw error;
      toast.success('Marked as no-show');
      await fetchDashboardData();
    } catch (error) {
      toast.error('Failed to mark no-show');
    }
  };

  const getSelectedDateAppointments = () => {
    return appointments.filter(appointment =>
      appointment.date === format(selectedDate, 'yyyy-MM-dd')
    );
  };

  const venueLabel = (venue: string | null) => {
    if (!venue) return null;
    const map: Record<string, string> = {
      onsite_clinic: 'In-Clinic',
      onsite_housecall: 'House Call',
      remote_telemedicine: 'Telemedicine',
      in_clinic: 'In-Clinic',
      house_call: 'House Call',
      telemedicine: 'Telemedicine',
    };
    return map[venue] ?? venue;
  };

  const urgencyColor = (urgency: string | null) => {
    if (urgency === 'emergency') return 'bg-red-100 text-red-800';
    if (urgency === 'urgent') return 'bg-orange-100 text-orange-800';
    return 'bg-gray-100 text-gray-600';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Healthcare Provider Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.user_metadata?.full_name || user?.email}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Users className="h-10 w-10 text-blue-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Total Patients</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.totalPatients}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Clock className="h-10 w-10 text-yellow-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Pending Appointments</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.pendingAppointments}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <FileText className="h-10 w-10 text-purple-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Active Records</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.activeRecords}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Activity className="h-10 w-10 text-green-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Completed Appointments</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.completedAppointments}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Panel */}
      <div className="mb-8">
        <button
          onClick={() => setShowAnalytics(o => !o)}
          className="flex items-center gap-2 mb-3 text-sm font-medium text-gray-700 hover:text-green-700 transition-colors"
        >
          <BarChart2 className="h-4 w-4" />
          {showAnalytics ? 'Hide Analytics' : 'Show Analytics'}
        </button>
        {showAnalytics && analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow p-5 flex items-center gap-3">
              <UserX className="h-8 w-8 text-red-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">No-Show Rate</p>
                <p className="text-xl font-bold text-gray-900">{analytics.noShowRate}%</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5 flex items-center gap-3">
              <Timer className="h-8 w-8 text-blue-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Avg Wait Time</p>
                <p className="text-xl font-bold text-gray-900">{analytics.avgWaitTime} min</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5 flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-green-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Peak Booking Hour</p>
                <p className="text-xl font-bold text-gray-900">{analytics.peakHour}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-5 flex items-center gap-3">
              <Calendar className="h-8 w-8 text-orange-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">This Month</p>
                <p className="text-xl font-bold text-gray-900">{analytics.totalThisMonth}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar Section */}
        <div className="lg:col-span-2">
          <AppointmentCalendar
            appointments={appointments}
            selectedDate={selectedDate}
            onDateSelect={setSelectedDate}
          />

          <div className="mt-8 bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Appointments for {format(selectedDate, 'MMMM d, yyyy')}
              </h2>
            </div>
            <div className="p-6">
              {appointments.filter(a => a.provider_response === 'pending').length > 0 && (
                <div className="mb-4 flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>
                    You have <strong>{appointments.filter(a => a.provider_response === 'pending').length}</strong> pending appointment request(s) awaiting your response.
                  </span>
                </div>
              )}
              <div className="space-y-3">
                {getSelectedDateAppointments().length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">No appointments for this date.</p>
                )}
                {getSelectedDateAppointments().map((appointment) => {
                  const isPending = appointment.provider_response === 'pending';
                  const isAccepted = appointment.provider_response === 'accepted';
                  const isDeclined = appointment.provider_response === 'declined';
                  const isModified = appointment.provider_response === 'modified';
                  const customerAccepted = appointment.customer_response === 'accepted' || appointment.customer_response === 'accepted_option';
                  const customerCancelled = appointment.customer_response === 'cancelled';
                  const isInProgress = appointment.status === 'in_progress';
                  const isCompleted = appointment.status === 'completed';
                  const hasStarted = !!appointment.started_at;
                  const providerCheckedIn = !!appointment.provider_checked_in_at;

                  return (
                    <div key={appointment.id} className={`rounded-xl border p-4 transition-all ${
                      isPending ? 'border-yellow-300 bg-yellow-50' :
                      isInProgress ? 'border-blue-300 bg-blue-50' :
                      isAccepted ? 'border-green-200 bg-green-50' :
                      isDeclined ? 'border-red-200 bg-red-50' :
                      isModified ? 'border-blue-200 bg-blue-50' :
                      'border-gray-200 bg-white'
                    }`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-sm font-semibold text-gray-900">{appointment.patient_name}</span>
                            <span className="text-xs text-gray-400 font-mono select-all" title={appointment.patient_id}>{formatUserId(appointment.patient_id)}</span>
                            {isPending && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                <AlertCircle className="w-3 h-3" /> Needs response
                              </span>
                            )}
                            {isInProgress && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <Play className="w-3 h-3" /> In Progress
                              </span>
                            )}
                            {isAccepted && !customerCancelled && !isInProgress && !isCompleted && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle className="w-3 h-3" /> {customerAccepted ? 'Confirmed by patient' : 'Accepted'}
                              </span>
                            )}
                            {isCompleted && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                <CheckCircle className="w-3 h-3" /> Completed
                                {appointment.duration_minutes ? ` · ${appointment.duration_minutes} min` : ''}
                              </span>
                            )}
                            {isDeclined && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <XCircle className="w-3 h-3" /> Declined
                              </span>
                            )}
                            {isModified && !customerAccepted && !customerCancelled && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <Edit3 className="w-3 h-3" /> Awaiting patient
                              </span>
                            )}
                            {isModified && customerAccepted && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <CheckCircle className="w-3 h-3" /> Patient accepted option
                              </span>
                            )}
                            {customerCancelled && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                <XCircle className="w-3 h-3" /> Client cancelled
                              </span>
                            )}
                            {appointment.is_no_show && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                <UserX className="w-3 h-3" /> No-show
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600">
                            {appointment.type} · {appointment.time.slice(0, 5)}
                            {appointment.venue ? (
                              <>
                                {' · '}
                                {appointment.venue === 'remote_telemedicine' || appointment.venue === 'telemedicine' ? (
                                  <button
                                    onClick={() => navigate('/telemedicine')}
                                    className="text-blue-600 hover:text-blue-800 hover:underline font-medium inline-flex items-center gap-0.5"
                                  >
                                    <Video className="w-3 h-3" /> Telemedicine
                                  </button>
                                ) : venueLabel(appointment.venue)}
                              </>
                            ) : null}
                          </p>
                          {appointment.urgency && appointment.urgency !== 'routine' && (
                            <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium capitalize ${urgencyColor(appointment.urgency)}`}>
                              {appointment.urgency}
                            </span>
                          )}
                          {appointment.notes && (
                            <p className="text-xs text-gray-500 mt-0.5 italic">"{appointment.notes}"</p>
                          )}
                          {/* Customer check-in */}
                          {appointment.patient_checked_in_at && (
                            <p className="text-xs text-teal-700 mt-1 flex items-center gap-1">
                              <LogIn className="w-3 h-3" />
                              Client checked in at {format(new Date(appointment.patient_checked_in_at), 'h:mm a')}
                            </p>
                          )}
                          {/* Start / End / Duration */}
                          {appointment.started_at && (
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-600">
                              <span className="flex items-center gap-1">
                                <Play className="w-3 h-3 text-blue-500" />
                                Started {format(new Date(appointment.started_at), 'h:mm a')}
                              </span>
                              {appointment.ended_at && (
                                <span className="flex items-center gap-1">
                                  <Square className="w-3 h-3 text-red-500" />
                                  Ended {format(new Date(appointment.ended_at), 'h:mm a')}
                                </span>
                              )}
                              {appointment.duration_minutes != null && (
                                <span className="flex items-center gap-1">
                                  <Timer className="w-3 h-3 text-gray-400" />
                                  {appointment.duration_minutes} min
                                </span>
                              )}
                            </div>
                          )}
                          {appointment.wait_time_minutes != null && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              <Timer className="w-3 h-3 inline mr-1" />
                              Wait time: {appointment.wait_time_minutes} min
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                          {isPending && (
                            <button
                              onClick={() => setResponseAppt(appointment)}
                              className="px-3 py-1.5 bg-green-600 text-white text-xs font-semibold rounded-lg hover:bg-green-700 transition-colors"
                            >
                              Respond
                            </button>
                          )}
                          {(isAccepted || (isModified && customerAccepted)) && !customerCancelled && !isInProgress && !isCompleted && (
                            <>
                              {!providerCheckedIn && (
                                <button
                                  onClick={() => handleProviderCheckIn(appointment)}
                                  className="px-3 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition-colors flex items-center gap-1"
                                >
                                  <LogIn className="w-3 h-3" /> Check In
                                </button>
                              )}
                              {!hasStarted && (
                                <button
                                  onClick={() => handleStartAppointment(appointment)}
                                  className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3" /> Start
                                </button>
                              )}
                              <button
                                onClick={() => handleMarkNoShow(appointment)}
                                className="px-3 py-1.5 bg-gray-500 text-white text-xs font-semibold rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-1"
                              >
                                <UserX className="w-3 h-3" /> No-Show
                              </button>
                            </>
                          )}
                          {isInProgress && (
                            <button
                              onClick={() => handleEndAppointment(appointment)}
                              className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors flex items-center gap-1"
                            >
                              <Square className="w-3 h-3" /> End
                            </button>
                          )}
                          {(isAccepted || isModified) && !customerCancelled && appointment.status !== 'completed' && appointment.status !== 'in_progress' && !hasStarted && (
                            <button
                              onClick={() => handleStatusChange(appointment.id, 'completed')}
                              className="px-3 py-1.5 bg-gray-400 text-white text-xs font-semibold rounded-lg hover:bg-gray-500 transition-colors"
                            >
                              Mark Complete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <button
                onClick={() => setIsAppointmentModalOpen(true)}
                className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center">
                  <Calendar className="h-5 w-5 text-green-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Schedule for Client</span>
                </div>
                <Plus className="h-5 w-5 text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/patients')}
                className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-blue-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Patient Records</span>
                </div>
                <Plus className="h-5 w-5 text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/store-management')}
                className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-center">
                  <Package className="h-5 w-5 text-purple-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Store Management</span>
                </div>
                <Plus className="h-5 w-5 text-gray-400" />
              </button>

              <button
                onClick={() => navigate('/clinical-workflow')}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-br from-green-50 to-teal-50 rounded-lg hover:shadow-md transition-all border border-green-100"
              >
                <div className="flex items-center">
                  <ClipboardCheck className="h-5 w-5 text-green-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Clinical Workflows</span>
                </div>
                <Plus className="h-5 w-5 text-green-400" />
              </button>

              <button
                onClick={() => navigate('/support-forum')}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg hover:shadow-md transition-all border border-purple-100"
              >
                <div className="flex items-center">
                  <Users className="h-5 w-5 text-purple-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Support Groups and forums</span>
                </div>
                <Plus className="h-5 w-5 text-purple-400" />
              </button>

              <button
                onClick={() => navigate('/telemedicine')}
                className="w-full flex items-center justify-between p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
              >
                <div className="flex items-center">
                  <Video className="h-5 w-5 text-blue-600" />
                  <span className="ml-3 text-sm font-medium text-gray-900">Telemedicine</span>
                </div>
                <Plus className="h-5 w-5 text-blue-400" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Waitlist Section */}
      {waitlist.length > 0 && (
      <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100">
        <button
          type="button"
          onClick={() => setWaitlistOpen(o => !o)}
          className="w-full flex justify-between items-center p-6 border-b border-gray-100 hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <ListOrdered className="h-5 w-5 text-amber-500" />
            <h2 className="text-xl font-semibold text-gray-900">Appointment Waitlist</h2>
            <span className="text-xs font-medium bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
              {waitlist.filter(w => w.status === 'waiting' || w.status === 'offered').length} active
            </span>
          </div>
          {waitlistOpen ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
        </button>
        {waitlistOpen && (
          <div className="p-6 space-y-3">
            {waitlist.map(entry => {
              const isWaiting = entry.status === 'waiting';
              const statusColors: Record<string, string> = {
                waiting: 'bg-amber-100 text-amber-800',
                offered: 'bg-blue-100 text-blue-800',
                accepted: 'bg-green-100 text-green-800',
                declined: 'bg-red-100 text-red-800',
                expired: 'bg-gray-100 text-gray-500',
              };
              return (
                <div key={entry.id} className="rounded-xl border border-gray-200 p-4 bg-gray-50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-semibold text-gray-900">
                          {entry.patient?.full_name || 'Unknown Patient'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[entry.status] || 'bg-gray-100 text-gray-600'}`}>
                          {entry.status}
                        </span>
                        {entry.urgency && entry.urgency !== 'routine' && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 capitalize">{entry.urgency}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600">
                        {entry.appointment_type} · {format(new Date(entry.requested_date), 'MMM d, yyyy')} at {entry.requested_time.slice(0, 5)}
                        {entry.venue ? ` · ${venueLabel(entry.venue)}` : ''}
                      </p>
                      {entry.notes && (
                        <p className="text-xs text-gray-400 mt-0.5 italic">"{entry.notes}"</p>
                      )}
                    </div>
                    {(isWaiting || entry.status === 'offered') && (
                      <div className="flex gap-2 flex-shrink-0">
                        {isWaiting && (
                        <button
                          onClick={() => {
                            setOfferModalEntry(entry);
                            setOfferMode('as_is');
                            setOfferDate(entry.requested_date);
                            setOfferTime(entry.requested_time.slice(0, 5));
                            setOfferNotes('');
                          }}
                          className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                        >
                          Offer Slot
                        </button>
                        )}
                        {entry.status === 'offered' && (
                          <span className="text-xs text-blue-600 font-medium self-center">Awaiting client response</span>
                        )}
                        <button
                          onClick={async () => {
                            await supabase.from('appointment_waitlist').delete().eq('id', entry.id);
                            setWaitlist(prev => prev.filter(w => w.id !== entry.id));
                          }}
                          className="text-xs text-red-500 hover:text-red-700 font-medium"
                        >
                          {entry.status === 'offered' ? 'Withdraw' : 'Decline'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}

      {/* HMO Verification Section */}
      <div className="mt-8">
        <HMOVerificationPanel providerId={user?.id || ''} />
      </div>

      <AppointmentModal
        isOpen={isAppointmentModalOpen}
        onClose={() => setIsAppointmentModalOpen(false)}
        mode="provider"
        onAppointmentCreated={fetchDashboardData}
      />

      {responseAppt && (
        <AppointmentResponseModal
          isOpen={!!responseAppt}
          onClose={() => setResponseAppt(null)}
          appointment={{
            ...responseAppt,
            patient_name: responseAppt.patient_name,
          }}
          onUpdated={() => { setResponseAppt(null); fetchDashboardData(); }}
        />
      )}

      {/* Offer Slot Modal */}
      {offerModalEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">Offer Slot to Client</h3>
              <button onClick={() => setOfferModalEntry(null)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm text-gray-700">
                <p className="font-medium">{offerModalEntry.patient?.full_name || 'Unknown Patient'}</p>
                <p className="text-gray-500 mt-0.5">{offerModalEntry.appointment_type} · Requested {format(new Date(offerModalEntry.requested_date), 'MMM d, yyyy')} at {offerModalEntry.requested_time.slice(0, 5)}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => { setOfferMode('as_is'); setOfferDate(offerModalEntry.requested_date); setOfferTime(offerModalEntry.requested_time.slice(0, 5)); }}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${offerMode === 'as_is' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'}`}
                >
                  Offer as-is
                </button>
                <button
                  onClick={() => setOfferMode('modified')}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-colors ${offerMode === 'modified' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'}`}
                >
                  Modify & Offer
                </button>
              </div>

              {offerMode === 'modified' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">New Date</label>
                      <input
                        type="date"
                        value={offerDate}
                        onChange={e => setOfferDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">New Time</label>
                      <input
                        type="time"
                        value={offerTime}
                        onChange={e => setOfferTime(e.target.value)}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Notes to client (optional)</label>
                    <textarea
                      value={offerNotes}
                      onChange={e => setOfferNotes(e.target.value)}
                      rows={2}
                      placeholder="e.g. Earlier slot available due to cancellation…"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-3 px-6 pb-5">
              <button
                onClick={() => setOfferModalEntry(null)}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={offerSaving || (offerMode === 'modified' && (!offerDate || !offerTime))}
                onClick={async () => {
                  if (!offerModalEntry) return;
                  setOfferSaving(true);
                  const update: Record<string, unknown> = { status: 'offered' };
                  if (offerMode === 'modified') {
                    update.offered_date = offerDate;
                    update.offered_time = offerTime;
                    if (offerNotes.trim()) update.offer_notes = offerNotes.trim();
                  }
                  const { error } = await supabase
                    .from('appointment_waitlist')
                    .update(update)
                    .eq('id', offerModalEntry.id);
                  setOfferSaving(false);
                  if (!error) {
                    setWaitlist(prev => prev.map(w => w.id === offerModalEntry.id
                      ? { ...w, status: 'offered', offered_date: offerMode === 'modified' ? offerDate : null, offered_time: offerMode === 'modified' ? offerTime : null, offer_notes: offerMode === 'modified' && offerNotes.trim() ? offerNotes.trim() : null }
                      : w
                    ));
                    toast.success('Slot offered to patient');
                    setOfferModalEntry(null);
                  } else {
                    toast.error('Failed to offer slot');
                  }
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${offerMode === 'modified' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'}`}
              >
                {offerSaving ? 'Sending…' : 'Confirm Offer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthcarePortal;
