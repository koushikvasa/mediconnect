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

            const { location, symptoms, age, limit = 20 } = criteria;
            const symptomsLower = (symptoms || '').toLowerCase();
            const ageNum = parseInt(age) || 0;

            // ULTRA-STRICT FILTERING: Only return relevant specialties
            let filteredDoctors = this.applyUltraStrictFiltering(this.doctorsCache, symptomsLower, ageNum);

            console.log(`🎯 ULTRA-STRICT: After specialty filtering: ${filteredDoctors.length} doctors`);

            // FIXED: Better location parsing
            if (location && location.trim()) {
                const locationParts = location.toLowerCase().split(',').map(part => part.trim());
                const city = locationParts[0];
                const state = locationParts[1] ? locationParts[1].toUpperCase() : null;

                filteredDoctors = filteredDoctors.filter(doctor => {
                    const doctorCity = (doctor.city || '').toLowerCase();
                    const doctorState = (doctor.state || '').toUpperCase();

                    // Match city OR state if provided
                    if (state) {
                        return doctorCity.includes(city) || doctorState === state;
                    } else {
                        // If only city or general location provided, be more lenient
                        return doctorCity.includes(city) ||
                            doctorState.includes(location.toUpperCase()) ||
                            (doctor.zip_code && doctor.zip_code.includes(location));
                    }
                });
                console.log(`📍 ULTRA-STRICT: After location filtering: ${filteredDoctors.length} doctors`);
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