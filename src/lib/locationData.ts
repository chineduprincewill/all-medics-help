import { useState, useEffect } from 'react';

export interface LocationData {
  continents: string[];
  countries: Record<string, string[]>;
  states: Record<string, string[]>;
  regions: Record<string, string[]>;
  cities: Record<string, string[]>;
  districts: Record<string, string[]>;
}

export interface LocationFilter {
  continent: string;
  country: string;
  state: string;
  region: string;
  city: string;
  district: string;
}

export const defaultLocationFilter: LocationFilter = {
  continent: '',
  country: '',
  state: '',
  region: '',
  city: '',
  district: ''
};

// This is a simplified dataset. In a real application, you would fetch this from an API
export const locationData: LocationData = {
  continents: ['Asia', 'Europe', 'North America', 'South America', 'Africa', 'Oceania'],
  countries: {
    'Asia': ['China', 'Japan', 'India', 'South Korea', 'Singapore'],
    'Europe': ['United Kingdom', 'Germany', 'France', 'Italy', 'Spain'],
    'North America': ['United States', 'Canada', 'Mexico'],
    'South America': ['Brazil', 'Argentina', 'Colombia'],
    'Africa': ['South Africa', 'Nigeria', 'Kenya'],
    'Oceania': ['Australia', 'New Zealand']
  },
  states: {
    'United States': ['California', 'New York', 'Texas', 'Florida'],
    'United Kingdom': ['England', 'Scotland', 'Wales', 'Northern Ireland'],
    'Nigeria': ['Lagos', 'Kano', 'Rivers', 'Abuja FCT'],
    'India': ['Maharashtra', 'Tamil Nadu', 'Karnataka']
  },
  regions: {
    'Lagos': ['Ikeja', 'Badagry', 'Ikorodu', 'Lagos Island', 'Epe'],
    'Kano': ['Kano Municipal', 'Fagge', 'Dala', 'Gwale', 'Tarauni'],
    'California': ['Bay Area', 'Los Angeles County', 'Orange County', 'San Diego County'],
    'New York': ['New York City Region', 'Long Island Region', 'Hudson Valley'],
    'Maharashtra': ['Mumbai Region', 'Pune Region', 'Nagpur Region']
  },
  cities: {
    'Ikeja': ['Ikeja', 'Oshodi', 'Agege', 'Alimosho'],
    'Badagry': ['Badagry', 'Ojo', 'Amuwo-Odofin'],
    'Bay Area': ['San Francisco', 'San Jose', 'Oakland'],
    'Los Angeles County': ['Los Angeles', 'Long Beach', 'Santa Monica'],
    'Mumbai Region': ['Mumbai', 'Thane', 'Navi Mumbai']
  },
  districts: {
    'Ikeja': ['Ikeja District/LGA', 'Onigbongbo District/LCDA', 'Ojodu District/LCDA'],
    'Oshodi': ['Oshodi-Isolo District/LGA', 'Ejigbo District/LCDA'],
    'Agege': ['Agege District/LGA', 'Orile-Agege District/LCDA'],
    'San Francisco': ['Downtown District', 'Mission District', 'Marina District'],
    'Los Angeles': ['Hollywood District', 'Downtown LA District', 'Venice District'],
    'Mumbai': ['Bandra District', 'Andheri District', 'Colaba District']
  }
};

export const useLocationFilter = () => {
  const [filter, setFilter] = useState<LocationFilter>(defaultLocationFilter);
  const [availableLocations, setAvailableLocations] = useState({
    countries: [] as string[],
    states: [] as string[],
    regions: [] as string[],
    cities: [] as string[],
    districts: [] as string[]
  });

  useEffect(() => {
    const updateAvailableLocations = () => {
      const newLocations = {
        countries: filter.continent ? locationData.countries[filter.continent] || [] : [],
        states: filter.country ? locationData.states[filter.country] || [] : [],
        regions: filter.state ? locationData.regions[filter.state] || [] : [],
        cities: filter.region ? locationData.cities[filter.region] || [] : [],
        districts: filter.city ? locationData.districts[filter.city] || [] : []
      };

      setAvailableLocations(newLocations);
    };

    updateAvailableLocations();
  }, [filter.continent, filter.country, filter.state, filter.region, filter.city]);

  const updateFilter = (level: keyof LocationFilter, value: string) => {
    const newFilter = { ...filter };
    
    // Reset all dependent fields when a parent field changes
    switch (level) {
      case 'continent':
        newFilter.country = '';
        newFilter.state = '';
        newFilter.region = '';
        newFilter.city = '';
        newFilter.district = '';
        break;
      case 'country':
        newFilter.state = '';
        newFilter.region = '';
        newFilter.city = '';
        newFilter.district = '';
        break;
      case 'state':
        newFilter.region = '';
        newFilter.city = '';
        newFilter.district = '';
        break;
      case 'region':
        newFilter.city = '';
        newFilter.district = '';
        break;
      case 'city':
        newFilter.district = '';
        break;
    }
    
    newFilter[level] = value;
    setFilter(newFilter);
  };

  return {
    filter,
    updateFilter,
    availableLocations,
    continents: locationData.continents
  };
};