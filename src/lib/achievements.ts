/** Meaningful academic achievements. Awarded server-side from real data only. */
export type AchievementDef = { key: string; icon: string; title: string; description: string };

export const ACHIEVEMENTS: AchievementDef[] = [
  { key: "streak_7", icon: "🔥", title: "7-day revision streak", description: "Revised on seven consecutive days." },
  { key: "questions_100", icon: "📝", title: "100 questions completed", description: "Answered 100 practice questions in Revizo." },
  { key: "topic_mastered", icon: "🎯", title: "First topic mastered", description: "Reached 85% accuracy on a topic with real evidence." },
  { key: "grade_up", icon: "📈", title: "Improved predicted grade", description: "Your estimated grade moved up a band." },
  { key: "weekly_goal", icon: "🏆", title: "Completed weekly goal", description: "Hit your weekly revision target." },
  { key: "mistakes_25", icon: "🧠", title: "Reviewed 25 mistakes", description: "Went back and fixed 25 tracked mistakes." },
];

export function achievementFor(key: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.key === key);
}
