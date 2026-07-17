import React from 'react';
import { Pill, RefreshCw, AlertCircle } from 'lucide-react';

interface Prescription {
  id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  status: string;
  start_date: string;
  end_date: string | null;
  refills: number;
  refills_remaining: number;
}

interface PrescriptionListProps {
  prescriptions: Prescription[];
  onRefill: (prescriptionId: string) => void;
}

export const PrescriptionList: React.FC<PrescriptionListProps> = ({
  prescriptions,
  onRefill
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {prescriptions.map((prescription) => (
        <div
          key={prescription.id}
          className="bg-white rounded-lg shadow-sm border p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <Pill className="h-5 w-5 text-green-600 mr-2" />
              <h3 className="text-lg font-medium text-gray-900">
                {prescription.medication_name}
              </h3>
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(prescription.status)}`}>
              {prescription.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-500">Dosage</p>
              <p className="text-sm font-medium">{prescription.dosage}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Frequency</p>
              <p className="text-sm font-medium">{prescription.frequency}</p>
            </div>
            {prescription.duration && (
              <div>
                <p className="text-sm text-gray-500">Duration</p>
                <p className="text-sm font-medium">{prescription.duration}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-500">Start Date</p>
              <p className="text-sm font-medium">
                {new Date(prescription.start_date).toLocaleDateString()}
              </p>
            </div>
          </div>

          {prescription.instructions && (
            <div className="mb-4">
              <p className="text-sm text-gray-500">Instructions</p>
              <p className="text-sm">{prescription.instructions}</p>
            </div>
          )}

          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="flex items-center space-x-4">
              <div>
                <p className="text-sm text-gray-500">Refills</p>
                <p className="text-sm font-medium">
                  {prescription.refills_remaining} of {prescription.refills} remaining
                </p>
              </div>
              {prescription.end_date && (
                <div>
                  <p className="text-sm text-gray-500">End Date</p>
                  <p className="text-sm font-medium">
                    {new Date(prescription.end_date).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            {prescription.status === 'active' && prescription.refills_remaining > 0 && (
              <button
                onClick={() => onRefill(prescription.id)}
                className="flex items-center text-green-600 hover:text-green-700"
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                <span className="text-sm">Refill</span>
              </button>
            )}
          </div>

          {prescription.status === 'active' && prescription.refills_remaining === 0 && (
            <div className="mt-4 flex items-center text-amber-600">
              <AlertCircle className="h-4 w-4 mr-1" />
              <span className="text-sm">No refills remaining</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};