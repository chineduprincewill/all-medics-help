import React, { useState } from 'react';
import {
  Stethoscope, ChevronRight, AlertTriangle, Phone, ArrowLeft, CheckCircle, XCircle,
  Activity, ShoppingCart, MapPin, Thermometer, Eye, Heart, Hand, Droplet,
  Move, Users, User, FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { generalSymptomsFlow } from '../lib/generalSymptomsFlow';
import { headNeckFlow } from '../lib/headNeckFlow';
import { chestBreathingFlow } from '../lib/chestBreathingFlow';
import { upperLimbFlow } from '../lib/upperLimbFlow';
import { abdominalDigestiveFlow } from '../lib/abdominalDigestiveFlow';
import { backLowerLimbFlow } from '../lib/backLowerLimbFlow';
import { urinaryGenitalFlow } from '../lib/urinaryGenitalFlow';
import { injuriesFlow } from '../lib/injuriesFlow';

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

interface MedicalTerm {
  term: string;
  definition: string;
}

const medicalTerms: Record<string, string> = {
  'alopecia areata': 'An autoimmune condition that causes hair to fall out in small patches',
  'seborrhea': 'A skin condition that causes scaly patches and red skin, mainly on the scalp',
  'lichen planus': 'An inflammatory condition affecting the skin and mucous membranes',
  'ringworm': 'A fungal infection that causes a ring-shaped rash on the skin',
  'minoxidil': 'A medication applied to the scalp to stimulate hair growth',
  'meningitis': 'A serious infection causing inflammation of the membranes surrounding the brain and spinal cord',
  'subarachnoid hemorrhage': 'Bleeding in the space between the brain and surrounding membrane',
  'subdural hematoma': 'A collection of blood on the surface of the brain',
  'concussion': 'A mild traumatic brain injury that affects brain function',
  'stroke': 'A medical emergency where blood supply to part of the brain is interrupted',
  'sinusitis': 'Inflammation or swelling of the tissue lining the sinuses',
  'migraine': 'A neurological condition causing intense, debilitating headaches',
  'hypoglycemia': 'Low blood sugar levels',
  'gastroenteritis': 'Inflammation of the digestive tract causing diarrhea and vomiting',
  'bronchiolitis': 'Inflammation of the small airways in the lungs',
  'pneumonia': 'An infection that inflames air sacs in one or both lungs',
  'otitis media': 'Infection or inflammation of the middle ear',
  'otitis externa': 'Infection of the outer ear canal, also known as swimmer\'s ear',
  'appendicitis': 'Inflammation of the appendix requiring emergency treatment',
  'cellulitis': 'A bacterial skin infection that appears as a swollen, red area',
  'lymphangitis': 'Infection of the lymph vessels',
  'epiglottitis': 'Inflammation of the tissue that covers the trachea',
  'croup': 'A viral infection causing swelling in the airway',
  'pyelonephritis': 'A kidney infection, usually caused by bacteria',
  'mononucleosis': 'A viral infection causing fever, sore throat, and swollen lymph nodes',
  'diverticulitis': 'Inflammation of small pouches in the digestive tract',
  'pancreatitis': 'Inflammation of the pancreas',
  'hepatitis': 'Inflammation of the liver',
  'colitis': 'Inflammation of the inner lining of the colon',
  'pulmonary embolus': 'A blood clot that blocks an artery in the lung',
  'tuberculosis': 'A bacterial infection that mainly affects the lungs',
  'chickenpox': 'A highly contagious viral infection causing an itchy, blister-like rash',
  'fifth disease': 'A viral illness causing a distinctive red rash on the face',
  'measles': 'A highly contagious viral infection causing fever and red rash',
  'scarlet fever': 'A bacterial infection causing a sandpaper-like rash',
  'mumps': 'A viral infection affecting the salivary glands',
  'strep throat': 'A bacterial infection causing throat pain and inflammation',
  'pharyngitis': 'Inflammation of the pharynx causing a sore throat',
  'influenza': 'A contagious respiratory illness caused by flu viruses',
  'decongestants': 'Medications that relieve nasal stuffiness',
  'antihistamine': 'Medication that reduces or blocks histamines to relieve allergy symptoms',
  'analgesics': 'Pain-relieving medications',
  'anaphylaxis': 'A severe, life-threatening allergic reaction requiring immediate medical attention',
  'eczema': 'A condition that makes skin red, inflamed, itchy, and sometimes develops blisters',
  'hives': 'Raised, itchy welts on the skin caused by an allergic reaction',
  'tension headache': 'The most common type of headache, often caused by stress or muscle tension',
  'acetaminophen': 'A pain reliever and fever reducer (brand name: Tylenol)',
  'ibuprofen': 'A non-steroidal anti-inflammatory drug (NSAID) that reduces pain, fever, and inflammation',
  'conjunctivitis': 'Inflammation of the conjunctiva (the membrane covering the white part of the eye), commonly called pink eye',
  'tonsillitis': 'Inflammation of the tonsils, usually caused by viral or bacterial infection',
  'laryngitis': 'Inflammation of the voice box (larynx) causing hoarseness',
  'TMJ': 'Temporomandibular Joint disorder affecting the jaw joint and surrounding muscles',
  'lymphadenopathy': 'Swelling of lymph nodes, often in response to infection',
  'epistaxis': 'Medical term for nosebleed',
  'rhinitis': 'Inflammation of the nasal passages',
  'Bell\'s palsy': 'Sudden weakness or paralysis of facial muscles on one side of the face',
  'mastoiditis': 'A serious infection of the mastoid bone behind the ear',
  'canker sore': 'Small, painful ulcer inside the mouth, also called aphthous ulcer',
  'pleurisy': 'Inflammation of the tissues lining the lungs and chest cavity, causing sharp chest pain',
  'GERD': 'Gastroesophageal Reflux Disease - chronic acid reflux causing heartburn and chest discomfort',
  'bronchitis': 'Inflammation of the bronchial tubes causing cough and mucus production',
  'asthma': 'A chronic condition causing airways to narrow and swell, producing extra mucus',
  'pulmonary embolism': 'A blood clot that blocks an artery in the lung - medical emergency',
  'hyperventilation': 'Rapid or deep breathing often caused by anxiety or panic',
  'expectorant': 'Medication that helps loosen and expel mucus from the airways',
  'bronchodilator': 'Medication that opens airways by relaxing the muscles around them',
  'rescue inhaler': 'Fast-acting inhaler used to quickly relieve asthma or breathing symptoms',
  'rotator cuff': 'Group of muscles and tendons that stabilize the shoulder joint',
  'frozen shoulder': 'Condition causing stiffness and pain in the shoulder joint (adhesive capsulitis)',
  'tennis elbow': 'Pain on the outer elbow from overuse (lateral epicondylitis)',
  'golfer\'s elbow': 'Pain on the inner elbow from overuse (medial epicondylitis)',
  'carpal tunnel syndrome': 'Numbness and tingling in the hand from pressure on the median nerve',
  'trigger finger': 'Condition where finger catches or locks when bent',
  'bursitis': 'Inflammation of the fluid-filled sacs (bursae) that cushion joints',
  'tendinitis': 'Inflammation of a tendon causing pain and tenderness',
  'peptic ulcer': 'Sore in the lining of the stomach or small intestine',
  'gastritis': 'Inflammation of the stomach lining',
  'IBS': 'Irritable Bowel Syndrome - chronic condition affecting the large intestine',
  'cauda equina syndrome': 'Rare but serious condition where nerves at the base of the spinal cord are compressed',
  'sciatica': 'Pain radiating along the sciatic nerve from the lower back down the leg',
  'herniated disc': 'Condition where a spinal disc\'s soft center pushes through a crack in the outer casing',
  'lumbar strain': 'Injury to muscles or tendons in the lower back',
  'thoracic strain': 'Injury to muscles in the upper/middle back',
  'osteoarthritis': 'Degenerative joint disease causing cartilage breakdown',
  'labral tear': 'Tear in the cartilage ring that surrounds the hip socket',
  'trochanteric bursitis': 'Inflammation of the bursa on the outer side of the hip',
  'meniscus tear': 'Tear in the cartilage cushion of the knee',
  'ligament tear': 'Tear in the fibrous tissue connecting bones at a joint',
  'septic arthritis': 'Joint infection requiring immediate medical treatment',
  'gout': 'Type of arthritis caused by uric acid crystal buildup in joints',
  'patellofemoral pain syndrome': 'Pain in the front of the knee, also called runner\'s knee',
  'plantar fasciitis': 'Inflammation of the tissue running along the bottom of the foot',
  'achilles tendinitis': 'Inflammation of the Achilles tendon at the back of the ankle',
  'metatarsalgia': 'Pain and inflammation in the ball of the foot',
  'DVT': 'Deep Vein Thrombosis - blood clot in a deep vein, usually in the leg',
  'shin splints': 'Pain along the shin bone from overuse, common in runners',
  'stress fracture': 'Small crack in a bone caused by repetitive force or overuse',
  'IT band': 'Iliotibial band - thick band of tissue running along the outer thigh',
  'urinary retention': 'Inability to empty the bladder completely or at all',
  'hematuria': 'Medical term for blood in the urine',
  'kidney stone': 'Hard deposit of minerals that forms in the kidney',
  'UTI': 'Urinary Tract Infection - infection in any part of the urinary system',
  'overactive bladder': 'Condition causing sudden urge to urinate that may be difficult to control',
  'stress incontinence': 'Urine leakage during activities that increase abdominal pressure',
  'urge incontinence': 'Sudden, intense urge to urinate followed by involuntary loss of urine',
  'testicular torsion': 'Medical emergency where the spermatic cord twists, cutting off blood supply',
  'ectopic pregnancy': 'Pregnancy that occurs outside the uterus, usually in fallopian tube',
  'bacterial vaginosis': 'Bacterial infection causing vaginal discharge and odor',
  'yeast infection': 'Fungal infection causing itching, discharge, and irritation',
  'dysmenorrhea': 'Medical term for painful menstrual periods',
  'menorrhagia': 'Abnormally heavy or prolonged menstrual bleeding',
  'PCOS': 'Polycystic Ovary Syndrome - hormonal disorder causing enlarged ovaries with cysts',
  'endometriosis': 'Condition where tissue similar to uterine lining grows outside the uterus',
  'fracture': 'Partial or complete break in a bone',
  'dislocation': 'Injury where bones are forced out of their normal position in a joint',
  'sprain': 'Stretching or tearing of ligaments',
  'strain': 'Stretching or tearing of muscles or tendons',
  'laceration': 'Deep cut or tear in the skin or tissue',
  'contusion': 'Medical term for a bruise',
  'abrasion': 'Scrape or graze where skin is rubbed or scraped off',
  'first-degree burn': 'Superficial burn affecting only outer layer of skin',
  'second-degree burn': 'Burn affecting outer and underlying layer of skin, causing blisters',
  'third-degree burn': 'Severe burn destroying both layers of skin and possibly deeper tissue',
  'tetanus': 'Serious bacterial infection affecting the nervous system, preventable by vaccine',
  'rabies': 'Deadly viral disease transmitted through animal bites',
  'compartment syndrome': 'Serious condition involving increased pressure in a muscle compartment',
};

const MedicalTermTooltip: React.FC<{ text: string }> = ({ text }) => {
  const [hoveredTerm, setHoveredTerm] = useState<string | null>(null);

  const renderTextWithTooltips = (content: string) => {
    const sortedTerms = Object.keys(medicalTerms).sort((a, b) => b.length - a.length);

    const parts: { text: string; term?: string; isTerm: boolean }[] = [];
    let remainingText = content;
    let processedAnyTerm = false;

    for (const term of sortedTerms) {
      const regex = new RegExp(`\\b${term}\\b`, 'i');
      const match = regex.exec(remainingText);

      if (match) {
        const beforeMatch = remainingText.substring(0, match.index);
        const matchedText = match[0];
        const afterMatch = remainingText.substring(match.index + matchedText.length);

        if (beforeMatch) {
          parts.push({ text: beforeMatch, isTerm: false });
        }

        parts.push({ text: matchedText, term: term, isTerm: true });

        remainingText = afterMatch;
        processedAnyTerm = true;
        break;
      }
    }

    if (!processedAnyTerm) {
      return <>{content}</>;
    }

    if (remainingText) {
      return (
        <>
          {parts.map((part, idx) => {
            if (part.isTerm && part.term) {
              return (
                <span
                  key={idx}
                  className="relative inline-block cursor-help border-b border-dotted border-blue-500 text-blue-600"
                  onMouseEnter={() => setHoveredTerm(part.term!)}
                  onMouseLeave={() => setHoveredTerm(null)}
                >
                  {part.text}
                  {hoveredTerm === part.term && (
                    <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-3 bg-gray-900 text-white text-sm rounded-lg shadow-lg z-50 whitespace-normal">
                      {medicalTerms[part.term]}
                      <span className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900"></span>
                    </span>
                  )}
                </span>
              );
            }
            return <span key={idx}>{part.text}</span>;
          })}
          <MedicalTermTooltip text={remainingText} />
        </>
      );
    }

    return (
      <>
        {parts.map((part, idx) => {
          if (part.isTerm && part.term) {
            return (
              <span
                key={idx}
                className="relative inline-block cursor-help border-b border-dotted border-blue-500 text-blue-600"
                onMouseEnter={() => setHoveredTerm(part.term!)}
                onMouseLeave={() => setHoveredTerm(null)}
              >
                {part.text}
                {hoveredTerm === part.term && (
                  <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-64 p-3 bg-gray-900 text-white text-sm rounded-lg shadow-lg z-50 whitespace-normal">
                    {medicalTerms[part.term]}
                    <span className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1 border-4 border-transparent border-t-gray-900"></span>
                  </span>
                )}
              </span>
            );
          }
          return <span key={idx}>{part.text}</span>;
        })}
      </>
    );
  };

  return <>{renderTextWithTooltips(text)}</>;
};

export default function InteractiveSelfDiagnosis() {
  const [currentStep, setCurrentStep] = useState<string>('start');
  const [history, setHistory] = useState<string[]>([]);
  const navigate = useNavigate();

  const diagnosisFlow: Record<string, DiagnosisStep> = {
    start: {
      id: 'start',
      question: 'Select your main symptom category',
      yesNext: '',
      noNext: '',
    },

    // Import all general symptoms flow
    ...generalSymptomsFlow,

    // Import all head and neck flow
    ...headNeckFlow,

    // Import all chest and breathing flow
    ...chestBreathingFlow,

    // Import all upper limb flow
    ...upperLimbFlow,

    // Import all abdominal and digestive flow
    ...abdominalDigestiveFlow,

    // Import all back and lower limb flow
    ...backLowerLimbFlow,

    // Import all urinary and genital flow
    ...urinaryGenitalFlow,

    // Import all injuries flow
    ...injuriesFlow,

    // LEGACY - Keeping for backward compatibility but superseded by generalSymptomsFlow
    // HAIR LOSS GUIDE (now in generalSymptomsFlow)
    hair_loss_start_legacy: {
      id: 'hair_loss_start',
      question: 'Are you losing hair in small, clearly defined patches?',
      yesNext: 'hair_loss_patches_check',
      noNext: 'hair_loss_male_pattern',
    },
    hair_loss_patches_check: {
      id: 'hair_loss_patches_check',
      question: 'Check the appearance of those areas. Are they red, greasy, or itchy?',
      yesNext: 'hair_loss_scalp_condition',
      noNext: 'hair_loss_alopecia',
    },
    hair_loss_scalp_condition: {
      id: 'hair_loss_scalp_condition',
      question: '',
      diagnosis: 'Possible Scalp Condition',
      selfCare: [
        'See your doctor for proper diagnosis',
        'Avoid scratching the affected areas',
        'Keep scalp clean with gentle shampoo',
        'Avoid harsh hair products',
      ],
      seekHelp: [
        'Red, greasy, or itchy patches on scalp',
        'Hair loss in defined areas',
        'Scalp conditions such as seborrhea, lichen planus, or fungal infection like ringworm may be responsible',
        'Medical testing and treatment needed',
      ],
    },
    hair_loss_alopecia: {
      id: 'hair_loss_alopecia',
      question: '',
      diagnosis: 'Possible Alopecia Areata',
      selfCare: [
        'See your doctor for confirmation and treatment options',
        'Protect scalp from sun exposure',
        'Consider gentle scalp care',
        'Join support groups if needed',
      ],
      seekHelp: [
        'Smooth, round bald spots',
        'Alopecia areata may be responsible',
        'Professional diagnosis needed',
        'Treatment options available',
      ],
    },
    hair_loss_male_pattern: {
      id: 'hair_loss_male_pattern',
      question: 'Are you a man noticing slow thinning at the hairline or crown, especially with relatives who experienced similar balding?',
      yesNext: 'hair_loss_hereditary',
      noNext: 'hair_loss_chemical',
    },
    hair_loss_hereditary: {
      id: 'hair_loss_hereditary',
      question: '',
      diagnosis: 'Likely Male-Pattern Baldness',
      selfCare: [
        'Consider prescription minoxidil (results vary)',
        'Explore various treatment options with your doctor',
        'Use specialized shampoos (effectiveness varies)',
        'Accept natural aging process',
        'Maintain overall health',
      ],
      seekHelp: [
        'Gradual hair loss with family history',
        'Thinning at hairline or crown',
        'Consultation for treatment options',
        'Results vary by individual',
      ],
    },
    hair_loss_chemical: {
      id: 'hair_loss_chemical',
      question: 'Have you chemically treated your hair or frequently worn tight styles like braids or cornrows?',
      yesNext: 'hair_loss_damage',
      noNext: 'hair_loss_medication',
    },
    hair_loss_damage: {
      id: 'hair_loss_damage',
      question: '',
      diagnosis: 'Hair Damage from Treatments or Styles',
      selfCare: [
        'Stop harsh hair treatments immediately',
        'Avoid tight hairstyles',
        'Use gentle, nourishing hair products',
        'Allow hair to recover naturally',
        'Hair will grow again when stress is removed',
      ],
      seekHelp: [
        'Hair loss persists after stopping treatments',
        'Scalp damage or scarring',
        'Signs of infection',
      ],
    },
    hair_loss_medication: {
      id: 'hair_loss_medication',
      question: 'Are you taking new medications or treatment for cancer?',
      yesNext: 'hair_loss_meds',
      noNext: 'hair_loss_tired',
    },
    hair_loss_meds: {
      id: 'hair_loss_meds',
      question: '',
      diagnosis: 'Medication-Related Hair Loss',
      selfCare: [
        'Speak with your doctor about medication side effects',
        'Do not stop medications without consulting doctor',
        'Discuss alternative options if available',
        'Hair often regrows after treatment ends',
      ],
      seekHelp: [
        'Medicines, steroids or chemotherapy may cause hair shedding',
        'Consult with prescribing physician',
        'Discuss management options',
      ],
    },
    hair_loss_tired: {
      id: 'hair_loss_tired',
      question: 'Have you recently felt unusually tired, weak, or overwhelmed?',
      yesNext: 'hair_loss_deficiency',
      noNext: 'hair_loss_hormonal',
    },
    hair_loss_deficiency: {
      id: 'hair_loss_deficiency',
      question: '',
      diagnosis: 'Possible Nutritional or Hormonal Issues',
      selfCare: [
        'See your doctor for medical testing',
        'Blood tests may be needed',
        'Eat balanced, nutritious diet',
        'Manage stress levels',
      ],
      seekHelp: [
        'Unusual fatigue, weakness, or stress',
        'Nutritional deficiencies (iron or zinc) may be responsible',
        'Thyroid imbalance possible',
        'Medical testing recommended',
      ],
    },
    hair_loss_hormonal: {
      id: 'hair_loss_hormonal',
      question: 'Are you a woman over age 50, or who has childbirth in the last three months?',
      yesNext: 'hair_loss_hormones',
      noNext: 'hair_loss_doctor',
    },
    hair_loss_hormones: {
      id: 'hair_loss_hormones',
      question: '',
      diagnosis: 'Hormonal Hair Loss',
      selfCare: [
        'Hair loss after childbirth often corrects itself',
        'Care gently for your hair',
        'Use mild, nourishing products',
        'Be patient - hair typically regrows',
        'Maintain healthy diet',
        'Age-related changes are normal',
      ],
      seekHelp: [
        'Hair loss persists beyond 6 months postpartum',
        'Excessive shedding',
        'Other concerning symptoms',
      ],
    },
    hair_loss_doctor: {
      id: 'hair_loss_doctor',
      question: '',
      diagnosis: 'Hair Loss - Consult Healthcare Provider',
      selfCare: [
        'Schedule appointment with your doctor',
        'Document pattern and duration of hair loss',
        'List all medications and supplements',
        'Note any other symptoms',
      ],
      seekHelp: [
        'Unexplained hair loss',
        'Professional evaluation needed',
        'Multiple potential causes to investigate',
      ],
    },

    // HEADACHE GUIDE
    headache_guide_start: {
      id: 'headache_guide_start',
      question: 'Do you have headache along with fever, chills, body aches, nausea, vomiting, or diarrhea?',
      yesNext: 'headache_flu',
      noNext: 'headache_severe_check',
    },
    headache_flu: {
      id: 'headache_flu',
      question: '',
      diagnosis: 'Flu, Cold, or Viral Stomach Illness',
      selfCare: [
        'Treat symptoms with appropriate over-the-counter remedies',
        'Stay hydrated',
        'Rest adequately',
        'Use fever reducers as needed',
        'Eat light, easy-to-digest foods',
      ],
      seekHelp: [
        'Symptoms worsen or persist beyond 3-5 days',
        'High fever above 103°F',
        'Severe dehydration',
        'Difficulty breathing',
      ],
    },
    headache_severe_check: {
      id: 'headache_severe_check',
      question: 'Do you have severe headache with stiff neck, vomiting, and sensitivity to light (that is normal light hurt your eyes)?',
      yesNext: 'headache_meningitis_emergency',
      noNext: 'headache_head_injury',
    },
    headache_meningitis_emergency: {
      id: 'headache_meningitis_emergency',
      question: '',
      diagnosis: 'EMERGENCY: Possible Meningitis or Brain Hemorrhage',
      selfCare: ['EMERGENCY — Seek immediate medical care', 'Call 911 or go to emergency room'],
      seekHelp: [
        'Severe headache with stiff neck',
        'Vomiting',
        'Sensitivity to light',
        'Meningitis or subarachnoid hemorrhage may be responsible',
      ],
    },
    headache_head_injury: {
      id: 'headache_head_injury',
      question: 'Have you been knocked out or injured your head recently?',
      yesNext: 'headache_injury_urgent',
      noNext: 'headache_stroke_check',
    },
    headache_injury_urgent: {
      id: 'headache_injury_urgent',
      question: '',
      diagnosis: 'Head Injury - Contact Doctor Urgently',
      selfCare: [
        'Contact a doctor urgently',
        'Monitor for worsening symptoms',
        'Avoid physical activities',
        'Rest in quiet environment',
        'Have someone observe you',
      ],
      seekHelp: [
        'Recent head injury or knockout',
        'Subdural hematoma or concussion may be responsible',
        'Urgent medical evaluation needed',
        'Watch for confusion, drowsiness, or worsening symptoms',
      ],
    },
    headache_stroke_check: {
      id: 'headache_stroke_check',
      question: 'Are your arms and legs numb, weak or tingling, and your blood pressure consistently high?',
      yesNext: 'headache_stroke_emergency',
      noNext: 'headache_sinus',
    },
    headache_stroke_emergency: {
      id: 'headache_stroke_emergency',
      question: '',
      diagnosis: 'EMERGENCY: Possible Stroke',
      selfCare: ['EMERGENCY — Seek immediate medical care', 'Call 911 immediately'],
      seekHelp: [
        'Numbness, weakness or tingling in limbs',
        'High blood pressure',
        'Stroke, bleeding or blood clot in brain may be responsible',
        'Time-critical emergency',
      ],
    },
    headache_sinus: {
      id: 'headache_sinus',
      question: 'Do you have thick nasal discharge or pressure around your eyes?',
      yesNext: 'headache_sinusitis',
      noNext: 'headache_tension',
    },
    headache_sinusitis: {
      id: 'headache_sinusitis',
      question: '',
      diagnosis: 'Possible Sinus Infection',
      selfCare: [
        'Try cold medication for 48 hours',
        'Use decongestants',
        'Apply warm compress to face',
        'Stay hydrated',
        'Use saline nasal spray',
      ],
      seekHelp: [
        'No improvement after 48 hours',
        'Worsening symptoms',
        'High fever',
        'Severe facial pain',
      ],
    },
    headache_tension: {
      id: 'headache_tension',
      question: 'Do you feel tight, band-like pain around your temples or after long hours in one position or stress?',
      yesNext: 'headache_muscle_tension',
      noNext: 'headache_migraine_check',
    },
    headache_muscle_tension: {
      id: 'headache_muscle_tension',
      question: '',
      diagnosis: 'Tension Headache',
      selfCare: [
        'Rest in quiet environment',
        'Apply warmth to neck and shoulders',
        'Take mild pain reliever (analgesics)',
        'Practice stress management',
        'Gentle neck stretches',
        'Improve posture',
      ],
      seekHelp: [
        'Frequent tension headaches',
        'Headaches interfering with daily life',
        'No relief from over-the-counter medications',
      ],
    },
    headache_migraine_check: {
      id: 'headache_migraine_check',
      question: 'Is your headache intense pounding and one-sided pain with nausea or vomiting and sensitivity to light (that is normal light hurt your eyes)?',
      yesNext: 'headache_migraine_diagnosis',
      noNext: 'headache_vision',
    },
    headache_migraine_diagnosis: {
      id: 'headache_migraine_diagnosis',
      question: '',
      diagnosis: 'Possible Migraine',
      selfCare: [
        'See your doctor for proper diagnosis',
        'Rest in dark, quiet room',
        'Apply cold compress',
        'Take prescribed or over-the-counter migraine medication',
        'Avoid triggers (certain foods, stress, lack of sleep)',
      ],
      seekHelp: [
        'First migraine episode',
        'Frequent or severe migraines',
        'Migraines not responding to treatment',
        'New or unusual symptoms',
      ],
    },
    headache_vision: {
      id: 'headache_vision',
      question: 'Do your headaches occur after close and prolonged screen time?',
      yesNext: 'headache_eye_strain',
      noNext: 'headache_blood_sugar',
    },
    headache_eye_strain: {
      id: 'headache_eye_strain',
      question: '',
      diagnosis: 'Vision Strain or Eye Problems',
      selfCare: [
        'Go for eye examination',
        'See an optometrist or ophthalmologist',
        'Take regular breaks from screens (20-20-20 rule)',
        'Ensure proper lighting',
        'Adjust screen brightness and position',
      ],
      seekHelp: [
        'Frequent headaches with screen use',
        'Vision changes',
        'Eye strain or fatigue',
        'May need corrective lenses',
      ],
    },
    headache_blood_sugar: {
      id: 'headache_blood_sugar',
      question: 'Do your headaches occur with weakness or shakiness when you miss a meal?',
      yesNext: 'headache_hypoglycemia',
      noNext: 'headache_withdrawal',
    },
    headache_hypoglycemia: {
      id: 'headache_hypoglycemia',
      question: '',
      diagnosis: 'Low Blood Sugar (Hypoglycemia)',
      selfCare: [
        'Eat smaller, frequent meals',
        'Avoid high-sugar foods',
        'Include protein with each meal',
        'Don\'t skip meals',
        'Keep healthy snacks available',
      ],
      seekHelp: [
        'Frequent episodes of low blood sugar',
        'Diabetes or pre-diabetes concerns',
        'Severe symptoms',
      ],
    },
    headache_withdrawal: {
      id: 'headache_withdrawal',
      question: 'Are you trying to cut down on caffeine, alcohol or some other drug?',
      yesNext: 'headache_withdrawal_symptoms',
      noNext: 'headache_doctor',
    },
    headache_withdrawal_symptoms: {
      id: 'headache_withdrawal_symptoms',
      question: '',
      diagnosis: 'Withdrawal Symptoms',
      selfCare: [
        'Use simple pain relievers for temporary relief',
        'Stay hydrated',
        'Gradually reduce substance rather than abrupt stop',
        'Symptoms should fade within a few days',
        'Get adequate rest',
      ],
      seekHelp: [
        'Severe withdrawal symptoms',
        'Symptoms lasting beyond a week',
        'Difficulty managing withdrawal',
      ],
    },
    headache_doctor: {
      id: 'headache_doctor',
      question: '',
      diagnosis: 'Headache - Consult Healthcare Provider',
      selfCare: [
        'Schedule appointment with your doctor',
        'Keep headache diary (frequency, duration, triggers)',
        'Note any associated symptoms',
        'List all medications',
      ],
      seekHelp: [
        'Unexplained headaches',
        'Pattern changes in headaches',
        'Professional evaluation needed',
      ],
    },

    // FEVER GUIDE
    fever_guide_start: {
      id: 'fever_guide_start',
      question: 'Is the person a child?',
      yesNext: 'fever_child_age',
      noNext: 'fever_adult_temp_check',
    },

    // FEVER IN CHILDREN
    fever_child_age: {
      id: 'fever_child_age',
      question: 'Is the child three months old or younger with a temperature of 101°F (38.3°C) or higher?',
      yesNext: 'fever_child_infant',
      noNext: 'fever_child_high_temp',
    },
    fever_child_infant: {
      id: 'fever_child_infant',
      question: '',
      diagnosis: 'Infant Fever - See Doctor Promptly',
      selfCare: [
        'See your doctor promptly for treatment',
        'Monitor temperature',
        'Keep baby comfortable',
        'Ensure adequate hydration',
      ],
      seekHelp: [
        'Child is three months or younger',
        'Temperature 101°F (38.3°C) or higher',
        'May have minor infection or reaction to vaccination',
        'Prompt medical evaluation needed',
      ],
    },
    fever_child_high_temp: {
      id: 'fever_child_high_temp',
      question: 'Is the child\'s temperature 102°F (38.9°C) or higher and does not reduce with fever medication?',
      yesNext: 'fever_child_cough_check',
      noNext: 'fever_child_mild',
    },
    fever_child_mild: {
      id: 'fever_child_mild',
      question: 'Is the child\'s temperature up to 101°F (38.3°C) with the child being irritable or looking tired and having runny nose?',
      yesNext: 'fever_child_viral',
      noNext: 'fever_child_barking_cough',
    },
    fever_child_viral: {
      id: 'fever_child_viral',
      question: '',
      diagnosis: 'Common Viral Illness (Cold or Flu)',
      selfCare: [
        'Use non-aspirin fever reducers',
        'Use appropriate cold remedies',
        'Keep child hydrated',
        'Monitor symptoms',
      ],
      seekHelp: [
        'Symptoms last more than 2-3 days',
        'Symptoms worsen',
        'Ear or throat pain develops',
        'Difficulty breathing',
      ],
    },
    fever_child_barking_cough: {
      id: 'fever_child_barking_cough',
      question: 'Is the child\'s temperature up to 101°F (38.3°C) with the child having a barking cough?',
      yesNext: 'fever_child_croup',
      noNext: 'fever_child_diarrhea',
    },
    fever_child_croup: {
      id: 'fever_child_croup',
      question: '',
      diagnosis: 'Possible Croup or Epiglottitis - Call Doctor Immediately',
      selfCare: [
        'Call your doctor immediately',
        'Keep child calm',
        'Use humidifier or steam from shower',
        'Monitor breathing',
      ],
      seekHelp: [
        'Barking cough',
        'Croup or epiglottitis may be responsible',
        'Immediate medical attention needed',
        'Watch for breathing difficulty',
      ],
    },
    fever_child_diarrhea: {
      id: 'fever_child_diarrhea',
      question: 'Is the child\'s temperature up to 101°F (38.3°C) with diarrhea, nausea or vomiting?',
      yesNext: 'fever_child_gastro',
      noNext: 'fever_child_ear',
    },
    fever_child_gastro: {
      id: 'fever_child_gastro',
      question: '',
      diagnosis: 'Viral Gastroenteritis',
      selfCare: [
        'Monitor closely for dehydration',
        'Use non-aspirin fever medication',
        'Provide oral rehydration fluids',
        'Small frequent sips of clear liquids',
        'BRAT diet when able to eat',
      ],
      seekHelp: [
        'Signs of dehydration (dry mouth, no tears, decreased urination)',
        'Severe symptoms',
        'Blood in stool',
        'High fever persists',
      ],
    },
    fever_child_ear: {
      id: 'fever_child_ear',
      question: 'Is the child irritable and pulling the ear?',
      yesNext: 'fever_child_ear_infection',
      noNext: 'fever_child_stomach',
    },
    fever_child_ear_infection: {
      id: 'fever_child_ear_infection',
      question: '',
      diagnosis: 'Possible Ear Infection or Teething',
      selfCare: [
        'See your doctor as soon as possible',
        'Use non-aspirin pain reliever',
        'Apply warm compress to ear',
        'Keep child comfortable',
      ],
      seekHelp: [
        'Child pulling or rubbing ear',
        'Teething pain or otitis media may be responsible',
        'Medical examination and testing needed',
      ],
    },
    fever_child_stomach: {
      id: 'fever_child_stomach',
      question: 'Is the child complaining of stomach pain or nausea, or has vomiting occurred?',
      yesNext: 'fever_child_appendicitis',
      noNext: 'fever_child_wound',
    },
    fever_child_appendicitis: {
      id: 'fever_child_appendicitis',
      question: '',
      diagnosis: 'Possible Appendicitis - See Doctor Immediately',
      selfCare: [
        'See your doctor immediately',
        'Do not give pain medication until evaluated',
        'Do not give food or drink',
        'Monitor for worsening pain',
      ],
      seekHelp: [
        'Stomach pain starting near center, shifting to lower right',
        'Fever with vomiting',
        'Appendicitis may be responsible',
        'Emergency evaluation needed',
      ],
    },
    fever_child_wound: {
      id: 'fever_child_wound',
      question: 'Does the child have a wound or cut that is swollen, tender and red?',
      yesNext: 'fever_child_cellulitis',
      noNext: 'fever_child_sore_throat',
    },
    fever_child_cellulitis: {
      id: 'fever_child_cellulitis',
      question: '',
      diagnosis: 'Possible Skin Infection (Cellulitis) - See Doctor Immediately',
      selfCare: [
        'See your doctor immediately',
        'Keep wound clean',
        'Elevate affected area if possible',
        'Monitor for spreading redness',
      ],
      seekHelp: [
        'Swollen, tender, red wound',
        'Cellulitis may be responsible',
        'Immediate treatment needed',
        'May require antibiotics',
      ],
    },
    fever_child_sore_throat: {
      id: 'fever_child_sore_throat',
      question: 'Is the child\'s temperature up to 101°F (38.3°C) with sore throat?',
      yesNext: 'fever_child_strep',
      noNext: 'fever_child_cough_check',
    },
    fever_child_strep: {
      id: 'fever_child_strep',
      question: '',
      diagnosis: 'Possible Strep Throat',
      selfCare: [
        'Use non-aspirin fever reducing medication',
        'See your doctor for strep test',
        'Keep child hydrated',
        'Encourage rest',
      ],
      seekHelp: [
        'Sore throat with fever',
        'Strep throat or viral pharyngitis may be responsible',
        'Medical testing needed',
      ],
    },
    fever_child_cough_check: {
      id: 'fever_child_cough_check',
      question: 'Is the child coughing up mucus with breathing that is rapid and sounds tight?',
      yesNext: 'fever_child_pneumonia',
      noNext: 'fever_child_very_ill',
    },
    fever_child_pneumonia: {
      id: 'fever_child_pneumonia',
      question: '',
      diagnosis: 'Possible Bronchiolitis or Pneumonia - See Doctor Soon',
      selfCare: [
        'See your doctor as soon as possible',
        'Monitor breathing closely',
        'Use humidifier',
        'Keep child hydrated',
      ],
      seekHelp: [
        'Coughing up mucus',
        'Rapid or labored breathing',
        'Tight-sounding breath',
        'Bronchiolitis or pneumonia may be responsible',
      ],
    },
    fever_child_very_ill: {
      id: 'fever_child_very_ill',
      question: 'Is the child very ill with headache, vomiting, and a stiff neck?',
      yesNext: 'fever_child_meningitis',
      noNext: 'fever_child_blisters',
    },
    fever_child_meningitis: {
      id: 'fever_child_meningitis',
      question: '',
      diagnosis: 'EMERGENCY: Possible Meningitis',
      selfCare: ['Seek medical care immediately', 'Call 911 or go to emergency room'],
      seekHelp: [
        'Very ill child',
        'Headache, vomiting, stiff neck',
        'Meningitis may be responsible',
        'Life-threatening emergency',
      ],
    },
    fever_child_blisters: {
      id: 'fever_child_blisters',
      question: 'Are there blisters scattered over the child\'s face, chest, stomach and back?',
      yesNext: 'fever_child_chickenpox',
      noNext: 'fever_child_fifth_disease',
    },
    fever_child_chickenpox: {
      id: 'fever_child_chickenpox',
      question: '',
      diagnosis: 'Possible Chickenpox - See Doctor',
      selfCare: [
        'See your doctor',
        'Use non-aspirin fever medication',
        'Apply calamine lotion for itching',
        'Keep child comfortable',
        'Trim nails to prevent scratching',
      ],
      seekHelp: [
        'Blisters over face, chest, stomach, back',
        'Chickenpox may be responsible',
        'Medical confirmation needed',
        'Keep away from others until scabs form',
      ],
    },
    fever_child_fifth_disease: {
      id: 'fever_child_fifth_disease',
      question: 'Does the child have high fever but look active with red rash on the face which appeared 4-5 days later?',
      yesNext: 'fever_child_fifth',
      noNext: 'fever_child_rash_spread',
    },
    fever_child_fifth: {
      id: 'fever_child_fifth',
      question: '',
      diagnosis: 'Possible Fifth Disease - See Doctor',
      selfCare: [
        'See your doctor',
        'Use non-aspirin fever-reducing medication',
        'Keep child comfortable',
        'Monitor symptoms',
      ],
      seekHelp: [
        'High fever with activity',
        'Red rash on face 4-5 days after fever',
        'Fifth disease may be responsible',
      ],
    },
    fever_child_rash_spread: {
      id: 'fever_child_rash_spread',
      question: 'Does the child have red rash with small bumps that spread downward from the face which started with fever and sore throat?',
      yesNext: 'fever_child_measles_scarlet',
      noNext: 'fever_child_swelling',
    },
    fever_child_measles_scarlet: {
      id: 'fever_child_measles_scarlet',
      question: '',
      diagnosis: 'Possible Measles or Scarlet Fever - See Doctor',
      selfCare: [
        'See your doctor',
        'Isolate child from others',
        'Use fever reducers',
        'Keep comfortable',
      ],
      seekHelp: [
        'Red rash spreading from face downward',
        'Fever and sore throat',
        'Larger bumps may indicate measles',
        'Sandpaper-like bumps may indicate scarlet fever',
      ],
    },
    fever_child_swelling: {
      id: 'fever_child_swelling',
      question: 'Are there swellings under one or both sides of the child\'s jaws?',
      yesNext: 'fever_child_mumps',
      noNext: 'fever_child_viral_simple',
    },
    fever_child_mumps: {
      id: 'fever_child_mumps',
      question: '',
      diagnosis: 'Possible Mumps - See Doctor',
      selfCare: [
        'See your doctor',
        'Use pain relievers and fever reducers',
        'Soft foods and liquids',
        'Keep child isolated',
      ],
      seekHelp: [
        'Swelling under one or both sides of jaw',
        'Fever',
        'Mumps may be responsible',
      ],
    },
    fever_child_viral_simple: {
      id: 'fever_child_viral_simple',
      question: 'Does the child have a high fever with either diarrhea or a runny nose?',
      yesNext: 'fever_child_simple_viral',
      noNext: 'fever_child_urinary',
    },
    fever_child_simple_viral: {
      id: 'fever_child_simple_viral',
      question: '',
      diagnosis: 'Simple Viral Infection - See Doctor',
      selfCare: [
        'See your doctor',
        'Keep child hydrated',
        'Use fever reducers',
        'Monitor symptoms',
      ],
      seekHelp: [
        'High fever with diarrhea or runny nose',
        'Simple viral infection may be responsible',
      ],
    },
    fever_child_urinary: {
      id: 'fever_child_urinary',
      question: 'Does your child have pain or burning with urination, or have back pain?',
      yesNext: 'fever_child_kidney',
      noNext: 'fever_child_doctor',
    },
    fever_child_kidney: {
      id: 'fever_child_kidney',
      question: '',
      diagnosis: 'Possible Kidney Infection - See Doctor',
      selfCare: [
        'See your doctor',
        'Encourage fluid intake',
        'Monitor temperature',
        'May need antibiotics',
      ],
      seekHelp: [
        'Pain or burning with urination',
        'Back pain',
        'Kidney infection (pyelonephritis) may be responsible',
      ],
    },
    fever_child_doctor: {
      id: 'fever_child_doctor',
      question: '',
      diagnosis: 'Child Fever - Consult Healthcare Provider',
      selfCare: [
        'Contact your doctor for guidance',
        'Monitor temperature regularly',
        'Keep child hydrated',
        'Use appropriate fever reducers',
      ],
      seekHelp: [
        'Fever without clear cause',
        'Professional evaluation needed',
      ],
    },

    // ADULT FEVER
    fever_adult_temp_check: {
      id: 'fever_adult_temp_check',
      question: 'Does your temperature stay between 97°F (36.1°C) and 102°F (38.9°C)?',
      yesNext: 'fever_adult_cough_throat',
      noNext: 'fever_adult_very_high',
    },
    fever_adult_cough_throat: {
      id: 'fever_adult_cough_throat',
      question: 'Do you have a dry cough and sore throat with tiredness or headaches?',
      yesNext: 'fever_adult_cold_flu',
      noNext: 'fever_adult_gi',
    },
    fever_adult_cold_flu: {
      id: 'fever_adult_cold_flu',
      question: '',
      diagnosis: 'Mild Viral Illness (Cold or Flu)',
      selfCare: [
        'Use fever-reducing medication',
        'Use decongestants for congestion',
        'Rest adequately',
        'Stay hydrated',
        'Gargle with salt water',
      ],
      seekHelp: [
        'No improvement within 48 hours',
        'Symptoms worsen',
        'High fever develops',
        'Difficulty breathing',
      ],
    },
    fever_adult_gi: {
      id: 'fever_adult_gi',
      question: 'Do you have aches, chills, nausea, vomiting, cramps or diarrhea?',
      yesNext: 'fever_adult_gastro',
      noNext: 'fever_adult_mucus',
    },
    fever_adult_gastro: {
      id: 'fever_adult_gastro',
      question: '',
      diagnosis: 'Gastroenteritis',
      selfCare: [
        'Use fever-reducing medication',
        'Use antidiarrheal medicine',
        'Use anti-cramping medicine',
        'Stay hydrated with clear fluids',
        'BRAT diet when able to eat',
      ],
      seekHelp: [
        'Vomiting lasting longer than 12 hours',
        'Severe or bloody diarrhea',
        'Signs of dehydration',
        'High fever persists',
      ],
    },
    fever_adult_mucus: {
      id: 'fever_adult_mucus',
      question: 'Are you coughing up yellow, green or tan mucus?',
      yesNext: 'fever_adult_bronchitis',
      noNext: 'fever_adult_meningitis_check',
    },
    fever_adult_bronchitis: {
      id: 'fever_adult_bronchitis',
      question: '',
      diagnosis: 'Possible Bronchitis or Pneumonia',
      selfCare: [
        'Try over-the-counter remedies first',
        'Stay hydrated',
        'Use humidifier',
        'Rest',
      ],
      seekHelp: [
        'Over-the-counter remedies don\'t help',
        'High fever',
        'Difficulty breathing',
        'Chest pain',
      ],
    },
    fever_adult_meningitis_check: {
      id: 'fever_adult_meningitis_check',
      question: 'Do you have severe headache with stiff neck, vomiting, drowsiness and sensitivity to light (that is normal light hurt your eyes)?',
      yesNext: 'fever_adult_meningitis',
      noNext: 'fever_adult_recurring',
    },
    fever_adult_meningitis: {
      id: 'fever_adult_meningitis',
      question: '',
      diagnosis: 'EMERGENCY: Possible Meningitis',
      selfCare: ['EMERGENCY — Seek immediate medical care', 'Call 911 or go to emergency room'],
      seekHelp: [
        'Severe headache with stiff neck',
        'Vomiting and drowsiness',
        'Sensitivity to light',
        'Meningitis may be responsible',
      ],
    },
    fever_adult_recurring: {
      id: 'fever_adult_recurring',
      question: 'Do your fevers come and go with night sweats or swollen lymph nodes?',
      yesNext: 'fever_adult_serious_infection',
      noNext: 'fever_adult_prolonged',
    },
    fever_adult_serious_infection: {
      id: 'fever_adult_serious_infection',
      question: '',
      diagnosis: 'Possible Serious Infection - See Doctor Urgently',
      selfCare: [
        'See your doctor urgently',
        'Document fever patterns',
        'Note night sweats and swollen areas',
        'List all symptoms',
      ],
      seekHelp: [
        'Recurring fevers',
        'Night sweats',
        'Swollen lymph nodes',
        'Tuberculosis or immune-related illness may be responsible',
      ],
    },
    fever_adult_prolonged: {
      id: 'fever_adult_prolonged',
      question: 'Do you have sore throat and tiredness along with mild fevers that have come and gone for weeks?',
      yesNext: 'fever_adult_mono',
      noNext: 'fever_adult_moderate_check',
    },
    fever_adult_mono: {
      id: 'fever_adult_mono',
      question: '',
      diagnosis: 'Possible Mononucleosis',
      selfCare: [
        'See your doctor',
        'Rest adequately',
        'Stay hydrated',
        'Avoid strenuous activities',
        'Use pain relievers for symptoms',
      ],
      seekHelp: [
        'Prolonged fatigue with recurring fevers',
        'Sore throat for weeks',
        'Mononucleosis may be responsible',
      ],
    },
    fever_adult_moderate_check: {
      id: 'fever_adult_moderate_check',
      question: 'Does your temperature remain between 101°F (38.3°C) and 103°F (39.4°C) consistently?',
      yesNext: 'fever_adult_headache_throat',
      noNext: 'fever_adult_very_high',
    },
    fever_adult_headache_throat: {
      id: 'fever_adult_headache_throat',
      question: 'Do you have headaches and sore throat?',
      yesNext: 'fever_adult_viral_strep',
      noNext: 'fever_adult_stomach_pain',
    },
    fever_adult_viral_strep: {
      id: 'fever_adult_viral_strep',
      question: '',
      diagnosis: 'Viral Illness or Strep Throat',
      selfCare: [
        'Use fever and cold medications',
        'Gargle with warm salt water',
        'Rest and stay hydrated',
      ],
      seekHelp: [
        'No improvement in 48 hours',
        'Worsening symptoms',
        'Difficulty swallowing',
      ],
    },
    fever_adult_stomach_pain: {
      id: 'fever_adult_stomach_pain',
      question: 'Do you have stomach pain, nausea and/or vomiting?',
      yesNext: 'fever_adult_abdominal_emergency',
      noNext: 'fever_adult_wound',
    },
    fever_adult_abdominal_emergency: {
      id: 'fever_adult_abdominal_emergency',
      question: '',
      diagnosis: 'EMERGENCY: Possible Serious Abdominal Condition',
      selfCare: ['EMERGENCY — Seek medical care immediately', 'Go to emergency room'],
      seekHelp: [
        'Stomach pain with fever',
        'Nausea and/or vomiting',
        'Appendicitis, diverticulitis, pancreatitis, hepatitis or colitis may be responsible',
      ],
    },
    fever_adult_wound: {
      id: 'fever_adult_wound',
      question: 'Is there a wound and a red streak or sore that is open on your arm or leg?',
      yesNext: 'fever_adult_cellulitis',
      noNext: 'fever_adult_ear_pain',
    },
    fever_adult_cellulitis: {
      id: 'fever_adult_cellulitis',
      question: '',
      diagnosis: 'Possible Skin or Lymph System Infection',
      selfCare: [
        'Apply heat to affected area',
        'Keep area clean',
        'Monitor for spreading infection',
      ],
      seekHelp: [
        'Red streak from wound',
        'Open sore with fever',
        'Cellulitis or lymphangitis may be responsible',
        'See doctor if infection worsens',
      ],
    },
    fever_adult_ear_pain: {
      id: 'fever_adult_ear_pain',
      question: 'Does your ear hurt deep inside with or without pulling your earlobe?',
      yesNext: 'fever_adult_ear_infection',
      noNext: 'fever_adult_heat',
    },
    fever_adult_ear_infection: {
      id: 'fever_adult_ear_infection',
      question: '',
      diagnosis: 'Ear Infection - See Doctor',
      selfCare: [
        'See your doctor',
        'Apply warm compress',
        'Use pain relievers',
        'Keep ear dry',
      ],
      seekHelp: [
        'Deep ear pain',
        'Pain with or without pulling earlobe',
        'Otitis media or swimmer\'s ear may be responsible',
      ],
    },
    fever_adult_heat: {
      id: 'fever_adult_heat',
      question: 'Have you been exposed to hot (high temperature) weather?',
      yesNext: 'fever_adult_heat_exhaustion',
      noNext: 'fever_adult_medication',
    },
    fever_adult_heat_exhaustion: {
      id: 'fever_adult_heat_exhaustion',
      question: '',
      diagnosis: 'Possible Heat Exhaustion',
      selfCare: [
        'Rest in cool location immediately',
        'Drink cool liquids',
        'Remove excess clothing',
        'Apply cool compresses',
      ],
      seekHelp: [
        'Temperature doesn\'t return to normal',
        'Confusion or altered mental state',
        'See doctor immediately if no improvement',
      ],
    },
    fever_adult_medication: {
      id: 'fever_adult_medication',
      question: 'Are you taking a new medicine?',
      yesNext: 'fever_adult_med_reaction',
      noNext: 'fever_adult_very_high',
    },
    fever_adult_med_reaction: {
      id: 'fever_adult_med_reaction',
      question: '',
      diagnosis: 'Possible Medication Side Effect',
      selfCare: [
        'See your doctor',
        'Do not stop medication without medical advice',
        'List all medications and supplements',
        'Note when fever started',
      ],
      seekHelp: [
        'New medication',
        'Medication side effects may be responsible',
        'Professional evaluation needed',
      ],
    },
    fever_adult_very_high: {
      id: 'fever_adult_very_high',
      question: 'Does your temperature stay above 103°F (39.4°C)?',
      yesNext: 'fever_adult_very_high_cough',
      noNext: 'fever_adult_doctor',
    },
    fever_adult_very_high_cough: {
      id: 'fever_adult_very_high_cough',
      question: 'Are you coughing mucus or having short breath?',
      yesNext: 'fever_adult_pneumonia_pe',
      noNext: 'fever_adult_urinary_check',
    },
    fever_adult_pneumonia_pe: {
      id: 'fever_adult_pneumonia_pe',
      question: '',
      diagnosis: 'EMERGENCY: Possible Pneumonia or Pulmonary Embolus',
      selfCare: ['Call your doctor immediately', 'Pulmonary embolus is a medical emergency'],
      seekHelp: [
        'Very high fever above 103°F',
        'Coughing mucus or shortness of breath',
        'Pneumonia or pulmonary embolus may be responsible',
      ],
    },
    fever_adult_urinary_check: {
      id: 'fever_adult_urinary_check',
      question: 'Do you have pain or burning with urination, or have back pain?',
      yesNext: 'fever_adult_kidney',
      noNext: 'fever_adult_meningitis_recheck',
    },
    fever_adult_kidney: {
      id: 'fever_adult_kidney',
      question: '',
      diagnosis: 'Possible Kidney Infection - See Doctor',
      selfCare: [
        'See your doctor',
        'Drink plenty of water',
        'Use pain relievers',
        'Monitor symptoms',
      ],
      seekHelp: [
        'Pain or burning with urination',
        'Back pain with fever',
        'Kidney infection (pyelonephritis) may be responsible',
      ],
    },
    fever_adult_meningitis_recheck: {
      id: 'fever_adult_meningitis_recheck',
      question: 'Do you have headache, stiff neck, vomiting, or sensitivity to light (that is normal light hurt your eyes)?',
      yesNext: 'fever_adult_meningitis_emergency',
      noNext: 'fever_adult_heat_stroke',
    },
    fever_adult_meningitis_emergency: {
      id: 'fever_adult_meningitis_emergency',
      question: '',
      diagnosis: 'EMERGENCY: Possible Meningitis',
      selfCare: ['EMERGENCY — Seek immediate medical care', 'Call 911 or go to emergency room'],
      seekHelp: [
        'Headache, stiff neck, vomiting',
        'Sensitivity to light',
        'Meningitis may be responsible',
      ],
    },
    fever_adult_heat_stroke: {
      id: 'fever_adult_heat_stroke',
      question: 'Have you been in hot weather and feel hot, confused but not sweating?',
      yesNext: 'fever_adult_heat_stroke_emergency',
      noNext: 'fever_adult_doctor',
    },
    fever_adult_heat_stroke_emergency: {
      id: 'fever_adult_heat_stroke_emergency',
      question: '',
      diagnosis: 'EMERGENCY: Possible Heat Stroke',
      selfCare: ['EMERGENCY — Get help to keep cool and get medical care', 'Call 911 immediately'],
      seekHelp: [
        'Hot weather exposure',
        'Confusion without sweating',
        'Heat stroke may be responsible',
        'Life-threatening emergency',
      ],
    },
    fever_adult_doctor: {
      id: 'fever_adult_doctor',
      question: '',
      diagnosis: 'Fever - Consult Healthcare Provider',
      selfCare: [
        'See your doctor for further investigation',
        'Document fever patterns',
        'Note all symptoms',
        'List medications',
      ],
      seekHelp: [
        'Fever without clear cause',
        'Professional evaluation needed',
      ],
    },

    // COLD AND FLU GUIDE
    cold_flu_start: {
      id: 'cold_flu_start',
      question: 'Do you have a fever?',
      yesNext: 'cold_flu_fever_headache',
      noNext: 'cold_flu_runny_nose',
    },
    cold_flu_fever_headache: {
      id: 'cold_flu_fever_headache',
      question: 'Do you have a headache and sore throat without nasal drainage?',
      yesNext: 'cold_flu_strep',
      noNext: 'cold_flu_aches',
    },
    cold_flu_strep: {
      id: 'cold_flu_strep',
      question: '',
      diagnosis: 'Possible Strep Throat',
      selfCare: [
        'See your doctor if symptoms last longer than 48 hours',
        'Gargle with warm salt water',
        'Use pain relievers',
        'Stay hydrated',
        'Rest',
      ],
      seekHelp: [
        'Fever with headache and sore throat',
        'No nasal drainage',
        'Symptoms lasting more than 48 hours',
        'Strep throat may be responsible',
      ],
    },
    cold_flu_aches: {
      id: 'cold_flu_aches',
      question: 'Do you have aches, chills, sore throat, runny nose and cough?',
      yesNext: 'cold_flu_influenza',
      noNext: 'cold_flu_stomach',
    },
    cold_flu_influenza: {
      id: 'cold_flu_influenza',
      question: '',
      diagnosis: 'Flu (Influenza)',
      selfCare: [
        'Use prescription antiviral medication if available',
        'See your doctor for evaluation',
        'Rest adequately',
        'Stay hydrated',
        'Use fever reducers',
        'Isolate from others',
      ],
      seekHelp: [
        'Aches, chills, sore throat, runny nose, cough',
        'Flu symptoms',
        'See doctor for possible antiviral medication',
        'Most effective if started early',
      ],
    },
    cold_flu_stomach: {
      id: 'cold_flu_stomach',
      question: 'Do you have aches, sore throat, nausea, or vomiting and diarrhea?',
      yesNext: 'cold_flu_gastro',
      noNext: 'cold_flu_runny_nose',
    },
    cold_flu_gastro: {
      id: 'cold_flu_gastro',
      question: '',
      diagnosis: 'Stomach Flu (Gastroenteritis)',
      selfCare: [
        'Use antidiarrheal medicine',
        'Use anti-cramping medicine',
        'Stay hydrated with clear fluids',
        'Rest',
        'BRAT diet when able to eat',
      ],
      seekHelp: [
        'Severe dehydration',
        'Vomiting lasting more than 12 hours',
        'Bloody diarrhea',
        'High fever',
      ],
    },
    cold_flu_runny_nose: {
      id: 'cold_flu_runny_nose',
      question: 'Are you sneezing with runny nose and itching eyes and/or nose?',
      yesNext: 'cold_flu_allergies',
      noNext: 'cold_flu_headache_tired',
    },
    cold_flu_allergies: {
      id: 'cold_flu_allergies',
      question: '',
      diagnosis: 'Possible Allergies',
      selfCare: [
        'Use antihistamine medication from pharmacy',
        'Avoid known allergens',
        'Use saline nasal spray',
        'Keep windows closed during high pollen',
      ],
      seekHelp: [
        'Symptoms don\'t improve with antihistamines',
        'Severe symptoms',
        'Difficulty breathing',
        'See doctor for evaluation and possible allergy testing',
      ],
    },
    cold_flu_headache_tired: {
      id: 'cold_flu_headache_tired',
      question: 'Do you have headache, sore throat and runny nose with tiredness?',
      yesNext: 'cold_flu_common_cold',
      noNext: 'cold_flu_mucus',
    },
    cold_flu_common_cold: {
      id: 'cold_flu_common_cold',
      question: '',
      diagnosis: 'Common Cold',
      selfCare: [
        'Use medication for specific cold symptoms',
        'Rest adequately',
        'Stay hydrated',
        'Use pain relievers as needed',
        'Gargle with warm salt water',
        'Use humidifier',
      ],
      seekHelp: [
        'Symptoms worsen or don\'t improve after 7-10 days',
        'High fever develops',
        'Difficulty breathing',
        'Severe headache',
      ],
    },
    cold_flu_mucus: {
      id: 'cold_flu_mucus',
      question: 'Is your cough or nasal discharge producing thick yellow, green, or tan mucus?',
      yesNext: 'cold_flu_bronchitis_sinusitis',
      noNext: 'cold_flu_doctor',
    },
    cold_flu_bronchitis_sinusitis: {
      id: 'cold_flu_bronchitis_sinusitis',
      question: '',
      diagnosis: 'Possible Bronchitis or Sinusitis',
      selfCare: [
        'See your doctor',
        'Use humidifier',
        'Stay hydrated',
        'Rest',
        'May need antibiotics',
      ],
      seekHelp: [
        'Thick yellow, green, or tan mucus',
        'Bronchitis or sinusitis may be responsible',
        'Medical evaluation needed',
      ],
    },
    cold_flu_doctor: {
      id: 'cold_flu_doctor',
      question: '',
      diagnosis: 'Cold/Flu Symptoms - Consult Healthcare Provider',
      selfCare: [
        'Contact your doctor for guidance',
        'Monitor symptoms',
        'Rest and stay hydrated',
        'Use over-the-counter symptom relievers',
      ],
      seekHelp: [
        'Unclear diagnosis',
        'Symptoms don\'t fit typical patterns',
        'Professional evaluation needed',
      ],
    },
  };

  const emergencyWarning = (
    <div className="bg-red-50 border-l-4 border-red-500 p-6 mb-6">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
        <div>
          <h3 className="text-lg font-semibold text-red-900 mb-2">When to Seek Emergency Care</h3>
          <p className="text-red-800 mb-3">
            Call emergency services immediately if you experience:
          </p>
          <ul className="list-disc list-inside space-y-1 text-red-800">
            <li>Chest pain or pressure</li>
            <li>Difficulty breathing or shortness of breath</li>
            <li>Severe bleeding that won't stop</li>
            <li>Loss of consciousness or severe confusion</li>
            <li>Severe allergic reaction</li>
            <li>Stroke symptoms (face drooping, arm weakness, speech difficulty)</li>
          </ul>
          <div className="mt-4 flex items-center gap-2 text-red-900 font-semibold">
            <Phone className="w-5 h-5" />
            Emergency: 911 or your local emergency number
          </div>
        </div>
      </div>
    </div>
  );

  const handleAnswer = (answer: 'yes' | 'no') => {
    const current = diagnosisFlow[currentStep];
    const nextStep = answer === 'yes' ? current.yesNext : current.noNext;

    if (nextStep) {
      setHistory([...history, currentStep]);
      setCurrentStep(nextStep);
    }
  };

  const handleReset = () => {
    setCurrentStep('start');
    setHistory([]);
  };

  const handleBack = () => {
    if (history.length > 0) {
      const previous = history[history.length - 1];
      setCurrentStep(previous);
      setHistory(history.slice(0, -1));
    }
  };

  const handleSymptomSelect = (symptom: string) => {
    setHistory([...history, 'start']);
    setCurrentStep(symptom);
  };

  const current = diagnosisFlow[currentStep];

  if (currentStep === 'start') {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-blue-100 rounded-lg">
            <Stethoscope className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Interactive Self-Diagnosis Guide</h1>
            <p className="text-gray-600">Answer questions to get personalized health guidance</p>
          </div>
        </div>

        {emergencyWarning}

        <div className="bg-blue-50 border-l-4 border-blue-500 p-6 mb-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">Important Notice</h3>
          <p className="text-blue-800">
            This tool provides general guidance and is not a substitute for professional medical advice.
            Always consult a healthcare provider for accurate diagnosis and treatment.
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-white rounded-2xl shadow-xl p-8 md:p-10">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Select your main symptom category</h2>
            <p className="text-gray-600 text-lg">Choose the area that best describes your symptoms</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                id: 'general',
                label: 'General symptoms',
                description: 'headache, fever, cold and flu, rashes and changes in skin, hair, feeding and weight',
                icon: Thermometer,
                gradient: 'from-orange-500 to-red-500'
              },
              {
                id: 'eye-ear-nose-throat',
                label: 'Head and neck problems',
                description: 'face, eye, ear, mouth, teeth, throat, neck',
                icon: Eye,
                gradient: 'from-blue-500 to-cyan-500'
              },
              {
                id: 'chest-breathing',
                label: 'Chest or breathing problems',
                description: 'respiratory issues, chest pain, breathing difficulties',
                icon: Heart,
                gradient: 'from-red-500 to-pink-500'
              },
              {
                id: 'upper-limb',
                label: 'Upper limb problems',
                description: 'shoulder, arm, wrist, hand',
                icon: Hand,
                gradient: 'from-purple-500 to-indigo-500'
              },
              {
                id: 'abdominal-digestive',
                label: 'Abdominal or digestive problems',
                description: 'stomach pain, nausea, digestive issues',
                icon: Activity,
                gradient: 'from-green-500 to-emerald-500'
              },
              {
                id: 'urinary-genital',
                label: 'Urinary or genital problems',
                description: 'bladder, kidney, reproductive health',
                icon: Droplet,
                gradient: 'from-cyan-500 to-blue-500'
              },
              {
                id: 'back-lower-limb',
                label: 'Back or lower limb problems',
                description: 'hip, leg, knee, ankle, foot',
                icon: Move,
                gradient: 'from-yellow-500 to-orange-500'
              },
              {
                id: 'injuries',
                label: 'Injuries',
                description: 'cuts, burns, sprains, trauma, bites, stings',
                icon: AlertTriangle,
                gradient: 'from-rose-500 to-pink-500'
              },
            ].map((category) => {
              const IconComponent = category.icon;
              return (
                <button
                  key={category.id}
                  onClick={() => handleSymptomSelect(category.id)}
                  className="relative p-6 text-left bg-white hover:bg-gradient-to-br hover:from-white hover:to-blue-50 border-2 border-gray-100 hover:border-blue-400 rounded-xl transition-all duration-300 group shadow-sm hover:shadow-lg transform hover:-translate-y-1"
                >
                  <div className="flex items-start gap-4">
                    <div className={`flex-shrink-0 p-3 bg-gradient-to-br ${category.gradient} rounded-lg shadow-md group-hover:scale-110 transition-transform duration-300`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
                        {category.label}
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {category.description}
                      </p>
                    </div>
                    <ChevronRight className="flex-shrink-0 w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all duration-300" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (current.diagnosis) {
    const isNoMatch = current.id === 'general_no_match';
    const isEmergency = current.diagnosis?.includes('EMERGENCY');

    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Start Over
        </button>

        {emergencyWarning}

        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className={`p-3 rounded-lg ${isEmergency ? 'bg-red-100' : isNoMatch ? 'bg-yellow-100' : 'bg-green-100'}`}>
              <CheckCircle className={`w-8 h-8 ${isEmergency ? 'text-red-600' : isNoMatch ? 'text-yellow-600' : 'text-green-600'}`} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">
              <MedicalTermTooltip text={current.diagnosis} />
            </h1>
          </div>

          {isNoMatch && (
            <div className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-yellow-900 mb-3">Select Another Category</h2>
              <p className="text-yellow-800 mb-4">
                Your symptoms don't match the general symptom categories. Please return to the main menu to select a different symptom category that better describes your condition.
              </p>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                Return to Main Menu
              </button>
            </div>
          )}

          {current.selfCare && current.selfCare.length > 0 && (
            <div className="bg-green-50 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-green-900 mb-3">Self-Care Recommendations</h2>
              <ul className="space-y-2">
                {current.selfCare.map((tip, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <ChevronRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="text-green-900">
                      <MedicalTermTooltip text={tip} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {current.seekHelp && current.seekHelp.length > 0 && (
            <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold text-orange-900 mb-3">When to Seek Medical Help</h2>
              <ul className="space-y-2">
                {current.seekHelp.map((sign, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <span className="text-orange-900">
                      <MedicalTermTooltip text={sign} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!isNoMatch && !isEmergency && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => navigate('/marketplace')}
                className="flex items-center justify-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-500 rounded-lg transition-all group"
              >
                <ShoppingCart className="w-6 h-6 text-blue-600" />
                <div className="text-left">
                  <div className="font-semibold text-blue-900">Find Products</div>
                  <div className="text-sm text-blue-700">Browse healthcare products</div>
                </div>
              </button>

              <button
                onClick={() => navigate('/marketplace?filter=providers')}
                className="flex items-center justify-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 border-2 border-purple-200 hover:border-purple-500 rounded-lg transition-all group"
              >
                <MapPin className="w-6 h-6 text-purple-600" />
                <div className="text-left">
                  <div className="font-semibold text-purple-900">Find Providers</div>
                  <div className="text-sm text-purple-700">Locate healthcare providers</div>
                </div>
              </button>
            </div>
          )}

          {!isNoMatch && !isEmergency && (
            <div className="bg-blue-50 rounded-lg p-6 mb-6">
              <div className="flex items-start gap-3">
                <Activity className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">Track Your Symptoms</h3>
                  <p className="text-blue-800 mb-3">
                    Log your symptoms in the Symptom Tracker to monitor your health over time and share accurate information with your healthcare provider.
                  </p>
                  <button
                    onClick={() => navigate('/self-care', { state: { openTab: 'symptoms' } })}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Go to Symptom Tracker
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 bg-gray-100 rounded-lg p-6 text-center">
            <p className="text-sm text-gray-600">
              This information is for educational purposes only and does not replace professional medical advice.
              Always consult with a healthcare provider for proper diagnosis and treatment.
            </p>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={handleReset}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Start New Assessment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        {history.length > 0 && (
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
        )}
        <button
          onClick={handleReset}
          className="text-gray-600 hover:text-gray-700"
        >
          Start Over
        </button>
      </div>

      {emergencyWarning}

      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-blue-100 rounded-lg">
            <Stethoscope className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Question {history.length + 1}</h1>
        </div>

        <p className="text-xl text-gray-900 mb-8">
          <MedicalTermTooltip text={current.question} />
        </p>

        <div className="grid grid-cols-2 gap-6">
          <button
            onClick={() => handleAnswer('yes')}
            className="p-8 bg-green-50 hover:bg-green-100 border-2 border-green-200 hover:border-green-500 rounded-lg transition-all group"
          >
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
            <span className="text-2xl font-semibold text-gray-900">Yes</span>
          </button>
          <button
            onClick={() => handleAnswer('no')}
            className="p-8 bg-red-50 hover:bg-red-100 border-2 border-red-200 hover:border-red-500 rounded-lg transition-all group"
          >
            <XCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
            <span className="text-2xl font-semibold text-gray-900">No</span>
          </button>
        </div>
      </div>
    </div>
  );
}
