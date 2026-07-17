import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { MapPin } from 'lucide-react';

interface LocationData {
  id: string;
  name: string;
  code?: string;
}

interface LocationSelectorProps {
  selectedLocation: {
    continent_id?: string;
    country_id?: string;
    state_id?: string;
    region_id?: string;
    city_id?: string;
    district_id?: string;
  };
  onLocationChange: (location: any) => void;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  selectedLocation,
  onLocationChange
}) => {
  const [continents, setContinents] = useState<LocationData[]>([]);
  const [countries, setCountries] = useState<LocationData[]>([]);
  const [states, setStates] = useState<LocationData[]>([]);
  const [regions, setRegions] = useState<LocationData[]>([]);
  const [cities, setCities] = useState<LocationData[]>([]);
  const [districts, setDistricts] = useState<LocationData[]>([]);

  useEffect(() => {
    fetchContinents();
  }, []);

  useEffect(() => {
    if (selectedLocation.continent_id) {
      fetchCountries(selectedLocation.continent_id);
    } else {
      setCountries([]);
      setStates([]);
      setRegions([]);
      setCities([]);
      setDistricts([]);
    }
  }, [selectedLocation.continent_id]);

  useEffect(() => {
    if (selectedLocation.country_id) {
      fetchStates(selectedLocation.country_id);
    } else {
      setStates([]);
      setRegions([]);
      setCities([]);
      setDistricts([]);
    }
  }, [selectedLocation.country_id]);

  useEffect(() => {
    if (selectedLocation.state_id) {
      fetchRegions(selectedLocation.state_id);
      fetchCities(selectedLocation.state_id);
      fetchDistricts(selectedLocation.state_id);
    } else {
      setRegions([]);
      setCities([]);
      setDistricts([]);
    }
  }, [selectedLocation.state_id]);

  const fetchContinents = async () => {
    try {
      const { data, error } = await supabase
        .from('continents')
        .select('id, name, code')
        .order('name');

      if (error) throw error;
      setContinents(data || []);
    } catch (error) {
      console.error('Error fetching continents:', error);
    }
  };

  const fetchCountries = async (continentId: string) => {
    try {
      const { data, error } = await supabase
        .from('countries')
        .select('id, name, code')
        .eq('continent_id', continentId)
        .order('name');

      if (error) throw error;
      setCountries(data || []);
    } catch (error) {
      console.error('Error fetching countries:', error);
    }
  };

  const fetchStates = async (countryId: string) => {
    try {
      const { data, error } = await supabase
        .from('states')
        .select('id, name, code')
        .eq('country_id', countryId)
        .order('name');

      if (error) throw error;
      setStates(data || []);
    } catch (error) {
      console.error('Error fetching states:', error);
    }
  };

  const fetchRegions = async (stateId: string) => {
    try {
      const { data, error } = await supabase
        .from('regions')
        .select('id, name')
        .eq('state_id', stateId)
        .order('name');

      if (error) throw error;
      setRegions(data || []);
    } catch (error) {
      console.error('Error fetching regions:', error);
    }
  };

  const fetchCities = async (stateId: string) => {
    try {
      const { data, error } = await supabase
        .from('cities')
        .select('id, name')
        .eq('state_id', stateId)
        .order('name');

      if (error) throw error;
      setCities(data || []);
    } catch (error) {
      console.error('Error fetching cities:', error);
    }
  };

  const fetchDistricts = async (stateId: string) => {
    try {
      const { data, error } = await supabase
        .from('districts')
        .select('id, name')
        .eq('state_id', stateId)
        .order('name');

      if (error) throw error;
      setDistricts(data || []);
    } catch (error) {
      console.error('Error fetching districts:', error);
    }
  };

  const handleLocationChange = (field: string, value: string) => {
    const updates: any = { [field]: value };

    // Reset dependent fields when parent changes
    if (field === 'continent_id') {
      updates.country_id = '';
      updates.state_id = '';
      updates.region_id = '';
      updates.city_id = '';
      updates.district_id = '';
    } else if (field === 'country_id') {
      updates.state_id = '';
      updates.region_id = '';
      updates.city_id = '';
      updates.district_id = '';
    } else if (field === 'state_id') {
      // When state changes, reset region, city, and district independently
      updates.region_id = '';
      updates.city_id = '';
      updates.district_id = '';
    }
    // Regions, cities, and districts are independent - don't cascade resets

    onLocationChange(updates);
  };

  return (
    <div className="space-y-4">
      <h4 className="text-md font-semibold flex items-center">
        <MapPin className="h-4 w-4 mr-2" />
        Address
      </h4>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Continent *
          </label>
          <select
            value={selectedLocation.continent_id || ''}
            onChange={(e) => handleLocationChange('continent_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            required
          >
            <option value="">Select Continent</option>
            {continents.map((continent) => (
              <option key={continent.id} value={continent.id}>
                {continent.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Country *
          </label>
          <select
            value={selectedLocation.country_id || ''}
            onChange={(e) => handleLocationChange('country_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={!selectedLocation.continent_id}
            required
          >
            <option value="">Select Country</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            State/Province *
          </label>
          <select
            value={selectedLocation.state_id || ''}
            onChange={(e) => handleLocationChange('state_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={!selectedLocation.country_id}
            required
          >
            <option value="">Select State</option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Region/County *
          </label>
          <select
            value={selectedLocation.region_id || ''}
            onChange={(e) => handleLocationChange('region_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={!selectedLocation.state_id}
            required
          >
            <option value="">Select Region</option>
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            City *
          </label>
          <select
            value={selectedLocation.city_id || ''}
            onChange={(e) => handleLocationChange('city_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={!selectedLocation.state_id}
            required
          >
            <option value="">Select City</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            District/LGA *
          </label>
          <select
            value={selectedLocation.district_id || ''}
            onChange={(e) => handleLocationChange('district_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            disabled={!selectedLocation.state_id}
            required
          >
            <option value="">Select District</option>
            {districts.map((district) => (
              <option key={district.id} value={district.id}>
                {district.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};