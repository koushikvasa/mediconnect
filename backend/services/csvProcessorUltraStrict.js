import fs from 'fs';
import csv from 'csv-parser';

export class CSVProcessorUltraStrict {
    constructor() {
        // FIXED: Correct file path based on your project structure
        this.csvFilePath = './backend/data/cms-doctors-clinicians.csv';
        // OR if running from frontend directory:
        // this.csvFilePath = '../backend/data/cms-doctors-clinicians.csv';
        this.doctorsCache = [];
        this.isLoaded = false;
    }

    async loadCSVData() {
        return new Promise((resolve, reject) => {
            const results = [];
            console.log('🚨 ULTRA-STRICT: Loading CSV data from:', this.csvFilePath);

            // Check if file exists first
            const fs = require('fs');
            if (!fs.existsSync(this.csvFilePath)) {
                console.error('❌ CSV file not found at:', this.csvFilePath);
                reject(new Error(`CSV file not found: ${this.csvFilePath}`));
                return;
            }

            fs.createReadStream(this.csvFilePath)
                .pipe(csv())
                .on('data', (data) => {
                    try {
                        if (data.NPI && data['Provider First Name'] && data['Provider Last Name'] && data.pri_spec) {
                            const doctor = {
                                npi: data.NPI,
                                last_name: data['Provider Last Name'],
                                first_name: data['Provider First Name'],
                                middle_name: data['Provider Middle Name'],
                                gender: data.gndr,
                                credentials: data.Cred,
                                medical_school: data.Med_sch,
                                graduation_year: parseInt(data.Grd_yr) || null,
                                primary_specialty: data.pri_spec,
                                facility_name: data['Facility Name'],
                                address_line_1: data.adr_ln_1,
                                city: data['City/Town'],
                                state: data.State,
                                zip_code: data['ZIP Code'],
                                telephone: data['Telephone Number'],
                                uniqueKey: `${data.NPI}-${data['Facility Name']}-${data['City/Town']}`
                            };
                            results.push(doctor);
                        }
                    } catch (error) {
                        console.error('Error parsing CSV row:', error);
                    }
                })
                .on('end', () => {
                    this.doctorsCache = results;
                    this.isLoaded = true;
                    console.log(`✅ ULTRA-STRICT: Loaded ${this.doctorsCache.length} doctors from CSV`);

                    if (this.doctorsCache.length === 0) {
                        console.error('❌ No doctors loaded from CSV. Check file format and column names.');
                    } else {
                        console.log('📊 Sample doctor from CSV:', this.doctorsCache[0]);
                    }

                    resolve(this.doctorsCache);
                })
                .on('error', (error) => {
                    console.error('❌ Error reading CSV file:', error);
                    reject(error);
                });
        });
    }

    async searchDoctors(criteria) {
        try {
            if (!this.isLoaded) {
                await this.loadCSVData();
            }

            console.log('🚨 ULTRA-STRICT SEARCH:', criteria);

            const { location, symptoms, age, specialty, limit = 20 } = criteria;
            const symptomsLower = (symptoms || '').toLowerCase();
            const ageNum = parseInt(age) || 0;

            // If specialty is explicitly provided (from Gemini AI), use it directly
            let filteredDoctors = [];
            if (specialty && specialty.trim()) {
                console.log(`🎯 Using provided specialty: ${specialty}`);
                const specialtyUpper = specialty.toUpperCase();
                filteredDoctors = this.doctorsCache.filter(doctor => {
                    const doctorSpecialty = (doctor.primary_specialty || '').toUpperCase();
                    return doctorSpecialty.includes(specialtyUpper) || specialtyUpper.includes(doctorSpecialty);
                });
                console.log(`✅ Found ${filteredDoctors.length} doctors with specialty: ${specialty}`);
            } else {
                // ULTRA-STRICT FILTERING: Only return relevant specialties based on symptoms
                filteredDoctors = this.applyUltraStrictFiltering(this.doctorsCache, symptomsLower, ageNum);
            }

            console.log(`🎯 ULTRA-STRICT: After specialty filtering: ${filteredDoctors.length} doctors`);

            // FIXED: Better location parsing - require BOTH city AND state when both provided
            if (location && location.trim()) {
                const locationParts = location.split(',').map(part => part.trim());
                const city = locationParts[0] ? locationParts[0].toLowerCase() : '';
                const state = locationParts[1] ? locationParts[1].toUpperCase().trim() : null;

                // Validate state format (should be 2 letters)
                if (state && state.length !== 2) {
                    console.warn(`⚠️ State should be 2-letter abbreviation, got: "${state}"`);
                }

                filteredDoctors = filteredDoctors.filter(doctor => {
                    const doctorCity = (doctor.city || '').toLowerCase().trim();
                    const doctorState = (doctor.state || '').toUpperCase().trim();

                    // If both city and state provided, require BOTH to match
                    if (state && city) {
                        const cityMatch = doctorCity === city || doctorCity.includes(city) || city.includes(doctorCity);
                        const stateMatch = doctorState === state;
                        
                        if (cityMatch && stateMatch) {
                            console.log(`✅ Match: ${doctorCity}, ${doctorState} matches ${city}, ${state}`);
                        }
                        
                        return cityMatch && stateMatch;
                    } else if (state) {
                        // Only state provided
                        return doctorState === state;
                    } else if (city) {
                        // Only city provided, be more lenient
                        return doctorCity.includes(city) ||
                            doctorCity.includes(location.toLowerCase()) ||
                            (doctor.zip_code && doctor.zip_code.includes(location));
                    } else {
                        // No location filter
                        return true;
                    }
                });
                
                // Log sample of filtered doctors for debugging
                if (filteredDoctors.length > 0) {
                    console.log(`📍 ULTRA-STRICT: After location filtering (city: "${city}", state: "${state}"): ${filteredDoctors.length} doctors`);
                    console.log('📍 Sample matched locations:', filteredDoctors.slice(0, 3).map(d => `${d.city}, ${d.state}`));
                } else {
                    console.warn(`⚠️ ULTRA-STRICT: No doctors found for location "${city}, ${state}"`);
                    console.log('📍 Sample available locations in CSV:', 
                        [...new Set(this.doctorsCache.slice(0, 20).map(d => `${d.city}, ${d.state}`))].slice(0, 10));
                }
            }

            // Remove duplicates
            const uniqueDoctors = this.removeDuplicates(filteredDoctors);
            console.log(`🔄 ULTRA-STRICT: After removing duplicates: ${uniqueDoctors.length} unique doctors`);

            // DEBUGGING: Add detailed logging here
            console.log('🔍 ULTRA-STRICT FILTERING DETAILS:');
            console.log('- Input location:', location);
            console.log('- Input symptoms:', symptoms);
            console.log('- Input age:', age);
            console.log('- Total doctors before filtering:', this.doctorsCache.length);
            console.log('- Doctors after specialty filtering:', filteredDoctors.length);
            console.log('- Doctors after location filtering:', filteredDoctors.length);

            // Log a few sample doctors to see what we're working with
            if (filteredDoctors.length > 0) {
                console.log('📋 Sample filtered doctors:');
                filteredDoctors.slice(0, 3).forEach((doc, i) => {
                    console.log(`  ${i+1}. ${doc.first_name} ${doc.last_name} - ${doc.primary_specialty} - ${doc.city}, ${doc.state}`);
                });
            }

            // If we have doctors, log what we found
            if (uniqueDoctors.length > 0) {
                const specialties = [...new Set(uniqueDoctors.map(d => d.primary_specialty))];
                console.log('✅ ULTRA-STRICT FOUND SPECIALTIES:', specialties);
            } else {
                console.log('❌ ULTRA-STRICT: NO DOCTORS FOUND after strict filtering');
            }

            return uniqueDoctors.slice(0, limit);

        } catch (error) {
            console.error('Error in ultra-strict search:', error);
            return [];
        }
    }
    // ULTRA-STRICT FILTERING: Only allow specific specialties for specific symptoms
    applyUltraStrictFiltering(doctors, symptomsLower, ageNum) {
        console.log(`🚨 ULTRA-STRICT FILTERING: symptoms="${symptomsLower}", age=${ageNum}`);

        return doctors.filter(doctor => {
            const specialty = (doctor.primary_specialty || '').toUpperCase();

            // FOR CHILDREN (under 18) - ONLY these specialties allowed
            if (ageNum > 0 && ageNum < 18) {
                // For children, only allow pediatric-appropriate specialties
                const allowedChildSpecialties = [
                    'PEDIATRICS',
                    'FAMILY PRACTICE',
                    'FAMILY MEDICINE',
                    'PEDIATRICIAN',
                    'GENERAL PRACTICE'
                ];

                const isAllowedForChild = allowedChildSpecialties.some(allowed =>
                    specialty.includes(allowed)
                );

                if (!isAllowedForChild) {
                    return false;
                }

                // FOR SPECIFIC SYMPTOMS IN CHILDREN
                if (symptomsLower.includes('throat') || symptomsLower.includes('sore throat')) {
                    // For sore throat in children: ONLY pediatricians and family doctors
                    const throatSpecialties = ['PEDIATRICS', 'FAMILY PRACTICE', 'FAMILY MEDICINE'];
                    return throatSpecialties.some(throatSpec => specialty.includes(throatSpec));
                }

                if (symptomsLower.includes('ear') || symptomsLower.includes('infection')) {
                    // For ear infections in children: pediatricians and family doctors
                    const earSpecialties = ['PEDIATRICS', 'FAMILY PRACTICE', 'FAMILY MEDICINE'];
                    return earSpecialties.some(earSpec => specialty.includes(earSpec));
                }

                if (symptomsLower.includes('fever') || symptomsLower.includes('cold') || symptomsLower.includes('flu')) {
                    // For fever/cold/flu in children: pediatricians and family doctors
                    const feverSpecialties = ['PEDIATRICS', 'FAMILY PRACTICE', 'FAMILY MEDICINE'];
                    return feverSpecialties.some(feverSpec => specialty.includes(feverSpec));
                }

                // Default for children: only pediatricians and family doctors
                return ['PEDIATRICS', 'FAMILY PRACTICE', 'FAMILY MEDICINE'].some(spec =>
                    specialty.includes(spec)
                );
            }

            // FOR ADULTS - More specialties allowed but still restricted
            if (symptomsLower.includes('chest') || symptomsLower.includes('heart') || symptomsLower.includes('cardiac') || symptomsLower.includes('cardio')) {
                // For chest pain/heart issues: cardiology, emergency medicine, internal medicine
                const cardiacSpecialties = [
                    'CARDIOLOGY',
                    'CARDIOVASCULAR',
                    'INTERNAL MEDICINE',
                    'EMERGENCY MEDICINE',
                    'FAMILY PRACTICE'
                ];
                return cardiacSpecialties.some(spec => specialty.includes(spec));
            }

            if (symptomsLower.includes('throat') || symptomsLower.includes('sore throat')) {
                // For sore throat in adults: family doctors, internists, ENT
                const adultThroatSpecialties = [
                    'FAMILY PRACTICE',
                    'FAMILY MEDICINE',
                    'INTERNAL MEDICINE',
                    'OTOLARYNGOLOGY'
                ];
                return adultThroatSpecialties.some(spec => specialty.includes(spec));
            }

            if (symptomsLower.includes('breath') || symptomsLower.includes('lung') || symptomsLower.includes('respiratory') || symptomsLower.includes('asthma')) {
                // For breathing issues: pulmonology, emergency medicine, internal medicine
                const respiratorySpecialties = [
                    'PULMONOLOGY',
                    'PULMONARY',
                    'INTERNAL MEDICINE',
                    'EMERGENCY MEDICINE',
                    'FAMILY PRACTICE'
                ];
                return respiratorySpecialties.some(spec => specialty.includes(spec));
            }

            if (symptomsLower.includes('stomach') || symptomsLower.includes('abdominal') || symptomsLower.includes('digestive') || symptomsLower.includes('gastro')) {
                // For digestive issues: gastroenterology, internal medicine
                const digestiveSpecialties = [
                    'GASTROENTEROLOGY',
                    'INTERNAL MEDICINE',
                    'FAMILY PRACTICE'
                ];
                return digestiveSpecialties.some(spec => specialty.includes(spec));
            }

            if (symptomsLower.includes('headache') || symptomsLower.includes('neurolog') || symptomsLower.includes('seizure')) {
                // For neurological issues: neurology, emergency medicine
                const neuroSpecialties = [
                    'NEUROLOGY',
                    'NEUROSURGERY',
                    'EMERGENCY MEDICINE',
                    'FAMILY PRACTICE'
                ];
                return neuroSpecialties.some(spec => specialty.includes(spec));
            }

            if (symptomsLower.includes('skin') || symptomsLower.includes('rash') || symptomsLower.includes('dermat')) {
                // For skin issues: dermatology
                const skinSpecialties = [
                    'DERMATOLOGY',
                    'FAMILY PRACTICE'
                ];
                return skinSpecialties.some(spec => specialty.includes(spec));
            }

            // If we get here and it's an adult with no specific symptoms, allow primary care
            const primaryCareSpecialties = [
                'FAMILY PRACTICE',
                'FAMILY MEDICINE',
                'INTERNAL MEDICINE',
                'GENERAL PRACTICE'
            ];
            return primaryCareSpecialties.some(spec => specialty.includes(spec));
        });
    }

    removeDuplicates(doctors) {
        const seen = new Set();
        return doctors.filter(doctor => {
            const key = doctor.uniqueKey;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });
    }

    async getSpecialties() {
        if (!this.isLoaded) {
            await this.loadCSVData();
        }
        return [...new Set(this.doctorsCache.map(d => d.primary_specialty).filter(Boolean))].sort();
    }
}

export const csvProcessorUltraStrict = new CSVProcessorUltraStrict();