package com.clinic.backend.treatment;

import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.patient.Patient;
import com.clinic.backend.patient.PatientRepository;
import com.clinic.backend.treatment.dto.TreatmentRequest;
import com.clinic.backend.treatment.dto.TreatmentResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.UUID;

@Service
public class TreatmentService {
    private final TreatmentRepository treatments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public TreatmentService(TreatmentRepository treatments, PatientRepository patients, DoctorRepository doctors) {
        this.treatments = treatments; this.patients = patients; this.doctors = doctors;
    }

    @Transactional(readOnly = true)
    public List<TreatmentResponse> findAll() { return treatments.findAllByOrderByTreatmentDateDescIdDesc().stream().map(TreatmentResponse::from).toList(); }

    @Transactional(readOnly = true)
    public List<TreatmentResponse> findForDoctor(String email) { return treatments.findByDoctor_EmailIgnoreCaseOrderByTreatmentDateDescIdDesc(email).stream().map(TreatmentResponse::from).toList(); }

    @Transactional
    public TreatmentResponse create(TreatmentRequest request, String doctorEmail, boolean admin) {
        Patient patient = activePatient(request.patientId());
        Doctor doctor = admin ? activeDoctor(request.doctorId()) : doctorForEmail(doctorEmail);
        String id = "TRT" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return TreatmentResponse.from(treatments.save(new Treatment(id, patient, doctor, request.treatmentDate(),
            cleanRequired(request.procedureName()), clean(request.toothNumber()), clean(request.diagnosis()),
            clean(request.notes()), request.amount(), request.status())));
    }

    @Transactional
    public TreatmentResponse update(String id, TreatmentRequest request, String doctorEmail, boolean admin) {
        Treatment treatment = get(id);
        if (!admin && !treatment.getDoctor().getEmail().equalsIgnoreCase(doctorEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can update only your own treatment records");
        }
        if (!treatment.getPatient().getPatientId().equals(request.patientId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient cannot be changed after a treatment record is created");
        }
        treatment.update(request.treatmentDate(), cleanRequired(request.procedureName()), clean(request.toothNumber()),
            clean(request.diagnosis()), clean(request.notes()), request.amount(), request.status());
        return TreatmentResponse.from(treatments.save(treatment));
    }

    private Treatment get(String id) { return treatments.findByTreatmentId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Treatment record not found")); }
    private Patient activePatient(String id) {
        Patient patient = patients.findByPatientId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        if (!"Active".equalsIgnoreCase(patient.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient is inactive");
        return patient;
    }
    private Doctor activeDoctor(String id) {
        if (id == null || id.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor is required");
        Doctor doctor = doctors.findByDoctorId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        if (!"Active".equalsIgnoreCase(doctor.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor is inactive");
        return doctor;
    }
    private Doctor doctorForEmail(String email) { return doctors.findByEmailIgnoreCase(email).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor profile not found")); }
    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
    private String cleanRequired(String value) { return value.trim(); }
}
