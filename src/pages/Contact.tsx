import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GoogleMap, LoadScript, Marker } from '@react-google-maps/api';
import { MapPin, Phone, Mail, Clock, Search, Filter } from 'lucide-react';

const Contact = () => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContinent, setSelectedContinent] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedState, setSelectedState] = useState('');

  const locations = [
    {
      continent: 'North America',
      country: 'United States',
      state: 'California',
      city: 'San Francisco',
      address: '123 Healthcare Ave, San Francisco, CA 94105',
      phone: '+1 (415) 555-0123',
      email: 'sf@medicshelp.com',
      hours: 'Mon-Fri: 9:00 AM - 6:00 PM',
      emergency: '+1 (415) 555-0911',
      coordinates: { lat: 37.7749, lng: -122.4194 }
    },
    {
      continent: 'Europe',
      country: 'United Kingdom',
      state: 'England',
      city: 'London',
      address: '45 Medical Street, London, SW1A 1AA',
      phone: '+44 20 7123 4567',
      email: 'london@medicshelp.com',
      hours: 'Mon-Fri: 8:30 AM - 5:30 PM',
      emergency: '+44 20 7123 4911',
      coordinates: { lat: 51.5074, lng: -0.1278 }
    }
  ];

  const filteredLocations = locations.filter(location => {
    const matchesSearch = 
      location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.address.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesContinent = !selectedContinent || location.continent === selectedContinent;
    const matchesCountry = !selectedCountry || location.country === selectedCountry;
    const matchesState = !selectedState || location.state === selectedState;

    return matchesSearch && matchesContinent && matchesCountry && matchesState;
  });

  const continents = [...new Set(locations.map(l => l.continent))];
  const countries = [...new Set(locations.filter(l => !selectedContinent || l.continent === selectedContinent).map(l => l.country))];
  const states = [...new Set(locations.filter(l => !selectedCountry || l.country === selectedCountry).map(l => l.state))];

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('contact.title')}</h1>
          <p className="text-xl text-gray-600">{t('contact.subtitle')}</p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <input
                type="text"
                placeholder={t('contact.search_placeholder')}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>

            <select
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              value={selectedContinent}
              onChange={(e) => setSelectedContinent(e.target.value)}
            >
              <option value="">{t('contact.select_continent')}</option>
              {continents.map(continent => (
                <option key={continent} value={continent}>{continent}</option>
              ))}
            </select>

            <select
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              disabled={!selectedContinent}
            >
              <option value="">{t('contact.select_country')}</option>
              {countries.map(country => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>

            <select
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 focus:border-green-500"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              disabled={!selectedCountry}
            >
              <option value="">{t('contact.select_state')}</option>
              {states.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Location List */}
          <div className="lg:col-span-1 space-y-6">
            {filteredLocations.map((location, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-xl font-semibold mb-4">{location.city}</h3>
                <div className="space-y-3">
                  <div className="flex items-start">
                    <MapPin className="h-5 w-5 text-green-600 mt-1 mr-3" />
                    <p className="text-gray-600">{location.address}</p>
                  </div>
                  <div className="flex items-center">
                    <Phone className="h-5 w-5 text-green-600 mr-3" />
                    <p className="text-gray-600">{location.phone}</p>
                  </div>
                  <div className="flex items-center">
                    <Mail className="h-5 w-5 text-green-600 mr-3" />
                    <p className="text-gray-600">{location.email}</p>
                  </div>
                  <div className="flex items-start">
                    <Clock className="h-5 w-5 text-green-600 mt-1 mr-3" />
                    <p className="text-gray-600">{location.hours}</p>
                  </div>
                  <div className="pt-3 border-t">
                    <p className="text-sm font-semibold text-red-600">
                      {t('contact.emergency')}: {location.emergency}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6 h-[600px]">
              <LoadScript googleMapsApiKey="YOUR_GOOGLE_MAPS_API_KEY">
                <GoogleMap
                  mapContainerStyle={{ width: '100%', height: '100%' }}
                  center={filteredLocations[0]?.coordinates || { lat: 0, lng: 0 }}
                  zoom={4}
                >
                  {filteredLocations.map((location, index) => (
                    <Marker
                      key={index}
                      position={location.coordinates}
                      title={location.city}
                    />
                  ))}
                </GoogleMap>
              </LoadScript>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="mt-12 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-6">{t('contact.form.title')}</h2>
          <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('contact.form.name')}
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('contact.form.email')}
              </label>
              <input
                type="email"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('contact.form.subject')}
              </label>
              <input
                type="text"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('contact.form.message')}
              </label>
              <textarea
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
              ></textarea>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
              >
                {t('contact.form.submit')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;