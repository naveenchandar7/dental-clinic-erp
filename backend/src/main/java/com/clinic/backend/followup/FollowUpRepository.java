package com.clinic.backend.followup;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface FollowUpRepository extends JpaRepository<FollowUp, Long> {
    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<FollowUp> findByDoctor_EmailIgnoreCaseOrderByFollowUpDateAscIdDesc(String email);

    @EntityGraph(attributePaths = {"patient", "doctor"})
    List<FollowUp> findByPatient_PatientIdOrderByFollowUpDateDescIdDesc(String patientId);

    @EntityGraph(attributePaths = {"patient", "doctor"})
    Optional<FollowUp> findByFollowUpId(String followUpId);
}
