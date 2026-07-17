import { supabase } from './supabase';
import { useNotificationStore } from '../store/notificationStore';

export interface HMONotificationData {
  customerName: string;
  enrolleeNumber: string;
  coverageExpirationDate: string;
  subscriptionId: string;
}

export const sendHMOVerificationNotification = async (
  providerId: string,
  data: HMONotificationData
) => {
  try {
    // In a real implementation, this would send push notifications, emails, etc.
    // For now, we'll add to the notification store
    const addNotification = useNotificationStore.getState().addNotification;
    
    addNotification({
      title: 'New HMO Verification Request',
      message: `${data.customerName} has submitted HMO enrollee number ${data.enrolleeNumber} for verification`,
      type: 'hmo_verification'
    });

    // You could also implement real-time notifications using Supabase realtime
    const { error } = await supabase
      .from('audit_logs')
      .insert([{
        action: 'create',
        entity_type: 'hmo_verification_request',
        entity_id: data.subscriptionId,
        user_id: providerId,
        user_role: 'healthcare',
        details: {
          customer_name: data.customerName,
          enrollee_number: data.enrolleeNumber,
          coverage_expiration_date: data.coverageExpirationDate,
          notification_sent: true
        }
      }]);

    if (error) {
      console.error('Error logging HMO notification:', error);
    }

    return { success: true };
  } catch (error) {
    console.error('Error sending HMO verification notification:', error);
    return { success: false, error };
  }
};

export const sendHMOStatusUpdateNotification = async (
  customerId: string,
  status: 'verified' | 'disclaimed',
  enrolleeNumber: string
) => {
  try {
    const addNotification = useNotificationStore.getState().addNotification;
    
    addNotification({
      title: `HMO Subscription ${status === 'verified' ? 'Confirmed' : 'Disclaimed'}`,
      message: `Your HMO enrollee number ${enrolleeNumber} has been ${status === 'verified' ? 'confirmed' : 'disclaimed'} by your provider`,
      type: 'hmo_verification'
    });

    return { success: true };
  } catch (error) {
    console.error('Error sending HMO status notification:', error);
    return { success: false, error };
  }
};