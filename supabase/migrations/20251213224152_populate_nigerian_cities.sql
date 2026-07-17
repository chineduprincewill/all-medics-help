/*
  # Populate Nigerian Cities

  1. Purpose
    - Populate cities table with major cities for each Nigerian state
    - Add "Unknown" as a city option for every state
    - Cities are linked directly to states (state_id foreign key)

  2. Data Structure
    - Each state gets multiple cities including "Unknown"
    - Cities include state capitals and major urban centers
    - All cities reference their parent state via state_id

  3. Implementation
    - Insert cities for all 37 Nigerian states (36 states + FCT)
    - Each state includes "Unknown" as an option
    - Uses state codes to identify states for insertion
*/

-- Abia State Cities
INSERT INTO cities (name, state_id) 
SELECT 'Unknown', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL
SELECT 'Umuahia', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL
SELECT 'Aba', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL
SELECT 'Arochukwu', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL
SELECT 'Ohafia', id FROM states WHERE code = 'AB' AND name = 'Abia'
UNION ALL
SELECT 'Bende', id FROM states WHERE code = 'AB' AND name = 'Abia'
ON CONFLICT DO NOTHING;

-- Adamawa State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL
SELECT 'Yola', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL
SELECT 'Jimeta', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL
SELECT 'Mubi', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL
SELECT 'Numan', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
UNION ALL
SELECT 'Ganye', id FROM states WHERE code = 'AD' AND name = 'Adamawa'
ON CONFLICT DO NOTHING;

-- Akwa Ibom State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL
SELECT 'Uyo', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL
SELECT 'Eket', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL
SELECT 'Ikot Ekpene', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL
SELECT 'Oron', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
UNION ALL
SELECT 'Abak', id FROM states WHERE code = 'AK' AND name = 'Akwa Ibom'
ON CONFLICT DO NOTHING;

-- Anambra State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL
SELECT 'Awka', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL
SELECT 'Onitsha', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL
SELECT 'Nnewi', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL
SELECT 'Ekwulobia', id FROM states WHERE code = 'AN' AND name = 'Anambra'
UNION ALL
SELECT 'Ihiala', id FROM states WHERE code = 'AN' AND name = 'Anambra'
ON CONFLICT DO NOTHING;

-- Bauchi State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL
SELECT 'Bauchi', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL
SELECT 'Azare', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL
SELECT 'Misau', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL
SELECT 'Jamaare', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
UNION ALL
SELECT 'Ningi', id FROM states WHERE code = 'BA' AND name = 'Bauchi'
ON CONFLICT DO NOTHING;

-- Bayelsa State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL
SELECT 'Yenagoa', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL
SELECT 'Brass', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL
SELECT 'Ekeremor', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL
SELECT 'Ogbia', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
UNION ALL
SELECT 'Nembe', id FROM states WHERE code = 'BY' AND name = 'Bayelsa'
ON CONFLICT DO NOTHING;

-- Benue State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL
SELECT 'Makurdi', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL
SELECT 'Gboko', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL
SELECT 'Otukpo', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL
SELECT 'Katsina-Ala', id FROM states WHERE code = 'BE' AND name = 'Benue'
UNION ALL
SELECT 'Vandeikya', id FROM states WHERE code = 'BE' AND name = 'Benue'
ON CONFLICT DO NOTHING;

-- Borno State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL
SELECT 'Maiduguri', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL
SELECT 'Biu', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL
SELECT 'Bama', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL
SELECT 'Dikwa', id FROM states WHERE code = 'BO' AND name = 'Borno'
UNION ALL
SELECT 'Monguno', id FROM states WHERE code = 'BO' AND name = 'Borno'
ON CONFLICT DO NOTHING;

-- Cross River State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL
SELECT 'Calabar', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL
SELECT 'Ugep', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL
SELECT 'Ogoja', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL
SELECT 'Ikom', id FROM states WHERE code = 'CR' AND name = 'Cross River'
UNION ALL
SELECT 'Obudu', id FROM states WHERE code = 'CR' AND name = 'Cross River'
ON CONFLICT DO NOTHING;

-- Delta State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL
SELECT 'Asaba', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL
SELECT 'Warri', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL
SELECT 'Sapele', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL
SELECT 'Ughelli', id FROM states WHERE code = 'DE' AND name = 'Delta'
UNION ALL
SELECT 'Agbor', id FROM states WHERE code = 'DE' AND name = 'Delta'
ON CONFLICT DO NOTHING;

-- Ebonyi State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL
SELECT 'Abakaliki', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL
SELECT 'Afikpo', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL
SELECT 'Onueke', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL
SELECT 'Ishielu', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
UNION ALL
SELECT 'Ezza', id FROM states WHERE code = 'EB' AND name = 'Ebonyi'
ON CONFLICT DO NOTHING;

-- Edo State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL
SELECT 'Benin City', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL
SELECT 'Auchi', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL
SELECT 'Ekpoma', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL
SELECT 'Uromi', id FROM states WHERE code = 'ED' AND name = 'Edo'
UNION ALL
SELECT 'Ubiaja', id FROM states WHERE code = 'ED' AND name = 'Edo'
ON CONFLICT DO NOTHING;

-- Ekiti State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL
SELECT 'Ado-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL
SELECT 'Ikere-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL
SELECT 'Ise-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL
SELECT 'Ijero-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
UNION ALL
SELECT 'Ikole-Ekiti', id FROM states WHERE code = 'EK' AND name = 'Ekiti'
ON CONFLICT DO NOTHING;

-- Enugu State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL
SELECT 'Enugu', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL
SELECT 'Nsukka', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL
SELECT 'Agbani', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL
SELECT 'Awgu', id FROM states WHERE code = 'EN' AND name = 'Enugu'
UNION ALL
SELECT 'Oji River', id FROM states WHERE code = 'EN' AND name = 'Enugu'
ON CONFLICT DO NOTHING;

-- Federal Capital Territory Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL
SELECT 'Abuja', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL
SELECT 'Gwagwalada', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL
SELECT 'Kubwa', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL
SELECT 'Kuje', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
UNION ALL
SELECT 'Bwari', id FROM states WHERE code = 'FC' AND name = 'Federal Capital Territory'
ON CONFLICT DO NOTHING;

-- Gombe State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL
SELECT 'Gombe', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL
SELECT 'Kumo', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL
SELECT 'Billiri', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL
SELECT 'Deba', id FROM states WHERE code = 'GO' AND name = 'Gombe'
UNION ALL
SELECT 'Kaltungo', id FROM states WHERE code = 'GO' AND name = 'Gombe'
ON CONFLICT DO NOTHING;

-- Imo State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL
SELECT 'Owerri', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL
SELECT 'Orlu', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL
SELECT 'Okigwe', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL
SELECT 'Oguta', id FROM states WHERE code = 'IM' AND name = 'Imo'
UNION ALL
SELECT 'Mbaise', id FROM states WHERE code = 'IM' AND name = 'Imo'
ON CONFLICT DO NOTHING;

-- Jigawa State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL
SELECT 'Dutse', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL
SELECT 'Hadejia', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL
SELECT 'Gumel', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL
SELECT 'Kazaure', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
UNION ALL
SELECT 'Ringim', id FROM states WHERE code = 'JI' AND name = 'Jigawa'
ON CONFLICT DO NOTHING;

-- Kaduna State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL
SELECT 'Kaduna', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL
SELECT 'Zaria', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL
SELECT 'Kafanchan', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL
SELECT 'Kagoro', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
UNION ALL
SELECT 'Saminaka', id FROM states WHERE code = 'KD' AND name = 'Kaduna'
ON CONFLICT DO NOTHING;

-- Kano State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL
SELECT 'Kano', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL
SELECT 'Wudil', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL
SELECT 'Gwarzo', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL
SELECT 'Bichi', id FROM states WHERE code = 'KN' AND name = 'Kano'
UNION ALL
SELECT 'Rano', id FROM states WHERE code = 'KN' AND name = 'Kano'
ON CONFLICT DO NOTHING;

-- Katsina State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL
SELECT 'Katsina', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL
SELECT 'Daura', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL
SELECT 'Funtua', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL
SELECT 'Kankia', id FROM states WHERE code = 'KT' AND name = 'Katsina'
UNION ALL
SELECT 'Malumfashi', id FROM states WHERE code = 'KT' AND name = 'Katsina'
ON CONFLICT DO NOTHING;

-- Kebbi State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL
SELECT 'Birnin Kebbi', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL
SELECT 'Argungu', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL
SELECT 'Yauri', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL
SELECT 'Zuru', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
UNION ALL
SELECT 'Jega', id FROM states WHERE code = 'KE' AND name = 'Kebbi'
ON CONFLICT DO NOTHING;

-- Kogi State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL
SELECT 'Lokoja', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL
SELECT 'Okene', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL
SELECT 'Idah', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL
SELECT 'Ankpa', id FROM states WHERE code = 'KO' AND name = 'Kogi'
UNION ALL
SELECT 'Kabba', id FROM states WHERE code = 'KO' AND name = 'Kogi'
ON CONFLICT DO NOTHING;

-- Kwara State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL
SELECT 'Ilorin', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL
SELECT 'Offa', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL
SELECT 'Jebba', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL
SELECT 'Lafiagi', id FROM states WHERE code = 'KW' AND name = 'Kwara'
UNION ALL
SELECT 'Pategi', id FROM states WHERE code = 'KW' AND name = 'Kwara'
ON CONFLICT DO NOTHING;

-- Lagos State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL
SELECT 'Ikeja', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL
SELECT 'Lagos Island', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL
SELECT 'Epe', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL
SELECT 'Badagry', id FROM states WHERE code = 'LA' AND name = 'Lagos'
UNION ALL
SELECT 'Ikorodu', id FROM states WHERE code = 'LA' AND name = 'Lagos'
ON CONFLICT DO NOTHING;

-- Nasarawa State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL
SELECT 'Lafia', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL
SELECT 'Keffi', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL
SELECT 'Akwanga', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL
SELECT 'Nasarawa', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
UNION ALL
SELECT 'Doma', id FROM states WHERE code = 'NA' AND name = 'Nasarawa'
ON CONFLICT DO NOTHING;

-- Niger State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL
SELECT 'Minna', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL
SELECT 'Bida', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL
SELECT 'Kontagora', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL
SELECT 'Suleja', id FROM states WHERE code = 'NI' AND name = 'Niger'
UNION ALL
SELECT 'Lapai', id FROM states WHERE code = 'NI' AND name = 'Niger'
ON CONFLICT DO NOTHING;

-- Ogun State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL
SELECT 'Abeokuta', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL
SELECT 'Ijebu-Ode', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL
SELECT 'Sagamu', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL
SELECT 'Ota', id FROM states WHERE code = 'OG' AND name = 'Ogun'
UNION ALL
SELECT 'Ilaro', id FROM states WHERE code = 'OG' AND name = 'Ogun'
ON CONFLICT DO NOTHING;

-- Ondo State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL
SELECT 'Akure', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL
SELECT 'Ondo', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL
SELECT 'Owo', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL
SELECT 'Ikare', id FROM states WHERE code = 'ON' AND name = 'Ondo'
UNION ALL
SELECT 'Ore', id FROM states WHERE code = 'ON' AND name = 'Ondo'
ON CONFLICT DO NOTHING;

-- Osun State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL
SELECT 'Osogbo', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL
SELECT 'Ile-Ife', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL
SELECT 'Ilesha', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL
SELECT 'Ede', id FROM states WHERE code = 'OS' AND name = 'Osun'
UNION ALL
SELECT 'Iwo', id FROM states WHERE code = 'OS' AND name = 'Osun'
ON CONFLICT DO NOTHING;

-- Oyo State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL
SELECT 'Ibadan', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL
SELECT 'Ogbomosho', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL
SELECT 'Oyo', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL
SELECT 'Iseyin', id FROM states WHERE code = 'OY' AND name = 'Oyo'
UNION ALL
SELECT 'Saki', id FROM states WHERE code = 'OY' AND name = 'Oyo'
ON CONFLICT DO NOTHING;

-- Plateau State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL
SELECT 'Jos', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL
SELECT 'Bukuru', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL
SELECT 'Pankshin', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL
SELECT 'Shendam', id FROM states WHERE code = 'PL' AND name = 'Plateau'
UNION ALL
SELECT 'Langtang', id FROM states WHERE code = 'PL' AND name = 'Plateau'
ON CONFLICT DO NOTHING;

-- Rivers State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL
SELECT 'Port Harcourt', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL
SELECT 'Bonny', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL
SELECT 'Okrika', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL
SELECT 'Eleme', id FROM states WHERE code = 'RI' AND name = 'Rivers'
UNION ALL
SELECT 'Ahoada', id FROM states WHERE code = 'RI' AND name = 'Rivers'
ON CONFLICT DO NOTHING;

-- Sokoto State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL
SELECT 'Sokoto', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL
SELECT 'Tambuwal', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL
SELECT 'Gwadabawa', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL
SELECT 'Wurno', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
UNION ALL
SELECT 'Bodinga', id FROM states WHERE code = 'SO' AND name = 'Sokoto'
ON CONFLICT DO NOTHING;

-- Taraba State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL
SELECT 'Jalingo', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL
SELECT 'Wukari', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL
SELECT 'Bali', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL
SELECT 'Ibi', id FROM states WHERE code = 'TA' AND name = 'Taraba'
UNION ALL
SELECT 'Gembu', id FROM states WHERE code = 'TA' AND name = 'Taraba'
ON CONFLICT DO NOTHING;

-- Yobe State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL
SELECT 'Damaturu', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL
SELECT 'Potiskum', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL
SELECT 'Gashua', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL
SELECT 'Nguru', id FROM states WHERE code = 'YO' AND name = 'Yobe'
UNION ALL
SELECT 'Geidam', id FROM states WHERE code = 'YO' AND name = 'Yobe'
ON CONFLICT DO NOTHING;

-- Zamfara State Cities
INSERT INTO cities (name, state_id)
SELECT 'Unknown', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL
SELECT 'Gusau', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL
SELECT 'Kaura Namoda', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL
SELECT 'Talata Mafara', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL
SELECT 'Anka', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
UNION ALL
SELECT 'Bungudu', id FROM states WHERE code = 'ZA' AND name = 'Zamfara'
ON CONFLICT DO NOTHING;