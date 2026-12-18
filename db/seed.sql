-- Second School Classes — Initial Seed Data (Idempotent)

INSERT INTO website_settings (key, value) VALUES
  ('site_name', 'Second School Classes'),
  ('site_tagline', 'Your Second School. Your First Step Towards Success.'),
  ('hero_headline', 'Your Second School. Your First Step Towards Success.'),
  ('hero_subtext', 'Learn better, prepare smarter and achieve your academic goals with structured classes, expert guidance and quality learning resources.'),
  ('hero_image', 'https://images.pexels.com/photos/8617941/pexels-photo-8617941.jpeg?auto=compress&cs=tinysrgb&w=1600'),
  ('about_intro', 'Second School Classes is a dedicated academic coaching institute that walks alongside school education - reinforcing what students learn, filling gaps, and building the confidence needed to excel. We act as every student''s "second school": a place where concepts are strengthened, doubts are resolved, and preparation becomes structured and measurable.'),
  ('about_philosophy', 'We believe every student can excel with the right guidance. Our teaching is concept-based rather than rote - we build understanding first, then speed, then mastery through regular assessment and personal attention.'),
  ('about_mission', 'To make quality academic guidance accessible, structured and measurable for every student - so that no child is left behind because of crowded classrooms or one-size-fits-all teaching.'),
  ('about_vision', 'To be the most trusted academic coaching partner for school students - known for honest guidance, strong fundamentals and consistent results.'),
  ('about_history', 'Second School Classes was founded by experienced educators who saw students struggling in large classrooms where individual attention was impossible. The institute was built around a simple idea: every student deserves a second place where they are truly taught. (Placeholder history - replace with the academy''s real story.)'),
  ('stats_note', 'All statistics below are sample placeholders until verified by the academy.'),
  ('stat_students', '1200'),
  ('stat_faculty', '15'),
  ('stat_courses', '7'),
  ('stat_years', '12'),
  ('contact_phone', '+91 90000 00000'),
  ('contact_email', 'info@secondschoolclasses.com'),
  ('contact_address', 'Sample Address: 2nd Floor, Main Market Road, Near City Clock Tower, Your City, India - 000000'),
  ('contact_hours', 'Monday - Saturday: 8:00 AM - 8:00 PM, Sunday: 9:00 AM - 1:00 PM'),
  ('contact_map_query', 'Main Market Road, Your City, India'),
  ('social_instagram', ''),
  ('social_facebook', ''),
  ('social_youtube', ''),
  ('social_whatsapp', ''),
  ('hero_badge', 'Admissions Open - Limited Seats'),
  ('hero_primary_cta', 'Explore Our Classes'),
  ('hero_secondary_cta', 'Enquire Now'),
  ('hero_secondary_image', 'https://images.pexels.com/photos/5212340/pexels-photo-5212340.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('about_home_title', 'A second place where students are truly taught'),
  ('about_home_image', 'https://images.pexels.com/photos/7396377/pexels-photo-7396377.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('about_page_title', 'The academy behind the results'),
  ('about_page_subtitle', 'Second School Classes exists to give every school student a second place where they are truly taught - patiently, personally and thoroughly.'),
  ('about_page_image', 'https://images.pexels.com/photos/35745592/pexels-photo-35745592.jpeg?auto=compress&cs=tinysrgb&w=1200'),
  ('classes_eyebrow', 'Our Classes'),
  ('classes_title', 'Programmes for every stage of school'),
  ('classes_subtitle', 'Structured coaching across grades and subjects - in classroom, online and hybrid modes.'),
  ('why_us_eyebrow', 'Why Choose Us?'),
  ('why_us_title', 'Built around how students actually learn'),
  ('resources_eyebrow', 'Learning Resources'),
  ('resources_title', 'Everything a student needs, in one place'),
  ('achievements_subtitle', 'Celebrating student progress and academic milestones.'),
  ('faculty_subtitle', 'Experienced educators dedicated to building strong fundamentals and student confidence.'),
  ('testimonials_subtitle', 'What students and parents say about learning with Second School Classes.'),
  ('cta_title', 'Start Your Learning Journey Today.'),
  ('cta_subtitle', 'Talk to our counsellors, visit a class, or simply ask us how we can help.'),
  ('footer_about', 'A premium academic coaching institute offering structured classes, expert faculty, quality study material, test series and complete learning resources for school students.')
ON CONFLICT (key) DO NOTHING;

INSERT INTO courses (title, slug, description, grades, subjects, mode, image_url, methodology, timetable, fee, sort_order) VALUES
  ('Class 6-8 Foundation Program', 'class-6-8', 'Strong fundamentals in core subjects during the crucial middle-school years, with activity-based learning and regular revision cycles.', 'Class 6, Class 7, Class 8', ARRAY['Mathematics','Science','English','Social Studies'], 'hybrid', 'https://images.pexels.com/photos/18012463/pexels-photo-18012463.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Concept-first teaching with weekly revision, worksheets and personal mentoring.', 'Mon-Fri, 4:00 PM - 7:00 PM (Sample)', 'Contact for fee details', 1),
  ('Class 9-10 Board Excellence', 'class-9-10', 'Rigorous preparation for board examinations with chapter-wise tests, previous-year practice and answer-writing skills.', 'Class 9, Class 10', ARRAY['Mathematics','Science','English','Social Studies'], 'hybrid', 'https://images.pexels.com/photos/18012456/pexels-photo-18012456.jpeg?auto=compress&cs=tinysrgb&w=1200', 'NCERT mastery first, then board-pattern practice with evaluated answer writing.', 'Mon-Sat, 5:00 PM - 8:00 PM (Sample)', 'Contact for fee details', 2),
  ('Class 11-12 Science & Commerce', 'class-11-12', 'Senior-secondary coaching for Science and Commerce streams with deep concept coverage and board-focused assessment.', 'Class 11, Class 12', ARRAY['Physics','Chemistry','Mathematics','Biology','Accountancy','Economics','Business Studies'], 'hybrid', 'https://images.pexels.com/photos/8199151/pexels-photo-8199151.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Stream-specialist faculty, structured notes and weekly cumulative testing.', 'Mon-Sat, Morning & Evening batches (Sample)', 'Contact for fee details', 3),
  ('Subject-Wise Coaching', 'subject-wise', 'Focused single-subject coaching for students who need targeted improvement in one or two subjects.', 'Class 6 to Class 12', ARRAY['Mathematics','Science','English','Physics','Chemistry','Accountancy'], 'online', 'https://images.pexels.com/photos/5212342/pexels-photo-5212342.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Diagnostic test first, then a personalised plan for the chosen subject.', 'Flexible slots (Sample)', 'Contact for fee details', 4),
  ('Board Examination Preparation', 'board-exam-prep', 'Intensive pre-board and board revision programme with full-syllabus tests, sample papers and exam-strategy sessions.', 'Class 10, Class 12', ARRAY['All Board Subjects'], 'offline', 'https://images.pexels.com/photos/249360/pexels-photo-249360.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Full-syllabus mock boards every fortnight with detailed evaluated feedback.', 'Dec-Feb intensive schedule (Sample)', 'Contact for fee details', 5),
  ('Foundation Courses', 'foundation-courses', 'Early preparation for competitive examinations built on school syllabus - NTSE, Olympiads and scholarship tests.', 'Class 7 to Class 10', ARRAY['Mathematics','Science','Mental Ability'], 'hybrid', 'https://images.pexels.com/photos/3231359/pexels-photo-3231359.jpeg?auto=compress&cs=tinysrgb&w=1200', 'School syllabus plus higher-order thinking modules, weekend practice tests.', 'Weekends, 9:00 AM - 1:00 PM (Sample)', 'Contact for fee details', 6),
  ('Competitive Examination Preparation', 'competitive-exams', 'Preparation for scholarship and aptitude examinations alongside school studies, with mock tests and analysis sessions.', 'Class 9 to Class 12', ARRAY['Quantitative Aptitude','Logical Reasoning','General Knowledge'], 'online', 'https://images.pexels.com/photos/18870256/pexels-photo-18870256.jpeg?auto=compress&cs=tinysrgb&w=1200', 'Concept classes, speed-building drills and full-length computer-based mocks.', 'Evening batches (Sample)', 'Contact for fee details', 7)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO faculty (name, subject, qualification, experience, bio, photo_url, sort_order)
SELECT * FROM (VALUES
  ('Sample: Faculty Name 1', 'Mathematics', 'M.Sc. Mathematics, B.Ed.', '10+ years', 'Placeholder biography. Replace with the real teacher''s profile - areas of specialisation, teaching approach and recognitions.', 'https://images.pexels.com/photos/9271168/pexels-photo-9271168.jpeg?auto=compress&cs=tinysrgb&w=600', 1),
  ('Sample: Faculty Name 2', 'Science', 'M.Sc. Physics, B.Ed.', '8+ years', 'Placeholder biography. Replace with the real teacher''s profile, covering classroom strengths and student outcomes.', 'https://images.pexels.com/photos/16160869/pexels-photo-16160869.jpeg?auto=compress&cs=tinysrgb&w=600', 2),
  ('Sample: Faculty Name 3', 'English', 'M.A. English, B.Ed.', '12+ years', 'Placeholder biography. Replace with the real teacher''s profile.', 'https://images.pexels.com/photos/7752788/pexels-photo-7752788.jpeg?auto=compress&cs=tinysrgb&w=600', 3),
  ('Sample: Faculty Name 4', 'Commerce', 'M.Com, B.Ed.', '9+ years', 'Placeholder biography. Replace with the real teacher''s profile.', 'https://images.pexels.com/photos/5308640/pexels-photo-5308640.jpeg?auto=compress&cs=tinysrgb&w=600', 4)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM faculty);

INSERT INTO question_papers (title, class_label, subject, board, exam_year, paper_type, description, pdf_url)
SELECT * FROM (VALUES
  ('Class 10 Mathematics Half-Yearly Examination', 'Class 10', 'Mathematics', 'CBSE', 2024, 'Half-Yearly', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', ''),
  ('Class 10 Science Annual Examination', 'Class 10', 'Science', 'CBSE', 2023, 'Annual', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', ''),
  ('Class 12 Physics Annual Examination', 'Class 12', 'Physics', 'CBSE', 2024, 'Annual', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', ''),
  ('Class 12 Accountancy Annual Examination', 'Class 12', 'Accountancy', 'State Board', 2023, 'Annual', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', ''),
  ('Class 8 Mathematics Terminal Examination', 'Class 8', 'Mathematics', 'State Board', 2024, 'Terminal', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', ''),
  ('Class 9 English Annual Examination', 'Class 9', 'English', 'CBSE', 2023, 'Annual', 'Sample placeholder paper - replace with an actual permitted paper and upload the PDF.', '')
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM question_papers);

INSERT INTO study_materials (title, description, class_label, subject, chapter, resource_type, pdf_url)
SELECT * FROM (VALUES
  ('Real Numbers - Formula Sheet & Practice Set', 'Sample study material: key formulas and graded practice problems with answers.', 'Class 10', 'Mathematics', 'Real Numbers', 'PDF', ''),
  ('Light - Reflection & Refraction Notes', 'Sample study material: complete chapter notes with ray diagrams and solved examples.', 'Class 10', 'Science', 'Light', 'PDF', ''),
  ('Motion - Concept Builder Worksheet', 'Sample study material: concept questions and numericals on motion.', 'Class 9', 'Physics', 'Motion', 'PDF', ''),
  ('Tenses - Grammar Practice Workbook', 'Sample study material: tense rules and 100 practice sentences.', 'Class 8', 'English', 'Tenses', 'PDF', ''),
  ('Partnership Accounts - Revision Notes', 'Sample study material: fundamentals of partnership accounts with formats.', 'Class 12', 'Accountancy', 'Partnership Accounts', 'PDF', ''),
  ('Trigonometry - Board Exam Special', 'Sample study material: identity drills and board-pattern questions.', 'Class 10', 'Mathematics', 'Trigonometry', 'PDF', '')
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM study_materials);

INSERT INTO ebooks (title, author, description, subject, category, cover_url, pdf_url, preview_allowed)
SELECT * FROM (VALUES
  ('Mathematics Practice Handbook (Sample)', 'Second School Classes', 'Placeholder ebook: chapter-wise practice sets for middle school mathematics. Replace with academy-owned content.', 'Mathematics', 'Class 6-8', 'https://images.pexels.com/photos/249360/pexels-photo-249360.jpeg?auto=compress&cs=tinysrgb&w=600', '', true),
  ('Science Concept Compendium (Sample)', 'Second School Classes', 'Placeholder ebook: condensed science notes for board revision. Replace with academy-owned content.', 'Science', 'Class 10', 'https://images.pexels.com/photos/6237967/pexels-photo-6237967.jpeg?auto=compress&cs=tinysrgb&w=600', '', true),
  ('English Grammar Essentials (Sample)', 'Second School Classes', 'Placeholder ebook: grammar rules with exercises. Replace with academy-owned content.', 'English', 'Class 8-10', 'https://images.pexels.com/photos/5538350/pexels-photo-5538350.jpeg?auto=compress&cs=tinysrgb&w=600', '', true),
  ('Commerce Foundations Guide (Sample)', 'Second School Classes', 'Placeholder ebook: accountancy and economics basics for Class 11. Replace with academy-owned content.', 'Commerce', 'Class 11-12', 'https://images.pexels.com/photos/19314243/pexels-photo-19314243.jpeg?auto=compress&cs=tinysrgb&w=600', '', true)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM ebooks);

INSERT INTO testimonials (student_name, class_label, quote, photo_url, sort_order)
SELECT * FROM (VALUES
  ('Sample Student 1', 'Class 10', 'This is a sample testimonial for demonstration. Replace with genuine, approved student feedback before publishing.', 'https://images.pexels.com/photos/40582302/pexels-photo-40582302.jpeg?auto=compress&cs=tinysrgb&w=400', 1),
  ('Sample Student 2', 'Class 12', 'This is a sample testimonial for demonstration. Replace with genuine, approved student feedback before publishing.', 'https://images.pexels.com/photos/18012463/pexels-photo-18012463.jpeg?auto=compress&cs=tinysrgb&w=400', 2),
  ('Sample Student 3', 'Class 8', 'This is a sample testimonial for demonstration. Replace with genuine, approved student feedback before publishing.', 'https://images.pexels.com/photos/3231359/pexels-photo-3231359.jpeg?auto=compress&cs=tinysrgb&w=400', 3),
  ('Sample Student 4', 'Class 9', 'This is a sample testimonial for demonstration. Replace with genuine, approved student feedback before publishing.', 'https://images.pexels.com/photos/39122596/pexels-photo-39122596.jpeg?auto=compress&cs=tinysrgb&w=400', 4)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM testimonials);

INSERT INTO achievements (student_name, exam_name, class_label, session_label, details, highlights)
SELECT * FROM (VALUES
  ('Sample Student', 'Sample Board Examination', 'Class 10', '2024-25', 'PLACEHOLDER ENTRY - do not publish as real. Replace with verified academy results only.', ARRAY['Placeholder highlight 1','Placeholder highlight 2']),
  ('Sample Student', 'Sample Scholarship Test', 'Class 8', '2024-25', 'PLACEHOLDER ENTRY - do not publish as real. Replace with verified academy results only.', ARRAY['Placeholder highlight 1']),
  ('Sample Student', 'Sample Pre-Board Assessment', 'Class 12', '2024-25', 'PLACEHOLDER ENTRY - do not publish as real. Replace with verified academy results only.', ARRAY['Placeholder highlight 1'])
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM achievements);

INSERT INTO announcements (title, body, published)
SELECT * FROM (VALUES
  ('Admissions Open (Sample)', 'This is a sample announcement. Admissions are open for the new academic session - replace with the academy''s live notice.', true),
  ('New Test Series Uploaded (Sample)', 'This is a sample announcement. A new practice test series is available in the Test Series section.', true)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM announcements);

INSERT INTO faqs (question, answer, sort_order)
SELECT * FROM (VALUES
  ('How do I enrol or start the admission process?', 'Simply submit an enquiry through the Enquire Now button or the Contact page. Our counselling team will call you back to understand your requirements, arrange a visit or demo class, and complete the enrolment formally.', 1),
  ('Which classes and subjects do you coach?', 'We coach school students from Class 6 to Class 12 across core subjects, with dedicated programmes for board preparation, foundation building and competitive exam readiness. Offerings may vary - see the Classes page for currently published programmes.', 2),
  ('Do you offer both online and offline classes?', 'Yes. Most programmes are available in offline classroom, live online, or hybrid modes. Each course card shows the available mode, and you can also state your preference in the enquiry form.', 3),
  ('Is study material included with the classes?', 'Yes, structured study material - chapter notes, worksheets and practice sets - is included with enrolled programmes. Selected resources are also available in the public Study Material library.', 4),
  ('How do test series work?', 'Enrolled students get scheduled tests with instant online results and performance analysis. Public test series are also listed on the Test Series page, which any student can attempt online with a timer and automatic evaluation.', 5),
  ('Are previous year question papers available?', 'Yes, our Previous Year Papers library lets you filter by class, subject, board and year, preview and download papers the academy has permission to distribute.', 6),
  ('What is the fee structure?', 'Fees vary by programme, class and mode. Please submit an enquiry or contact our counselling desk for the current fee sheet - we keep fees transparent with no hidden charges. (Fee fields on course pages are placeholders until confirmed.)', 7),
  ('Can I talk to a counsellor before deciding?', 'Absolutely. Book a free counselling session through the Contact page - we will discuss the student''s current level, goals and the right programme fit.', 8)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM faqs);

INSERT INTO test_series (title, slug, description, class_label, exam_name)
VALUES ('Foundation Practice Tests (Sample)', 'foundation-practice-tests', 'Sample test series for demonstration. Online practice tests with timer and automatic evaluation. Replace with the academy''s real test series.', 'Class 6-10', 'School Practice')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tests (series_id, title, description, class_label, subject, duration_minutes, total_marks, instructions)
SELECT s.id, v.title, v.description, v.class_label, v.subject, 15, 10,
  'Each question carries 1 mark. There is no negative marking in this sample test. Choose the single best option. The test auto-submits when the timer ends. This is a SAMPLE test for demonstration.'
FROM test_series s, (VALUES
  ('Mathematics Practice Test - Class 8 (Sample)', 'Sample 10-question mathematics practice test for Class 8.', 'Class 8', 'Mathematics'),
  ('Science Practice Test - Class 10 (Sample)', 'Sample 10-question science practice test for Class 10.', 'Class 10', 'Science'),
  ('English Practice Test - Class 6 (Sample)', 'Sample 10-question English practice test for Class 6.', 'Class 6', 'English')
) AS v(title, description, class_label, subject)
WHERE s.slug = 'foundation-practice-tests'
AND NOT EXISTS (SELECT 1 FROM tests);

INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, sort_order)
SELECT t.id, v.qt, v.a, v.b, v.c, v.d, v.correct, v.ord
FROM tests t, (VALUES
  ('(Sample) What is the value of 2^3 (2 cubed)?', '6', '8', '9', '5', 2, 1),
  ('(Sample) The sum of interior angles of a triangle is:', '90 degrees', '180 degrees', '270 degrees', '360 degrees', 2, 2),
  ('(Sample) Which of these is a perfect square?', '20', '36', '45', '50', 2, 3),
  ('(Sample) What is 15% of 200?', '30', '25', '35', '15', 1, 4),
  ('(Sample) The additive inverse of -7 is:', '-7', '0', '7', '1', 3, 5),
  ('(Sample) A number divisible by 2 is called:', 'Odd', 'Prime', 'Even', 'Composite', 3, 6),
  ('(Sample) 3/4 of 48 equals:', '36', '32', '40', '34', 1, 7),
  ('(Sample) The square root of 144 is:', '11', '12', '13', '14', 2, 8),
  ('(Sample) Which is the smallest prime number?', '0', '1', '2', '3', 3, 9),
  ('(Sample) If x + 5 = 12, then x equals:', '5', '6', '7', '8', 3, 10)
) AS v(qt, a, b, c, d, correct, ord)
WHERE t.title LIKE 'Mathematics Practice Test - Class 8%'
AND NOT EXISTS (SELECT 1 FROM questions WHERE test_id = t.id);

INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, sort_order)
SELECT t.id, v.qt, v.a, v.b, v.c, v.d, v.correct, v.ord
FROM tests t, (VALUES
  ('(Sample) The chemical formula of common salt is:', 'KCl', 'NaCl', 'CaCl2', 'NaOH', 2, 1),
  ('(Sample) Which gas do plants absorb during photosynthesis?', 'Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen', 3, 2),
  ('(Sample) The SI unit of electric current is:', 'Volt', 'Ohm', 'Watt', 'Ampere', 4, 3),
  ('(Sample) Which mirror is used in vehicle rear-view mirrors?', 'Concave', 'Convex', 'Plane', 'Cylindrical', 2, 4),
  ('(Sample) The powerhouse of the cell is:', 'Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body', 3, 5),
  ('(Sample) Water boils at (at sea level):', '90 C', '100 C', '110 C', '120 C', 2, 6),
  ('(Sample) Which element has the symbol O?', 'Gold', 'Osmium', 'Oxygen', 'Oxide', 3, 7),
  ('(Sample) Ohm''s law relates:', 'V = IR', 'V = I/R', 'I = VR', 'R = VI', 1, 8),
  ('(Sample) Which of these is a chemical change?', 'Melting ice', 'Boiling water', 'Rusting iron', 'Cutting paper', 3, 9),
  ('(Sample) The focal length of a plane mirror is:', 'Zero', 'Infinite', 'One', 'Negative', 2, 10)
) AS v(qt, a, b, c, d, correct, ord)
WHERE t.title LIKE 'Science Practice Test - Class 10%'
AND NOT EXISTS (SELECT 1 FROM questions WHERE test_id = t.id);

INSERT INTO questions (test_id, question_text, option_a, option_b, option_c, option_d, correct_option, sort_order)
SELECT t.id, v.qt, v.a, v.b, v.c, v.d, v.correct, v.ord
FROM tests t, (VALUES
  ('(Sample) Choose the correct spelling:', 'Recieve', 'Receive', 'Receve', 'Riceive', 2, 1),
  ('(Sample) The plural of "child" is:', 'Childs', 'Childes', 'Children', 'Childrens', 3, 2),
  ('(Sample) She ___ to school every day.', 'go', 'goes', 'going', 'gone', 2, 3),
  ('(Sample) Which word is a synonym of "happy"?', 'Sad', 'Angry', 'Joyful', 'Tired', 3, 4),
  ('(Sample) The opposite of "ancient" is:', 'Old', 'Modern', 'Historic', 'Aged', 2, 5),
  ('(Sample) Identify the noun: "The dog barked loudly."', 'barked', 'loudly', 'dog', 'The', 3, 6),
  ('(Sample) Which sentence is correct?', 'He don''t know.', 'He doesn''t know.', 'He not know.', 'He no know.', 2, 7),
  ('(Sample) The past tense of "write" is:', 'Writed', 'Wrote', 'Written', 'Writing', 2, 8),
  ('(Sample) An article before "honest man":', 'A', 'An', 'The only', 'No article', 2, 9),
  ('(Sample) Which is a question word?', 'Quickly', 'Where', 'Bright', 'Under', 2, 10)
) AS v(qt, a, b, c, d, correct, ord)
WHERE t.title LIKE 'English Practice Test - Class 6%'
AND NOT EXISTS (SELECT 1 FROM questions WHERE test_id = t.id);

-- Initial admin accounts are provisioned via `npm run db:setup` / `npm run db:seed`
-- using SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD from your local `.env` file.
