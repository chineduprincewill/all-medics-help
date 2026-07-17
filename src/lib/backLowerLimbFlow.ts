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

export const backLowerLimbFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  'back-lower-limb': {
    id: 'back-lower-limb',
    question: 'Do you have back pain?',
    yesNext: 'back_start',
    noNext: 'back_lower_hip_check',
  },

  back_lower_hip_check: {
    id: 'back_lower_hip_check',
    question: 'Do you have hip problems?',
    yesNext: 'hip_start',
    noNext: 'back_lower_leg_check',
  },

  back_lower_leg_check: {
    id: 'back_lower_leg_check',
    question: 'Do you have leg problems?',
    yesNext: 'leg_start',
    noNext: 'back_lower_knee_check',
  },

  back_lower_knee_check: {
    id: 'back_lower_knee_check',
    question: 'Do you have knee problems?',
    yesNext: 'knee_start',
    noNext: 'back_lower_ankle_check',
  },

  back_lower_ankle_check: {
    id: 'back_lower_ankle_check',
    question: 'Do you have ankle problems?',
    yesNext: 'ankle_start',
    noNext: 'back_lower_foot_check',
  },

  back_lower_foot_check: {
    id: 'back_lower_foot_check',
    question: 'Do you have foot problems?',
    yesNext: 'foot_start',
    noNext: 'back_lower_no_match',
  },

  back_lower_no_match: {
    id: 'back_lower_no_match',
    question: '',
    diagnosis: 'No Specific Back/Lower Limb Problem Identified',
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

  // LOWER BACK PAIN GUIDE
  back_start: {
    id: 'back_start',
    question: 'Did your back pain start after you fell or lifted an object?',
    yesNext: 'back_leg_numbness_check',
    noNext: 'back_fever_check',
  },

  back_leg_numbness_check: {
    id: 'back_leg_numbness_check',
    question: 'Do you have any numbness or pain extending into your leg?',
    yesNext: 'back_weakness_check',
    noNext: 'back_bending_check',
  },

  back_weakness_check: {
    id: 'back_weakness_check',
    question: 'Do you have weakness in one of your legs or a sudden loss of bladder or bowel control?',
    yesNext: 'back_herniated_disk_emergency',
    noNext: 'back_bending_check',
  },

  back_herniated_disk_emergency: {
    id: 'back_herniated_disk_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Possible Herniated Disk',
    selfCare: [],
    seekHelp: [
      'You may have a slipped disk, or HERNIATED DISK',
      'EMERGENCY - If you have lost bladder or bowel control, call your doctor or be seen in an emergency room right away',
      'This requires immediate medical attention',
    ],
    recommendProviders: true,
  },

  back_bending_check: {
    id: 'back_bending_check',
    question: 'Does bending or twisting make your lower back pain worse?',
    yesNext: 'back_muscle_spasm',
    noNext: 'back_age_60_check',
  },

  back_muscle_spasm: {
    id: 'back_muscle_spasm',
    question: '',
    diagnosis: 'Possible Muscle Spasm, Pulled Muscle, or Compressed Nerve',
    selfCare: [
      'Use heat for comfort',
      'Take an anti-inflammatory medicine',
      'Rest for up to three days',
      'After improvement, begin abdominal muscle strengthening exercises to prevent future recurrences',
    ],
    seekHelp: [
      'Your pain may be from MUSCLE SPASM, a PULLED MUSCLE or a COMPRESSED NERVE',
      'If you do not improve, contact your doctor for instructions',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  back_age_60_check: {
    id: 'back_age_60_check',
    question: 'Are you over age 60 with sudden, severe pain after slight movement or a small fall, or a history of arthritis or spine changes?',
    yesNext: 'back_collapsed_vertebra',
    noNext: 'back_childhood_check',
  },

  back_collapsed_vertebra: {
    id: 'back_collapsed_vertebra',
    question: '',
    diagnosis: 'Possible Collapsed Vertebra or Crushed Spine',
    selfCare: [],
    seekHelp: [
      'You may have a COLLAPSED VERTEBRA or a crushed spine',
      'Though it is extremely painful, it is usually not dangerous',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  back_childhood_check: {
    id: 'back_childhood_check',
    question: 'Does your lower back pain come and go since childhood and become worse after an injury?',
    yesNext: 'back_spondylolisthesis',
    noNext: 'back_fever_check',
  },

  back_spondylolisthesis: {
    id: 'back_spondylolisthesis',
    question: '',
    diagnosis: 'Possible Spondylolisthesis or Spondylosis',
    selfCare: [],
    seekHelp: [
      'You may have been born with a defect or crack in the spine called SPONDYLOLISTHESIS or SPONDYLOSIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  back_fever_check: {
    id: 'back_fever_check',
    question: 'Do you have a fever?',
    yesNext: 'back_kidney_check',
    noNext: 'back_rash_check',
  },

  back_kidney_check: {
    id: 'back_kidney_check',
    question: 'Do you have blood in your urine, pain on one side of your back, and a burning sensation when you pass urine?',
    yesNext: 'back_pyelonephritis',
    noNext: 'back_flu',
  },

  back_pyelonephritis: {
    id: 'back_pyelonephritis',
    question: '',
    diagnosis: 'Possible Kidney Infection (Pyelonephritis) or Kidney Stones',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from a kidney infection, PYELONEPHRITIS',
      'KIDNEY STONES may start a kidney infection or may cause pain, blood and painful urination without a fever',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  back_flu: {
    id: 'back_flu',
    question: '',
    diagnosis: 'Possible Viral Illness (Flu)',
    selfCare: [
      'Treat yourself with analgesics',
      'Use cold medicine',
      'Rest and stay hydrated',
    ],
    seekHelp: [
      'You may have a viral illness such as the FLU',
      'Consult your doctor if the symptoms are prolonged or severe',
    ],
    recommendProducts: ['analgesics', 'cold medicine'],
    recommendProviders: true,
  },

  back_rash_check: {
    id: 'back_rash_check',
    question: 'Do you have a painful, blistering rash on your chest or back?',
    yesNext: 'back_shingles',
    noNext: 'back_stiffness_check',
  },

  back_shingles: {
    id: 'back_shingles',
    question: '',
    diagnosis: 'Possible Shingles',
    selfCare: [],
    seekHelp: [
      'Your pain may be from a viral infection called SHINGLES',
      'See your doctor',
      'Early treatment can reduce severity',
    ],
    recommendProviders: true,
  },

  back_stiffness_check: {
    id: 'back_stiffness_check',
    question: 'Do you have stiffness in your lower back in the morning, or are other joints also stiff or inflamed (sore, swollen, or red)?',
    yesNext: 'back_ankylosing_spondylitis',
    noNext: 'back_pregnancy_check',
  },

  back_ankylosing_spondylitis: {
    id: 'back_ankylosing_spondylitis',
    question: '',
    diagnosis: 'Possible Ankylosing Spondylitis or Arthritis',
    selfCare: [
      'Treat yourself with an anti-inflammatory medicine',
      'Heat also provides comfort',
    ],
    seekHelp: [
      'ANKYLOSING SPONDYLITIS is a form of arthritis that affects the lower back',
      'Other forms of arthritis can also cause back pain',
      'If you do not improve, or if your pain is severe, contact your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine', 'heating pad'],
    recommendProviders: true,
  },

  back_pregnancy_check: {
    id: 'back_pregnancy_check',
    question: 'Are you pregnant?',
    yesNext: 'back_pregnancy',
    noNext: 'back_leg_extension_check',
  },

  back_pregnancy: {
    id: 'back_pregnancy',
    question: '',
    diagnosis: 'Pregnancy-Related Back Pain',
    selfCare: [
      'Use mild heat to the back only',
      'Rest when possible',
      'Practice good posture',
    ],
    seekHelp: [
      'PREGNANCY causes stretching of the ligaments around the uterus and pressure on the lower back',
      'Consult your doctor if the pain continues or if fever or bleeding accompanies the pain',
    ],
    recommendProviders: true,
  },

  back_leg_extension_check: {
    id: 'back_leg_extension_check',
    question: 'Does your pain start in the lower back and extend down your leg toward the knee or ankle?',
    yesNext: 'back_herniated_disk',
    noNext: 'back_doctor',
  },

  back_herniated_disk: {
    id: 'back_herniated_disk',
    question: '',
    diagnosis: 'Possible Ruptured or Herniated Disk',
    selfCare: [],
    seekHelp: [
      'You may have a ruptured or HERNIATED DISK',
      'Consult your doctor right away',
      'May need imaging studies',
    ],
    recommendProviders: true,
  },

  back_doctor: {
    id: 'back_doctor',
    question: '',
    diagnosis: 'Back Pain - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use heat or ice for comfort',
      'Take over-the-counter pain relievers',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // HIP PROBLEMS GUIDE
  hip_start: {
    id: 'hip_start',
    question: 'Did you fall or feel a sudden shift in your hip?',
    yesNext: 'hip_toe_outward_check',
    noNext: 'hip_stiffness_check',
  },

  hip_toe_outward_check: {
    id: 'hip_toe_outward_check',
    question: 'Do the toes on the leg that had a sudden hip shift appear to turn outward, and does it hurt to straighten, lift, or stand on that leg?',
    yesNext: 'hip_fracture',
    noNext: 'hip_pointer',
  },

  hip_fracture: {
    id: 'hip_fracture',
    question: '',
    diagnosis: 'URGENT: Possible Hip Fracture',
    selfCare: [],
    seekHelp: [
      'Your pain and deformity may be from a HIP FRACTURE',
      'URGENT - See your doctor',
      'Do not bear weight on the leg',
    ],
    recommendProviders: true,
  },

  hip_pointer: {
    id: 'hip_pointer',
    question: '',
    diagnosis: 'Possible Hip Pointer (Bruised Hip Socket)',
    selfCare: [
      'Use heat for comfort',
      'Take an anti-inflammatory medicine',
    ],
    seekHelp: [
      'Your pain may be from a HIP POINTER, a bruised hip socket',
      'Check with your doctor',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  hip_stiffness_check: {
    id: 'hip_stiffness_check',
    question: 'Do you have stiffness, swelling or redness in any other joints of your body?',
    yesNext: 'hip_arthritis',
    noNext: 'hip_click_check',
  },

  hip_arthritis: {
    id: 'hip_arthritis',
    question: '',
    diagnosis: 'Possible Hip Arthritis',
    selfCare: [
      'Try an anti-inflammatory medicine',
    ],
    seekHelp: [
      'Your hip pain may be from ARTHRITIS',
      'If you do not get relief, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  hip_click_check: {
    id: 'hip_click_check',
    question: 'Have you felt a "click" or occasional pain in your hip when you move?',
    yesNext: 'hip_congenital',
    noNext: 'hip_back_pain_check',
  },

  hip_congenital: {
    id: 'hip_congenital',
    question: '',
    diagnosis: 'Possible Congenital Hip Problem',
    selfCare: [],
    seekHelp: [
      'You may have a CONGENITAL HIP PROBLEM, a deformity of the hip joint that began before birth',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  hip_back_pain_check: {
    id: 'hip_back_pain_check',
    question: 'Does your pain start in the lower back and extend to the back of your hip, buttocks, or leg?',
    yesNext: 'hip_sciatica',
    noNext: 'hip_child_check',
  },

  hip_sciatica: {
    id: 'hip_sciatica',
    question: '',
    diagnosis: 'Possible Sciatica or Ruptured Disk',
    selfCare: [
      'Use heat for comfort',
      'Take anti-inflammatory medicine',
      'Rest as needed',
    ],
    seekHelp: [
      'This is probably from SCIATICA, a pinched nerve',
      'If the pain shoots down the leg near the knee or to the foot, this could be from a RUPTURED DISK',
      'See your doctor if the pain continues or if it travels down the leg',
      'Contact your doctor immediately if you develop difficulty controlling urination or bowel movements',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  hip_child_check: {
    id: 'hip_child_check',
    question: 'Are you a child with pain in the knees, hips or groin?',
    yesNext: 'hip_child_disorder',
    noNext: 'hip_doctor',
  },

  hip_child_disorder: {
    id: 'hip_child_disorder',
    question: '',
    diagnosis: 'Possible Hip Disorder in Child',
    selfCare: [],
    seekHelp: [
      'This could be related to a number of disorders, including a SLIPPED CAPITAL FEMORAL EPIPHYSIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  hip_doctor: {
    id: 'hip_doctor',
    question: '',
    diagnosis: 'Hip Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use heat or ice for comfort',
      'Rest from aggravating activities',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // LEG PROBLEMS GUIDE
  leg_start: {
    id: 'leg_start',
    question: 'Did you fall, hit or twist your leg?',
    yesNext: 'leg_deformity_check',
    noNext: 'leg_shin_pain_check',
  },

  leg_deformity_check: {
    id: 'leg_deformity_check',
    question: 'Do you have a deformity in your leg, or difficulty standing on it?',
    yesNext: 'leg_fracture_emergency',
    noNext: 'leg_pop_check',
  },

  leg_fracture_emergency: {
    id: 'leg_fracture_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Possible Leg Fracture',
    selfCare: [],
    seekHelp: [
      'You may have a FRACTURE of one or both bones in the lower leg',
      'EMERGENCY - See your doctor or be seen in an emergency room right away',
      'Do not bear weight on the leg',
    ],
    recommendProviders: true,
  },

  leg_pop_check: {
    id: 'leg_pop_check',
    question: 'Did you hear a popping noise when your leg twisted, and did you feel pain afterward?',
    yesNext: 'leg_fracture_sprain',
    noNext: 'leg_calf_pain_check',
  },

  leg_fracture_sprain: {
    id: 'leg_fracture_sprain',
    question: '',
    diagnosis: 'URGENT: Possible Fracture or Severe Ankle Sprain',
    selfCare: [],
    seekHelp: [
      'It is possible to BREAK a bone of the lower leg, the fibula or tibia, and still be able to stand on it',
      'Some people also hear a pop when they SPRAIN their ankle',
      'URGENT - See your doctor or be seen in an emergency room',
    ],
    recommendProviders: true,
  },

  leg_calf_pain_check: {
    id: 'leg_calf_pain_check',
    question: 'Do you have pain mostly in your calf muscle?',
    yesNext: 'leg_calf_swelling_check',
    noNext: 'leg_shin_pain_check',
  },

  leg_calf_swelling_check: {
    id: 'leg_calf_swelling_check',
    question: 'Do you have a swelling or visible bruise in your calf?',
    yesNext: 'leg_torn_calf',
    noNext: 'leg_muscle_strain',
  },

  leg_torn_calf: {
    id: 'leg_torn_calf',
    question: '',
    diagnosis: 'URGENT: Possible Torn Achilles Tendon or Calf Muscle',
    selfCare: [
      'Use heat for comfort',
      'Take an anti-inflammatory medicine',
    ],
    seekHelp: [
      'A partial or complete TEAR of the Achilles tendon will cause pain and difficulty pointing the foot down',
      'A TORN CALF MUSCLE might produce some bruises',
      'URGENT - See your doctor',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  leg_muscle_strain: {
    id: 'leg_muscle_strain',
    question: '',
    diagnosis: 'Possible Muscle Pull or Strain',
    selfCare: [
      'Use heat for comfort',
      'Take an anti-inflammatory medicine',
      'Rest is important until it is comfortable to walk on the leg',
    ],
    seekHelp: [
      'A MUSCLE PULL or STRAIN will cause pain in the calf muscle without any bruises or swelling',
      'Swelling in the calf should always be checked',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  leg_shin_pain_check: {
    id: 'leg_shin_pain_check',
    question: 'Do you feel pain in the front of your leg when running or jumping?',
    yesNext: 'leg_shin_splints',
    noNext: 'leg_weakness_check',
  },

  leg_shin_splints: {
    id: 'leg_shin_splints',
    question: '',
    diagnosis: 'Possible Shin Splints',
    selfCare: [
      'Use an anti-inflammatory medicine',
      'Rest from running and jumping',
      'Apply ice and/or heat to the area',
    ],
    seekHelp: [
      'You most likely have SHIN SPLINTS (inflammation of the lower leg ligaments)',
      'If you have numbness or weakness in the foot, see your doctor promptly',
    ],
    recommendProducts: ['anti-inflammatory medicine', 'ice packs'],
    recommendProviders: true,
  },

  leg_weakness_check: {
    id: 'leg_weakness_check',
    question: 'Do you have weakness or numbness in your lower leg and foot while running or jumping?',
    yesNext: 'leg_compartment_syndrome',
    noNext: 'leg_swelling_check',
  },

  leg_compartment_syndrome: {
    id: 'leg_compartment_syndrome',
    question: '',
    diagnosis: 'Possible Compartment Syndrome',
    selfCare: [
      'Gradually increase your exercise routine to prevent this condition',
    ],
    seekHelp: [
      'Your symptoms may be from INCREASED PRESSURE in the areas of the muscles from exercise',
      'See your doctor',
      'If your muscles are sore, gradually increase your exercise routine to prevent this condition',
    ],
    recommendProviders: true,
  },

  leg_swelling_check: {
    id: 'leg_swelling_check',
    question: 'Do you have swelling in your calf and leg along with pain in the back of your calf?',
    yesNext: 'leg_dvt_or_cyst',
    noNext: 'leg_varicose_check',
  },

  leg_dvt_or_cyst: {
    id: 'leg_dvt_or_cyst',
    question: '',
    diagnosis: "URGENT: Possible Deep Venous Thrombosis or Ruptured Baker's Cyst",
    selfCare: [],
    seekHelp: [
      "Your pain and swelling may be from a clot in the deep veins, DEEP VENOUS THROMBOSIS, or a ruptured BAKER'S CYST",
      'URGENT - See your doctor or be seen in an emergency room right away',
    ],
    recommendProviders: true,
  },

  leg_varicose_check: {
    id: 'leg_varicose_check',
    question: 'Are there any soft, tender lumps or visible winding veins in your calf or leg that get worse when you stand for a long time?',
    yesNext: 'leg_varicose_veins',
    noNext: 'leg_infection_check',
  },

  leg_varicose_veins: {
    id: 'leg_varicose_veins',
    question: '',
    diagnosis: 'Possible Varicose Veins',
    selfCare: [
      'Wear support stockings or hose',
      'Alternate periods of standing with sitting',
      'Elevate legs when resting',
    ],
    seekHelp: [
      'These are likely to be VARICOSE VEINS, weak-walled veins that balloon out with the pressure of standing',
      'Varicose veins may be an inherited trait in your family',
      'See your doctor if the varicose veins are very prominent, or if they become painful and red at any time',
    ],
    recommendProducts: ['compression stockings'],
    recommendProviders: true,
  },

  leg_infection_check: {
    id: 'leg_infection_check',
    question: 'Do you have a fever or a red, tender streak on your leg?',
    yesNext: 'leg_infection',
    noNext: 'leg_claudication_check',
  },

  leg_infection: {
    id: 'leg_infection',
    question: '',
    diagnosis: 'Possible Leg Infection',
    selfCare: [
      'Small infections can be stopped with heat and an antibiotic ointment',
    ],
    seekHelp: [
      'These are all signs of infection: CELLULITIS (infection of the skin), LYMPHANGITIS (infection of the lymph channels) or OSTEOMYELITIS (infection of the bone)',
      'Call your doctor if you get a fever or if the red areas are not responding to heat',
    ],
    recommendProducts: ['antibiotic ointment'],
    recommendProviders: true,
  },

  leg_claudication_check: {
    id: 'leg_claudication_check',
    question: 'Do you have pain in your calves after walking that goes away when you rest?',
    yesNext: 'leg_claudication',
    noNext: 'leg_edema_check',
  },

  leg_claudication: {
    id: 'leg_claudication',
    question: '',
    diagnosis: 'Possible Claudication (Hardening of Arteries)',
    selfCare: [],
    seekHelp: [
      'Your muscles may not be getting enough blood because of hardening of the arteries',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  leg_edema_check: {
    id: 'leg_edema_check',
    question: 'Are your feet and lower legs noticeably swollen?',
    yesNext: 'leg_edema',
    noNext: 'leg_weakness_sudden_check',
  },

  leg_edema: {
    id: 'leg_edema',
    question: '',
    diagnosis: 'Possible Edema from Heart, Kidney, or Blood Flow Issues',
    selfCare: [],
    seekHelp: [
      'You may have EDEMA from heart failure, kidney disease or blockage of blood returning to the body',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  leg_weakness_sudden_check: {
    id: 'leg_weakness_sudden_check',
    question: 'Do you have sudden or gradual weakness in your arms or legs, difficulty walking, or loss of muscle strength, especially after a recent fever or flu-like illness?',
    yesNext: 'leg_neurological',
    noNext: 'leg_doctor',
  },

  leg_neurological: {
    id: 'leg_neurological',
    question: '',
    diagnosis: 'URGENT: Possible Neurological Condition',
    selfCare: [],
    seekHelp: [
      'Polio or another neurological condition may be responsible',
      'Seek urgent medical evaluation immediately',
    ],
    recommendProviders: true,
  },

  leg_doctor: {
    id: 'leg_doctor',
    question: '',
    diagnosis: 'Leg Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use heat or ice for comfort',
      'Rest from aggravating activities',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // KNEE PROBLEMS GUIDE
  knee_start: {
    id: 'knee_start',
    question: 'Did you fall, hit or twist your knee?',
    yesNext: 'knee_deformity_check',
    noNext: 'knee_redness_check',
  },

  knee_deformity_check: {
    id: 'knee_deformity_check',
    question: 'Does your knee have a deformity?',
    yesNext: 'knee_fracture_emergency',
    noNext: 'knee_kneecap_tenderness_check',
  },

  knee_fracture_emergency: {
    id: 'knee_fracture_emergency',
    question: '',
    diagnosis: 'EMERGENCY: Possible Knee Fracture and/or Torn Ligaments',
    selfCare: [],
    seekHelp: [
      'Your knee may be FRACTURED and/or you may have seriously TORN some ligaments in the internal area of the knee',
      'EMERGENCY - See your doctor or be seen in an emergency room right away',
    ],
    recommendProviders: true,
  },

  knee_kneecap_tenderness_check: {
    id: 'knee_kneecap_tenderness_check',
    question: 'Do you have tenderness in your kneecap?',
    yesNext: 'knee_kneecap_fracture',
    noNext: 'knee_swelling_check',
  },

  knee_kneecap_fracture: {
    id: 'knee_kneecap_fracture',
    question: '',
    diagnosis: 'Possible Fractured Kneecap or Prepatellar Bursitis',
    selfCare: [],
    seekHelp: [
      'If you fell hard on your kneecap it may be FRACTURED',
      'Otherwise, it may be bruised or you may have PREPATELLAR BURSITIS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  knee_swelling_check: {
    id: 'knee_swelling_check',
    question: 'Do you have a swollen knee filled with fluid and find it hard to walk?',
    yesNext: 'knee_torn_cartilage',
    noNext: 'knee_hamstring_check',
  },

  knee_torn_cartilage: {
    id: 'knee_torn_cartilage',
    question: '',
    diagnosis: 'Possible Torn Cartilage, Torn Ligament, or Chondromalacia Patellae',
    selfCare: [],
    seekHelp: [
      'Your symptoms may be from TORN CARTILAGE, a TORN LIGAMENT or CHONDROMALACIA PATELLAE',
      'The fluid, or "water," in the knee is a reaction to the injury',
      'It may return at other times',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  knee_hamstring_check: {
    id: 'knee_hamstring_check',
    question: 'Do you have tenderness in your knee, or have you felt a pop behind it while running?',
    yesNext: 'knee_torn_hamstring',
    noNext: 'knee_grinding_check',
  },

  knee_torn_hamstring: {
    id: 'knee_torn_hamstring',
    question: '',
    diagnosis: 'Possible Torn Hamstring Muscle',
    selfCare: [
      'Start with ice and analgesics',
      'You may also wrap the thigh with an elastic bandage',
    ],
    seekHelp: [
      'You may have a TORN HAMSTRING MUSCLE',
      'See your doctor if there is excessive swelling or pain',
      'If you can barely walk, make sure you see your doctor',
    ],
    recommendProducts: ['ice packs', 'analgesics', 'elastic bandage'],
    recommendProviders: true,
  },

  knee_grinding_check: {
    id: 'knee_grinding_check',
    question: 'Do you have grinding or locking in your knee after it gets better?',
    yesNext: 'knee_torn_cartilage_chronic',
    noNext: 'knee_redness_check',
  },

  knee_torn_cartilage_chronic: {
    id: 'knee_torn_cartilage_chronic',
    question: '',
    diagnosis: 'Possible Torn Cartilage',
    selfCare: [
      'Use an anti-inflammatory medicine',
      'Rest the knee',
    ],
    seekHelp: [
      'This may be from TORN CARTILAGE',
      'If it is painful or if the knee becomes swollen, check with your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  knee_redness_check: {
    id: 'knee_redness_check',
    question: 'Do you have redness or swelling in your knee, or both?',
    yesNext: 'knee_fever_check',
    noNext: 'knee_tender_check',
  },

  knee_fever_check: {
    id: 'knee_fever_check',
    question: 'Do you have a fever and red, swollen joints?',
    yesNext: 'knee_rheumatic_fever',
    noNext: 'knee_multiple_joints_check',
  },

  knee_rheumatic_fever: {
    id: 'knee_rheumatic_fever',
    question: '',
    diagnosis: 'URGENT: Possible Rheumatic Fever or Joint Infection',
    selfCare: [],
    seekHelp: [
      'You may have a more serious problem, such as RHEUMATIC FEVER, including infection of the joint or bone',
      'URGENT - See your doctor as soon as possible',
    ],
    recommendProviders: true,
  },

  knee_multiple_joints_check: {
    id: 'knee_multiple_joints_check',
    question: 'Do you have redness and swelling in your two knees or in any other joints in your body?',
    yesNext: 'knee_rheumatoid_arthritis',
    noNext: 'knee_prepatellar_or_gout',
  },

  knee_rheumatoid_arthritis: {
    id: 'knee_rheumatoid_arthritis',
    question: '',
    diagnosis: 'Possible Rheumatoid Arthritis',
    selfCare: [
      'Try an anti-inflammatory medicine',
    ],
    seekHelp: [
      'You may have RHEUMATOID ARTHRITIS',
      'If there is no improvement after taking a few doses of the medicine, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  knee_prepatellar_or_gout: {
    id: 'knee_prepatellar_or_gout',
    question: '',
    diagnosis: 'Possible Prepatellar Bursitis, Gout, or Bursitis',
    selfCare: [
      'Try not to kneel on that knee',
      'Use ice',
      'Take an anti-inflammatory medicine',
    ],
    seekHelp: [
      'If the swelling is soft and on top of or around the kneecap, you could have PREPATELLAR BURSITIS',
      'If not, your symptoms may be from GOUT or from BURSITIS',
      'See your doctor if it does not respond quickly to rest and medicine',
    ],
    recommendProducts: ['ice packs', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  knee_tender_check: {
    id: 'knee_tender_check',
    question: 'Has your knee become tender over the past months or years?',
    yesNext: 'knee_osteoarthritis',
    noNext: 'knee_bakers_cyst_check',
  },

  knee_osteoarthritis: {
    id: 'knee_osteoarthritis',
    question: '',
    diagnosis: 'Possible Osteoarthritis or Overuse',
    selfCare: [
      'Try an anti-inflammatory medicine',
    ],
    seekHelp: [
      'Pain and stiffness are often due to overuse or to arthritis, such as OSTEOARTHRITIS',
      'If there is no improvement within a few doses of the medicine, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  knee_bakers_cyst_check: {
    id: 'knee_bakers_cyst_check',
    question: 'Do you have a swelling in the back of your knee?',
    yesNext: 'knee_bakers_cyst',
    noNext: 'knee_child_osgood_check',
  },

  knee_bakers_cyst: {
    id: 'knee_bakers_cyst',
    question: '',
    diagnosis: "Possible Baker's Cyst",
    selfCare: [
      'Try an anti-inflammatory medicine',
    ],
    seekHelp: [
      "The swelling may be from a BAKER'S CYST",
      'If there is no improvement, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  knee_child_osgood_check: {
    id: 'knee_child_osgood_check',
    question: 'Are you a child with painful swelling of the bump below your knee?',
    yesNext: 'knee_osgood_schlatter',
    noNext: 'knee_child_pain_check',
  },

  knee_osgood_schlatter: {
    id: 'knee_osgood_schlatter',
    question: '',
    diagnosis: 'Possible Osgood-Schlatter Disease',
    selfCare: [
      'Start with ice',
      'Rest from sports activities',
    ],
    seekHelp: [
      'You may have OSGOOD-SCHLATTER DISEASE, a condition that affects the lower leg',
      'See your doctor if there is excessive swelling or pain',
    ],
    recommendProducts: ['ice packs'],
    recommendProviders: true,
  },

  knee_child_pain_check: {
    id: 'knee_child_pain_check',
    question: 'Are you a child with knee pain?',
    yesNext: 'knee_child_hip_problem',
    noNext: 'knee_doctor',
  },

  knee_child_hip_problem: {
    id: 'knee_child_hip_problem',
    question: '',
    diagnosis: 'Possible Hip Problem (Referred Pain to Knee)',
    selfCare: [],
    seekHelp: [
      'You may have a hip problem that feels like knee pain',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  knee_doctor: {
    id: 'knee_doctor',
    question: '',
    diagnosis: 'Knee Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use ice or heat for comfort',
      'Rest from aggravating activities',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // ANKLE PROBLEMS GUIDE
  ankle_start: {
    id: 'ankle_start',
    question: 'Did you fall, hit or twist your ankle?',
    yesNext: 'ankle_severe_pain_check',
    noNext: 'ankle_both_check',
  },

  ankle_severe_pain_check: {
    id: 'ankle_severe_pain_check',
    question: 'Do you have severe ankle pain that makes it hard to walk?',
    yesNext: 'ankle_severe_sprain',
    noNext: 'ankle_bruised_check',
  },

  ankle_severe_sprain: {
    id: 'ankle_severe_sprain',
    question: '',
    diagnosis: 'Possible Ankle Fracture or Severe Sprain',
    selfCare: [
      'Do not walk on the foot',
      'Raise the leg',
      'Place ice on the swollen area',
    ],
    seekHelp: [
      'You may have a FRACTURE or a severe SPRAIN, and either condition may require treatment',
      'You probably have a SPRAINED ANKLE, but you could have a FRACTURE of the FIBULA',
      'See your doctor promptly',
    ],
    recommendProducts: ['ice packs'],
    recommendProviders: true,
  },

  ankle_bruised_check: {
    id: 'ankle_bruised_check',
    question: 'Do you have a swollen, bruised ankle, but are you still able to walk comfortably?',
    yesNext: 'ankle_moderate_sprain',
    noNext: 'ankle_mild_check',
  },

  ankle_moderate_sprain: {
    id: 'ankle_moderate_sprain',
    question: '',
    diagnosis: 'Moderate Ankle Sprain',
    selfCare: [
      'Use ice',
      'Elevation',
      'Rest',
      'Use an elastic bandage to keep the swelling under control',
    ],
    seekHelp: [
      'See your doctor if the swelling and pain continue',
    ],
    recommendProducts: ['ice packs', 'elastic bandage'],
    recommendProviders: true,
  },

  ankle_mild_check: {
    id: 'ankle_mild_check',
    question: 'Do you have mild swellings and discomfort in your ankle?',
    yesNext: 'ankle_mild_sprain',
    noNext: 'ankle_both_check',
  },

  ankle_mild_sprain: {
    id: 'ankle_mild_sprain',
    question: '',
    diagnosis: 'Mild Ankle Sprain',
    selfCare: [
      'Use ice',
      'Rest',
      'Elevation',
      'Use a compression wrap to keep down the swelling',
      'After the first day, you may use heat for discomfort',
    ],
    seekHelp: [
      'This is likely to be a MILD SPRAIN',
    ],
    recommendProducts: ['ice packs', 'compression wrap'],
    recommendProviders: true,
  },

  ankle_both_check: {
    id: 'ankle_both_check',
    question: 'Do you have redness, swelling, or pain in both of your ankles?',
    yesNext: 'ankle_rheumatoid',
    noNext: 'ankle_fever_check',
  },

  ankle_rheumatoid: {
    id: 'ankle_rheumatoid',
    question: '',
    diagnosis: 'Possible Rheumatoid Arthritis',
    selfCare: [
      'Use analgesics and anti-inflammatory medicines for discomfort',
    ],
    seekHelp: [
      'You may have RHEUMATOID ARTHRITIS',
      'Check with your doctor',
    ],
    recommendProducts: ['analgesics', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  ankle_fever_check: {
    id: 'ankle_fever_check',
    question: 'Do you have a fever or swelling and redness in more than one joint of your body?',
    yesNext: 'ankle_infection_or_rheumatic',
    noNext: 'ankle_sudden_pain_check',
  },

  ankle_infection_or_rheumatic: {
    id: 'ankle_infection_or_rheumatic',
    question: '',
    diagnosis: 'URGENT: Possible Infected Joint or Rheumatic Fever',
    selfCare: [],
    seekHelp: [
      'Fever along with a painful, swollen joint could mean an INFECTED JOINT',
      'More than one affected joint could mean RHEUMATIC FEVER',
      'URGENT - See your doctor promptly',
    ],
    recommendProviders: true,
  },

  ankle_sudden_pain_check: {
    id: 'ankle_sudden_pain_check',
    question: 'Do you have sudden ankle pain that gets worse when touched by clothing?',
    yesNext: 'ankle_gout',
    noNext: 'ankle_worsens_check',
  },

  ankle_gout: {
    id: 'ankle_gout',
    question: '',
    diagnosis: 'Possible Gout',
    selfCare: [],
    seekHelp: [
      'You may have GOUT (inflammation caused by high uric acid level in the blood)',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  ankle_worsens_check: {
    id: 'ankle_worsens_check',
    question: 'Do you have ankle pain that gets worse over time?',
    yesNext: 'ankle_degenerative',
    noNext: 'ankle_doctor',
  },

  ankle_degenerative: {
    id: 'ankle_degenerative',
    question: '',
    diagnosis: 'Possible Degenerative Joint Disease',
    selfCare: [
      'Use heat for comfort',
      'Take an anti-inflammatory medicine',
    ],
    seekHelp: [
      'It could be DEGENERATIVE JOINT DISEASE from arthritis or from previous trauma to the ankle',
      'See your doctor',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  ankle_doctor: {
    id: 'ankle_doctor',
    question: '',
    diagnosis: 'Ankle Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use ice or heat for comfort',
      'Rest from aggravating activities',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // FOOT PROBLEMS GUIDE
  foot_start: {
    id: 'foot_start',
    question: 'Are you a child with a deformity in your foot?',
    yesNext: 'foot_child_deformity',
    noNext: 'foot_child_toes_check',
  },

  foot_child_deformity: {
    id: 'foot_child_deformity',
    question: '',
    diagnosis: 'Possible Club Foot or Other Disorder',
    selfCare: [],
    seekHelp: [
      'This may be due to CLUB FOOT or some other disorder',
      'Consult your doctor',
    ],
    recommendProviders: true,
  },

  foot_child_toes_check: {
    id: 'foot_child_toes_check',
    question: 'Are you a child with toes that are pointing inward?',
    yesNext: 'foot_child_toes_inward',
    noNext: 'foot_injury_check',
  },

  foot_child_toes_inward: {
    id: 'foot_child_toes_inward',
    question: '',
    diagnosis: 'Possible Femoral Anteversion, Tibial Torsion, or Metatarsus Adductus',
    selfCare: [],
    seekHelp: [
      'The cause may be FEMORAL ANTEVERSION, TIBIAL TORSION or METATARSUS ADDUCTUS',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  foot_injury_check: {
    id: 'foot_injury_check',
    question: 'Do you have foot pain or swelling after an injury or accident?',
    yesNext: 'foot_top_swelling_check',
    noNext: 'foot_arch_pain_check',
  },

  foot_top_swelling_check: {
    id: 'foot_top_swelling_check',
    question: 'Do you have swelling or redness on the top of your foot?',
    yesNext: 'foot_top_damage',
    noNext: 'foot_unable_walk_check',
  },

  foot_top_damage: {
    id: 'foot_top_damage',
    question: '',
    diagnosis: 'Possible Skin/Tendon Damage or Stress Fracture',
    selfCare: [
      'Use ice',
      'Take an anti-inflammatory medicine',
    ],
    seekHelp: [
      'Your pain is probably from DAMAGE TO THE SKIN OR TENDONS on top of the foot',
      'You may also have a STRESS FRACTURE of the foot bones',
      'See your doctor if the problem does not improve within a few days',
    ],
    recommendProducts: ['ice packs', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  foot_unable_walk_check: {
    id: 'foot_unable_walk_check',
    question: 'Are you unable to walk or stand on your foot?',
    yesNext: 'foot_fracture',
    noNext: 'foot_arch_sprain_check',
  },

  foot_fracture: {
    id: 'foot_fracture',
    question: '',
    diagnosis: 'Possible Fractured Foot or Ankle Bone',
    selfCare: [],
    seekHelp: [
      'You may have a FRACTURED FOOT or ANKLE BONE',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  foot_arch_sprain_check: {
    id: 'foot_arch_sprain_check',
    question: 'Do you have foot pain between the ball and the heel of your foot?',
    yesNext: 'foot_arch_sprain',
    noNext: 'foot_toe_injury_check',
  },

  foot_arch_sprain: {
    id: 'foot_arch_sprain',
    question: '',
    diagnosis: 'Possible Sprained Arch Ligament',
    selfCare: [
      'Use shoes with an arch support',
      'Take anti-inflammatory medicine',
    ],
    seekHelp: [
      'You may have SPRAINED the LIGAMENT in the arch of the foot',
      'See your doctor if the foot is too painful to walk on',
    ],
    recommendProducts: ['arch support', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  foot_toe_injury_check: {
    id: 'foot_toe_injury_check',
    question: 'Do you have pain in just one toe after you hit, twisted, or jammed it?',
    yesNext: 'foot_turf_toe',
    noNext: 'foot_arch_pain_check',
  },

  foot_turf_toe: {
    id: 'foot_turf_toe',
    question: '',
    diagnosis: 'Possible Turf Toe, Pulled Ligament, or Fracture',
    selfCare: [
      'Taping the sore toe to the next toe can help relieve the pain',
    ],
    seekHelp: [
      'Your pain may be from TURF TOE (a sprained big toe), from a PULLED LIGAMENT or from a FRACTURE',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  foot_arch_pain_check: {
    id: 'foot_arch_pain_check',
    question: 'Do you have foot pain between the ball and the heel of your foot when you run or walk?',
    yesNext: 'foot_plantar_fasciitis',
    noNext: 'foot_corns_check',
  },

  foot_plantar_fasciitis: {
    id: 'foot_plantar_fasciitis',
    question: '',
    diagnosis: 'Possible Plantar Fasciitis or Fallen Arches',
    selfCare: [
      'Wear shoes that have solid arch support',
      'Use an anti-inflammatory medicine to reduce the tenderness',
    ],
    seekHelp: [
      'Your pain may be from irritation of the arch ligament and tissues, called PLANTAR FASCIITIS, or possibly from FALLEN ARCHES',
      'See your doctor if your pain does not respond to the above treatments and rest',
    ],
    recommendProducts: ['arch support shoes', 'anti-inflammatory medicine'],
    recommendProviders: true,
  },

  foot_corns_check: {
    id: 'foot_corns_check',
    question: 'Do you have a small, hard, thickened area or soft cones of skin under your foot or on the sides of your toe?',
    yesNext: 'foot_corns_warts',
    noNext: 'foot_bunion_check',
  },

  foot_corns_warts: {
    id: 'foot_corns_warts',
    question: '',
    diagnosis: 'Possible Corns or Warts',
    selfCare: [
      'Use an over-the-counter corn or wart remover',
      'Remove the dead skin after each treatment',
    ],
    seekHelp: [
      'These thickened areas are likely to be CORNS',
      'If they appear to have small granules in them, they may be WARTS',
      'A small piece of retained glass can also cause these problems',
      'See your doctor if they are large, very numerous, resistant to over-the-counter medicines, or if you have diabetes',
    ],
    recommendProducts: ['corn remover', 'wart remover'],
    recommendProviders: true,
  },

  foot_bunion_check: {
    id: 'foot_bunion_check',
    question: 'Does your big toe appear deformed and point toward the other small toes?',
    yesNext: 'foot_bunion',
    noNext: 'foot_joint_swelling_check',
  },

  foot_bunion: {
    id: 'foot_bunion',
    question: '',
    diagnosis: 'Possible Bunion',
    selfCare: [
      'Supportive, leather, lace up shoes may help prevent bunions from progressing after they have started',
    ],
    seekHelp: [
      'Your toe deformity may be from a collapsing joint, commonly called a BUNION',
      'See your doctor if they worsen or are very tender',
    ],
    recommendProviders: true,
  },

  foot_joint_swelling_check: {
    id: 'foot_joint_swelling_check',
    question: 'Do you have red, swollen, or tender joints?',
    yesNext: 'foot_rheumatoid',
    noNext: 'foot_big_toe_check',
  },

  foot_rheumatoid: {
    id: 'foot_rheumatoid',
    question: '',
    diagnosis: 'Possible Rheumatoid Arthritis',
    selfCare: [
      'Use an anti-inflammatory medicine',
    ],
    seekHelp: [
      'RHEUMATOID ARTHRITIS may be the cause of the pain',
      'If that brings no relief, see your doctor',
    ],
    recommendProducts: ['anti-inflammatory medicine'],
    recommendProviders: true,
  },

  foot_big_toe_check: {
    id: 'foot_big_toe_check',
    question: 'Do you have a red, swollen big toe that is painful to touch?',
    yesNext: 'foot_gout',
    noNext: 'foot_heel_pain_check',
  },

  foot_gout: {
    id: 'foot_gout',
    question: '',
    diagnosis: 'Possible Gout',
    selfCare: [],
    seekHelp: [
      'GOUT is the classic big-red-toe disease',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  foot_heel_pain_check: {
    id: 'foot_heel_pain_check',
    question: 'Do you have severe pain near your heel when you walk or put weight on it?',
    yesNext: 'foot_heel_spur',
    noNext: 'foot_athletes_foot_check',
  },

  foot_heel_spur: {
    id: 'foot_heel_spur',
    question: '',
    diagnosis: 'Possible Heel Spur',
    selfCare: [
      'Use of anti-arthritis medicines',
      'Use a soft insole, or a firm insole with a hole under the spur for comfort',
    ],
    seekHelp: [
      'Your pain may be from a HEEL SPUR, a small bulge from the heel bone',
      'See your doctor',
    ],
    recommendProducts: ['anti-arthritis medicine', 'soft insole'],
    recommendProviders: true,
  },

  foot_athletes_foot_check: {
    id: 'foot_athletes_foot_check',
    question: 'Do you have itchy, moist, white, peeling skin between your toes, or scaling and itching on your foot?',
    yesNext: 'foot_athletes_foot',
    noNext: 'foot_mortons_neuroma_check',
  },

  foot_athletes_foot: {
    id: 'foot_athletes_foot',
    question: '',
    diagnosis: "Possible Athlete's Foot",
    selfCare: [
      "Use an over-the-counter athlete's foot spray or cream",
    ],
    seekHelp: [
      "These symptoms are usually from a fungal infection called ATHLETE'S FOOT",
      'If this does not work in one to two weeks, see your doctor',
      'If the area is very red and tender, see your doctor sooner',
    ],
    recommendProducts: ["athlete's foot spray", "athlete's foot cream"],
    recommendProviders: true,
  },

  foot_mortons_neuroma_check: {
    id: 'foot_mortons_neuroma_check',
    question: 'Do you have pain at the base of a toe on the sole of your foot?',
    yesNext: 'foot_mortons_neuroma',
    noNext: 'foot_cellulitis_check',
  },

  foot_mortons_neuroma: {
    id: 'foot_mortons_neuroma',
    question: '',
    diagnosis: "Possible Morton's Neuroma",
    selfCare: [
      'Make sure you have a wide shoe with a soft insole',
      'Use anti-arthritis medicine',
    ],
    seekHelp: [
      "You may have MORTON'S NEUROMA",
      'If that brings no relief, see your doctor',
    ],
    recommendProducts: ['wide shoes', 'soft insole', 'anti-arthritis medicine'],
    recommendProviders: true,
  },

  foot_cellulitis_check: {
    id: 'foot_cellulitis_check',
    question: 'Do you have redness, swelling, warmth, and tenderness in the sole of your foot?',
    yesNext: 'foot_cellulitis',
    noNext: 'foot_frostbite_check',
  },

  foot_cellulitis: {
    id: 'foot_cellulitis',
    question: '',
    diagnosis: 'URGENT: Possible Foot Infection (Cellulitis)',
    selfCare: [
      'Cuts and infection can be treated with heat and an antibiotic ointment',
    ],
    seekHelp: [
      'You may have an infection of the foot called CELLULITIS',
      'If you have diabetes, an infection of your foot is more common and more dangerous',
      'URGENT - See your doctor promptly',
    ],
    recommendProducts: ['antibiotic ointment'],
    recommendProviders: true,
  },

  foot_frostbite_check: {
    id: 'foot_frostbite_check',
    question: 'Have your toes been exposed to the cold?',
    yesNext: 'foot_frostbite',
    noNext: 'foot_discolored_check',
  },

  foot_frostbite: {
    id: 'foot_frostbite',
    question: '',
    diagnosis: 'Possible Frostbite',
    selfCare: [
      'Warm the feet, but avoid creating a burn',
      'Do not put ice on the area',
    ],
    seekHelp: [
      'Cold can destroy the skin of the toes by FROSTBITE',
      'See your doctor',
    ],
    recommendProviders: true,
  },

  foot_discolored_check: {
    id: 'foot_discolored_check',
    question: 'Does your toes appear discolored?',
    yesNext: 'foot_gangrene',
    noNext: 'foot_doctor',
  },

  foot_gangrene: {
    id: 'foot_gangrene',
    question: '',
    diagnosis: 'Possible Gangrene',
    selfCare: [],
    seekHelp: [
      'GANGRENE can come from lack of blood to the toes because of diabetes or hardening of the arteries',
      'See your doctor',
      'Good diabetic foot care may prevent some episodes of infection that could lead to gangrene and loss of toes',
    ],
    recommendProviders: true,
  },

  foot_doctor: {
    id: 'foot_doctor',
    question: '',
    diagnosis: 'Foot Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Use ice or heat for comfort',
      'Rest from aggravating activities',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },
};
