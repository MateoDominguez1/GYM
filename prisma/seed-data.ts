export type SeedExercise = {
  name: string;
  category: string;
  muscleGroups: string[];
  equipment: (
    | "FULL_GYM"
    | "BASIC_GYM"
    | "HOME_GYM"
    | "DUMBBELLS"
    | "MACHINES"
    | "BARBELL"
    | "BODYWEIGHT"
    | "OTHER"
  )[];
  defaultTempo?: string;
};

export const categories = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Core",
  "Cardio",
  "Full Body",
] as const;

export const exercises: SeedExercise[] = [
  // Chest
  { name: "Barbell Bench Press", category: "Chest", muscleGroups: ["chest", "triceps", "shoulders"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Incline Dumbbell Press", category: "Chest", muscleGroups: ["chest", "shoulders", "triceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Flat Dumbbell Press", category: "Chest", muscleGroups: ["chest", "triceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Cable Fly", category: "Chest", muscleGroups: ["chest"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Pec Deck Machine", category: "Chest", muscleGroups: ["chest"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Push-Up", category: "Chest", muscleGroups: ["chest", "triceps", "shoulders"], equipment: ["BODYWEIGHT"] },
  { name: "Dips (Chest Focus)", category: "Chest", muscleGroups: ["chest", "triceps"], equipment: ["BODYWEIGHT", "FULL_GYM"] },
  { name: "Machine Chest Press", category: "Chest", muscleGroups: ["chest", "triceps"], equipment: ["MACHINES", "FULL_GYM"] },

  // Back
  { name: "Deadlift", category: "Back", muscleGroups: ["back", "hamstrings", "glutes"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Pull-Up", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["BODYWEIGHT", "FULL_GYM"] },
  { name: "Lat Pulldown", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Barbell Row", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "One-Arm Dumbbell Row", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Seated Cable Row", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "T-Bar Row", category: "Back", muscleGroups: ["back", "biceps"], equipment: ["BARBELL", "FULL_GYM"] },
  { name: "Face Pull", category: "Back", muscleGroups: ["back", "shoulders"], equipment: ["MACHINES", "FULL_GYM"] },

  // Shoulders
  { name: "Barbell Shoulder Press", category: "Shoulders", muscleGroups: ["shoulders", "triceps"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Dumbbell Shoulder Press", category: "Shoulders", muscleGroups: ["shoulders", "triceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Lateral Raise", category: "Shoulders", muscleGroups: ["shoulders"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Rear Delt Fly", category: "Shoulders", muscleGroups: ["shoulders", "back"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Front Raise", category: "Shoulders", muscleGroups: ["shoulders"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Cable Lateral Raise", category: "Shoulders", muscleGroups: ["shoulders"], equipment: ["MACHINES", "FULL_GYM"] },

  // Biceps
  { name: "Barbell Curl", category: "Biceps", muscleGroups: ["biceps"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Dumbbell Curl", category: "Biceps", muscleGroups: ["biceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Hammer Curl", category: "Biceps", muscleGroups: ["biceps", "forearms"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Cable Curl", category: "Biceps", muscleGroups: ["biceps"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Preacher Curl", category: "Biceps", muscleGroups: ["biceps"], equipment: ["MACHINES", "FULL_GYM", "BARBELL"] },

  // Triceps
  { name: "Triceps Pushdown", category: "Triceps", muscleGroups: ["triceps"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Overhead Triceps Extension", category: "Triceps", muscleGroups: ["triceps"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
  { name: "Close-Grip Bench Press", category: "Triceps", muscleGroups: ["triceps", "chest"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Dips (Triceps Focus)", category: "Triceps", muscleGroups: ["triceps", "chest"], equipment: ["BODYWEIGHT", "FULL_GYM"] },
  { name: "Skull Crusher", category: "Triceps", muscleGroups: ["triceps"], equipment: ["BARBELL", "DUMBBELLS", "FULL_GYM"] },

  // Quads
  { name: "Back Squat", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Front Squat", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["BARBELL", "FULL_GYM"] },
  { name: "Leg Press", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Walking Lunge", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["DUMBBELLS", "BODYWEIGHT", "HOME_GYM"] },
  { name: "Leg Extension", category: "Quads", muscleGroups: ["quads"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Goblet Squat", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["DUMBBELLS", "HOME_GYM", "FULL_GYM"] },
  { name: "Bodyweight Squat", category: "Quads", muscleGroups: ["quads", "glutes"], equipment: ["BODYWEIGHT"] },

  // Hamstrings
  { name: "Romanian Deadlift", category: "Hamstrings", muscleGroups: ["hamstrings", "glutes"], equipment: ["BARBELL", "DUMBBELLS", "FULL_GYM", "BASIC_GYM"] },
  { name: "Lying Leg Curl", category: "Hamstrings", muscleGroups: ["hamstrings"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Seated Leg Curl", category: "Hamstrings", muscleGroups: ["hamstrings"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Good Morning", category: "Hamstrings", muscleGroups: ["hamstrings", "back"], equipment: ["BARBELL", "FULL_GYM"] },

  // Glutes
  { name: "Hip Thrust", category: "Glutes", muscleGroups: ["glutes", "hamstrings"], equipment: ["BARBELL", "FULL_GYM", "BASIC_GYM"] },
  { name: "Glute Bridge", category: "Glutes", muscleGroups: ["glutes"], equipment: ["BODYWEIGHT", "HOME_GYM"] },
  { name: "Cable Kickback", category: "Glutes", muscleGroups: ["glutes"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Bulgarian Split Squat", category: "Glutes", muscleGroups: ["glutes", "quads"], equipment: ["DUMBBELLS", "BODYWEIGHT", "HOME_GYM"] },

  // Calves
  { name: "Standing Calf Raise", category: "Calves", muscleGroups: ["calves"], equipment: ["MACHINES", "FULL_GYM", "BODYWEIGHT"] },
  { name: "Seated Calf Raise", category: "Calves", muscleGroups: ["calves"], equipment: ["MACHINES", "FULL_GYM"] },

  // Core
  { name: "Plank", category: "Core", muscleGroups: ["core"], equipment: ["BODYWEIGHT"] },
  { name: "Hanging Leg Raise", category: "Core", muscleGroups: ["core"], equipment: ["BODYWEIGHT", "FULL_GYM"] },
  { name: "Cable Crunch", category: "Core", muscleGroups: ["core"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Russian Twist", category: "Core", muscleGroups: ["core"], equipment: ["BODYWEIGHT", "DUMBBELLS", "HOME_GYM"] },
  { name: "Ab Wheel Rollout", category: "Core", muscleGroups: ["core"], equipment: ["OTHER", "HOME_GYM"] },

  // Cardio
  { name: "Treadmill Run", category: "Cardio", muscleGroups: ["cardio"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Stationary Bike", category: "Cardio", muscleGroups: ["cardio"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Rowing Machine", category: "Cardio", muscleGroups: ["cardio", "back"], equipment: ["MACHINES", "FULL_GYM"] },
  { name: "Jump Rope", category: "Cardio", muscleGroups: ["cardio", "calves"], equipment: ["OTHER", "BODYWEIGHT", "HOME_GYM"] },

  // Full Body
  { name: "Barbell Clean", category: "Full Body", muscleGroups: ["full body"], equipment: ["BARBELL", "FULL_GYM"] },
  { name: "Kettlebell Swing", category: "Full Body", muscleGroups: ["glutes", "hamstrings", "core"], equipment: ["OTHER", "HOME_GYM", "FULL_GYM"] },
  { name: "Burpee", category: "Full Body", muscleGroups: ["full body", "cardio"], equipment: ["BODYWEIGHT"] },
  { name: "Farmer's Carry", category: "Full Body", muscleGroups: ["full body", "core"], equipment: ["DUMBBELLS", "FULL_GYM", "HOME_GYM"] },
];
