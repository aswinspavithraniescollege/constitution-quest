import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { awardXp, checkAndAwardBadges, logActivity, XP_REWARDS } from "@/lib/gamify";

// ============================================================
// NPTEL MOCK (100) — simulates the original NPTEL exam.
//
// GET  /api/student/nptel-mock
//   Returns 100 RANDOM questions pulled from ALL weeks.
//   Questions are reshuffled every time a student starts a new
//   attempt, so no two attempts are the same.
//
// POST /api/student/nptel-mock
//   Body: { answers, timeTakenSec, questionIds }
//   Submits answers, returns score + detailed results.
//   questionIds (returned from GET) is sent back so the server
//   knows exactly which 100 questions were in this attempt.
//
// Available to STUDENT and GUEST roles.
// ============================================================

const NPTEL_QUESTION_COUNT = 100;
const NPTEL_DURATION_MIN = 60;

// GET — fetch 100 random questions
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "STUDENT" && user.role !== "GUEST") {
    return NextResponse.json({ error: "Only students and guests can take the NPTEL mock." }, { status: 403 });
  }

  try {
    const allQuestions = await db.question.findMany({
      include: { topic: true, week: true },
    });

    if (allQuestions.length === 0) {
      return NextResponse.json({ error: "No questions available yet." }, { status: 404 });
    }

    // Fisher-Yates shuffle
    const shuffled = [...allQuestions];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const selected = shuffled.slice(0, Math.min(NPTEL_QUESTION_COUNT, shuffled.length));

    const safeQuestions = selected.map((q, i) => ({
      id: q.id,
      index: i + 1,
      questionText: q.questionText,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      difficulty: q.difficulty,
      topic: q.topic?.name,
      weekNumber: q.week?.number || null,
    }));

    await logActivity(user.id, "nptel_mock_start", `questions=${safeQuestions.length}`);

    return NextResponse.json({
      mockTest: {
        id: "nptel-100",
        title: "NPTEL MOCK (100)",
        description: "Full-length NPTEL-style exam. 100 random questions from all weeks. 60 minutes.",
        durationMin: NPTEL_DURATION_MIN,
        numQuestions: safeQuestions.length,
        isNptel: true,
      },
      questionIds: selected.map(q => q.id),
      questions: safeQuestions,
    });
  } catch (e) {
    console.error("NPTEL mock GET error:", e);
    return NextResponse.json({ error: "Failed to load NPTEL mock." }, { status: 500 });
  }
}

// POST — submit answers
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "STUDENT" && user.role !== "GUEST")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { answers, timeTakenSec, questionIds } = await req.json();
    if (!answers || !questionIds || !Array.isArray(questionIds)) {
      return NextResponse.json({ error: "answers and questionIds required" }, { status: 400 });
    }

    const questions = await db.question.findMany({
      where: { id: { in: questionIds } },
    });

    let score = 0;
    const detail: any[] = [];
    for (const q of questions) {
      const sel = answers[q.id];
      const correct = sel === q.correctOption;
      if (correct) score++;
      detail.push({
        questionId: q.id,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption,
        selectedOption: sel || null,
        isCorrect: correct,
        explanation: q.explanation,
        whyWrongA: q.whyWrongA,
        whyWrongB: q.whyWrongB,
        whyWrongC: q.whyWrongC,
        whyWrongD: q.whyWrongD,
      });
    }

    const total = questions.length;

    let xpAwarded = XP_REWARDS.MOCK_COMPLETE + 50;
    if (score === total && total > 0) xpAwarded += XP_REWARDS.MOCK_PERFECT;
    await awardXp(user.id, xpAwarded);
    const newBadges = await checkAndAwardBadges(user.id);
    await logActivity(user.id, "nptel_mock_complete",
      `score=${score}/${total}`, timeTakenSec);

    const updatedUser = await db.user.findUnique({
      where: { id: user.id },
      include: { college: true, department: true },
    });

    if (updatedUser) {
      const FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/nptel-constitution-of-india/databases/(default)/documents`;
      fetch(`${FIRESTORE_URL}/leaderboard/${updatedUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: {
          userId: { stringValue: updatedUser.id },
          name: { stringValue: updatedUser.name },
          username: { stringValue: updatedUser.username || "" },
          xp: { integerValue: String(updatedUser.xp) },
          level: { integerValue: String(updatedUser.level) },
          streak: { integerValue: String(updatedUser.streak) },
          collegeCode: { stringValue: updatedUser.college?.code || "" },
          deptCode: { stringValue: updatedUser.department?.code || "" },
          collegeName: { stringValue: updatedUser.college?.name || "" },
          updatedAt: { timestampValue: new Date().toISOString() },
        }}),
      }).catch(() => {});
      fetch(`${FIRESTORE_URL}/activityFeed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: {
          userId: { stringValue: updatedUser.id },
          userName: { stringValue: updatedUser.name },
          userRole: { stringValue: updatedUser.role },
          action: { stringValue: "nptel_mock_complete" },
          details: { stringValue: `NPTEL MOCK (100): ${score}/${total}` },
          collegeCode: { stringValue: updatedUser.college?.code || "" },
          collegeName: { stringValue: updatedUser.college?.name || "" },
          timestamp: { timestampValue: new Date().toISOString() },
        }}),
      }).catch(() => {});
    }

    return NextResponse.json({
      score,
      total,
      percent: total > 0 ? Math.round((score / total) * 100) : 0,
      detail,
      xpAwarded,
      newBadges: newBadges.length > 0 ? await db.badge.findMany({ where: { id: { in: newBadges } } }) : [],
      userStats: {
        xp: updatedUser?.xp,
        level: updatedUser?.level,
        streak: updatedUser?.streak,
      },
    });
  } catch (e) {
    console.error("NPTEL mock POST error:", e);
    return NextResponse.json({ error: "Submission failed" }, { status: 500 });
  }
}
