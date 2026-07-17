interface DiagnosisStep {
  id: string;
  question: string;
  yesNext?: string;
  noNext?: string;
  diagnosis?: string;
  selfCare?: string[];
  seekHelp?: string[];
  recommendProducts?: string[];
  recommendProviders?: boolean;
}

export const headNeckFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  'eye-ear-nose-throat': {
    id: 'eye-ear-nose-throat',
    question: 'Do you have facial swelling?',
    yesNext: 'facial_swelling_q1',
    noNext: 'head_neck_eye_check',
  },

  head_neck_eye_check: {
    id: 'head_neck_eye_check',
    question: 'Do you have eye problems?',
    yesNext: 'eye_problems_q1',
    noNext: 'head_neck_ear_check',
  },

  head_neck_ear_check: {
    id: 'head_neck_ear_check',
    question: 'Do you have ear or hearing problems?',
    yesNext: 'ear_hearing_q1',
    noNext: 'head_neck_mouth_check',
  },

  head_neck_mouth_check: {
    id: 'head_neck_mouth_check',
    question: 'Do you have mouth problems?',
    yesNext: 'mouth_problems_q1',
    noNext: 'head_neck_tooth_check',
  },

  head_neck_tooth_check: {
    id: 'head_neck_tooth_check',
    question: 'Do you have tooth problems?',
    yesNext: 'tooth_problems_q1',
    noNext: 'head_neck_neck_check',
  },

  head_neck_neck_check: {
    id: 'head_neck_neck_check',
    question: 'Do you have neck problems?',
    yesNext: 'neck_problems_q1',
    noNext: 'head_neck_cough_throat_check',
  },

  head_neck_cough_throat_check: {
    id: 'head_neck_cough_throat_check',
    question: 'Do you have cough or throat problems?',
    yesNext: 'cough_throat_q1',
    noNext: 'head_neck_no_match',
  },

  head_neck_no_match: {
    id: 'head_neck_no_match',
    question: '',
    diagnosis: 'No Specific Head/Neck Problem Identified',
    selfCare: [
      'Consider reviewing other symptom categories',
      'Monitor your symptoms',
      'Keep a symptom diary',
    ],
    seekHelp: [
      'Contact your healthcare provider if symptoms persist',
      'Describe your specific symptoms in detail',
    ],
    recommendProviders: true,
  },

  // ========================================
  // FACIAL SWELLING GUIDE (6 Questions)
  // ========================================

  facial_swelling_q1: {
    id: 'facial_swelling_q1',
    question: 'Did the swelling appear suddenly and is it severe?',
    yesNext: 'facial_swelling_emergency',
    noNext: 'facial_swelling_q2',
  },

  facial_swelling_emergency: {
    id: 'facial_swelling_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Serious Allergic Reaction (Angioedema)',
    selfCare: [
      'Seek emergency medical help immediately',
      'Especially if breathing or swallowing is difficult',
    ],
    seekHelp: [
      'This may be a SERIOUS ALLERGIC REACTION (ANGIOEDEMA)',
      'Emergency medical attention required',
    ],
  },

  facial_swelling_q2: {
    id: 'facial_swelling_q2',
    question: 'Are there swellings of the lips or face along with an itchy rash or red, skin-coloured bumps?',
    yesNext: 'facial_swelling_allergic',
    noNext: 'facial_swelling_q3',
  },

  facial_swelling_allergic: {
    id: 'facial_swelling_allergic',
    question: '',
    diagnosis: 'Allergic Reaction',
    selfCare: [
      'Avoid the suspected trigger',
      'Consider an antihistamine if recommended by a doctor',
    ],
    seekHelp: [
      'This may be an ALLERGIC REACTION to food, medication, insect bites, or environmental triggers',
      'Seek medical care if symptoms worsen',
    ],
    recommendProducts: ['antihistamine'],
    recommendProviders: true,
  },

  facial_swelling_q3: {
    id: 'facial_swelling_q3',
    question: 'Is the swollen area painful, warm, and red?',
    yesNext: 'facial_swelling_infection',
    noNext: 'facial_swelling_q4',
  },

  facial_swelling_infection: {
    id: 'facial_swelling_infection',
    question: '',
    diagnosis: 'Possible Skin Infection (Cellulitis)',
    selfCare: [
      'Apply a warm compress',
      'Consult your doctor',
    ],
    seekHelp: [
      'This may be a SKIN INFECTION (CELLULITIS) or inflammation',
      'Antibiotics may be needed',
    ],
    recommendProducts: ['warm compress'],
    recommendProviders: true,
  },

  facial_swelling_q4: {
    id: 'facial_swelling_q4',
    question: 'Is the swelling located near the jaw or tooth with tooth pain?',
    yesNext: 'facial_swelling_dental',
    noNext: 'facial_swelling_q5',
  },

  facial_swelling_dental: {
    id: 'facial_swelling_dental',
    question: '',
    diagnosis: 'Possible Tooth Abscess or Dental Infection',
    selfCare: [
      'See a dentist as soon as possible',
      'Maintain good oral hygiene',
      'Avoid very hot or cold foods',
    ],
    seekHelp: [
      'This may be a TOOTH ABSCESS or DENTAL INFECTION',
      'Dental care required',
    ],
    recommendProviders: true,
  },

  facial_swelling_q5: {
    id: 'facial_swelling_q5',
    question: 'Is the swelling near one or both ears and along with fever, sore throat, or tiredness?',
    yesNext: 'facial_swelling_mumps',
    noNext: 'facial_swelling_q6',
  },

  facial_swelling_mumps: {
    id: 'facial_swelling_mumps',
    question: '',
    diagnosis: 'Possible Mumps or Salivary Gland Infection',
    selfCare: [
      'Rest',
      'Drink fluids',
      'See your doctor for proper evaluation',
    ],
    seekHelp: [
      'This may be MUMPS or a SALIVARY GLAND INFECTION',
    ],
    recommendProviders: true,
  },

  facial_swelling_q6: {
    id: 'facial_swelling_q6',
    question: 'Is the swelling painless and slow-growing?',
    yesNext: 'facial_swelling_benign',
    noNext: 'facial_swelling_doctor',
  },

  facial_swelling_benign: {
    id: 'facial_swelling_benign',
    question: '',
    diagnosis: 'Possible Cyst, Lipoma, or Benign Growth',
    selfCare: [
      'Have a doctor examine the lump to confirm the cause',
      'Determine if treatment is needed',
    ],
    seekHelp: [
      'This may be a CYST, LIPOMA, or BENIGN GROWTH',
    ],
    recommendProviders: true,
  },

  facial_swelling_doctor: {
    id: 'facial_swelling_doctor',
    question: '',
    diagnosis: 'Facial Swelling - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // EYE PROBLEMS GUIDE (16 Questions)
  // ========================================

  eye_problems_q1: {
    id: 'eye_problems_q1',
    question: 'Do you have swollen, red and/or tender (that is normal touch feels painful) eyelid with tears coming out of your eye?',
    yesNext: 'eye_problems_q9',
    noNext: 'eye_problems_q2',
  },

  eye_problems_q2: {
    id: 'eye_problems_q2',
    question: 'Have you recently hurt your eye, or noticed any loss of vision?',
    yesNext: 'eye_problems_emergency',
    noNext: 'eye_problems_q3',
  },

  eye_problems_emergency: {
    id: 'eye_problems_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Serious Eye Problem',
    selfCare: [
      'EMERGENCY: Call your doctor right away or go to the nearest emergency room',
    ],
    seekHelp: [
      'Your problem may be a serious and urgent problem, such as a RETINAL DETACHMENT',
    ],
  },

  eye_problems_q3: {
    id: 'eye_problems_q3',
    question: 'Do you see less clearly or halos around lights?',
    yesNext: 'eye_problems_glaucoma',
    noNext: 'eye_problems_q4',
  },

  eye_problems_glaucoma: {
    id: 'eye_problems_glaucoma',
    question: '',
    diagnosis: 'URGENT: Possible Glaucoma',
    selfCare: [
      'URGENT: Promptly call your doctor',
      'If you have pain or loss of vision, seek help right away',
    ],
    seekHelp: [
      'Your symptoms may be from GLAUCOMA',
      'An abnormal pressure in the eye that can cause permanent damage or blindness',
    ],
    recommendProviders: true,
  },

  eye_problems_q4: {
    id: 'eye_problems_q4',
    question: 'Do you have a change in your vision with pain in the temple?',
    yesNext: 'eye_problems_temporal_arteritis',
    noNext: 'eye_problems_q5',
  },

  eye_problems_temporal_arteritis: {
    id: 'eye_problems_temporal_arteritis',
    question: '',
    diagnosis: 'Possible Temporal Arteritis',
    selfCare: [
      'Promptly make an appointment to see your doctor',
    ],
    seekHelp: [
      'This may be from an inflammatory condition called TEMPORAL ARTERITIS',
    ],
    recommendProviders: true,
  },

  eye_problems_q5: {
    id: 'eye_problems_q5',
    question: 'Do you feel pressure behind your eyes or have thick nasal discharge?',
    yesNext: 'eye_problems_sinusitis',
    noNext: 'eye_problems_q6',
  },

  eye_problems_sinusitis: {
    id: 'eye_problems_sinusitis',
    question: '',
    diagnosis: 'Possible Sinusitis',
    selfCare: [
      'Use a cold or sinus medicine',
    ],
    seekHelp: [
      'SINUSITIS (infection of the sinuses) may be the cause of your pain',
      'If you do not improve or if you have constant fever or severe pain, see your doctor as soon as possible',
    ],
    recommendProducts: ['cold medicine', 'sinus medicine'],
    recommendProviders: true,
  },

  eye_problems_q6: {
    id: 'eye_problems_q6',
    question: 'Do you have a change in your vision and diabetes?',
    yesNext: 'eye_problems_diabetes',
    noNext: 'eye_problems_q7',
  },

  eye_problems_diabetes: {
    id: 'eye_problems_diabetes',
    question: '',
    diagnosis: 'Eye Problems Related to Diabetes',
    selfCare: [
      'Watch your blood sugar level carefully',
      'Consult your doctor',
    ],
    seekHelp: [
      'Your eye problems may be related to your diabetes',
    ],
    recommendProviders: true,
  },

  eye_problems_q7: {
    id: 'eye_problems_q7',
    question: 'Are you a child with eyes that appear crossed?',
    yesNext: 'eye_problems_strabismus',
    noNext: 'eye_problems_q8',
  },

  eye_problems_strabismus: {
    id: 'eye_problems_strabismus',
    question: '',
    diagnosis: 'Possible Strabismus (Crossed Eyes)',
    selfCare: [
      'See an eye specialist (ophthalmologist)',
    ],
    seekHelp: [
      'Crossed eyes, or STRABISMUS can occur when eye muscles become weak or there is loss or lack of vision in one eye',
    ],
    recommendProviders: true,
  },

  eye_problems_q8: {
    id: 'eye_problems_q8',
    question: 'Do you squint a lot or have problems reading?',
    yesNext: 'eye_problems_glasses',
    noNext: 'eye_problems_q9',
  },

  eye_problems_glasses: {
    id: 'eye_problems_glasses',
    question: '',
    diagnosis: 'May Need Glasses',
    selfCare: [
      'See an eye specialist (ophthalmologist) or optometrist',
    ],
    seekHelp: [
      'You may need new glasses',
    ],
    recommendProviders: true,
  },

  eye_problems_q9: {
    id: 'eye_problems_q9',
    question: 'Do you have a red, swollen and tender (that is normal touch feels painful) eye with fever?',
    yesNext: 'eye_problems_periorbital_cellulitis',
    noNext: 'eye_problems_q10',
  },

  eye_problems_periorbital_cellulitis: {
    id: 'eye_problems_periorbital_cellulitis',
    question: '',
    diagnosis: 'Possible Periorbital Cellulitis',
    selfCare: [
      'See your doctor right away',
    ],
    seekHelp: [
      'This may represent a serious infection in the eye called PERIORBITAL CELLULITIS',
    ],
    recommendProviders: true,
  },

  eye_problems_q10: {
    id: 'eye_problems_q10',
    question: 'Do you have a firm lump on your eyelid or "pimple" that is tender (that is normal touch feels painful) on the edge of your eyelid?',
    yesNext: 'eye_problems_sty',
    noNext: 'eye_problems_q11',
  },

  eye_problems_sty: {
    id: 'eye_problems_sty',
    question: '',
    diagnosis: 'Possible Chalazion or Hordeolum (Sty)',
    selfCare: [
      'Apply warm compresses',
      'Take mild analgesics',
      'Sties usually heal in five to seven days',
    ],
    seekHelp: [
      'This is probably either a CHALAZION or a HORDEOLUM; both are types of STY',
      'If the bump grows and does not go away, see your doctor',
      'If the redness spreads or swells quickly, seek help promptly',
    ],
    recommendProducts: ['warm compress', 'mild analgesics'],
    recommendProviders: true,
  },

  eye_problems_q11: {
    id: 'eye_problems_q11',
    question: 'Does your eye have any secretions or mucus with the white part being pink, red or itchy?',
    yesNext: 'eye_problems_conjunctivitis',
    noNext: 'eye_problems_q12',
  },

  eye_problems_conjunctivitis: {
    id: 'eye_problems_conjunctivitis',
    question: '',
    diagnosis: 'Possible Conjunctivitis (Pink Eye)',
    selfCare: [
      'Use cold or sinus medicines',
      'This is very contagious, so wash your hands often',
    ],
    seekHelp: [
      'Classic "PINK EYE," usually called CONJUNCTIVITIS, can be caused by a virus or bacteria',
      'If there is no improvement, you may have a more serious form of viral or bacterial conjunctivitis',
      'See your doctor promptly',
    ],
    recommendProducts: ['cold medicine'],
    recommendProviders: true,
  },

  eye_problems_q12: {
    id: 'eye_problems_q12',
    question: 'Do you have a poke or dust in the eye with tears coming out of your eye or feeling of something under your eyelid?',
    yesNext: 'eye_problems_cornea',
    noNext: 'eye_problems_q13',
  },

  eye_problems_cornea: {
    id: 'eye_problems_cornea',
    question: '',
    diagnosis: 'Possible Scratched Cornea or Foreign Particle',
    selfCare: [
      'Use an eyewash solution and an eye cup',
    ],
    seekHelp: [
      'This sensation may be from a SCRATCHED CORNEA or from a small particle under the lid',
      'If the sensation does not go away, see your doctor as soon as possible',
    ],
    recommendProducts: ['eyewash solution', 'eye cup'],
    recommendProviders: true,
  },

  eye_problems_q13: {
    id: 'eye_problems_q13',
    question: 'Have you noticed any loss of vision with pain in your eye?',
    yesNext: 'eye_problems_iritis',
    noNext: 'eye_problems_q14',
  },

  eye_problems_iritis: {
    id: 'eye_problems_iritis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Iritis',
    selfCare: [
      'EMERGENCY: See your doctor or an eye specialist right away',
    ],
    seekHelp: [
      'You may have a rare but serious condition called IRITIS',
    ],
  },

  eye_problems_q14: {
    id: 'eye_problems_q14',
    question: 'Do you have sore, redness or scaling at the edges of your eyelids?',
    yesNext: 'eye_problems_blepharitis',
    noNext: 'eye_problems_q15',
  },

  eye_problems_blepharitis: {
    id: 'eye_problems_blepharitis',
    question: '',
    diagnosis: 'Possible Blepharitis',
    selfCare: [
      'Wash your eye gently with an eyewash and washcloth',
    ],
    seekHelp: [
      'This chronic irritation is called BLEPHARITIS',
      'If the problem does not resolve, see your doctor',
    ],
    recommendProducts: ['eyewash'],
    recommendProviders: true,
  },

  eye_problems_q15: {
    id: 'eye_problems_q15',
    question: 'Do you wear contact lenses and feel pain in your eye?',
    yesNext: 'eye_problems_contact_lens',
    noNext: 'eye_problems_q16',
  },

  eye_problems_contact_lens: {
    id: 'eye_problems_contact_lens',
    question: '',
    diagnosis: 'Contact Lens Related Issue',
    selfCare: [
      'Remove your contact lenses',
    ],
    seekHelp: [
      'You may have an irritation from contact lens overuse or a more serious eye condition due to contact lens wear',
      'If the redness or irritation does not go away, see your eye care professional',
    ],
    recommendProviders: true,
  },

  eye_problems_q16: {
    id: 'eye_problems_q16',
    question: 'Do you have a bite-like swelling of your eyelid or swelling with itching near your eye?',
    yesNext: 'eye_problems_allergy',
    noNext: 'eye_problems_doctor',
  },

  eye_problems_allergy: {
    id: 'eye_problems_allergy',
    question: '',
    diagnosis: 'Possible Allergy or Insect Bite',
    selfCare: [
      'Use a cool compress',
      'Take an antihistamine',
    ],
    seekHelp: [
      'This swelling may be from an ALLERGY or an INSECT BITE',
      'See your doctor if the swelling does not get better or there is a fever',
    ],
    recommendProducts: ['cool compress', 'antihistamine'],
    recommendProviders: true,
  },

  eye_problems_doctor: {
    id: 'eye_problems_doctor',
    question: '',
    diagnosis: 'Eye Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please go to your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // EAR AND HEARING PROBLEMS GUIDE (20 Questions)
  // ========================================

  ear_hearing_q1: {
    id: 'ear_hearing_q1',
    question: 'Do you have a fever?',
    yesNext: 'ear_hearing_q2',
    noNext: 'ear_hearing_q6',
  },

  ear_hearing_q2: {
    id: 'ear_hearing_q2',
    question: 'Do you feel pain deep inside your ear?',
    yesNext: 'ear_hearing_otitis_media',
    noNext: 'ear_hearing_q3',
  },

  ear_hearing_otitis_media: {
    id: 'ear_hearing_otitis_media',
    question: '',
    diagnosis: 'Possible Otitis Media (Middle Ear Infection)',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have an infection of the middle ear, OTITIS MEDIA',
    ],
    recommendProviders: true,
  },

  ear_hearing_q3: {
    id: 'ear_hearing_q3',
    question: 'Does your ear canal have thick discharge that started after your ear pain?',
    yesNext: 'ear_hearing_ruptured_eardrum',
    noNext: 'ear_hearing_q4',
  },

  ear_hearing_ruptured_eardrum: {
    id: 'ear_hearing_ruptured_eardrum',
    question: '',
    diagnosis: 'Possible Ruptured Eardrum',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'The infection may have caused a RUPTURED EARDRUM',
    ],
    recommendProviders: true,
  },

  ear_hearing_q4: {
    id: 'ear_hearing_q4',
    question: 'Do you have ear canal discharge and outer ear and surrounding skin swelling and redness?',
    yesNext: 'ear_hearing_infected',
    noNext: 'ear_hearing_q5',
  },

  ear_hearing_infected: {
    id: 'ear_hearing_infected',
    question: '',
    diagnosis: 'URGENT: Serious Ear Infection',
    selfCare: [
      'URGENT: See your doctor right away',
    ],
    seekHelp: [
      'Your ear canal, outer ear and skin around your ear may be seriously INFECTED',
    ],
  },

  ear_hearing_q5: {
    id: 'ear_hearing_q5',
    question: 'Do you have pain or tenderness behind your ear?',
    yesNext: 'ear_hearing_mastoiditis',
    noNext: 'ear_hearing_q6',
  },

  ear_hearing_mastoiditis: {
    id: 'ear_hearing_mastoiditis',
    question: '',
    diagnosis: 'URGENT: Possible Mastoiditis or Enlarged Lymph Node',
    selfCare: [
      'URGENT: See your doctor right away',
    ],
    seekHelp: [
      'Your pain may be from an infected bone behind the ear, MASTOIDITIS, or from an ENLARGED LYMPH NODE',
    ],
  },

  ear_hearing_q6: {
    id: 'ear_hearing_q6',
    question: 'Do you have ear pain when you pull your ear or earlobe?',
    yesNext: 'ear_hearing_otitis_externa',
    noNext: 'ear_hearing_q7',
  },

  ear_hearing_otitis_externa: {
    id: 'ear_hearing_otitis_externa',
    question: '',
    diagnosis: 'Possible Otitis Externa (Swimmer\'s Ear)',
    selfCare: [
      'See your doctor',
      'You can prevent swimmer\'s ear by placing three to five drops of a half-alcohol, half-white-vinegar solution in the ear after swimming or taking showers',
    ],
    seekHelp: [
      'Your pain is probably from an infection of the canal, OTITIS EXTERNA (swimmer\'s ear)',
    ],
    recommendProviders: true,
  },

  ear_hearing_q7: {
    id: 'ear_hearing_q7',
    question: 'Does the front of your ear feel tender when pressed or opening your mouth makes a cracking sound at your jaw joint?',
    yesNext: 'ear_hearing_tmj',
    noNext: 'ear_hearing_q8',
  },

  ear_hearing_tmj: {
    id: 'ear_hearing_tmj',
    question: '',
    diagnosis: 'Possible Temporomandibular Joint (TMJ) Syndrome',
    selfCare: [
      'Use an anti-inflammatory medicine',
    ],
    seekHelp: [
      'TEMPOROMANDIBULAR JOINT (TMJ) SYNDROME (jaw-joint problems) may be the source of your pain',
      'If there is no improvement in a week or two, see your dentist or doctor',
      'If you are having severe pain or you cannot open your jaw, call right away',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  ear_hearing_q8: {
    id: 'ear_hearing_q8',
    question: 'Do you have cold or flu symptoms and feel fluid, pressure or stuffiness in your ear that do not clear when you cough, yawn or swallow?',
    yesNext: 'ear_hearing_blocked_tube',
    noNext: 'ear_hearing_q9',
  },

  ear_hearing_blocked_tube: {
    id: 'ear_hearing_blocked_tube',
    question: '',
    diagnosis: 'Possible Blocked Eustachian Tube',
    selfCare: [
      'Try an over-the-counter decongestant medicine for a few days',
    ],
    seekHelp: [
      'Your ear discomfort may be due to a BLOCKED EUSTACHIAN TUBE',
      'Colds and flu are common illnesses that lead to this condition',
      'If the pain is intense or does not resolve, see your doctor',
    ],
    recommendProducts: ['decongestant medicine'],
    recommendProviders: true,
  },

  ear_hearing_q9: {
    id: 'ear_hearing_q9',
    question: 'Do you have tooth pain when biting on the same side as your ear pain?',
    yesNext: 'ear_hearing_tooth',
    noNext: 'ear_hearing_q10',
  },

  ear_hearing_tooth: {
    id: 'ear_hearing_tooth',
    question: '',
    diagnosis: 'Tooth Problem Radiating to Ear',
    selfCare: [
      'Use some mild analgesics',
      'See your dentist if the pain continues or becomes severe',
    ],
    seekHelp: [
      'A tooth problem can radiate pain to the ear on the same side',
    ],
    recommendProducts: ['mild analgesics'],
    recommendProviders: true,
  },

  ear_hearing_q10: {
    id: 'ear_hearing_q10',
    question: 'Do you have ear pain that started after your travel in an airplane or your ear was hit or slapped?',
    yesNext: 'ear_hearing_ruptured_drum',
    noNext: 'ear_hearing_q11',
  },

  ear_hearing_ruptured_drum: {
    id: 'ear_hearing_ruptured_drum',
    question: '',
    diagnosis: 'Possible Ruptured Eardrum from Pressure',
    selfCare: [
      'Make an appointment with your doctor',
    ],
    seekHelp: [
      'You may have a RUPTURED EARDRUM because of the change in pressure',
    ],
    recommendProviders: true,
  },

  ear_hearing_q11: {
    id: 'ear_hearing_q11',
    question: 'Do you have a pimple in your ear canal?',
    yesNext: 'ear_hearing_pimple',
    noNext: 'ear_hearing_q12',
  },

  ear_hearing_pimple: {
    id: 'ear_hearing_pimple',
    question: '',
    diagnosis: 'Small Infection in Ear Canal',
    selfCare: [
      'Use a mild analgesic',
      'Warm compresses sometimes will help',
      'This infection will usually subside by itself in two to five days',
    ],
    seekHelp: [
      'A small INFECTION in the ear canal may be the cause',
      'See your doctor if the pain becomes severe or if redness and warmth spread into the ear',
    ],
    recommendProducts: ['mild analgesic', 'warm compress'],
    recommendProviders: true,
  },

  ear_hearing_q12: {
    id: 'ear_hearing_q12',
    question: 'Do you have hearing loss in one or both ears?',
    yesNext: 'ear_hearing_q13',
    noNext: 'ear_hearing_q17',
  },

  ear_hearing_q13: {
    id: 'ear_hearing_q13',
    question: 'Have you been around very loud sounds?',
    yesNext: 'ear_hearing_occupational',
    noNext: 'ear_hearing_q14',
  },

  ear_hearing_occupational: {
    id: 'ear_hearing_occupational',
    question: '',
    diagnosis: 'Occupational Hearing Loss',
    selfCare: [
      'Wear ear-protecting muffs or plugs to safeguard your hearing',
      'See your doctor to determine the extent of your loss',
    ],
    seekHelp: [
      'Your hearing loss may be OCCUPATIONAL',
      'Ear protection is the best way to prevent hearing loss from work or recreation',
      'Once the loss has occurred it cannot be reversed',
    ],
    recommendProducts: ['ear protection'],
    recommendProviders: true,
  },

  ear_hearing_q14: {
    id: 'ear_hearing_q14',
    question: 'Have you ever had a buildup of earwax that blocked your ear?',
    yesNext: 'ear_hearing_ceruminosis',
    noNext: 'ear_hearing_q15',
  },

  ear_hearing_ceruminosis: {
    id: 'ear_hearing_ceruminosis',
    question: '',
    diagnosis: 'Possible Earwax Blockage (Ceruminosis)',
    selfCare: [
      'Let your doctor check your ears',
      'If you have had earwax blockage before, attempt to clear the wax with an earwax removal kit available from your pharmacy',
    ],
    seekHelp: [
      'Earwax blockage, called CERUMINOSIS, can cause hearing loss in one or both ears',
    ],
    recommendProducts: ['earwax removal kit'],
    recommendProviders: true,
  },

  ear_hearing_q15: {
    id: 'ear_hearing_q15',
    question: 'Did your loss of hearing slowly worsen as you got older?',
    yesNext: 'ear_hearing_aging',
    noNext: 'ear_hearing_q16',
  },

  ear_hearing_aging: {
    id: 'ear_hearing_aging',
    question: '',
    diagnosis: 'Possible Otosclerosis or Age-Related Hearing Loss',
    selfCare: [
      'Contact your doctor to have an exam of your ears and a hearing test',
      'You may benefit from a hearing aid',
    ],
    seekHelp: [
      'You may have OTOSCLEROSIS, or hearing loss related to aging and other factors',
    ],
    recommendProviders: true,
  },

  ear_hearing_q16: {
    id: 'ear_hearing_q16',
    question: 'Do you have gradual loss of hearing in only one of your ears?',
    yesNext: 'ear_hearing_neuroma',
    noNext: 'ear_hearing_doctor_1',
  },

  ear_hearing_neuroma: {
    id: 'ear_hearing_neuroma',
    question: '',
    diagnosis: 'Possible Acoustic Neuroma',
    selfCare: [
      'Make an appointment to see your doctor',
    ],
    seekHelp: [
      'You may have an ACOUSTIC NEUROMA, a tumor on the hearing nerve',
    ],
    recommendProviders: true,
  },

  ear_hearing_doctor_1: {
    id: 'ear_hearing_doctor_1',
    question: '',
    diagnosis: 'Hearing Loss - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  ear_hearing_q17: {
    id: 'ear_hearing_q17',
    question: 'Do you have a ringing in one or both of your ears?',
    yesNext: 'ear_hearing_q18',
    noNext: 'ear_hearing_q20',
  },

  ear_hearing_q18: {
    id: 'ear_hearing_q18',
    question: 'Do you have episodes of nausea, vomiting or dizziness with ringing and loss of hearing in one of your ears?',
    yesNext: 'ear_hearing_menieres',
    noNext: 'ear_hearing_q19',
  },

  ear_hearing_menieres: {
    id: 'ear_hearing_menieres',
    question: '',
    diagnosis: 'Possible Meniere\'s Disease or Tumor',
    selfCare: [
      'Make an appointment to see your doctor',
    ],
    seekHelp: [
      'You may have MENIERE\'S DISEASE or a more serious TUMOR on the hearing nerve',
    ],
    recommendProviders: true,
  },

  ear_hearing_q19: {
    id: 'ear_hearing_q19',
    question: 'Are you taking any medications?',
    yesNext: 'ear_hearing_medication',
    noNext: 'ear_hearing_q20',
  },

  ear_hearing_medication: {
    id: 'ear_hearing_medication',
    question: '',
    diagnosis: 'Medication-Related Hearing Problem',
    selfCare: [
      'Discuss with your doctor the possibility of a medicine causing your hearing problem',
    ],
    seekHelp: [
      'A few medicines can cause hearing problems such as ringing',
    ],
    recommendProviders: true,
  },

  ear_hearing_q20: {
    id: 'ear_hearing_q20',
    question: 'Do you have pain, cold symptoms or a feeling of fluid inside your ear?',
    yesNext: 'ear_hearing_serous_otitis',
    noNext: 'ear_hearing_doctor_2',
  },

  ear_hearing_serous_otitis: {
    id: 'ear_hearing_serous_otitis',
    question: '',
    diagnosis: 'Possible Serous Otitis Media or Cold/Flu',
    selfCare: [
      'Yawning may "pop" the pressure differences in the ear',
      'Use cold medicine for five to seven days',
    ],
    seekHelp: [
      'This may be due to a cold, flu, allergies or a more chronic condition, SEROUS OTITIS MEDIA, in which fluid builds up in the middle ear',
      'If there is no change, if you have a constant fever or if your pain is severe, contact your doctor',
    ],
    recommendProducts: ['cold medicine'],
    recommendProviders: true,
  },

  ear_hearing_doctor_2: {
    id: 'ear_hearing_doctor_2',
    question: '',
    diagnosis: 'Ear/Hearing Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // MOUTH PROBLEMS GUIDE (23 Questions)
  // ========================================

  mouth_problems_q1: {
    id: 'mouth_problems_q1',
    question: 'Are you or the person a child?',
    yesNext: 'mouth_child_q15',
    noNext: 'mouth_adult_q2',
  },

  // ADULT MOUTH PROBLEMS
  mouth_adult_q2: {
    id: 'mouth_adult_q2',
    question: 'Do you have pain inside your mouth?',
    yesNext: 'mouth_adult_q7',
    noNext: 'mouth_adult_q3',
  },

  mouth_adult_q3: {
    id: 'mouth_adult_q3',
    question: 'Do you have a painless hard area on your tongue or on the inside of your mouth?',
    yesNext: 'mouth_adult_leukoplakia',
    noNext: 'mouth_adult_q4',
  },

  mouth_adult_leukoplakia: {
    id: 'mouth_adult_leukoplakia',
    question: '',
    diagnosis: 'Possible Leukoplakia (Precancerous Mass)',
    selfCare: [
      'See your doctor',
      'Refrain from using tobacco products to help prevent oral cancers',
    ],
    seekHelp: [
      'This lesion may be a precancerous mass called LEUKOPLAKIA, more common in those who use tobacco',
    ],
    recommendProviders: true,
  },

  mouth_adult_q4: {
    id: 'mouth_adult_q4',
    question: 'Do you have a painless lump on the inside of your lip, the outer part of your lower lip, or below the corners of your mouth?',
    yesNext: 'mouth_adult_squamous',
    noNext: 'mouth_adult_q5',
  },

  mouth_adult_squamous: {
    id: 'mouth_adult_squamous',
    question: '',
    diagnosis: 'Possible Squamous Cell Skin Cancer',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'This lesion may be SQUAMOUS CELL SKIN cancer',
    ],
    recommendProviders: true,
  },

  mouth_adult_q5: {
    id: 'mouth_adult_q5',
    question: 'Do you have a painless mass or lump that is getting bigger on your tongue?',
    yesNext: 'mouth_adult_mass',
    noNext: 'mouth_adult_q6',
  },

  mouth_adult_mass: {
    id: 'mouth_adult_mass',
    question: '',
    diagnosis: 'Possible Cancerous Growth or Mucocele',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'A growing, fleshy mass can be CANCEROUS',
      'A bluish bump can be a noncancerous collection of mucus called a MUCOCELE',
    ],
    recommendProviders: true,
  },

  mouth_adult_q6: {
    id: 'mouth_adult_q6',
    question: 'Does the area under your tongue or the inside of your cheek swollen, especially after eating?',
    yesNext: 'mouth_adult_salivary',
    noNext: 'mouth_adult_q7',
  },

  mouth_adult_salivary: {
    id: 'mouth_adult_salivary',
    question: '',
    diagnosis: 'Possible Salivary Duct Stone',
    selfCare: [
      'If the swelling does not go away within a few days or if there is redness and tenderness consult your doctor promptly',
    ],
    seekHelp: [
      'You could have a blockage in a salivary duct, possibly caused by a SALIVARY DUCT STONE',
    ],
    recommendProviders: true,
  },

  mouth_adult_q7: {
    id: 'mouth_adult_q7',
    question: 'Do you have sores that are open on your tongue, lips, sides or back of your mouth?',
    yesNext: 'mouth_adult_canker',
    noNext: 'mouth_adult_q8',
  },

  mouth_adult_canker: {
    id: 'mouth_adult_canker',
    question: '',
    diagnosis: 'Canker Sores',
    selfCare: [
      'Use an anesthetic spray or an oral medicine such as an analgesic',
      'These sores usually heal in seven to 14 days',
    ],
    seekHelp: [
      'These sores are called CANKER SORES',
      'They usually occur by themselves or with other viral illnesses',
      'If the sores become numerous or if the pain is severe, see your doctor',
    ],
    recommendProducts: ['anesthetic spray', 'oral analgesic'],
    recommendProviders: true,
  },

  mouth_adult_q8: {
    id: 'mouth_adult_q8',
    question: 'Do you have a red-coloured crusted sore on your lip?',
    yesNext: 'mouth_adult_cold_sore',
    noNext: 'mouth_adult_q9',
  },

  mouth_adult_cold_sore: {
    id: 'mouth_adult_cold_sore',
    question: '',
    diagnosis: 'Cold Sore (Herpes Virus)',
    selfCare: [
      'Analgesic medicines and ointments can help relieve the discomfort',
    ],
    seekHelp: [
      'This could be a COLD SORE, caused by a type of herpes virus',
    ],
    recommendProducts: ['analgesic ointment'],
    recommendProviders: true,
  },

  mouth_adult_q9: {
    id: 'mouth_adult_q9',
    question: 'Do you have redness and swelling on your lips or tongue?',
    yesNext: 'mouth_adult_allergic',
    noNext: 'mouth_adult_q10',
  },

  mouth_adult_allergic: {
    id: 'mouth_adult_allergic',
    question: '',
    diagnosis: 'URGENT: Possible Allergic Reaction',
    selfCare: [
      'URGENT: Contact your doctor or go to the nearest emergency room if you have any trouble breathing',
      'An antihistamine may help relieve allergy symptoms',
    ],
    seekHelp: [
      'This may be an ALLERGIC REACTION to a MEDICINE or a reaction to a VIRUS or other ALLERGEN',
    ],
    recommendProducts: ['antihistamine'],
  },

  mouth_adult_q10: {
    id: 'mouth_adult_q10',
    question: 'Do you have red, swollen gums?',
    yesNext: 'mouth_adult_gingivitis',
    noNext: 'mouth_adult_q11',
  },

  mouth_adult_gingivitis: {
    id: 'mouth_adult_gingivitis',
    question: '',
    diagnosis: 'Possible Gingivitis or Trench Mouth',
    selfCare: [
      'See your dentist or doctor',
      'Regular brushing and flossing may prevent these problems',
    ],
    seekHelp: [
      'You may have GINGIVITIS or TRENCH MOUTH',
    ],
    recommendProviders: true,
  },

  mouth_adult_q11: {
    id: 'mouth_adult_q11',
    question: 'Does your tongue or the sides or back of your mouth have white patches?',
    yesNext: 'mouth_adult_candidiasis',
    noNext: 'mouth_adult_q12',
  },

  mouth_adult_candidiasis: {
    id: 'mouth_adult_candidiasis',
    question: '',
    diagnosis: 'Possible Candidiasis (Oral Thrush)',
    selfCare: [
      'This infection could be from a more serious illness and should be checked by your doctor',
    ],
    seekHelp: [
      'This is likely to be a yeast infection of the mouth, CANDIDIASIS (ORAL THRUSH)',
    ],
    recommendProviders: true,
  },

  mouth_adult_q12: {
    id: 'mouth_adult_q12',
    question: 'Do you wear dentures that irritate the inside of your mouth or rub against your gums?',
    yesNext: 'mouth_adult_dentures',
    noNext: 'mouth_adult_q13',
  },

  mouth_adult_dentures: {
    id: 'mouth_adult_dentures',
    question: '',
    diagnosis: 'Misfitting Dentures',
    selfCare: [
      'Check with your dentist',
    ],
    seekHelp: [
      'MISFITTING DENTURES can cause mouth pain',
    ],
    recommendProviders: true,
  },

  mouth_adult_q13: {
    id: 'mouth_adult_q13',
    question: 'Do you have redness, swelling or tenderness around your tooth?',
    yesNext: 'mouth_adult_dental_caries',
    noNext: 'mouth_adult_q14',
  },

  mouth_adult_dental_caries: {
    id: 'mouth_adult_dental_caries',
    question: '',
    diagnosis: 'Possible Dental Infection or Cavity',
    selfCare: [
      'Check with your dentist',
      'Regular brushing and flossing may prevent these problems',
      'Use a soothing ointment on these',
    ],
    seekHelp: [
      'You may have an infection in or around one of your teeth, possibly due to a cavity or DENTAL CARIES',
    ],
    recommendProviders: true,
  },

  mouth_adult_q14: {
    id: 'mouth_adult_q14',
    question: 'Does the corners of your mouth have cracks or open sores?',
    yesNext: 'mouth_adult_vitamin',
    noNext: 'mouth_adult_doctor',
  },

  mouth_adult_vitamin: {
    id: 'mouth_adult_vitamin',
    question: '',
    diagnosis: 'Possible Vitamin Deficiency or Chapped Lips',
    selfCare: [
      'Take riboflavin and/or a multivitamin if you think your diet is not adequate',
      'Use a soothing ointment on cracked areas',
    ],
    seekHelp: [
      'These tender sores may result from a vitamin deficiency or from chapped lips',
    ],
    recommendProducts: ['riboflavin', 'multivitamin', 'soothing ointment'],
    recommendProviders: true,
  },

  mouth_adult_doctor: {
    id: 'mouth_adult_doctor',
    question: '',
    diagnosis: 'Mouth Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // CHILD MOUTH PROBLEMS
  mouth_child_q15: {
    id: 'mouth_child_q15',
    question: 'Does the child have a fever?',
    yesNext: 'mouth_child_q16',
    noNext: 'mouth_child_q19',
  },

  mouth_child_q16: {
    id: 'mouth_child_q16',
    question: 'Does the child have fever that comes and goes with saliva flowing out of the child\'s mouth without control?',
    yesNext: 'mouth_child_teething',
    noNext: 'mouth_child_q17',
  },

  mouth_child_teething: {
    id: 'mouth_child_teething',
    question: '',
    diagnosis: 'Teething',
    selfCare: [
      'Use medicines for teething',
      'Use acetaminophen for discomfort',
      'Use cool teething rings for gnawing',
    ],
    seekHelp: [
      'These are symptoms of TEETHING',
      'See your doctor if you suspect an ear infection',
    ],
    recommendProducts: ['teething medicine', 'acetaminophen', 'teething rings'],
    recommendProviders: true,
  },

  mouth_child_q17: {
    id: 'mouth_child_q17',
    question: 'Does the child have cold or flu symptoms such as fever, chills, aches, runny nose, sore throat or cough?',
    yesNext: 'mouth_child_viral',
    noNext: 'mouth_child_q18',
  },

  mouth_child_viral: {
    id: 'mouth_child_viral',
    question: '',
    diagnosis: 'Viral Illness',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'Rarely, the mouth may become red, swollen and sore with a VIRAL ILLNESS',
    ],
    recommendProviders: true,
  },

  mouth_child_q18: {
    id: 'mouth_child_q18',
    question: 'Does the child have a sore throat and fever?',
    yesNext: 'mouth_child_strep',
    noNext: 'mouth_child_q19',
  },

  mouth_child_strep: {
    id: 'mouth_child_strep',
    question: '',
    diagnosis: 'Possible Strep Throat or Viral Reaction',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'A STREP THROAT or a REACTION TO A VIRAL ILLNESS can cause the mouth to become inflamed and sore',
    ],
    recommendProviders: true,
  },

  mouth_child_q19: {
    id: 'mouth_child_q19',
    question: 'Does the child have swelling or sore on the tongue with or without a fever?',
    yesNext: 'mouth_child_tongue',
    noNext: 'mouth_child_q20',
  },

  mouth_child_tongue: {
    id: 'mouth_child_tongue',
    question: '',
    diagnosis: 'Swollen or Tender Tongue',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'A swollen or tender tongue can be from a DRUG REACTION or possibly from an INFECTION',
    ],
    recommendProviders: true,
  },

  mouth_child_q20: {
    id: 'mouth_child_q20',
    question: 'Does the inside of the child\'s mouth or the tongue or lips have open sores?',
    yesNext: 'mouth_child_canker',
    noNext: 'mouth_child_q21',
  },

  mouth_child_canker: {
    id: 'mouth_child_canker',
    question: '',
    diagnosis: 'Possible Canker Sores',
    selfCare: [
      'Oral sprays or lozenges to numb the pain are commonly used',
    ],
    seekHelp: [
      'These may be CANKER SORES',
      'They may be caused by viral infections',
      'If the sores become numerous or very tender, see your doctor',
    ],
    recommendProducts: ['oral spray', 'lozenges'],
    recommendProviders: true,
  },

  mouth_child_q21: {
    id: 'mouth_child_q21',
    question: 'Does the child have a bluish swelling or sore on the lips, gums or tongue?',
    yesNext: 'mouth_child_mucocele',
    noNext: 'mouth_child_q22',
  },

  mouth_child_mucocele: {
    id: 'mouth_child_mucocele',
    question: '',
    diagnosis: 'Possible Mucocele',
    selfCare: [
      'See your doctor or dentist',
    ],
    seekHelp: [
      'These are often benign collections of mucus under the skin called MUCOCELES',
      'These are usually small, about the size of a pea or smaller',
    ],
    recommendProviders: true,
  },

  mouth_child_q22: {
    id: 'mouth_child_q22',
    question: 'Does the lip of the child have a painful, tan-colored crusted sore that started as one or more blisters?',
    yesNext: 'mouth_child_cold_sore',
    noNext: 'mouth_child_q23',
  },

  mouth_child_cold_sore: {
    id: 'mouth_child_cold_sore',
    question: '',
    diagnosis: 'Viral Cold Sores (Herpes)',
    selfCare: [
      'Use cold-sore gels or ointments for comfort',
    ],
    seekHelp: [
      'These are likely to be viral COLD SORES, caused by the herpes virus',
      'These may look like impetigo, so have your doctor check this sore if you are unsure of its cause',
      'Your doctor may suggest prescription medicine for recurrent episodes',
    ],
    recommendProducts: ['cold-sore gel', 'cold-sore ointment'],
    recommendProviders: true,
  },

  mouth_child_q23: {
    id: 'mouth_child_q23',
    question: 'Does the child have a lip deformity or mouth problem since birth?',
    yesNext: 'mouth_child_deformity',
    noNext: 'mouth_child_doctor',
  },

  mouth_child_deformity: {
    id: 'mouth_child_deformity',
    question: '',
    diagnosis: 'Congenital Mouth/Lip Deformity',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'There are a few benign and common deformities, such as TORUS PALATINUS, in which there is a lump in the roof of the mouth',
      'Other deformities, such as CLEFT PALATE, may need surgical repair',
    ],
    recommendProviders: true,
  },

  mouth_child_doctor: {
    id: 'mouth_child_doctor',
    question: '',
    diagnosis: 'Child Mouth Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // TOOTH PROBLEMS GUIDE (7 Questions)
  // ========================================

  tooth_problems_q1: {
    id: 'tooth_problems_q1',
    question: 'Do you have pain that is specific to one of your teeth?',
    yesNext: 'tooth_problems_q2',
    noNext: 'tooth_problems_q5',
  },

  tooth_problems_q2: {
    id: 'tooth_problems_q2',
    question: 'Did you have an injury that caused your tooth to fall out?',
    yesNext: 'tooth_problems_emergency',
    noNext: 'tooth_problems_q3',
  },

  tooth_problems_emergency: {
    id: 'tooth_problems_emergency',
    question: '',
    diagnosis: 'DENTAL EMERGENCY: Tooth Loss',
    selfCare: [
      'Keep the tooth moist',
      'It is best to keep the tooth in your mouth until you get to the dentist or emergency room',
    ],
    seekHelp: [
      'You have TOOTH LOSS - DENTAL EMERGENCY',
    ],
  },

  tooth_problems_q3: {
    id: 'tooth_problems_q3',
    question: 'Do you have a tooth that is chipped or broken, or loose in its socket?',
    yesNext: 'tooth_problems_fractured',
    noNext: 'tooth_problems_q4',
  },

  tooth_problems_fractured: {
    id: 'tooth_problems_fractured',
    question: '',
    diagnosis: 'Fractured, Cracked, or Loose Tooth',
    selfCare: [
      'Save any pieces of the tooth',
      'Wrap them in a cool, moist cloth',
      'Make arrangements to see your dentist as soon as possible',
    ],
    seekHelp: [
      'Your pain may be from a fractured, cracked or loose tooth',
    ],
    recommendProviders: true,
  },

  tooth_problems_q4: {
    id: 'tooth_problems_q4',
    question: 'Do you have tooth pain when you eat cold foods or liquids, or whenever you chew?',
    yesNext: 'tooth_problems_cavity',
    noNext: 'tooth_problems_q5',
  },

  tooth_problems_cavity: {
    id: 'tooth_problems_cavity',
    question: '',
    diagnosis: 'Possible Cavity',
    selfCare: [
      'See your dentist',
      'Proper brushing and flossing along with fluoride rinses and coatings, as suggested by your dentist, may prevent tooth decay',
    ],
    seekHelp: [
      'Your pain may be from a CAVITY',
    ],
    recommendProviders: true,
  },

  tooth_problems_q5: {
    id: 'tooth_problems_q5',
    question: 'Do you have red or swollen gum or face around one of your teeth?',
    yesNext: 'tooth_problems_abscess',
    noNext: 'tooth_problems_q6',
  },

  tooth_problems_abscess: {
    id: 'tooth_problems_abscess',
    question: '',
    diagnosis: 'URGENT: Possible Dental Abscess or Infection',
    selfCare: [
      'URGENT: See your dentist promptly',
    ],
    seekHelp: [
      'This may represent a dental ABSCESS or an INFECTION in the tooth, gums or other tissues',
    ],
  },

  tooth_problems_q6: {
    id: 'tooth_problems_q6',
    question: 'Do you have swelling and redness in large areas of your gums, or peeling of the skin inside your mouth?',
    yesNext: 'tooth_problems_gum_infection',
    noNext: 'tooth_problems_q7',
  },

  tooth_problems_gum_infection: {
    id: 'tooth_problems_gum_infection',
    question: '',
    diagnosis: 'Gum Infection',
    selfCare: [
      'Consult your dentist or doctor right away',
    ],
    seekHelp: [
      'These symptoms represent infections such as TRENCH MOUTH, GINGIVITIS or PERIODONTITIS',
    ],
    recommendProviders: true,
  },

  tooth_problems_q7: {
    id: 'tooth_problems_q7',
    question: 'Do you have a cracking sound when you bite or headaches and pain near your ear?',
    yesNext: 'tooth_problems_tmj',
    noNext: 'tooth_problems_doctor',
  },

  tooth_problems_tmj: {
    id: 'tooth_problems_tmj',
    question: '',
    diagnosis: 'Possible Temporomandibular Joint (TMJ) Syndrome',
    selfCare: [
      'Try relaxing your jaw when you are tense or nervous',
      'Stop chewing gum',
      'Try a mild anti-inflammatory medicine',
    ],
    seekHelp: [
      'Your pain may be from TEMPOROMANDIBULAR JOINT (TMJ) syndrome',
      'If you do not get better, see your dentist',
      'If you are having severe pain or you cannot open your jaw, call right away',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  tooth_problems_doctor: {
    id: 'tooth_problems_doctor',
    question: '',
    diagnosis: 'Tooth Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // NECK PROBLEMS GUIDE (18 Questions)
  // ========================================

  neck_problems_q1: {
    id: 'neck_problems_q1',
    question: 'Do you have neck pain?',
    yesNext: 'neck_problems_q2',
    noNext: 'neck_problems_q9',
  },

  neck_problems_q2: {
    id: 'neck_problems_q2',
    question: 'Have you had an accident that involved your neck?',
    yesNext: 'neck_problems_q3',
    noNext: 'neck_problems_q5',
  },

  neck_problems_q3: {
    id: 'neck_problems_q3',
    question: 'Do you have numbness or pain in your arms or legs?',
    yesNext: 'neck_problems_spinal_cord',
    noNext: 'neck_problems_q4',
  },

  neck_problems_spinal_cord: {
    id: 'neck_problems_spinal_cord',
    question: '',
    diagnosis: 'URGENT: Possible Spinal Cord Injury',
    selfCare: [
      'URGENT: If you have these symptoms right after the accident, go to the emergency room',
      'If the doctor diagnoses your problem as muscle spasm, use analgesics and apply heat to the sore area as recommended by the doctor',
    ],
    seekHelp: [
      'This may be simple MUSCLE SPASM from the accident, but it also may be injury to the SPINAL CORD',
    ],
    recommendProducts: ['analgesics'],
  },

  neck_problems_q4: {
    id: 'neck_problems_q4',
    question: 'Do you have neck pain that started slowly over a few hours or days after you had the accident?',
    yesNext: 'neck_problems_muscle_spasm',
    noNext: 'neck_problems_q5',
  },

  neck_problems_muscle_spasm: {
    id: 'neck_problems_muscle_spasm',
    question: '',
    diagnosis: 'Muscle Aches and Spasms',
    selfCare: [
      'Check with your doctor',
      'Take anti-inflammatory medicines for comfort',
      'Apply heat to the sore area',
    ],
    seekHelp: [
      'MUSCLE ACHES and SPASMS usually develop minutes to hours after the accident',
    ],
    recommendProducts: ['anti-inflammatory medicines'],
    recommendProviders: true,
  },

  neck_problems_q5: {
    id: 'neck_problems_q5',
    question: 'Do you have stiff neck, fever, vomiting, and do normal lights hurt your eyes?',
    yesNext: 'neck_problems_meningitis',
    noNext: 'neck_problems_q6',
  },

  neck_problems_meningitis: {
    id: 'neck_problems_meningitis',
    question: '',
    diagnosis: 'EMERGENCY: Possible Meningitis',
    selfCare: [
      'EMERGENCY: If your symptoms are severe or came on rapidly, contact your doctor or go to the emergency room right away',
    ],
    seekHelp: [
      'Your symptoms may be from a simple viral illness or from MENINGITIS, a more serious infection around the brain',
    ],
  },

  neck_problems_q6: {
    id: 'neck_problems_q6',
    question: 'Do you have numbness or throbbing aches in your arm and shoulder?',
    yesNext: 'neck_problems_herniated_disk',
    noNext: 'neck_problems_q7',
  },

  neck_problems_herniated_disk: {
    id: 'neck_problems_herniated_disk',
    question: '',
    diagnosis: 'Possible Herniated Cervical Disk or Muscle Spasm',
    selfCare: [
      'Treat yourself with analgesics and heat',
    ],
    seekHelp: [
      'Your symptoms may be from a HERNIATED CERVICAL DISK, a protrusion of the center portion of the spine that is pressing against a nerve',
      'It may also be from simple MUSCLE SPASM',
      'If your symptoms come on suddenly, seek medical attention as soon as possible',
    ],
    recommendProducts: ['analgesics'],
    recommendProviders: true,
  },

  neck_problems_q7: {
    id: 'neck_problems_q7',
    question: 'Do you have a stiff neck when you wake up from your sleep?',
    yesNext: 'neck_problems_stiff',
    noNext: 'neck_problems_q8',
  },

  neck_problems_stiff: {
    id: 'neck_problems_stiff',
    question: '',
    diagnosis: 'Possible Muscle Spasm, Rheumatoid Arthritis, or Fibromyalgia',
    selfCare: [
      'Use heat and anti-inflammatory medicines',
    ],
    seekHelp: [
      'Your pain is probably from simple MUSCLE SPASM, RHEUMATOID ARTHRITIS or FIBROMYALGIA',
      'If no improvement comes with these treatments, contact your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicines'],
    recommendProviders: true,
  },

  neck_problems_q8: {
    id: 'neck_problems_q8',
    question: 'Have you had a whiplash injury (a neck injury caused by a rapid, forceful back-and-forth "whip-like" movement) in the past or stiffness in your hands, knees, hips, or other joints?',
    yesNext: 'neck_problems_arthritis',
    noNext: 'neck_problems_pain_doctor',
  },

  neck_problems_arthritis: {
    id: 'neck_problems_arthritis',
    question: '',
    diagnosis: 'Possible Degenerative Cervical Arthritis',
    selfCare: [
      'Use an anti-inflammatory medicine',
    ],
    seekHelp: [
      'Your pain may be from DEGENERATIVE CERVICAL ARTHRITIS, bony changes in the neck portion of the spine',
      'If this does not help, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  neck_problems_pain_doctor: {
    id: 'neck_problems_pain_doctor',
    question: '',
    diagnosis: 'Neck Pain - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  neck_problems_q9: {
    id: 'neck_problems_q9',
    question: 'Do you have neck swelling?',
    yesNext: 'neck_problems_q10',
    noNext: 'neck_problems_final_doctor',
  },

  neck_problems_q10: {
    id: 'neck_problems_q10',
    question: 'Do you have lumps on both sides of your neck?',
    yesNext: 'neck_problems_q11',
    noNext: 'neck_problems_q13',
  },

  neck_problems_q11: {
    id: 'neck_problems_q11',
    question: 'Do you have a fever, sore throat, cold or flu symptoms?',
    yesNext: 'neck_problems_lymph_infection',
    noNext: 'neck_problems_q12',
  },

  neck_problems_lymph_infection: {
    id: 'neck_problems_lymph_infection',
    question: '',
    diagnosis: 'Enlarged Lymph Nodes from Infection',
    selfCare: [
      'If these lumps do not decrease in two weeks, or if one becomes very large and tender, see your doctor as soon as possible',
    ],
    seekHelp: [
      'This is likely to be an ENLARGED LYMPH NODE caused by an infection of STREP, MONONUCLEOSIS or simple SORE THROAT',
    ],
    recommendProviders: true,
  },

  neck_problems_q12: {
    id: 'neck_problems_q12',
    question: 'Do you have lumps on your neck that have lasted for more than two weeks or growing bigger?',
    yesNext: 'neck_problems_lymph_cancer',
    noNext: 'neck_problems_q13',
  },

  neck_problems_lymph_cancer: {
    id: 'neck_problems_lymph_cancer',
    question: '',
    diagnosis: 'Possible Infected or Cancerous Lymph Nodes',
    selfCare: [
      'See your doctor as soon as possible',
    ],
    seekHelp: [
      'There is a chance these are INFECTED or even CANCEROUS LYMPH NODES',
    ],
    recommendProviders: true,
  },

  neck_problems_q13: {
    id: 'neck_problems_q13',
    question: 'Do you have a swelling on one or both sides of the back of your neck?',
    yesNext: 'neck_problems_q14',
    noNext: 'neck_problems_q16',
  },

  neck_problems_q14: {
    id: 'neck_problems_q14',
    question: 'Do you have a skin infection on your scalp?',
    yesNext: 'neck_problems_scalp_infection',
    noNext: 'neck_problems_q15',
  },

  neck_problems_scalp_infection: {
    id: 'neck_problems_scalp_infection',
    question: '',
    diagnosis: 'Lymph Nodes Reacting to Skin Infection',
    selfCare: [
      'Treat the infection with a topical antibiotic ointment',
    ],
    seekHelp: [
      'These swellings are probably lymph nodes reacting to the SKIN INFECTION',
      'If the lymph nodes do not shrink in two to three weeks, see your doctor',
    ],
    recommendProducts: ['topical antibiotic ointment'],
    recommendProviders: true,
  },

  neck_problems_q15: {
    id: 'neck_problems_q15',
    question: 'Do you have a fever or rash on your face?',
    yesNext: 'neck_problems_rubella',
    noNext: 'neck_problems_q16',
  },

  neck_problems_rubella: {
    id: 'neck_problems_rubella',
    question: '',
    diagnosis: 'Possible Viral Illness or German Measles',
    selfCare: [
      'Treat the symptoms for comfort',
    ],
    seekHelp: [
      'You may have a viral illness or, rarely, GERMAN MEASLES (RUBELLA)',
      'If you have a facial rash, check with your doctor',
      'German measles can harm unborn children and cause complications, such as pneumonia',
    ],
    recommendProviders: true,
  },

  neck_problems_q16: {
    id: 'neck_problems_q16',
    question: 'Is there swelling behind or over your jaw on one or both sides?',
    yesNext: 'neck_problems_mumps',
    noNext: 'neck_problems_q17',
  },

  neck_problems_mumps: {
    id: 'neck_problems_mumps',
    question: '',
    diagnosis: 'Possible Mumps',
    selfCare: [
      'Contact your doctor',
    ],
    seekHelp: [
      'This type of swelling may be from MUMPS',
    ],
    recommendProviders: true,
  },

  neck_problems_q17: {
    id: 'neck_problems_q17',
    question: 'Do you have a swelling under your chin or in the middle of your neck?',
    yesNext: 'neck_problems_thyroglossal',
    noNext: 'neck_problems_q18',
  },

  neck_problems_thyroglossal: {
    id: 'neck_problems_thyroglossal',
    question: '',
    diagnosis: 'Possible Thyroglossal Duct Cyst or Abscess',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have a THYROGLOSSAL DUCT cyst or abscess',
    ],
    recommendProviders: true,
  },

  neck_problems_q18: {
    id: 'neck_problems_q18',
    question: 'Do you have a soft swelling on the front part of your neck, between and above the collarbones?',
    yesNext: 'neck_problems_thyroid',
    noNext: 'neck_problems_swelling_doctor',
  },

  neck_problems_thyroid: {
    id: 'neck_problems_thyroid',
    question: '',
    diagnosis: 'Possible Enlarged Thyroid, Goiter, or Thyroiditis',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have an ENLARGED THYROID, a GOITER or THYROIDITIS, an inflammation of the thyroid',
    ],
    recommendProviders: true,
  },

  neck_problems_swelling_doctor: {
    id: 'neck_problems_swelling_doctor',
    question: '',
    diagnosis: 'Neck Swelling - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  neck_problems_final_doctor: {
    id: 'neck_problems_final_doctor',
    question: '',
    diagnosis: 'Neck Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  // ========================================
  // COUGH OR THROAT PROBLEMS GUIDE (17 Questions)
  // ========================================

  cough_throat_q1: {
    id: 'cough_throat_q1',
    question: 'Do you have fever and cough that is persistent or brings out mucus?',
    yesNext: 'cough_throat_bronchitis_pneumonia',
    noNext: 'cough_throat_q2',
  },

  cough_throat_bronchitis_pneumonia: {
    id: 'cough_throat_bronchitis_pneumonia',
    question: '',
    diagnosis: 'Possible Bronchitis, Pneumonia, or Post-Nasal Drip',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'These symptoms may be from BRONCHITIS or PNEUMONIA or POST-NASAL DRIP',
      'These illnesses need prescription treatments',
    ],
    recommendProviders: true,
  },

  cough_throat_q2: {
    id: 'cough_throat_q2',
    question: 'Did your cough start recently?',
    yesNext: 'cough_throat_q10',
    noNext: 'cough_throat_q3',
  },

  cough_throat_q3: {
    id: 'cough_throat_q3',
    question: 'Do you cough up mucus that is yellow, tan or green in colour?',
    yesNext: 'cough_throat_chronic_bronchitis',
    noNext: 'cough_throat_q4',
  },

  cough_throat_chronic_bronchitis: {
    id: 'cough_throat_chronic_bronchitis',
    question: '',
    diagnosis: 'Possible Bronchitis or Chronic Bronchitis',
    selfCare: [
      'See your doctor',
      'Over-the-counter cough medicines may help the cough, but they will not cure the problem',
    ],
    seekHelp: [
      'You may have an infection of the airways such as BRONCHITIS or CHRONIC BRONCHITIS',
      'If you have a fever and are very ill, you may have a more serious infection such as PNEUMONIA',
    ],
    recommendProducts: ['cough medicine'],
    recommendProviders: true,
  },

  cough_throat_q4: {
    id: 'cough_throat_q4',
    question: 'Does your cough come with wheezing and shortness of breath?',
    yesNext: 'cough_throat_asthma',
    noNext: 'cough_throat_q5',
  },

  cough_throat_asthma: {
    id: 'cough_throat_asthma',
    question: '',
    diagnosis: 'Possible Asthma',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'These symptoms suggest ASTHMA, a constriction of the airways',
      'Over-the-counter treatments for asthma are usually not strong enough to help',
      'Asthma can be dangerous and should be diagnosed and treated by your doctor',
    ],
    recommendProviders: true,
  },

  cough_throat_q5: {
    id: 'cough_throat_q5',
    question: 'Do you have a heart problem, swelling in your legs and/or shortness of breath?',
    yesNext: 'cough_throat_heart_failure',
    noNext: 'cough_throat_q6',
  },

  cough_throat_heart_failure: {
    id: 'cough_throat_heart_failure',
    question: '',
    diagnosis: 'Possible Heart Failure',
    selfCare: [
      'See your doctor',
      'If you are coughing up pink, frothy mucus, go directly to the nearest emergency room',
    ],
    seekHelp: [
      'Coughing can come from HEART FAILURE, especially when there is a buildup of fluid in the lungs',
    ],
    recommendProviders: true,
  },

  cough_throat_q6: {
    id: 'cough_throat_q6',
    question: 'Have you ever coughed up blood or mucus mixed with blood?',
    yesNext: 'cough_throat_q7',
    noNext: 'cough_throat_q10',
  },

  cough_throat_q7: {
    id: 'cough_throat_q7',
    question: 'Do you have fevers at night?',
    yesNext: 'cough_throat_tuberculosis',
    noNext: 'cough_throat_q8',
  },

  cough_throat_tuberculosis: {
    id: 'cough_throat_tuberculosis',
    question: '',
    diagnosis: 'Possible Tuberculosis or Other Infection',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'Blood in the sputum with night sweats or fevers may be caused by TUBERCULOSIS or other types of infections',
    ],
    recommendProviders: true,
  },

  cough_throat_q8: {
    id: 'cough_throat_q8',
    question: 'Are you losing weight without changing your diet or increasing physical activity (having unintentional weight loss)?',
    yesNext: 'cough_throat_cancer',
    noNext: 'cough_throat_q9',
  },

  cough_throat_cancer: {
    id: 'cough_throat_cancer',
    question: '',
    diagnosis: 'Possible Lung Cancer',
    selfCare: [
      'See your doctor right away',
    ],
    seekHelp: [
      'This may represent a serious illness such as LUNG CANCER',
    ],
    recommendProviders: true,
  },

  cough_throat_q9: {
    id: 'cough_throat_q9',
    question: 'Have you recently had a pain in your chest, swelling in your legs, or shortness of breath?',
    yesNext: 'cough_throat_pulmonary_embolism',
    noNext: 'cough_throat_blood_doctor',
  },

  cough_throat_pulmonary_embolism: {
    id: 'cough_throat_pulmonary_embolism',
    question: '',
    diagnosis: 'EMERGENCY: Possible Pulmonary Embolism',
    selfCare: [
      'EMERGENCY: If you think you have this problem, call or see your doctor right away',
    ],
    seekHelp: [
      'Bloody mucus with these symptoms may mean a clot has moved from your leg to your lungs',
      'This is called a PULMONARY EMBOLISM',
    ],
  },

  cough_throat_blood_doctor: {
    id: 'cough_throat_blood_doctor',
    question: '',
    diagnosis: 'Coughing Blood - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },

  cough_throat_q10: {
    id: 'cough_throat_q10',
    question: 'Did you inhale dust or other particles?',
    yesNext: 'cough_throat_irritation',
    noNext: 'cough_throat_q11',
  },

  cough_throat_irritation: {
    id: 'cough_throat_irritation',
    question: '',
    diagnosis: 'Airway Irritation',
    selfCare: [
      'If the coughing is severe or if you do not believe the particles or object have been cleared, see your doctor or go to the emergency room right away',
    ],
    seekHelp: [
      'IRRITATION OF THE AIRWAYS will cause profuse coughing to attempt to rid the airway of the object or irritation',
    ],
    recommendProviders: true,
  },

  cough_throat_q11: {
    id: 'cough_throat_q11',
    question: 'Do you cough up mucus?',
    yesNext: 'cough_throat_q12',
    noNext: 'cough_throat_q13',
  },

  cough_throat_q12: {
    id: 'cough_throat_q12',
    question: 'Do you have a fever?',
    yesNext: 'cough_throat_pneumonia_flu',
    noNext: 'cough_throat_cold',
  },

  cough_throat_pneumonia_flu: {
    id: 'cough_throat_pneumonia_flu',
    question: '',
    diagnosis: 'Possible Pneumonia, Walking Pneumonia, or Flu',
    selfCare: [
      'You should see your doctor, especially if your fever is high or prolonged',
    ],
    seekHelp: [
      'Your infection may be from PNEUMONIA, WALKING PNEUMONIA or FLU',
    ],
    recommendProviders: true,
  },

  cough_throat_cold: {
    id: 'cough_throat_cold',
    question: '',
    diagnosis: 'Possible Viral Cold',
    selfCare: [
      'Use cold and cough medicines',
    ],
    seekHelp: [
      'You may have a viral illness such as a COLD, especially if the mucus is clear to slightly yellow',
      'If you develop a fever or if the symptoms are prolonged, see your doctor',
    ],
    recommendProducts: ['cold medicine', 'cough medicine'],
    recommendProviders: true,
  },

  cough_throat_q13: {
    id: 'cough_throat_q13',
    question: 'Do you have wheezing?',
    yesNext: 'cough_throat_wheezing',
    noNext: 'cough_throat_q14',
  },

  cough_throat_wheezing: {
    id: 'cough_throat_wheezing',
    question: '',
    diagnosis: 'Wheezing - See Doctor',
    selfCare: [
      'See your doctor promptly',
    ],
    seekHelp: [
      'Wheezing can be a symptom of ASTHMA, a viral or bacterial INFECTION of the lungs, CONGESTIVE HEART FAILURE or a HELMINTH INFECTION (worms)',
      'Wheezing can lead to serious shortness of breath',
    ],
    recommendProviders: true,
  },

  cough_throat_q14: {
    id: 'cough_throat_q14',
    question: 'Do you cough up blood?',
    yesNext: 'cough_throat_blood_sputum',
    noNext: 'cough_throat_q15',
  },

  cough_throat_blood_sputum: {
    id: 'cough_throat_blood_sputum',
    question: '',
    diagnosis: 'Blood in Sputum - See Doctor',
    selfCare: [
      'If your nosebleed is severe, see your doctor right away',
    ],
    seekHelp: [
      'Blood in the sputum can come from a NOSEBLEED or from an INFECTION, IRRITATION or TUMOR of the lung',
      'Blood in the sputum is a serious problem that should be diagnosed by your doctor',
    ],
    recommendProviders: true,
  },

  cough_throat_q15: {
    id: 'cough_throat_q15',
    question: 'Are you having shortness of breath and coughing up pink mucus that is foamy with small bubbles?',
    yesNext: 'cough_throat_pulmonary_edema',
    noNext: 'cough_throat_q16',
  },

  cough_throat_pulmonary_edema: {
    id: 'cough_throat_pulmonary_edema',
    question: '',
    diagnosis: 'EMERGENCY: Possible Pulmonary Edema',
    selfCare: [
      'EMERGENCY: Go to the nearest emergency room right away',
    ],
    seekHelp: [
      'This is likely to be from a serious condition called PULMONARY EDEMA (fluid in the lungs)',
    ],
  },

  cough_throat_q16: {
    id: 'cough_throat_q16',
    question: 'Are you a child with a harsh barking cough?',
    yesNext: 'cough_throat_croup',
    noNext: 'cough_throat_q17',
  },

  cough_throat_croup: {
    id: 'cough_throat_croup',
    question: '',
    diagnosis: 'Possible Croup or Epiglottitis',
    selfCare: [
      'See your doctor right away if there is shortness of breath',
    ],
    seekHelp: [
      'A dry barking cough often means CROUP or, less commonly, EPIGLOTTITIS',
      'Croup and other respiratory infections may need treatment by your doctor',
    ],
    recommendProviders: true,
  },

  cough_throat_q17: {
    id: 'cough_throat_q17',
    question: 'Do your tonsils at the back of your throat have white patches?',
    yesNext: 'cough_throat_strep',
    noNext: 'cough_throat_doctor',
  },

  cough_throat_strep: {
    id: 'cough_throat_strep',
    question: '',
    diagnosis: 'Possible Strep Throat or Mononucleosis',
    selfCare: [
      'See your doctor',
    ],
    seekHelp: [
      'You may have STREP THROAT or MONONUCLEOSIS',
    ],
    recommendProviders: true,
  },

  cough_throat_doctor: {
    id: 'cough_throat_doctor',
    question: '',
    diagnosis: 'Cough/Throat Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
    ],
    recommendProviders: true,
  },
};
