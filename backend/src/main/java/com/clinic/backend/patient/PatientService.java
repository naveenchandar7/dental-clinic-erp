package com.clinic.backend.patient;

import com.clinic.backend.appointment.AppointmentRepository;
import com.clinic.backend.appointment.dto.AppointmentResponse;
import com.clinic.backend.followup.FollowUpRepository;
import com.clinic.backend.patient.dto.PatientHistoryResponse;
import com.clinic.backend.patient.dto.PatientRequest;
import com.clinic.backend.patient.dto.PatientResponse;
import com.clinic.backend.patient.dto.PatientPersonalRequest;
import com.clinic.backend.treatment.TreatmentRepository;
import com.clinic.backend.treatment.dto.TreatmentResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class PatientService {
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final TreatmentRepository treatmentRepository;
    private final FollowUpRepository followUpRepository;

    public PatientService(PatientRepository patientRepository,
                          AppointmentRepository appointmentRepository,
                          TreatmentRepository treatmentRepository,
                          FollowUpRepository followUpRepository) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.treatmentRepository = treatmentRepository;
        this.followUpRepository = followUpRepository;
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> findAll() {
        return patientRepository.findAllByOrderByIdDesc()
                .stream().map(PatientResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> findForDoctor(String doctorEmail) {
        java.util.LinkedHashMap<String, Patient> assigned = new java.util.LinkedHashMap<>();
        appointmentRepository.findByDoctor_EmailIgnoreCaseOrderByAppointmentDateDescStartTimeDesc(doctorEmail)
                .forEach(a -> assigned.putIfAbsent(a.getPatient().getPatientId(), a.getPatient()));
        treatmentRepository.findByDoctor_EmailIgnoreCaseOrderByTreatmentDateDescIdDesc(doctorEmail)
                .forEach(t -> assigned.putIfAbsent(t.getPatient().getPatientId(), t.getPatient()));
        followUpRepository.findByDoctor_EmailIgnoreCaseOrderByFollowUpDateAscIdDesc(doctorEmail)
                .forEach(f -> assigned.putIfAbsent(f.getPatient().getPatientId(), f.getPatient()));
        return assigned.values().stream().map(PatientResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public boolean isAssignedToDoctor(String patientId, String doctorEmail) {
        boolean hasAppt = appointmentRepository.findByDoctor_EmailIgnoreCaseOrderByAppointmentDateDescStartTimeDesc(doctorEmail)
                .stream().anyMatch(a -> a.getPatient().getPatientId().equals(patientId));
        if (hasAppt) return true;
        boolean hasTreatment = treatmentRepository.findByDoctor_EmailIgnoreCaseOrderByTreatmentDateDescIdDesc(doctorEmail)
                .stream().anyMatch(t -> t.getPatient().getPatientId().equals(patientId));
        if (hasTreatment) return true;
        return followUpRepository.findByDoctor_EmailIgnoreCaseOrderByFollowUpDateAscIdDesc(doctorEmail)
                .stream().anyMatch(f -> f.getPatient().getPatientId().equals(patientId));
    }

    @Transactional(readOnly = true)
    public PatientResponse findByPatientId(String patientId) {
        return PatientResponse.from(getPatient(patientId));
    }

    @Transactional(readOnly = true)
    public PatientHistoryResponse getHistory(String patientId, boolean includeTreatments) {
        Patient patient = getPatient(patientId);
        List<AppointmentResponse> appointments = appointmentRepository
                .findByPatient_PatientIdOrderByAppointmentDateDescStartTimeDesc(patientId)
                .stream().map(AppointmentResponse::from).toList();
        List<TreatmentResponse> treatments = includeTreatments
                ? treatmentRepository.findByPatient_PatientIdOrderByTreatmentDateDescIdDesc(patientId)
                        .stream().map(TreatmentResponse::from).toList()
                : List.of();
        List<PatientHistoryResponse.FollowUpItem> followUps = followUpRepository
                .findByPatient_PatientIdOrderByFollowUpDateDescIdDesc(patientId)
                .stream().map(PatientHistoryResponse.FollowUpItem::from).toList();
        return new PatientHistoryResponse(PatientResponse.from(patient), appointments, treatments, followUps);
    }

    @Transactional
    public PatientResponse create(PatientRequest request) {
        String phone = request.phone().trim();
        long nextNumber = patientRepository.count() + 1;
        String patientId = "PAT" + String.format("%04d", nextNumber);
        Patient patient = new Patient(patientId, clean(request.fullName()), request.dateOfBirth(),
                request.gender(), phone, cleanNullable(request.email()), cleanNullable(request.address()),
                cleanNullable(request.bloodGroup()), cleanNullable(request.allergies()),
                cleanNullable(request.medicalConditions()));
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse update(String patientId, PatientRequest request) {
        Patient patient = getPatient(patientId);
        String phone = request.phone().trim();
        patient.updateDetails(clean(request.fullName()), request.dateOfBirth(), request.gender(),
                phone, cleanNullable(request.email()), cleanNullable(request.address()),
                cleanNullable(request.bloodGroup()), cleanNullable(request.allergies()),
                cleanNullable(request.medicalConditions()));
        return PatientResponse.from(patientRepository.save(patient));
    }

    @Transactional
    public PatientResponse updatePersonalDetails(String patientId, PatientPersonalRequest request) {
        Patient patient = getPatient(patientId);
        String phone = request.phone().trim();
        patient.updateDetails(clean(request.fullName()), request.dateOfBirth(), request.gender(),
                phone, cleanNullable(request.email()), cleanNullable(request.address()),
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
