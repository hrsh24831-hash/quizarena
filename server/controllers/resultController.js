// Controller functions for teacher session history, detailed reports, and student results

const mongoose = require("mongoose");
const Session = require("../models/Session");

// Parse pagination query parameters with safe defaults
const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// Sort players highest score first and assign shared ranks on ties (1, 1, 3...)
const rankPlayers = (players) => {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const ranked = [];
  let currentRank = 1;

  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i].score < sorted[i - 1].score) {
      currentRank = i + 1;
    }

    ranked.push({
      studentId: sorted[i].student.toString(),
      name: sorted[i].name,
      score: sorted[i].score,
      rank: currentRank,
    });
  }

  return ranked;
};

// @desc    Get paginated list of ended sessions for the logged-in teacher
// @route   GET /api/results/teacher/history
const getTeacherHistory = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { teacher: req.user._id, status: "ended" };

    const [sessions, total] = await Promise.all([
      Session.find(filter)
        .populate("quiz", "title")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Session.countDocuments(filter),
    ]);

    const history = sessions.map((session) => {
      const playerCount = session.players.length;
      const totalScore = session.players.reduce((sum, p) => sum + p.score, 0);
      const averageScore =
        playerCount > 0 ? Math.round(totalScore / playerCount) : 0;

      return {
        sessionId: session._id,
        quizTitle: session.quiz ? session.quiz.title : "Deleted Quiz",
        date: session.updatedAt || session.createdAt,
        playerCount,
        averageScore,
      };
    });

    return res.status(200).json({
      sessions: history,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a full analytics report for one ended session (owner teacher only)
// @route   GET /api/results/teacher/:sessionId
const getTeacherReport = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
      return res.status(400).json({ message: "Invalid session ID" });
    }

    const session = await Session.findById(sessionId).populate("quiz");
    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You do not have permission to view this report",
      });
    }

    if (session.status !== "ended") {
      return res.status(400).json({
        message: "Report is only available after the session has ended",
      });
    }

    // Calculate summary metrics
    const totalPlayers = session.players.length;
    const totalScore = session.players.reduce((sum, p) => sum + p.score, 0);
    const averageScore =
      totalPlayers > 0 ? Math.round(totalScore / totalPlayers) : 0;

    const totalAnswers = session.answers.length;
    const totalCorrect = session.answers.filter((a) => a.isCorrect).length;
    const overallAccuracy =
      totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

    // Count correct answers per student for the leaderboard
    const correctByStudent = new Map();
    for (const ans of session.answers) {
      if (ans.isCorrect) {
        const sid = ans.student.toString();
        correctByStudent.set(sid, (correctByStudent.get(sid) || 0) + 1);
      }
    }

    const leaderboard = rankPlayers(session.players).map((player) => ({
      name: player.name,
      score: player.score,
      rank: player.rank,
      correctCount: correctByStudent.get(player.studentId) || 0,
    }));

    // MongoDB aggregation pipeline to compute per-question analytics:
    // 1. $match: select only this session document
    // 2. $unwind: split the answers array into one document per answer
    // 3. $group: group by questionIndex and count total, correct, time, and option picks
    // 4. $project: compute percentCorrect, averageTimeTaken, and optionCounts array
    // 5. $sort: order questions from index 0 upwards
    const aggregatedStats = await Session.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(sessionId) } },
      { $unwind: "$answers" },
      {
        $group: {
          _id: "$answers.questionIndex",
          totalAnswers: { $sum: 1 },
          correctCount: {
            $sum: { $cond: ["$answers.isCorrect", 1, 0] },
          },
          totalTime: { $sum: "$answers.timeTaken" },
          option0: {
            $sum: { $cond: [{ $eq: ["$answers.selectedIndex", 0] }, 1, 0] },
          },
          option1: {
            $sum: { $cond: [{ $eq: ["$answers.selectedIndex", 1] }, 1, 0] },
          },
          option2: {
            $sum: { $cond: [{ $eq: ["$answers.selectedIndex", 2] }, 1, 0] },
          },
          option3: {
            $sum: { $cond: [{ $eq: ["$answers.selectedIndex", 3] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          questionIndex: "$_id",
          percentCorrect: {
            $round: [
              {
                $multiply: [
                  { $divide: ["$correctCount", "$totalAnswers"] },
                  100,
                ],
              },
              0,
            ],
          },
          averageTimeTaken: {
            $round: [{ $divide: ["$totalTime", "$totalAnswers"] }, 1],
          },
          optionCounts: ["$option0", "$option1", "$option2", "$option3"],
        },
      },
      { $sort: { questionIndex: 1 } },
    ]);

    const statsByIndex = new Map();
    for (const stat of aggregatedStats) {
      statsByIndex.set(stat.questionIndex, stat);
    }

    let questions = [];

    if (session.quiz && Array.isArray(session.quiz.questions)) {
      // Combine quiz question details with aggregated stats
      questions = session.quiz.questions.map((q, idx) => {
        const stat = statsByIndex.get(idx);
        return {
          questionIndex: idx,
          questionText: q.questionText,
          options: q.options,
          correctIndex: q.correctIndex,
          percentCorrect: stat ? stat.percentCorrect : 0,
          averageTimeTaken: stat ? stat.averageTimeTaken : 0,
          optionCounts: stat ? stat.optionCounts : [0, 0, 0, 0],
        };
      });
    } else {
      // Fallback if the quiz was deleted after the session ended (omit correctIndex)
      questions = aggregatedStats.map((stat) => ({
        questionIndex: stat.questionIndex,
        questionText: `Question ${stat.questionIndex + 1}`,
        options: ["Option 1", "Option 2", "Option 3", "Option 4"],
        percentCorrect: stat.percentCorrect,
        averageTimeTaken: stat.averageTimeTaken,
        optionCounts: stat.optionCounts,
      }));
    }

    // Find the question with the lowest percentCorrect
    let hardestQuestionIndex = null;
    if (questions.length > 0) {
      let lowestPercent = questions[0].percentCorrect;
      hardestQuestionIndex = questions[0].questionIndex;

      for (const q of questions) {
        if (q.percentCorrect < lowestPercent) {
          lowestPercent = q.percentCorrect;
          hardestQuestionIndex = q.questionIndex;
        }
      }
    }

    return res.status(200).json({
      summary: {
        quizTitle: session.quiz ? session.quiz.title : "Deleted Quiz",
        date: session.updatedAt || session.createdAt,
        totalPlayers,
        averageScore,
        overallAccuracy,
      },
      leaderboard,
      questions,
      hardestQuestionIndex,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get paginated ended quiz results for the logged-in student
// @route   GET /api/results/student/my-results
const getStudentResults = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const studentId = req.user._id;
    const filter = { status: "ended", "players.student": studentId };

    const [sessions, total] = await Promise.all([
      Session.find(filter)
        .populate("quiz", "title")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Session.countDocuments(filter),
    ]);

    const results = sessions.map((session) => {
      const ranked = rankPlayers(session.players);
      const myRanked = ranked.find(
        (p) => p.studentId === studentId.toString()
      );

      // Compute accuracy from this student's own answers in the session
      const myAnswers = session.answers.filter(
        (a) => a.student.toString() === studentId.toString()
      );
      const totalAnswered = myAnswers.length;
      const correctCount = myAnswers.filter((a) => a.isCorrect).length;
      const accuracy =
        totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

      return {
        sessionId: session._id,
        quizTitle: session.quiz ? session.quiz.title : "Deleted Quiz",
        date: session.updatedAt || session.createdAt,
        score: myRanked ? myRanked.score : 0,
        rank: myRanked ? myRanked.rank : session.players.length,
        totalPlayers: session.players.length,
        correctCount,
        totalAnswered,
        accuracy,
      };
    });

    return res.status(200).json({
      results,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTeacherHistory,
  getTeacherReport,
  getStudentResults,
};
