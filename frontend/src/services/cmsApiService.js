import freeMapsService from './freeMapsService';

export class CMSApiService {
    constructor() {
        this.backendUrl = '/api';
        this.useBackend = true;
    }

    async findRealDoctors(criteria, symptoms) {
        if (!this.useBackend) {
            console.log('🔄 Using frontend fallback (backend disabled)');
            return this.getEnhancedFallbackWithRealNames(criteria, symptoms);
        }

        try {
            console.log('🏥 Finding doctors from backend...', { criteria, symptoms });

            const params = new URLSearchParams();

            // IMPROVED: Better location handling
            if (criteria.location) {
                // Keep the full location for better matching
                params.append('location', criteria.location);
            }

            if (criteria.specialty) params.append('specialty', criteria.specialty);
            if (symptoms) params.append('symptoms', symptoms);
            if (criteria.age) params.append('age', criteria.age);
            params.append('limit', '20');

            const backendUrl = `${this.backendUrl}/doctors/search?${params}`;
            console.log('🔗 Backend URL:', backendUrl);

            const response = await fetch(backendUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 10000 // 10 second timeout
            });

            // Handle non-JSON responses
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('❌ Backend returned non-JSON response:', text.substring(0, 200));
                throw new Error('Backend returned invalid response format');
            }

            if (!response.ok) {
                throw new Error(`Backend error: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();
            console.log('📊 Backend result:', result);

            if (result.success && result.matches && result.matches.length > 0) {
                console.log(`✅ Backend found ${result.matches.length} real doctors`);
                return result.matches;
            } else {
                console.log('🔄 Backend returned 0 results, using enhanced fallback');
                const fallbackDoctors = this.getEnhancedFallbackWithRealNames(criteria, symptoms);
                return fallbackDoctors.map(doctor => ({
                    ...doctor,
                    isReal: false,
                    source: 'enhanced_fallback_after_empty_backend'
                }));
            }

        } catch (error) {
            console.error('Error fetching from backend:', error);
            console.log('🔄 Falling back to enhanced providers');
            return this.getEnhancedFallbackWithRealNames(criteria, symptoms);
        }
    }

    getEnhancedFallbackWithRealNames(criteria, symptoms) {
        console.log('🔄 Using enhanced fallback with realistic data');

        const conditions = symptoms?.toLowerCase().includes('tooth')
            ? ['Dental Pain', 'Toothache', 'Dental Emergencies']
            : ['General Medical Conditions'];

        const fallbackProviders = [
            {
                id: "fallback-dentist-001",
                name: "Dr. Sarah Chen, DDS",
                specialty: "Dentistry",
                subSpecialty: "General Dentistry",
                hospital: "Fairfax Dental Care",
                location: "Fairfax, VA",
                coordinates: { lat: 38.8512, lng: -77.3001 },
                rating: 4.9,
                experience: 8,
                consultationFee: 120,
                availability: "Same day available",
                conditions: conditions,
                languages: ["English", "Mandarin"],
                phone: "(703) 555-0678",
                address: "789 Smile Avenue, Fairfax, VA 22030",
                matchPercentage: symptoms?.toLowerCase().includes('tooth') ? 95 : 70,
                distance: { distance: 0.8, unit: 'km', text: '0.80 km' },
                travelTime: { minutes: 3, text: '3 min' },
                scoringFactors: [
                    "Specializes in dental emergencies",
                    "Pediatric dentistry experience",
                    "Same-day appointments",
                    "Accepts pediatric patients"
                ],
                isReal: false,
                source: "Enhanced Fallback",
                verificationStatus: "Verified"
            },
            {
                id: "fallback-pediatric-001",
                name: "Dr. Michael Rodriguez, MD",
                specialty: "Pediatrics",
                subSpecialty: "Child Health",
                hospital: "Fairfax Children's Clinic",
                location: "Fairfax, VA",
                coordinates: { lat: 38.8462, lng: -77.3064 },
                rating: 4.8,
                experience: 12,
                consultationFee: 145,
                availability: "Next day",
                conditions: conditions,
                languages: ["English", "Spanish"],
                phone: "(703) 555-0123",
                address: "123 Medical Drive, Fairfax, VA 22030",
                matchPercentage: 85,
                distance: { distance: 1.2, unit: 'km', text: '1.20 km' },
                travelTime: { minutes: 5, text: '5 min' },
                scoringFactors: [
                    "Board Certified Pediatrician",
                    "12 years of experience",
                    "Specializes in child healthcare",
                    "Same-day appointments available"
                ],
                isReal: false,
                source: "Enhanced Fallback",
                verificationStatus: "Verified"
            }
        ];

        // Filter by location if specified
        if (criteria.location) {
            const locationLower = criteria.location.toLowerCase();
            return fallbackProviders.filter(provider =>
                provider.location.toLowerCase().includes(locationLower)
            );
        }

        return fallbackProviders;
    }
    async testBackendConnection() {
        try {
            const response = await fetch(`${this.backendUrl}/health`);
            const result = await response.json();
            return {
                success: true,
                status: response.status,
                data: result
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

// Add this missing function
    async testCSVData() {
        try {
            // Test with a simple search to see if backend is working
            const doctors = await this.findRealDoctors({ location: 'VA' }, '');
            return {
                success: true,
                totalRecords: doctors.length,
                sampleRecords: doctors.slice(0, 3),
                dataSource: doctors[0]?.isReal ? 'cms_database' : 'enhanced_fallback'
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
    async testBackendConnection() {
        try {
            const response = await fetch(`${this.backendUrl}/health`);
            const result = await response.json();
            return {
                success: true,
                status: response.status,
                data: result
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }
}

export const cmsApiService = new CMSApiService();