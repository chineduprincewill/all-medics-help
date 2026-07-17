import React, { useState } from 'react';
import { Stethoscope, ChevronRight, AlertTriangle, Phone, ArrowLeft } from 'lucide-react';

export default function SelfDiagnosisGuide() {
  const [currentStep, setCurrentStep] = useState<string | null>(null);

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
            <li>Severe abdominal pain</li>
            <li>Poisoning or overdose</li>
          </ul>
          <div className="mt-4 flex items-center gap-2 text-red-900 font-semibold">
            <Phone className="w-5 h-5" />
            Emergency: 911 or your local emergency number
          </div>
        </div>
      </div>
    </div>
  );

  const commonConditions = [
    {
      id: 'headache',
      title: 'Headache',
      symptoms: [
        'Pain or pressure in the head',
        'Throbbing or constant pain',
        'May affect one or both sides'
      ],
      possibleCauses: [
        'Tension headache',
        'Migraine',
        'Dehydration',
        'Stress',
        'Eye strain',
        'Sinus infection'
      ],
      selfCare: [
        'Rest in a quiet, dark room',
        'Apply cold or warm compress to head or neck',
        'Stay hydrated',
        'Take over-the-counter pain relievers',
        'Practice relaxation techniques',
        'Avoid triggers (bright lights, loud noises)'
      ],
      seekHelp: [
        'Sudden severe headache',
        'Headache with fever, stiff neck, confusion',
        'Headache after head injury',
        'Headaches that worsen over time',
        'Vision changes or weakness'
      ]
    },
    {
      id: 'fever',
      title: 'Fever',
      symptoms: [
        'Body temperature above 100.4°F (38°C)',
        'Sweating or chills',
        'Weakness or fatigue',
        'Body aches'
      ],
      possibleCauses: [
        'Viral infection',
        'Bacterial infection',
        'Inflammation',
        'Heat exhaustion',
        'Immunization reaction'
      ],
      selfCare: [
        'Rest and stay hydrated',
        'Take acetaminophen or ibuprofen',
        'Wear light clothing',
        'Use lukewarm water for sponge bath',
        'Monitor temperature regularly',
        'Eat light, easy-to-digest foods'
      ],
      seekHelp: [
        'Temperature above 103°F (39.4°C)',
        'Fever lasting more than 3 days',
        'Severe headache or stiff neck',
        'Difficulty breathing',
        'Persistent vomiting',
        'Signs of dehydration'
      ]
    },
    {
      id: 'cough',
      title: 'Cough',
      symptoms: [
        'Dry or productive cough',
        'Throat irritation',
        'Chest discomfort',
        'May worsen at night'
      ],
      possibleCauses: [
        'Common cold',
        'Flu',
        'Allergies',
        'Asthma',
        'Acid reflux',
        'Bronchitis'
      ],
      selfCare: [
        'Stay hydrated',
        'Use honey for throat soothing',
        'Humidify the air',
        'Avoid irritants (smoke, dust)',
        'Elevate head while sleeping',
        'Rest your voice'
      ],
      seekHelp: [
        'Coughing up blood',
        'Severe difficulty breathing',
        'Cough lasting more than 3 weeks',
        'High fever with cough',
        'Chest pain',
        'Wheezing or gasping'
      ]
    },
    {
      id: 'stomachache',
      title: 'Stomach Pain',
      symptoms: [
        'Abdominal pain or cramping',
        'Bloating',
        'Nausea',
        'Changes in bowel movements'
      ],
      possibleCauses: [
        'Indigestion',
        'Gas',
        'Constipation',
        'Food intolerance',
        'Gastroenteritis',
        'Stress'
      ],
      selfCare: [
        'Eat bland foods (BRAT diet)',
        'Stay hydrated with clear fluids',
        'Avoid fatty or spicy foods',
        'Apply heat to abdomen',
        'Rest and relax',
        'Try peppermint or ginger tea'
      ],
      seekHelp: [
        'Severe or worsening pain',
        'Vomiting blood',
        'Bloody or black stools',
        'Signs of dehydration',
        'Pain with fever',
        'Abdominal rigidity or swelling'
      ]
    },
    {
      id: 'sore-throat',
      title: 'Sore Throat',
      symptoms: [
        'Pain or scratchiness in throat',
        'Difficulty swallowing',
        'Swollen glands',
        'Hoarse voice'
      ],
      possibleCauses: [
        'Viral infection',
        'Bacterial infection (strep throat)',
        'Allergies',
        'Dry air',
        'Pollution or irritants',
        'Acid reflux'
      ],
      selfCare: [
        'Gargle with warm salt water',
        'Drink warm liquids',
        'Use throat lozenges',
        'Humidify the air',
        'Rest your voice',
        'Take over-the-counter pain relievers'
      ],
      seekHelp: [
        'Severe difficulty swallowing or breathing',
        'Drooling or unable to swallow saliva',
        'Fever above 101°F',
        'Rash with sore throat',
        'White patches on throat',
        'Symptoms lasting more than a week'
      ]
    },
    {
      id: 'skin-rash',
      title: 'Skin Rash',
      symptoms: [
        'Red, irritated skin',
        'Itching or burning',
        'Bumps or blisters',
        'Dry or scaly patches'
      ],
      possibleCauses: [
        'Allergic reaction',
        'Contact dermatitis',
        'Eczema',
        'Heat rash',
        'Infection',
        'Insect bites'
      ],
      selfCare: [
        'Keep area clean and dry',
        'Apply cool compress',
        'Use hypoallergenic moisturizer',
        'Avoid scratching',
        'Wear loose, breathable clothing',
        'Take antihistamine for itching'
      ],
      seekHelp: [
        'Rash with fever',
        'Rapid spreading',
        'Signs of infection (pus, warmth)',
        'Severe pain or swelling',
        'Difficulty breathing',
        'Rash covering large body area'
      ]
    }
  ];

  if (currentStep) {
    const condition = commonConditions.find(c => c.id === currentStep);
    if (!condition) return null;

    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setCurrentStep(null)}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to All Conditions
        </button>

        {emergencyWarning}

        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Stethoscope className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">{condition.title}</h1>
          </div>

          <div className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-3">Common Symptoms</h2>
              <ul className="space-y-2">
                {condition.symptoms.map((symptom, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <ChevronRight className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-700">{symptom}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-blue-50 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-blue-900 mb-3">Possible Causes</h2>
              <ul className="space-y-2">
                {condition.possibleCauses.map((cause, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <ChevronRight className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span className="text-blue-900">{cause}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-green-50 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-green-900 mb-3">Self-Care Tips</h2>
              <ul className="space-y-2">
                {condition.selfCare.map((tip, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <ChevronRight className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="text-green-900">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-orange-900 mb-3">When to Seek Medical Help</h2>
              <p className="text-orange-800 mb-3">Contact a healthcare provider if you experience:</p>
              <ul className="space-y-2">
                {condition.seekHelp.map((sign, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <span className="text-orange-900">{sign}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-gray-100 rounded-lg p-6 text-center">
              <p className="text-sm text-gray-600">
                This information is for educational purposes only and does not replace professional medical advice.
                Always consult with a healthcare provider for proper diagnosis and treatment.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-blue-100 rounded-lg">
          <Stethoscope className="w-8 h-8 text-blue-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Self-Diagnosis Guide</h1>
          <p className="text-gray-600">Educational resource for common health conditions</p>
        </div>
      </div>

      {emergencyWarning}

      <div className="bg-blue-50 border-l-4 border-blue-500 p-6 mb-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">Important Notice</h3>
        <p className="text-blue-800">
          This guide provides general information about common health conditions. It is not a substitute for professional
          medical advice, diagnosis, or treatment. Always seek the advice of your physician or qualified health provider
          with any questions you may have regarding a medical condition.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {commonConditions.map((condition) => (
          <button
            key={condition.id}
            onClick={() => setCurrentStep(condition.id)}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900">{condition.title}</h3>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
            </div>
            <p className="text-sm text-gray-600 mb-3">
              Learn about symptoms, causes, and self-care tips
            </p>
            <div className="text-xs text-blue-600 font-medium">
              Click to view details →
            </div>
          </button>
        ))}
      </div>

      <div className="mt-8 bg-gray-50 rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">General Health Tips</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Prevention is Key</h3>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>Wash hands frequently</li>
              <li>Stay hydrated</li>
              <li>Get adequate sleep</li>
              <li>Exercise regularly</li>
              <li>Eat a balanced diet</li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">When to See a Doctor</h3>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>Symptoms persist or worsen</li>
              <li>High or persistent fever</li>
              <li>Severe pain</li>
              <li>Unusual symptoms</li>
              <li>Concerns about your health</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
