import React, { useState, useEffect } from 'react';
import { MapPin } from 'lucide-react';
import { LocationFilter as LocationFilterType, useLocationFilter } from '../lib/locationData';

interface Coordinates {
  latitude: number | null;
  longitude: number | null;
}

interface LocationFilterProps {
  onFilterChange: (filter: LocationFilterType) => void;
  onDistanceChange: (distance: number) => void;
  onLocationChange: (coords: Coordinates) => void;
}

export const LocationFilter: React.FC<LocationFilterProps> = ({
  onFilterChange,
  onDistanceChange,
  onLocationChange,
}) => {
  const { filter, updateFilter, availableLocations, continents } = useLocationFilter();
  const [distance, setDistance] = useState<number>(5); // Default 5km radius
  const [userLocation, setUserLocation] = useState<Coordinates>({
    latitude: null,
    longitude: null
  });
  const [locationError, setLocationError] = useState<string>('');

  const handleFilterChange = (level: keyof LocationFilterType, value: string) => {
    updateFilter(level, value);
    // Build the updated filter immediately rather than relying on stale `filter` state
    const updated = { ...filter };
    switch (level) {
      case 'continent': updated.country = ''; updated.state = ''; updated.region = ''; updated.city = ''; updated.district = ''; break;
      case 'country': updated.state = ''; updated.region = ''; updated.city = ''; updated.district = ''; break;
      case 'state': updated.region = ''; updated.city = ''; updated.district = ''; break;
      case 'region': updated.city = ''; updated.district = ''; break;
      case 'city': updated.district = ''; break;
    }
    updated[level] = value;
    onFilterChange(updated);
  };

  const handleDistanceChange = (value: number) => {
    setDistance(value);
    onDistanceChange(value);
  };

  const getCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setUserLocation(coords);
          onLocationChange(coords);
          setLocationError('');
        },
        (error) => {
          console.error('Error getting location:', error);
          setLocationError('Could not get your location. Please allow location access or enter manually.');
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser');
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-3 flex items-center">
        <MapPin className="h-5 w-5 mr-2" />
        Location
      </h3>

      {/* Distance Filter */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          Distance (km)
        </label>
        <div className="flex items-center space-x-4">
          <input
            type="range"
            min="1"
            max="50"
            value={distance}
            onChange={(e) => handleDistanceChange(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
          <span className="text-sm text-gray-600 min-w-[4rem]">
            {distance} km
          </span>
        </div>
      </div>

      {/* Current Location */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={getCurrentLocation}
          className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
        >
          <MapPin className="h-4 w-4 mr-2" />
          Use Current Location
        </button>
        {locationError && (
          <p className="text-sm text-red-600">{locationError}</p>
        )}
        {userLocation.latitude && (
          <p className="text-sm text-gray-600">
            Current location: {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Continent
          </label>
          <select
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
            value={filter.continent}
            onChange={(e) => handleFilterChange('continent', e.target.value)}
          >
            <option value="">All Continents</option>
            {continents.map(continent => (
              <option key={continent} value={continent}>{continent}</option>
            ))}
          </select>
        </div>

        {filter.continent && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Country
            </label>
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
              value={filter.country}
              onChange={(e) => handleFilterChange('country', e.target.value)}
            >
              <option value="">All Countries</option>
              {availableLocations.countries.map(country => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>
          </div>
        )}

        {filter.country && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              State/Province
            </label>
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
              value={filter.state}
              onChange={(e) => handleFilterChange('state', e.target.value)}
            >
              <option value="">All States</option>
              {availableLocations.states.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
          </div>
        )}

        {filter.state && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Region/County
            </label>
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
              value={filter.region}
              onChange={(e) => handleFilterChange('region', e.target.value)}
            >
              <option value="">All Regions</option>
              {availableLocations.regions.map(region => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </div>
        )}

        {filter.region && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              City
            </label>
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
              value={filter.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            >
              <option value="">All Cities</option>
              {availableLocations.cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>
        )}

        {filter.city && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              District/LGA
            </label>
            <select
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
              value={filter.district}
              onChange={(e) => handleFilterChange('district', e.target.value)}
            >
              <option value="">All Districts/LGAs</option>
              {availableLocations.districts.map(district => (
                <option key={district} value={district}>{district}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};