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

export const upperLimbFlow: Record<string, DiagnosisStep> = {
  // ENTRY POINT
  'upper-limb': {
    id: 'upper-limb',
    question: 'Do you have shoulder problems?',
    yesNext: 'shoulder_start',
    noNext: 'upper_limb_hand_arm_check',
  },

  upper_limb_hand_arm_check: {
    id: 'upper_limb_hand_arm_check',
    question: 'Do you have hand, wrist or arm problems?',
    yesNext: 'limb_start',
    noNext: 'upper_limb_no_match',
  },

  upper_limb_no_match: {
    id: 'upper_limb_no_match',
    question: '',
    diagnosis: 'No Specific Upper Limb Problem Identified',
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

  // SHOULDER PROBLEMS GUIDE
  shoulder_start: {
    id: 'shoulder_start',
    question: 'Did you hit or fall on your shoulder or upper arm?',
    yesNext: 'shoulder_dislocation_check',
    noNext: 'shoulder_fever_check',
  },

  shoulder_dislocation_check: {
    id: 'shoulder_dislocation_check',
    question: 'Did you feel your shoulder pop out of place and/or pop back into place?',
    yesNext: 'shoulder_dislocation',
    noNext: 'shoulder_deformity_check',
  },

  shoulder_dislocation: {
    id: 'shoulder_dislocation',
    question: '',
    diagnosis: 'Possible Shoulder Dislocation',
    selfCare: [],
    seekHelp: [
      'Your SHOULDER may be or may have been DISLOCATED',
      'See your doctor promptly',
      'Do not try to move the shoulder',
      'Immobilize and seek immediate care',
    ],
    recommendProviders: true,
  },

  shoulder_deformity_check: {
    id: 'shoulder_deformity_check',
    question: 'Does your upper arm look deformed or damaged?',
    yesNext: 'shoulder_fracture_humerus',
    noNext: 'shoulder_collarbone_check',
  },

  shoulder_fracture_humerus: {
    id: 'shoulder_fracture_humerus',
    question: '',
    diagnosis: 'Possible Humerus Fracture',
    selfCare: [
      'Immobilize the arm',
      'Do not try to move it',
    ],
    seekHelp: [
      'Your HUMERUS may be FRACTURED',
      'See your doctor promptly',
      'This requires immediate medical attention',
    ],
    recommendProviders: true,
  },

  shoulder_collarbone_check: {
    id: 'shoulder_collarbone_check',
    question: 'Is your collarbone painful to touch, or do you feel a bump on it?',
    yesNext: 'shoulder_collarbone_fracture',
    noNext: 'shoulder_separation_check',
  },

  shoulder_collarbone_fracture: {
    id: 'shoulder_collarbone_fracture',
    question: '',
    diagnosis: 'Possible Collarbone (Clavicle) Fracture',
    selfCare: [
      'Use an analgesic for pain relief',
      'Use a sling to bring comfort until it is checked',
    ],
    seekHelp: [
      'Your collarbone (CLAVICLE) may be FRACTURED',
      'Call your doctor',
      'Needs medical evaluation',
    ],
    recommendProducts: ['pain reliever', 'arm sling'],
    recommendProviders: true,
  },

  shoulder_separation_check: {
    id: 'shoulder_separation_check',
    question: 'Is there pain near the shoulder end of your collarbone, and does supporting or lifting the arm on the same side of the pain with the other arm reduce the pain?',
    yesNext: 'shoulder_separation',
    noNext: 'shoulder_rotator_cuff_tear_check',
  },

  shoulder_separation: {
    id: 'shoulder_separation',
    question: '',
    diagnosis: 'Possible Shoulder Separation',
    selfCare: [
      'Use an analgesic for pain relief',
      'Use a sling to bring comfort until it is checked',
    ],
    seekHelp: [
      'Your SHOULDER may be SEPARATED',
      'Call your doctor',
      'Medical evaluation needed',
    ],
    recommendProducts: ['pain reliever', 'arm sling'],
    recommendProviders: true,
  },

  shoulder_rotator_cuff_tear_check: {
    id: 'shoulder_rotator_cuff_tear_check',
    question: 'Did the pain start after a twisting movement, or does throwing movement make the pain worse, and does your shoulder feel weak?',
    yesNext: 'shoulder_rotator_cuff_tear',
    noNext: 'shoulder_fever_check',
  },

  shoulder_rotator_cuff_tear: {
    id: 'shoulder_rotator_cuff_tear',
    question: '',
    diagnosis: 'Possible Torn Rotator Cuff',
    selfCare: [
      'Rest the shoulder',
      'Avoid overhead movements',
      'Apply ice to reduce inflammation',
    ],
    seekHelp: [
      'You may have a TORN ROTATOR CUFF',
      'Call your doctor',
      'May require imaging and specific treatment',
    ],
    recommendProducts: ['ice pack', 'pain reliever'],
    recommendProviders: true,
  },

  shoulder_fever_check: {
    id: 'shoulder_fever_check',
    question: 'Do you have a fever?',
    yesNext: 'shoulder_redness_swelling_check',
    noNext: 'shoulder_joint_inflammation_check',
  },

  shoulder_redness_swelling_check: {
    id: 'shoulder_redness_swelling_check',
    question: 'Do you have redness or swelling around your shoulder?',
    yesNext: 'shoulder_infection',
    noNext: 'shoulder_recent_infection_check',
  },

  shoulder_infection: {
    id: 'shoulder_infection',
    question: '',
    diagnosis: 'URGENT: Possible Bursitis or Serious Infection',
    selfCare: [
      'Small, localized infections may be controlled with heat and a mild analgesic',
      'Do not delay seeking medical care',
    ],
    seekHelp: [
      'You may have BURSITIS or a serious INFECTION of the bone, the joint or the skin',
      'URGENT - See your doctor promptly',
      'Infection requires immediate medical attention',
    ],
    recommendProducts: ['warm compress', 'pain reliever'],
    recommendProviders: true,
  },

  shoulder_recent_infection_check: {
    id: 'shoulder_recent_infection_check',
    question: 'Have you had a sore throat or skin infection in the past month?',
    yesNext: 'shoulder_rheumatic_fever',
    noNext: 'shoulder_joint_inflammation_check',
  },

  shoulder_rheumatic_fever: {
    id: 'shoulder_rheumatic_fever',
    question: '',
    diagnosis: 'URGENT: Possible Rheumatic Fever',
    selfCare: [],
    seekHelp: [
      'These symptoms may be from RHEUMATIC FEVER, a reaction to a strep infection',
      'URGENT - See your doctor promptly',
      'This is a serious condition requiring immediate medical attention',
    ],
    recommendProviders: true,
  },

  shoulder_joint_inflammation_check: {
    id: 'shoulder_joint_inflammation_check',
    question: 'Do you have redness and swelling in your shoulder and other joints in your body?',
    yesNext: 'shoulder_arthritis_gout',
    noNext: 'shoulder_movement_pain_check',
  },

  shoulder_arthritis_gout: {
    id: 'shoulder_arthritis_gout',
    question: '',
    diagnosis: 'Possible Rheumatoid Arthritis or Gout',
    selfCare: [
      'Apply heat to the affected area',
      'Use an anti-inflammatory medicine for discomfort',
      'Rest the shoulder',
    ],
    seekHelp: [
      'You may have RHEUMATOID ARTHRITIS or GOUT, an inflammation of the shoulder joint',
      'See your doctor for proper diagnosis',
      'Treatment can help manage symptoms',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medication'],
    recommendProviders: true,
  },

  shoulder_movement_pain_check: {
    id: 'shoulder_movement_pain_check',
    question: 'Do you feel pain when you move your shoulder even when there is no redness or swelling?',
    yesNext: 'shoulder_bursitis_rotator_cuff',
    noNext: 'shoulder_stiffness_check',
  },

  shoulder_bursitis_rotator_cuff: {
    id: 'shoulder_bursitis_rotator_cuff',
    question: '',
    diagnosis: 'Possible Bursitis or Rotator Cuff Syndrome',
    selfCare: [
      'Use an anti-inflammatory medicine',
      'Apply heat to the shoulder',
      'Rest from aggravating activities',
      'Gentle range-of-motion exercises',
    ],
    seekHelp: [
      'You may have BURSITIS or ROTATOR CUFF SYNDROME',
      'If there is no improvement, see your doctor',
      'May need physical therapy',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medication'],
    recommendProviders: true,
  },

  shoulder_stiffness_check: {
    id: 'shoulder_stiffness_check',
    question: 'Does your shoulder feel stiff and uneasy to move?',
    yesNext: 'shoulder_frozen',
    noNext: 'shoulder_doctor',
  },

  shoulder_frozen: {
    id: 'shoulder_frozen',
    question: '',
    diagnosis: 'Possible Frozen Shoulder',
    selfCare: [
      'Apply heat before exercises',
      'Gentle stretching exercises',
      'Be patient - recovery can take time',
    ],
    seekHelp: [
      'You may be developing a FROZEN SHOULDER',
      'See your doctor for evaluation',
      'May benefit from physical therapy',
    ],
    recommendProducts: ['heating pad'],
    recommendProviders: true,
  },

  shoulder_doctor: {
    id: 'shoulder_doctor',
    question: '',
    diagnosis: 'Shoulder Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Rest and avoid aggravating activities',
      'Use ice or heat as needed',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },

  // HAND/WRIST/ARM PROBLEMS GUIDE
  limb_start: {
    id: 'limb_start',
    question: 'Did you fall on, hit or twist your arm, hand or wrist?',
    yesNext: 'limb_deformity_check',
    noNext: 'limb_movement_pain_check',
  },

  limb_deformity_check: {
    id: 'limb_deformity_check',
    question: 'Do you have deformity in your arm, hand or wrist?',
    yesNext: 'limb_fracture',
    noNext: 'limb_movement_pain_injury_check',
  },

  limb_fracture: {
    id: 'limb_fracture',
    question: '',
    diagnosis: 'URGENT: Probable Fracture',
    selfCare: [
      'Wrap the affected limb in cool, moist cloths',
      'Hold the arm still',
      'A sling may help reduce the pain',
      'Use a simple analgesic',
    ],
    seekHelp: [
      'You probably have a FRACTURE of a bone',
      'URGENT - See your doctor as soon as possible',
      'May need X-ray and immobilization',
    ],
    recommendProducts: ['ice pack', 'arm sling', 'pain reliever'],
    recommendProviders: true,
  },

  limb_movement_pain_injury_check: {
    id: 'limb_movement_pain_injury_check',
    question: 'Do you feel pain when you move your arm, hand or wrist?',
    yesNext: 'limb_sprain',
    noNext: 'limb_doctor_injury',
  },

  limb_sprain: {
    id: 'limb_sprain',
    question: '',
    diagnosis: 'Possible Sprain',
    selfCare: [
      'Apply ice to reduce swelling',
      'Immobilize the arm/wrist',
      'Rest the injured area',
      'Elevate when possible',
      'Use pain relievers as needed',
    ],
    seekHelp: [
      'If there is no fracture, the limb may be SPRAINED',
      'Check with your doctor if there is bruising or the pain is moderate to severe',
      'May need evaluation to rule out fracture',
    ],
    recommendProducts: ['ice pack', 'compression wrap', 'pain reliever'],
    recommendProviders: true,
  },

  limb_doctor_injury: {
    id: 'limb_doctor_injury',
    question: '',
    diagnosis: 'Arm/Hand/Wrist Injury - Consult Healthcare Provider',
    selfCare: [
      'Rest the injured area',
      'Apply ice if swelling',
      'Monitor symptoms',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'May need evaluation to assess injury',
    ],
    recommendProviders: true,
  },

  limb_movement_pain_check: {
    id: 'limb_movement_pain_check',
    question: 'Do you have pain in your arm, hand or wrist that get worse when you move?',
    yesNext: 'limb_tendinitis',
    noNext: 'limb_numbness_check',
  },

  limb_tendinitis: {
    id: 'limb_tendinitis',
    question: '',
    diagnosis: 'Possible Tendinitis',
    selfCare: [
      'Use an anti-inflammatory medicine',
      'Rest the affected area',
      'Apply heat',
      'Avoid repetitive movements',
    ],
    seekHelp: [
      'You may have TENDINITIS',
      'If there is no improvement in a week, see your doctor',
      'May benefit from physical therapy',
    ],
    recommendProducts: ['heating pad', 'anti-inflammatory medication'],
    recommendProviders: true,
  },

  limb_numbness_check: {
    id: 'limb_numbness_check',
    question: 'Do you have numb fingers or pain in your arm, hand or wrist, especially when you bend your wrist?',
    yesNext: 'limb_carpal_tunnel',
    noNext: 'limb_forearm_pain_check',
  },

  limb_carpal_tunnel: {
    id: 'limb_carpal_tunnel',
    question: '',
    diagnosis: 'Possible Carpal Tunnel Syndrome',
    selfCare: [
      'Use a wrist splint',
      'Use an anti-inflammatory medicine',
      'Take breaks from repetitive activities',
      'Adjust workstation ergonomics',
    ],
    seekHelp: [
      'You may have a compression of the median nerve called CARPAL TUNNEL SYNDROME',
      'If there is no improvement in one week, see your doctor',
      'Early treatment can prevent progression',
    ],
    recommendProducts: ['wrist splint', 'anti-inflammatory medication'],
    recommendProviders: true,
  },

  limb_forearm_pain_check: {
    id: 'limb_forearm_pain_check',
    question: 'Do you feel pain in your forearm when gripping a handle of hand?',
    yesNext: 'limb_tennis_elbow',
    noNext: 'limb_wrist_lump_check',
  },

  limb_tennis_elbow: {
    id: 'limb_tennis_elbow',
    question: '',
    diagnosis: 'Possible Tennis Elbow',
    selfCare: [
      'Rest the arm',
      'Use an anti-inflammatory medicine',
      'Apply ice after activities',
      'Avoid repetitive gripping',
    ],
    seekHelp: [
      'Your symptoms may be from TENNIS ELBOW',
      'See your doctor if there is no improvement',
      'May need elbow strap or physical therapy',
    ],
    recommendProducts: ['ice pack', 'anti-inflammatory medication', 'elbow strap'],
    recommendProviders: true,
  },

  limb_wrist_lump_check: {
    id: 'limb_wrist_lump_check',
    question: 'Do you have a swelling or firm lump on the back of your wrist?',
    yesNext: 'limb_ganglion_cyst',
    noNext: 'limb_infection_check',
  },

  limb_ganglion_cyst: {
    id: 'limb_ganglion_cyst',
    question: '',
    diagnosis: 'Possible Ganglion Cyst',
    selfCare: [
      'Monitor the cyst',
      'Avoid activities that aggravate it',
      'Usually harmless but can be uncomfortable',
    ],
    seekHelp: [
      'This may be a GANGLION CYST, a common tendon cyst',
      'See your doctor for confirmation of the diagnosis or when it becomes uncomfortable',
      'Treatment options available if needed',
    ],
    recommendProviders: true,
  },

  limb_infection_check: {
    id: 'limb_infection_check',
    question: 'Do you have a red streak up your arm or redness, swelling or pain in the skin?',
    yesNext: 'limb_infection',
    noNext: 'limb_joint_swelling_check',
  },

  limb_infection: {
    id: 'limb_infection',
    question: '',
    diagnosis: 'URGENT: Possible Infection',
    selfCare: [
      'Use antibiotic ointment on cuts',
      'Apply heat to areas of early infection before they spread',
      'Keep wound clean',
    ],
    seekHelp: [
      'These are all signs of INFECTION in the hand, wrist or arm',
      'URGENT - See your doctor promptly',
      'Infections can spread quickly and need treatment',
    ],
    recommendProducts: ['antibiotic ointment', 'warm compress'],
    recommendProviders: true,
  },

  limb_joint_swelling_check: {
    id: 'limb_joint_swelling_check',
    question: 'Do you have swelling and tenderness in one or more joints in your body?',
    yesNext: 'limb_joint_inflammation',
    noNext: 'limb_weakness_check',
  },

  limb_joint_inflammation: {
    id: 'limb_joint_inflammation',
    question: '',
    diagnosis: 'Possible Arthritis, Gout, or Joint Infection',
    selfCare: [
      'You may want to try an anti-inflammatory medicine',
      'Apply heat or ice as helps',
      'Rest affected joints',
    ],
    seekHelp: [
      'RHEUMATOID ARTHRITIS can cause redness and swelling in multiple joints',
      'GOUT usually occurs in just one joint',
      'INFECTION of the joint or bone can occur in any area',
      'See your doctor promptly for proper diagnosis',
    ],
    recommendProducts: ['anti-inflammatory medication', 'heating pad', 'ice pack'],
    recommendProviders: true,
  },

  limb_weakness_check: {
    id: 'limb_weakness_check',
    question: 'Do you have sudden or gradual weakness in your arms or legs, difficulty walking, or loss of muscle strength, especially after a recent fever or flu-like illness?',
    yesNext: 'limb_neurological_emergency',
    noNext: 'limb_doctor',
  },

  limb_neurological_emergency: {
    id: 'limb_neurological_emergency',
    question: '',
    diagnosis: 'URGENT: Possible Neurological Condition',
    selfCare: [],
    seekHelp: [
      'Polio or another neurological condition may be responsible',
      'Seek urgent medical evaluation immediately',
      'This requires immediate medical attention',
      'Do not delay - call your doctor or go to emergency room',
    ],
    recommendProviders: true,
  },

  limb_doctor: {
    id: 'limb_doctor',
    question: '',
    diagnosis: 'Hand/Wrist/Arm Problem - Consult Healthcare Provider',
    selfCare: [
      'Monitor your symptoms',
      'Rest and avoid aggravating activities',
      'Use ice or heat as needed',
    ],
    seekHelp: [
      'Please ask your doctor for help',
      'Professional evaluation needed',
    ],
    recommendProviders: true,
  },
};
