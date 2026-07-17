/*
  # Replace Cities with Complete List and Add Other Regions

  1. Purpose
    - Replace all existing cities with the complete list of 252 cities from the Excel file
    - Change "Unknown" to "Other" for all states
    - Add "Other" region for all Nigerian states

  2. Changes
    - Delete existing cities
    - Insert 252 cities with "Other" instead of "Unknown"
    - Insert "Other" region for each state

  3. Data Structure
    - Cities are linked to states via state_id
    - Regions are linked to states via state_id
    - Each state has "Other" as a city and region option
*/

-- Delete existing cities
DELETE FROM cities WHERE state_id IN (
  SELECT id FROM states WHERE country_id = (SELECT id FROM countries WHERE code = 'NG')
);

-- Abia State (7 cities)
INSERT INTO cities (name, state_id) 
SELECT 'Other', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Umuahia', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Aba', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Arochukwu', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Ohafia', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Bende', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL SELECT 'Isuikwuato', id FROM states WHERE code = 'AB' AND name = 'Abia';

-- Adamawa State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Yola', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Jimeta', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Mubi', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Numan', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Ganye', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Gombi', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL SELECT 'Hong', id FROM states WHERE code = 'AD' AND name = 'Adamawa';

-- Akwa Ibom State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Uyo', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Eket', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Ikot Ekpene', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Oron', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Abak', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Etinan', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Ikot Abasi', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL SELECT 'Itu', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom';

-- Anambra State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Awka', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Onitsha', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Nnewi', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Ekwulobia', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Ihiala', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Agulu', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL SELECT 'Nkpor', id FROM states WHERE code = 'AN' AND name = 'Anambra';

-- Bauchi State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Bauchi', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Azare', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Misau', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Jamaare', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Ningi', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL SELECT 'Tafawa Balewa', id FROM states WHERE code = 'BA' AND name = 'Bauchi';

-- Bayelsa State (6 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL SELECT 'Yenagoa', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL SELECT 'Brass', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL SELECT 'Ekeremor', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL SELECT 'Ogbia', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL SELECT 'Nembe', id FROM states WHERE code = 'BY' AND name = 'Bayelsa';

-- Benue State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Makurdi', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Gboko', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Otukpo', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Katsina-Ala', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Vandeikya', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL SELECT 'Adikpo', id FROM states WHERE code = 'BE' AND name = 'Benue';

-- Borno State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Maiduguri', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Biu', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Bama', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Dikwa', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Monguno', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Gwoza', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL SELECT 'Damboa', id FROM states WHERE code = 'BO' AND name = 'Borno';

-- Cross River State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Calabar', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Ugep', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Ogoja', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Ikom', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Obudu', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL SELECT 'Akamkpa', id FROM states WHERE code = 'CR' AND name = 'Cross River';

-- Delta State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Asaba', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Warri', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Sapele', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Ughelli', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Agbor', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Bomadi', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Burutu', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL SELECT 'Ozoro', id FROM states WHERE code = 'DE' AND name = 'Delta';

-- Ebonyi State (6 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL SELECT 'Abakaliki', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL SELECT 'Afikpo', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL SELECT 'Onueke', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL SELECT 'Ishielu', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL SELECT 'Ezza', id FROM states WHERE code = 'EB' AND name = 'Ebonyi';

-- Edo State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Benin City', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Auchi', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Ekpoma', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Uromi', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Ubiaja', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Sabongida-Ora', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL SELECT 'Igarra', id FROM states WHERE code = 'ED' AND name = 'Edo';

-- Ekiti State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Ado-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Ikere-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Ise-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Ijero-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Ikole-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL SELECT 'Efon-Alaaye', id FROM states WHERE code = 'EK' AND name = 'Ekiti';

-- Enugu State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Enugu', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Nsukka', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Agbani', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Awgu', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Oji River', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL SELECT 'Udi', id FROM states WHERE code = 'EN' AND name = 'Enugu';

-- Federal Capital Territory (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Abuja', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Gwagwalada', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Kubwa', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Kuje', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Bwari', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL SELECT 'Abaji', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory';

-- Gombe State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Gombe', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Kumo', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Billiri', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Deba', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Kaltungo', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL SELECT 'Akko', id FROM states WHERE code = 'GO' AND name = 'Gombe';

-- Imo State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Owerri', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Orlu', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Okigwe', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Oguta', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Mbaise', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Nkwerre', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL SELECT 'Mbaitoli', id FROM states WHERE code = 'IM' AND name = 'Imo';

-- Jigawa State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Dutse', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Hadejia', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Gumel', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Kazaure', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Ringim', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Birnin Kudu', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL SELECT 'Garki', id FROM states WHERE code = 'JI' AND name = 'Jigawa';

-- Kaduna State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Kaduna', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Zaria', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Kafanchan', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Kagoro', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Saminaka', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Kachia', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Zonkwa', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL SELECT 'Makarfi', id FROM states WHERE code = 'KD' AND name = 'Kaduna';

-- Kano State (10 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Kano', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Wudil', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Gwarzo', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Bichi', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Rano', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Dambatta', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Gaya', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Sumaila', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL SELECT 'Tudun Wada', id FROM states WHERE code = 'KN' AND name = 'Kano';

-- Katsina State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Katsina', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Daura', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Funtua', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Kankia', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Malumfashi', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Dutsin-Ma', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Jibia', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL SELECT 'Mashi', id FROM states WHERE code = 'KT' AND name = 'Katsina';

-- Kebbi State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Birnin Kebbi', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Argungu', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Yauri', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Zuru', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Jega', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL SELECT 'Gwandu', id FROM states WHERE code = 'KE' AND name = 'Kebbi';

-- Kogi State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Lokoja', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Okene', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Idah', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Ankpa', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Kabba', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Ajaokuta', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL SELECT 'Ogaminana', id FROM states WHERE code = 'KO' AND name = 'Kogi';

-- Kwara State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Ilorin', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Offa', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Jebba', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Lafiagi', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Pategi', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL SELECT 'Kaiama', id FROM states WHERE code = 'KW' AND name = 'Kwara';

-- Lagos State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Ikeja', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Lagos Island', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Epe', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Badagry', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Ikorodu', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Lekki', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL SELECT 'Victoria Island', id FROM states WHERE code = 'LA' AND name = 'Lagos';

-- Nasarawa State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Lafia', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Keffi', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Akwanga', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Nasarawa', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Doma', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL SELECT 'Karu', id FROM states WHERE code = 'NA' AND name = 'Nasarawa';

-- Niger State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Minna', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Bida', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Kontagora', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Suleja', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Lapai', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'New Bussa', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL SELECT 'Kagara', id FROM states WHERE code = 'NI' AND name = 'Niger';

-- Ogun State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Abeokuta', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Ijebu-Ode', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Sagamu', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Ota', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Ilaro', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Ifo', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Ayetoro', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL SELECT 'Iperu', id FROM states WHERE code = 'OG' AND name = 'Ogun';

-- Ondo State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Akure', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Ondo', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Owo', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Ikare', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Ore', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Okitipupa', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL SELECT 'Ode', id FROM states WHERE code = 'ON' AND name = 'Ondo';

-- Osun State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Osogbo', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Ile-Ife', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Ilesha', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Ede', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Iwo', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Ikirun', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL SELECT 'Ila Orangun', id FROM states WHERE code = 'OS' AND name = 'Osun';

-- Oyo State (10 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Ibadan', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Ogbomosho', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Oyo', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Iseyin', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Saki', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Igbo-Ora', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Eruwa', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Kisi', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL SELECT 'Lalupon', id FROM states WHERE code = 'OY' AND name = 'Oyo';

-- Plateau State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Jos', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Bukuru', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Pankshin', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Shendam', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Langtang', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL SELECT 'Vom', id FROM states WHERE code = 'PL' AND name = 'Plateau';

-- Rivers State (9 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Port Harcourt', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Bonny', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Okrika', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Eleme', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Ahoada', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Omoku', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Bori', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL SELECT 'Buguma', id FROM states WHERE code = 'RI' AND name = 'Rivers';

-- Sokoto State (8 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Sokoto', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Tambuwal', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Gwadabawa', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Wurno', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Bodinga', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Goronyo', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL SELECT 'Rabah', id FROM states WHERE code = 'SO' AND name = 'Sokoto';

-- Taraba State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Jalingo', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Wukari', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Bali', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Ibi', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Gembu', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL SELECT 'Mutum Biyu', id FROM states WHERE code = 'TA' AND name = 'Taraba';

-- Yobe State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Damaturu', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Potiskum', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Gashua', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Nguru', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Geidam', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL SELECT 'Buni Yadi', id FROM states WHERE code = 'YO' AND name = 'Yobe';

-- Zamfara State (7 cities)
INSERT INTO cities (name, state_id)
SELECT 'Other', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Gusau', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Kaura Namoda', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Talata Mafara', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Anka', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Bungudu', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL SELECT 'Tsafe', id FROM states WHERE code = 'ZA' AND name = 'Zamfara';

-- Add "Other" region for all Nigerian states
INSERT INTO regions (name, state_id)
SELECT 'Other', id FROM states WHERE country_id = (SELECT id FROM countries WHERE code = 'NG')
ON CONFLICT DO NOTHING;