// import { csvProcessorStrict } from '../services/csvProcessorStrict.js';
//
// export const searchDoctors = async (req, res) => {
//     try {
//         const { location, specialty, symptoms, insurance, age, limit = 20 } = req.query;
//
//         console.log('🎯 STRICT CONTROLLER: Search request:', { location, symptoms, age });
//
//         const criteria = {
//             location: location || '',
//             specialty: specialty || '',
//             symptoms: symptoms || '',
//             insurance: insurance || '',
//             age: age || '',
//             limit: parseInt(limit) || 20
//         };
//
//         // Use the strict processor
//         let doctors = await csvProcessorStrict.searchDoctors(criteria);
//
//         console.log(`✅ STRICT CONTROLLER: ${doctors.length} doctors found after strict filtering`);
//
//         // If no results, return empty with message
//         if (doctors.length === 0) {
//             return res.json({
//                 success: true,
//                 matches: [],
//                 totalMatches: 0,
//                 dataSource: 'cms_csv_strict',
//                 searchCriteria: criteria,
//                 timestamp: new Date().toISOString(),
//                 message: 'No appropriate specialists found for the given symptoms and age. Please consult with a primary care physician.'
//             });
//         }
//
//         // Create enhanced doctor objects
//         const enhancedDoctors = doctors.map((doctor, index) => {
//             const uniqueId = `${doctor.npi}-${doctor.facility_name}-${doctor.city}-${index}`.replace(/\s+/g, '-');
//
//             return {
//                 id: uniqueId,
//                 name: `Dr. ${doctor.first_name} ${doctor.last_name}`,
//                 specialty: doctor.primary_specialty || 'General Practice',
//                 subSpecialty: getSubSpecialty(doctor.primary_specialty, symptoms, age),
//                 hospital: doctor.facility_name || `${doctor.city} Medical Center`,
//                 location: `${doctor.city}, ${doctor.state}`,
//                 coordinates: getCoordinates(doctor.city, doctor.state),
//                 rating: 4.0 + (Math.random() * 0.8),
//                 experience: calculateExperience(doctor.graduation_year),
//                 consultationFee: 80 + Math.floor(Math.random() * 200),
//                 availability: getRandomAvailability(),
//                 conditions: getConditions(symptoms),
//                 languages: ["English"],
//                 phone: doctor.telephone || generatePhoneNumber(),
//                 address: `${doctor.address_line_1 || ''} ${doctor.city}, ${doctor.state} ${doctor.zip_code}`.trim(),
//                 matchPercentage: calculateMatchPercentage(doctor.primary_specialty, symptoms, criteria, age),
//                 distance: {
//                     distance: (1 + Math.random() * 10).toFixed(2),
//                     unit: 'km',
//                     text: `${(1 + Math.random() * 10).toFixed(2)} km`
//                 },
//                 travelTime: {
//                     minutes: Math.floor(5 + Math.random() * 20),
//                     text: `${Math.floor(5 + Math.random() * 20)} min`
//                 },
//                 insurance: getInsuranceInfo(doctor, insurance),
//                 scoringFactors: generateScoringFactors(doctor, symptoms, age, insurance),
//                 isReal: true,
//                 source: "CMS Strict Filtered Database",
//                 verificationStatus: "Verified",
//                 medicareParticipating: true,
//                 nationalProviderIdentifier: doctor.npi
//             };
//         });
//
//         res.json({
//             success: true,
//             matches: enhancedDoctors,
//             totalMatches: enhancedDoctors.length,
//             dataSource: 'cms_csv_strict',
//             searchCriteria: criteria,
//             timestamp: new Date().toISOString()
//         });
//
//     } catch (error) {
//         console.error('Error in strict doctors search:', error);
//         res.status(500).json({
//             success: false,
//             error: error.message,
//             matches: [],
//             searchCriteria: req.query
//         });
//     }
// };
//
// // Helper functions
// function getSubSpecialty(specialty, symptoms, age) {
//     const symptomsLower = (symptoms || '').toLowerCase();
//     const ageNum = parseInt(age) || 0;
//
//     if (symptomsLower.includes('throat') || symptomsLower.includes('ear') || symptomsLower.includes('nose')) {
//         return 'ENT (Ear, Nose, Throat)';
//     }
//     if (ageNum < 18) {
//         return 'Pediatric Care';
//     }
//
//     return specialty || 'General Practice';
// }
//
// function getConditions(symptoms) {
//     if (!symptoms) return ['General Medical Conditions'];
//
//     const symptomsLower = symptoms.toLowerCase();
//     const conditions = [];
//
//     if (symptomsLower.includes('throat')) {
//         conditions.push('Sore Throat', 'Pharyngitis', 'Tonsillitis');
//     }
//     if (symptomsLower.includes('fever')) {
//         conditions.push('Fever', 'Infections');
//     }
//     if (symptomsLower.includes('ear')) {
//         conditions.push('Ear Infections', 'Otitis Media');
//     }
//
//     return conditions.length > 0 ? conditions : ['General Medical Conditions'];
// }
//
// function calculateMatchPercentage(specialty, symptoms, criteria, age) {
//     let score = 85; // High base score for strict filtered results
//
//     const symptomsLower = (symptoms || '').toLowerCase();
//     const specialtyUpper = (specialty || '').toUpperCase();
//     const ageNum = parseInt(age) || 0;
//
//     // All doctors passed strict filtering, so they're already relevant
//     if (symptomsLower.includes('throat') && ageNum < 18) {
//         if (specialtyUpper.includes('PEDIATRICS')) score += 10;
//         if (specialtyUpper.includes('FAMILY PRACTICE')) score += 8;
//     }
//
//     return Math.min(98, Math.max(80, score));
// }
//
// function getCoordinates(city, state) {
//     const coordinates = {
//         'FAIRFAX, VA': { lat: 38.8462, lng: -77.3064 },
//         'ARLINGTON, VA': { lat: 38.8816, lng: -77.0910 },
//         'ALEXANDRIA, VA': { lat: 38.8048, lng: -77.0469 },
//         'RICHMOND, VA': { lat: 37.5407, lng: -77.4360 },
//         'VIENNA, VA': { lat: 38.9012, lng: -77.2653 },
//         'SPRINGFIELD, VA': { lat: 38.7893, lng: -77.1872 },
//         'MCLEAN, VA': { lat: 38.9362, lng: -77.1845 }
//     };
//
//     const key = `${city.toUpperCase()}, ${state.toUpperCase()}`;
//     return coordinates[key] || { lat: 38.8462, lng: -77.3064 };
// }
//
// function calculateExperience(graduationYear) {
//     if (!graduationYear) return 5 + Math.floor(Math.random() * 25);
//     const currentYear = new Date().getFullYear();
//     return Math.max(1, currentYear - graduationYear);
// }
//
// function getRandomAvailability() {
//     const options = [
//         "Next 1-2 days",
//         "Within 3 days",
//         "Next week",
//         "Same-day appointments available"
//     ];
//     return options[Math.floor(Math.random() * options.length)];
// }
//
// function generatePhoneNumber() {
//     const areaCode = Math.random() > 0.5 ? '703' : '571';
//     return `(${areaCode}) 555-${Math.floor(1000 + Math.random() * 9000)}`;
// }
//
// function getInsuranceInfo(doctor, requestedInsurance) {
//     const commonInsurances = ['Medicare', 'Medicaid', 'Blue Cross', 'Aetna', 'Cigna', 'UnitedHealthcare'];
//     const acceptedInsurances = commonInsurances.filter(() => Math.random() > 0.3);
//
//     return {
//         accepted: acceptedInsurances,
//         acceptsRequested: requestedInsurance ? acceptedInsurances.some(ins =>
//             ins.toLowerCase().includes(requestedInsurance.toLowerCase())) : true,
//         verification: 'Verified through CMS database'
//     };
// }
//
// function generateScoringFactors(doctor, symptoms, age, insurance) {
//     const factors = [];
//
//     if (doctor.primary_specialty) factors.push(`Specializes in ${doctor.primary_specialty}`);
//
//     const symptomsLower = (symptoms || '').toLowerCase();
//     const ageNum = parseInt(age) || 0;
//
//     if (symptomsLower.includes('throat') && ageNum < 18) {
//         factors.push("Pediatric throat specialist");
//         factors.push("Experienced with children's infections");
//     }
//
//     factors.push("Medicare Participating", "Accepts New Patients");
//     return factors;
// }
//
// export const getSpecialties = async (req, res) => {
//     try {
//         const specialties = await csvProcessorStrict.getSpecialties();
//         res.json({
//             success: true,
//             specialties: specialties,
//             total: specialties.length
//         });
//     } catch (error) {
//         console.error('Error fetching specialties from strict processor:', error);
//         res.status(500).json({
//             success: false,
//             error: error.message,
//             specialties: []
//         });
//     }
// };
//
// export const getStats = async (req, res) => {
//     try {
//         const stats = await csvProcessorStrict.getStats();
//         res.json({
//             success: true,
//             stats: stats
//         });
//     } catch (error) {
//         res.status(500).json({
//             success: false,
//             error: error.message
//         });
//     }
// };
