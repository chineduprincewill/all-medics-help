import React, { useState } from 'react';
import { format, startOfWeek, addDays, isSameDay, parseISO, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Appointment {
  id: string;
  date: string;
  time: string;
  patient_name: string;
  type: string;
  status: string;
}

interface AppointmentCalendarProps {
  appointments: Appointment[];
  onDateSelect: (date: Date) => void;
  selectedDate: Date;
}

export const AppointmentCalendar: React.FC<AppointmentCalendarProps> = ({
  appointments,
  onDateSelect,
  selectedDate
}) => {
  const [currentWeek, setCurrentWeek] = useState(startOfWeek(new Date()));

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(currentWeek, i));

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter(appointment => 
      isSameDay(parseISO(appointment.date), date)
    );
  };

  const handlePreviousWeek = () => {
    setCurrentWeek(prevWeek => addDays(prevWeek, -7));
  };

  const handleNextWeek = () => {
    setCurrentWeek(prevWeek => addDays(prevWeek, 7));
  };

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {format(currentWeek, 'MMMM yyyy')}
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={handlePreviousWeek}
              className="p-2 text-gray-600 hover:text-gray-900"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={handleNextWeek}
              className="p-2 text-gray-600 hover:text-gray-900"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200">
        {weekDays.map((date, index) => (
          <div key={index} className="bg-white">
            <div className="py-2 px-3">
              <div className="text-sm font-medium text-gray-500">
                {format(date, 'EEE')}
              </div>
              <button
                onClick={() => onDateSelect(date)}
                className={`mt-1 w-8 h-8 flex items-center justify-center rounded-full ${
                  isSameDay(date, selectedDate)
                    ? 'bg-green-600 text-white'
                    : isToday(date)
                    ? 'bg-green-100 text-green-600'
                    : 'text-gray-900 hover:bg-gray-100'
                }`}
              >
                {format(date, 'd')}
              </button>
            </div>
            <div className="px-3 pb-2">
              {getAppointmentsForDate(date).map((appointment, i) => (
                <div
                  key={appointment.id}
                  className={`text-xs p-1 mb-1 rounded ${
                    appointment.status === 'scheduled'
                      ? 'bg-yellow-100 text-yellow-800'
                      : appointment.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {appointment.time.slice(0, 5)} - {appointment.patient_name}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};