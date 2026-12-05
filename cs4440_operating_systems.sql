-- CS4440 - Operating Systems Review
-- Exported from the quiz saved through the local Create Quiz page.
-- 20 English questions: 15 regular, 5 bonus; 4 choices each; 30 seconds.
-- Import reverse_kahoot_schema.sql first, then run this entire file.
-- This file uses the existing reverse_kahoot database and portable IDs.
-- Re-running it preserves existing rows and does not add duplicate questions.
-- Quiz matching uses its title and description. Existing matching rows are not overwritten.
-- No accounts, passwords, player records, scores, or leaderboard data are exported.

SET NAMES utf8mb4;
USE reverse_kahoot;
START TRANSACTION;

INSERT INTO quizzes (title, description, default_time_seconds, is_published, updated_at)
SELECT 'CS4440 - Operating Systems Review', 'Review core operating system concepts: processes, threads, CPU scheduling, synchronization, deadlocks, memory management, IPC, and file I/O. Includes 15 regular questions and 5 bonus questions.', 30, 1, NOW()
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM quizzes WHERE title = 'CS4440 - Operating Systems Review' AND description = 'Review core operating system concepts: processes, threads, CPU scheduling, synchronization, deadlocks, memory management, IPC, and file I/O. Includes 15 regular questions and 5 bonus questions.');

SET @rk_cs4440_quiz_id = (SELECT quiz_id FROM quizzes WHERE title = 'CS4440 - Operating Systems Review' AND description = 'Review core operating system concepts: processes, threads, CPU scheduling, synchronization, deadlocks, memory management, IPC, and file I/O. Includes 15 regular questions and 5 bonus questions.' ORDER BY quiz_id LIMIT 1);

-- Question 1 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is a primary responsibility of an operating system?', 'NORMAL', 'MULTIPLE_CHOICE', 1, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 1);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 1 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Designing the physical CPU' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Managing hardware resources and providing services to programs' AS option_text, 1 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Writing source code for every application' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Replacing all application software' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 2 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which statement best describes a process?', 'NORMAL', 'MULTIPLE_CHOICE', 2, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 2);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 2 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'A file stored on disk that is never executed' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'A physical component inside the CPU' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A collection of network cables' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'A program in execution with its own execution state' AS option_text, 1 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 3 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which resource is normally shared by threads within the same process?', 'NORMAL', 'MULTIPLE_CHOICE', 3, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 3);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 3 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'The process address space' AS option_text, 1 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Each thread''s program counter' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Each thread''s stack' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Each thread''s CPU register values' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 4 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What happens during a context switch between processes?', 'NORMAL', 'MULTIPLE_CHOICE', 4, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 4);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 4 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'The operating system permanently deletes the old process' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'The CPU converts source code into machine code' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'The operating system saves one process''s execution state and restores another''s' AS option_text, 1 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Every open file on the computer is closed' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 5 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which CPU scheduling algorithm gives each ready process a time quantum in cyclic order?', 'NORMAL', 'MULTIPLE_CHOICE', 5, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 5);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 5 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'First-Come, First-Served' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Shortest Job First' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Non-preemptive priority scheduling' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Round Robin' AS option_text, 1 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 6 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'How is a process''s turnaround time calculated?', 'NORMAL', 'MULTIPLE_CHOICE', 6, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 6);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 6 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Completion time minus arrival time' AS option_text, 1 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'First CPU start time minus arrival time' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'CPU burst time divided by the time quantum' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Arrival time minus completion time' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 7 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is a race condition?', 'NORMAL', 'MULTIPLE_CHOICE', 7, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 7);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 7 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'A process always finishes before its deadline' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'A CPU runs at a higher clock speed' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A result depends on the timing of concurrent accesses to shared data' AS option_text, 1 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'All threads execute one after another in a fixed order' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 8 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is the main purpose of a mutex?', 'NORMAL', 'MULTIPLE_CHOICE', 8, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 8);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 8 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'To increase the size of virtual memory' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'To allow only one thread at a time into a protected critical section' AS option_text, 1 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'To assign every process the same priority' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'To eliminate the need for all interprocess communication' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 9 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which is NOT one of the four Coffman conditions required for deadlock?', 'NORMAL', 'MULTIPLE_CHOICE', 9, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 9);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 9 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Mandatory resource preemption' AS option_text, 1 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Mutual exclusion' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Hold and wait' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Circular wait' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 10 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What does starvation mean in CPU scheduling?', 'NORMAL', 'MULTIPLE_CHOICE', 10, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 10);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 10 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'A process has completed all of its work' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'All processes are waiting for one another in a cycle' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A ready process is indefinitely denied CPU time' AS option_text, 1 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'The computer has no files on its storage device' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 11 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'In a paging system, what are physical memory blocks called?', 'NORMAL', 'MULTIPLE_CHOICE', 11, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 11);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 11 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Segments' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Frames' AS option_text, 1 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Directories' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Sockets' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 12 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'When does a demand-paging page fault occur?', 'NORMAL', 'MULTIPLE_CHOICE', 12, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 12);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 12 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Every time a process executes an arithmetic instruction' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Only when the CPU temperature is too high' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Whenever a file is renamed' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'When a process accesses a virtual page that is not currently in physical memory' AS option_text, 1 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 13 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What does a Translation Lookaside Buffer (TLB) cache?', 'NORMAL', 'MULTIPLE_CHOICE', 13, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 13);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 13 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Recently typed keyboard characters' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'The contents of all files on disk' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Recent virtual-page-to-physical-frame translations' AS option_text, 1 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'The source code of every running program' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 14 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is internal fragmentation?', 'NORMAL', 'MULTIPLE_CHOICE', 14, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 14);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 14 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Unused space inside an allocated memory block' AS option_text, 1 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Free memory split into separate gaps between allocated blocks' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A circular chain of processes waiting for resources' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'A missing network packet' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 15 (NORMAL)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is the purpose of a system call?', 'NORMAL', 'MULTIPLE_CHOICE', 15, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 15);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 15 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'To let an application directly replace the CPU hardware' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'To guarantee that a program has no bugs' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'To force every application to run with kernel privileges at all times' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'To let a user program request a service from the operating system kernel' AS option_text, 1 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 16 (BONUS)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which synchronization mechanism can count available instances of a resource?', 'BONUS', 'MULTIPLE_CHOICE', 16, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 16);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 16 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'A file extension' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'A counting semaphore' AS option_text, 1 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A disk partition' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'A CPU cache line' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 17 (BONUS)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'Which is an example of interprocess communication (IPC)?', 'BONUS', 'MULTIPLE_CHOICE', 17, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 17);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 17 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Sending data through a pipe' AS option_text, 1 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'Increasing the monitor brightness' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'Changing a source file''s font size' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'Adding more keys to a keyboard' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 18 (BONUS)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What does virtual memory allow an operating system to provide?', 'BONUS', 'MULTIPLE_CHOICE', 18, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 18);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 18 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'Infinite physical RAM with no storage requirements' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'A guarantee that page faults never occur' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A separate physical CPU for every process' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'A per-process virtual address space mapped to physical memory' AS option_text, 1 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 19 (BONUS)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'What is thrashing in a virtual memory system?', 'BONUS', 'MULTIPLE_CHOICE', 19, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 19);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 19 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'The CPU executes only arithmetic instructions' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'The system spends excessive time paging instead of doing useful work' AS option_text, 1 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A process successfully releases all of its locks' AS option_text, 0 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'The file system automatically removes duplicate files' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

-- Question 20 (BONUS)
INSERT INTO questions (quiz_id, question_text, question_kind, question_type, question_order, time_seconds)
SELECT @rk_cs4440_quiz_id, 'On a POSIX-style system, what is a file descriptor?', 'BONUS', 'MULTIPLE_CHOICE', 20, 30
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 20);
SET @rk_cs4440_question_id = (SELECT question_id FROM questions WHERE quiz_id = @rk_cs4440_quiz_id AND question_order = 20 LIMIT 1);
INSERT INTO answer_options (question_id, option_text, is_correct, option_order)
SELECT @rk_cs4440_question_id, seed.option_text, seed.is_correct, seed.option_order
FROM (
  SELECT 'The physical location of the CPU' AS option_text, 0 AS is_correct, 0 AS option_order
  UNION ALL SELECT 'The full contents of a file stored inside its name' AS option_text, 0 AS is_correct, 1 AS option_order
  UNION ALL SELECT 'A per-process integer handle used to refer to an open file or similar I/O resource' AS option_text, 1 AS is_correct, 2 AS option_order
  UNION ALL SELECT 'A password that unlocks every file on the computer' AS option_text, 0 AS is_correct, 3 AS option_order
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM answer_options existing WHERE existing.question_id = @rk_cs4440_question_id AND existing.option_order = seed.option_order);

COMMIT;

-- Verify the imported quiz (expected: 20 total, 15 regular, 5 bonus).
SELECT z.quiz_id, z.title, COUNT(q.question_id) AS total_questions,
  SUM(q.question_kind = 'NORMAL') AS regular_questions,
  SUM(q.question_kind = 'BONUS') AS bonus_questions
FROM quizzes z JOIN questions q ON q.quiz_id = z.quiz_id
WHERE z.quiz_id = @rk_cs4440_quiz_id
GROUP BY z.quiz_id, z.title;
