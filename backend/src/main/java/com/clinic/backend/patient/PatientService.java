package com.clinic.backend.patient;

import com.clinic.backend.patient.dto.PatientRequest;
import com.clinic.backend.patient.dto.PatientResponse;
import com.clinic.backend.patient.dto.PatientPersonalRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class PatientService {
    private final PatientRepository patientRepository;

    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> findAll() {
        return patientRepository.findAllByOrderByIdDesc()
                .stream().map(PatientResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public PatientResponse findByPatientId(String patientId) {
        return PatientResponse.from(getPatient(patientId));
    }

    @Transactional
    public PatientResponse create(PatientRequest request) {
        String phone = request.phone().trim();
        if (patientRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A patient with this phone number already exists");
        }
        String email = cleanNullable(request.email());
        if (email != null && patientRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email address is already registered to another patient");
        }
        long nextNumber = patientRepository.count() + 1;
        String patientId = "PAT" + String.format("%04d", nextNumber);
        Patient patient = new Patient(patientId, clean(request.fullName()), request.dateOfBirth(),
                request.gender(), phone, email, cleanNullable(request.address()),
                cleanNullable(request.bloodGroup()), cleanNullable(request.allergies()),
                cleanNullable(request.medicalConditions()));
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse update(String patientId, PatientRequest request) {
        Patient patient = getPatient(patientId);
        String phone = request.phone().trim();
        if (patientRepository.existsByPhoneAndPatientIdNot(phone, patientId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another patient already uses this phone number");
        }
        String email = cleanNullable(request.email());
        if (email != null && patientRepository.existsByEmailIgnoreCaseAndPatientIdNot(email, patientId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email address is already registered to another patient");
        }
        patient.updateDetails(clean(request.fullName()), request.dateOfBirth(), request.gender(),
                phone, email, cleanNullable(request.address()),
                cleanNullable(request.bloodGroup()), cleanNullable(request.allergies()),
                cleanNullable(request.medicalConditions()));
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse updatePersonalDetails(String patientId, PatientPersonalRequest request) {
        Patient patient = getPatient(patientId);
        String phone = request.phone().trim();
        if (patientRepository.existsByPhoneAndPatientIdNot(phone, patientId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another patient already uses this phone number");
        }
        String email = cleanNullable(request.email());
        if (email != null && patientRepository.existsByEmailIgnoreCaseAndPatientIdNot(email, patientId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email address is already registered to another patient");
        }
        patient.updateDetails(clean(request.fullName()), request.dateOfBirth(), request.gender(),
                phone, email, cleanNullable(request.address()),
                cleanNullable(request.bloodGroup()), patient.getAllergies(), patient.getMedicalConditions());
        return PatientResponse.from(patientRepository.save(patient));
    }

    private Patient getPatient(String patientId) {
        return patientRepository.findByPatientId(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
    }

    private String clean(String value) { return value.trim(); }
    private String cleanNullable(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
