INSERT INTO general_forums (name, slug, description, mission_statement, icon, color, is_active)
VALUES
  (
    'Alternative Medicine Providers',
    'alternative-medicine-providers',
    'A community for practitioners of acupuncture, herbal medicine, homeopathy, naturopathy, and other complementary disciplines to share clinical insights and best practices.',
    'Bridging traditional wisdom and modern evidence to advance integrative, whole-person care.',
    '🌿',
    '#16a34a',
    true
  ),
  (
    'Primary Healthcare Providers',
    'primary-healthcare-providers',
    'A forum for general practitioners, family physicians, and community health workers to discuss frontline care, patient management, and preventive health strategies.',
    'Strengthening the foundation of healthcare through collaboration at the community level.',
    '🏥',
    '#2563eb',
    true
  ),
  (
    'Dietetics and Nutrition Providers',
    'dietetics-nutrition-providers',
    'Registered dietitians and nutritionists share evidence-based guidance on therapeutic diets, nutritional counselling, and food-as-medicine approaches.',
    'Empowering optimal health through the science and practice of nutrition.',
    '🥗',
    '#ca8a04',
    true
  ),
  (
    'Health Insurance Providers',
    'health-insurance-providers',
    'A space for HMO, managed-care, and health insurance professionals to discuss coverage policies, claims management, and patient financial navigation.',
    'Ensuring equitable access to care through transparent and responsive health financing.',
    '🛡️',
    '#7c3aed',
    true
  ),
  (
    'Mental Healthcare Providers',
    'mental-healthcare-providers',
    'Psychiatrists, psychologists, counsellors, and therapists collaborate on treatment approaches, ethical dilemmas, and innovations in mental health care.',
    'Advancing compassionate, evidence-based mental health treatment for every individual.',
    '🧠',
    '#db2777',
    true
  ),
  (
    'Nursing Care Providers',
    'nursing-care-providers',
    'A professional community for registered nurses, nurse practitioners, and allied nursing staff to exchange clinical knowledge, career development, and patient-safety practices.',
    'Elevating nursing practice to deliver safe, skilled, and empathetic care.',
    '💉',
    '#0891b2',
    true
  ),
  (
    'Optometry Providers',
    'optometry-providers',
    'Optometrists and ophthalmic technicians discuss ocular health management, new diagnostic technologies, and patient education on vision care.',
    'Protecting sight and enhancing visual wellness for all patients.',
    '👁️',
    '#0369a1',
    true
  ),
  (
    'Pharmaceutical Service Providers',
    'pharmaceutical-service-providers',
    'Pharmacists and pharmaceutical professionals explore drug therapy management, medication safety, regulatory updates, and patient counselling techniques.',
    'Optimising therapeutic outcomes through expert pharmaceutical care.',
    '💊',
    '#b45309',
    true
  ),
  (
    'Specialty Medical Care Providers',
    'specialty-medical-care-providers',
    'Specialists across cardiology, endocrinology, oncology, neurology, and other disciplines share complex case insights and advances in specialised medicine.',
    'Driving excellence in specialised care through continuous knowledge exchange.',
    '🔬',
    '#0f766e',
    true
  ),
  (
    'Radiology Service Providers',
    'radiology-service-providers',
    'Radiologists and imaging professionals discuss diagnostic imaging techniques, report interpretation, radiation safety, and AI-assisted diagnostics.',
    'Illuminating diagnosis and guiding treatment through precise medical imaging.',
    '🩻',
    '#6b7280',
    true
  ),
  (
    'Rehabilitation Therapy Providers',
    'rehabilitation-therapy-providers',
    'Physiotherapists, occupational therapists, speech therapists, and rehabilitation specialists share recovery protocols, assistive technology, and patient progress strategies.',
    'Restoring function, independence, and quality of life through purposeful rehabilitation.',
    '🦽',
    '#ea580c',
    true
  ),
  (
    'Medical Laboratory Service Providers',
    'medical-laboratory-service-providers',
    'Clinical laboratory scientists and pathologists discuss specimen analysis, quality assurance, emerging diagnostics, and laboratory safety standards.',
    'Delivering accurate, timely results that underpin confident clinical decisions.',
    '🧪',
    '#9333ea',
    true
  ),
  (
    'Medical Transportation Providers',
    'medical-transportation-providers',
    'Ambulance services, patient transport coordinators, and emergency medical technicians discuss protocols, logistics, equipment, and pre-hospital care.',
    'Ensuring safe, timely patient transport as an integral link in the healthcare chain.',
    '🚑',
    '#dc2626',
    true
  ),
  (
    'Personal Health Record Service Providers',
    'personal-health-record-providers',
    'Health information managers, EHR specialists, and digital health professionals discuss interoperability, data privacy, patient access, and record management standards.',
    'Championing patient-centred health information systems that are secure, accessible, and actionable.',
    '📋',
    '#0284c7',
    true
  )
ON CONFLICT (slug) DO NOTHING;
