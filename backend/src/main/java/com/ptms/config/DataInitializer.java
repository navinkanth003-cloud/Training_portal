package com.ptms.config;

import com.ptms.college.College;
import com.ptms.college.CollegeRepository;
import com.ptms.curriculum.CurriculumModule;
import com.ptms.curriculum.CurriculumModuleRepository;
import com.ptms.curriculum.CurriculumVersion;
import com.ptms.curriculum.CurriculumVersionRepository;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.timetable.Classroom;
import com.ptms.timetable.ClassroomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final CollegeRepository collegeRepository;
    private final ProgrammeRepository programmeRepository;
    private final CurriculumVersionRepository versionRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final ClassroomRepository classroomRepository;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Checking PTMS baseline curriculum and classrooms initialization...");

        List<College> colleges = collegeRepository.findAll();
        if (colleges.isEmpty()) {
            log.info("No colleges found yet. Baseline seed deferred until college creation.");
            return;
        }

        College defaultCollege = colleges.get(0);

        // Seed classrooms if none exist
        if (classroomRepository.findByCollegeId(defaultCollege.getId()).isEmpty()) {
            for (int i = 1; i <= 10; i++) {
                Classroom room = Classroom.builder()
                        .college(defaultCollege)
                        .roomName("Training Hall " + (100 + i))
                        .capacity(45)
                        .status("ACTIVE")
                        .build();
                classroomRepository.save(room);
            }
            log.info("Seeded 10 training classrooms for college: {}", defaultCollege.getName());
        }

        // Seed Communication Skills Programme if none exists
        if (programmeRepository.findByCollegeId(defaultCollege.getId()).isEmpty()) {
            Programme programme = Programme.builder()
                    .college(defaultCollege)
                    .name("Communication Skills Development Programme")
                    .level("Beginner Level")
                    .totalHours(30)
                    .defaultBatchSize(40)
                    .startDate(LocalDate.now())
                    .endDate(LocalDate.now().plusDays(30))
                    .status("ACTIVE")
                    .build();
            Programme savedProgramme = programmeRepository.save(programme);

            CurriculumVersion version = CurriculumVersion.builder()
                    .programme(savedProgramme)
                    .versionNumber(1)
                    .status("PUBLISHED")
                    .publishedAt(LocalDateTime.now())
                    .build();
            CurriculumVersion savedVersion = versionRepository.save(version);

            String[][] modulesData = {
                {"1", "Introduction to Communication Skills", "Overview of interpersonal communication, barriers to communication, active participation mindset."},
                {"2", "Basic English Speaking and Vocabulary", "Everyday vocabulary, commonly used phrases, greeting protocols, self-introduction structure."},
                {"3", "Listening Skills", "Active vs passive listening, taking notes during lectures/briefs, comprehension and clarification techniques."},
                {"4", "Speaking Skills and Pronunciation", "Phonetics, neutral accent, intonation, syllable stress, common mispronounced words."},
                {"5", "Non-Verbal Communication and Body Language", "Posture, eye contact, gestures, facial expressions, workplace etiquette."},
                {"6", "Interpersonal and Social Communication", "Conversational skills, empathetic listening, constructive feedback, conflict de-escalation."},
                {"7", "Reading and Writing Skills", "Skimming and scanning techniques, business email etiquette, professional paragraph structuring."},
                {"8", "Group Discussion and Team Communication", "GD initiation, summarization, consensus building, body language in a group discussion."},
                {"9", "Presentation Skills and Interview Skills", "Slide presentation delivery, answering behavioral interview questions, elevator pitch."},
                {"10", "Practical Communication and Final Assessment", "Comprehensive role-play, mock personal interviews, feedback review, post-training assessment."}
            };

            for (String[] data : modulesData) {
                CurriculumModule module = CurriculumModule.builder()
                        .curriculumVersion(savedVersion)
                        .dayNumber(Integer.parseInt(data[0]))
                        .title(data[1])
                        .durationHours(BigDecimal.valueOf(3.0))
                        .objectives(data[2])
                        .teachingNotes("Allocate 60 mins theory + 120 mins hands-on group exercises.")
                        .build();
                moduleRepository.save(module);
            }
            log.info("Seeded 10 Communication Skills curriculum modules (30 hours) for programme: {}", savedProgramme.getName());
        }
    }
}
