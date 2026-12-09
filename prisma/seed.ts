import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const prisma = new PrismaClient();

/**
 * Seed source of truth: src/lib/dbData.json — the same dataset the Cloudflare
 * Pages edge API serves (620 questions / 45 tests / 11 practice categories).
 * Previously this seed generated only ~120 questions / 26 tests from 33 inline
 * templates, so a self-hosted Express deployment silently had a much smaller
 * question bank than the Pages deployment. It now loads the real dataset and
 * preserves the original entity IDs wherever the Prisma schema allows.
 *
 * Idempotency: every entity is upserted by its preserved ID (exams by slug),
 * options and test-question links are deleted and recreated per parent, and
 * the sample attempt is only created once — so the seed is safe to re-run.
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const dbDataPath = path.join(here, '..', 'src', 'lib', 'dbData.json');
const dbData = JSON.parse(fs.readFileSync(dbDataPath, 'utf-8')) as {
  tests: any[];
  practiceCategories: any[];
  questions: any[];
  testsWithQuestions: any[];
};

// Exam metadata (category / difficulty / description) is not stored in
// dbData.json; these are the canonical values used by the app itself
// (see src/lib/fallbackData.ts FALLBACK_EXAMS and the previous seed).
const EXAM_METADATA: Record<string, { category: string; difficulty: string; description: string }> = {
  'sbi-po': {
    category: 'Banking',
    difficulty: 'Hard',
    description: 'State Bank of India Probationary Officer Prelims & Mains recruitment examination. High competition with sectional and overall cutoffs.',
  },
  'ssc-cgl': {
    category: 'SSC',
    difficulty: 'Moderate',
    description: 'Staff Selection Commission Combined Graduate Level Examination for Group B & C central government posts.',
  },
  'ibps-po': {
    category: 'Banking',
    difficulty: 'Hard',
    description: 'Institute of Banking Personnel Selection Common Recruitment Process for Probationary Officers across 11 public sector banks.',
  },
  'sbi-clerk': {
    category: 'Banking',
    difficulty: 'Moderate',
    description: 'SBI Junior Associates (Customer Support & Sales) clerical cadre nationwide recruitment test.',
  },
  'rbi-grade-b': {
    category: 'Regulatory',
    difficulty: 'Hard',
    description: 'Reserve Bank of India Grade B Officers Phase 1 recruitment examination with comprehensive economic and general awareness.',
  },
  'rrb-po': {
    category: 'Banking',
    difficulty: 'Moderate',
    description: 'Regional Rural Banks Officer Scale-I Common Recruitment examination conducted by IBPS.',
  },
  'rrb-ntpc-ug': {
    category: 'Railways',
    difficulty: 'Moderate',
    description: 'Railway Recruitment Boards CEN No. 07/2026 Non-Technical Popular Categories (Under Graduate) official exam pattern with 100-question CBT-1 master simulations, 1/3rd negative marking, and sectional speed drills.',
  },
  'bca-5th-sem': {
    category: 'University Degree',
    difficulty: 'Moderate',
    description: 'Chaudhary Charan Singh University (CCSU) BCA 5th Semester comprehensive examination coverage with solved PYQs, subject drills, and semester practice tests.',
  },
};

/** Pick the most frequently used name for an id (ties: first seen wins). */
function modalName(votes: Map<string, Map<string, number>>, id: string): string | undefined {
  const m = votes.get(id);
  if (!m) return undefined;
  let best: string | undefined;
  let bestCount = -1;
  for (const [name, count] of m) {
    if (count > bestCount) {
      best = name;
      bestCount = count;
    }
  }
  return best;
}

function vote(votes: Map<string, Map<string, number>>, id: string, name?: string) {
  if (!id || !name) return;
  if (!votes.has(id)) votes.set(id, new Map());
  const m = votes.get(id)!;
  m.set(name, (m.get(name) || 0) + 1);
}

async function main() {
  console.log('Seeding ABHI MOCK TEST database from src/lib/dbData.json...');

  // 1. Admin & Test User
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@abhimocktest.com';
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    console.error('ERROR: ADMIN_PASSWORD environment variable is required for seeding.');
    process.exit(1);
  }
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Abhi Exam Administrator',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Abhi Exam Administrator',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });
  console.log(`Admin user ready: ${adminUser.email}`);

  const studentEmail = 'student@abhimocktest.com';
  // Demo-student password comes from the environment; the literal below is a
  // documented LOCAL DEV fallback only (never use it in a real deployment).
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || 'Student123!';
  if (!process.env.SEED_STUDENT_PASSWORD) {
    console.warn('WARNING: SEED_STUDENT_PASSWORD is not set — using the documented dev fallback password for the demo student account. Do NOT use this in production.');
  }
  const studentPasswordHash = await bcrypt.hash(studentPassword, 10);
  const studentUser = await prisma.user.upsert({
    where: { email: studentEmail },
    update: {
      name: 'Abhishek Sharma',
      passwordHash: studentPasswordHash,
      role: 'USER',
    },
    create: {
      name: 'Abhishek Sharma',
      email: studentEmail,
      passwordHash: studentPasswordHash,
      role: 'USER',
    },
  });
  console.log(`Student user ready: ${studentUser.email}`);

  // 2. Derive the exam / subject / topic graph from dbData.
  // dbData has no top-level exams/subjects/topics arrays: exams are identified
  // by the tests (examId + examSlug + examName), subjects and topics are
  // embedded in the questions (either as nested {id, name} objects or as
  // flat subjectId/subjectName + topicId/topicName fields).
  const examById = new Map<string, { id: string; slug: string; name: string }>();
  for (const t of dbData.tests) {
    if (t.examId && !examById.has(t.examId)) {
      examById.set(t.examId, { id: t.examId, slug: t.examSlug, name: t.examName });
    }
  }
  for (const tw of dbData.testsWithQuestions) {
    if (tw.examId && !examById.has(tw.examId)) {
      examById.set(tw.examId, { id: tw.examId, slug: tw.examSlug, name: tw.examName });
    }
  }

  const subjectNameVotes = new Map<string, Map<string, number>>();
  const subjectExam = new Map<string, string>(); // subjectId -> examId
  const topicNameVotes = new Map<string, Map<string, number>>();
  const topicSubject = new Map<string, string>(); // topicId -> subjectId

  const noteSubject = (subjectId?: string, name?: string, examId?: string) => {
    if (!subjectId) return;
    vote(subjectNameVotes, subjectId, name);
    if (examId && !subjectExam.has(subjectId)) subjectExam.set(subjectId, examId);
  };
  const noteTopic = (topicId?: string, name?: string, subjectId?: string) => {
    if (!topicId) return;
    vote(topicNameVotes, topicId, name);
    if (subjectId && !topicSubject.has(topicId)) topicSubject.set(topicId, subjectId);
  };

  for (const q of dbData.questions) {
    noteSubject(q.subjectId, q.subject?.name || q.subjectName, q.examId);
    noteTopic(q.topic?.id || q.topicId, q.topic?.name || q.topicName, q.subjectId);
  }
  for (const tw of dbData.testsWithQuestions) {
    for (const q of tw.questions || []) {
      noteSubject(q.subjectId, q.subjectName, tw.examId);
      noteTopic(q.topicId, q.topicName, q.subjectId);
    }
  }
  for (const t of dbData.tests) {
    noteSubject(t.subjectId, t.subjectName, t.examId);
  }
  // Canonical topic names come from the practice categories where available
  // (BCA topic ids in questions carry a different sub-topic label per
  // question; the category definition holds the canonical topic name).
  for (const cat of dbData.practiceCategories) {
    for (const tp of cat.topics || []) {
      if (tp.id && tp.name) {
        if (!topicNameVotes.has(tp.id)) topicNameVotes.set(tp.id, new Map());
        topicNameVotes.get(tp.id)!.set(tp.name, Number.MAX_SAFE_INTEGER);
      }
    }
  }

  // 3. Exams (upsert by slug, preserving the dbData ID on create)
  for (const ex of examById.values()) {
    const meta = EXAM_METADATA[ex.slug] || {
      category: 'General',
      difficulty: 'Moderate',
      description: `${ex.name} examination.`,
    };
    await prisma.exam.upsert({
      where: { slug: ex.slug },
      update: {
        name: ex.name,
        category: meta.category,
        difficulty: meta.difficulty,
        description: meta.description,
        isActive: true,
      },
      create: {
        id: ex.id,
        name: ex.name,
        slug: ex.slug,
        category: meta.category,
        difficulty: meta.difficulty,
        description: meta.description,
        isActive: true,
      },
    });
  }
  console.log(`Seeded ${examById.size} exams`);

  // 4. Subjects (upsert by preserved ID)
  let subjectCount = 0;
  for (const [subjectId, examId] of subjectExam) {
    const name = modalName(subjectNameVotes, subjectId);
    if (!name || !examById.has(examId)) continue;
    await prisma.subject.upsert({
      where: { id: subjectId },
      update: { name, examId },
      create: {
        id: subjectId,
        examId,
        name,
        description: `Core syllabus module for ${name} under ${examById.get(examId)!.name}`,
      },
    });
    subjectCount++;
  }
  console.log(`Seeded ${subjectCount} subjects`);

  // 5. Topics (upsert by preserved ID)
  let topicCount = 0;
  for (const [topicId, subjectId] of topicSubject) {
    const name = modalName(topicNameVotes, topicId);
    if (!name || !subjectExam.has(subjectId)) continue;
    await prisma.topic.upsert({
      where: { id: topicId },
      update: { name, subjectId },
      create: {
        id: topicId,
        subjectId,
        name,
        description: `Practice sets and concepts for ${name}`,
      },
    });
    topicCount++;
  }
  console.log(`Seeded ${topicCount} topics`);

  // 6. Questions + options (upsert by preserved ID; options recreated)
  let questionCount = 0;
  for (const q of dbData.questions) {
    const examId = q.examId || subjectExam.get(q.subjectId);
    if (!examId || !examById.has(examId) || !subjectExam.has(q.subjectId)) {
      console.warn(`Skipping question ${q.id}: unresolved exam/subject mapping`);
      continue;
    }
    const topicId = q.topic?.id || q.topicId || null;
    const data = {
      examId,
      subjectId: q.subjectId,
      topicId: topicId && topicSubject.has(topicId) ? topicId : null,
      questionText: q.questionText,
      questionType: q.questionType || 'MCQ',
      difficulty: q.difficulty || 'Moderate',
      marks: typeof q.marks === 'number' ? q.marks : 1.0,
      negativeMarks: typeof q.negativeMarks === 'number' ? q.negativeMarks : 0.25,
      explanation: q.explanation ?? null,
      // dbData RRB questions carry the shortcut in a `formula` field.
      shortcut: q.shortcut ?? q.formula ?? null,
    };
    await prisma.option.deleteMany({ where: { questionId: q.id } });
    await prisma.question.upsert({
      where: { id: q.id },
      update: data,
      create: { id: q.id, ...data },
    });
    const options = (q.options || []).map((opt: any) => ({
      ...(opt.id ? { id: opt.id } : {}),
      questionId: q.id,
      optionKey: opt.optionKey,
      optionText: opt.optionText,
      isCorrect: !!opt.isCorrect,
    }));
    if (options.length > 0) {
      await prisma.option.createMany({ data: options });
    }
    questionCount++;
  }
  console.log(`Seeded ${questionCount} questions with options`);

  // 7. Tests + test-question links (upsert by preserved ID; links recreated)
  const linksByTest = new Map<string, { questionId: string; order: number }[]>();
  for (const tw of dbData.testsWithQuestions) {
    linksByTest.set(
      tw.id,
      (tw.questions || []).map((q: any, idx: number) => ({
        questionId: q.id,
        order: typeof q.order === 'number' ? q.order : idx + 1,
      })),
    );
  }

  let testCount = 0;
  let linkCount = 0;
  for (const t of dbData.tests) {
    if (!examById.has(t.examId)) {
      console.warn(`Skipping test ${t.id}: unknown exam ${t.examId}`);
      continue;
    }
    const data = {
      examId: t.examId,
      subjectId: t.subjectId && subjectExam.has(t.subjectId) ? t.subjectId : null,
      title: t.title,
      description: t.description ?? null,
      testType: t.testType || 'Full Length',
      duration: t.duration,
      totalMarks: t.totalMarks,
      negativeMarks: typeof t.negativeMarks === 'number' ? t.negativeMarks : 0.25,
      difficulty: t.difficulty || 'Moderate',
      isPremium: !!t.isPremium,
      isPublished: true,
    };
    await prisma.test.upsert({
      where: { id: t.id },
      update: data,
      create: { id: t.id, ...data },
    });
    testCount++;

    await prisma.testQuestion.deleteMany({ where: { testId: t.id } });
    const links = (linksByTest.get(t.id) || []).filter((l) =>
      dbData.questions.some((q: any) => q.id === l.questionId),
    );
    if (links.length > 0) {
      await prisma.testQuestion.createMany({
        data: links.map((l) => ({
          testId: t.id,
          questionId: l.questionId,
          questionOrder: l.order,
        })),
      });
      linkCount += links.length;
    }
  }
  console.log(`Seeded ${testCount} tests with ${linkCount} test-question links`);
  console.log(
    `Practice categories in dbData: ${dbData.practiceCategories.length} ` +
      '(served from subjects/topics above; no separate Prisma model exists)',
  );

  // 8. Seed a Completed Attempt for the student user so Dashboard and
  // Analytics have instant historical data (only once — idempotent).
  const firstTest = await prisma.test.findFirst({
    where: { title: 'SBI PO Prelims Full Mock 1' },
    include: { testQuestions: { include: { question: { include: { options: true } } } } },
  });

  const existingAttempt = firstTest
    ? await prisma.attempt.findFirst({
        where: { userId: studentUser.id, testId: firstTest.id, status: 'COMPLETED' },
      })
    : null;

  if (firstTest && firstTest.testQuestions.length > 0 && !existingAttempt) {
    const questions = firstTest.testQuestions.map((tq) => tq.question);
    const totalQ = questions.length;
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let totalScore = 0;

    const startedAt = new Date(Date.now() - 3600 * 1000 * 4); // 4 hours ago
    const submittedAt = new Date(startedAt.getTime() + 42 * 60 * 1000); // 42 mins

    const attempt = await prisma.attempt.create({
      data: {
        userId: studentUser.id,
        testId: firstTest.id,
        status: 'COMPLETED',
        startedAt,
        submittedAt,
        timeTaken: 42 * 60,
        score: 0,
        percentage: 0,
        accuracy: 0,
        correctCount: 0,
        wrongCount: 0,
        unansweredCount: 0,
      },
    });

    for (let idx = 0; idx < questions.length; idx++) {
      const q = questions[idx];
      const correctOpt = q.options.find((o) => o.isCorrect);
      const wrongOpt = q.options.find((o) => !o.isCorrect);

      let selectedOption: string | null = null;
      let isCorrect: boolean | null = null;
      let marksObtained = 0;

      if (idx < Math.floor(totalQ * 0.65)) {
        // Correct answer
        selectedOption = correctOpt?.optionKey || 'A';
        isCorrect = true;
        marksObtained = q.marks;
        correct++;
        totalScore += q.marks;
      } else if (idx < Math.floor(totalQ * 0.85)) {
        // Wrong answer
        selectedOption = wrongOpt?.optionKey || 'B';
        isCorrect = false;
        marksObtained = -q.negativeMarks;
        wrong++;
        totalScore -= q.negativeMarks;
      } else {
        // Unanswered
        unanswered++;
      }

      await prisma.attemptAnswer.create({
        data: {
          attemptId: attempt.id,
          questionId: q.id,
          selectedOption,
          isCorrect,
          marksObtained,
          timeSpent: 60 + (idx % 40),
          isMarked: idx % 4 === 0,
        },
      });
    }

    const accuracy = correct + wrong > 0 ? (correct / (correct + wrong)) * 100 : 0;
    const percentage = firstTest.totalMarks > 0 ? (totalScore / firstTest.totalMarks) * 100 : 0;

    await prisma.attempt.update({
      where: { id: attempt.id },
      data: {
        score: Math.max(0, parseFloat(totalScore.toFixed(2))),
        percentage: parseFloat(percentage.toFixed(2)),
        accuracy: parseFloat(accuracy.toFixed(2)),
        correctCount: correct,
        wrongCount: wrong,
        unansweredCount: unanswered,
      },
    });

    console.log(`Seeded sample attempt for ${studentUser.email} on ${firstTest.title}`);
  }

  console.log('Database seed finished successfully!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
